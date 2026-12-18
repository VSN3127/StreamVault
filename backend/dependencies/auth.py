
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from services.supabase_client import supabase

security = HTTPBearer(auto_error=False)


# Verify logged-in user
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    token = credentials.credentials

    try:
        response = supabase.auth.get_user(token)
        user = response.user

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token"
        )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid user"
        )

    try:
        result = (
            supabase.table("profiles")
            .select("id, full_name, role")
            .eq("id", user.id)
            .execute()
        )

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to verify user profile"
        )

    if not result.data:
        raise HTTPException(
            status_code=403,
            detail="User profile not found"
        )

    profile = result.data[0]

    return {
        "id": user.id,
        "email": user.email,
        "full_name": profile["full_name"],
        "role": profile["role"]
    }


# Verify administrator
def require_admin(
    current_user: dict = Depends(get_current_user)
):

    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access required"
        )

    return current_user
