from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import current_get_user
from app.schemas.message import MessageCreate, MessageResponse
from app.crud.message import create_message
from app.services.conversation import generate_ai_reply
from app.models.user import User

router = APIRouter(
    prefix = "/conversations",
    tags = ["conversations"]
)

@router.post("/{session_id}/message", response_model = MessageResponse)
async def send_message(
    session_id: int, 
    data: MessageCreate,
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    
    await create_message(
        db,
        session_id=session_id,
        role = "user",
        content = data.content
    )
    
    
    ai_text, speed = await generate_ai_reply(
        db,
        session_id = session_id,
        user_message = data.content,
        metadata = data.metadata,
        speaker = data.metadata.get("speaker", "jo") if data.metadata else "jo",
        user_id = current_user.id
    )
    
    ai_message = await create_message(
        db,
        session_id = session_id,
        role = "assistant",
        content = ai_text
    )

    ai_message.suggested_speed = speed

    return ai_message