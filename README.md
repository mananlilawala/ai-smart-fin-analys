# 🛡️ AI Financial Intelligence Platform (Local-First & Privacy-Centric)

A modern, full-stack personal finance and intelligent analysis platform built with a **100% Local-First & Zero-Leakage Privacy Architecture**. 

All your income, expense records, budget simulations, OCR receipt scans, and AI audits **stay strictly on your device**. No financial data is sent to external cloud APIs or third parties.

---

## 🌟 Key Features

- **🔐 100% Local & Private**: Powered by local SQLite or self-hosted MySQL, with local OCR and self-hosted AI models (Ollama or LM Studio). Your financial records never leave your machine.
- **⚡ Interactive Landing Page & Dashboard**: Real-time spending charts, savings trackers, category analytics, and cash flow visualization.
- **🤖 On-Device AI Financial Analyst**:
  - Connects directly to your local **Ollama** (`http://localhost:11434`) or **LM Studio** (`http://localhost:1234/v1`).
  - Automatic offline statistical audit fallback if no local LLM is running.
- **🧾 Local Receipt & Invoice Scanner**: Extract line items, merchants, dates, and amounts from images and PDFs using local OCR (`pytesseract`).
- **🔮 What-If Financial Simulator**: Simulate career changes, major purchases, investments, and inflation impact dynamically.
- **🎯 Goals & Budget Monitoring**: Envelope and percentage-based budgeting with automatic anomaly detection.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python 3.10+** (Tested on Python 3.11, 3.12, 3.15)
- *(Optional)* [Ollama](https://ollama.com/) or [LM Studio](https://lmstudio.ai/) for running local AI models on your GPU/CPU.
- *(Optional)* [Docker Desktop](https://www.docker.com/) if you want containerized MySQL.

---

### Option 1: Run Locally (Fastest — Zero Setup Needed)

The application automatically uses a local SQLite database (`financial.db`) if MySQL is not configured.

1. **Clone the repository**:
   ```bash
   git clone https://github.com/<your-username>/<repo-name>.git
   cd <repo-name>
   ```

2. **Set up the Python Virtual Environment**:
   ```bash
   cd backend
   python -m venv .venv
   ```
   - On Windows (PowerShell):
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - On macOS/Linux:
     ```bash
     source .venv/bin/activate
     ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the Application Server**:
   ```powershell
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

5. **Open in Browser**:
   - 🌐 **Landing Page**: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
   - 📊 **Main Dashboard**: [http://127.0.0.1:8000/page/dashboard](http://127.0.0.1:8000/page/dashboard)
   - 📑 **Interactive API Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

### Option 2: Run with Docker Compose (Full Stack with MySQL)

If you prefer isolated containers with MySQL:

1. **Start all services**:
   ```bash
   docker compose up -d --build
   ```
2. **Access the application**:
   - Web App: [http://localhost:8000/](http://localhost:8000/)
3. **Stop services**:
   ```bash
   docker compose down
   ```

---

## 🧠 Setting Up Local AI (Optional)

The platform supports offline, private AI intelligence without sending your financials to external APIs:

### Using Ollama:
1. Install Ollama from [ollama.com](https://ollama.com/).
2. Pull your model of choice:
   ```bash
   ollama run llama3:8b
   # or
   ollama run mistral
   ```
3. In the Web App Settings, select **Ollama** (`http://localhost:11434`).

### Using LM Studio:
1. Open LM Studio, load your preferred GGUF model.
2. Start the Local Inference Server on port `1234`.
3. In the Web App Settings, select **LM Studio** (`http://localhost:1234/v1`).

*Note: If no local LLM is active, the system automatically uses the built-in mathematical audit engine.*

---

## 📁 Project Architecture

```
├── backend/
│   ├── app/
│   │   ├── auth.py             # JWT authentication & password hashing
│   │   ├── config.py           # Environment settings & fallbacks
│   │   ├── database.py         # SQLAlchemy engine with SQLite/MySQL fallback
│   │   ├── main.py             # FastAPI entry point & static file routing
│   │   ├── models.py           # Database models (Users, Expenses, Goals, etc.)
│   │   ├── schemas.py          # Pydantic validation schemas
│   │   └── routes/             # API routes (analytics, simulator, receipts, AI)
│   ├── uploads/                # Local receipt scan uploads (ignored by git)
│   ├── requirements.txt        # Backend dependencies
│   └── Dockerfile              # Container definition
├── frontend/
│   ├── index.html              # Modern landing page
│   ├── dashboard.html          # Financial dashboard
│   ├── ai-analyst.html         # On-device AI advisor interface
│   ├── scan-receipt.html       # Receipt upload & OCR
│   ├── simulator.html          # Financial what-if simulator
│   ├── css/                    # Custom styling & themes
│   └── js/                     # Modular client-side controllers
├── admin-dashboard/            # Optional React/Vite admin interface
├── docker-compose.yml          # Container configuration
└── .env.example                # Example environment configuration
```

---

## 🔒 Security, Privacy & Threat Model

- **Zero Third-Party Telemetry**: There is no analytics tracking (no Google Analytics, Sentry, Mixpanel, or PostHog). Zero network tracking calls are made.
- **Strict Localhost Binding**: The application binds exclusively to `127.0.0.1` by default and does not expose ports to the local network or internet.
- **Restricted CORS**: Cross-origin requests are limited strictly to local endpoints (`http://127.0.0.1:8000`, `http://localhost:8000`, `http://127.0.0.1:5173`).
- **File Upload Protection**: Uploads are restricted to allowlisted formats (`.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf`) and capped at 10 MB. Files are assigned randomized system filenames in an isolated folder to prevent path traversal (`../`) attacks.
- **Local Secret & Key Storage**: AI API keys and JWT secrets are stored locally in the environment or user database and never exposed in client logs or repository commits.
- **True Offline Mode**: All core CSS/JS frameworks (Bootstrap, Chart.js, FontAwesome) are bundled locally in `frontend/vendor`. All transaction math, forecasting, budgeting, and OCR operate without active internet connection.
- **Local Storage Limitations & Disclaimers**: While local storage protects your financial data from cloud leaks and third-party tracking, it does not defend against local host compromise (malware with file access, unencrypted disk theft). For high-security environments, operating on an encrypted filesystem (BitLocker / FileVault / LUKS) and maintaining encrypted offline backups is recommended.

---

## 🧪 Clean-Install Verification

To verify that your installation is 100% operational with SQLite and zero external network dependencies:

```powershell
cd backend
python verify_clean_install.py
```

This automated suite tests registration, auth, transaction CRUD, budget calculation, what-if simulations, synthetic receipt upload, and deterministic offline AI reports.

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
