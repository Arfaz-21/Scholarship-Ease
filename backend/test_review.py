import json
from unittest.mock import patch

import pytest

from benchmark_scholar import CASES
from scholar_ai import MODEL, local_model, validate_response
from scholar_extract import interpret, parse
from scholar_review import FIELDS, document_conflicts


def doc(values, verified=False):
    return dict(
        values=values, status="Available" if verified else "Verification required"
    )


@pytest.mark.parametrize("key", FIELDS)
@pytest.mark.parametrize(
    "other", ["", None, "MIRA sample", " Mira   Sample ", "Mira Sample"]
)
def test_equivalent_or_missing(key, other):
    assert not document_conflicts(
        {"Identity": doc({key: "Mira Sample"}), "SSLC": doc({key: other})}
    )


@pytest.mark.parametrize("key", FIELDS)
def test_mismatch(key):
    docs = {
        "Identity": doc({key: "A"}, True),
        "SSLC": doc({key: "B"}),
        "Passport": doc({key: "A"}),
    }
    (conflict,) = document_conflicts(docs)
    assert conflict["field"] == key
    assert [e["verified"] for e in conflict["entries"]] == [True, False, False]
    del docs["SSLC"]
    assert not document_conflicts(docs)


@pytest.mark.parametrize(
    "kind,key,expected",
    [(kind, k, v) for kind, (_, fields) in CASES.items() for k, v in fields.items()],
)
def test_labelled_fields(kind, key, expected):
    assert parse(kind, CASES[kind][0])[key] == expected


@pytest.mark.parametrize(
    "payload",
    [
        {},
        [],
        {"kind": "Income"},
        {"kind": "Fake", "income": None},
        {"kind": "Income", "income": 42},
        {"kind": "Income", "income": "9" * 201},
        {"kind": "Income", "income": "99", "extra": "bad"},
    ],
)
def test_bad_model_output(payload):
    with pytest.raises(ValueError):
        validate_response(json.dumps(payload), ["income"])


@pytest.mark.parametrize("value", [None, "20000"])
def test_response(value):
    result = validate_response(
        json.dumps(dict(kind="Income", income=value)), ["income"]
    )
    assert result["income"] == value


@pytest.mark.parametrize(
    "status,model,done,body",
    [
        (500, MODEL, True, "{}"),
        (200, "wrong", True, "{}"),
        (200, MODEL, False, "{}"),
        (200, MODEL, True, "bad json"),
        (200, MODEL, True, '{"kind":"Unknown","extra":1}'),
    ],
)
def test_model_fallback(status, model, done, body):
    with patch("scholar_ai.http.client.HTTPConnection") as http:
        response = http.return_value.getresponse.return_value
        response.status = status
        response.read.return_value = json.dumps(
            dict(done=done, model=model, response=body)
        )
        assert local_model("sample", "Unknown", []) is None
        http.return_value.close.assert_called_once()


def test_consent_and_masking():
    with patch("scholar_extract.local_model", return_value=None) as model:
        text = "Aadhaar: 0000 0000 1234"
        interpret("Identity", text, False)
        model.assert_not_called()
        values, _ = interpret("Identity", text, True)
        assert values["identity"] == "****1234"
        assert "1234" not in model.call_args.args[0]


def test_mismatched_type():
    with patch(
        "scholar_extract.local_model", return_value={"kind": "SSLC", "name": "Mira"}
    ):
        values, report = interpret("Income", "Mira", True)
        assert not values["name"]
        assert "mismatch" in report["engine"]


@pytest.mark.parametrize(
    "kind,text,key,expected",
    [
        ("SSLC", "ಗರಿಷ್ಠ ಅಂಕಗಳು: 600", "total", 600),
        ("SSLC", "ಪಡೆದ ಅಂಕಗಳು: 510", "obtained", 510),
        ("Income", "ನೀಡಿದ ದಿನಾಂಕ: 12/04/2026", "issued", "2026-04-12"),
        ("Identity", "ಪಿನ್ ಕೋಡ್: 560001", "pin", "560001"),
    ],
)
def test_kannada_labels(kind, text, key, expected):
    assert parse(kind, text)[key] == expected


@pytest.mark.parametrize(
    "category", ["SC", "S.T.", "Scheduled Caste", "Scheduled Tribe", "SC/ST"]
)
def test_caste_without_expiry(category):
    from datetime import date

    from scholar_rules import combined_expiry, validity

    values = {"category": category, "issued": "2020-01-01"}
    assert combined_expiry(values) is None
    assert "until cancelled" in validity("Category", values, date.today())


def test_combined_certificate_from_pdf():
    import pymupdf

    from scholar_extract import extract
    from scholar_rules import clean, combined_expiry

    with pymupdf.open() as pdf:
        pdf.new_page().insert_text(
            (45, 70),
            "CASTE AND INCOME CERTIFICATE\nCertificate No.: RD 0012345678901\nIssue date: 02/06/2020\nCategory: II-A\nAnnual income: 120000",
        )
        data = pdf.tobytes()
    with (
        patch("scholar_extract.local_model") as llm,
        patch("scholar_extract.scan_rows") as ocr,
    ):
        values, report = extract("Auto", data, "pdf")
        llm.assert_not_called()
        ocr.assert_not_called()
    assert report["detected"] == "Income"
    assert report["method"] == "PDF text"
    assert values["certificate"] == "RD0012345678901"
    assert values["expires"] == "2025-06-01"
    assert combined_expiry(dict(category="II-A", issued="2020-02-29")) == "2025-02-28"
    with pytest.raises(ValueError):
        clean("certificate", "123456789012")
    assert parse("Income", "RD0000000000001 and RD0000000000002")["certificate"] is None


def test_combined_checklist():
    from datetime import date

    from scholar_rules import Requirement, demos, evaluate

    award = list(demos())[2]
    award.documents = [Requirement(kind="Income"), Requirement(kind="Category")]
    state = dict(
        profile={},
        sources={},
        work={},
        docs={
            "Income": doc(
                dict(income=10000, category="II-A", expires="2031-12-16"), True
            )
        },
    )
    assert [
        c["status"] for c in evaluate(award, state, date(2031, 12, 16))["checklist"]
    ] == ["Available"] * 2
    assert [
        c["status"] for c in evaluate(award, state, date(2031, 12, 17))["checklist"]
    ] == ["Expired"] * 2
    state["docs"]["Income"]["values"]["category"] = None
    assert (
        evaluate(award, state, date(2031, 12, 16))["checklist"][1]["status"]
        == "Missing"
    )


def test_category_ocr_and_printed_expiry():
    from scholar_extract import interpret

    values, _ = interpret(
        "Income",
        "Category: Il-A\nIssue date: 01/01/2021\nValid until: 31/12/2023",
        False,
    )
    assert values["category"] == "II-A"
    assert values["expires"] == "2023-12-31"
