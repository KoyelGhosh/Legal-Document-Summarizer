import os
from dotenv import load_dotenv

load_dotenv()

import fitz  # PyMuPDF for PDFs
import pytesseract # For Images
from PIL import Image
from google import genai

# Initialize the new Gemini Client
# (Best practice is to use os.environ.get("GEMINI_API_KEY") in production)
 
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY")) # Replace with your actual API key

def process_uploaded_file(file_path, file_type):
    """
    Extracts text from uploaded PDF, DOCX, or Image files.
    """
    extracted_text = ""
    
    if file_type == "pdf":
        doc = fitz.open(file_path)
        for page in doc:
            extracted_text += page.get_text()
            
    elif file_type in ["png", "jpg", "jpeg"]:
        image = Image.open(file_path)
        extracted_text = pytesseract.image_to_string(image)
        
    elif file_type == "docx":
        import docx
        doc = docx.Document(file_path)
        extracted_text = "\n".join([para.text for para in doc.paragraphs])
        
    else:
        raise ValueError(f"Unsupported file type: {file_type}")
        
    return extracted_text

def generate_chat_response(user_question, document_context, chat_history=None):
    """
    Generates an answer using the document context and the modern Gemini SDK.
    """
    history_text = ""
    if chat_history:
        history_text = "PREVIOUS CHAT HISTORY:\n" + "\n".join(chat_history) + "\n\n"

    prompt = f"""
    You are an expert legal AI assistant. 
    Answer the user's question using ONLY the provided document context below. 
    If the answer is not contained in the context, you must reply: "I cannot answer this based on the provided document."

    {history_text}
    
    DOCUMENT CONTEXT:
    {document_context}

    USER QUESTION:
    {user_question}
    """
    
    # The new SDK syntax for generating content
    response = client.models.generate_content(
        model='gemini-flash-latest',
        contents=prompt
    )
    
    return response.text