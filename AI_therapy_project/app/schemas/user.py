from pydantic import BaseModel, EmailStr
from datetime import datetime


class UserCreate(BaseModel):
    
    name: str
    username: str
    email: EmailStr
    password: str
    

class UserLogin(BaseModel):
    
    username: str
    password: str
    

class UserResponse(BaseModel):
    
    id: int
    name: str | None = None
    username: str
    email: EmailStr
    created_at: datetime
    
    class Config:
        from_attributes = True