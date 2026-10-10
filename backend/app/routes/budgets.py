from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.post("", response_model=schemas.BudgetResponse, status_code=status.HTTP_201_CREATED)
def create_or_update_budget(
    budget_in: schemas.BudgetCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Resolve category name
    category = db.query(models.Category).filter(
        func.lower(models.Category.name) == func.lower(budget_in.category_name.strip())
    ).first()
    
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category '{budget_in.category_name}' not found."
        )

    # Check if budget already exists
    existing = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.category_id == category.id
    ).first()

    if existing:
        existing.monthly_limit = budget_in.monthly_limit
        db.commit()
        db.refresh(existing)
        db_budget = existing
    else:
        new_budget = models.Budget(
            user_id=current_user.id,
            category_id=category.id,
            monthly_limit=budget_in.monthly_limit
        )
        db.add(new_budget)
        db.commit()
        db.refresh(new_budget)
        db_budget = new_budget

    return schemas.BudgetResponse(
        id=db_budget.id,
        category_id=db_budget.category_id,
        category_name=category.name,
        monthly_limit=float(db_budget.monthly_limit)
    )

@router.get("", response_model=List[schemas.BudgetResponse])
def get_budgets(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    budgets = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id
    ).all()
    
    return [
        schemas.BudgetResponse(
            id=b.id,
            category_id=b.category_id,
            category_name=b.category.name,
            monthly_limit=float(b.monthly_limit)
        )
        for b in budgets
    ]
