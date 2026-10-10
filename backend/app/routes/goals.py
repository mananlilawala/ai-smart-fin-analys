from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/goals", tags=["Goals"])

@router.post("", response_model=schemas.GoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(
    goal_in: schemas.GoalCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        parsed_date = datetime.strptime(goal_in.target_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD."
        )

    # Use current savings as the default current_amount if available
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()
    
    current_amt = float(baseline.current_savings) if baseline else 0.0

    new_goal = models.FinancialGoal(
        user_id=current_user.id,
        goal_name=goal_in.goal_name,
        target_amount=goal_in.target_amount,
        current_amount=current_amt,
        target_date=parsed_date
    )
    
    db.add(new_goal)
    db.commit()
    db.refresh(new_goal)
    return new_goal

@router.get("", response_model=List[schemas.GoalResponse])
def get_goals(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    goals = db.query(models.FinancialGoal).filter(
        models.FinancialGoal.user_id == current_user.id
    ).order_by(models.FinancialGoal.created_at.desc()).all()
    
    return goals
