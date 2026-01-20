import os
import sys

# --- ENVIRONMENT CONFIGURATION ---
# Set paths before importing any services that might load models
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


PIPER_ESPEAK_PATH = os.path.join(PROJECT_ROOT, "espeak-ng.dll")
if os.path.exists(PIPER_ESPEAK_PATH):
    os.environ["PHONEMIZER_ESPEAK_LIBRARY"] = PIPER_ESPEAK_PATH

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import auth, users, sessions, conversations, tts, stt, memory
from app.core.database import engine, Base
from app.services.stt import load_model
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Local dev
        "http://localhost",       # Docker Frontend (Port 80)
        "http://127.0.0.1",
        "http://localhost:80"
    ],
    allow_credentials=True,
    allow_methods=["*"],  # IMPORTANT
    allow_headers=["*"],  # IMPORTANT
)

@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✅ Database tables ensured")
    
    load_model()
    


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(sessions.router)
app.include_router(conversations.router)
app.include_router(tts.router)
app.include_router(stt.router)
app.include_router(memory.router)

# --- STATIC FILE SERVING (Deployment) ---
# Serve static assets (JS, CSS, images) from the build directory
if os.path.isdir("/app/static"):
    # Mount assets folder
    if os.path.isdir("/app/static/assets"):
        app.mount("/assets", StaticFiles(directory="/app/static/assets"), name="assets")

    # Catch-all route to serve index.html for client-side routing (SPA behavior)
    @app.get("/{full_path:path}")
    async def serve_react_app(full_path: str):
        # 1. Check if the requested file exists in static root (e.g. vite.svg, favicon.ico)
        file_path = os.path.join("/app/static", full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        
        # 2. Otherwise, serve index.html (React Router handles the rest)
        index_path = "/app/static/index.html"
        if os.path.exists(index_path):
            return FileResponse(index_path)
            
        return {"error": "Frontend build not found. Did you run the multi-stage Docker build?"}

