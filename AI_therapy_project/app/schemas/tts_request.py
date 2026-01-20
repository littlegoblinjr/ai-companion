from pydantic import BaseModel

class TTSRequest(BaseModel):
    text: str
    speed: float = 1.0
    speaker: str = "jo"