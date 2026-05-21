# Analytics Platform

Upload any CSV or Excel file and instantly get EDA reports, 30-day forecasts, anomaly detection, and natural language queries — all behind a secure login.

## What it does

Sign up, upload your data, and the platform automatically analyses it. You get summary statistics for every numeric column, an LSTM-based forecast for the next 30 days, and anomaly flags for unusual rows. You can also ask plain English questions like "what is the total revenue?" and get instant answers.

## Tech Stack

- **Backend** — FastAPI + SQLAlchemy + SQLite
- **ML** — PyTorch LSTM, IsolationForest
- **Auth** — JWT via python-jose + bcrypt
- **LLM** — LangChain + Groq
- **Frontend** — React + Vite + Recharts

## Running locally

```bash
python -m venv venv
venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy passlib python-jose bcrypt pandas numpy scikit-learn torch langchain langchain-groq python-dotenv python-multipart openpyxl aiofiles
uvicorn main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Add a `.env` file:

```
GROQ_API_KEY=your_key_here
SECRET_KEY=your_secret_here
```
