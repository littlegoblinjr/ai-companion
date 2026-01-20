from fastapi import APIRouter, Depends
from fastapi.responses import Response, StreamingResponse
from app.services.tts import generate_speech
from app.core.deps import current_get_user
from app.schemas.tts_request import TTSRequest
router = APIRouter(prefix="/tts", tags=["tts"])


@router.post("")
async def text_to_speech(
    text: TTSRequest,
    user = Depends(current_get_user)
):
    # Returns MP3 audio as a single blob
    audio_bytes = await generate_speech(text.text, speed=text.speed, speaker=text.speaker)
    return Response(content=audio_bytes, media_type="audio/mpeg")