"""
Automated Clean-Install Verification Suite for Finora Platform
Tests all core user journeys strictly with synthetic fixtures and zero external network calls.
"""
import os
import sys
import unittest
from datetime import date, datetime
import json

# Ensure backend directory is in sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Use a clean, isolated in-memory or temporary SQLite database for test verification
TEST_DB_PATH = os.path.join(backend_dir, "test_synthetic_verify.db")
if os.path.exists(TEST_DB_PATH):
    try:
        os.remove(TEST_DB_PATH)
    except Exception:
        pass

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.replace(chr(92), '/')}"

from app.database import Base, get_db
from app.main import app, init_db
from app import models, schemas

# Setup test database engine
test_engine = create_engine(
    f"sqlite:///{TEST_DB_PATH.replace(chr(92), '/')}",
    connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

class TestCleanInstallFinora(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Base.metadata.create_all(bind=test_engine)
        # Seed categories
        db = TestingSessionLocal()
        categories = [
            "Food", "Shopping", "Transport", "Bills", "Entertainment",
            "Rent", "EMI/Loan", "Insurance", "Subscriptions", "Education", "Other"
        ]
        for c in categories:
            if not db.query(models.Category).filter(models.Category.name == c).first():
                db.add(models.Category(name=c))
        db.commit()
        db.close()
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        if os.path.exists(TEST_DB_PATH):
            try:
                os.remove(TEST_DB_PATH)
            except Exception:
                pass

    def test_01_user_registration_and_login(self):
        """Verify user onboarding and JWT issuance with SQLite."""
        # 1. Register synthetic user (Privacy-hardened: no email required)
        reg_payload = {
            "name": "Synthetic Auditor",
            "password": "StrongTestPassword123!",
            "currency": "INR"
        }
        res = self.client.post("/auth/register", json=reg_payload)
        self.assertEqual(res.status_code, 201, f"Registration failed: {res.text}")
        data = res.json()
        self.assertEqual(data["name"], "Synthetic Auditor")
        self.assertEqual(data["currency"], "INR")

        # 2. Login using name/username
        login_res = self.client.post("/auth/login", json={
            "username": "Synthetic Auditor",
            "password": "StrongTestPassword123!"
        })
        self.assertEqual(login_res.status_code, 200, f"Login failed: {login_res.text}")
        token = login_res.json().get("access_token")
        self.assertTrue(bool(token), "Access token missing")
        self.__class__.token = token
        self.__class__.auth_headers = {"Authorization": f"Bearer {token}"}

    def test_02_financial_profile_and_baseline(self):
        """Verify baseline financial profile persistence."""
        baseline_payload = {
            "monthly_income": 85000.0,
            "additional_income": 5000.0,
            "income_type": "fixed",
            "rent": 18000.0,
            "emi": 5000.0,
            "insurance": 2000.0,
            "subscriptions": 999.0,
            "est_food": 8000.0,
            "est_shopping": 4000.0,
            "est_transport": 3000.0,
            "est_entertainment": 2500.0,
            "est_bills": 3500.0,
            "est_other": 1500.0,
            "current_savings": 50000.0,
            "savings_target": 200000.0
        }
        res = self.client.post("/onboarding", json=baseline_payload, headers=self.auth_headers)
        self.assertEqual(res.status_code, 201, f"Baseline setup failed: {res.text}")

        # Verify status endpoint
        status_res = self.client.get("/onboarding/status", headers=self.auth_headers)
        self.assertEqual(status_res.status_code, 200)
        self.assertTrue(status_res.json()["completed"])

    def test_03_income_expense_crud(self):
        """Verify adding income and expenses and reading them back."""
        # 1. Add Income
        inc_res = self.client.post("/income", json={
            "source": "Consulting Stash",
            "amount": 15000.0,
            "date": str(date.today())
        }, headers=self.auth_headers)
        self.assertEqual(inc_res.status_code, 201)

        # 2. Add Expense
        exp_res = self.client.post("/expenses", json={
            "category_name": "Food",
            "merchant": "Organic Fresh Market",
            "amount": 1250.0,
            "date": str(date.today()),
            "payment_method": "UPI"
        }, headers=self.auth_headers)
        self.assertEqual(exp_res.status_code, 201)

        # 3. List Expenses
        list_res = self.client.get("/expenses", headers=self.auth_headers)
        self.assertEqual(list_res.status_code, 200)
        self.assertGreaterEqual(len(list_res.json()), 1)

    def test_04_budget_and_goals(self):
        """Verify budget limits and financial goals."""
        # 1. Create Budget
        b_res = self.client.post("/budgets", json={
            "category_name": "Food",
            "monthly_limit": 10000.0
        }, headers=self.auth_headers)
        self.assertIn(b_res.status_code, [200, 201], f"Budget creation returned {b_res.status_code}")

        # 2. Create Goal
        g_res = self.client.post("/goals", json={
            "goal_name": "Emergency Reserve",
            "target_amount": 100000.0,
            "target_date": "2027-12-31"
        }, headers=self.auth_headers)
        self.assertEqual(g_res.status_code, 201)

    def test_05_what_if_simulator(self):
        """Verify financial what-if simulation calculation."""
        sim_payload = {
            "category_changes": {
                "Food": -20.0,
                "Shopping": -30.0
            }
        }
        res = self.client.post("/simulate", json=sim_payload, headers=self.auth_headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("new_savings", data)
        self.assertIn("goal_impact", data)

    def test_06_local_deterministic_ai_audit(self):
        """Verify deterministic mathematical audit report generates without cloud LLM."""
        # Set user AI provider to fallback
        self.client.post("/auth/ai-settings", json={
            "ai_provider": "fallback",
            "ai_base_url": None,
            "ai_api_key": None,
            "ai_model": None
        }, headers=self.auth_headers)

        res = self.client.post("/insights/generate", headers=self.auth_headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("FINANCIAL HEALTH REPORT", data["insight_text"])
        self.assertIn("Prepared for: Synthetic Auditor", data["insight_text"])

        # Verify GET /insights/latest with force=True and force=False
        res_latest = self.client.get("/insights/latest?force=true", headers=self.auth_headers)
        self.assertEqual(res_latest.status_code, 200)
        self.assertIn("FINANCIAL HEALTH REPORT", res_latest.json()["insight_text"])

        # Verify test-connection with fallback
        res_test = self.client.post("/insights/test-connection", json={"ai_provider": "fallback"}, headers=self.auth_headers)
        self.assertEqual(res_test.status_code, 200)
        self.assertTrue(res_test.json()["success"])

        # Verify copilot ask with fallback
        res_ask = self.client.post("/insights/ask", json={"question": "How can I save more money?"}, headers=self.auth_headers)
        self.assertEqual(res_ask.status_code, 200)
        self.assertIn("answer", res_ask.json())

    def test_07_receipt_upload_security(self):
        """Verify file upload extension restrictions and synthetic receipt parsing."""
        # Test rejection of unauthorized extension (e.g. .exe or .sh)
        bad_file = ("script.exe", b"malicious binary contents", "application/x-msdownload")
        res_bad = self.client.post(
            "/expenses/receipt",
            files={"file": bad_file},
            headers=self.auth_headers
        )
        self.assertEqual(res_bad.status_code, 400)
        self.assertIn("Unsupported file type", res_bad.json()["detail"])

        # Test valid synthetic text PDF
        dummy_pdf = ("synthetic_receipt.pdf", b"%PDF-1.4 synthetic receipt content Date: 2026-10-10 Total: 450.00", "application/pdf")
        res_good = self.client.post(
            "/expenses/receipt",
            files={"file": dummy_pdf},
            headers=self.auth_headers
        )
        self.assertEqual(res_good.status_code, 200)
        data = res_good.json()
        self.assertIn("amount", data)
        self.assertIn("merchant", data)

    def test_08_security_headers_and_cors(self):
        """Verify nosniff, DENY, and strict referrer policy headers."""
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(res.headers.get("x-frame-options"), "DENY")
        self.assertEqual(res.headers.get("referrer-policy"), "no-referrer")

if __name__ == "__main__":
    unittest.main()
