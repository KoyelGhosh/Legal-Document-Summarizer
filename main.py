import os
import shutil
from dotenv import load_dotenv
from typing import List
from fastapi import BackgroundTasks, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv()

app = FastAPI(title="ClauseBusters API")

MONGODB_URL = os.getenv("MONGODB_URL")
mongo_client = AsyncIOMotorClient(MONGODB_URL)
db = mongo_client["legal-doc-summarizer_db"]  # Database name
documents_collection = db["documents"]  # Collection name

# Ensure the uploads directory exists on disk
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# 1. Allow frontend origin (React on http://localhost:5173)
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


# Helper function: Simulated background task for ML processing
async def process_document_background(file_path: str, filename: str, doc_id: str):
    print(f"[Background Task] Starting ML processing for: {filename}...")
    # ----------------------------------------------------
    # MEMBER 3'S ML CODE WILL GO HERE LATER
    # e.g., extract_text(file_path) -> generate_embeddings() -> store_in_vector_db()
    # ----------------------------------------------------
    print(f"[Background Task] Finished processing: {filename}")


# 2. Define Request/Response Pydantic Models for Data Validation
class QuestionRequest(BaseModel):
    question: str


class ChatResponse(BaseModel):
    answer: str
    source: str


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


# Route 1: POST /upload with Background Processing
@app.post("/upload")
async def upload_file(
    background_tasks: BackgroundTasks, file: UploadFile = File(...)
):
    # Validate file type
    allowed_types = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "image/png",
        "image/jpeg",
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a PDF, DOCX, or Image.",
        )

    # Save the file bytes to disk
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 1. Prepare document metadata record for MongoDB
    doc_record = {
        "filename": file.filename,
        "content_type": file.content_type,
        "saved_at": file_path,
        "status": "processing",  # Status indicator for background task
        "summary_data": None,  # Will be populated by ML task later
    }

    # 2. Insert into MongoDB Atlas collection
    result = await documents_collection.insert_one(doc_record)
    doc_id = str(result.inserted_id)

    # 3. Trigger ML processing asynchronously (passing doc_id so it can update the DB)
    background_tasks.add_task(
        process_document_background, file_path, file.filename, doc_id
    )

    # 4. Return response containing doc_id
    return {
        "doc_id": doc_id,
        "filename": file.filename,
        "content_type": file.content_type,
        "saved_at": file_path,
        "message": "File uploaded successfully! Metadata saved to MongoDB and ML processing started in background.",
    }

# Route 2: GET /documents (Lists all files uploaded so far)
@app.get("/documents")
async def list_documents():
    try:
        docs = []
        # Query MongoDB for documents, projecting the fields we want to return
        cursor = documents_collection.find({}, {"_id": 0, "filename": 1, "status": 1, "saved_at": 1})
        async for doc in cursor:
            docs.append(doc)

        return {"total_files": len(docs), "documents": docs}
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Could not read database: {str(e)}"
        )


# Route 3: GET /summary
@app.get("/summary", response_model=SummaryResponse)
def get_summary():
    return {
        "summary": "This is a standard non-disclosure agreement (NDA) outlining confidentiality terms between parties.",
        "statistics": {
            "pages": "5",
            "words": "1,250",
            "risk_level": "Medium Risk",
        },
        "key_points": [
            "Confidentiality obligation lasts for 3 years.",
            "Governing law is standard jurisdiction.",
            "Breach of terms leads to monetary penalties.",
        ],
        "important_clauses": [
            {"name": "Termination Clause", "risk": "High"},
            {"name": "Liability Limit", "risk": "Medium"},
        ],
    }


# Route 4: POST /chat
@app.post("/chat", response_model=ChatResponse)
async def chat_with_doc(request: QuestionRequest):
    user_query = request.question.strip()

    if not user_query:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    return {
        "answer": f"Based on the uploaded document, regarding '{user_query}': The agreement states that standard notice must be given 30 days prior to termination.",
        "source": "Section 4.2 - Termination & Liability Terms",
    }


# Route 5: GET /download-summary
@app.get("/download-summary")
def download_summary():
    return {"message": "Summary file ready for download."}