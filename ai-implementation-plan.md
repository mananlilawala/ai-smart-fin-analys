# AI-Powered Smart Financial Analysis System — Implementation Plan

This document is written to be fed directly to an AI coding assistant (Claude Code, Cursor, etc.), one section at a time, in order. Each section is self-contained enough to hand over as a task. Do not skip ahead — later modules depend on earlier ones being built first.

---

## 0. Project Contract (lock this before writing any code)

**Stack**
- Frontend: HTML + CSS + Bootstrap + JavaScript + Chart.js
- Backend: Python + FastAPI (single backend — handles auth, DB, OCR orchestration, analytics, and LLM calls)
- Database: MySQL
- OCR: PaddleOCR or EasyOCR
- Stats/ML: NumPy, Pandas (statistical baseline first — see Module 5), Scikit-learn (later, optional upgrade)
- AI layer: Local LLM via Ollama, called with structured JSON input only — never raw DB rows
- Deployment: Docker (single docker-compose: backend container + MySQL container)

**Fixed category list (do not let any module invent new categories ad hoc):**
```
Food, Shopping, Transport, Bills, Entertainment, Rent, EMI/Loan,
Insurance, Subscriptions, Education, Other
```

**Currency:** one currency per user account, set at registration. No mixed-currency logic in MVP.

---

## 1. Database Schema

Give this schema directly to the AI when scaffolding the database — don't let it invent its own table/column names.

```sql
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE financial_baselines (        -- immutable onboarding snapshot
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    monthly_income DECIMAL(12,2),
    additional_income DECIMAL(12,2),
    income_type ENUM('fixed','variable'),
    est_food DECIMAL(12,2),
    est_shopping DECIMAL(12,2),
    est_transport DECIMAL(12,2),
    est_entertainment DECIMAL(12,2),
    est_bills DECIMAL(12,2),
    est_other DECIMAL(12,2),
    rent DECIMAL(12,2),
    emi DECIMAL(12,2),
    insurance DECIMAL(12,2),
    subscriptions DECIMAL(12,2),
    current_savings DECIMAL(12,2),
    savings_target DECIMAL(12,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE financial_profiles (         -- editable, current state
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    monthly_income DECIMAL(12,2),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE income (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    source VARCHAR(100),
    amount DECIMAL(12,2) NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE expenses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    merchant VARCHAR(150),
    amount DECIMAL(12,2) NOT NULL,
    date DATE NOT NULL,
    payment_method VARCHAR(50),
    source ENUM('manual','ocr','csv_import') DEFAULT 'manual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE receipts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    expense_id INT,
    user_id INT NOT NULL,
    image_path VARCHAR(255),
    raw_ocr_text TEXT,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (expense_id) REFERENCES expenses(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE budgets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    monthly_limit DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE financial_goals (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    goal_name VARCHAR(100),
    target_amount DECIMAL(12,2),
    current_amount DECIMAL(12,2) DEFAULT 0,
    target_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE recurring_expenses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    merchant VARCHAR(150),
    avg_amount DECIMAL(12,2),
    frequency_days INT,
    last_seen DATE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE anomalies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    expense_id INT NOT NULL,
    z_score DECIMAL(6,2),
    reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (expense_id) REFERENCES expenses(id)
);

CREATE TABLE predictions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT,
    predicted_month DATE,
    predicted_low DECIMAL(12,2),
    predicted_high DECIMAL(12,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE insights (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    insight_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## 2. API Contract (endpoint shapes — implement in this order)

```
POST   /auth/register              { name, email, password, currency }
POST   /auth/login                 { email, password } → { token }

POST   /onboarding                 { baseline fields from Section 1 }  → saves to financial_baselines
GET    /onboarding/status          → { completed: bool }

POST   /income                     { source, amount, date }
GET    /income                     → list
POST   /expenses                   { category, merchant, amount, date, payment_method }
GET    /expenses                   → list, filterable by date range / category
POST   /expenses/receipt           multipart image upload → OCR draft (not saved yet)
POST   /expenses/receipt/confirm   { merchant, amount, date, category } → saves as expense, source='ocr'

GET    /dashboard/summary          → { income, expenses, savings, savings_rate }
GET    /dashboard/categories       → breakdown by category, current month
GET    /dashboard/health-score     → { overall, cash_flow, savings, budget_control, recurring, stability }

GET    /analytics/anomalies        → list of flagged transactions
GET    /analytics/recurring        → list of detected recurring expenses
GET    /analytics/forecast         → { category, predicted_low, predicted_high, month }

POST   /simulate                   { category, change_percent } → { new_savings, new_savings_rate, goal_impact }

GET    /goals                      → list
POST   /goals                      { goal_name, target_amount, target_date }

