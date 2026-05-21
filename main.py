from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from database import Session, User, Dataset
from auth import hash_pw, verify_pw, create_token, get_current_user
from analysis import run_eda, detect_anomalies
from forecaster import forecast
from nlquery import query
import pandas as pd
import os, shutil

load_dotenv()
os.makedirs("uploads", exist_ok=True)

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class AuthInput(BaseModel):
    email: str
    password: str

class QueryInput(BaseModel):
    dataset_id: int
    question: str

@app.post("/register")
def register(data: AuthInput):
    db = Session()
    if db.query(User).filter(User.email == data.email).first():
        db.close()
        raise HTTPException(status_code=400, detail="email already exists")
    user = User(email=data.email, password=hash_pw(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    db.close()
    return {"token": create_token(user.id)}

@app.post("/login")
def login(data: AuthInput):
    db = Session()
    user = db.query(User).filter(User.email == data.email).first()
    db.close()
    if not user or not verify_pw(data.password, user.password):
        raise HTTPException(status_code=401, detail="wrong email or password")
    return {"token": create_token(user.id)}

@app.post("/upload")
async def upload(file: UploadFile = File(...), user=Depends(get_current_user)):
    path = f"uploads/{user.id}_{file.filename}"
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    db = Session()
    ds = Dataset(user_id=user.id, filename=file.filename, filepath=path)
    db.add(ds)
    db.commit()
    db.refresh(ds)
    db.close()
    return {"dataset_id": ds.id, "filename": ds.filename}

@app.get("/datasets")
def datasets(user=Depends(get_current_user)):
    db = Session()
    items = db.query(Dataset).filter(Dataset.user_id == user.id).all()
    db.close()
    return [{"id": d.id, "filename": d.filename} for d in items]

@app.get("/analyse/{dataset_id}")
def analyse(dataset_id: int, user=Depends(get_current_user)):
    db = Session()
    ds = db.query(Dataset).filter(Dataset.id == dataset_id, Dataset.user_id == user.id).first()
    db.close()
    if not ds:
        raise HTTPException(status_code=404, detail="dataset not found")

    df = pd.read_csv(ds.filepath) if ds.filepath.endswith(".csv") else pd.read_excel(ds.filepath)

    numeric_cols = df.select_dtypes(include='number').columns.tolist()
    target_col = numeric_cols[0] if numeric_cols else None

    return {
        "columns": list(df.columns),
        "rows": len(df),
        "eda": run_eda(df),
        "anomalies": detect_anomalies(df),
        "forecast": forecast(df, target_col) if target_col else None,
        "target_col": target_col,
        "preview": df.head(5).to_dict(orient="records")
    }

@app.post("/query")
def nl_query(data: QueryInput, user=Depends(get_current_user)):
    db = Session()
    ds = db.query(Dataset).filter(Dataset.id == data.dataset_id, Dataset.user_id == user.id).first()
    db.close()
    if not ds:
        raise HTTPException(status_code=404, detail="dataset not found")
    df = pd.read_csv(ds.filepath) if ds.filepath.endswith(".csv") else pd.read_excel(ds.filepath)
    return {"answer": query(df, data.question)}

@app.get("/health")
def health():
    return {"status": "ok"}