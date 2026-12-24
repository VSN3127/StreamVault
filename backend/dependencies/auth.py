import hashlib
import threading
import time

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from services.supabase_client import supabase

security = HTTPBearer(auto_error=False)

AUTH_CACHE_TTL_SECONDS = 45
_auth_cache: dict[str, tuple[float, dict]] = {}
_auth_cache_lock = threading.Lock()


def _token_cache_key(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _get_cached_user(key: str):
    now = time.monotonic()
    with _auth_cache_lock:
        entry = _auth_cache.get(key)
        if not entry:
            return None
        expires_at, user_data = entry
        if now >= expires_at:
            _auth_cache.pop(key, None)
            return None
        return dict(user_data)


def _set_cached_user(key: str, token: str, user_data: dict):
    ttl = AUTH_CACHE_TTL_SECONDS
    try:
        payload = jwt.decode(token, options={"verify_signature": False})
        exp = payload.get("exp")
        if exp is not None:
            remaining = exp - time.time()
            if remaining <= 0:
                return
            ttl = min(ttl, remaining)
    except Exception:
        pass

    expires_at = time.monotonic() + ttl
    with _auth_cache_lock:
        # Keep memory bounded if many tokens circulate
        if len(_auth_cache) > 512:
            now = time.monotonic()
            expired = [k for k, (t, _) in _auth_cache.items() if now >= t]
            for k in expired:
                _auth_cache.pop(k, None)
            if len(_auth_cache) > 512:
                _auth_cache.clear()
        _auth_cache[key] = (expires_at, dict(user_data))


# Verify logged-in user (with short TTL cache to avoid 2 HTTPS calls per request)
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    token = credentials.credentials
    cache_key = _token_cache_key(token)

    cached = _get_cached_user(cache_key)
    if cached is not None:
        return cached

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

    user_data = {
        "id": user.id,
        "email": user.email,
        "full_name": profile["full_name"],
        "role": profile["role"]
    }

    _set_cached_user(cache_key, token, user_data)
    return user_data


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
