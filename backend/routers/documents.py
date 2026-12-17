from fastapi import APIRouter, UploadFile, File, Form, HTTPException
import uuid
import json
import os
from database import get_db_connection
from ocr import ocr_processor

router = APIRouter()

UPLOAD_DIR = "uploads"


@router.get("")
@router.get("/")
async def list_documents():
    """Get all uploaded documents from SQLite."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT id, filename, document_type, status, extracted_data_json, aadhaar_last4 FROM documents"
    )
    rows = cursor.fetchall()
    conn.close()

    documents = []
    for row in rows:
        documents.append({
            "id": row["id"],
            "filename": row["filename"],
            "document_type": row["document_type"] or "",
            "status": row["status"],
            "extracted_data": json.loads(row["extracted_data_json"]) if row["extracted_data_json"] else None,
            "aadhaar_last4": row["aadhaar_last4"],
        })

    return documents


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    documentType: str = Form(""),
):
    """Upload a document for OCR processing"""
    document_id = f"doc_{uuid.uuid4().hex[:8]}"

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(UPLOAD_DIR, f"{document_id}_{file.filename}")

    try:
        with open(file_path, "wb") as f:
            f.write(await file.read())
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO documents (id, filename, document_type, file_path, status)
            VALUES (?, ?, ?, ?, ?)
        """, (document_id, file.filename, documentType.strip(), file_path, 'uploaded'))
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to save document to database: {str(e)}")
    finally:
        conn.close()

    return {
        "id": document_id,
        "filename": file.filename,
        "document_type": documentType.strip(),
        "status": "uploaded",
        "message": "Document uploaded successfully. OCR processing pending."
    }

@router.post("/{document_id}/process")
async def process_document(document_id: str):
    """Process the saved document with real OCR (reads file_path from DB)."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM documents WHERE id = ?", (document_id,))
    doc = cursor.fetchone()

    if not doc:
        conn.close()
        raise HTTPException(status_code=404, detail="Document not found")

    # Use the file already saved by /upload — no second upload needed.
    file_path = doc["file_path"]
    if not file_path or not os.path.exists(file_path):
        conn.close()
        raise HTTPException(status_code=404, detail="Uploaded file not found on disk")

    try:
        # Run real OCR on the saved file (handles images + PDFs)
        doc_type = doc["document_type"] if "document_type" in doc.keys() else ""
        extracted_data = ocr_processor.process_document(file_path, document_type=doc_type or "")

        # Update document in database
        cursor.execute("""
            UPDATE documents
            SET status = 'processed',
                extracted_data_json = ?,
                aadhaar_last4 = ?
            WHERE id = ?
        """, (json.dumps(extracted_data), extracted_data.get("aadhaar_last4", ""), document_id))
        conn.commit()

    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")
    finally:
        conn.close()

    return {
        "id": document_id,
        "status": "processed",
        "extracted_data": extracted_data
    }

@router.get("/{document_id}")
async def get_document(document_id: str):
    """Get document details"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM documents WHERE id = ?", (document_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    doc_data = dict(row)
    if doc_data["extracted_data_json"]:
        doc_data["extracted_data"] = json.loads(doc_data["extracted_data_json"])

    return doc_data

@router.put("/{document_id}/confirm")
async def confirm_document(document_id: str, data: dict):
    """Confirm and save extracted data"""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM documents WHERE id = ?", (document_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        cursor.execute("""
            UPDATE documents
            SET status = 'confirmed',
                extracted_data_json = ?
            WHERE id = ?
        """, (json.dumps(data), document_id))
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to confirm document: {str(e)}")
    finally:
        conn.close()

    return {
        "id": document_id,
        "status": "confirmed",
        "extracted_data": data
    }
