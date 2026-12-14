from datetime import datetime, date, timedelta
import json
import time
import urllib.request
import urllib.error
import urllib.parse
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, auth
from app.database import get_db
from app.config import settings

router = APIRouter(prefix="/insights", tags=["AI Analyst Insights"])

ALLOWED_LOCAL_GATEWAYS = {"127.0.0.1", "localhost", "host.docker.internal", "192.168.65.254"}

def build_candidate_urls(base_url: str, default_port: int, path_suffix: str) -> list[str]:
    """Generates candidate URLs for local LLMs strictly adhering to loopback/gateway validation."""
    raw = (base_url or "").strip()
    candidates = []

    if raw:
        normalized = raw.rstrip("/")
        if not normalized.startswith("http://") and not normalized.startswith("https://"):
            normalized = "http://" + normalized

        # Strip existing path suffixes if user typed them to prevent duplication
        for suffix in [path_suffix, "/v1/chat/completions", "/chat/completions", "/api/generate", "/v1"]:
            if normalized.endswith(suffix):
                normalized = normalized[:-len(suffix)].rstrip("/")
                break

        # Validate host portion belongs to loopback / local network
        parsed = urllib.parse.urlparse(normalized)
        host = (parsed.hostname or "").lower()
        if host in ALLOWED_LOCAL_GATEWAYS or host.startswith("127."):
            candidates.append(f"{normalized}{path_suffix}")

    # Standard Docker and local gateways (loopback only)
    for gw in ["127.0.0.1", "localhost", "host.docker.internal"]:
        candidates.append(f"http://{gw}:{default_port}{path_suffix}")

    # Remove duplicates preserving order
    seen = set()
    unique_candidates = []
    for c in candidates:
        if c not in seen:
            seen.add(c)
            unique_candidates.append(c)
    return unique_candidates


def execute_http_with_fallback(urls: list[str], payload: dict, headers: dict, timeout: int = 60) -> tuple[dict, str]:
    """Tries a list of candidate URLs and returns (response_json, working_url)."""
    last_error = None
    data_bytes = json.dumps(payload).encode("utf-8") if payload is not None else None

    for url in urls:
        try:
            req = urllib.request.Request(
                url,
                data=data_bytes,
                headers=headers,
                method="POST" if data_bytes is not None else "GET"
            )
            # Use quick connect timeout
            with urllib.request.urlopen(req, timeout=timeout) as response:
                body = response.read().decode("utf-8")
                return json.loads(body), url
        except urllib.error.HTTPError as e:
            error_body = ""
            try:
                error_body = e.read().decode("utf-8")
            except Exception:
                pass
            last_error = f"HTTP {e.code}: {e.reason} - {error_body}"
            # If server returned HTTP 4xx/5xx, server is reachable but rejected request
            raise Exception(last_error)
        except Exception as e:
            last_error = f"Connection failed to {url}: {e}"
            continue

    raise Exception(f"All candidate endpoints failed. Last error: {last_error}")


def get_lm_studio_loaded_model(candidate_urls: list[str]) -> tuple[str, str]:
    """Auto-detects the currently loaded model ID from LM Studio's /v1/models endpoint."""
    for cand in candidate_urls:
        try:
            base = cand.split("/v1/")[0]
            models_url = f"{base}/v1/models"
            req = urllib.request.Request(models_url)
            with urllib.request.urlopen(req, timeout=3) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                models_list = data.get("data", [])
                if models_list and "id" in models_list[0]:
                    return models_list[0]["id"], cand
        except Exception:
            continue
    return "", candidate_urls[0] if candidate_urls else ""


