"""Build the student view from decrypted, request-scoped state."""

from datetime import datetime, timedelta, timezone

from scholar_review import document_conflicts
from scholar_rules import (
    DOCS,
    GROUPS,
    LIMITS,
    METADATA,
    destination,
    evaluate,
    validity,
)


def student_snapshot(state, awards, revision, include_demo):
    today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    awards = [
        evaluate(a, state, today)
        for a in awards
        if a.active and (include_demo or not a.demo)
    ]
    conflicts = document_conflicts(state["docs"])
    alerts = [
        item["label"] + " differs across documents. Review in Documents."
        for item in conflicts
    ]
    for kind, d in state["docs"].items():
        d.pop("hash", None)
        if d["status"] != "Available":
            alerts.append(
                f"{kind} extraction complete. Verify the fields or enter missing details."
            )
        d["validity"] = validity(kind, d["values"], today)
        expiry = d["values"].get("expires")
        if expiry and expiry <= (today + timedelta(days=30)).isoformat():
            alerts.append(
                f"{kind} expiry date is {expiry}. Check whether renewal is needed."
            )
    for a in awards:
        name = ("Demo - " if a["demo"] else "") + a["name"]
        if a["eligibility"] == "Potentially Eligible" and not a["work"]:
            alerts.append(f"Matching opportunity · {name}")
        if not a["work"] or a["eligibility"] == "Applications Closed":
            continue
        if a["deadline"] and a["deadline"] <= (today + timedelta(days=30)).isoformat():
            alerts.append(f"{name} closes {a['deadline']}")
        if a["missing"]:
            alerts.append(f"{name} needs attention for {a['missing']} documents")
        if a["ready"]:
            alerts.append(f"{name} is application ready")
        elif None in a["checks"] or any(not f["valid"] for f in a["fields"]):
            alerts.append(f"{name} needs profile or form review")
    return dict(
        **state,
        rev=revision,
        conflicts=conflicts,
        groups=GROUPS,
        kinds=DOCS,
        meta=METADATA,
        mapping={
            kind: {key: destination(kind, key) for key in fields.split()}
            for kind, fields in DOCS.items()
        },
        numbers=LIMITS,
        awards=awards,
        alerts=alerts,
        today=today,
    )
