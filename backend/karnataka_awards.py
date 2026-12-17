"""Department guidance only. A dated call requires separate review and publication."""

from datetime import date

from scholar_rules import Award, Input, Requirement, Rule

SSP = "https://ssp.postmatric.karnataka.gov.in/"
DIRECTORY = "https://negd.gov.in/isl/Directory/statedata/391"
BCWD = "https://cdn.s3waas.gov.in/s32ca65f58e35d9ad45bf7f3ae5cfd08f1/uploads/2026/06/17807349367043.pdf#page=22"


def karnataka_awards():
    rows = [
        (
            "ssp-sc",
            "SSP · SC post-matric scholarship",
            "https://socialjustice.gov.in/schemes/25",
            ["SC"],
            "Review post-matric support for Scheduled Caste students. Check fee reimbursement separately.",
            {},
        ),
        (
            "ssp-st",
            "SSP · ST post-matric scholarship",
            "https://tribal.nic.in/ScholarshiP.aspx",
            ["ST"],
            "Post-matric support for Scheduled Tribe students. Check the department’s fee rules.",
            {},
        ),
        (
            "ssp-obc",
            "SSP · Backward classes fee reimbursement",
            BCWD,
            ["I", "II-A", "III-A", "III-B"],
            "Eligible fees depend on the course, institution and department.",
            {
                "quota": "Does your admission quota meet the department’s current course-specific rules?"
            },
        ),
        (
            "vidyasiri",
            "Vidyasiri · Food and accommodation",
            BCWD,
            ["I", "II-A", "III-A", "III-B"],
            "District guidance describes ₹1,500 monthly for ten months. Confirm this year’s terms.",
            {
                "marks": "Do you meet the previous exam threshold in the notice (55% for Category I or qualifying disability, otherwise 65%)?",
                "hostel": "Are you without a place in a government or departmental hostel?",
            },
        ),
        (
            "minority",
            "Minority post-matric assistance",
            DIRECTORY,
            [],
            "Check the Directorate of Minorities for fee reimbursement and merit-based calls.",
            {"community": "Do you belong to a notified minority community?"},
        ),
        (
            "brahmin",
            "Brahmin student assistance",
            DIRECTORY,
            [],
            "Check the Brahmin EWS route and current support on SSP.",
            {
                "community": "Do you belong to the Brahmin community?",
                "ews": "Do you have the required EWS evidence?",
            },
        ),
        (
            "arya-vysya",
            "Arya Vysya · Education finance",
            "https://kla.kar.nic.in/council/house/Paperlaid/147/79.pdf#page=92",
            [],
            "Arivu is documented as an education loan. Confirm current terms directly with the corporation. A scholarship grant has not been verified.",
            {
                "community": "Do you belong to the Arya Vysya community?",
                "professional": "Are you taking a professional course?",
            },
        ),
    ]
    for code, name, source, categories, description, questions in rows:
        rules = []
        if categories:
            rules.append(Rule(field="category", op="in", values=categories))
        if code in ("ssp-sc", "ssp-st"):
            rules.append(Rule(field="income", op="max", values=["250000"]))
        yield Award(
            id="ka-" + code,
            name=name,
            source=source,
            portal=SSP if code != "arya-vysya" else source,
            jurisdiction="Karnataka",
            provider="Karnataka",
            sector="Government",
            verified=date(2026, 12, 17),
            description=description,
            amount=15000 if code == "vidyasiri" else 0,
            amount_note="indicative annual support"
            if code == "vidyasiri"
            else "Check provider terms",
            opens=None,
            deadline=None,
            cycle="Department guidance",
            guidance=True,
            demo=False,
            levels=["UG"] if code == "arya-vysya" else ["PUC", "Diploma", "UG", "PG"],
            instructions="No confirmed application dates. Check the current department notice for income ceilings, admission conditions, benefit and documents before applying.",
            category_income_limits={
                "I": 250000,
                "II-A": 100000,
                "III-A": 100000,
                "III-B": 100000,
            }
            if code in ("vidyasiri", "ssp-obc")
            else {},
            rules=rules,
            questions={
                "domicile": "Are you domiciled in Karnataka?",
                **questions,
                "notice": "Have you checked that you meet the latest department income and course conditions?",
            },
            documents=[Requirement(kind="Income")]
            + ([Requirement(kind="Category")] if categories else []),
            form=[Input(key="applicant_name", source="name")],
        )