def generate_local_fallback_report(data: dict) -> str:
    summary = data.get("current_month_summary", {})
    health = data.get("financial_health_score", {})
    anomalies = data.get("anomalies", [])
    recurring = data.get("recurring_expenses", [])
    budgets = data.get("budgets", [])
    forecasts = data.get("forecasts", [])
    goals = data.get("goals", [])

    currency = data.get("currency", "₹")
    user_name = data.get("user_name", "Friend")
    month_name = data.get("month", "This Month")

    income = summary.get("income", 0.0)
    expenses = summary.get("expenses", 0.0)
    savings = summary.get("savings", 0.0)
    savings_rate = summary.get("savings_rate", 0.0)
    overall_score = health.get("overall", 80.0)

    report_lines = []
    report_lines.append(f"FINANCIAL HEALTH REPORT - {month_name.upper()}")
    report_lines.append(f"Prepared for: {user_name} | Currency: {currency}")
    report_lines.append("=" * 45)
    report_lines.append("")

    # 1. Overall Assessment
    report_lines.append("OVERALL AUDIT ASSESSMENT")
    report_lines.append(f"Financial Health Score: {overall_score:.1f}% out of 100")
    if overall_score >= 80:
        report_lines.append("Status: 🌟 In Great Shape! Your cash flow is positive, you are spending well below what you earn, and your savings cushion is growing nicely.")
    elif overall_score >= 60:
        report_lines.append("Status: 👍 Doing Well. You are in positive territory, but keeping an eye on non-essential spending and subscriptions will help you save even faster.")
    elif overall_score >= 40:
        report_lines.append("Status: ⚠️ Needs a Little Attention. Your expenses are eating into most of your income this month. A few small adjustments will quickly put you back on track.")
    else:
        report_lines.append("Status: 🚨 Action Needed. You are currently spending more than you earn this month. Let's pause non-essential purchases to protect your safety fund.")
    report_lines.append("")

    # 2. Income & Savings Analysis
    report_lines.append("INCOME & SAVINGS ANALYSIS")
    report_lines.append(f"• Total Money In: {currency} {income:,.2f}")
    report_lines.append(f"• Total Money Out: {currency} {expenses:,.2f}")
    if savings >= 0:
        report_lines.append(f"• Money Kept (Savings): {currency} {savings:,.2f} (You saved {savings_rate:.1f}% of your earnings)")
    else:
        report_lines.append(f"• Monthly Shortfall: -{currency} {abs(savings):,.2f} (Expenses exceeded income by {currency} {abs(savings):,.2f})")

    if savings_rate >= 30:
        report_lines.append("Great job! Saving 30% or more puts you in the top tier of financial peace of mind.")
    elif savings_rate >= 20:
        report_lines.append("Solid work! A 20%+ savings rate consistently builds a dependable safety net over time.")
    elif savings_rate > 0:
        report_lines.append("You are in the green! Striving for a 20% savings habit will give you stronger cushion against surprises.")
    else:
        report_lines.append("Try tracking daily small expenses for the next 7 days to spot quick areas to trim.")
    report_lines.append("")

    # 3. Category Spending & Budgets
    report_lines.append("CATEGORY SPENDING & BUDGET CONTROL")
    report_lines.append(f"Total spending across all categories: {currency} {expenses:,.2f}")
    if budgets:
        over_budget = [b for b in budgets if b["spent"] > b["limit"]]
        near_budget = [b for b in budgets if b["spent"] <= b["limit"] and (b["spent"] / b["limit"] >= 0.80)]
        if over_budget:
            report_lines.append("Categories that went over your planned monthly limit:")
            for b in over_budget:
                extra = b["spent"] - b["limit"]
                report_lines.append(f" • {b['category']}: Spent {currency} {b['spent']:,.2f} vs limit of {currency} {b['limit']:,.2f} (Over by {currency} {extra:,.2f})")
        elif near_budget:
            report_lines.append("You are within limits overall, but getting close to the cap on:")
            for b in near_budget:
                pct = (b['spent'] / b['limit']) * 100
                report_lines.append(f" • {b['category']}: Spent {currency} {b['spent']:,.2f} of {currency} {b['limit']:,.2f} ({pct:.0f}% used)")
        else:
            report_lines.append("👏 Excellent budget discipline! You stayed comfortably within every single category budget.")
    else:
        report_lines.append("No monthly category limits set yet. Setting simple spending caps in Settings for Food, Shopping, or Bills helps prevent surprise end-of-month pinches.")
    report_lines.append("")

    # 4. Anomalies / Unusual Purchases
    report_lines.append("STATISTICAL ANOMALIES & EXTRAORDINARY SPENDING")
    if anomalies:
        report_lines.append(f"We spotted {len(anomalies)} purchase(s) noticeably higher than your usual spending:")
        for a in anomalies:
            report_lines.append(f" • {a['date']}: {a['merchant']} ({a['category']}) — {currency} {a['amount']:,.2f} ({a.get('reason', 'Noticeably higher than normal')})")
        report_lines.append("Tip: Take a quick look to confirm these were planned one-time purchases and not accidental or duplicate charges.")
    else:
        report_lines.append("✅ Everything looks normal! No unusually large purchases or surprise charges found in your recent activity.")
    report_lines.append("")

    # 5. Forecast
    report_lines.append("TARGET FORECAST")
    if forecasts:
        report_lines.append("Estimated expenses for next month based on your recent spending habits:")
        for f in forecasts:
            report_lines.append(f" • {f['category_name']}: Expected between {currency} {f['predicted_low']:,.0f} and {currency} {f['predicted_high']:,.0f}")
    else:
        report_lines.append("We are still learning your spending rhythm. As you log more expenses, we will predict next month's bills for you!")
    report_lines.append("")

    # 6. Strategic Recommendations
    report_lines.append("STRATEGIC RECOMMENDATIONS")
    tips = []
    if savings < 0:
        tips.append(f"1. Freeze Non-Essential Spending: Pause dining out, online shopping, and subscription upgrades for the next 2 weeks to stop cash drain.")
    elif savings_rate < 20:
        boost_target = max(1000.0, income * 0.05)
        tips.append(f"1. Pocket An Extra {currency}{boost_target:,.0f}: Trimming just a couple of takeaway meals or unused digital services will easily get your savings rate over 20%.")
    else:
        tips.append(f"1. Automate Your Savings: Set up an auto-transfer of {currency}{max(2000.0, savings * 0.5):,.0f} right when your income arrives so you save before you spend.")

    if anomalies:
        tips.append("2. Check Your Big Purchases: Review the flagged unusual expenses above to confirm they were one-off needs rather than new recurring habits.")
    elif budgets and any(b["spent"] > b["limit"] for b in budgets):
        top_over = [b for b in budgets if b["spent"] > b["limit"]][0]
        tips.append(f"2. Reset Your {top_over['category']} Budget: You exceeded your limit here. Try switching to a weekly spending allowance for this category.")
    elif not budgets:
        tips.append("2. Set 2 Simple Budget Caps: Go to Settings and set a monthly limit for your two biggest spending areas (like Food and Shopping).")
    else:
        tips.append("2. Celebrate Your Budget Discipline: You stayed under budget everywhere! Consider redirecting some of that leftover money into your savings goal.")

    if goals:
        primary_goal = goals[0]
        needed = max(0.0, primary_goal["target_amount"] - primary_goal["current_amount"])
        tips.append(f"3. Focus on '{primary_goal['goal_name']}': You need {currency}{needed:,.0f} to reach it. At your current pace, you're making steady headway!")
    else:
        tips.append("3. Create a Fun Savings Goal: Whether it's an emergency fund, a vacation, or a gadget, setting a specific goal in the Goals tab makes saving rewarding.")

    report_lines.extend(tips)
    return "\n".join(report_lines)


