from contextlib import asynccontextmanager
import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from sqlalchemy import text
from app.database import engine, SessionLocal
from app.models import Base, Category
from app.routes import auth, onboarding, income, expenses, dashboard, receipts, analytics, simulate, goals, budgets, insights
from app.auth import get_current_user
from app import models, schemas
from app.config import settings

# Initialize database and seed categories
def init_db():
    Base.metadata.create_all(bind=engine)
    
    # Run user schema migrations if columns don't exist (supports both MySQL and SQLite)
    try:
        with engine.connect() as conn:
            is_sqlite = "sqlite" in str(engine.url)
            if is_sqlite:
                table_info = conn.execute(text("PRAGMA table_info(users)")).fetchall()
                cols = [row[1] for row in table_info]
                email_col = next((row for row in table_info if row[1] == 'email'), None)
                if email_col and email_col[3] == 1:
                    # SQLite: migrate table to make email nullable for on-device privacy
                    conn.execute(text("PRAGMA foreign_keys=OFF"))
                    conn.execute(text("""
                    CREATE TABLE IF NOT EXISTS users_privacy_migrated (
                        id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
                        name VARCHAR(100) NOT NULL,
                        email VARCHAR(150) NULL,
                        password_hash VARCHAR(255) NOT NULL,
                        currency VARCHAR(10),
                        ai_provider VARCHAR(50),
                        ai_base_url VARCHAR(255),
                        ai_api_key VARCHAR(255),
                        ai_model VARCHAR(100),
                        created_at DATETIME DEFAULT (CURRENT_TIMESTAMP)
                    )
                    """))
                    conn.execute(text("""
                    INSERT INTO users_privacy_migrated (id, name, email, password_hash, currency, ai_provider, ai_base_url, ai_api_key, ai_model, created_at)
                    SELECT id, name, email, password_hash, currency, ai_provider, ai_base_url, ai_api_key, ai_model, created_at FROM users
                    """))
                    conn.execute(text("DROP TABLE users"))
                    conn.execute(text("ALTER TABLE users_privacy_migrated RENAME TO users"))
                    conn.execute(text("PRAGMA foreign_keys=ON"))
                    conn.commit()
                    table_info = conn.execute(text("PRAGMA table_info(users)")).fetchall()
                    cols = [row[1] for row in table_info]

                if cols and "ai_provider" not in cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_provider VARCHAR(50) DEFAULT 'fallback'"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_base_url VARCHAR(255) NULL"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_api_key VARCHAR(255) NULL"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_model VARCHAR(100) NULL"))
                    conn.commit()
            else:
                email_result = conn.execute(text("SHOW COLUMNS FROM users LIKE 'email'")).fetchone()
                if email_result and len(email_result) > 2 and email_result[2] == 'NO':
                    conn.execute(text("ALTER TABLE users MODIFY COLUMN email VARCHAR(150) NULL"))
                    conn.commit()
                result = conn.execute(text("SHOW COLUMNS FROM users LIKE 'ai_provider'")).fetchone()
                if not result:
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_provider VARCHAR(50) DEFAULT 'fallback'"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_base_url VARCHAR(255) NULL"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_api_key VARCHAR(255) NULL"))
                    conn.execute(text("ALTER TABLE users ADD COLUMN ai_model VARCHAR(100) NULL"))
                    conn.commit()
    except Exception as e:
        pass

    db = SessionLocal()
    try:
        count = db.query(Category).count()
        if count == 0:
            fixed_categories = [
                "Food", "Shopping", "Transport", "Bills", "Entertainment",
                "Rent", "EMI/Loan", "Insurance", "Subscriptions", "Education", "Other"
            ]
            for cat_name in fixed_categories:
                db.add(Category(name=cat_name))
            db.commit()
            print("Successfully seeded database with fixed category list.")
        else:
            print("Database already initialized and seeded.")
    except Exception as e:
        print(f"Error initializing/seeding database: {e}")
        db.rollback()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize and seed db, and ensure upload directory exists
    init_db()
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    yield
    # Shutdown: Clean up if necessary

app = FastAPI(
    title="AI-Powered Smart Financial Analysis System API",
    description="Backend services for user onboarding, expenses tracking, anomaly detection, forecasting and AI insights.",
    version="1.0.0",
    lifespan=lifespan
)

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

