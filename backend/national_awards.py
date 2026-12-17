"""Reviewed snapshots, keyed by academic year and application route."""

from datetime import date
from scholar_rules import Award, Rule, Requirement, Input

NSP = "https://scholarships.gov.in/All-Scholarships"
PDF = "https://scholarships.gov.in/public/schemeGuidelines/"


def national_awards():
    csss = PDF + "CSSS_GUIDLINES_07022024_updated.pdf"
    common = dict(
        demo=False,
        sector="Government",
        verified=date(2026, 12, 16),
        deadline=date(2026, 12, 31),
        portal=NSP,
        cycle="2026–27",
        instructions="Check the current student window and complete document list on NSP. Selection depends on provider verification and available places.",
    )
    personal = [
        Input(key="applicant_name", source="name"),
        Input(key="institution_name", source="institution"),
    ]
    income = Input(key="annual_income", source="income", type="number")
    csss_common = dict(
        **common,
        source=csss,
        faq=PDF + "FAQ_DOHE_CSSS.pdf",
        provider="Ministry of Education",
        opens=date(2026, 6, 2),
    )
    base = {
        "regular": "Are you studying in a regular, recognised college programme rather than by distance or correspondence?",
        "no_other_award": "Are you free of other scholarships, fee waivers and reimbursements?",
    }
    yield Award(
        **csss_common,
        id="csss-2026-fresh",
        name="PM-USP CSSS · Fresh",
        description="First-year undergraduate degree. ₹12,000 annually for the first three years. Check your board’s merit list, including Karnataka II PUC where applicable.",
        amount=12000,
        rules=[
            Rule(field="income", op="max", values=["450000"]),
            Rule(field="year", op="in", values=["1"]),
        ],
        questions={
            **base,
            "class_12": "Did you pass Class XII or equivalent in 2025–26 and start a degree without a gap year?",
            "board_merit": "Does your board list you above the 80th percentile for your Class XII stream? A marks percentage alone cannot answer this.",
            "degree": "Are you enrolled for an undergraduate degree, excluding diploma programmes?",
        },
        documents=[Requirement(kind="Income")],
        form=[*personal, income],
    )
    yield Award(
        **csss_common,
        id="csss-2026-renewal",
        name="PM-USP CSSS · Renewal",
        description="For existing recipients. Annual support ranges from ₹12,000 to ₹20,000 depending on course and year.",
        amount=20000,
        amount_note="maximum per year",
        rules=[],
        questions={
            **base,
            "recipient": "Were you selected for CSSS in your first year and are you renewing within the five-year limit?",
            "continuation": "Are you continuing an eligible course (technical degree support ends at graduation), with valid AISHE details if you transferred?",
            "annual_marks": "Did you earn at least 50% in the previous annual examination?",
            "attendance": "Was your attendance at least 75%?",
            "standing": "Do you meet the scheme’s conduct requirement, including its anti-ragging condition?",
        },
        documents=[Requirement(kind="Previous year")],
        form=personal,
    )
    for track, code in [("degree", "2010"), ("diploma", "2011")]:
        yield Award(
            **common,
            id=f"pragati-2026-{track}",
            name=f"AICTE Pragati · Technical {track} · Fresh",
            provider="AICTE",
            source=PDF + f"AICTE/AICTE_{code}_G.pdf",
            opens=date(2026, 6, 1),
            description=f"Annual support for girls entering a technical {track} at an AICTE-approved institution. Selection is merit-based.",
            amount=50000,
            rules=[
                Rule(field="income", op="max", values=["800000"]),
                Rule(field="year", op="in", values=["1", "2"]),
            ],
            questions={
                "girl": "Are you applying as a girl student?",
                "entry": f"Were you admitted this academic year to an AICTE-approved technical {track}, in first year or via second-year lateral entry?",
                "family_limit": "Would you be one of at most two girls receiving Pragati in your family?",
                "gap": "Were there at most two years between passing your qualifying exam and admission?",
                "support": "Are you free of other financial assistance, including scholarships, salary, stipends or emoluments?",
            },
            documents=[Requirement(kind="Income")],
            form=[*personal, income],
        )
