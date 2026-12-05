# Hunter's Shield — Prototype Security Application

Hunter's Shield is a full-stack fintech security prototype designed for UPI scam exposure detection, transaction fraud assessment, and user safety education.

> **Prototype Notice:** The V3 ML models were trained on synthetic data only. Simulated payment flows on the Home Dashboard do not transfer real money or access bank accounts, and `BLOCK_RECOMMENDATION` is advisory only.

## Architecture & Folder Structure
- `frontend/`: React + TypeScript + Vite + Tailwind CSS + React Router + Lucide React + Recharts + Firebase SDK
- `backend/`: FastAPI + Pydantic + Firebase Admin + V3 Scikit-learn ML Service + Rule-based Safety Assistant
- `docs/`: Architecture, API, Firebase, ML Integration, and Deployment guides
- `../Hunters Shield ML System/`: Preserved external V3 ML project (read-only dependency)

## Local Setup & Run Instructions

### 1. Backend (FastAPI + V3 ML)
```powershell
cd "Final product\backend"
.venv\Scripts\Activate.ps1
copy .env.example .env
python scripts\package_v3_artifacts.py
uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/api/v1/health`

### 2. Frontend (React + Vite)
```powershell
cd "Final product\frontend"
copy .env.example .env
npm install
npm run dev
```
Open: `http://localhost:5173`

## Running Tests
- **Original V3 ML Smoke Test:**
  `& "Hunters Shield ML System\.venv\Scripts\python.exe" "Hunters Shield ML System\src\smoke_test_v3.py"`
- **Backend Pytest:**
  `cd "Final product\backend"; .venv\Scripts\python.exe -m pytest -v`
- **Frontend Vitest & Production Build:**
  `cd "Final product\frontend"; npm test; npm run build`
