from jose import jwt
from passlib.context import CryptContext
from datetime import datetime, timedelta
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from database import Session, User
import os

SECRET = os.getenv("SECRET_KEY", "supersecretkey123")
ALGO = "HS256"

pwd = CryptContext(schemes=["bcrypt"])
oauth2 = OAuth2PasswordBearer(tokenUrl="login")

def hash_pw(password):
    return pwd.hash(password)

def verify_pw(plain, hashed):
    return pwd.verify(plain, hashed)

def create_token(user_id):
    exp = datetime.utcnow() + timedelta(days=7)
    return jwt.encode({"sub": str(user_id), "exp": exp}, SECRET, algorithm=ALGO)

def get_current_user(token: str = Depends(oauth2)):
    try:
        data = jwt.decode(token, SECRET, algorithms=[ALGO])
        user_id = int(data["sub"])
    except:
        raise HTTPException(status_code=401, detail="invalid token")
    db = Session()
    user = db.query(User).filter(User.id == user_id).first()
    db.close()
    if not user:
        raise HTTPException(status_code=401, detail="user not found")
    return user