GET    /insights/latest            → AI-generated natural language summary (calls LLM internally)
```

---

## 3. Build Order (module dependencies — follow this sequence regardless of who/what builds it)

**Stage 1 — Foundation**
1. DB schema (Section 1) + seed the fixed category list
2. Auth: register, login, JWT middleware
3. Onboarding endpoint + form → saves to `financial_baselines`
4. Empty dashboard shell that calls `/dashboard/summary` (will return zeros — that's expected and correct at this stage)

**Stage 2 — Real Data**
5. Manual income entry (`/income`)
6. Manual expense entry (`/expenses`)
7. `/dashboard/summary` and `/dashboard/categories` now return real computed numbers
8. Empty-state logic (Section 6 below) — dashboard must not error out with 0-3 transactions

**Stage 3 — Capture & Intelligence**
9. Receipt OCR pipeline (`/expenses/receipt` → `/expenses/receipt/confirm`)
10. Anomaly detection (Section 5 formula) → populates `anomalies`
11. Recurring expense detection → populates `recurring_expenses`
12. Forecasting (moving average) → populates `predictions`
13. Financial health score (Section 4 formula) → `/dashboard/health-score`

**Stage 4 — Decision Support**
14. What-if simulator (`/simulate`) — re-runs Stage 2 formulas with modified inputs, no new data needed
15. Financial goals (`/goals`) + progress-vs-target-date calculation
16. Budget limits + over-budget flagging on dashboard

**Stage 5 — AI Layer**
17. Structured JSON builder: pulls summary + anomalies + forecast + health score into one JSON object
18. LLM call (Ollama) with that JSON as input → `/insights/latest`
19. Insight caching (don't call the LLM on every dashboard load — generate on a schedule or on-demand)

**Stage 6 — Hardening & Polish**
20. Security pass (Section 7 checklist)
21. Mobile/responsive pass
22. Error handling audit (every endpoint should handle "no data yet" and "invalid input" without 500 errors)
23. Seed/demo data script so the demo doesn't rely on live manual entry

Nothing in Stage 3+ should be started until Stage 1–2 are working end-to-end with real data flowing through the dashboard — building anomaly detection against a database with no real transactions in it just produces meaningless output.

---

## 4. Financial Health Score Formula

```
cash_flow_score      = min(100, (income - expenses) / income * 200)
savings_score         = min(100, savings_rate / 30 * 100)          # 30% savings rate = 100
budget_control_score  = 100 - (categories_over_budget / total_categories * 100)
recurring_score       = 100 - (recurring_expenses / income * 100)
stability_score       = 100 - (stdev(last_3_months_spending) / mean(last_3_months_spending) * 100)

overall_score = average(cash_flow_score, savings_score, budget_control_score,
                         recurring_score, stability_score)
```
Clamp every sub-score to the 0-100 range before averaging.

---

## 5. Anomaly Detection & Forecasting (statistical, not ML — see rationale below)

**Anomaly detection (per category, needs ≥5 prior transactions in that category to run):**
```
mean = average(past_amounts_in_category)
stdev = standard_deviation(past_amounts_in_category)
z = (new_amount - mean) / stdev
flag as anomaly if abs(z) > 2.5
```

**Forecasting (per category, needs ≥2 months of data):**
```
predicted = average(last_3_months_totals_in_category)
predicted_low  = predicted * 0.9
predicted_high = predicted * 1.1
```

**Why not scikit-learn/XGBoost/Isolation Forest yet:** with one user's few months of transactions, there isn't enough data to train a model without just overfitting noise. Statistical methods are transparent, explainable in documentation/viva, and require no training set. Only revisit ML models once real usage produces enough data volume (document this as a deliberate staged decision in your report).

---

## 6. Empty-State Rules (must be implemented, not optional)

| Data available | Dashboard behavior |
|---|---|
| 0 transactions | Show baseline only, prompt to add first transaction, no charts |
| < 1 month | Show running totals only; hide anomaly detection and forecast (don't show a broken/meaningless number) |
| 1–3 months, <5 transactions/category | Anomaly detection skipped for that category; forecast shown as wide range with a note |
| 3+ months | Full feature set active |

---

## 7. Security Checklist (apply during Stage 6, keep in mind throughout)

- [ ] Passwords hashed with bcrypt/argon2 — never stored plaintext
- [ ] All DB queries parameterized (SQLAlchemy or equivalent) — no string-concatenated SQL
- [ ] JWT tokens with expiry, refresh handled explicitly
- [ ] HTTPS in any non-local deployment
- [ ] OCR output sanitized before DB insertion (treat as untrusted input)
- [ ] Login rate-limited
- [ ] File upload validation on receipt images (type, size limits)

---

## 8. Definition of Done

The project is complete when:
- A new user can register, complete onboarding, and reach a working (empty-state-correct) dashboard
- Manual entry and receipt OCR both correctly populate the same `expenses` table
- Anomaly detection, recurring detection, and forecasting all produce output once enough data exists, and correctly show reduced/placeholder output when it doesn't
- The what-if simulator produces numbers consistent with the main dashboard's formulas
- The health score is traceable to the documented formula in Section 4
- The AI insight text is generated from structured JSON only, and reflects the same numbers shown elsewhere on the dashboard
- Security checklist (Section 7) is complete
- A seed/demo script can populate a fresh database with realistic multi-month data for presentation purposes
