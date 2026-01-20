from pydantic import BaseModel
from datetime import datetime

class MessageCreate(BaseModel):
    content: str
    metadata: dict = None
    
    
class MessageResponse(BaseModel):
    
    id: int
    role: str
    content: str
    suggested_speed: float = 1.0
    created_at: datetime
    
    class Config:
        
        from_attributes = True
        
    