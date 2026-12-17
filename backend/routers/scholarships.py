from fastapi import APIRouter, HTTPException
from database import get_db_connection
from seed import seed_scholarships
import json
from datetime import date, datetime
from typing import Optional

router = APIRouter()

@router.get("")
async def list_scholarships():
    """List all available scholarships"""
    conn = get_db_connection()
    cursor = conn.cursor()

    seed_scholarships()

    cursor.execute("SELECT * FROM scholarships")
    rows = cursor.fetchall()
    conn.close()

    scholarships = []
    for row in rows:
        scholarships.append({
            "id": row["id"],
            "name": row["name"],
            "provider": row["provider"],
            "amount": row["amount"],
            "deadline": row["deadline"],
            "required_documents": json.loads(row["required_documents"]),
            "eligibility_rules": json.loads(row["eligibility_rules"])
        })

    return {"scholarships": scholarships}

@router.get("/{scholarship_id}")
async def get_scholarship(scholarship_id: str):
    """Get a specific scholarship"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM scholarships WHERE id = ?", (scholarship_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Scholarship not found")

    return {
        "id": row["id"],
        "name": row["name"],
        "provider": row["provider"],
        "amount": row["amount"],
        "deadline": row["deadline"],
        "required_documents": json.loads(row["required_documents"]),
        "eligibility_rules": json.loads(row["eligibility_rules"])
    }

def calculate_priority_score(scholarship: dict, match_score: float, income: float, percentage: float, docs_provided: list) -> float:
    """
    Calculate priority score based on:
    - distribution_rate (40%)
    - match_score (25%)
    - award_amount normalized (20%)
    - deadline_urgency (15%)
    """
    # 40% - distribution_rate (0.0-1.0)
    distribution_rate = scholarship.get("distribution_rate", 0.5)
    distribution_score = distribution_rate * 100

    # 25% - match_score (0-100)
    match_score = match_score / 100.0

    # 20% - award_amount normalized (0-100)
    award_amount = scholarship.get("award_amount", 0)
    award_score = min(100, award_amount / 1000)  # Normalize to 0-100

    # 15% - deadline urgency
    deadline_score = 0
    if scholarship.get("deadline"):
        try:
            deadline_date = datetime.strptime(scholarship["deadline"], "%Y-%m-%d").date()
            days_until = (deadline_date - date.today()).days
            if days_until <= 7:
                deadline_score = 100
            elif days_until <= 30:
                deadline_score = 75
            elif days_until <= 90:
                deadline_score = 50
            elif days_until <= 180:
                deadline_score = 25
            else:
                deadline_score = 10
    else:
        deadline_score = 10

    # Weighted calculation
    score = (
        distribution_score * 0.40 +
        match_score * 0.25 +
        award_score * 0.20 +
        deadline_score * 0.15
    )

    return min(100.0, max(0.0, score))

@router.get("/eligible/check")
async def check_eligibility(
    income: float = 0,
    percentage: float = 0,
    documents_provided: str = "",
    category: str = "",
    bank_name: str = "",
    documents_provided_list: str = ""
):
    """Check eligibility for all scholarships with priority scoring"""
    conn = get_db_connection()
    cursor = conn.cursor()

    seed_scholarships()

    cursor.execute("SELECT * FROM scholarships")
    rows = cursor.fetchall()
    conn.close()

    # Parse provided documents
    provided_docs = documents_provided.lower().split(",") if documents_provided else []
    provided_docs = [doc.strip().lower() for doc in provided_docs if doc.strip()]

    # Also check for additional documents from list parameter
    provided_list = documents_provided_list.lower().split(",") if documents_provided_list else []
    provided_list = [doc.strip().lower() for doc in provided_list if doc.strip()]
    all_provided = set(provided_docs + provided_list)

    results = []

    for row in rows:
        rules = json.loads(row["eligibility_rules"])
        required_docs = json.loads(row["required_documents"])

        # Normalize documents for comparison
        required_normalized = [doc.lower() for doc in row["required_documents"].split(",")]
        provided_normalized = [doc.strip().lower() for doc in provided_docs if doc.strip()]

        # Check missing documents
        missing_docs = [doc for doc in required_docs if doc.lower() not in [p.lower() for p in provided_docs]]

        # Check eligibility criteria
        user_income = income
        income_limit = rules.get("income_limit", float("inf"))
        income_eligible = user_income <= rules.get("income_limit", float("inf"))

        try:
            user_pct = percentage
            pct_eligible = user_pct >= rules.get("minimum_percentage", 0)
        except:
            pct_eligible = False

        # Category eligibility
        category_eligible = True
        if rules.get("categories") and category:
            if category.upper() not in [c.upper() for c in rules.get("categories", [])]:
                category_eligible = False

        # Calculate match score
        total_criteria = 4  # income, percentage, category, documents
        met_criteria = 0

        if income_eligible:
            met_criteria += 1
        if pct_eligible:
            met_criteria += 1
        if category_eligible:
            met_criteria += 1

        # Document completeness
        required_docs = json.loads(row["required_documents"])
        required_normalized = [doc.lower() for doc in required_docs]
        provided_normalized = [doc.strip().lower() for doc in provided_docs if doc.strip()]
        missing_docs = [doc for doc in required_normalized if doc not in provided_normalized]

        doc_completeness = max(0, 1 - (len(missing_docs) / len(required_normalized))) if required_normalized else 1
        if doc_completeness == 1:
            met_criteria += 1
        elif doc_completeness > 0.5:
            met_criteria += 0.5

        match_score = (met_criteria / total_criteria) * 100

        # Determine status
        if missing_docs:
            status = "more_info_needed"
            reason = f"Missing documents: {', '.join([doc.title() for doc in required_docs if doc.lower() not in provided_normalized])}"
            match_score = max(0, 100 - len(missing_docs) * 20)
        elif not income_eligible:
            status = "not_eligible"
            reason = f"Income ₹{user_income:,.0f} exceeds limit ₹{rules.get('income_limit', 0):,.0f}"
            match_score = 30
        elif not pct_eligible:
            status = "not_eligible"
            reason = f"Percentage {percentage}% below minimum {rules.get('minimum_percentage', 0)}%"
            match_score = 40
        elif not category_eligible:
            status = "not_eligible"
            reason = f"Category {category} not eligible for this scholarship"
            match_score = 20
        else:
            status = "eligible"
            reason = "All criteria met"
            match_score = 100

        # Calculate priority score
        priority_score = calculate_priority_score(
            {"distribution_rate": row.get("distribution_rate", 0.5),
             "award_amount": row.get("award_amount", 0),
             "deadline": row.get("deadline", "")},
            match_score, income, percentage, provided_docs
        )

        results.append({
            "id": row["id"],
            "name": row["name"],
            "provider": row["provider"],
            "amount": row["amount"],
            "deadline": row["deadline"],
            "status": status,
            "reason": reason,
            "match_score": round(match_score, 1),
            "priority_score": round(priority_score, 1),
            "required_documents": required_docs,
            "missing_documents": [doc.title() for doc in missing_docs],
            "distribution_rate": row.get("distribution_rate", 0.5),
            "award_amount": row.get("award_amount", 0),
            "portal_type": row.get("portal_type", "other"),
            "instructions": json.loads(row["instructions"]) if row.get("instructions") else []
        })

    # Sort: eligible first (by priority_score), then more_info_needed, then not_eligible
    status_order = {"eligible": 0, "more_info_needed": 1, "not_eligible": 2}
    results.sort(key=lambda x: (status_order[x["status"]], -x["priority_score"]))

    # Add rank
    for i, result in enumerate(results):
        result["rank"] = i + 1

    return {"results": results}

@router.get("/{scholarship_id}/checklist")
async def get_scholarship_checklist(scholarship_id: str, documents_provided: str = ""):
    """Get per-scholarship document checklist comparing required vs user's documents"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM scholarships WHERE id = ?", (scholarship_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Scholarship not found")

    required_docs = json.loads(row["required_documents"])
    provided_normalized = [doc.strip().lower() for doc in documents_provided.lower().split(",") if doc.strip()] if documents_provided else []

    checklist = []
    for doc in json.loads(row["required_documents"]):
        doc_lower = doc.lower()
        is_confirmed = doc.lower() in [p.lower() for p in documents_provided.lower().split(",") if doc.strip()] if documents_provided else False

        checklist.append({
            "name": doc.title(),
            "status": "valid" if doc.lower() in [p.lower() for p in documents_provided.split(",") if p.strip()] else "missing",
            "required": True,
            "is_expiring": False
        })

    return {
        "scholarship_id": scholarship_id,
        "scholarship_name": row["name"],
        "checklist": checklist,
        "required_count": len(json.loads(row["required_documents"])),
        "provided_count": sum(1 for c in checklist if c["status"] == "valid"),
        "missing_count": sum(1 for c in checklist if c["status"] == "missing")
    }