def query_llm_provider(provider: str, base_url: str, api_key: str, model: str, prompt: str) -> str:
    """Invokes the selected LLM provider and returns the raw response text."""
    provider = (provider or "fallback").lower()

    if provider == "fallback":
        return ""

    if provider == "lm-studio":
        candidates = build_candidate_urls(base_url, 1234, "/v1/chat/completions")
        
        # Auto-detect loaded model from LM Studio if not specified or generic
        model_name = (model or "").strip()
        if not model_name or model_name.lower() in ["lm-studio", "auto", "default"]:
            detected_id, _ = get_lm_studio_loaded_model(candidates)
            if detected_id:
                model_name = detected_id
            else:
                model_name = "lm-studio"
        
        req_payload = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": "You are a friendly, encouraging personal finance coach who explains money clearly, practically, and simply in everyday plain language without confusing technical jargon."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.15
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key or 'lm-studio'}"
        }
        res_json, working_url = execute_http_with_fallback(candidates, req_payload, headers, timeout=60)
        return res_json.get("choices", [{}])[0].get("message", {}).get("content", "").strip()


    elif provider == "ollama":
        candidates = build_candidate_urls(base_url, 11434, "/api/generate")
        model_name = model.strip() if model and model.strip() else "llama3"
        
        req_payload = {
            "model": model_name,
            "prompt": prompt,
            "stream": False,
            "options": {"temperature": 0.15}
        }
        headers = {"Content-Type": "application/json"}
        res_json, working_url = execute_http_with_fallback(candidates, req_payload, headers, timeout=90)
        return res_json.get("response", "").strip()

    elif provider == "deepseek":
        if not api_key or not api_key.strip():
            raise Exception("DeepSeek API Key is required. Please save your API Key in Settings.")
        
        url = "https://api.deepseek.com/chat/completions"
        model_name = model.strip() if model and model.strip() else "deepseek-chat"
        req_payload = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": "You are a friendly, encouraging personal finance coach who explains money clearly, practically, and simply in everyday plain language without confusing technical jargon."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.15
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key.strip()}"
        }
        res_json, _ = execute_http_with_fallback([url], req_payload, headers, timeout=90)
        return res_json.get("choices", [{}])[0].get("message", {}).get("content", "").strip()

    elif provider == "openai":
        if not api_key or not api_key.strip():
            raise Exception("OpenAI API Key is required. Please save your API Key in Settings.")
        
        url = "https://api.openai.com/v1/chat/completions"
        model_name = model.strip() if model and model.strip() else "gpt-4o-mini"
        req_payload = {
            "model": model_name,
            "messages": [
                {"role": "system", "content": "You are a friendly, encouraging personal finance coach who explains money clearly, practically, and simply in everyday plain language without confusing technical jargon."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.15
        }
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key.strip()}"
        }
        res_json, _ = execute_http_with_fallback([url], req_payload, headers, timeout=60)
        return res_json.get("choices", [{}])[0].get("message", {}).get("content", "").strip()

    elif provider == "gemini":
        if not api_key or not api_key.strip():
            raise Exception("Google Gemini API Key is required. Please save your API Key in Settings.")
        
        model_name = model.strip() if model and model.strip() else "gemini-1.5-flash"
        # Strip models/ prefix if typed
        if model_name.startswith("models/"):
            model_name = model_name[len("models/"):]
            
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key.strip()}"
        req_payload = {
            "contents": [{
                "parts": [{"text": prompt}]
            }],
            "generationConfig": {
                "temperature": 0.15
            }
        }
        headers = {"Content-Type": "application/json"}
        res_json, _ = execute_http_with_fallback([url], req_payload, headers, timeout=60)
        candidates_list = res_json.get("candidates", [])
        if not candidates_list:
            raise Exception(f"Gemini API returned no candidates. Response: {res_json}")
        return candidates_list[0].get("content", {}).get("parts", [{}])[0].get("text", "").strip()

    else:
        raise Exception(f"Unknown AI provider: {provider}")



