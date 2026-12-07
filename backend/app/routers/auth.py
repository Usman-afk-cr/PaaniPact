from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.database import engine
from app.schemas import RegisterRequest, LoginRequest
from app.security import (
    get_current_user,
    hash_password,
    verify_password,
    create_access_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=201)
def register_user(data: RegisterRequest):
    email = str(data.email).strip().lower()
    hashed_password = hash_password(data.password)

    try:
        with engine.begin() as connection:
            user_id = connection.execute(
                text("""
                    INSERT INTO appusers
                    (fullname, email, passwordhash, phone, role)
                    VALUES
                    (:name, :email, :password, :phone, :role)
                    RETURNING userid
                """),
                {
                    "name": data.full_name.strip(),
                    "email": email,
                    "password": hashed_password,
                    "phone": data.phone,
                    "role": data.role,
                },
            ).scalar_one()

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        )

    return {
        "message": "Account created successfully",
        "user_id": user_id,
        "role": data.role,
    }


@router.post("/login")
def login_user(data: LoginRequest):
    email = str(data.email).strip().lower()

    with engine.connect() as connection:
        user = (
            connection.execute(
                text("""
                    SELECT userid, fullname, email,
                           passwordhash, role, isactive
                    FROM appusers
                    WHERE email = :email
                """),
                {"email": email},
            )
            .mappings()
            .first()
        )

    if not user or not verify_password(data.password, user["passwordhash"]):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    if not user["isactive"]:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive",
        )

    token = create_access_token(user["userid"])

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "user_id": user["userid"],
            "full_name": user["fullname"],
            "email": user["email"],
            "role": user["role"],
        },
    }


@router.get("/me")
def get_my_profile(user=Depends(get_current_user)):
    return {
        "message": "Authenticated successfully",
        "user": user,
    }