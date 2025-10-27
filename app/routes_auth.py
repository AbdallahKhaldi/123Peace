# app/routes_auth.py
import os, smtplib
from email.message import EmailMessage
from fastapi import APIRouter, Depends, Request
from fastapi import Form as FForm
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlmodel import Session, select
from fastapi import HTTPException
from slowapi import Limiter
from slowapi.util import get_remote_address

from .db import get_session
from .models import Organization, User, UserRole
from .security import generate_csrf_token, validate_password_strength, validate_email

router = APIRouter()
templates = Jinja2Templates(directory="app/templates")
limiter = Limiter(key_func=get_remote_address)

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "abdallah.kh1@hotmail.com")  # who receives approvals

def get_current_user(request: Request, session: Session) -> User | None:
    uid = request.session.get("uid")
    if not uid:
        return None
    user = session.get(User, uid)
    return user

def require_login(request: Request, session: Session) -> User:
    user = get_current_user(request, session)
    if not user:
        # 303 redirect to /login
        raise HTTPException(status_code=303, headers={"Location": "/login"})
    if not user.is_active:
        # 303 redirect to /pending
        raise HTTPException(status_code=303, headers={"Location": "/pending"})
    return user

def require_admin(request: Request, session: Session) -> User:
    user = require_login(request, session)
    if user.role != UserRole.admin:
        # 303 redirect to home if not admin
        raise HTTPException(status_code=303, headers={"Location": "/"})
    return user

def ensure_org(session: Session) -> Organization:
    org = session.exec(select(Organization)).first()
    if not org:
        org = Organization(name="Demo NGO")
        session.add(org); session.commit(); session.refresh(org)
    return org

def send_email(subject: str, body: str, to_email: str):
    # Try SMTP if configured, else just print (hackathon-safe fallback)
    host = os.environ.get("SMTP_HOST")
    user = os.environ.get("SMTP_USER")
    pwd  = os.environ.get("SMTP_PASS")
    port = int(os.environ.get("SMTP_PORT", "587"))
    use_tls = os.environ.get("SMTP_TLS", "1") == "1"

    if host and user and pwd:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = user
        msg["To"] = to_email
        msg.set_content(body)
        try:
            with smtplib.SMTP(host, port, timeout=10) as s:
                if use_tls:
                    s.starttls()
                s.login(user, pwd)
                s.send_message(msg)
        except Exception as e:
            print("SMTP error:", e, "\nFalling back to console print.")
            print("=== EMAIL ==="); print(subject); print(body); print("============")
    else:
        print("=== EMAIL (console) ==="); print(subject); print(body); print("======================")

@router.get("/login", response_class=HTMLResponse)
def login_page(request: Request):
    csrf_token = generate_csrf_token(request)
    return templates.TemplateResponse("login.html", {"request": request, "csrf_token": csrf_token})

@router.post("/login")
@limiter.limit("5/minute")
def login_post(request: Request, email: str = FForm(...), password: str = FForm(...),
               session: Session = Depends(get_session)):
    # Validate email format
    if not validate_email(email):
        csrf_token = generate_csrf_token(request)
        return templates.TemplateResponse("login.html", {"request": request, "csrf_token": csrf_token, "error": "Invalid email format"}, status_code=400)

    user = session.exec(select(User).where(User.email == email)).first()
    if not user or not User.verify_password(password, user.password_hash):
        csrf_token = generate_csrf_token(request)
        return templates.TemplateResponse("login.html", {"request": request, "csrf_token": csrf_token, "error": "Invalid credentials"}, status_code=401)

    request.session["uid"] = user.id
    if not user.is_active:
        return RedirectResponse("/pending", status_code=303)
    return RedirectResponse("/", status_code=303)

@router.get("/signup", response_class=HTMLResponse)
def signup_page(request: Request):
    csrf_token = generate_csrf_token(request)
    return templates.TemplateResponse("signup.html", {"request": request, "csrf_token": csrf_token})

