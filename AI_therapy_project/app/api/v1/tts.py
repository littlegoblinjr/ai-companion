from fastapi import APIRouter, Depends
from fastapi.responses import Response, StreamingResponse
from app.services.tts import generate_speech_stream
from app.core.deps import current_get_user
from app.schemas.tts_request import TTSRequest
router = APIRouter(prefix="/tts", tags=["tts"])


@router.post("")
async def text_to_speech(
    text: TTSRequest,
    user = Depends(current_get_user)
):
    # Returns a stream of raw 16-bit PCM (24kHz)
    return StreamingResponse(
        generate_speech_stream(text.text, speed=text.speed, speaker=text.speaker),
        media_type="audio/l16; rate=24000"
    )