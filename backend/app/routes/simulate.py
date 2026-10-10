from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/simulate", tags=["Simulator"])

@router.post("", response_model=schemas.SimulationResponse)
@router.post("/", response_model=schemas.SimulationResponse)
def simulate_budget_change(
    sim_in: schemas.SimulationRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # 1. Fetch profile and baseline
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
    
    # 2. Fetch logged income for current month
    current_income = db.query(func.sum(models.Income.amount)).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= start_of_month
    ).scalar() or 0.0

    total_income = base_income + additional_base + float(current_income)
    if total_income <= 0.0:
        total_income = 50000.0  # Safe visual fallback for unconfigured accounts

    # 3. Build Category Baseline Expenditure Map
    cat_spend_map: dict[str, float] = {}

    if baseline:
        cat_spend_map["Food"] = float(baseline.est_food or 0.0)
        cat_spend_map["Shopping"] = float(baseline.est_shopping or 0.0)
        cat_spend_map["Transport"] = float(baseline.est_transport or 0.0)
        cat_spend_map["Entertainment"] = float(baseline.est_entertainment or 0.0)
        cat_spend_map["Bills"] = float(baseline.est_bills or 0.0)
        cat_spend_map["Other"] = float(baseline.est_other or 0.0)
        cat_spend_map["Rent"] = float(baseline.rent or 0.0)
        cat_spend_map["EMI/Loan"] = float(baseline.emi or 0.0)
        cat_spend_map["Insurance"] = float(baseline.insurance or 0.0)
        cat_spend_map["Subscriptions"] = float(baseline.subscriptions or 0.0)
    else:
        # Realistic default baseline if onboarding was bypassed
        cat_spend_map = {
            "Food": 10000.0,
            "Shopping": 6000.0,
            "Transport": 4000.0,
            "Entertainment": 3500.0,
            "Bills": 3000.0,
            "Rent": 12000.0,
            "EMI/Loan": 0.0,
            "Insurance": 1500.0,
            "Subscriptions": 800.0,
            "Other": 2000.0,
        }

    # 4. Overlay Logged Expenses from Current Month
    logged_category_spend = db.query(
        models.Category.name,
        func.sum(models.Expense.amount)
    ).join(models.Expense).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month
    ).group_by(models.Category.name).all()

    for name, amount in logged_category_spend:
        logged_val = float(amount or 0.0)
        # Use logged value if higher than baseline estimate
        if logged_val > 0:
            cat_spend_map[name] = max(cat_spend_map.get(name, 0.0), logged_val)

    # 5. Apply Simulator Slider Adjustments
    breakdown_list = []
    total_original_expenses = 0.0
    total_simulated_expenses = 0.0

    # Build case-insensitive lookup for changes
    change_lookup = {k.lower().strip(): float(v) for k, v in sim_in.category_changes.items()}

    for cat_name, orig_val in cat_spend_map.items():
        change_pct = change_lookup.get(cat_name.lower().strip(), 0.0)
        sim_val = max(0.0, orig_val * (1.0 + (change_pct / 100.0)))
        diff = sim_val - orig_val

        total_original_expenses += orig_val
        total_simulated_expenses += sim_val

        breakdown_list.append(schemas.SimulationCategoryDetail(
            category=cat_name,
            original=round(orig_val, 2),
            simulated=round(sim_val, 2),
            change_percent=round(change_pct, 1),
            diff=round(diff, 2)
        ))

    original_savings = total_income - total_original_expenses
    original_savings_rate = (original_savings / total_income * 100.0) if total_income > 0 else 0.0

    new_savings = total_income - total_simulated_expenses
    new_savings_rate = (new_savings / total_income * 100.0) if total_income > 0 else 0.0

    # 6. Calculate Goal Impact (in months)
    goal_impact = 0.0
    goal = db.query(models.FinancialGoal).filter(
        models.FinancialGoal.user_id == current_user.id
    ).order_by(models.FinancialGoal.created_at.desc()).first()

    if goal and goal.target_amount:
        remaining = float(goal.target_amount) - float(goal.current_amount or 0.0)
        if remaining > 0:
            current_monthly_savings = max(1000.0, original_savings if original_savings > 0 else float(baseline.savings_target or 5000.0 if baseline else 5000.0))
            simulated_monthly_savings = max(1000.0, new_savings if new_savings > 0 else current_monthly_savings)

            current_months = remaining / current_monthly_savings
            simulated_months = remaining / simulated_monthly_savings
            # positive means achieving sooner
            goal_impact = current_months - simulated_months

    return schemas.SimulationResponse(
        original_income=round(total_income, 2),
        original_expenses=round(total_original_expenses, 2),
        original_savings=round(original_savings, 2),
        original_savings_rate=round(original_savings_rate, 2),
        new_expenses=round(total_simulated_expenses, 2),
        new_savings=round(new_savings, 2),
        new_savings_rate=round(new_savings_rate, 2),
        goal_impact=round(goal_impact, 2),
        category_breakdown=breakdown_list
    )

