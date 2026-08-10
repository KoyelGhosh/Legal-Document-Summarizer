import os
import io
import shutil
import docx
import asyncio
from typing import List
from bson import ObjectId
from dotenv import load_dotenv

from fastapi import BackgroundTasks, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
from starlette.concurrency import run_in_threadpool
from google import genai

# ReportLab imports for PDF generation
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, HRFlowable
from reportlab.lib import colors

from ml_model.pipeline import process_uploaded_file, generate_chat_response

# Load environment variables from .env
load_dotenv(override=True)

app = FastAPI(title="ClauseBusters AI Legal Summarizer")

MONGODB_URL = os.getenv("MONGODB_URL")
mongo_client = AsyncIOMotorClient(MONGODB_URL)
db = mongo_client["legal-doc-summarizer_db"]
documents_collection = db["documents"]

# Ensure upload directory exists
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Helper function to extract text with enhanced fallback for small files
def extract_text_from_file(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    extracted_text = ""

    if ext == ".docx":
        try:
            doc = docx.Document(file_path)
            extracted_text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
        except Exception as e:
            print(f"python-docx failed ({e}). Falling back to plain text reading...")
            for encoding in ["utf-8", "latin-1", "cp1252"]:
                try:
                    with open(file_path, "r", encoding=encoding, errors="ignore") as f:
                        extracted_text = f.read()
                        if extracted_text.strip():
                            break
                except Exception:
                    continue

    elif ext in [".txt", ".md", ".json", ".csv"]:
        for encoding in ["utf-8", "latin-1", "cp1252"]:
            try:
                with open(file_path, "r", encoding=encoding, errors="ignore") as f:
                    extracted_text = f.read()
                    if extracted_text.strip():
                        break
            except Exception:
                continue

    elif ext == ".pdf":
        try:
            import fitz  # PyMuPDF
            pdf_doc = fitz.open(file_path)
            pages_text = [page.get_text("text") for page in pdf_doc]
            extracted_text = "\n".join([p for p in pages_text if p.strip()])
        except Exception as pdf_err:
            print(f"PyMuPDF fallback failed: {pdf_err}")

    return extracted_text.strip()


# Background task for ML text extraction
async def process_document_background(doc_id: str, file_path: str, file_type: str):
    try:
        print(f"--> Starting background extraction for doc_id: {doc_id}")
        
        # Run process_uploaded_file in threadpool, or use extract_text_from_file fallback
        extracted_text = await run_in_threadpool(process_uploaded_file, file_path, file_type)
        
        # If extraction returned empty, try fallback reader directly
        if not extracted_text or not extracted_text.strip():
            extracted_text = extract_text_from_file(file_path)

        # Fallback placeholder if file contains minimal or non-parseable text
        if not extracted_text or not extracted_text.strip():
            filename = os.path.basename(file_path)
            extracted_text = f"Document '{filename}' was processed, but minimal text was extracted."

        await documents_collection.update_one(
            {"_id": ObjectId(doc_id)},
            {"$set": {"status": "completed", "extracted_text": extracted_text}}
        )
        print(f"--> Successfully completed extraction for doc_id: {doc_id}")
        
    except Exception as e:
        print(f"--> Primary extraction failed for doc_id: {doc_id}. Trying fallback reader... Error: {e}")
        try:
            extracted_text = extract_text_from_file(file_path)

            if not extracted_text or not extracted_text.strip():
                filename = os.path.basename(file_path)
                extracted_text = f"Document '{filename}' was processed via fallback."

            await documents_collection.update_one(
                {"_id": ObjectId(doc_id)},
                {"$set": {"status": "completed", "extracted_text": extracted_text}}
            )
            print(f"--> Fallback extraction succeeded for doc_id: {doc_id}")
        except Exception as fallback_err:
            print(f"--> Extraction completely failed for doc_id: {doc_id}. Error: {str(fallback_err)}")
            await documents_collection.update_one(
                {"_id": ObjectId(doc_id)},
                {"$set": {"status": "failed", "error": str(fallback_err)}}
            )


# Request/Response Pydantic Models
class QuestionRequest(BaseModel):
    question: str


class ChatResponse(BaseModel):
    doc_id: str
    question: str
    answer: str
    history: List[dict]


class ImportantClause(BaseModel):
    name: str
    risk: str


class Statistics(BaseModel):
    pages: str
    words: str
    risk_level: str


class SummaryResponse(BaseModel):
    summary: str
    statistics: Statistics
    key_points: List[str]
    important_clauses: List[ImportantClause]


# ----------------------------------------------------
# Endpoints
# ----------------------------------------------------

@app.get("/")
def home():
    return {"message": "ClauseBusters Backend is running!"}


# Route 1: POST /upload
@app.post("/upload")
async def upload_file(
    background_tasks: BackgroundTasks, file: UploadFile = File(...)
):
    allowed_types = {
        "application/pdf": "pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
        "text/plain": "txt",
        "image/png": "png",
        "image/jpeg": "jpeg",
        "image/jpg": "jpg",
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a PDF, DOCX, TXT, or Image.",
        )

    file_type = allowed_types[file.content_type]

    # Save file bytes to disk
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    doc_record = {
        "filename": file.filename,
        "content_type": file.content_type,
        "saved_at": file_path,
        "status": "processing",
        "extracted_text": None,
    }

    result = await documents_collection.insert_one(doc_record)
    doc_id = str(result.inserted_id)

    background_tasks.add_task(
        process_document_background, doc_id, file_path, file_type
    )

    return {
        "doc_id": doc_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "saved_at": file_path,
        "message": "File uploaded successfully! ML processing started in background.",
    }


# Route 2: GET /documents
@app.get("/documents")
async def list_documents():
    try:
        docs = []
        cursor = documents_collection.find({}, {"filename": 1, "status": 1, "saved_at": 1})
        async for doc in cursor:
            doc["_id"] = str(doc["_id"])
            docs.append(doc)

        return {"total_files": len(docs), "documents": docs}
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Could not read database: {str(e)}"
        )


