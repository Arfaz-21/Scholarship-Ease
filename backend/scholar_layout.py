"""Page-local text evidence. Persist geometry and quality only, never OCR transcripts."""

import subprocess

import cv2
import numpy as np
import pymupdf


def rows(words, page, tolerance=0.55):
    groups = []
    for x, y, w, h, word, conf in sorted(words, key=lambda item: item[1] + item[3] / 2):
        if not word.strip():
            continue
        mid = y + h / 2
        if not groups or mid - groups[-1][0] > tolerance * max(h, groups[-1][1]):
            groups.append((mid, h, []))
        groups[-1][2].append((x, y, w, h, word, conf))
    result = []
    for _, _, group in groups:
        group.sort()
        left = group[0][0]
        top = min(b[1] for b in group)
        right = max(b[0] + b[2] for b in group)
        bottom = max(b[1] + b[3] for b in group)
        text = " ".join(b[4] for b in group)
        result.append(
            dict(
                text=text,
                page=page,
                box=[round(n, 5) for n in (left, top, right - left, bottom - top)],
                quality=min(b[5] for b in group),
            )
        )
    return result


def pdf_rows(data):
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        if doc.needs_pass or not 1 <= len(doc) <= 4:
            raise ValueError()
        result = []
        for i, page in enumerate(doc):
            w, h = page.rect.width, page.rect.height
            words = []
            for item in page.get_text("words")[:5000]:
                r = pymupdf.Rect(item[:4]) * page.rotation_matrix
                words.append(
                    (r.x0 / w, r.y0 / h, r.width / w, r.height / h, item[4], 100)
                )
            result.append(rows(words, i))
        return result


def scan_rows(image, page, langs, alternate=False, scorer=None):
    gray = np.asarray(image)
    h, w = gray.shape
    inverse = None
    if alternate:
        # Estimate small skew from long near-horizontal lines, then map boxes back.
        edges = cv2.Canny(gray, 60, 160)
        lines = cv2.HoughLinesP(
            edges, 1, np.pi / 180, 70, minLineLength=max(50, w // 7), maxLineGap=15
        )
        if lines is not None:
            angles = [
                np.degrees(np.arctan2(y2 - y1, x2 - x1))
                for x1, y1, x2, y2 in lines.reshape(-1, 4)
            ]
            angles = [v for v in angles if abs(v) <= 12]
            if len(angles) >= 3:
                matrix = cv2.getRotationMatrix2D(
                    (w / 2, h / 2), float(np.median(angles)), 1
                )
                gray = cv2.warpAffine(gray, matrix, (w, h), borderValue=255)
                inverse = cv2.invertAffineTransform(matrix)
        gray = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 41, 13
        )
    blob = cv2.imencode(".png", gray)[1].tobytes()
    try:
        out = subprocess.run(
            [
                "tesseract",
                "stdin",
                "stdout",
                *langs,
                "--psm",
                "11" if alternate else "6",
                "-c",
                "tessedit_create_tsv=1",
            ],
            input=blob,
            capture_output=True,
            timeout=18,
            check=True,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    words = []
    for line in out.stdout.decode("utf8", "replace").splitlines()[1:10001]:
        fields = line.split("\t", 11)
        if len(fields) != 12 or fields[0] != "5":
            continue
        x, y, b, d = map(int, fields[6:10])
        words.append(
            (
                float(x / w),
                float(y / h),
                float(b / w),
                float(d / h),
                fields[11],
                float(fields[10]),
            )
        )
    # Group on the straightened page. Map entire rows back to preview coordinates.
    grouped = rows(words, page)
    if scorer and words:
        # Compare strict and loose line spacing on the same OCR words.
        # Wider rows can recover skewed labels but may merge adjacent lines.
        wide = rows(words, page, 0.8)
        if scorer(wide) > scorer(grouped):
            grouped = wide
    if inverse is not None:
        for row in grouped:
            x, y, b, d = np.array(row["box"]) * [w, h, w, h]
            points = (
                np.array([[x, y, 1], [x + b, y, 1], [x, y + d, 1], [x + b, y + d, 1]])
                @ inverse.T
            )
            lo = np.clip(points.min(axis=0) / [w, h], 0, 1)
            hi = np.clip(points.max(axis=0) / [w, h], 0, 1)
            row["box"] = [float(v) for v in (*lo, *(hi - lo))]
    return grouped


def locate(values, analysis, lines, parse_line):
    evidence = {}
    parsed = [(line, parse_line(line["text"])) for line in lines]
    for key, value in values.items():
        if value is None:
            continue
        hits = [r for r, v in parsed if v.get(key) == value]
        labelled = bool(hits)
        if (
            not hits
            and isinstance(value, str)
            and len(value) > 2
            and key not in ("account", "identity")
        ):
            hits = [r for r, v in parsed if value.casefold() in r["text"].casefold()]
        if not hits:
            continue
        best = max(hits, key=lambda r: r["quality"])
        strong = (
            labelled
            and best["quality"] >= 85
            and analysis["sources"].get(key) == "Document text"
        )
        evidence[key] = dict(
            page=best["page"],
            box=best["box"],
            level="Strong evidence" if strong else "Check against original",
        )
    analysis["evidence"] = evidence
