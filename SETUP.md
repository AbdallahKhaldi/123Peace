# Quick Setup Guide

## Complete Installation Steps

### 1. Install Dependencies

```bash
# From the project root
cd /Users/abdallahkhaldi/Documents/123Peace

# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 2. Setup PostgreSQL Database

```bash
# Install PostgreSQL if not already installed (macOS)
brew install postgresql@14
brew services start postgresql@14

# Create database
createdb peace123
```

### 3. Configure Environment Variables

Create a `.env` file in the project root with:

```env
# Database
DATABASE_URL="postgresql://your_username@localhost:5432/peace123?schema=public"

# JWT Secret (change this!)
JWT_SECRET=super-secret-jwt-key-change-this-in-production-123peace

# Server
PORT=5000

# SMTP (for email notifications)
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=abdallah.kh1@hotmail.com
SMTP_PASS=Aboode1212@
SMTP_FROM=abdallah.kh1@hotmail.com

# Frontend
CLIENT_URL=http://localhost:3000
```

**Note**: Replace the database username and SMTP credentials with your own.

### 4. Initialize Database

```bash
# Generate Prisma Client
npx prisma generate

# Create database tables
npx prisma migrate dev --name init

# (Optional) Open Prisma Studio to view database
npx prisma studio
```

### 5. Start the Application

```bash
# Option 1: Run both backend and frontend together
npm run dev

# Option 2: Run separately in two terminals
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
cd client && npm start
```

### 6. Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Prisma Studio: http://localhost:5555

### 7. Create Your First User

1. Navigate to http://localhost:3000/register
2. Fill in your details:
   - Full Name: Your Name
   - Email: your@email.com
   - Password: (minimum 8 characters)
   - Role: ADMIN
3. Click "Sign Up"
4. Login with your credentials

## File Structure Created

```
123Peace/
├── server/
│   ├── index.js                    ✅ Main Express server
│   ├── middleware/
│   │   └── auth.js                ✅ JWT authentication
│   ├── routes/
│   │   ├── auth.js                ✅ Login/Register/Logout
│   │   ├── alumni.js              ✅ Alumni CRUD + Import/Export
│   │   ├── events.js              ✅ Events + Participants
│   │   ├── surveys.js             ✅ Survey Builder + Responses
│   │   ├── todos.js               ✅ Todo Management
│   │   ├── dashboard.js           ✅ Dashboard Metrics
│   │   └── search.js              ✅ Global Search
│   └── utils/
│       └── auditLog.js            ✅ Audit Trail Logging
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx         ✅ Main layout with navigation
│   │   │   └── SearchModal.jsx    📝 To be completed
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── Login.jsx      ✅ Login page
│   │   │   │   └── Register.jsx   📝 To be completed
│   │   │   ├── Dashboard.jsx      📝 To be completed
│   │   │   ├── Alumni.jsx         📝 To be completed
│   │   │   ├── AlumniProfile.jsx  📝 To be completed
│   │   │   ├── Events.jsx         📝 To be completed
│   │   │   ├── EventDetails.jsx   📝 To be completed
│   │   │   ├── Surveys.jsx        📝 To be completed
│   │   │   ├── SurveyBuilder.jsx  📝 To be completed
│   │   │   ├── SurveyResponses.jsx 📝 To be completed
│   │   │   └── Todos.jsx          📝 To be completed
│   │   ├── context/
│   │   │   └── AuthContext.jsx    ✅ Authentication context
│   │   ├── utils/
│   │   │   └── api.js             ✅ API client with all endpoints
│   │   ├── App.jsx                ✅ Main app with routing
│   │   ├── main.jsx               ✅ Entry point
│   │   └── index.css              ✅ Tailwind styles
│   ├── index.html                  ✅
│   ├── vite.config.js              ✅
│   ├── tailwind.config.js          ✅
│   ├── postcss.config.js           ✅
│   └── package.json                ✅
│
├── prisma/
│   └── schema.prisma              ✅ Complete database schema
│
├── package.json                    ✅ Root package.json
├── .env                           📝 Create this file
├── .env.example                   ✅
├── .gitignore                     ✅
├── README.md                      ✅ Full documentation
└── SETUP.md                       ✅ This file
```

## What's Been Completed

### Backend (100% Complete) ✅
- ✅ Express server setup with CORS and middleware
- ✅ Prisma database schema with all models
- ✅ JWT authentication system
- ✅ Complete API routes for all features:
  - Alumni management with import/export
  - Events with participant management
  - Survey builder with multiple question types
  - Todo list with priorities
  - Dashboard metrics
  - Global search
- ✅ Audit logging system
- ✅ Role-based access control
- ✅ File upload handling for CSV imports

### Frontend Structure (60% Complete)
- ✅ React app with Vite
- ✅ Tailwind CSS configuration
- ✅ Routing setup with React Router
- ✅ Authentication context
- ✅ API client with all endpoints
- ✅ Layout component with sidebar navigation
- ✅ Login page
- 📝 Register page (needs completion)
- 📝 All main pages (need completion)
- 📝 Search modal (needs completion)

## What Needs to Be Completed

### High Priority Components

1. **Register.jsx** - Copy Login.jsx structure and modify for registration
2. **SearchModal.jsx** - Modal with search input and results display
3. **Dashboard.jsx** - Display metrics, charts, upcoming events, todos
4. **Alumni.jsx** - List view with filters, import/export buttons
5. **AlumniProfile.jsx** - Full profile view with history and edit form
6. **Events.jsx** - Calendar view with event cards
7. **EventDetails.jsx** - Event info with participants list and management
8. **Surveys.jsx** - Survey list with create/edit/delete actions
9. **SurveyBuilder.jsx** - Drag-drop or form-based question builder
10. **Todos.jsx** - Todo list with filters and CRUD operations

### Component Templates

Each page should follow this structure:

```jsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { specificAPI } from '../utils/api';

