from datetime import datetime, date
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field

class UserCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: Optional[str] = None
    password: str = Field(..., min_length=4, max_length=100)
    currency: str = Field("INR", min_length=1, max_length=10)

class UserLogin(BaseModel):
    username: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    password: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: Optional[str] = None
    currency: str
    ai_provider: str
    ai_base_url: Optional[str] = None
    ai_model: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    user_id: Optional[int] = None

class OnboardingBaselineCreate(BaseModel):
    monthly_income: float = Field(..., ge=0)
    additional_income: float = Field(0.0, ge=0)
    income_type: str = Field("fixed") # "fixed" or "variable"
    
    # Category estimates
    est_food: float = Field(0.0, ge=0)
    est_shopping: float = Field(0.0, ge=0)
    est_transport: float = Field(0.0, ge=0)
    est_entertainment: float = Field(0.0, ge=0)
    est_bills: float = Field(0.0, ge=0)
    est_other: float = Field(0.0, ge=0)
    
    # Commitments
    rent: float = Field(0.0, ge=0)
    emi: float = Field(0.0, ge=0)
    insurance: float = Field(0.0, ge=0)
    subscriptions: float = Field(0.0, ge=0)
    
    # Savings
    current_savings: float = Field(0.0, ge=0)
    savings_target: float = Field(0.0, ge=0)
    
    # Goal (optional)
    goal_name: Optional[str] = Field(None, max_length=100)
    target_amount: Optional[float] = Field(None, ge=0)
    target_date: Optional[str] = None # Expecting YYYY-MM-DD or YYYY-MM

class OnboardingStatusResponse(BaseModel):
    completed: bool

class BaselineUpdateRequest(BaseModel):
    """All fields optional — only provided fields will be updated."""
    monthly_income: Optional[float] = Field(None, ge=0)
    additional_income: Optional[float] = Field(None, ge=0)
    income_type: Optional[str] = None
    rent: Optional[float] = Field(None, ge=0)
    emi: Optional[float] = Field(None, ge=0)
    insurance: Optional[float] = Field(None, ge=0)
    subscriptions: Optional[float] = Field(None, ge=0)
    est_food: Optional[float] = Field(None, ge=0)
    est_shopping: Optional[float] = Field(None, ge=0)
    est_transport: Optional[float] = Field(None, ge=0)
    est_entertainment: Optional[float] = Field(None, ge=0)
    est_bills: Optional[float] = Field(None, ge=0)
    est_other: Optional[float] = Field(None, ge=0)
    savings_target: Optional[float] = Field(None, ge=0)

# Income Schemas
class IncomeCreate(BaseModel):
    source: Optional[str] = Field(None, max_length=100)
    amount: float = Field(..., ge=0)
    date: str # Expecting YYYY-MM-DD

class IncomeUpdate(BaseModel):
    source: Optional[str] = Field(None, max_length=100)
    amount: Optional[float] = Field(None, ge=0)
    date: Optional[str] = None # Expecting YYYY-MM-DD

class IncomeResponse(BaseModel):
    id: int
    source: Optional[str]
    amount: float
    date: date
    created_at: datetime

    class Config:
        from_attributes = True

# Expense Schemas
class ExpenseCreate(BaseModel):
    category_name: str = Field(..., min_length=1, max_length=50)
    merchant: Optional[str] = Field(None, max_length=150)
    amount: float = Field(..., ge=0)
    date: str # Expecting YYYY-MM-DD
    payment_method: Optional[str] = Field(None, max_length=50)

class ExpenseUpdate(BaseModel):
    category_name: Optional[str] = Field(None, min_length=1, max_length=50)
    merchant: Optional[str] = Field(None, max_length=150)
    amount: Optional[float] = Field(None, ge=0)
    date: Optional[str] = None # Expecting YYYY-MM-DD
    payment_method: Optional[str] = Field(None, max_length=50)

class ExpenseResponse(BaseModel):
    id: int
    category_id: int
    category_name: str
    merchant: Optional[str]
    amount: float
    date: date
    payment_method: Optional[str]
    source: str
    created_at: datetime

    class Config:
        from_attributes = True

# Dashboard Schemas
class DashboardSummaryResponse(BaseModel):
    income: float
    expenses: float
    savings: float
    savings_rate: float

class CategoryBreakdownItem(BaseModel):
    category_name: str
    amount: float
    percentage: float

class CategoryBreakdownResponse(BaseModel):
    categories: List[CategoryBreakdownItem]

# OCR Schemas
class ReceiptDraftResponse(BaseModel):
    merchant: Optional[str]
    amount: float
    date: date
    category_name: str
    raw_ocr_text: str
    image_path: str
    payment_method: Optional[str] = "UPI"

class ReceiptConfirmRequest(BaseModel):
    merchant: Optional[str]
    amount: float
    date: str # Expecting YYYY-MM-DD
    category_name: str
    raw_ocr_text: str
    image_path: str
    payment_method: Optional[str] = "UPI"

