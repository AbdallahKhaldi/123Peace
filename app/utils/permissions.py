# app/utils/permissions.py
"""Role-based access control helpers"""

from fastapi import Request, HTTPException
from sqlmodel import Session
from app.models import User, UserRole
from typing import Optional, List


def has_permission(user: User, required_roles: List[UserRole]) -> bool:
    """Check if user has one of the required roles"""
    return user.role in required_roles


def require_roles(request: Request, session: Session, roles: List[UserRole]) -> User:
    """
    Require user to have one of the specified roles.
    Raises HTTPException with 403 if not authorized.
    """
    from app.routes_auth import require_login

    user = require_login(request, session)

    if user.role not in roles:
        raise HTTPException(
            status_code=403,
            detail=f"Access denied. Required roles: {[r.value for r in roles]}"
        )

    return user


# Role group definitions
ADMIN_ROLES = [UserRole.admin]
MANAGER_ROLES = [UserRole.admin, UserRole.manager]
BLOG_EDITOR_ROLES = [UserRole.admin, UserRole.manager, UserRole.social_media]
EVENT_MANAGER_ROLES = [UserRole.admin, UserRole.manager, UserRole.event_manager]
PROJECT_MANAGER_ROLES = [UserRole.admin, UserRole.manager, UserRole.project_manager]
EVENT_ACCESS_ROLES = [UserRole.admin, UserRole.manager, UserRole.event_manager, UserRole.event_facilitator]
PROJECT_ACCESS_ROLES = [UserRole.admin, UserRole.manager, UserRole.project_manager, UserRole.project_facilitator]


def can_edit_blog(user: User) -> bool:
    """Check if user can create/edit blog posts"""
    return user.role in BLOG_EDITOR_ROLES


def can_moderate_comments(user: User) -> bool:
    """Check if user can moderate blog comments"""
    return user.role in BLOG_EDITOR_ROLES


def can_view_analytics(user: User) -> bool:
    """Check if user can view analytics"""
    return user.role in MANAGER_ROLES


def can_approve_users(user: User) -> bool:
    """Check if user can approve/reject user signups"""
    return user.role == UserRole.admin


def can_view_audit_logs(user: User) -> bool:
    """Check if user can view audit logs"""
    return user.role in MANAGER_ROLES


def can_manage_events(user: User) -> bool:
    """Check if user can create/delete events"""
    return user.role in EVENT_MANAGER_ROLES


def can_manage_projects(user: User) -> bool:
    """Check if user can create/delete projects"""
    return user.role in PROJECT_MANAGER_ROLES


def can_access_events(user: User) -> bool:
    """Check if user can view/update events"""
    return user.role in EVENT_ACCESS_ROLES


def can_access_projects(user: User) -> bool:
    """Check if user can view/update projects"""
    return user.role in PROJECT_ACCESS_ROLES


def get_role_display_name(role: UserRole) -> str:
    """Get human-readable role name"""
    role_names = {
        UserRole.admin: "Administrator",
        UserRole.manager: "Manager",
        UserRole.social_media: "Social Media Manager",
        UserRole.event_manager: "Event Manager",
        UserRole.project_manager: "Project Manager",
        UserRole.event_facilitator: "Event Facilitator",
        UserRole.project_facilitator: "Project Facilitator",
        UserRole.analyst: "Analyst",
        UserRole.field: "Field Worker",
    }
    return role_names.get(role, role.value)