@router.post("/test-connection", response_model=schemas.AITestResponse)
def test_ai_connection(
    test_req: schemas.AITestRequest,
    current_user: models.User = Depends(auth.get_current_user)
):
    """Tests connection to the specified AI model provider."""
    provider = test_req.ai_provider
    base_url = test_req.ai_base_url or current_user.ai_base_url
    api_key = test_req.ai_api_key or current_user.ai_api_key
    model = test_req.ai_model or current_user.ai_model

    if provider == "fallback":
        return schemas.AITestResponse(
            success=True,
            message="Offline statistical audit engine is operational and ready."
        )

    t0 = time.time()
    try:
        response = query_llm_provider(
            provider=provider,
            base_url=base_url,
            api_key=api_key,
            model=model,
            prompt="Reply with 'AI connection verified.' and nothing else."
        )
        latency = (time.time() - t0) * 1000
        return schemas.AITestResponse(
            success=True,
            message=f"Connection successful! Response: {response[:100]}",
            detected_model=model or provider,
            latency_ms=round(latency, 1)
        )
    except Exception as e:
        latency = (time.time() - t0) * 1000
        return schemas.AITestResponse(
            success=False,
            message=f"Connection test failed: {str(e)}",
            latency_ms=round(latency, 1)
        )

def build_analytics_payload(current_user: models.User, db: Session) -> dict:
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # Use the exact same summary & category math as the Dashboard so all numbers match 100%
    from app.routes.dashboard import get_dashboard_summary, get_dashboard_categories, get_dashboard_health_score
    dash_summary = get_dashboard_summary(current_user=current_user, db=db)
    total_income = float(dash_summary.get("income", 0.0))
    total_expenses = float(dash_summary.get("expenses", 0.0))
    savings_val = float(dash_summary.get("savings", 0.0))
    savings_rate_val = float(dash_summary.get("savings_rate", 0.0))

    dash_cats = get_dashboard_categories(current_user=current_user, db=db)
    category_expenses = [
        {
            "category_name": c.category_name if hasattr(c, "category_name") else c.get("category_name", "Other"),
            "total_spent": float(c.amount if hasattr(c, "amount") else c.get("amount", 0.0))
        }
        for c in (dash_cats.get("categories", []) if isinstance(dash_cats, dict) else getattr(dash_cats, "categories", []))
    ]

    # Health Data
    health_data = get_dashboard_health_score(current_user=current_user, db=db)

    # Recent Expenses (for factual merchant/date/amount grounding)
    recent_exp_rows = db.query(models.Expense).filter(
        models.Expense.user_id == current_user.id
    ).order_by(models.Expense.date.desc(), models.Expense.id.desc()).limit(10).all()
    recent_expenses = [
        {
            "date": str(e.date),
            "merchant": e.merchant or "Unspecified",
            "category": e.category.name if e.category else "Other",
            "amount": float(e.amount or 0.0)
        }
        for e in recent_exp_rows
    ]

    # Recent Incomes
    recent_inc_rows = db.query(models.Income).filter(
        models.Income.user_id == current_user.id
    ).order_by(models.Income.date.desc(), models.Income.id.desc()).limit(5).all()
    recent_incomes = [
        {
            "date": str(i.date),
            "source": i.source or "Income",
            "amount": float(i.amount or 0.0)
        }
        for i in recent_inc_rows
    ]

    # Anomalies
    anomalies_query = db.query(models.Anomaly).filter(
        models.Anomaly.user_id == current_user.id
    ).join(models.Expense).order_by(models.Expense.date.desc()).limit(5).all()
    
    anomalies_list = [
        {
            "category": a.expense.category.name if (a.expense and a.expense.category) else "Uncategorized",
            "merchant": (a.expense.merchant if a.expense else None) or "Unspecified",
            "amount": float(a.expense.amount) if a.expense else 0.0,
            "date": str(a.expense.date) if a.expense else "",
            "reason": a.reason
        }
        for a in anomalies_query
    ]

    # Recurring
    recurring_query = db.query(models.RecurringExpense).filter(
        models.RecurringExpense.user_id == current_user.id
    ).all()
    recurring_list = [
        {
            "merchant": r.merchant,
            "avg_amount": float(r.avg_amount),
            "frequency_days": r.frequency_days,
            "last_seen": str(r.last_seen)
        }
        for r in recurring_query
    ]

    # Budgets
    budgets_query = db.query(models.Budget).filter(models.Budget.user_id == current_user.id).all()
    budgets_list = []
    for b in budgets_query:
        spent = db.query(func.sum(models.Expense.amount)).filter(
            models.Expense.user_id == current_user.id,
            models.Expense.category_id == b.category_id,
            models.Expense.date >= start_of_month
        ).scalar() or 0.0
        budgets_list.append({
            "category": b.category.name if b.category else "Uncategorized",
            "limit": float(b.monthly_limit),
            "spent": float(spent)
        })

    # Goals
    goals_query = db.query(models.FinancialGoal).filter(models.FinancialGoal.user_id == current_user.id).all()
    goals_list = [
        {
            "goal_name": g.goal_name,
            "target_amount": float(g.target_amount),
            "current_amount": float(g.current_amount or 0.0),
            "target_date": str(g.target_date) if g.target_date else None
        }
        for g in goals_query
    ]

    # Forecasts
    from app.routes.analytics import get_forecast
    forecast_data = get_forecast(current_user=current_user, db=db)
    forecasts_list = forecast_data.get("forecasts", [])

    return {
        "user_name": current_user.name,
        "currency": current_user.currency,
        "month": today.strftime("%B %Y"),
        "current_month_summary": {
            "income": round(total_income, 2),
            "expenses": round(total_expenses, 2),
            "savings": round(savings_val, 2),
            "savings_rate": round(savings_rate_val, 1)
        },
        "financial_health_score": health_data,
        "category_expenses": category_expenses,
        "recent_expenses": recent_expenses,
        "recent_incomes": recent_incomes,
        "anomalies": anomalies_list,
        "recurring_expenses": recurring_list,
        "budgets": budgets_list,
        "goals": goals_list,
        "forecasts": [
            {
                "category_name": f.category_name,
                "predicted_low": f.predicted_low,
                "predicted_high": f.predicted_high,
                "predicted_month": str(f.predicted_month)
            }
            for f in forecasts_list
        ]
    }


