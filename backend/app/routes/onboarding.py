from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])

@router.get("/status", response_model=schemas.OnboardingStatusResponse)
def get_onboarding_status(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Check if user has a baseline record
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()
    
    return {"completed": baseline is not None}


@router.get("/baseline")
def get_baseline(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Return the user's financial baseline / profile data."""
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()
    
    if not baseline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No financial profile found. Please complete onboarding."
        )
    
    return {
        "monthly_income": float(baseline.monthly_income or 0),
        "additional_income": float(baseline.additional_income or 0),
        "income_type": baseline.income_type,
        "est_food": float(baseline.est_food or 0),
        "est_shopping": float(baseline.est_shopping or 0),
        "est_transport": float(baseline.est_transport or 0),
        "est_entertainment": float(baseline.est_entertainment or 0),
        "est_bills": float(baseline.est_bills or 0),
        "est_other": float(baseline.est_other or 0),
        "rent": float(baseline.rent or 0),
        "emi": float(baseline.emi or 0),
        "insurance": float(baseline.insurance or 0),
        "subscriptions": float(baseline.subscriptions or 0),
        "current_savings": float(baseline.current_savings or 0),
        "savings_target": float(baseline.savings_target or 0),
    }


@router.put("/baseline")
def update_baseline(
    data: schemas.BaselineUpdateRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Update the user's financial baseline / profile fields."""
    baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()

    if not baseline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No financial profile found. Please complete onboarding first."
        )

    # Update each field if provided
    if data.monthly_income is not None:
        baseline.monthly_income = data.monthly_income
    if data.additional_income is not None:
        baseline.additional_income = data.additional_income
    if data.income_type is not None:
        baseline.income_type = data.income_type
    if data.rent is not None:
        baseline.rent = data.rent
    if data.emi is not None:
        baseline.emi = data.emi
    if data.insurance is not None:
        baseline.insurance = data.insurance
    if data.subscriptions is not None:
        baseline.subscriptions = data.subscriptions
    if data.est_food is not None:
        baseline.est_food = data.est_food
    if data.est_shopping is not None:
        baseline.est_shopping = data.est_shopping
    if data.est_transport is not None:
        baseline.est_transport = data.est_transport
    if data.est_entertainment is not None:
        baseline.est_entertainment = data.est_entertainment
    if data.est_bills is not None:
        baseline.est_bills = data.est_bills
    if data.est_other is not None:
        baseline.est_other = data.est_other
    if data.savings_target is not None:
        baseline.savings_target = data.savings_target

    # Also sync FinancialProfile.monthly_income if changed
    if data.monthly_income is not None:
        profile = db.query(models.FinancialProfile).filter(
            models.FinancialProfile.user_id == current_user.id
        ).first()
        if profile:
            profile.monthly_income = data.monthly_income

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {e}"
        )

    return {"status": "success", "message": "Financial profile updated successfully."}


@router.post("", status_code=status.HTTP_201_CREATED)
def complete_onboarding(
    data: schemas.OnboardingBaselineCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Check if they already did onboarding
    existing_baseline = db.query(models.FinancialBaseline).filter(
        models.FinancialBaseline.user_id == current_user.id
    ).first()
    
    if existing_baseline:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Onboarding already completed."
        )

    # 1. Create Financial Baseline
    baseline = models.FinancialBaseline(
        user_id=current_user.id,
        monthly_income=data.monthly_income,
        additional_income=data.additional_income,
        income_type=data.income_type,
        est_food=data.est_food,
        est_shopping=data.est_shopping,
        est_transport=data.est_transport,
        est_entertainment=data.est_entertainment,
        est_bills=data.est_bills,
        est_other=data.est_other,
        rent=data.rent,
        emi=data.emi,
        insurance=data.insurance,
        subscriptions=data.subscriptions,
        current_savings=data.current_savings,
        savings_target=data.savings_target
    )
    db.add(baseline)

    # 2. Create Financial Profile (current state)
    profile = models.FinancialProfile(
        user_id=current_user.id,
        monthly_income=data.monthly_income
    )
    db.add(profile)

    # 3. Create Goal (if provided)
    if data.goal_name and data.target_amount:
        target_date_val = None
        if data.target_date:
            try:
                target_date_val = datetime.strptime(data.target_date, "%Y-%m-%d").date()
            except ValueError:
                try:
                    target_date_val = datetime.strptime(data.target_date + "-01", "%Y-%m-%d").date()
                except ValueError:
                    pass

        goal = models.FinancialGoal(
            user_id=current_user.id,
            goal_name=data.goal_name,
            target_amount=data.target_amount,
            current_amount=data.current_savings,
            target_date=target_date_val
        )
        db.add(goal)

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error during onboarding completion: {e}"
        )

    return {"status": "success", "message": "Onboarding completed successfully."}

