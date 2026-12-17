import json
from database import get_db_connection

def seed_scholarships():
    """Seed database with real Karnataka scholarships"""
    conn = get_db_connection()
    cursor = conn.cursor()

    # Check if scholarships already exist
    cursor.execute("SELECT COUNT(*) as count FROM scholarships")
    result = cursor.fetchone()
    if result["count"] > 0:
        print("Scholarships already seeded")
        conn.close()
        return

    real_scholarships = [
        {
            "id": "ksp_post_matric",
            "name": "Karnataka SSP Post-Matric",
            "provider": "Government of Karnataka",
            "amount": "₹15,000/year",
            "deadline": "2027-03-31",
            "required_documents": ["Aadhaar Card", "Income Certificate", "SSLC Marks Card", "Bank Passbook"],
            "eligibility_rules": {
                "income_limit": 800000,
                "minimum_percentage": 60
            }
        },
        {
            "id": "nsp_central_sector",
            "name": "NSP Central Sector Scheme",
            "provider": "National Scholarship Portal",
            "amount": "₹20,000/year",
            "deadline": "2027-02-28",
            "required_documents": ["Aadhaar Card", "Income Certificate", "Bank Passbook"],
            "eligibility_rules": {
                "income_limit": 800000,
                "minimum_percentage": 80
            }
        },
        {
            "id": "sbi_asha",
            "name": "SBI Asha Scholarship",
            "provider": "State Bank of India",
            "amount": "₹10,000/year",
            "deadline": "2027-04-30",
            "required_documents": ["Aadhaar Card", "Income Certificate", "SBI Passbook"],
            "eligibility_rules": {
                "income_limit": 500000,
                "minimum_percentage": 55
            }
        },
        {
            "id": "vidyasiri",
            "name": "Vidyasiri Scheme",
            "provider": "Government of Karnataka",
            "amount": "₹12,000/year",
            "deadline": "2027-05-15",
            "required_documents": ["Aadhaar Card", "Caste Certificate", "Income Certificate"],
            "eligibility_rules": {
                "income_limit": 600000,
                "minimum_percentage": 50
            }
        }
    ]

    for scholarship in real_scholarships:
        cursor.execute("""
            INSERT OR REPLACE INTO scholarships (id, name, provider, amount, deadline, required_documents, eligibility_rules)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            scholarship["id"],
            scholarship["name"],
            scholarship["provider"],
            scholarship["amount"],
            scholarship["deadline"],
            json.dumps(scholarship["required_documents"]),
            json.dumps(scholarship["eligibility_rules"])
        ))

    conn.commit()
    conn.close()
    print(f"Seeded {len(real_scholarships)} scholarships to database")

if __name__ == "__main__":
    seed_scholarships()