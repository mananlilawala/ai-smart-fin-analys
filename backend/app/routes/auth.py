from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    clean_name = user_in.name.strip()
    if not clean_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Name/Username is required."
        )

    # Check if a user with this name already exists
    existing_user = db.query(models.User).filter(
        func.lower(models.User.name) == func.lower(clean_name)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user profile with this name/username already exists. Please choose a different name or log in."
        )
    
    # Hash password and create user
    hashed_password = auth.hash_password(user_in.password)
    new_user = models.User(
        name=clean_name,
        email=user_in.email.strip() if user_in.email and user_in.email.strip() else None,
        password_hash=hashed_password,
        currency=user_in.currency or "INR"
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.post("/login", response_model=schemas.Token)
def login(login_in: schemas.UserLogin, db: Session = Depends(get_db)):
    # Lookup by username/name or email
    identifier = (login_in.username or login_in.name or login_in.email or "").strip()
    if not identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or Name is required to sign in."
        )

    user = db.query(models.User).filter(
        (func.lower(models.User.name) == func.lower(identifier)) |
        (func.lower(models.User.email) == func.lower(identifier))
    ).first()

    if not user or not auth.verify_password(login_in.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(
        data={"sub": user.name, "name": user.name, "user_id": user.id}
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/ai-settings", response_model=schemas.AISettingsResponse)
def get_ai_settings(current_user: models.User = Depends(auth.get_current_user)):
    return {
        "ai_provider": current_user.ai_provider or "fallback",
        "ai_base_url": current_user.ai_base_url,
        "ai_model": current_user.ai_model,
        "has_api_key": bool(current_user.ai_api_key and current_user.ai_api_key.strip())
    }

@router.post("/ai-settings", response_model=schemas.AISettingsResponse)
def update_ai_settings(
    settings_in: schemas.AISettingsUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    current_user.ai_provider = settings_in.ai_provider
    current_user.ai_base_url = settings_in.ai_base_url
    current_user.ai_model = settings_in.ai_model
    
    # Only update the API key if it's explicitly sent (not None)
    if settings_in.ai_api_key is not None:
        val = settings_in.ai_api_key.strip()
        if val == "__CLEAR__":
            current_user.ai_api_key = None
        elif val:
            current_user.ai_api_key = val
        
    db.commit()
    db.refresh(current_user)
    return {
        "ai_provider": current_user.ai_provider or "fallback",
        "ai_base_url": current_user.ai_base_url,
        "ai_model": current_user.ai_model,
        "has_api_key": bool(current_user.ai_api_key and current_user.ai_api_key.strip())
    }

