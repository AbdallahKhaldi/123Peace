# 🎨 123Peace - Complete Redesign Plan

## Overview
Transform the M&E Agent into a full organizational website with:
- Public-facing pages (homepage, blog, contact, about)
- Role-based staff portals
- Blog management system
- Audit logging
- Modern blue/purple color scheme

---

## 🎨 New Color Scheme

### Primary Colors
- **Background**: `#0a0e27` (Deep navy blue)
- **Panel**: `#1e2139` (Slate blue)
- **Accent**: `#6366f1` to `#8b5cf6` (Indigo to purple gradient)
- **Text**: `#ffffff` (White primary), `#cbd5e1` (Light gray secondary)

### Design Philosophy
- Sophisticated and professional
- Modern gradient effects
- High contrast for readability
- Glassmorphism effects for depth

---

## 👥 Role Hierarchy & Permissions

### Role Definitions

#### **Admin** (Full Access)
- Everything Manager can do
- User management (approve/reject users)
- System settings
- View all audit logs
- Delete any content
- Access to all analytics

#### **Manager** (Almost Full Access)
- Everything except user approval
- View all content/data
- Blog management (full CRUD)
- Event/Project oversight
- Analytics dashboard
- Audit log viewing

#### **Social Media Manager**
- Blog post creation/editing/publishing
- Comment moderation
- Social media analytics
- View blog stats (views, likes, comments)
- Cannot delete others' posts (only edit)

#### **Event Manager**
- Full event CRUD
- Event participant management
- Event analytics
- Event forms management
- Cannot access projects

#### **Project Manager**
- Full project CRUD
- Project participant management
- Project analytics
- Project forms management
- Cannot access events

#### **Event Facilitator**
- View events
- Update event status
- Add event notes/reports
- Upload event attachments
- Cannot create/delete events

#### **Project Facilitator**
- View projects
- Update project status
- Add project notes/reports
- Upload project attachments
- Cannot create/delete projects

---

## 📄 Public Pages (No Login Required)

### 1. Homepage (`/`)
**Features**:
- Hero section with organization mission
- Featured blog posts (3-4 cards)
- Statistics banner (programs served, people helped, etc.)
- Call-to-action buttons (Donate, Get Involved, Contact)
- Latest news section
- Partner logos
- Newsletter signup

**Design**:
- Full-width hero with gradient overlay
- Animated statistics counters
- Card-based blog preview
- Smooth scroll sections

### 2. Blog Listing (`/blog`)
**Features**:
- Grid of blog post cards
- Category filter tabs
- Search functionality
- Pagination
- Featured post highlight
- Sidebar with categories and recent posts

**Design**:
- 3-column grid on desktop
- Hover effects on cards
- Category color coding
- Load more button or infinite scroll

### 3. Blog Post Detail (`/blog/{slug}`)
**Features**:
- Full blog content with rich text
- Author info and date
- View counter
- Like button
- Comment section
- Related posts
- Social share buttons
- Reading time estimate

**Design**:
- Wide content area
- Sidebar with related content
- Sticky social share bar
- Comment thread

### 4. About Us (`/about`)
**Features**:
- Organization history
- Mission & vision statements
- Team members with photos
- Timeline of achievements
- Values and principles
- Partner organizations

**Design**:
- Hero section with mission
- Team grid with hover effects
- Timeline visualization
- Statistics showcase

### 5. Contact Us (`/contact`)
**Features**:
- Contact form (name, email, phone, subject, message)
- Office address with map
- Phone numbers
- Email addresses
- Social media links
- FAQ section

**Design**:
- Split layout (form + info)
- Interactive map embed
- Form validation
- Success confirmation

---

## 🔐 Staff Portal (Login Required)

### Unified Dashboard
Each role sees a customized dashboard based on permissions.

#### **Common Elements**:
- Welcome message with user name/role
- Quick stats relevant to role
- Recent activity feed
- Shortcuts to common actions

#### **Admin Dashboard**:
- User approval queue
- System health metrics
- All content overview
- Audit log summary
- User activity graph

#### **Manager Dashboard**:
- Overview of all projects/events
- Blog post performance
- Team activity summary
- Upcoming events calendar
- Recent audit logs

#### **Social Media Dashboard**:
- Blog post list (with draft/published status)
- Create new post button
- Post analytics (views, likes, comments)
- Comment moderation queue
- Trending posts graph

#### **Event Manager Dashboard**:
- Event calendar
- Upcoming events list
- Event attendance stats
- Recent event feedback
- Create event button

#### **Project Manager Dashboard**:
- Project timeline
- Active projects list
- Project progress charts
- Team assignments
- Create project button

#### **Facilitator Dashboards**:
- Assigned events/projects
- Task checklist
- Recent activity
- Upload reports section

---

## 🖊️ Blog Management System

### Blog Admin Interface (`/admin/blog`)

**Manager & Social Media Access**:

1. **Post List View**
   - Table with: Title, Author, Category, Status, Views, Comments, Date
   - Filter by: Status (Draft/Published), Category, Author, Date range
   - Search by title/content
   - Bulk actions: Publish, Unpublish, Delete
   - Sort by: Date, Views, Title

2. **Create/Edit Post** (`/admin/blog/create`, `/admin/blog/edit/{id}`)
   - Rich text editor (WYSIWYG)
   - Title input
   - Slug input (auto-generated from title)
   - Summary textarea
   - Featured image upload
   - Category selection
   - SEO fields (meta description, keywords)
   - Publish/Draft toggle
   - Featured post checkbox
   - Preview button
   - Save draft / Publish buttons

