from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.core.security import verify_token
from app.crud.user import get_user_by_id


security = HTTPBearer()

async def current_get_user(
    
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    
    
    credentials_exception = HTTPException(
        
        status_code = status.HTTP_401_UNAUTHORIZED,
        detail = "Could not validate credentials",
        headers = {"WWW-Authenticate": "Bearer"},
    )
    payload = verify_token(credentials.credentials)
    
    if payload is None:
        raise credentials_exception
    
    user = await get_user_by_id(db, user_id = int(payload.get("sub")))
    if user is None:
            raise credentials_exception
        
    return user
        
    


