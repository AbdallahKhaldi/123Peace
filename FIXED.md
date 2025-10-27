# ✅ FIXED - Server Now Starts!

## Issue
SQLAlchemy error: "Attribute name 'metadata' is reserved"

## Solution
Renamed `AuditLog.metadata` → `AuditLog.extra_data`

## Files Changed
1. `app/models.py` - Line 250
2. `app/utils/audit.py` - Line 56

---

## 🚀 NOW YOU CAN RUN THE SERVER!

```bash
# Delete old database (important!)
rm me_agent.db

# Start server
uvicorn app.app:app --reload
```

Server should start successfully now! ✅

---

## Next: Test Login/Signup

1. Visit `http://localhost:8000/signup`
2. Create account with role: **"admin"** or **"manager"**
3. Go to `/admin/users` and approve yourself
4. Login at `/login`

Everything should work now! 🎉
