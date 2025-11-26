"""
Dependências compartilhadas (auth, permissões, etc)
"""
from fastapi import HTTPException, Cookie, Depends
from typing import Optional, List
import jwt
from datetime import datetime, timezone
from config import db, JWT_SECRET, JWT_ALGORITHM
from models.auth import User
from models.base import UserRole


async def require_auth(session_token: Optional[str] = Cookie(None)) -> User:
    """Requer autenticação via cookie JWT"""
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Decode JWT
        payload = jwt.decode(session_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        # Get user from database
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        
        # Parse datetime
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def require_role(allowed_roles: List[UserRole]):
    """Dependency factory que requer roles específicas"""
    async def role_checker(user: User = Depends(require_auth)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=403, 
                detail=f"Insufficient permissions. Required roles: {[r.value for r in allowed_roles]}"
            )
        return user
    return role_checker