def generate_fallback_chat_reply(question: str, data: dict) -> tuple[str, list[str]]:
    """Context-grounded, friendly rule engine that answers financial questions simply when no cloud LLM is active."""
    q = (question or "").lower().strip()
    summary = data.get("current_month_summary", {})
    health = data.get("financial_health_score", {})
    currency = data.get("currency", "₹")
    income = summary.get("income", 0.0)
    expenses = summary.get("expenses", 0.0)
    savings = summary.get("savings", 0.0)
    savings_rate = summary.get("savings_rate", 0.0)
    overall_health = health.get("overall", 85.0)
    budgets = data.get("budgets", [])
    anomalies = data.get("anomalies", [])
    goals = data.get("goals", [])
    categories = data.get("category_expenses", [])

    suggested = ["💡 How can I save more?", "🏷️ Review my budgets", "🎯 Check my savings goal"]

    # 1. Greetings
    if any(q.startswith(k) or q == k for k in ["hi", "hello", "hey", "greetings", "good morning", "good evening", "howdy"]):
        reply = (
            f"### 👋 Hi there! Great to chat with you.\n\n"
            f"Here is your money snapshot at a glance:\n"
            f"- **Financial Health:** **{overall_health:.0f}%** ({'🌟 Great shape' if overall_health >= 80 else '👍 Doing well' if overall_health >= 60 else '⚠️ Needs a little care'})\n"
            f"- **Income Earned:** **{currency}{income:,.2f}**\n"
            f"- **Total Spent:** **{currency}{expenses:,.2f}**\n"
            f"- **Saved So Far:** **{currency}{savings:,.2f}** ({savings_rate:.1f}% savings rate)\n\n"
            f"What would you like to explore today? Ask me anything about cutting costs, staying on budget, or reaching your savings goals!"
        )
        return reply, ["💡 Tips to save an extra ₹5,000", "🏷️ Am I over budget?", "🔍 Any big surprise expenses?"]

    # 2. Saving money / cutting costs
    elif any(k in q for k in ["save", "saving", "cut", "reduce", "trim", "less", "surplus", "pocket"]):
        boost_target = max(1000.0, income * 0.05) if income > 0 else 2000.0
        if savings > 0:
            status_text = f"You are currently saving **{currency}{savings:,.2f}** this month (**{savings_rate:.1f}%** of your earnings)."
        else:
            status_text = f"Right now your spending is **{currency}{abs(savings):,.2f}** higher than your income this month."

        reply = (
            f"### 💡 Practical Ways to Save More\n\n"
            f"{status_text} Aiming for **20% to 30%** is a great personal benchmark.\n\n"
            f"**3 Simple Steps You Can Take Right Now:**\n"
            f"1. **Pay Yourself First:** When your income arrives, automatically put aside **{currency}{boost_target:,.0f}** before doing any discretionary spending.\n"
            f"2. **Check Dining & Quick Treats:** Food and takeaway orders are usually the easiest place to save without feeling pinched. Swapping 2 meals a week can save hundreds.\n"
            f"3. **Audit Unused Subscriptions:** Review recurring apps, streaming services, or gym memberships that you haven't used this month.\n\n"
            f"*(You can also test custom spending cuts in the **What-If Simulator**!)*"
        )
        suggested = ["Open What-If Simulator", "Where did my money go?", "Check My Savings Goal"]
        return reply, suggested

    # 3. Anomalies / Unusual / High Spending
    elif any(k in q for k in ["anomaly", "unusual", "spike", "flag", "weird", "fraud", "deviation", "surprise", "high spend", "big"]):
        if anomalies:
            count = len(anomalies)
            items_text = "\n".join([f"- **{a['date']}**: {a['merchant']} ({a['category']}) — **{currency}{a['amount']:,.2f}** (*{a.get('reason', 'Noticeably higher than usual')}*)" for a in anomalies])
            verb = "were" if count > 1 else "was"
            reply = (
                f"### 🔍 Unusual Spending Check\n\n"
                f"We found **{count} purchase{'s' if count > 1 else ''}** that {verb} noticeably larger than your typical spending:\n\n"
                f"{items_text}\n\n"
                f"**What to do:** Take a quick look through your receipts or bank app to ensure these were planned one-off purchases, and not duplicate charges or recurring subscriptions you forgot about."
            )
        else:
            reply = (
                f"### 🔍 Unusual Spending Check\n\n"
                f"✅ **Everything looks smooth!** All of your recent purchases match your typical spending habits. No unexpected spikes or mystery charges detected."
            )
        suggested = ["Check Category Budgets", "💡 Tips to save more", "Review Total Spending"]
        return reply, suggested

    # 4. Budgets / Spending limits
    elif any(k in q for k in ["budget", "cap", "limit", "overrun", "exceed", "allowance", "over"]):
        if budgets:
            over = [b for b in budgets if b["spent"] > b["limit"]]
            near = [b for b in budgets if b["spent"] <= b["limit"] and (b["spent"] / b["limit"] >= 0.80)]
            if over:
                over_items = "\n".join([f"- **{b['category']}**: Spent **{currency}{b['spent']:,.2f}** (limit was **{currency}{b['limit']:,.2f}** — over by {currency}{b['spent'] - b['limit']:,.2f})" for b in over])
                reply = (
                    f"### 🏷️ Budget Check\n\n"
                    f"⚠️ **Heads up!** You have exceeded your planned spending limit in:\n\n"
                    f"{over_items}\n\n"
                    f"**Helpful Tip:** Try pausing extra purchases in these categories for the rest of the month so you don't eat into your savings."
                )
            elif near:
                near_items = "\n".join([f"- **{b['category']}**: Spent **{currency}{b['spent']:,.2f}** of **{currency}{b['limit']:,.2f}** ({(b['spent']/b['limit'])*100:.0f}% used)" for b in near])
                reply = (
                    f"### 🏷️ Budget Check\n\n"
                    f"🔔 You are within budget overall, but close to the limit on:\n\n"
                    f"{near_items}\n\n"
                    f"Keep an eye on these over the next week to finish the month strong!"
                )
            else:
                reply = (
                    f"### 🏷️ Budget Check\n\n"
                    f"🎯 **Fantastic work!** You are well within your budget limits across all {len(budgets)} tracked categories. Keep up the great discipline!"
                )
        else:
            reply = (
                f"### 🏷️ Budget Check\n\n"
                f"You haven't set up any monthly category budgets yet.\n\n"
                f"**Why set a budget?** Setting a spending limit for your top 2 categories (like Groceries, Dining Out, or Shopping) helps you stay on track and avoid end-of-month surprises.\n\n"
                f"You can easily set these up anytime in **Settings**."
            )
        suggested = ["Go to Settings", "Where did my money go?", "💡 How can I save more?"]
        return reply, suggested

    # 5. Goals / Milestones / Future targets
    elif any(k in q for k in ["goal", "target", "milestone", "retire", "house", "car", "vacation", "trip", "emergency"]):
        if goals:
            primary = goals[0]
            target_amt = primary.get("target_amount", 0.0)
            curr_amt = primary.get("current_amount", 0.0)
            needed = max(0.0, target_amt - curr_amt)
            pct = (curr_amt / target_amt * 100) if target_amt > 0 else 0
            months = round(needed / max(1.0, savings), 1) if savings > 0 else "a few"
            reply = (
                f"### 🎯 Savings Goal Progress\n\n"
                f"Here is where you stand on your goal: **{primary.get('goal_name', 'Primary Goal')}**\n"
                f"- **Goal Target:** {currency}{target_amt:,.2f}\n"
                f"- **Saved So Far:** {currency}{curr_amt:,.2f} (**{pct:.0f}%** achieved!)\n"
                f"- **Remaining Needed:** {currency}{needed:,.2f}\n\n"
                f"**Estimated Timeline:** At your current monthly savings of **{currency}{savings:,.2f}**, you are on track to reach this goal in about **{months} months**."
            )
        else:
            reply = (
                f"### 🎯 Savings Goal Progress\n\n"
                f"You haven't set up any financial goals yet!\n\n"
                f"Setting a specific goal—like an **Emergency Fund**, a **Holiday Trip**, or a **New Gadget**—makes saving exciting and measurable. You can create your first goal in the **Goals** tab!"
            )
        suggested = ["Go to Goals", "💡 How can I save more?", "Open What-If Simulator"]
        return reply, suggested

    # 6. Specific category or recent transactions / income lookup
    elif any(c.get("category_name", "").lower() in q for c in categories if c.get("category_name")):
        matched = [c for c in categories if c.get("category_name", "").lower() in q]
        c = matched[0]
        cat_name = c.get("category_name", "Category")
        cat_spent = c.get("total_spent", 0.0)
        b_match = next((b for b in budgets if b.get("category", "").lower() == cat_name.lower()), None)
        budget_note = ""
        if b_match:
            lim = b_match.get("limit", 0.0)
            if cat_spent > lim:
                budget_note = f"\n- **Budget Status:** Over your {currency}{lim:,.2f} limit by **{currency}{cat_spent - lim:,.2f}**."
            else:
                budget_note = f"\n- **Budget Status:** Within your {currency}{lim:,.2f} limit (**{currency}{lim - cat_spent:,.2f}** remaining)."
        reply = (
            f"### 🏷️ {cat_name} Spending Breakdown\n\n"
            f"- **Total Spent on {cat_name}:** **{currency}{cat_spent:,.2f}**"
            f"{budget_note}\n\n"
            f"Your overall monthly expenses are **{currency}{expenses:,.2f}**."
        )
        return reply, ["Where did my money go?", "💡 How can I save more?", "🏷️ Review my budgets"]

    elif any(k in q for k in ["recent", "last", "transaction", "merchant", "bought", "purchase", "history"]):
        recent_exp = data.get("recent_expenses", [])
        if recent_exp:
            lines = "\n".join([f"- **{e['date']}**: {e['merchant']} ({e['category']}) — **{currency}{e['amount']:,.2f}**" for e in recent_exp[:5]])
            reply = (
                f"### 🧾 Your Recent Transactions\n\n"
                f"Here are your latest logged purchases:\n\n"
                f"{lines}\n\n"
                f"Total monthly outflow is **{currency}{expenses:,.2f}**."
            )
        else:
            reply = "### 🧾 Your Recent Transactions\n\nYou have not logged any individual expense transactions yet."
        return reply, ["Where did my money go?", "🔍 Any big surprise expenses?", "💡 How can I save more?"]

    # 7. Where did my money go / Category breakdown
    elif any(k in q for k in ["where", "category", "dining", "food", "shopping", "bills", "most", "breakdown", "spend on"]):
        if categories:
            cat_list = "\n".join([f"- **{c.get('category_name', 'Category')}**: {currency}{c.get('total_spent', 0.0):,.2f}" for c in categories[:5]])
            reply = (
                f"### 🛒 Your Top Spending Areas\n\n"
                f"Here is where most of your money went this month:\n\n"
                f"{cat_list}\n\n"
                f"**Total Spent:** **{currency}{expenses:,.2f}**\n\n"
                f"Would you like advice on trimming any of these specific areas?"
            )
        else:
            reply = (
                f"### 🛒 Your Spending Breakdown\n\n"
                f"Your total spending this month is **{currency}{expenses:,.2f}** across your logged purchases.\n\n"
                f"Log transactions regularly to see detailed category-by-category charts on the **Dashboard** and **Trends** pages!"
            )
        suggested = ["💡 How can I save more?", "🏷️ Check category budgets", "Review Goals"]
        return reply, suggested

    # 7. General summary / fallback
    else:
        reply = (
            f"### 📊 Your Money Summary at a Glance\n\n"
            f"- **Overall Health Score:** **{overall_health:.0f}%** ({'🌟 Great shape' if overall_health >= 80 else '👍 Doing well' if overall_health >= 60 else '⚠️ Needs a little care'})\n"
            f"- **Money In (Income):** {currency}{income:,.2f}\n"
            f"- **Money Out (Expenses):** {currency}{expenses:,.2f}\n"
            f"- **Money Kept (Savings):** {currency}{savings:,.2f} ({savings_rate:.1f}% savings rate)\n\n"
            f"How can I help you next? Feel free to ask: *\"How can I save more?\"*, *\"Did I spend too much on food?\"*, or *\"Am I on track for my savings goal?\"*"
        )
        return reply, ["💡 How can I save more?", "🏷️ Am I over budget?", "🔍 Any big surprise expenses?"]


