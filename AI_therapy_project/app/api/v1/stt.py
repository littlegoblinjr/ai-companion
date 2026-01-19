from fastapi import APIRouter, UploadFile, Depends
from app.services.stt import transcribe_audio
from app.core.deps import current_get_user


router = APIRouter(prefix = "/stt", tags = ["stt"])

@router.post("")

async def speech_to_text(
    audio: UploadFile,
    user = Depends(current_get_user)
):
    audio_bytes = await audio.read()
    text = transcribe_audio(audio_bytes)
    return {"text": text}