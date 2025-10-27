# User Management Guide

## 🔐 How User Management Works

### Current Setup: Auto-Approval System

**All users are automatically activated when they register.** There's no approval queue - users can register and immediately login.

---

## 👥 User Management Page (Admin Only)

I've added a **User Management** page where admins can:

### ✅ Features Available

1. **View All Users**
   - See all registered users in a table
   - View: Name, Email, Role, Status, Created Date

2. **Edit Users**
   - Change user's full name
   - Change user's role (Admin, Manager, Staff)
   - Activate/Deactivate users

3. **Toggle User Status**
   - Click the status badge to activate/deactivate users
   - Active users can login
   - Inactive users cannot login

4. **Delete Users**
   - Remove users permanently
   - Cannot delete your own account

---

## 📍 How to Access User Management

### For Admin Users:

1. **Login as an Admin**
2. Look at the sidebar navigation
3. You'll see a **"Users"** menu item (only visible to admins)
4. Click to manage users

**URL:** http://localhost:3000/users

### For Non-Admin Users:

- The "Users" menu item won't appear
- If they try to access `/users` directly, they'll be redirected to the dashboard

---

## 🎯 Managing Users

### Activate/Deactivate a User

1. Go to **Users** page
2. Click on the **Active/Inactive** badge
3. Status toggles immediately
4. Inactive users cannot login

### Edit User Details

1. Click the **pencil icon** (✏️) next to the user
2. Edit modal opens
3. Change:
   - Full Name
   - Role (Admin/Manager/Staff)
   - Active status (checkbox)
4. Click **Save Changes**

### Delete a User

1. Click the **trash icon** (🗑️) next to the user
2. Confirm deletion
3. User is permanently removed
4. **Note:** You cannot delete your own account

---

## 👤 User Roles

### ADMIN
- Full access to everything
- Can manage other users
- Can see the Users page
- Can activate/deactivate users
- Can delete users

### MANAGER
- Can manage alumni, events, surveys, todos
- Cannot see Users page
- Cannot manage other users

### STAFF
- Basic access to view and contribute
- Limited management capabilities

---

## 🔄 User Registration Flow

### Current Flow (Auto-Approval):

```
1. User visits /register
2. Fills out form (name, email, password, role)
3. Clicks "Sign Up"
4. User is created and ACTIVE immediately
5. User redirected to /login
6. User can login right away
```

### If You Want Manual Approval:

The old Python system had email-based approval. If you want that back, you would need to:

1. Modify the registration route to set `isActive: false` by default
2. Send an email to admins with an approval link
3. Create an approval route that sets `isActive: true`

But currently, it's simpler: **users are auto-approved**.

---

## 📊 API Endpoints

### Get All Users (Admin only)
```
GET /api/users
```

### Update User (Admin only)
```
PUT /api/users/:id
Body: {
  fullName: "New Name",
  role: "MANAGER",
  isActive: true
}
```

### Delete User (Admin only)
```
DELETE /api/users/:id
```

---

## 🛡️ Security

- All user management routes require authentication
- Only ADMIN role can access user management
- Users cannot delete themselves
- JWT tokens are validated on every request
- Inactive users are blocked at login

---

## 📝 Common Tasks

### Make Someone an Admin

1. Login as an existing admin
2. Go to **Users** page
3. Click edit (✏️) on the user
4. Change Role to "ADMIN"
5. Save

### Deactivate a User (Without Deleting)

1. Login as admin
2. Go to **Users** page
3. Click the green "Active" badge next to the user
4. It turns to red "Inactive"
5. That user can no longer login

### Re-activate a User

1. Go to **Users** page
2. Click the red "Inactive" badge
3. It turns to green "Active"
4. User can login again

---

## 🎨 UI Features

- **Green badge** = Active user
- **Red badge** = Inactive user
- **Admin badge** = Red badge for role
- **Manager badge** = Blue badge for role
- **Staff badge** = Gray badge for role

- **Pencil icon** = Edit user
- **Trash icon** = Delete user
- **Check/X icon** = Active/Inactive status

---

## 🚀 Quick Start

1. **Register as an Admin:**
   - Go to http://localhost:3000/register
   - Fill in your details
   - Select **ADMIN** role
   - Sign up and login

2. **Access User Management:**
   - Login as the admin
   - Click **"Users"** in the sidebar
   - Manage all users from there

3. **Add More Users:**
   - Other people can register via /register
   - They auto-approve and can login immediately
   - You (as admin) can edit their roles or deactivate them

---

## 💡 Tips

- **Always have at least one active admin** - don't deactivate all admins!
- **Can't delete yourself** - prevents accidental lockout
- **Roles matter** - set appropriate roles for security
- **Deactivate instead of delete** - if you might need the user later

---

## ❓ FAQ

**Q: Where do I approve new users?**
A: Currently, users are auto-approved. You can deactivate them later if needed in the Users page.

**Q: Can I see pending users waiting for approval?**
A: No, there's no approval queue. All registered users are immediately active.

**Q: How do I prevent someone from accessing the system?**
A: Go to Users page and click their "Active" badge to deactivate them.

**Q: Can managers see the Users page?**
A: No, only ADMIN role can access user management.

**Q: What happens if I deactivate a user who's logged in?**
A: Their current session remains active until they logout or their token expires (7 days).

**Q: Can I change my own role?**
A: Yes, as an admin you can edit your own details except deletion.

---

## 🔧 Troubleshooting

**Can't see Users in navigation:**
- Make sure you're logged in as ADMIN role
- Check your user role in the top-right badge

**Can't access /users URL:**
- Only ADMIN role can access this page
- Non-admins are redirected to dashboard

**Changes not saving:**
- Check browser console for errors
- Make sure backend is running on port 5001
- Verify you're logged in as admin

---

**Need more control?** You can always add more features like:
- Email-based approval workflow
- User approval queue
- Custom permission sets
- Password reset functionality
- User activity tracking

The foundation is there - just extend the Users page and API!