@router.post("/ask", response_model=schemas.AIChatResponse)
def ask_ai_analyst(
    chat_req: schemas.AIChatRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Interactive conversational copilot endpoint grounded in the user's active financial ledger."""
    question = (chat_req.question or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    provider = current_user.ai_provider or "fallback"
    payload = build_analytics_payload(current_user, db)

    if provider == "fallback":
        ans, suggestions = generate_fallback_chat_reply(question, payload)
        return schemas.AIChatResponse(
            answer=ans,
            suggested_actions=suggestions,
            provider="fallback"
        )

    # Cloud / Local LLM Provider Prompt
    prompt = f"""You are a friendly, encouraging personal finance coach. You help people understand their money in simple, everyday language.
User Name: {current_user.name}
User Currency: {current_user.currency}

User's Real Financial Data:
{json.dumps(payload, indent=2)}

User's Question:
"{question}"

Key Guidelines:
1. STRICT FACTUALITY: Every single number, category total, merchant, date, budget, and goal MUST come verbatim from the JSON above. NEVER invent, estimate, or hallucinate any figure. If a value is 0 or a list is empty, state that clearly.
2. Consistency: Always use the exact `current_month_summary` (`income`, `expenses`, `savings`, `savings_rate`) and `financial_health_score.overall` values.
3. Tone: Warm, helpful, encouraging, and human—like a knowledgeable friend.
4. Language: Plain, simple, everyday English. DO NOT use technical or statistical jargon (e.g. NEVER mention 'Z-score', 'Gaussian distribution', 'standard deviation', 'discretionary buffers', 'capital commitments', or 'velocity metrics').
5. Structure: Clean Markdown (subheadings ###, bold numbers, short bullet points). Keep it concise (max 2-3 short paragraphs or 3 clear action steps).
"""

    try:
        raw_answer = query_llm_provider(
            provider=provider,
            base_url=current_user.ai_base_url,
            api_key=current_user.ai_api_key,
            model=current_user.ai_model,
            prompt=prompt
        )
        if not raw_answer:
            raise Exception("Provider returned empty answer.")
        return schemas.AIChatResponse(
            answer=raw_answer,
            suggested_actions=["💡 How can I save more?", "🏷️ Review my budgets", "🎯 Check my savings goal"],
            provider=provider
        )
    except Exception as e:
        fallback_ans, suggestions = generate_fallback_chat_reply(question, payload)
        warning_header = f"*[Notice: Cloud AI '{provider}' unavailable ({str(e)}). Answer generated via On-Device Engine]*\n\n"
        return schemas.AIChatResponse(
            answer=warning_header + fallback_ans,
            suggested_actions=suggestions,
            provider="fallback"
        )


@router.get("/latest", response_model=schemas.InsightResponse)
@router.post("/generate", response_model=schemas.InsightResponse)
def get_latest_ai_insight(
    force: bool = Query(False, description="Force re-generation bypassing cache"),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    provider = current_user.ai_provider or "fallback"

    # 1. Check Cache if not forced
    if not force:
        last_insight = db.query(models.Insight).filter(
            models.Insight.user_id == current_user.id
        ).order_by(models.Insight.created_at.desc()).first()

        if last_insight:
            new_expenses = db.query(func.count(models.Expense.id)).filter(
                models.Expense.user_id == current_user.id,
                models.Expense.created_at > last_insight.created_at
            ).scalar() or 0

            new_incomes = db.query(func.count(models.Income.id)).filter(
                models.Income.user_id == current_user.id,
                models.Income.created_at > last_insight.created_at
            ).scalar() or 0
            
            cache_duration = datetime.utcnow() - last_insight.created_at
            
            # Cache hit: less than 1 hour old, no new transactions, and not an error report
            if new_expenses == 0 and new_incomes == 0 and cache_duration < timedelta(hours=1) and "Error generating" not in (last_insight.insight_text or ""):
                return schemas.InsightResponse(
                    insight_text=last_insight.insight_text,
                    created_at=last_insight.created_at,
                    provider=provider
                )

    # 2. Build structured JSON payload using centralized helper
    analytics_payload = build_analytics_payload(current_user, db)
    health_data = analytics_payload["financial_health_score"]

    # 3. Generate Report
    prompt = f"""You are a friendly and expert Personal Finance Coach. You are writing a clear, encouraging, and easy-to-understand monthly financial checkup for {current_user.name}.
Do not invent any numbers outside this real dataset. Return only the clean text report.

Structured Financial JSON Data:
{json.dumps(analytics_payload, indent=2)}

Important Rules:
- STRICT FACTUALITY: Every number, merchant, category total, and goal you mention MUST match the JSON above verbatim. Never invent, guess, or alter any figures.
- Speak in plain, everyday English that anyone without a finance or tech background can easily understand.
- DO NOT use confusing jargon like 'Z-score', 'Gaussian variance', 'standard deviation', 'discretionary buffers', 'capital commitments', or 'velocity metrics'.
- Structure the report under these exact headings so the app can format it:
1. OVERALL AUDIT ASSESSMENT (include the financial health score of {health_data['overall']:.1f}% and warm, encouraging feedback)
2. INCOME & SAVINGS ANALYSIS (explain total money in, total money out, and savings rate simply)
3. CATEGORY SPENDING & BUDGET CONTROL (highlight where money went and note any categories that exceeded their budget)
4. STATISTICAL ANOMALIES & EXTRAORDINARY SPENDING (explain any unusually large or surprise purchases in everyday terms, or confirm that all spending was normal)
5. TARGET FORECAST (briefly estimate spending for next month)
6. STRATEGIC RECOMMENDATIONS (exactly 3 clear, practical, numbered tips with specific amounts to help them save more)
"""

    report_text = ""
    if provider == "fallback":
        report_text = generate_local_fallback_report(analytics_payload)
    else:
        try:
            report_text = query_llm_provider(
                provider=provider,
                base_url=current_user.ai_base_url,
                api_key=current_user.ai_api_key,
                model=current_user.ai_model,
                prompt=prompt
            )
            if not report_text:
                raise Exception("Provider returned empty response.")
        except Exception as e:
            # Fallback to local statistical audit with clear warning header
            error_note = f"[Notice: AI Provider '{provider}' encountered: {str(e)}]\n[Generated via Offline Financial Health Engine]\n\n"
            report_text = error_note + generate_local_fallback_report(analytics_payload)

    # 4. Save to Insight DB Cache
    new_insight = models.Insight(
        user_id=current_user.id,
        insight_text=report_text
    )
    db.add(new_insight)
    
    try:
        db.commit()
        db.refresh(new_insight)
        created_at = new_insight.created_at
    except Exception:
        db.rollback()
        created_at = datetime.utcnow()

    return schemas.InsightResponse(
        insight_text=report_text,
        created_at=created_at,
        provider=provider
    )


