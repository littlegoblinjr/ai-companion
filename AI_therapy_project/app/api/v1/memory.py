from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import current_get_user
from app.models.user import User
from app.crud.message import get_messages_for_session
from app.crud.user_memory import create_session_summary, update_user_profile
from app.services.memory import generate_session_summary, extract_user_insights

router = APIRouter(
    prefix="/memory",
    tags=["memory"]
)


@router.get("/profile")
async def get_my_profile(
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    """Get your user profile insights."""
    from app.crud.user_memory import get_user_profile
    profile = await get_user_profile(db, current_user.id)
    return {"profile": profile or "No profile yet"}


@router.delete("/profile")
async def clear_my_profile(
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    """Clear your user profile."""
    await update_user_profile(db, current_user.id, "")
    return {"message": "Profile cleared"}


@router.get("/summaries")
async def get_my_summaries(
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    """Get your recent session summaries."""
    from app.crud.user_memory import get_recent_session_summaries
    summaries = await get_recent_session_summaries(db, current_user.id, limit=5)
    return {"summaries": summaries}


@router.post("/sessions/{session_id}/summarize")
async def summarize_session(
    session_id: int,
    current_user: User = Depends(current_get_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Manually trigger session summarization and profile update.
    (Normally this happens automatically, but this endpoint allows manual triggering)
    """
    # Get conversation history
    messages = await get_messages_for_session(db, session_id)
    
    if len(messages) < 2:
        return {"message": "Not enough messages to summarize"}
    
    # Convert to dict format
    message_dicts = [{"role": msg.role, "content": msg.content} for msg in messages]
    
    # Generate summary
    summary = await generate_session_summary(message_dicts)
    await create_session_summary(db, current_user.id, session_id, summary)
    
    # Update profile
    from app.crud.user_memory import get_user_profile
    current_profile = await get_user_profile(db, current_user.id)
    updated_profile = await extract_user_insights(message_dicts, current_profile)
    await update_user_profile(db, current_user.id, updated_profile)
    
    return {
        "message": "Session summarized and profile updated",
        "summary": summary
    }
