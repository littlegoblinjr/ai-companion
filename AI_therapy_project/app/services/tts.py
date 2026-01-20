import edge_tts
import asyncio

DEFAULT_VOICE = "en-US-JennyNeural"

# Simple mapping for internal speaker names to EdgeTTS voices
VOICE_MAP = {
    "jo": "en-US-JennyNeural",
    "dave": "en-US-GuyNeural",
    "default": "en-US-JennyNeural"
}

async def generate_speech(text: str, speed: float = 1.0, speaker: str = "jo") -> bytes:
    voice = VOICE_MAP.get(speaker, DEFAULT_VOICE)
    
    # Speed correction: EdgeTTS uses +10% or -10% format
    rate_val = int((speed - 1.0) * 100)
    rate_str = f"{rate_val:+d}%"
    
    # Pitch modulation for "Emotional Calibration"
    # (Optional: slight pitch shift with speed to sound more natural)
    pitch_val = int((speed - 1.0) * 20)
    pitch_str = f"{pitch_val:+d}Hz"
    
    communicate = edge_tts.Communicate(text, voice, rate=rate_str, pitch=pitch_str)
    
    audio_data = b""
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_data += chunk["data"]
            
    return audio_data


