"""Stateless public matching and explicit, authenticated handoff."""

from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, StrictBool, model_validator

import scholar_api as api
from national_awards import route_metadata
from scholar_rules import Award, applicable_rules, category_code, clean, evaluate

router = APIRouter(prefix="/api/v1/ease/finder")
BANDS = [
    (0, 100000),
    (100001, 250000),
    (250001, 450000),
    (450001, 800000),
    (800001, 1000000),
    (1000001, 10**10),
]
CATEGORIES = {"SC", "ST", "I", "IIA", "IIB", "IIIA", "IIIB", "GENERAL", "OTHER", "OBC"}
COURSES = {"B.Tech / BE", "BSc", "BA", "BCom", "BCA", "MBBS", "Other"}


class Answers(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    level: (
        Literal["School", "PUC", "Diploma", "UG", "PG", "Research", "Other"] | None
    ) = None
    course: str | None = None
    year: int | None = Field(None, ge=1, le=6)
    band: int | None = Field(None, ge=0, lt=len(BANDS))
    income: int | None = Field(None, ge=0, le=10**10)
    category: str | None = Field(None, max_length=24)
    gender: Literal["Female", "Male"] | None = None
    domicile: StrictBool | None = None
    responses: dict[str, StrictBool] = Field(default_factory=dict, max_length=100)

    @model_validator(mode="after")
    def validate_answers(self):
        if self.category is not None and category_code(self.category) not in CATEGORIES:
            raise ValueError("Invalid category")
        if self.course is not None and (
            self.course not in COURSES or self.level != "UG"
        ):
            raise ValueError("Invalid course")
        if self.year is not None and self.level not in ("UG", "Diploma", "PG"):
            raise ValueError("Invalid year")
        if self.income is not None and self.band is not None:
            low, high = BANDS[self.band]
            if not low <= self.income <= high:
                raise ValueError("Income outside band")
        return self

    def profile(self):
        fields = self.model_dump(
            include={"income", "year", "course", "category", "gender"},
            exclude_none=True,
        )
        for k in ("category", "course"):
            if fields.get(k) == "Other":
                fields.pop(k)
        return fields


def today():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()


def public_records():
    with api.database() as db:
        rows = db.execute("SELECT record FROM catalogue").fetchall()
    return [
        route_metadata(a)
        for row in rows
        if (a := Award.model_validate_json(row[0])).active and not a.demo and a.verified
    ]


def lookup(records, aid):
    award = next((a for a in records if a.id == aid), None)
    api.require(award, "Listing unavailable", 404)
    return award


def answers_for(a, answers):
    selected = {}
    for key, prompt in a.questions.items():
        value = answers.responses.get(a.id + "/" + key)
        if key == "domicile":
            value = answers.domicile
        if key == "degree" and answers.level == "UG":
            value = True
        if key == "girl" and answers.gender:
            value = answers.gender == "Female"
        if value is not None:
            selected[prompt] = value
    return selected


def match(a, answers, day):
    profile = answers.profile()
    state = {
        "profile": profile,
        "docs": {},
        "work": {a.id: {"answers": answers_for(a, answers)}},
    }
    rules = applicable_rules(a, profile)
    checks = evaluate(a, state, day)["checks"]
    reasons = []

    def reason(key, label, value, question=None):
        reasons.append(dict(key=key, label=label, met=value, question=question))

    if a.levels:
        reason(
            "level",
            "Study level · " + " / ".join(a.levels),
            None if answers.level in (None, "Other") else answers.level in a.levels,
        )
    for i, r in enumerate(rules):
        result = checks[i]
        if (
            r.field == "income"
            and answers.income is None
            and answers.band is not None
            and r.op in ("max", "min")
        ):
            low, high = BANDS[answers.band]
            lo, hi = r.matches({"income": low}), r.matches({"income": high})
            result = lo if lo == hi else None
        if (
            a.category_income_limits
            and r.field == "income"
            and not profile.get("category")
            and result is True
        ):
            result = None
        terms = {"max": " ≤ ", "min": " ≥ ", "in": " · "}
        reason(
            "rule-" + str(i),
            "Income depends on category · I up to ₹2.5 lakh, II-A / III-A / III-B up to ₹1 lakh"
            if a.category_income_limits
            and r.field == "income"
            and not profile.get("category")
            else r.field.replace("_", " ").capitalize()
            + terms[r.op]
            + " / ".join(("₹" + v if r.field == "income" else v) for v in r.values),
            result,
        )
    for (key, prompt), result in zip(a.questions.items(), checks[len(rules) :]):
        reason(a.id + "/" + key, prompt, result, key if key != "domicile" else None)
    window = (
        "Check notice"
        if a.guidance
        else "Closed"
        if day > a.deadline
        else "Upcoming"
        if day < a.opens
        else "Open"
    )
    results = [r["met"] for r in reasons]
    status = (
        "Excluded"
        if False in results
        else "Check notice"
        if a.guidance
        else "Needs details"
        if None in results
        else "Potential match"
    )
    item = a.model_dump(
        include={
            "id",
            "name",
            "description",
            "provider",
            "sector",
            "jurisdiction",
            "levels",
            "amount",
            "amount_note",
            "cycle",
            "source",
            "portal",
            "verified",
            "instructions",
            "opens",
            "deadline",
            "correction_deadline",
            "institute_deadline",
            "overlap",
            "guidance",
        }
    )
    return dict(
        **item,
        status=status,
        window=window,
        reasons=reasons,
        documents=[d.kind for d in a.documents],
    )


def priority(item):
    return (
        item["status"] == "Excluded",
        item["window"] == "Closed",
        item["window"] == "Upcoming",
        item["status"] != "Potential match",
        not (
            item["id"].startswith("ka-ssp")
            and any(r["key"] == "rule-0" and r["met"] is True for r in item["reasons"])
        ),
        -sum(r["met"] is True for r in item["reasons"]) / max(1, len(item["reasons"])),
        str(item["deadline"] or "9999"),
        -item["amount"],
        item["id"],
    )


@router.post("/matches")
def matches(answers: Answers):
    records = public_records()
    allowed = {a.id + "/" + k for a in records for k in a.questions}
    api.require(set(answers.responses) <= allowed, "Unknown question", 422)
    day = today()
    return sorted((match(a, answers, day) for a in records), key=priority)


@router.get("/catalogue")
def catalogue():
    return matches(Answers())


@router.get("/awards/{aid}")
def details(aid: str):
    return match(lookup(public_records(), aid), Answers(), today())


@router.post("/resume/{aid}")
def resume(aid: str, answers: Answers, rev: int, u=Depends(api.student)):
    """Insert only missing profile values. Never turn an income band into an exact figure."""
    a = lookup(public_records(), aid)
    api.require(
        a.guidance or a.opens <= today() <= a.deadline,
        "Application window has changed",
        409,
    )
    state = api.read(u)
    for key, value in answers.profile().items():
        if key not in state["profile"]:
            state["profile"][key] = clean(key, value)
            state["sources"][key] = "Student questionnaire"
    work = state["work"].setdefault(aid, {})
    work["saved"] = True
    responses = work.setdefault("answers", {})
    for prompt, value in answers_for(a, answers).items():
        responses.setdefault(prompt, value)
    with api.database() as db:
        api.save(db, u, state, rev, "confirmed finder answers")
    return {"id": aid}
