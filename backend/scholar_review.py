"""Compare like-for-like student fields without changing verified data."""

import unicodedata

FIELDS = {"name": "Student name", "dob": "Date of birth", "gender": "Gender"}


def document_conflicts(docs):
    conflicts = []
    for key, label in FIELDS.items():
        entries = []
        normalized = set()
        for kind, doc in docs.items():
            value = doc["values"].get(key)
            if not value or not str(value).strip():
                continue
            text = unicodedata.normalize("NFC", str(value))
            normalized.add(" ".join(text.casefold().split()))
            entries.append(
                dict(kind=kind, value=value, verified=doc["status"] == "Available")
            )
        if len(normalized) > 1:
            conflicts.append(dict(field=key, label=label, entries=entries))
    return conflicts