# Anomaly Schemas
class AnomalyResponse(BaseModel):
    id: int
    user_id: int
    expense_id: int
    z_score: float
    reason: str
    created_at: datetime
    expense_amount: float
    category_name: str
    merchant: Optional[str]
    date: date

    class Config:
        from_attributes = True

# Recurring Expense Schemas
class RecurringExpenseResponse(BaseModel):
    id: int
    user_id: int
    merchant: str
    avg_amount: float
    frequency_days: int
    last_seen: date

    class Config:
        from_attributes = True

# Forecast Schemas
class ForecastItem(BaseModel):
    category_name: str
    predicted_low: float
    predicted_high: float
    predicted_month: date

class ForecastResponse(BaseModel):
    forecasts: List[ForecastItem]

# Health Score Schemas
class HealthScoreResponse(BaseModel):
    overall: float
    cash_flow: float
    savings: float
    budget_control: float
    recurring: float
    stability: float

# Simulation Schemas
class SimulationCategoryDetail(BaseModel):
    category: str
    original: float
    simulated: float
    change_percent: float
    diff: float

class SimulationRequest(BaseModel):
    category_changes: Dict[str, float] = Field(default_factory=dict) # e.g. {"Food": -15, "Shopping": 10}

class SimulationResponse(BaseModel):
    original_income: float = 0.0
    original_expenses: float = 0.0
    original_savings: float = 0.0
    original_savings_rate: float = 0.0
    new_expenses: float = 0.0
    new_savings: float
    new_savings_rate: float
    goal_impact: float # Impact in months (positive means achieving sooner, e.g. 2.4 months sooner)
    category_breakdown: Optional[List[SimulationCategoryDetail]] = None

# Goal Schemas
class GoalCreate(BaseModel):
    goal_name: str
    target_amount: float = Field(..., gt=0)
    target_date: str # YYYY-MM-DD

class GoalResponse(BaseModel):
    id: int
    goal_name: str
    target_amount: float
    current_amount: float
    target_date: Optional[date]
    created_at: datetime

    class Config:
        from_attributes = True

# Budget Schemas
class BudgetCreate(BaseModel):
    category_name: str
    monthly_limit: float = Field(..., gt=0)

class BudgetResponse(BaseModel):
    id: int
    category_id: int
    category_name: str
    monthly_limit: float

    class Config:
        from_attributes = True

# AI Insights Schemas
class InsightResponse(BaseModel):
    insight_text: str
    created_at: datetime
    provider: Optional[str] = "fallback"

    class Config:
        from_attributes = True


class AIChatRequest(BaseModel):
    question: str
    conversation_history: Optional[List[Dict[str, str]]] = None


class AIChatResponse(BaseModel):
    answer: str
    suggested_actions: Optional[List[str]] = None
    provider: Optional[str] = "fallback"


class AISettingsUpdate(BaseModel):
    ai_provider: str # "fallback", "ollama", "lm-studio", "gemini", "openai"
    ai_base_url: Optional[str] = None
    ai_api_key: Optional[str] = None
    ai_model: Optional[str] = None

class AISettingsResponse(BaseModel):
    ai_provider: str
    ai_base_url: Optional[str] = None
    ai_model: Optional[str] = None
    has_api_key: bool = False

class AITestRequest(BaseModel):
    ai_provider: str
    ai_base_url: Optional[str] = None
    ai_api_key: Optional[str] = None
    ai_model: Optional[str] = None

class AITestResponse(BaseModel):
    success: bool
    message: str
    detected_model: Optional[str] = None
    latency_ms: Optional[float] = None

# Period Review Schemas
class PeriodTransactionItem(BaseModel):
    id: int
    type: str # "expense" or "income"
    date: date
    title: str
    category: str
    amount: float
    payment_method: Optional[str] = "UPI"
    is_anomaly: bool = False
    z_score: Optional[float] = None

class PeriodCategoryStat(BaseModel):
    category: str
    amount: float
    percentage: float
    count: int

class PeriodDailyStat(BaseModel):
    date: str
    day_name: str
    income: float
    expenses: float
    net: float
    count: int

class PeriodSummaryStats(BaseModel):
    total_income: float
    total_expenses: float
    net_savings: float
    savings_rate: float
    transaction_count: int
    expense_count: int
    income_count: int
    anomaly_count: int
    top_category: Optional[str] = None
    top_category_amount: Optional[float] = 0.0

class PeriodReviewResponse(BaseModel):
    period_type: str
    period_label: str
    start_date: str
    end_date: str
    currency: str
    summary: PeriodSummaryStats
    categories: List[PeriodCategoryStat]
    daily_stats: List[PeriodDailyStat]
    transactions: List[PeriodTransactionItem]
    anomalies: List[Dict[str, Any]]
    digest_text: str
