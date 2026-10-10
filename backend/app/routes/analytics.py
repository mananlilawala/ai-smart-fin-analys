from datetime import date, timedelta
from typing import List
import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/analytics", tags=["Analytics & Statistics"])

@router.get("/anomalies", response_model=List[schemas.AnomalyResponse])
def get_anomalies(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Run anomaly detection logic for the user
    # Fetch all categories
    categories = db.query(models.Category).all()
    
    for cat in categories:
        # Get all expenses for user in this category
        expenses = db.query(models.Expense).filter(
            models.Expense.user_id == current_user.id,
            models.Expense.category_id == cat.id
        ).all()
        
        # Requires >= 5 transactions to calculate statistics
        if len(expenses) >= 5:
            amounts = [float(e.amount) for e in expenses]
            mean = np.mean(amounts)
            stdev = np.std(amounts)
            
            if stdev > 0:
                for exp in expenses:
                    val = float(exp.amount)
                    z_score = (val - mean) / stdev
                    
                    if abs(z_score) > 2.5:
                        # Check if already logged
                        existing = db.query(models.Anomaly).filter(
                            models.Anomaly.expense_id == exp.id
                        ).first()
                        
                        if not existing:
                            new_anomaly = models.Anomaly(
                                user_id=current_user.id,
                                expense_id=exp.id,
                                z_score=float(z_score),
                                reason=f"Transaction amount ₹{val:.0f} is anomalous (Z-score {z_score:.2f}) for category {cat.name}."
                            )
                            db.add(new_anomaly)
                db.commit()

    # 2. Return all anomalies for user
    anomalies = db.query(models.Anomaly).filter(
        models.Anomaly.user_id == current_user.id
    ).join(models.Expense).order_by(models.Expense.date.desc()).all()

    return [
        schemas.AnomalyResponse(
            id=a.id,
            user_id=a.user_id,
            expense_id=a.expense_id,
            z_score=float(a.z_score),
            reason=a.reason,
            created_at=a.created_at,
            expense_amount=float(a.expense.amount),
            category_name=a.expense.category.name,
            merchant=a.expense.merchant,
            date=a.expense.date
        )
        for a in anomalies
    ]

@router.get("/recurring", response_model=List[schemas.RecurringExpenseResponse])
def get_recurring_expenses(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Run detection heuristics
    # Group expenses by merchant
    merchant_expenses = db.query(
        models.Expense.merchant,
        func.count(models.Expense.id)
    ).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.merchant != None,
        models.Expense.merchant != ""
    ).group_by(models.Expense.merchant).all()

    for row in merchant_expenses:
        merchant_name, count = row
        if count >= 3:
            # Fetch all expenses sorted by date
            expenses = db.query(models.Expense).filter(
                models.Expense.user_id == current_user.id,
                models.Expense.merchant == merchant_name
            ).order_by(models.Expense.date.asc()).all()
            
            # Calculate dates intervals
            intervals = []
            for i in range(1, len(expenses)):
                diff = (expenses[i].date - expenses[i-1].date).days
                intervals.append(diff)
                
            # If intervals standard deviation is small (<= 5 days), it's recurring
            avg_interval = np.mean(intervals)
            std_interval = np.std(intervals)
            
            # Additional heuristic: average interval must make sense (e.g., weekly, biweekly, monthly)
            is_recurring = False
            # Check monthly (approx 25-35 days), weekly (5-9 days), or standard dev < 5
            if std_interval <= 5.0 or (25 <= avg_interval <= 35 and std_interval <= 7.0):
                is_recurring = True
                
            if is_recurring:
                amounts = [float(e.amount) for e in expenses]
                avg_amount = np.mean(amounts)
                last_seen_date = expenses[-1].date
                
                # Check if exists in recurring_expenses table
                existing = db.query(models.RecurringExpense).filter(
                    models.RecurringExpense.user_id == current_user.id,
                    models.RecurringExpense.merchant == merchant_name
                ).first()
                
                if existing:
                    existing.avg_amount = avg_amount
                    existing.frequency_days = int(round(avg_interval))
                    existing.last_seen = last_seen_date
                else:
                    new_rec = models.RecurringExpense(
                        user_id=current_user.id,
                        merchant=merchant_name,
                        avg_amount=avg_amount,
                        frequency_days=int(round(avg_interval)),
                        last_seen=last_seen_date
                    )
                    db.add(new_rec)
                    
    db.commit()

    # 2. Return list
    recurring = db.query(models.RecurringExpense).filter(
        models.RecurringExpense.user_id == current_user.id
    ).all()
    
    return recurring

@router.get("/forecast", response_model=schemas.ForecastResponse)
def get_forecast(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    
    # Define past 3 months
    # E.g. if today is Aug, months to check: May, June, July
    # Let's extract date boundaries:
    # month_1_start is 3 months ago, month_3_end is 1 month ago
    # For a robust approach, we query user expenses and group by category and month:
    # SQL: select category_id, year(date), month(date), sum(amount) from expenses group by category_id, year(date), month(date)
    
    # Fetch all categories
    categories = db.query(models.Category).all()
    forecasts = []
    
    for cat in categories:
        # Get monthly sums in this category
        past_expenses = db.query(
            models.Expense.date,
            models.Expense.amount
        ).filter(
            models.Expense.user_id == current_user.id,
            models.Expense.category_id == cat.id,
            models.Expense.date < date(today.year, today.month, 1) # only past months
        ).all()
        
        monthly_dict = {}
        for exp_date, amount in past_expenses:
            if exp_date:
                key = (exp_date.year, exp_date.month)
                monthly_dict[key] = monthly_dict.get(key, 0.0) + float(amount or 0.0)
        
        monthly_totals = list(monthly_dict.values())
        
        # Needs >= 2 months of history
        if len(monthly_totals) >= 2:
            sums = monthly_totals
            # take average of last months (up to 3)
            recent_sums = sums[-3:]
            predicted = np.mean(recent_sums)
            
            predicted_low = predicted * 0.9
            predicted_high = predicted * 1.1
            predicted_month = date(today.year, today.month, 1) + timedelta(days=32) # next month approx
            
            # Save/update prediction record
            existing = db.query(models.Prediction).filter(
                models.Prediction.user_id == current_user.id,
                models.Prediction.category_id == cat.id
            ).first()
            
            if existing:
                existing.predicted_month = predicted_month
                existing.predicted_low = predicted_low
                existing.predicted_high = predicted_high
            else:
                new_pred = models.Prediction(
                    user_id=current_user.id,
                    category_id=cat.id,
                    predicted_month=predicted_month,
                    predicted_low=predicted_low,
                    predicted_high=predicted_high
                )
                db.add(new_pred)
                
            forecasts.append(
                schemas.ForecastItem(
                    category_name=cat.name,
                    predicted_low=round(predicted_low, 2),
                    predicted_high=round(predicted_high, 2),
                    predicted_month=predicted_month
                )
            )
            
    db.commit()
    return {"forecasts": forecasts}
