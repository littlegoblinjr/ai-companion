from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.core.database import get_db
from app.core.deps import current_get_user
from app.schemas.session import SessionCreate, SessionResponse
from app.crud.session import create_session , get_sessions_for_user
from app.models.user import User



router = APIRouter(
    prefix = "/sessions",
    tags = ["sessions"]
)



@router.post("")
async def create_new_session(
    
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    
    session = await create_session(
        db,
        user_id =  current_user.id,
        #title = data.title
        
    )
    return {
        "session_id": session.id
    }

@router.get("", response_model = List[SessionResponse])
async def list_sessions(
    
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    sessions = await get_sessions_for_user(
        
        db, 
        user_id = current_user.id
    )
    return sessions
