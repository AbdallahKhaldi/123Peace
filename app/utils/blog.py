# app/utils/blog.py
"""Blog helper functions"""

import re
from datetime import datetime
from typing import Optional


def generate_slug(title: str) -> str:
    """
    Generate URL-friendly slug from title.

    Example: "Hello World! 2024" -> "hello-world-2024"
    """
    # Convert to lowercase
    slug = title.lower()

    # Remove special characters, keep only alphanumeric, spaces, and hyphens
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)

    # Replace spaces with hyphens
    slug = re.sub(r'\s+', '-', slug)

    # Remove consecutive hyphens
    slug = re.sub(r'-+', '-', slug)

    # Strip hyphens from start/end
    slug = slug.strip('-')

    return slug


def calculate_reading_time(content: str) -> int:
    """
    Calculate estimated reading time in minutes.
    Assumes average reading speed of 200 words per minute.

    Args:
        content: HTML or plain text content

    Returns:
        Estimated minutes to read (minimum 1)
    """
    # Strip HTML tags
    text = re.sub(r'<[^>]+>', '', content)

    # Count words
    words = len(text.split())

    # Calculate minutes (200 words per minute)
    minutes = max(1, round(words / 200))

    return minutes


def truncate_html(html: str, length: int = 200) -> str:
    """
    Truncate HTML content to specified length while preserving tags.

    Args:
        html: HTML content
        length: Maximum length of plain text (default 200)

    Returns:
        Truncated HTML with "..." if truncated
    """
    # Strip HTML for length calculation
    text = re.sub(r'<[^>]+>', '', html)

    if len(text) <= length:
        return html

    # Find truncation point
    truncated_text = text[:length]

    # Try to truncate at word boundary
    last_space = truncated_text.rfind(' ')
    if last_space > length * 0.8:  # Only if we're not losing too much
        truncated_text = truncated_text[:last_space]

    return truncated_text + "..."


def format_date(dt: datetime) -> str:
    """
    Format datetime for display.

    Example: "January 15, 2024"
    """
    return dt.strftime("%B %d, %Y")


def format_datetime(dt: datetime) -> str:
    """
    Format datetime with time for display.

    Example: "January 15, 2024 at 3:45 PM"
    """
    return dt.strftime("%B %d, %Y at %I:%M %p")


def get_excerpt(content: str, length: int = 160) -> str:
    """
    Get plain text excerpt from HTML content for meta description.

    Args:
        content: HTML content
        length: Maximum length (default 160 for SEO)

    Returns:
        Plain text excerpt
    """
    # Strip HTML
    text = re.sub(r'<[^>]+>', '', content)

    # Remove extra whitespace
    text = re.sub(r'\s+', ' ', text).strip()

    if len(text) <= length:
        return text

    # Truncate at word boundary
    truncated = text[:length]
    last_space = truncated.rfind(' ')
    if last_space > length * 0.8:
        truncated = truncated[:last_space]

    return truncated + "..."


def sanitize_html(html: str) -> str:
    """
    Sanitize HTML content (basic protection).
    For production, use a library like bleach.

    Args:
        html: Raw HTML content

    Returns:
        Sanitized HTML
    """
    # Remove script tags
    html = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL | re.IGNORECASE)

    # Remove inline event handlers
    html = re.sub(r'\s*on\w+\s*=\s*["\'][^"\']*["\']', '', html, flags=re.IGNORECASE)

    # Remove javascript: links
    html = re.sub(r'href\s*=\s*["\']javascript:[^"\']*["\']', '', html, flags=re.IGNORECASE)

    return html


def make_slug_unique(base_slug: str, existing_slugs: list) -> str:
    """
    Make slug unique by appending number if necessary.

    Args:
        base_slug: Original slug
        existing_slugs: List of slugs already in use

    Returns:
        Unique slug
    """
    if base_slug not in existing_slugs:
        return base_slug

    counter = 1
    while f"{base_slug}-{counter}" in existing_slugs:
        counter += 1

    return f"{base_slug}-{counter}"
