"""Synthetic smoke benchmark. No student documents, no database, no files saved."""

import argparse
from io import BytesIO
from statistics import mean
from time import perf_counter

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from scholar_extract import extract

CASES = {
    "Identity": (
        "AADHAAR CARD\nName: Mira Sample\nDOB: 12/04/2006\nGender: Female\nPIN: 560001\nAadhaar: 0000 0000 1234",
        dict(
            name="Mira Sample",
            dob="2006-04-12",
            gender="Female",
            pin="560001",
            identity="****1234",
        ),
    ),
    "Income": (
        "INCOME CERTIFICATE\nStudent Name: Mira Sample\nFather Name: Arun Sample\nAnnual Income: Rs. 2,50,000\nIssued by Example Office\nValid until: 31/12/2027",
        dict(
            name="Mira Sample",
            parent="Arun Sample",
            income=250000,
            authority="Example Office",
            expires="2027-12-31",
        ),
    ),
    "SSLC": (
        "SSLC\nStudent Name: Mira Sample\nSchool Name: Sample School\nMaximum Marks: 600\nMarks Obtained: 540\nPercentage: 90%",
        dict(
            name="Mira Sample",
            institution="Sample School",
            total=600,
            obtained=540,
            percentage=90,
        ),
    ),
    "PUC or diploma": (
        "PUC\nName: Mira Sample\nCollege Name: Sample College\nStream: Science\nPercentage: 82%",
        dict(
            name="Mira Sample",
            institution="Sample College",
            stream="Science",
            percentage=82,
        ),
    ),
    "Bank passbook": (
        "BANK PASSBOOK\nAccount Holder Name: Mira Sample\nBank Name: Example Bank\nBranch Name: Central\nAccount Number: 000000001234\nIFSC: TEST0123456",
        dict(
            holder="Mira Sample",
            bank="Example Bank",
            branch="Central",
            account="****1234",
            ifsc="TEST0123456",
        ),
    ),
}


def sample(text, tilt, variant=0):
    img = Image.new("L", (1350, 600), 255)
    ImageDraw.Draw(img).multiline_text(
        (45 + variant % 5 * 10, 55 + variant % 4 * 8),
        text,
        font=ImageFont.load_default(size=44 - variant % 5 * 2),
        spacing=15,
        fill=0,
    )
    if variant:
        if variant % 4 == 1:
            img = img.point(lambda x: 25 + x * 0.45)
        if variant % 4 == 2:
            img = img.filter(ImageFilter.GaussianBlur(1.4))
        if variant % 4 == 3:
            img = img.rotate(-2, resample=Image.Resampling.BICUBIC, fillcolor=255)
    if tilt:
        img = img.rotate(3, resample=Image.Resampling.BICUBIC, fillcolor=255).filter(
            ImageFilter.GaussianBlur(1.1)
        )
    buf = BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ai", action="store_true")
    parser.add_argument("--tilt", action="store_true")
    parser.add_argument("--kind", choices=CASES)
    parser.add_argument("--variants", type=int, choices=range(1, 21), default=1)
    parser.add_argument("--auto", action="store_true")
    opts = parser.parse_args()
    times = []
    hits = total = extras = detected = fallback = 0
    for variant in range(opts.variants):
        for kind, (text, expected) in CASES.items():
            if opts.kind and opts.kind != kind:
                continue
            data = sample(text, opts.tilt, variant)
            start = perf_counter()
            values, report = extract(
                "Auto" if opts.auto else kind, data, "png", opts.ai, retry=opts.tilt
            )
            times.append(perf_counter() - start)
            missed = [k for k, v in expected.items() if v != values.get(k)]
            extra = [
                k for k, v in values.items() if v is not None and k not in expected
            ]
            detected += report.get("detected") == kind
            fallback += opts.ai and not report.get("engine", "").startswith("Ollama")
            total += len(expected)
            hits += len(expected) - len(missed)
            extras += len(extra)
            print(
                variant,
                kind,
                report.get("engine", "Unclassified"),
                "missed",
                missed,
                "extra",
                extra,
                flush=True,
            )
    print(
        f"{len(times)} scans | exact {hits}/{total} | extra {extras} | type matches {detected}/{len(times)} | AI fallback {fallback} | mean {mean(times):.2f}s"
    )
