import os
import sys

# --- ENVIRONMENT CONFIGURATION ---
# Set paths before importing any services that might load models
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEUTTS_AIR_PATH = os.path.join(PROJECT_ROOT, "neutts-air")
HF_CACHE_PATH = os.path.join(NEUTTS_AIR_PATH, "hf-cache")

if os.path.exists(HF_CACHE_PATH):
    os.environ["HF_HOME"] = HF_CACHE_PATH
    os.environ["HF_HUB_CACHE"] = os.path.join(HF_CACHE_PATH, "hub")

PIPER_ESPEAK_PATH = os.path.join(PROJECT_ROOT, "espeak-ng.dll")
if os.path.exists(PIPER_ESPEAK_PATH):
    os.environ["PHONEMIZER_ESPEAK_LIBRARY"] = PIPER_ESPEAK_PATH

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import auth, users, sessions, conversations, tts, stt, memory
from app.core.database import engine, Base
from app.services.stt import load_model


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
    
    # Pre-load NeuTTS Air model
    from app.services.tts import get_tts
    get_tts()

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(sessions.router)
app.include_router(conversations.router)
app.include_router(tts.router)
app.include_router(stt.router)
app.include_router(memory.router)