# Route 3: GET /summary
@app.get("/summary")
async def get_document_summary(doc_id: str):
    if not ObjectId.is_valid(doc_id):
        raise HTTPException(status_code=400, detail="Invalid doc_id format.")

    doc = await documents_collection.find_one({"_id": ObjectId(doc_id)})
    
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if doc.get("status") == "processing":
        raise HTTPException(status_code=400, detail="Document is still being processed. Try again in a few seconds.")

    if doc.get("status") == "failed":
        raise HTTPException(status_code=400, detail=f"Extraction failed: {doc.get('error')}")

    extracted_text = doc.get("extracted_text", "")
    if not extracted_text:
        raise HTTPException(status_code=400, detail="No extracted text available for this document.")

    # 1. Return cached summary if already generated
    if doc.get("summary"):
        return {
            "doc_id": doc_id,
            "filename": doc.get("filename"),
            "summary": doc.get("summary")
        }

    # 2. Otherwise generate summary via Gemini once and store it
    try:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="GEMINI_API_KEY is missing.")

        client = genai.Client(api_key=api_key)
        
        prompt = f"""You are a professional legal assistant. Provide a concise summary, key points, and risk analysis of the following legal document:

Document Content:
{extracted_text}
"""
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=prompt,
        )

        summary_text = response.text

        # Save generated summary to MongoDB cache
        await documents_collection.update_one(
            {"_id": ObjectId(doc_id)},
            {"$set": {"summary": summary_text}}
        )

        return {
            "doc_id": doc_id,
            "filename": doc.get("filename"),
            "summary": summary_text
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate summary: {str(e)}")


# Route 4: POST /chat
@app.post("/chat", response_model=ChatResponse)
async def chat_with_document(doc_id: str, payload: QuestionRequest):
    if not ObjectId.is_valid(doc_id):
        raise HTTPException(status_code=400, detail="Invalid doc_id format.")

    doc = await documents_collection.find_one({"_id": ObjectId(doc_id)})

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if doc.get("status") == "processing":
        raise HTTPException(
            status_code=400, detail="Document is still being processed. Try again in a few seconds."
        )

    extracted_text = doc.get("extracted_text")
    if not extracted_text:
        raise HTTPException(status_code=400, detail="Text extraction failed or context is empty.")

    # Retrieve existing chat history (or default to empty list)
    chat_history = doc.get("chat_history", [])

    # Format history as context for the prompt
    history_context = ""
    for msg in chat_history[-6:]:  # Keep last 3 turns (6 messages) to fit token context window
        role = "User" if msg["role"] == "user" else "Assistant"
        history_context += f"{role}: {msg['content']}\n"

    # Build prompt with context + history + current question
    prompt = f"""You are an AI legal assistant answering questions about the following document:

--- DOCUMENT CONTEXT ---
{extracted_text}

--- PRIOR CONVERSATION HISTORY ---
{history_context}

--- USER QUESTION ---
{payload.question}

Answer the user's question concisely based on the document context and conversation history.
"""

    try:
        api_key = os.getenv("GEMINI_API_KEY")
        client = genai.Client(api_key=api_key)
        
        response = client.models.generate_content(
            model="gemini-flash-latest",
            contents=prompt,
        )
        answer = response.text

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat generation failed: {str(e)}")

    # Update MongoDB with new messages
    new_user_msg = {"role": "user", "content": payload.question}
    new_ai_msg = {"role": "assistant", "content": answer}

    await documents_collection.update_one(
        {"_id": ObjectId(doc_id)},
        {"$push": {"chat_history": {"$each": [new_user_msg, new_ai_msg]}}}
    )

    # Return answer + updated history
    updated_history = chat_history + [new_user_msg, new_ai_msg]

    return {
        "doc_id": doc_id,
        "question": payload.question,
        "answer": answer,
        "history": updated_history
    }


# Route 5: GET /download-summary
@app.get("/download-summary")
async def download_summary(doc_id: str):
    if not ObjectId.is_valid(doc_id):
        raise HTTPException(status_code=400, detail="Invalid doc_id format.")

    doc = await documents_collection.find_one({"_id": ObjectId(doc_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    summary_text = doc.get("summary")
    if not summary_text:
        raise HTTPException(status_code=400, detail="No summary available for this document.")

    filename = doc.get("filename", "Document")

    # Create an in-memory PDF buffer
    buffer = io.BytesIO()
    pdf = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Heading1"],
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=10,
    )
    body_style = ParagraphStyle(
        "BodyStyle",
        parent=styles["Normal"],
        fontSize=10,
        leading=15,
        textColor=colors.HexColor("#334155"),
        spaceAfter=10,
    )

    story = []
    
    # Document Header
    story.append(Paragraph("⚖️ ClauseBusters - AI Legal Summary", title_style))
    story.append(Paragraph(f"<b>File:</b> {filename}", body_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1"), spaceAfter=15))

    # Convert line breaks for ReportLab
    formatted_summary = summary_text.replace("\n", "<br/>")
    story.append(Paragraph(formatted_summary, body_style))

    # Build PDF in memory
    pdf.build(story)
    buffer.seek(0)

    clean_name = filename.rsplit(".", 1)[0]
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={clean_name}_Summary.pdf"
        },
    )