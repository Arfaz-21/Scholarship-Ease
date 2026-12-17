import sqlite3
from pathlib import Path

# Database file path
DB_PATH = Path(__file__).parent.parent / "database" / "scholarships.db"

def get_db_connection():
    """Create a database connection with row factory"""
    # Ensure database directory exists
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize and create database tables"""
    conn = get_db_connection()
    cursor = conn.cursor()

    # Create documents table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            document_type TEXT DEFAULT '',
            file_path TEXT,
            status TEXT DEFAULT 'pending',
            extracted_data_json TEXT,
            aadhaar_last4 TEXT
        )
    """)

    cursor.execute("PRAGMA table_info(documents)")
    existing_cols = {row[1] for row in cursor.fetchall()}
    if "document_type" not in existing_cols:
        cursor.execute("ALTER TABLE documents ADD COLUMN document_type TEXT DEFAULT ''")

    # Create user profiles table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_profiles (
            id TEXT PRIMARY KEY,
            name TEXT,
            aadhaar_last4 TEXT,
            income REAL,
            percentage REAL,
            category TEXT,
            documents_provided TEXT
        )
    """)

    # Create scholarships table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS scholarships (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            provider TEXT,
            amount TEXT,
            deadline TEXT,
            required_documents TEXT,
            eligibility_rules TEXT
        )
    """)

    conn.commit()
    conn.close()

    print("Database tables created successfully")
