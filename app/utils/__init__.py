# app/utils/__init__.py
"""Utility modules"""

from .audit import (
    log_action,
    log_login,
    log_logout,
    log_create,
    log_update,
    log_delete,
    log_approve,
    log_reject,
)

from .permissions import (
    has_permission,
    require_roles,
    can_edit_blog,
    can_moderate_comments,
    can_view_analytics,
    can_approve_users,
    can_view_audit_logs,
    can_manage_events,
    can_manage_projects,
    can_access_events,
    can_access_projects,
    get_role_display_name,
    ADMIN_ROLES,
    MANAGER_ROLES,
    BLOG_EDITOR_ROLES,
    EVENT_MANAGER_ROLES,
    PROJECT_MANAGER_ROLES,
)

from .blog import (
    generate_slug,
    calculate_reading_time,
    truncate_html,
    format_date,
    format_datetime,
    get_excerpt,
    sanitize_html,
    make_slug_unique,
)

__all__ = [
    # Audit
    "log_action",
    "log_login",
    "log_logout",
    "log_create",
    "log_update",
    "log_delete",
    "log_approve",
    "log_reject",
    # Permissions
    "has_permission",
    "require_roles",
    "can_edit_blog",
    "can_moderate_comments",
    "can_view_analytics",
    "can_approve_users",
    "can_view_audit_logs",
    "can_manage_events",
    "can_manage_projects",
    "can_access_events",
    "can_access_projects",
    "get_role_display_name",
    "ADMIN_ROLES",
    "MANAGER_ROLES",
    "BLOG_EDITOR_ROLES",
    "EVENT_MANAGER_ROLES",
    "PROJECT_MANAGER_ROLES",
    # Blog
    "generate_slug",
    "calculate_reading_time",
    "truncate_html",
    "format_date",
    "format_datetime",
    "get_excerpt",
    "sanitize_html",
    "make_slug_unique",
]
