from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from app.models.user_memory import UserMemory, MemoryType
from typing import List, Optional


async def get_user_profile(db: AsyncSession, user_id: int) -> Optional[str]:
    """Get the current user profile memory content."""
    result = await db.execute(
        select(UserMemory).where(
            and_(
                UserMemory.user_id == user_id,
                UserMemory.memory_type == MemoryType.PROFILE
            )
        ).order_by(UserMemory.updated_at.desc()).limit(1)
    )
    memory = result.scalar_one_or_none()
    return memory.content if memory else None


async def update_user_profile(db: AsyncSession, user_id: int, insights: str):
    """Update or create user profile with new insights."""
    # Check if profile exists
    result = await db.execute(
        select(UserMemory).where(
            and_(
                UserMemory.user_id == user_id,
                UserMemory.memory_type == MemoryType.PROFILE
            )
        )
    )
    existing = result.scalar_one_or_none()
    
    if existing:
        existing.content = insights
        await db.commit()
    else:
        new_profile = UserMemory(
            user_id=user_id,
            memory_type=MemoryType.PROFILE,
            content=insights
        )
        db.add(new_profile)
        await db.commit()


async def get_recent_session_summaries(
    db: AsyncSession, 
    user_id: int, 
    limit: int = 3
) -> List[dict]:
    """Get the most recent session summaries for a user."""
    result = await db.execute(
        select(UserMemory).where(
            and_(
                UserMemory.user_id == user_id,
                UserMemory.memory_type == MemoryType.SESSION_SUMMARY
            )
        ).order_by(UserMemory.created_at.desc()).limit(limit)
    )
    memories = result.scalars().all()
    
    return [
        {
            "content": m.content,
            "created_at": m.created_at,
            "session_id": m.session_id
        }
        for m in memories
    ]


async def create_session_summary(
    db: AsyncSession,
    user_id: int,
    session_id: int,
    summary: str
):
    """Store a session summary."""
    memory = UserMemory(
        user_id=user_id,
        session_id=session_id,
        memory_type=MemoryType.SESSION_SUMMARY,
        content=summary
    )
    db.add(memory)
    await db.commit()


async def delete_user_memories(db: AsyncSession, user_id: int):
    """Delete all memories for a user (for privacy/reset)."""
    await db.execute(
        select(UserMemory).where(UserMemory.user_id == user_id)
    )
    await db.commit()