3. **Blog Analytics** (`/admin/blog/analytics`)
   - Total views graph (last 30 days)
   - Most viewed posts
   - Most liked posts
   - Most commented posts
   - Views by category
   - Engagement rate
   - Export data button

4. **Comment Moderation** (`/admin/blog/comments`)
   - Pending comments list
   - Approve/Reject buttons
   - View post context
   - Spam filter
   - Bulk actions

---

## 📊 Analytics & Stats

### Blog Post Stats
- **Views**: Tracked per IP (with cooldown)
- **Likes**: Tracked per user/IP
- **Comments**: Count + approved count
- **Engagement Rate**: (Likes + Comments) / Views
- **Reading Time**: Calculated from word count

### Dashboard Stats
- **Total Posts**: Published count
- **Total Views**: All-time + last 30 days
- **Total Comments**: Approved + pending
- **Average Engagement**: Overall rate

### Charts
- Line chart: Views over time
- Bar chart: Views by category
- Pie chart: Post distribution by category
- Table: Top performing posts

---

## 🔍 Audit Logging

### Logged Actions
- User login/logout
- User approval/rejection
- Blog post create/update/delete/publish
- Project create/update/delete
- Event create/update/delete
- Form create/update/delete
- Comment approve/reject

### Audit Log Entry
- User ID
- Action type
- Entity type (BlogPost, Project, etc.)
- Entity ID
- Description
- IP address
- User agent
- Timestamp
- Metadata (JSON with additional context)

### Audit Log Viewer (`/admin/audit`)
- Filter by: User, Action, Entity Type, Date Range
- Search by description
- Export to CSV
- Detailed view modal

---

## 🛠️ Implementation Steps

### Phase 1: Core Infrastructure (DONE)
✅ Update models with new roles
✅ Add blog models
✅ Add audit log models
✅ Add contact message model
✅ Update color scheme
✅ Fix CSRF for login/signup

### Phase 2: Public Website
1. Create public homepage route and template
2. Create blog listing page
3. Create blog detail page
4. Create about us page
5. Create contact us page with form handler
6. Add public navigation (no login)

### Phase 3: Blog Management
1. Create blog admin routes (CRUD)
2. Create blog create/edit interface with rich text editor
3. Implement blog analytics tracking
4. Create analytics dashboard
5. Implement comment system and moderation

### Phase 4: Role-Based Dashboards
1. Create role permission helper functions
2. Create dashboard router with role detection
3. Create template for each role's dashboard
4. Implement role-based navigation

### Phase 5: Audit System
1. Create audit logging helper function
2. Add audit logging to all CRUD operations
3. Create audit log viewer interface
4. Add export functionality

### Phase 6: Polish & Testing
1. Mobile responsiveness testing
2. Cross-browser testing
3. Performance optimization
4. SEO optimization
5. Security audit

---

## 📁 File Structure

```
app/
├── routes_public.py          # Public pages (homepage, blog, contact, about)
├── routes_blog_admin.py      # Blog management (create, edit, delete, analytics)
├── routes_dashboard.py       # Role-based dashboards
├── routes_audit.py           # Audit log viewer
├── utils/
│   ├── audit.py              # Audit logging helper
│   ├── permissions.py        # Role permission checker
│   └── blog.py               # Blog helper functions (slug generation, etc.)
├── templates/
│   ├── public/
│   │   ├── homepage.html
│   │   ├── blog_list.html
│   │   ├── blog_detail.html
│   │   ├── about.html
│   │   └── contact.html
│   ├── blog_admin/
│   │   ├── post_list.html
│   │   ├── post_editor.html
│   │   ├── analytics.html
│   │   └── comments.html
│   ├── dashboards/
│   │   ├── admin.html
│   │   ├── manager.html
│   │   ├── social_media.html
│   │   ├── event_manager.html
│   │   ├── project_manager.html
│   │   └── facilitator.html
│   └── audit/
│       └── log_viewer.html
└── static/
    ├── css/
    │   ├── public.css         # Public site styles
    │   └── admin.css          # Admin portal styles
    └── js/
        ├── blog_editor.js     # Rich text editor integration
        └── analytics.js       # Chart.js integration
```

---

## 🎯 Next Immediate Steps

1. **Create route files**:
   - `routes_public.py`
   - `routes_blog_admin.py`
   - `routes_dashboard.py`

2. **Create public homepage**:
   - Hero section
   - Featured blogs
   - Statistics
   - CTA buttons

3. **Create blog listing page**:
   - Query published posts
   - Category filtering
   - Pagination

4. **Add rich text editor**:
   - Integrate TinyMCE or Quill
   - Image upload support

5. **Implement role-based access**:
   - Permission decorator
   - Dashboard router

---

## 🚀 Quick Start After Implementation

```bash
# 1. Delete old database (fresh start with new models)
rm me_agent.db

# 2. Run application (will create new tables)
uvicorn app.app:app --reload

# 3. Visit public homepage
open http://localhost:8000

# 4. Create admin account
# Navigate to /signup and create user with "admin" role

# 5. Approve yourself
# Visit /admin/users and approve your account

# 6. Access staff portal
# Login and see role-based dashboard
```

---

## 📝 Notes

- **Public pages** are accessible without login
- **Staff portal** requires login and role-based access
- **Blog posts** can be drafted and published
- **Comments** require moderation before appearing
- **Audit logs** track all important actions
- **Analytics** provide insights for managers

---

**This is a comprehensive organizational website with role-based access control!** 🎉
