from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/expenses", tags=["Expenses"])

@router.post("", response_model=schemas.ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    expense_in: schemas.ExpenseCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        parsed_date = datetime.strptime(expense_in.date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD."
        )

    # Resolve category case-insensitively
    category = db.query(models.Category).filter(
        func.lower(models.Category.name) == func.lower(expense_in.category_name.strip())
    ).first()
    
    if not category:
        # Default to 'Other' if category not recognized
        category = db.query(models.Category).filter(models.Category.name == "Other").first()
        if not category:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Default 'Other' category is missing from the database."
            )

    new_expense = models.Expense(
        user_id=current_user.id,
        category_id=category.id,
        merchant=expense_in.merchant,
        amount=expense_in.amount,
        date=parsed_date,
        payment_method=expense_in.payment_method,
        source=models.ExpenseSource.manual
    )
    
    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)
    
    return schemas.ExpenseResponse(
        id=new_expense.id,
        category_id=new_expense.category_id,
        category_name=category.name,
        merchant=new_expense.merchant,
        amount=float(new_expense.amount),
        date=new_expense.date,
        payment_method=new_expense.payment_method,
        source=new_expense.source.value if hasattr(new_expense.source, 'value') else new_expense.source,
        created_at=new_expense.created_at
    )

@router.get("", response_model=List[schemas.ExpenseResponse])
def get_expenses(
    category: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Expense).filter(models.Expense.user_id == current_user.id)
    
    if category:
        query = query.join(models.Category).filter(
            func.lower(models.Category.name) == func.lower(category.strip())
        )
        
    if start_date:
        try:
            parsed_start = datetime.strptime(start_date, "%Y-%m-%d").date()
            query = query.filter(models.Expense.date >= parsed_start)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format.")
            
    if end_date:
        try:
            parsed_end = datetime.strptime(end_date, "%Y-%m-%d").date()
            query = query.filter(models.Expense.date <= parsed_end)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format.")

    expenses = query.order_by(models.Expense.date.desc()).all()
    
    return [
        schemas.ExpenseResponse(
            id=e.id,
            category_id=e.category_id,
            category_name=e.category.name,
            merchant=e.merchant,
            amount=float(e.amount),
            date=e.date,
            payment_method=e.payment_method,
            source=e.source.value if hasattr(e.source, 'value') else e.source,
            created_at=e.created_at
        )
        for e in expenses
    ]

@router.put("/{expense_id}", response_model=schemas.ExpenseResponse)
def update_expense(
    expense_id: int,
    expense_in: schemas.ExpenseUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id,
        models.Expense.user_id == current_user.id
    ).first()

    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found.")

    if expense_in.date is not None:
        try:
            expense.date = datetime.strptime(expense_in.date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Expected YYYY-MM-DD.")

    if expense_in.category_name is not None:
        category = db.query(models.Category).filter(
            func.lower(models.Category.name) == func.lower(expense_in.category_name.strip())
        ).first()
        if not category:
            category = db.query(models.Category).filter(models.Category.name == "Other").first()
        if category:
            expense.category_id = category.id

    if expense_in.merchant is not None:
        expense.merchant = expense_in.merchant

    if expense_in.amount is not None:
        expense.amount = expense_in.amount

    if expense_in.payment_method is not None:
        expense.payment_method = expense_in.payment_method

    db.commit()
    db.refresh(expense)

    category_obj = db.query(models.Category).filter(models.Category.id == expense.category_id).first()

    return schemas.ExpenseResponse(
        id=expense.id,
        category_id=expense.category_id,
        category_name=category_obj.name if category_obj else "Other",
        merchant=expense.merchant,
        amount=float(expense.amount),
        date=expense.date,
        payment_method=expense.payment_method,
        source=expense.source.value if hasattr(expense.source, 'value') else expense.source,
        created_at=expense.created_at
    )

@router.delete("/{expense_id}", status_code=status.HTTP_200_OK)
def delete_expense(
    expense_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id,
        models.Expense.user_id == current_user.id
    ).first()

    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found.")

    db.delete(expense)
    db.commit()
    return {"status": "success", "message": "Expense deleted successfully.", "deleted_id": expense_id}