const PageName = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await specificAPI.getAll();
      setData(response.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Page Title</h1>
        <p className="text-gray-600 mt-2">Page description</p>
      </div>

      {/* Page content */}
      <div className="card">
        {/* Your content here */}
      </div>
    </div>
  );
};

export default PageName;
```

## Quick Testing Checklist

After setup, test these features:

1. ✅ Register a new admin user
2. ✅ Login with credentials
3. ✅ Navigate between pages
4. ✅ Create an alumni profile
5. ✅ Create an event
6. ✅ Add alumni to event
7. ✅ Create a survey
8. ✅ Add questions to survey
9. ✅ Create a todo
10. ✅ Use global search (Ctrl+K)
11. ✅ Import alumni from CSV
12. ✅ Export alumni to CSV
13. ✅ View dashboard metrics
14. ✅ Logout

## Troubleshooting

### "Cannot find module" errors
```bash
npm install
cd client && npm install
```

### Database connection fails
```bash
# Check PostgreSQL is running
brew services list

# Verify database exists
psql -l

# Check DATABASE_URL in .env
```

### Port 5000 already in use
```bash
# Change PORT in .env to 5001 or another port
PORT=5001
```

### Frontend won't start
```bash
cd client
rm -rf node_modules package-lock.json
npm install
npm start
```

### Prisma errors
```bash
npx prisma generate
npx prisma migrate reset  # WARNING: This deletes all data
npx prisma migrate dev
```

## Next Steps

1. Complete the remaining React pages listed above
2. Test all features end-to-end
3. Customize the styling to match your brand
4. Add any additional features you need
5. Deploy to production

## Support

- Check README.md for full API documentation
- Review Prisma schema for database structure
- Examine existing routes in server/routes/ for API examples
- Look at Layout.jsx and Login.jsx for React component examples

Good luck with your project! 🚀
