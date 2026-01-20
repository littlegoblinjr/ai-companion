from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.schemas.user import UserResponse
from app.core.deps import current_get_user
from app.models.user import User


router = APIRouter(prefix = "/users", tags = ["users"])


@router.get("/me", response_model  = UserResponse)

def read_me(
    current_user: User = Depends(current_get_user)
):
    return current_user