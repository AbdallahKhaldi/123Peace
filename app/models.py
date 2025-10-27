# app/models.py
from __future__ import annotations
from typing import Optional, Dict
from datetime import date, datetime

from sqlmodel import SQLModel, Field
from sqlalchemy import Column
from sqlalchemy.types import JSON  # <-- use SQLAlchemy JSON type
from typing import List
from sqlalchemy import Column, Enum as SAEnum
from enum import Enum
# --- USERS / AUTH ---
# --- USERS / AUTH ---
from enum import Enum
from passlib.context import CryptContext
# uses pure Python, no native bcrypt dependency issues
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
from sqlalchemy import Column, Enum as SAEnum, UniqueConstraint


class UserRole(str, Enum):
    admin = "admin"
    manager = "manager"
    social_media = "social_media"
    event_manager = "event_manager"
    project_manager = "project_manager"
    event_facilitator = "event_facilitator"
    project_facilitator = "project_facilitator"
    # Legacy roles (kept for backward compatibility)
    analyst = "analyst"
    field = "field"

class User(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("email", name="uq_user_email"),)
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: Optional[int] = Field(default=None, foreign_key="organization.id")
    full_name: str
    email: str
    password_hash: str
    role: UserRole = Field(sa_column=Column(SAEnum(UserRole)), default=UserRole.analyst)
    is_active: bool = False  # must be approved by admin
    created_at: datetime = Field(default_factory=datetime.utcnow)

    @staticmethod
    def hash_password(raw: str) -> str:
        return pwd_context.hash(raw)

    @staticmethod
    def verify_password(raw: str, hashed: str) -> bool:
        return pwd_context.verify(raw, hashed)



class Organization(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Program(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Indicator(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    program_id: int = Field(foreign_key="program.id")
    name: str
    unit: str
    baseline: Optional[float] = None
    target: Optional[float] = None
    frequency: str = "monthly"  # daily/weekly/monthly/quarterly/annual
    # Tell SQLAlchemy this is JSON:
    disaggregation_json: Dict = Field(default_factory=dict, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Datapoint(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    indicator_id: int = Field(foreign_key="indicator.id", index=True)
    value: float
    observed_at: date
    location: Optional[str] = None
    source: Optional[str] = None
    # JSON for arbitrary metadata:
    meta_json: Dict = Field(default_factory=dict, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Project(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Event(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    project_id: int = Field(foreign_key="project.id")
    title: str
    start_date: date
    end_date: Optional[date] = None
    location: Optional[str] = None
    before_form_id: Optional[int] = Field(default=None, foreign_key="form.id")
    after_form_id: Optional[int] = Field(default=None, foreign_key="form.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

# Files stored locally for POC (images/pdfs)
class Attachment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    event_id: int = Field(foreign_key="event.id")
    kind: str  # "before" or "after"
    filename: str
    original_name: str
    mime_type: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class QuestionType(str, Enum):
    TEXT = "text"
    TEXTAREA = "textarea"
    NUMBER = "number"
    RATING = "rating"
    SELECT = "select"
    MULTISELECT = "multiselect"
    DATE = "date"

class Form(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    name: str
    description: Optional[str] = None
    is_public: bool = False
    public_token: Optional[str] = None   # if public, shareable token
    closes_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class FormQuestion(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    form_id: int = Field(foreign_key="form.id")
    order_idx: int = 0
    text: str
    qtype: QuestionType = Field(sa_column=Column(SAEnum(QuestionType)))
    required: bool = False
    # options for select/multiselect/rating (e.g., ["1","2","3","4","5"])
    options_json: Dict = Field(default_factory=dict, sa_column=Column(JSON))

class FormResponse(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    form_id: int = Field(foreign_key="form.id")
    submitted_at: datetime = Field(default_factory=datetime.utcnow)

class FormAnswer(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    response_id: int = Field(foreign_key="formresponse.id")
    question_id: int = Field(foreign_key="formquestion.id")
    # store everything as JSON to keep it flexible (string/number/list)
    value_json: Dict = Field(default_factory=dict, sa_column=Column(JSON))

# --- BLOG SYSTEM ---
class BlogCategory(str, Enum):
    news = "news"
    updates = "updates"
    events = "events"
    stories = "stories"
    reports = "reports"
    announcements = "announcements"

class BlogPost(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(foreign_key="organization.id")
    author_id: int = Field(foreign_key="user.id")
    title: str
    slug: str = Field(index=True, unique=True)  # URL-friendly title
    summary: Optional[str] = None  # Short description for previews
    content: str  # HTML content
    featured_image: Optional[str] = None  # Path to image
    category: BlogCategory = Field(sa_column=Column(SAEnum(BlogCategory)), default=BlogCategory.news)
    is_published: bool = False
    is_featured: bool = False  # Featured posts shown on homepage
    published_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    views_count: int = 0
    likes_count: int = 0
    # SEO fields
    meta_description: Optional[str] = None
    meta_keywords: Optional[str] = None

class BlogComment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="blogpost.id", index=True)
    author_name: str
    author_email: str
    content: str
    is_approved: bool = False  # Moderation
    created_at: datetime = Field(default_factory=datetime.utcnow)

class BlogView(SQLModel, table=True):
    """Track individual blog post views for analytics"""
    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="blogpost.id", index=True)
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    viewed_at: datetime = Field(default_factory=datetime.utcnow)

class BlogLike(SQLModel, table=True):
    """Track blog post likes"""
    id: Optional[int] = Field(default=None, primary_key=True)
    post_id: int = Field(foreign_key="blogpost.id", index=True)
    user_id: Optional[int] = Field(foreign_key="user.id", default=None)
    ip_address: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

# --- CONTACT & INQUIRIES ---
class ContactMessage(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str
    phone: Optional[str] = None
    subject: str
    message: str
    is_read: bool = False
    is_responded: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# --- AUDIT LOG ---
class AuditAction(str, Enum):
    create = "create"
    update = "update"
    delete = "delete"
    view = "view"
    login = "login"
    logout = "logout"
    approve = "approve"
    reject = "reject"

class AuditLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: Optional[int] = Field(foreign_key="user.id", default=None)
    action: AuditAction = Field(sa_column=Column(SAEnum(AuditAction)))
    entity_type: Optional[str] = None  # e.g., "BlogPost", "Program", "User"
    entity_id: Optional[int] = None
    description: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    extra_data: Dict = Field(default_factory=dict, sa_column=Column(JSON))  # Renamed from metadata to avoid SQLAlchemy conflict
    created_at: datetime = Field(default_factory=datetime.utcnow)