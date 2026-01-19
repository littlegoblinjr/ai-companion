from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select 
from app.models.message import Messages



async def create_message(
    
    db: AsyncSession,
    *,
    session_id:int,
    role:str,
    content:str
):
    
    message = Messages(
        
        session_id = session_id,
        role = role,
        content = content
    )
    
    db.add(message)
    await db.commit()
    await db.refresh(message)
    
    return message

async def get_messages_for_session(
    db:AsyncSession,
    session_id:int,
    limit:int = 20
):
    
    result = await db.execute(
        select(Messages)
        .where(Messages.session_id == session_id)
        .order_by(Messages.created_at.asc())
        .limit(limit)
    )
    
    return result.scalars().all()