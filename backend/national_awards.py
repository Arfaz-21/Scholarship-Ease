"""Reviewed snapshots, keyed by academic year and application route."""

from datetime import date

from scholar_rules import Award, Input, Requirement, Rule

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


def additional_national():
    common = dict(
        demo=False,
        sector="Government",
        verified=date(2026, 12, 17),
        deadline=date(2026, 12, 31),
        portal=NSP,
        cycle="2026–27",
        instructions="Check the NSP specifications and required evidence. Submit on NSP and follow up with your institute.",
        form=[
            Input(key="applicant_name", source="name"),
            Input(key="annual_income", source="income", type="number"),
        ],
        documents=[Requirement(kind="Income")],
    )
    for family, code in [("Saksham", "2012"), ("Swanath", "3039")]:
        sak = family == "Saksham"
        yield Award(
            **common,
            id=family.lower() + "-2026-degree",
            name="AICTE " + family + " · Technical degree",
            provider="AICTE",
            opens=date(2026, 6, 1),
            source=PDF + f"AICTE/AICTE_{code}_G.pdf",
            amount=50000,
            levels=["UG"],
            description="Technical degree support for students with benchmark disabilities."
            if sak
            else "Technical degree support for students facing qualifying family circumstances.",
            rules=[
                Rule(field="income", op="max", values=["800000"]),
                Rule(
                    field="year",
                    op="in",
                    values=["1", "2"] if sak else ["1", "2", "3", "4"],
                ),
            ],
            questions=(
                {
                    "disability": "Do you have a certified disability of at least 40%?",
                    "entry": "Were you admitted this year to an AICTE-approved technical degree in first year or second-year lateral entry?",
                    "gap": "Was the gap after your qualifying examination at most two years?",
                    "support": "Are you free of other financial assistance including stipends, salaries and scholarships?",
                }
                if sak
                else {
                    "regular": "Are you in a regular AICTE-approved technical degree at an approved institution?",
                    "circumstances": "Does at least one Swanath condition apply (orphan, COVID-19 loss of a parent, eligible service martyr’s ward, or qualifying parental critical illness or accident under clause 2)?",
                    "support": "Are you free of other scholarships, stipends and financial assistance?",
                }
            ),
        )
    yield Award(
        **common,
        id="depwd-2026-postmatric",
        name="Post-Matric Scholarship for Students with Disabilities",
        provider="Department of Empowerment of Persons with Disabilities",
        opens=date(2026, 7, 25),
        source="https://depwd.gov.in/en/scholarship-post-matric/",
        amount=0,
        amount_note="Fees and allowances vary",
        description="Support for fees, books, disability-related needs and maintenance. Rates depend on the course and living arrangements.",
        levels=["PUC", "Diploma", "UG", "PG"],
        rules=[Rule(field="income", op="max", values=["250000"])],
        questions={
            "indian": "Are you an Indian national?",
            "disability": "Do you have a certified disability of at least 40%?",
            "udid": "Do you have both a UDID card and Aadhaar?",
            "support": "Are you free of another post-matric scholarship or stipend?",
        },
    )


def route_metadata(a):
    """Supply missing route metadata on read without replacing local catalogue edits."""
    if a.demo or a.jurisdiction != "National" or a.cycle != "2026–27":
        return a
    levels = {
        "csss-2026-fresh": ["UG"],
        "csss-2026-renewal": ["UG", "PG"],
        "pragati-2026-degree": ["UG"],
        "pragati-2026-diploma": ["Diploma"],
        "saksham-2026-degree": ["UG"],
        "swanath-2026-degree": ["UG"],
        "depwd-2026-postmatric": ["PUC", "Diploma", "UG", "PG"],
    }
    if a.id in levels:
        a.levels = a.levels or levels[a.id]
        if a.deadline == date(2026, 12, 31):
            a.institute_deadline = a.institute_deadline or date(2027, 1, 15)
            a.correction_deadline = a.correction_deadline or date(2027, 1, 15)
        a.overlap = a.overlap or (
            "Other scholarships and fee reimbursement are restricted."
            if a.id.startswith("csss")
            else "Another post-matric scholarship or stipend is restricted."
            if a.id.startswith("depwd")
            else "Check restrictions on other financial assistance before accepting."
        )
    return a
