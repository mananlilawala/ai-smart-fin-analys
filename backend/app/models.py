import enum
from sqlalchemy import Column, Integer, String, ForeignKey, Numeric, Enum, DateTime, Date, Boolean, Text, func
from sqlalchemy.orm import relationship
from app.database import Base

class IncomeType(str, enum.Enum):
    fixed = "fixed"
    variable = "variable"

class ExpenseSource(str, enum.Enum):
    manual = "manual"
    ocr = "ocr"
    csv_import = "csv_import"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    currency = Column(String(10), default="INR")
    ai_provider = Column(String(50), default="fallback")
    ai_base_url = Column(String(255), nullable=True)
    ai_api_key = Column(String(255), nullable=True)
    ai_model = Column(String(100), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    # Relationships
    baselines = relationship("FinancialBaseline", back_populates="user", cascade="all, delete-orphan")
    profiles = relationship("FinancialProfile", back_populates="user", cascade="all, delete-orphan")
    incomes = relationship("Income", back_populates="user", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="user", cascade="all, delete-orphan")
    receipts = relationship("Receipt", back_populates="user", cascade="all, delete-orphan")
    budgets = relationship("Budget", back_populates="user", cascade="all, delete-orphan")
    goals = relationship("FinancialGoal", back_populates="user", cascade="all, delete-orphan")
    recurring_expenses = relationship("RecurringExpense", back_populates="user", cascade="all, delete-orphan")
    anomalies = relationship("Anomaly", back_populates="user", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="user", cascade="all, delete-orphan")
    insights = relationship("Insight", back_populates="user", cascade="all, delete-orphan")


class FinancialBaseline(Base):
    __tablename__ = "financial_baselines"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    monthly_income = Column(Numeric(12, 2))
    additional_income = Column(Numeric(12, 2))
    income_type = Column(Enum(IncomeType), default=IncomeType.fixed)
    est_food = Column(Numeric(12, 2))
    est_shopping = Column(Numeric(12, 2))
    est_transport = Column(Numeric(12, 2))
    est_entertainment = Column(Numeric(12, 2))
    est_bills = Column(Numeric(12, 2))
    est_other = Column(Numeric(12, 2))
    rent = Column(Numeric(12, 2))
    emi = Column(Numeric(12, 2))
    insurance = Column(Numeric(12, 2))
    subscriptions = Column(Numeric(12, 2))
    current_savings = Column(Numeric(12, 2))
    savings_target = Column(Numeric(12, 2))
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="baselines")


class FinancialProfile(Base):
    __tablename__ = "financial_profiles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    monthly_income = Column(Numeric(12, 2))
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="profiles")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), unique=True, nullable=False)

    expenses = relationship("Expense", back_populates="category")
    budgets = relationship("Budget", back_populates="category")
    predictions = relationship("Prediction", back_populates="category")


class Income(Base):
    __tablename__ = "income"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    source = Column(String(100))
    amount = Column(Numeric(12, 2), nullable=False)
    date = Column(Date, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="incomes")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    merchant = Column(String(150))
    amount = Column(Numeric(12, 2), nullable=False)
    date = Column(Date, nullable=False)
    payment_method = Column(String(50))
    source = Column(Enum(ExpenseSource), default=ExpenseSource.manual)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="expenses")
    category = relationship("Category", back_populates="expenses")
    receipts = relationship("Receipt", back_populates="expense", cascade="all, delete-orphan")
    anomalies = relationship("Anomaly", back_populates="expense", cascade="all, delete-orphan")


class Receipt(Base):
    __tablename__ = "receipts"

    id = Column(Integer, primary_key=True, autoincrement=True)
    expense_id = Column(Integer, ForeignKey("expenses.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    image_path = Column(String(255))
    raw_ocr_text = Column(Text)
    verified = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="receipts")
    expense = relationship("Expense", back_populates="receipts")


class Budget(Base):
    __tablename__ = "budgets"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    monthly_limit = Column(Numeric(12, 2), nullable=False)

    user = relationship("User", back_populates="budgets")
    category = relationship("Category", back_populates="budgets")


class FinancialGoal(Base):
    __tablename__ = "financial_goals"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    goal_name = Column(String(100))
    target_amount = Column(Numeric(12, 2))
    current_amount = Column(Numeric(12, 2), default=0.00)
    target_date = Column(Date)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="goals")


class RecurringExpense(Base):
    __tablename__ = "recurring_expenses"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    merchant = Column(String(150))
    avg_amount = Column(Numeric(12, 2))
    frequency_days = Column(Integer)
    last_seen = Column(Date)

    user = relationship("User", back_populates="recurring_expenses")


class Anomaly(Base):
    __tablename__ = "anomalies"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    expense_id = Column(Integer, ForeignKey("expenses.id"), nullable=False)
    z_score = Column(Numeric(6, 2))
    reason = Column(String(255))
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="anomalies")
    expense = relationship("Expense", back_populates="anomalies")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    predicted_month = Column(Date)
    predicted_low = Column(Numeric(12, 2))
    predicted_high = Column(Numeric(12, 2))
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="predictions")
    category = relationship("Category", back_populates="predictions")


class Insight(Base):
    __tablename__ = "insights"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    insight_text = Column(Text)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="insights")
