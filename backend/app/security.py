
import os
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from dotenv import load_dotenv
from sqlalchemy import text

from app.database import engine

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
)

if not SECRET_KEY or SECRET_KEY == "REPLACE_WITH_YOUR_SECRET_KEY":
    raise RuntimeError("Set a secure JWT_SECRET_KEY in .env")

password_hash = PasswordHash.recommended()
bearer_scheme = HTTPBearer()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


def create_access_token(user_id: int) -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expires
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token"
        )

    with engine.connect() as connection:
        result = connection.execute(
            text("""
                SELECT UserID, FullName, Email, Role, IsActive
                FROM dbo.AppUsers
                WHERE UserID = :user_id
            """),
            {"user_id": user_id}
        ).mappings().first()

    if not result or not result["IsActive"]:
        raise HTTPException(
            status_code=401,
            detail="User account is inactive or does not exist"
        )

    return {
        "user_id": result["UserID"],
        "full_name": result["FullName"],
        "email": result["Email"],
        "role": result["Role"]
    }
