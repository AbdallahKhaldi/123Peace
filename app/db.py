# app/db.py
from sqlmodel import SQLModel, create_engine, Session
import os

# Use SQLite for hackathon speed. Later you can switch to Postgres by changing DB_URL.
DB_URL = os.environ.get("DB_URL", "sqlite:///me_agent.db")

# For SQLite, need check_same_thread=False for FastAPI multi-threads
connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}

engine = create_engine(DB_URL, echo=False, connect_args=connect_args)

def create_db_and_tables():
    from . import models  # noqa: F401 (ensure models are imported)
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
