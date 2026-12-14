import calendar
from datetime import date, datetime, timedelta
from typing import List, Optional, Dict, Any
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, Query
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

@router.get("/period-review", response_model=schemas.PeriodReviewResponse)
def get_period_review(
    period_type: str = Query("month", description="'month' or 'week'"),
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
    week_start: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    
    # 1. Determine date range
    if start_date and end_date:
        try:
            p_start = datetime.strptime(start_date, "%Y-%m-%d").date()
            p_end = datetime.strptime(end_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Expected YYYY-MM-DD.")
        p_label = f"{p_start.strftime('%b %d, %Y')} – {p_end.strftime('%b %d, %Y')}"
    elif period_type == "week":
        if week_start:
            try:
                p_start = datetime.strptime(week_start, "%Y-%m-%d").date()
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid week_start format.")
        else:
            p_start = today - timedelta(days=today.weekday()) # Monday
        p_end = p_start + timedelta(days=6) # Sunday
        week_num = p_start.isocalendar()[1]
        p_label = f"Week {week_num}: {p_start.strftime('%b %d')} – {p_end.strftime('%b %d, %Y')}"
    else: # Month
        y = year or today.year
        m = month or today.month
        p_start = date(y, m, 1)
        last_day = calendar.monthrange(y, m)[1]
        p_end = date(y, m, last_day)
        p_label = f"{p_start.strftime('%B %Y')}"

    # 2. Query user expenses and incomes within [p_start, p_end]
    expenses = db.query(models.Expense).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= p_start,
        models.Expense.date <= p_end
    ).order_by(models.Expense.date.desc(), models.Expense.id.desc()).all()

    incomes = db.query(models.Income).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= p_start,
        models.Income.date <= p_end
    ).order_by(models.Income.date.desc(), models.Income.id.desc()).all()

    # Query anomalies for these expenses
    expense_ids = [e.id for e in expenses]
    anomalies_map = {}
    if expense_ids:
        anomalies = db.query(models.Anomaly).filter(
            models.Anomaly.expense_id.in_(expense_ids)
        ).all()
        for a in anomalies:
            anomalies_map[a.expense_id] = a

    # 3. Calculate financial totals
    total_logged_expenses = sum(float(e.amount) for e in expenses)
    total_logged_income = sum(float(i.amount) for i in incomes)

    # Category calculations
    cat_totals = {}
    cat_counts = {}
    for e in expenses:
        cat_name = e.category.name if e.category else "Other"
        cat_totals[cat_name] = cat_totals.get(cat_name, 0.0) + float(e.amount)
        cat_counts[cat_name] = cat_counts.get(cat_name, 0) + 1

    cat_stats = []
    top_cat = None
    top_cat_amt = 0.0
    for cat_name, amt in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True):
        if amt > top_cat_amt:
            top_cat_amt = amt
            top_cat = cat_name
        pct = (amt / total_logged_expenses * 100) if total_logged_expenses > 0 else 0.0
        cat_stats.append(schemas.PeriodCategoryStat(
            category=cat_name,
            amount=round(amt, 2),
            percentage=round(pct, 1),
            count=cat_counts[cat_name]
        ))

    # Daily breakdown from p_start to p_end
    daily_map = {}
    cur = p_start
    while cur <= p_end:
        daily_map[cur] = {
            "income": 0.0,
            "expenses": 0.0,
            "count": 0
        }
        cur += timedelta(days=1)

    for i in incomes:
        if i.date in daily_map:
            daily_map[i.date]["income"] += float(i.amount)
            daily_map[i.date]["count"] += 1

    for e in expenses:
        if e.date in daily_map:
            daily_map[e.date]["expenses"] += float(e.amount)
            daily_map[e.date]["count"] += 1

    daily_stats = []
    for d, stats in sorted(daily_map.items()):
        daily_stats.append(schemas.PeriodDailyStat(
            date=d.strftime("%Y-%m-%d"),
            day_name=d.strftime("%a"),
            income=round(stats["income"], 2),
            expenses=round(stats["expenses"], 2),
            net=round(stats["income"] - stats["expenses"], 2),
            count=stats["count"]
        ))

    # Unified transactions list
    unified_tx = []
    for e in expenses:
        anomaly = anomalies_map.get(e.id)
        unified_tx.append(schemas.PeriodTransactionItem(
            id=e.id,
            type="expense",
            date=e.date,
            title=e.merchant or "Expense",
            category=e.category.name if e.category else "Other",
            amount=float(e.amount),
            payment_method=e.payment_method or "UPI",
            is_anomaly=bool(anomaly),
            z_score=float(anomaly.z_score) if anomaly else None
        ))

    for i in incomes:
        unified_tx.append(schemas.PeriodTransactionItem(
            id=i.id,
            type="income",
            date=i.date,
            title=i.source or "Income",
            category="Income",
            amount=float(i.amount),
            payment_method="Deposit",
            is_anomaly=False,
            z_score=None
        ))

    unified_tx.sort(key=lambda x: (x.date, x.id), reverse=True)

    # Net and savings rate
    net_savings = total_logged_income - total_logged_expenses
    savings_rate = (net_savings / total_logged_income * 100) if total_logged_income > 0 else 0.0

    # Summary
    summary = schemas.PeriodSummaryStats(
        total_income=round(total_logged_income, 2),
        total_expenses=round(total_logged_expenses, 2),
        net_savings=round(net_savings, 2),
        savings_rate=round(savings_rate, 1),
        transaction_count=len(unified_tx),
        expense_count=len(expenses),
        income_count=len(incomes),
        anomaly_count=len(anomalies_map),
        top_category=top_cat,
        top_category_amount=round(top_cat_amt, 2)
    )

    # Natural language digest
    currency_symbol = "₹" if current_user.currency == "INR" else current_user.currency
    if len(unified_tx) == 0:
        digest = f"No transactions recorded for {p_label}. Log expenses or scan receipts to generate your period review."
    else:
        digest_lines = [
            f"Review for {p_label}: Total income {currency_symbol}{total_logged_income:,.2f} against expenses of {currency_symbol}{total_logged_expenses:,.2f}."
        ]
        if net_savings >= 0:
            digest_lines.append(f"Net cash flow is positive with {currency_symbol}{net_savings:,.2f} retained ({savings_rate:.1f}% savings rate).")
        else:
            digest_lines.append(f"Net cash flow is negative by {currency_symbol}{abs(net_savings):,.2f}.")
        
        if top_cat:
            digest_lines.append(f"Primary spending driver: {top_cat} at {currency_symbol}{top_cat_amt:,.2f}.")
        
        if anomalies_map:
            digest_lines.append(f"⚠️ {len(anomalies_map)} anomalous transactions detected requiring review.")
        else:
            digest_lines.append("All transactions remained within standard variance thresholds.")
            
        digest = " ".join(digest_lines)

    return schemas.PeriodReviewResponse(
        period_type=period_type,
        period_label=p_label,
        start_date=p_start.strftime("%Y-%m-%d"),
        end_date=p_end.strftime("%Y-%m-%d"),
        currency=current_user.currency or "INR",
        summary=summary,
        categories=cat_stats,
        daily_stats=daily_stats,
        transactions=unified_tx,
        anomalies=[
            {
                "id": a.id,
                "expense_id": a.expense_id,
                "z_score": float(a.z_score),
                "reason": a.reason
            }
            for a in anomalies_map.values()
        ],
        digest_text=digest
    )

