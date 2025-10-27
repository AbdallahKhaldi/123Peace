# app/utils/audit.py
"""Audit logging utilities"""

from fastapi import Request
from sqlmodel import Session
from app.models import AuditLog, AuditAction, User
from typing import Optional, Dict, Any
from datetime import datetime


def log_action(
    session: Session,
    action: AuditAction,
    description: str,
    user: Optional[User] = None,
    user_id: Optional[int] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[int] = None,
    request: Optional[Request] = None,
    metadata: Optional[Dict[str, Any]] = None,
):
    """
    Create an audit log entry.

    Args:
        session: Database session
        action: Action type (create, update, delete, etc.)
        description: Human-readable description
        user: User object (if available)
        user_id: User ID (if user object not available)
        entity_type: Type of entity (e.g., "BlogPost", "Project")
        entity_id: ID of the entity
        request: FastAPI request object (for IP/user-agent)
        metadata: Additional data to store as JSON
    """
    ip_address = None
    user_agent = None

    if request:
        # Get client IP
        ip_address = request.client.host if request.client else None
        # Get user agent
        user_agent = request.headers.get("user-agent")

    # Determine user ID
    uid = user.id if user else user_id

    audit_entry = AuditLog(
        user_id=uid,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        ip_address=ip_address,
        user_agent=user_agent,
        extra_data=metadata or {},  # Changed from metadata to extra_data
        created_at=datetime.utcnow(),
    )

    session.add(audit_entry)
    session.commit()


def log_login(session: Session, user: User, request: Request):
    """Log user login"""
    log_action(
        session=session,
        action=AuditAction.login,
        description=f"User {user.full_name} logged in",
        user=user,
        request=request,
    )


def log_logout(session: Session, user: User, request: Request):
    """Log user logout"""
    log_action(
        session=session,
        action=AuditAction.logout,
        description=f"User {user.full_name} logged out",
        user=user,
        request=request,
    )


def log_create(
    session: Session,
    user: User,
    entity_type: str,
    entity_id: int,
    entity_name: str,
    request: Optional[Request] = None,
):
    """Log entity creation"""
    log_action(
        session=session,
        action=AuditAction.create,
        description=f"{entity_type} '{entity_name}' created",
        user=user,
        entity_type=entity_type,
        entity_id=entity_id,
        request=request,
    )


def log_update(
    session: Session,
    user: User,
    entity_type: str,
    entity_id: int,
    entity_name: str,
    changes: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None,
):
    """Log entity update"""
    log_action(
        session=session,
        action=AuditAction.update,
        description=f"{entity_type} '{entity_name}' updated",
        user=user,
        entity_type=entity_type,
        entity_id=entity_id,
        request=request,
        metadata={"changes": changes} if changes else None,  # Will be stored in extra_data
    )


def log_delete(
    session: Session,
    user: User,
    entity_type: str,
    entity_id: int,
    entity_name: str,
    request: Optional[Request] = None,
):
    """Log entity deletion"""
    log_action(
        session=session,
        action=AuditAction.delete,
        description=f"{entity_type} '{entity_name}' deleted",
        user=user,
        entity_type=entity_type,
        entity_id=entity_id,
        request=request,
    )


def log_approve(
    session: Session,
    admin: User,
    entity_type: str,
    entity_id: int,
    entity_name: str,
    request: Optional[Request] = None,
):
    """Log approval action"""
    log_action(
        session=session,
        action=AuditAction.approve,
        description=f"{entity_type} '{entity_name}' approved",
        user=admin,
        entity_type=entity_type,
        entity_id=entity_id,
        request=request,
    )


def log_reject(
    session: Session,
    admin: User,
    entity_type: str,
    entity_id: int,
    entity_name: str,
    request: Optional[Request] = None,
):
    """Log rejection action"""
    log_action(
        session=session,
        action=AuditAction.reject,
        description=f"{entity_type} '{entity_name}' rejected",
        user=admin,
        entity_type=entity_type,
        entity_id=entity_id,
        request=request,
    )
