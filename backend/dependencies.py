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
    """Requer autenticação via session token (UUID)"""
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Find session in database
        session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        
        if not session_doc:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        # Check if session expired
        expires_at = session_doc.get('expires_at')
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        
        if expires_at < datetime.now(timezone.utc):
            # Delete expired session
            await db.user_sessions.delete_one({"session_token": session_token})
            raise HTTPException(status_code=401, detail="Session expired")
        
        # Get user from database
        user_id = session_doc.get('user_id')
        user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
        
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        
        # Parse datetime
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        
        return User(**user_doc)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")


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
