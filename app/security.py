# app/security.py
"""Security utilities for CSRF protection, rate limiting, and password validation"""
import os
import re
import secrets
from typing import Optional
from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from itsdangerous import URLSafeTimedSerializer


class CSRFMiddleware(BaseHTTPMiddleware):
    """CSRF Protection Middleware"""

    def __init__(self, app, secret_key: str):
        super().__init__(app)
        self.secret_key = secret_key
        self.serializer = URLSafeTimedSerializer(secret_key)
        self.safe_methods = {"GET", "HEAD", "OPTIONS", "TRACE"}
        # Exclude auth endpoints and public forms from CSRF validation (temporarily disabled)
        self.excluded_paths = {"/login", "/signup", "/f/"}  # Public form submissions

    async def dispatch(self, request: Request, call_next):
        # Skip CSRF for safe methods
        if request.method in self.safe_methods:
            response = await call_next(request)
            return response

        # Skip CSRF for excluded paths (public forms)
        path = request.url.path
        if any(path.startswith(excluded) for excluded in self.excluded_paths):
            response = await call_next(request)
            return response

        # Validate CSRF token for unsafe methods
        await self.validate_csrf_token(request)

        response = await call_next(request)
        return response

    async def validate_csrf_token(self, request: Request):
        """Validate CSRF token from form or header"""
        # Get token from form data or header
        token = None

        # Try to get from form data
        if request.headers.get("content-type", "").startswith("multipart/form-data") or \
           request.headers.get("content-type", "").startswith("application/x-www-form-urlencoded"):
            form_data = await request.form()
            token = form_data.get("csrf_token")

        # Try to get from header
        if not token:
            token = request.headers.get("X-CSRF-Token")

        # Validate token
        if not token:
            raise HTTPException(status_code=403, detail="CSRF token missing")

        try:
            # Verify token (max age: 1 hour)
            self.serializer.loads(token, max_age=3600)
        except Exception:
            raise HTTPException(status_code=403, detail="Invalid or expired CSRF token")


def generate_csrf_token(request: Request) -> str:
    """Generate a CSRF token for the current session"""
    secret_key = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    serializer = URLSafeTimedSerializer(secret_key)

    # Use session ID or generate random token
    session_id = request.session.get("uid", secrets.token_hex(16))
    token = serializer.dumps(f"csrf_{session_id}")

    return token


def validate_password_strength(password: str) -> tuple[bool, Optional[str]]:
    """
    Validate password strength.
    Returns: (is_valid, error_message)
    """
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"

    if not re.search(r"[A-Z]", password):
        return False, "Password must contain at least one uppercase letter"

    if not re.search(r"[a-z]", password):
        return False, "Password must contain at least one lowercase letter"

    if not re.search(r"\d", password):
        return False, "Password must contain at least one digit"

    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        return False, "Password must contain at least one special character"

    return True, None


def validate_email(email: str) -> bool:
    """Validate email format"""
    email_pattern = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
    return email_pattern.match(email) is not None
