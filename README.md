# Multimodal AI Assistant

A voice-enabled AI assistant with multimodal capabilities (Speech, Vision, Text), powered by **Groq** (Llama & Whisper) and **React**.

## Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **Groq API Key** (in `server/.env`)

## How to Run

You need to run the **Backend** and **Frontend** in two separate terminals.

### 1. Start Backend (Python)
```bash
cd server
# Install dependencies (only needed once)
pip install -r requirements.txt
# Start the server
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*Server will start at `http://localhost:8000`*

### 2. Start Frontend (React)
Open a **new** terminal window:
```bash
cd client
# Install dependencies (only needed once)
npm install
# Start the dev server
npm run dev
```
*Client will open at `http://localhost:5173`*

## Features
- **Voice Interaction**: Talk to "Hope" and hear responses.
- **Vision**: Share your screen or upload images.
- **Documents**: Upload PDF/DOCX files for analysis.
