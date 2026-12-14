from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/income", tags=["Income"])

@router.post("", response_model=schemas.IncomeResponse, status_code=status.HTTP_201_CREATED)
def create_income(
    income_in: schemas.IncomeCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        parsed_date = datetime.strptime(income_in.date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD."
        )

    new_income = models.Income(
        user_id=current_user.id,
        source=income_in.source,
        amount=income_in.amount,
        date=parsed_date
    )
    
    db.add(new_income)
    db.commit()
    db.refresh(new_income)
    return new_income

@router.get("", response_model=List[schemas.IncomeResponse])
def get_incomes(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Income).filter(models.Income.user_id == current_user.id)
    if start_date:
        try:
            parsed_start = datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.filter(models.Income.date >= parsed_start)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format.")
    if end_date:
        try:
            parsed_end = datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.filter(models.Income.date <= parsed_end)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format.")

    return query.order_by(models.Income.date.desc()).all()

@router.put("/{income_id}", response_model=schemas.IncomeResponse)
def update_income(
    income_id: int,
    income_in: schemas.IncomeUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    income = db.query(models.Income).filter(
        models.Income.id == income_id,
        models.Income.user_id == current_user.id
    ).first()

    if not income:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income not found.")

    if income_in.date is not None:
        try:
            income.date = datetime.strptime(income_in.date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Expected YYYY-MM-DD.")

    if income_in.source is not None:
        income.source = income_in.source

    if income_in.amount is not None:
        income.amount = income_in.amount

    db.commit()
    db.refresh(income)
    return income

@router.delete("/{income_id}", status_code=status.HTTP_200_OK)
def delete_income(
    income_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    income = db.query(models.Income).filter(
        models.Income.id == income_id,
        models.Income.user_id == current_user.id
    ).first()

    if not income:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income not found.")

    db.delete(income)
    db.commit()
    return {"status": "success", "message": "Income deleted successfully.", "deleted_id": income_id}
