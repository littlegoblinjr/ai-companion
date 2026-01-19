from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.session import Session
from sqlalchemy import select


async def get_or_create_active_session(db, user_id: int):
    result = await db.execute(
        select(Session).where(
            Session.user_id == user_id,
            
        )
    )

    session = result.scalar_one_or_none()

    if session:
        return session

    new_session = Session(user_id=user_id)
    db.add(new_session)
    await db.commit()
    await db.refresh(new_session)
    return new_session



async def create_session(
    
    
    db: AsyncSession,
    
    user_id: int,
    
):
    
    session = Session(
        
        user_id = user_id,
        #title = title
    )
    
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session

async def get_sessions_for_user(
    
    db:AsyncSession, user_id:int
):
    
    result = await db.execute(
        select(Session).where(Session.user_id == user_id)
    )
    return result.scalars().all()