@router.post("/signup")
@limiter.limit("3/hour")
def signup_post(
    request: Request,
    full_name: str = FForm(...),
    email: str = FForm(...),
    password: str = FForm(...),
    role: str = FForm(...),  # admin/analyst/field
    session: Session = Depends(get_session)
):
    csrf_token = generate_csrf_token(request)

    # Validate email format
    if not validate_email(email):
        return templates.TemplateResponse("signup.html", {"request": request, "csrf_token": csrf_token, "error": "Invalid email format"}, status_code=400)

    # Validate password strength
    is_valid, error_msg = validate_password_strength(password)
    if not is_valid:
        return templates.TemplateResponse("signup.html", {"request": request, "csrf_token": csrf_token, "error": error_msg}, status_code=400)

    org = ensure_org(session)
    existing = session.exec(select(User).where(User.email == email)).first()
    if existing:
        return templates.TemplateResponse("signup.html", {"request": request, "csrf_token": csrf_token, "error": "Email already registered"}, status_code=400)

    user = User(
        org_id=org.id,
        full_name=full_name,
        email=email,
        password_hash=User.hash_password(password),
        role=UserRole(role),
        is_active=False  # pending approval
    )
    session.add(user); session.commit(); session.refresh(user)

    # notify admin with approval link
    # Generate approval token
    from itsdangerous import URLSafeTimedSerializer
    serializer = URLSafeTimedSerializer(os.environ.get("SECRET_KEY", "dev-secret-change-me"))
    approval_token = serializer.dumps(user.id, salt="user-approval")

    # Get the base URL from request
    base_url = str(request.base_url).rstrip('/')
    approval_link = f"{base_url}/admin/approve-user/{approval_token}"

    subj = "🔔 New Signup Request - 123Peace"
    body = f"""Hello Admin,

A new user has requested access to 123Peace:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 Name:     {full_name}
📧 Email:    {email}
🔑 Role:     {role}
📅 Date:     {user.created_at.strftime('%B %d, %Y at %I:%M %p')}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ CLICK TO APPROVE:
{approval_link}

Or manage all users at: {base_url}/admin/users

---
This is an automated message from 123Peace.
"""
    send_email(subj, body, ADMIN_EMAIL)

    # store session so they can see pending screen
    request.session["uid"] = user.id
    return RedirectResponse("/pending", status_code=303)

@router.get("/pending", response_class=HTMLResponse)
def pending_page(request: Request):
    return templates.TemplateResponse("pending.html", {"request": request})

@router.get("/logout")
def logout(request: Request):
    request.session.clear()
    return RedirectResponse("/login", status_code=303)

# ---- Admin: Approvals ----
@router.get("/admin/users", response_class=HTMLResponse)
def admin_users(request: Request, session: Session = Depends(get_session)):
    admin = require_admin(request, session)
    csrf_token = generate_csrf_token(request)
    users = session.exec(select(User).order_by(User.created_at.desc())).all()
    return templates.TemplateResponse("admin_users.html", {"request": request, "user": admin, "csrf_token": csrf_token, "users": users})

@router.post("/admin/users/{user_id}/approve")
def admin_approve_user(user_id: int, request: Request, session: Session = Depends(get_session)):
    admin = require_admin(request, session)
    user = session.get(User, user_id)
    if user:
        user.is_active = True
        session.add(user); session.commit()
    return RedirectResponse("/admin/users", status_code=303)

