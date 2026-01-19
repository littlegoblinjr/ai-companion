from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class SessionCreate(BaseModel):
    title: Optional[str] = None
    
class SessionResponse(BaseModel):
    id:int
    #title: Optional[str]
    created_at: datetime
    
    class Config:
        
        from_attributes = True