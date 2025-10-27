# app/app.py
import os
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from starlette.middleware.sessions import SessionMiddleware
from starlette.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from dotenv import load_dotenv

from .db import create_db_and_tables
from .routes import router as app_router
from .routes_auth import router as auth_router
from .security import CSRFMiddleware

# env
load_dotenv()
SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
os.makedirs("app/uploads", exist_ok=True)

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)

app = FastAPI(title="M&E Agent - Monitoring & Evaluation System")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS middleware (if needed for API access)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Sessions (cookie-based)
app.add_middleware(SessionMiddleware, secret_key=SECRET_KEY, same_site="lax", max_age=86400)

# CSRF Protection
app.add_middleware(CSRFMiddleware, secret_key=SECRET_KEY)

# Static
app.mount("/static", StaticFiles(directory="app/static"), name="static")
app.mount("/uploads", StaticFiles(directory="app/uploads"), name="uploads")

# Routers
app.include_router(auth_router)  # auth pages (signup/login/logout/admin)
app.include_router(app_router)   # existing app pages

# Error handlers
@app.exception_handler(404)
async def not_found_handler(request: Request, exc):
    return HTMLResponse(
        content="""
        <!DOCTYPE html>
        <html>
        <head>
            <title>404 - Page Not Found</title>
            <style>
                body { font-family: system-ui; display: flex; justify-content: center; align-items: center;
                       height: 100vh; margin: 0; background: #0b0c10; color: #e5e7eb; }
                .error-box { text-align: center; }
                h1 { font-size: 72px; margin: 0; color: #22c55e; }
                p { font-size: 18px; }
                a { color: #22c55e; text-decoration: none; }
            </style>
        </head>
        <body>
            <div class="error-box">
                <h1>404</h1>
                <p>Page not found</p>
                <a href="/">← Back to Dashboard</a>
            </div>
        </body>
        </html>
        """,
        status_code=404
    )

@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    return HTMLResponse(
        content="""
        <!DOCTYPE html>
        <html>
        <head>
            <title>500 - Internal Server Error</title>
            <style>
                body { font-family: system-ui; display: flex; justify-content: center; align-items: center;
                       height: 100vh; margin: 0; background: #0b0c10; color: #e5e7eb; }
                .error-box { text-align: center; }
                h1 { font-size: 72px; margin: 0; color: #ef4444; }
                p { font-size: 18px; }
                a { color: #22c55e; text-decoration: none; }
            </style>
        </head>
        <body>
            <div class="error-box">
                <h1>500</h1>
                <p>Something went wrong</p>
                <a href="/">← Back to Dashboard</a>
            </div>
        </body>
        </html>
        """,
        status_code=500
    )

@app.on_event("startup")
def on_startup():
    create_db_and_tables()
