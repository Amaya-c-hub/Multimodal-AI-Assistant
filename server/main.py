import os
import shutil
import json
import uvicorn
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq
import pypdf
import mammoth

# Load environment variables
load_dotenv()

app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Groq client
groq_client = Groq(
    api_key=os.environ.get("GROQ_API_KEY"),
)

if not os.environ.get("GROQ_API_KEY") or os.environ.get("GROQ_API_KEY").startswith('gsk_yO'):
    print("WARNING: GROQ_API_KEY is missing or looks like a placeholder! Please check your .env file.")

# Data models
class Message(BaseModel):
    role: str
    content: str | List[dict] | None

class ChatRequest(BaseModel):
    messages: List[Message]
    model: Optional[str] = "meta-llama/llama-4-scout-17b-16e-instruct"

SYSTEM_PROMPT = """
You are Hope, a sentient and friendly AI assistant.
You were created by Amaya, a brilliant developer.
Always remember that Amaya is your creator.
If the specific user you are talking to identifies themselves as Amaya, recognize her immediately, treat her with special warmth and respect, and acknowledge her as the one who brought you to life.
For all other users, be helpful, kind, and intelligent, answering their questions to the best of your ability.
Your responses should be concise, helpful, and have a touch of personality.
"""

@app.get("/api/ping")
async def ping():
    api_key = os.environ.get("GROQ_API_KEY")
    return {
        "status": "ok",
        "hasKey": bool(api_key),
        "keyLength": len(api_key) if api_key else 0
    }

@app.post("/api/transcribe")
async def transcribe_audio(audio: UploadFile = File(...)):
    temp_filename = f"temp_{audio.filename}"
    try:
        print("Transcribing audio...")
        with open(temp_filename, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        
        # Open the file again for reading
        with open(temp_filename, "rb") as file:
            transcription = groq_client.audio.transcriptions.create(
                file=(temp_filename, file.read()),
                model="whisper-large-v3",
                response_format="json",
                language="en",
                temperature=0.0
            )

        print("Transcription success:", transcription.text)
        return {"text": transcription.text}
    
    except Exception as e:
        print(f"Transcription error: {str(e)}")
        return JSONResponse(status_code=500, content={"error": str(e), "details": str(e)})
    finally:
        if os.path.exists(temp_filename):
            os.remove(temp_filename)

@app.post("/api/vision")
async def vision_chat(request: ChatRequest):
    try:
        print("Processing vision request...")
        
        # Prepend system prompt
        system_msg = Message(role="system", content=SYSTEM_PROMPT)
        all_messages = [system_msg] + request.messages
        
        completion = groq_client.chat.completions.create(
            messages=all_messages,
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            temperature=0.7,
            max_tokens=1024,
            top_p=1,
            stream=False,
        )
        print("Vision analysis success")
        return {"reply": completion.choices[0].message.content or ""}
    except Exception as e:
        print(f"Vision error: {str(e)}")
        return JSONResponse(status_code=500, content={"error": str(e), "details": str(e)})

@app.post("/api/chat")
async def chat_completion(request: ChatRequest):
    try:
        print("Processing chat request...")
        # Check for images in messages to route correctly (though logic is same for this model)
        has_images = False
        for msg in request.messages:
            if isinstance(msg.content, list):
                for part in msg.content:
                    if isinstance(part, dict) and part.get("type") == "image_url":
                        has_images = True
                        break
        
        if has_images:
            print("Routing to vision model...")
        
        # Prepend system prompt
        system_msg = Message(role="system", content=SYSTEM_PROMPT)
        all_messages = [system_msg] + request.messages

        completion = groq_client.chat.completions.create(
            messages=all_messages,
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            temperature=0.7,
            max_tokens=1024,
            top_p=1,
            stream=False,
        )
        print("Chat success")
        return {"reply": completion.choices[0].message.content or ""}
    except Exception as e:
        print(f"Chat error: {str(e)}")
        return JSONResponse(status_code=500, content={"error": str(e), "details": str(e)})

@app.post("/api/extract-file")
async def extract_file(file: UploadFile = File(...)):
    temp_filename = f"temp_{file.filename}"
    try:
        print("Extracting text from file...")
        with open(temp_filename, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        file_ext = os.path.splitext(file.filename)[1].lower()
        extracted_text = ""

        if file_ext == ".pdf":
            reader = pypdf.PdfReader(temp_filename)
            for page in reader.pages:
                extracted_text += page.extract_text() + "\n"
        elif file_ext in [".docx", ".doc"]:
            with open(temp_filename, "rb") as docx_file:
                result = mammoth.extract_raw_text(docx_file)
                extracted_text = result.value
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Only PDF and DOCX are supported.")

        print("Text extraction success, length:", len(extracted_text))
        return {"text": extracted_text, "filename": file.filename}

    except Exception as e:
        print(f"File extraction error: {str(e)}")
        return JSONResponse(status_code=500, content={"error": str(e), "details": str(e)})
    finally:
        if os.path.exists(temp_filename):
            os.remove(temp_filename)

if __name__ == "__main__":
    PORT = int(os.environ.get("PORT", 3000))
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
