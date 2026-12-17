from datetime import date
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

import scholar_api as api
from karnataka_awards import karnataka_awards
from main import app
from national_awards import national_awards, route_metadata
from scholar_finder import Answers, match

DAY = date(2026, 12, 17)
BASE = "/api/v1/ease"
PATH = BASE + "/finder"


@pytest.fixture
def client(tmp_path):
    with (
        patch.multiple(api, ROOT=tmp_path, LOCAL=True),
        patch("scholar_finder.today", return_value=DAY),
        TestClient(app) as c,
    ):
        yield c


@pytest.mark.parametrize(
    "cat,income,excluded",
    [
        ("2A", 100000, False),
        ("II-A", 100001, True),
        ("Category I", 250000, False),
        ("I", 250001, True),
        ("SC", 10000, True),
    ],
)
def test_state_limits(cat, income, excluded):
    for a in karnataka_awards():
        if a.id in ("ka-vidyasiri", "ka-ssp-obc"):
            item = match(a, Answers(level="UG", category=cat, income=income), DAY)
            assert (item["status"] == "Excluded") == excluded
            assert item["window"] == "Check notice"
            assert len(item["reasons"]) == len(a.rules) + len(a.questions) + 2


@pytest.mark.parametrize(
    "band,status",
    [(0, True), (1, True), (2, True), (3, False), (4, False), (5, False), (None, None)],
)
def test_bands(band, status):
    a = route_metadata(next(national_awards()))
    item = match(a, Answers(level="UG", band=band), DAY)
    assert item["reasons"][1]["met"] is status
    assert (
        next(r for r in item["reasons"] if r["question"] == "board_merit")["met"]
        is None
    )
    assert match(a, Answers(), date(2027, 1, 1))["window"] == "Closed"


def test_guest_privacy_and_validation(client):
    records = client.get(PATH + "/catalogue").json()
    assert len(records) == 14
    assert all(
        not a["id"].startswith("demo")
        and not {"profile", "work", "form", "answers"}.intersection(a)
        for a in records
    )
    assert client.get(PATH + "/awards/demo-2").status_code == 404
    assert client.get(BASE + "/snapshot").status_code == 401
    for body in [
        {"band": 0, "income": 250000},
        {"level": "UG", "year": -2},
        {"responses": {"other": True}},
        {"name": "test"},
        {"level": "PUC", "course": "BA"},
    ]:
        assert client.post(PATH + "/matches", json=body).status_code == 422
    resp = client.post(
        PATH + "/matches", json={"level": "UG", "band": 0, "category": "2A", "year": 1}
    )
    assert resp.status_code == 200 and resp.headers["cache-control"] == "no-store"
    assert resp.json()[0]["id"] == "ka-ssp-obc"
    with api.database() as db:
        assert db.execute("SELECT count(*) FROM accounts").fetchone()[0] == 0
        db.execute(
            "UPDATE catalogue SET record=json_set(record,'$.active',json('false')) WHERE id='ka-ssp-obc'"
        )
    assert client.get(PATH + "/awards/ka-ssp-obc").status_code == 404
    api.init()
    assert client.get(PATH + "/awards/ka-ssp-obc").status_code == 404


def test_resume(client):
    aid = "pragati-2026-degree"
    url = PATH + "/resume/" + aid + "?rev=1"
    assert client.post(url, json={}).status_code == 401
    token = client.post(
        BASE + "/register",
        json=dict(username="guest_test", password="test-guest-password"),
    ).json()["token"]
    client.headers["Authorization"] = "Bearer " + token
    assert client.put(
        BASE + "/profile?rev=0", json={"values": {"category": "SC"}}
    ).is_success
    body = {
        "level": "UG",
        "band": 1,
        "year": 1,
        "category": "II-A",
        "responses": {aid + "/entry": True},
    }
    assert client.post(url, json=body).is_success
    assert client.post(url, json=body).status_code == 409
    snap = client.get(BASE + "/snapshot").json()
    assert snap["profile"] == {"year": 1, "category": "SC"}
    a = next(a for a in snap["awards"] if a["id"] == aid)
    assert a["work"]["saved"] and a["responses"]["entry"] is True
    with patch("scholar_finder.today", return_value=date(2027, 1, 1)):
        assert client.post(url, json=body).status_code == 409


def test_guests_and_checked_rules_agree():
    from scholar_rules import evaluate

    award = route_metadata(list(national_awards())[2])
    responses = {award.id + "/" + k: True for k in award.questions}
    answers = Answers(
        level="UG", year=1, gender="Female", income=800000, responses=responses
    )
    assert match(award, answers, DAY)["status"] == "Potential match"
    own = {
        "docs": {},
        "profile": answers.profile(),
        "work": {award.id: {"answers": dict.fromkeys(award.questions.values(), True)}},
    }
    assert evaluate(award, own, DAY)["eligibility"] == "Potentially Eligible"
    own["profile"]["income"] = 800001
    assert evaluate(award, own, DAY)["eligibility"] == "Not Eligible"
    assert match(award, Answers(level="PUC"), DAY)["status"] == "Excluded"


def test_mid_band_threshold_is_unknown():
    award = next(national_awards())
    award.rules[0].values = ["180000"]
    assert match(award, Answers(band=1), DAY)["reasons"][1]["met"] is None
    assert match(award, Answers(band=1, income=180001), DAY)["status"] == "Excluded"