# Allowed local origins only — prevents unauthorized cross-origin requests
ALLOWED_LOCAL_ORIGINS = [
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
]

# CORS Middleware config (restricted strictly to local endpoints)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_LOCAL_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Security and cache-busting middleware for static files & API responses
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "accelerometer=(), camera=(), microphone=(), geolocation=()"
        
        path = request.url.path.lower()
        if path.startswith("/static") or path.endswith(".js") or path.endswith(".html") or path.endswith(".css"):
            response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"
            if path.endswith(".html"):
                response.headers["Content-Type"] = "text/html; charset=utf-8"
            elif path.endswith(".css"):
                response.headers["Content-Type"] = "text/css; charset=utf-8"
            elif path.endswith(".js"):
                response.headers["Content-Type"] = "application/javascript; charset=utf-8"
        return response

app.add_middleware(SecurityHeadersMiddleware)


# Include Routers
app.include_router(auth.router)
app.include_router(onboarding.router)
app.include_router(income.router)
app.include_router(expenses.router)
app.include_router(dashboard.router)
app.include_router(receipts.router)
app.include_router(analytics.router)
app.include_router(simulate.router)
app.include_router(goals.router)
app.include_router(budgets.router)
app.include_router(insights.router)

# Resolve frontend path
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frontend_path = os.path.join(base_dir, "frontend")
if not os.path.exists(frontend_path):
    frontend_path = os.path.join(os.path.dirname(base_dir), "frontend")

def serve_html(filename: str):
    """Serve an HTML file with explicit text/html headers to bypass browser image cache poisoning."""
    from fastapi.responses import HTMLResponse
    filepath = os.path.join(frontend_path, filename)
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    return HTMLResponse(
        content=content,
        status_code=200,
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
            "X-Content-Type-Options": "nosniff",
        }
    )

# Explicit HTML page routes — bypass Chrome's static file image-cache poisoning
@app.get("/page/dashboard", tags=["UI"])
def page_dashboard(): return serve_html("dashboard.html")

@app.get("/page/analytics", tags=["UI"])
@app.get("/page/trends", tags=["UI"])
@app.get("/trends.html", tags=["UI"])
@app.get("/analytics.html", tags=["UI"])
def page_analytics(): return serve_html("trends.html")

@app.get("/page/transactions", tags=["UI"])
def page_transactions(): return serve_html("transactions.html")

@app.get("/page/review", tags=["UI"])
@app.get("/review.html", tags=["UI"])
def page_review(): return serve_html("review.html")

@app.get("/page/scan-receipt", tags=["UI"])
def page_scan_receipt(): return serve_html("scan-receipt.html")

@app.get("/page/simulator", tags=["UI"])
def page_simulator(): return serve_html("simulator.html")

@app.get("/page/goals", tags=["UI"])
def page_goals(): return serve_html("goals.html")

@app.get("/page/ai-analyst", tags=["UI"])
def page_ai_analyst(): return serve_html("ai-analyst.html")

@app.get("/page/settings", tags=["UI"])
def page_settings(): return serve_html("settings.html")

@app.get("/page/login", tags=["UI"])
def page_login(): return serve_html("login.html")

@app.get("/page/register", tags=["UI"])
def page_register(): return serve_html("register.html")

@app.get("/page/onboarding", tags=["UI"])
def page_onboarding(): return serve_html("onboarding.html")

@app.get("/page/predictions", tags=["UI"])
def page_predictions(): return serve_html("predictions.html")

@app.get("/page/tokens-preview", tags=["UI"])
@app.get("/design-system", tags=["UI"])
def page_tokens_preview(): return serve_html("tokens-preview.html")

# Mount frontend files under /static (for CSS, JS, images, etc.)
app.mount("/static", StaticFiles(directory=frontend_path), name="static")

# Serve Landing Page at root
@app.get("/", tags=["UI"])
def read_root():
    return serve_html("index.html")

# Healthcheck
@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "message": "Service is running"}

# Protected endpoint for verifying JWT middleware
@app.get("/auth/me", response_model=schemas.UserResponse, tags=["Authentication"])
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user
