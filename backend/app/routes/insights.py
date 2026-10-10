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
    summary = data["current_month_summary"]
    health = data["financial_health_score"]
    anomalies = data["anomalies"]
    recurring = data["recurring_expenses"]
    budgets = data["budgets"]
    forecasts = data["forecasts"]
    
    report_lines = []
    report_lines.append(f"FINANCIAL AUDIT STATEMENT - {data['month'].upper()}")
    report_lines.append(f"Client Profile: {data['user_name']} | Currency: {data['currency']}")
    report_lines.append("=" * 45)
    report_lines.append("")
    
    # Overall Assessment
    report_lines.append("OVERALL AUDIT ASSESSMENT")
    report_lines.append(f"Overall Financial Health Score: {health['overall']:.1f}%")
    if health["overall"] >= 80:
        report_lines.append("Status: Strong & Stable. Cash flow is positive and budget caps are well-maintained.")
    elif health["overall"] >= 50:
        report_lines.append("Status: Balanced. Monitor discretionary categories and recurring subscription outlays.")
    else:
        report_lines.append("Status: Action Required. High overhead and non-budgeted expenses are compressing your savings margin.")
    report_lines.append("")
    
    # Income Analysis
    report_lines.append("INCOME & SAVINGS ANALYSIS")
    report_lines.append(f"Current Monthly Total Income: {data['currency']} {summary['income']:,.2f}")
    report_lines.append(f"Total Net Savings: {data['currency']} {summary['savings']:,.2f} ({summary['savings_rate']:.1f}% savings rate)")
    report_lines.append("")
    
    # Spending Analysis
    report_lines.append("CATEGORY SPENDING & BUDGET CONTROL")
    report_lines.append(f"Current Total Expenditure: {data['currency']} {summary['expenses']:,.2f}")
    if budgets:
        over_budget = [b for b in budgets if b["spent"] > b["limit"]]
        if over_budget:
            report_lines.append("Budget alerts (Categories exceeding monthly limit):")
            for b in over_budget:
                report_lines.append(f" - {b['category']}: Spent {data['currency']} {b['spent']:,.2f} vs Cap {data['currency']} {b['limit']:,.2f}")
        else:
            report_lines.append("Budget Control: Flawless. All category expenses remain within configured limits.")
    else:
        report_lines.append("No active monthly category caps defined. Configure budget limits in Settings to track category overrun alerts.")
    report_lines.append("")
    
    # Anomalies
    report_lines.append("STATISTICAL ANOMALIES & EXTRAORDINARY SPENDING")
    if anomalies:
        report_lines.append(f"Detected {len(anomalies)} irregular transactions with statistically significant Z-score deviations:")
        for a in anomalies:
            report_lines.append(f" - {a['date']}: {a['merchant']} ({a['category']}) - {data['currency']} {a['amount']:,.2f} ({a['reason']})")
    else:
        report_lines.append("No anomalous transactions detected in current ledger activity.")
    report_lines.append("")
        
    # Forecast
    report_lines.append("TARGET FORECAST")
    if forecasts:
        report_lines.append("Statistical expense projections for next month:")
        for f in forecasts:
            report_lines.append(f" - {f['category_name']}: Expected between {data['currency']} {f['predicted_low']:,.0f} and {data['currency']} {f['predicted_high']:,.0f}")
    else:
        report_lines.append("Forecast model is calibrating based on your transaction history.")
    report_lines.append("")
        
    # Recommendations
    report_lines.append("STRATEGIC RECOMMENDATIONS")
    count = 1
    if summary["savings_rate"] < 20:
        report_lines.append(f"{count}. Boost your monthly savings rate closer to the 30% financial stability target. Test category reductions in the What-If Simulator.")
        count += 1
    if anomalies:
        report_lines.append(f"{count}. Review flagged unusual transactions to guard against unauthorized billing or one-off discretionary spikes.")
        count += 1
    if not budgets:
        report_lines.append(f"{count}. Set up category budgets for your top expenditure areas (e.g. Food, Shopping) in Application Settings.")
        count += 1
    if count == 1:
        report_lines.append("1. Maintain current disciplined savings habits; your baseline health scores reflect solid financial resilience.")
        report_lines.append("2. Set long-term target goals on the Financial Goals tab to measure compounding completion velocity.")
        report_lines.append("3. Periodically run What-If simulations before making major capital commitments.")
        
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
                {"role": "system", "content": "You are a professional financial auditor and financial health advisor."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7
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
            "stream": False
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
                {"role": "system", "content": "You are a professional financial auditor and financial health advisor."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7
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
                {"role": "system", "content": "You are a professional financial auditor and financial health advisor."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7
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
            }]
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

    # 2. Build structured JSON payload
    today = date.today()
    start_of_month = date(today.year, today.month, 1)

    # Summary
    profile = db.query(models.FinancialProfile).filter(models.FinancialProfile.user_id == current_user.id).first()
    baseline = db.query(models.FinancialBaseline).filter(models.FinancialBaseline.user_id == current_user.id).first()

    base_income = float(profile.monthly_income or 0.0) if profile else (float(baseline.monthly_income or 0.0) if baseline else 0.0)
    additional_base = float(baseline.additional_income or 0.0) if baseline else 0.0
    
    current_income = db.query(func.sum(models.Income.amount)).filter(
        models.Income.user_id == current_user.id,
        models.Income.date >= start_of_month
    ).scalar() or 0.0

    current_expenses = db.query(func.sum(models.Expense.amount)).filter(
        models.Expense.user_id == current_user.id,
        models.Expense.date >= start_of_month
    ).scalar() or 0.0

    total_income = base_income + additional_base + float(current_income)
    if total_income <= 0.0:
        total_income = 50000.0

    total_expenses = float(current_expenses)
    if total_expenses <= 0.0 and baseline:
        total_expenses = sum([
            float(baseline.est_food or 0.0),
            float(baseline.est_shopping or 0.0),
            float(baseline.est_transport or 0.0),
            float(baseline.est_entertainment or 0.0),
            float(baseline.est_bills or 0.0),
            float(baseline.est_other or 0.0),
            float(baseline.rent or 0.0),
            float(baseline.emi or 0.0),
            float(baseline.insurance or 0.0),
            float(baseline.subscriptions or 0.0),
        ])

    savings_val = total_income - total_expenses
    savings_rate_val = (savings_val / total_income * 100) if total_income > 0 else 0.0

    # Health Data
    from app.routes.dashboard import get_dashboard_health_score
    health_data = get_dashboard_health_score(current_user=current_user, db=db)

    # Anomalies
    anomalies_query = db.query(models.Anomaly).filter(
        models.Anomaly.user_id == current_user.id
    ).join(models.Expense).order_by(models.Expense.date.desc()).limit(5).all()
    
    anomalies_list = [
        {
            "category": a.expense.category.name,
            "merchant": a.expense.merchant or "Unspecified",
            "amount": float(a.expense.amount),
            "date": str(a.expense.date),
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
            "category": b.category.name,
            "limit": float(b.monthly_limit),
            "spent": float(spent)
        })

    # Forecasts
    from app.routes.analytics import get_forecast
    forecast_data = get_forecast(current_user=current_user, db=db)
    forecasts_list = forecast_data.get("forecasts", [])

    analytics_payload = {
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
        "anomalies": anomalies_list,
        "recurring_expenses": recurring_list,
        "budgets": budgets_list,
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

    # 3. Generate Report
    prompt = f"""You are an elite AI Financial Analyst. You are auditing the financial record for {current_user.name} and writing a professional natural language report.
Do not invent any numbers, values, or transactions outside the provided dataset. Return only the clean text report.

Structured Financial JSON Data:
{json.dumps(analytics_payload, indent=2)}

Format the report cleanly under these exact headings:
1. OVERALL AUDIT ASSESSMENT (include the financial health score of {health_data['overall']:.1f}% and brief feedback)
2. INCOME & SAVINGS ANALYSIS
3. CATEGORY SPENDING & BUDGET CONTROL (flag any categories exceeding limits)
4. STATISTICAL ANOMALIES & EXTRAORDINARY SPENDING (list Z-score flagged records)
5. TARGET FORECAST
6. STRATEGIC RECOMMENDATIONS (exactly 3 actionable bullet points targeting savings improvements)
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
            error_note = f"[Notice: AI Provider '{provider}' encountered: {str(e)}]\n[Generated via Offline Statistical Auditor]\n\n"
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

