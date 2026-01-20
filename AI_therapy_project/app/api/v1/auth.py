from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.user import UserCreate, UserLogin, UserResponse
from app.crud.user import get_user_by_email, get_user_by_username, get_user_by_id, create_user
from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, create_access_token


router = APIRouter(prefix = "/auth", tags = ["auth"])


@router.post("/register", response_model = UserResponse)
async def register(
    data:UserCreate,
    db:AsyncSession = Depends(get_db)
):
    
    existing = await get_user_by_email(db, data.email)
    if existing:
        raise HTTPException(status_code = 400, detail = "Email already registered")
        
    existing_user = await get_user_by_username(db, data.username)
    if existing_user:
         raise HTTPException(status_code = 400, detail = "Username already taken")
    
    
    user = await create_user(
        
        db, name=data.name, username=data.username, email = data.email, hashed_password=get_password_hash(data.password)
        
    )
    
    return user

@router.post("/login")

async def login(
    
    data:UserLogin,
    db:AsyncSession=Depends(get_db)
):
    
    print(f"Login attempt for: {data.username}")
    user = await get_user_by_username(db, data.username)
    if not user:
        print("Not found by username, checking email...")
        user = await get_user_by_email(db, data.username)
    
    if user:
         print(f"User found: {user.id} | Hash: {user.hashed_password[:10]}...")
         is_valid = verify_password(data.password, user.hashed_password)
         print(f"Password valid? {is_valid}")
    else:
         print("User not found")

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code = 401, detail = "Invalid Credentials")
    
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer"}
    
    