@router.get("/admin/approve-user/{token}")
def approve_user_by_token(token: str, request: Request, session: Session = Depends(get_session)):
    """Approve user via email link token"""
    from itsdangerous import URLSafeTimedSerializer, SignatureExpired, BadSignature

    serializer = URLSafeTimedSerializer(os.environ.get("SECRET_KEY", "dev-secret-change-me"))

    try:
        # Verify token (valid for 7 days)
        user_id = serializer.loads(token, salt="user-approval", max_age=604800)
    except SignatureExpired:
        return HTMLResponse("""
            <html>
            <head>
                <title>Link Expired</title>
                <style>
                    body { font-family: system-ui; display: flex; justify-content: center; align-items: center;
                           height: 100vh; margin: 0; background: #0a0e27; color: #ffffff; text-align: center; }
                    .box { max-width: 500px; padding: 40px; }
                    h1 { color: #ef4444; }
                </style>
            </head>
            <body>
                <div class="box">
                    <h1>⏰ Link Expired</h1>
                    <p>This approval link has expired. Please visit the admin panel to approve users.</p>
                    <a href="/admin/users" style="color: #6366f1;">Go to Admin Panel →</a>
                </div>
            </body>
            </html>
        """, status_code=400)
    except BadSignature:
        return HTMLResponse("""
            <html>
            <head>
                <title>Invalid Link</title>
                <style>
                    body { font-family: system-ui; display: flex; justify-content: center; align-items: center;
                           height: 100vh; margin: 0; background: #0a0e27; color: #ffffff; text-align: center; }
                    .box { max-width: 500px; padding: 40px; }
                    h1 { color: #ef4444; }
                </style>
            </head>
            <body>
                <div class="box">
                    <h1>❌ Invalid Link</h1>
                    <p>This approval link is invalid. Please visit the admin panel to approve users.</p>
                    <a href="/admin/users" style="color: #6366f1;">Go to Admin Panel →</a>
                </div>
            </body>
            </html>
        """, status_code=400)

    # Get user
    user = session.get(User, user_id)
    if not user:
        return HTMLResponse("""
            <html>
            <head>
                <title>User Not Found</title>
                <style>
                    body { font-family: system-ui; display: flex; justify-content: center; align-items: center;
                           height: 100vh; margin: 0; background: #0a0e27; color: #ffffff; text-align: center; }
                    .box { max-width: 500px; padding: 40px; }
                    h1 { color: #ef4444; }
                </style>
            </head>
            <body>
                <div class="box">
                    <h1>❌ User Not Found</h1>
                    <p>The user associated with this link no longer exists.</p>
                    <a href="/admin/users" style="color: #6366f1;">Go to Admin Panel →</a>
                </div>
            </body>
            </html>
        """, status_code=404)

    # Check if already approved
    if user.is_active:
        return HTMLResponse(f"""
            <html>
            <head>
                <title>Already Approved</title>
                <style>
                    body {{ font-family: system-ui; display: flex; justify-content: center; align-items: center;
                           height: 100vh; margin: 0; background: #0a0e27; color: #ffffff; text-align: center; }}
                    .box {{ max-width: 500px; padding: 40px; background: #1e2139; border-radius: 20px; }}
                    h1 {{ color: #10b981; }}
                    .info {{ background: #131837; padding: 20px; border-radius: 10px; margin: 20px 0; }}
                </style>
            </head>
            <body>
                <div class="box">
                    <h1>✅ Already Approved</h1>
                    <p>This user has already been approved!</p>
                    <div class="info">
                        <strong>{user.full_name}</strong><br>
                        {user.email}<br>
                        Role: {user.role.value}
                    </div>
                    <a href="/admin/users" style="color: #6366f1; text-decoration: none; background: #6366f1; color: white; padding: 10px 20px; border-radius: 8px; display: inline-block; margin-top: 20px;">Go to Admin Panel</a>
                </div>
            </body>
            </html>
        """)

    # Approve user
    user.is_active = True
    session.add(user)
    session.commit()

    # Send welcome email to user
    welcome_subject = "✅ Your 123Peace Account Has Been Approved!"
    welcome_body = f"""Hello {user.full_name},

Great news! Your account has been approved.

You can now login at: {str(request.base_url).rstrip('/')}/login

Your account details:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📧 Email:    {user.email}
🔑 Role:     {user.role.value}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Welcome to 123Peace!

---
This is an automated message from 123Peace.
"""
    try:
        send_email(welcome_subject, welcome_body, user.email)
    except:
        pass  # Don't fail if welcome email fails

    # Return success page
    return HTMLResponse(f"""
        <html>
        <head>
            <title>User Approved!</title>
            <style>
                body {{ font-family: system-ui; display: flex; justify-content: center; align-items: center;
                       height: 100vh; margin: 0; background: #0a0e27; color: #ffffff; text-align: center; }}
                .box {{ max-width: 500px; padding: 40px; background: #1e2139; border-radius: 20px; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }}
                h1 {{ color: #10b981; font-size: 3rem; margin: 0; }}
                .checkmark {{ font-size: 4rem; margin-bottom: 20px; }}
                .info {{ background: #131837; padding: 20px; border-radius: 10px; margin: 20px 0; text-align: left; }}
                .info strong {{ color: #6366f1; }}
                a {{ color: white; text-decoration: none; background: linear-gradient(135deg, #6366f1, #8b5cf6);
                     padding: 12px 24px; border-radius: 10px; display: inline-block; margin-top: 20px;
                     font-weight: 600; box-shadow: 0 4px 12px rgba(99,102,241,0.3); }}
                a:hover {{ transform: translateY(-2px); box-shadow: 0 6px 20px rgba(99,102,241,0.4); }}
            </style>
        </head>
        <body>
            <div class="box">
                <div class="checkmark">✅</div>
                <h1>Approved!</h1>
                <p>User has been successfully approved.</p>
                <div class="info">
                    <strong>Name:</strong> {user.full_name}<br>
                    <strong>Email:</strong> {user.email}<br>
                    <strong>Role:</strong> {user.role.value}
                </div>
                <p style="color: #94a3b8; font-size: 0.9rem;">✉️ A welcome email has been sent to the user.</p>
                <a href="/admin/users">View All Users</a>
            </div>
        </body>
        </html>
    """)
