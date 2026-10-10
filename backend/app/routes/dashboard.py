from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary", response_model=schemas.DashboardSummaryResponse)
def get_dashboard_summary(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # 1. Fetch sums for current month
    current_income = db.query(func.sum(models.Income.amount)).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= start_of_month
    ).scalar() or 0.0

    current_expenses = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month
    ).scalar() or 0.0

    # If no logged expenses in current month, fallback to all logged expenses so scanned receipts always register
    if current_expenses == 0.0:
        recent_expenses = db.query(func.sum(models.Expense.amount)).filter(
            models.Expense.user_id == current_user.id
        ).scalar() or 0.0
        current_expenses = recent_expenses

    if current_income == 0.0:
        recent_income = db.query(func.sum(models.Income.amount)).filter(
            models.Income.user_id == current_user.id
        ).scalar() or 0.0
        current_income = recent_income

    # 2. Fetch profile and baseline
    profile = db.query(models.FinancialProfile).filter(
        models.FinancialProfile.user_id == current_user.id
    ).first()
    
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()

    base_income = 0.0
    if profile:
        base_income = float(profile.monthly_income or 0.0)
    elif baseline:
        base_income = float(baseline.monthly_income or 0.0)

    additional_base = float(baseline.additional_income or 0.0) if baseline else 0.0
    total_base_income = base_income + additional_base

    # Current month income = base income + manually logged income
    income_val = total_base_income + float(current_income)

    # 3. Fixed commitments from baseline (always deducted — unavoidable costs)
    fixed_commitments = 0.0
    if baseline:
        fixed_commitments = (
            float(baseline.rent or 0.0) +
            float(baseline.emi or 0.0) +
            float(baseline.insurance or 0.0) +
            float(baseline.subscriptions or 0.0)
        )

    # Expenses shown on dashboard = fixed commitments + logged transactions
    logged_expenses = float(current_expenses)
    expenses_val = fixed_commitments + logged_expenses

    savings_val = income_val - expenses_val
    savings_rate_val = (savings_val / income_val * 100) if income_val > 0 else 0.0

    return {
        "income": round(income_val, 2),
        "expenses": round(expenses_val, 2),
        "savings": round(savings_val, 2),
        "savings_rate": round(savings_rate_val, 2)
    }

@router.get("/categories", response_model=schemas.CategoryBreakdownResponse)
def get_dashboard_categories(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # Fetch amount grouped by category for current month
    results = db.query(
        models.Category.name,
        func.sum(models.Expense.amount)
    ).join(models.Expense).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month
    ).group_by(models.Category.name).all()

    # If no expenses logged in current month, fallback to all user logged expenses
    if not results:
        results = db.query(
            models.Category.name,
            func.sum(models.Expense.amount)
        ).join(models.Expense).filter(
            models.Expense.user_id == current_user.id
        ).group_by(models.Category.name).all()

    cat_map = {r[0]: float(r[1]) for r in results}

    # Integrate fixed commitments from baseline
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()

    if baseline:
        commitments = [
            ("Rent", float(baseline.rent or 0.0)),
            ("EMI/Loan", float(baseline.emi or 0.0)),
            ("Insurance", float(baseline.insurance or 0.0)),
            ("Subscriptions", float(baseline.subscriptions or 0.0)),
        ]
        for name, amt in commitments:
            if amt > 0:
                cat_map[name] = cat_map.get(name, 0.0) + amt

    total_expenses = sum(cat_map.values())

    categories_list = []
    # Sort categories by highest amount first
    for name, amount in sorted(cat_map.items(), key=lambda x: x[1], reverse=True):
        percentage = (amount / total_expenses * 100) if total_expenses > 0 else 0.0
        categories_list.append({
            "category_name": name,
            "amount": round(amount, 2),
            "percentage": round(percentage, 2)
        })

    return {"categories": categories_list}

@router.get("/health-score", response_model=schemas.HealthScoreResponse)
def get_dashboard_health_score(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    import numpy as np
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # 1. Fetch current month income, expenses
    current_income = db.query(func.sum(models.Income.amount)).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= start_of_month
    ).scalar() or 0.0

    current_expenses = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month
    ).scalar() or 0.0

    # Fetch baseline fallback
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()

    income_val = float(current_income)
    if income_val == 0.0 and baseline:
        income_val = float(baseline.monthly_income or 0.0) + float(baseline.additional_income or 0.0)
    
    # Fixed commitments always deducted (rent, emi, insurance, subscriptions)
    fixed_commitments = 0.0
    if baseline:
        fixed_commitments = (
            float(baseline.rent or 0.0) +
            float(baseline.emi or 0.0) +
            float(baseline.insurance or 0.0) +
            float(baseline.subscriptions or 0.0)
        )
    
    expenses_val = float(current_expenses) + fixed_commitments

    # A. Cash Flow Score
    if income_val > 0:
        cash_flow_score = max(0.0, min(100.0, (income_val - expenses_val) / income_val * 200))
    else:
        cash_flow_score = 50.0

    # B. Savings Score
    savings_val = income_val - expenses_val
    savings_rate_val = (savings_val / income_val * 100) if income_val > 0 else 0.0
    savings_score = max(0.0, min(100.0, savings_rate_val / 30 * 100))

    # C. Budget Control Score
    budgets = db.query(models.Budget).filter(models.Budget.user_id == current_user.id).all()
    if not budgets:
        budget_control_score = 100.0
    else:
        over_budget_count = 0
        for b in budgets:
            # sum expenses in this category for current month
            cat_exp = db.query(func.sum(models.Expense.amount)).filter(
                models.Expense.user_id == current_user.id,
                models.Expense.category_id == b.category_id,
                models.Expense.date >= start_of_month
            ).scalar() or 0.0
            
            if float(cat_exp) > float(b.monthly_limit):
                over_budget_count += 1
        budget_control_score = max(0.0, min(100.0, 100.0 - (over_budget_count / len(budgets) * 100)))

    # D. Recurring Score
    recurring = db.query(models.RecurringExpense).filter(
        models.RecurringExpense.user_id == current_user.id
    ).all()
    recurring_sum = sum(float(r.avg_amount or 0.0) for r in recurring)
    if income_val > 0:
        recurring_score = max(0.0, min(100.0, 100.0 - (recurring_sum / income_val * 100)))
    else:
        recurring_score = 50.0

    # E. Stability Score
    # Fetch total spending for last 3 calendar months
    past_expenses = db.query(
        models.Expense.date,
        models.Expense.amount
    ).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date < start_of_month
    ).all()

    monthly_spending = {}
    for exp_date, amount in past_expenses:
        if exp_date:
            key = (exp_date.year, exp_date.month)
            monthly_spending[key] = monthly_spending.get(key, 0.0) + float(amount or 0.0)

    spending_values = list(monthly_spending.values())[-3:]
    if len(spending_values) >= 2:
        mean_spend = np.mean(spending_values)
        std_spend = np.std(spending_values)
        if mean_spend > 0:
            stability_score = max(0.0, min(100.0, 100.0 - (std_spend / mean_spend * 100)))
        else:
            stability_score = 100.0
    else:
        # Default stability score
        stability_score = 80.0

    # Overall health score calculation
    overall_score = np.mean([cash_flow_score, savings_score, budget_control_score, recurring_score, stability_score])

    return {
        "overall": round(float(overall_score), 2),
        "cash_flow": round(cash_flow_score, 2),
        "savings": round(savings_score, 2),
        "budget_control": round(budget_control_score, 2),
        "recurring": round(recurring_score, 2),
        "stability": round(stability_score, 2)
    }

