
from fastapi import APIRouter, Depends

from dependencies.auth import (
    get_current_user,
    require_admin
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@router.get("/me")
def get_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "status": "success",
        "user": current_user
    }


@router.get("/admin-check")
def check_admin(
    admin: dict = Depends(require_admin)
):
    return {
        "status": "success",
        "message": "Administrator access granted",
        "user": admin
    }
