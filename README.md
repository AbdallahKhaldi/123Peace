# 123Peace Alumni Management System

A comprehensive alumni and event management system built with Node.js, Express, Prisma, PostgreSQL, and React.

## 🚀 Features

### Core Functionality
- **Alumni Management**: Full profile management with contact history, event participation tracking, and Do Not Contact status
- **Event Management**: Create and manage events with date ranges, participant tracking, roles (Participant, Staff, Facilitator, Organizer), and notes
- **Survey System**: Custom survey builder with multiple question types, send surveys to specific alumni, track responses
- **Dashboard**: Real-time metrics, inactive alumni tracking, upcoming events, most active alumni, and pending todos
- **To-Do List**: Task management with priorities, due dates, and assignments
- **Global Search**: Search across alumni and events with instant results
- **Import/Export**: CSV import/export for alumni and event participants

### Technical Features
- JWT authentication with role-based access control (Admin, Manager, Staff)
- Audit logging for all major actions
- Cross-navigation between alumni profiles and events
- Responsive design with Tailwind CSS
- Professional off-white themed UI
- Real-time toast notifications

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## 🛠️ Installation

### 1. Clone and setup

```bash
cd /Users/abdallahkhaldi/Documents/123Peace
```

### 2. Install dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 3. Database Setup

Create a PostgreSQL database:

```bash
createdb peace123
```

Update your `.env` file:

```env
DATABASE_URL="postgresql://your_user:your_password@localhost:5432/peace123?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=5000

# SMTP Configuration
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=your-email@hotmail.com
SMTP_PASS=your-password
SMTP_FROM=your-email@hotmail.com

CLIENT_URL=http://localhost:3000
```

### 4. Initialize Database

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# (Optional) Seed database with initial admin user
npx prisma db seed
```

### 5. Start the application

```bash
# Development mode (runs both backend and frontend)
npm run dev

# Or run separately:
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run client
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## 📁 Project Structure

```
123Peace/
├── server/                      # Backend (Node.js + Express)
│   ├── index.js                # Main server file
│   ├── middleware/
│   │   └── auth.js            # Authentication middleware
│   ├── routes/
│   │   ├── auth.js            # Authentication routes
│   │   ├── alumni.js          # Alumni CRUD + import/export
│   │   ├── events.js          # Events + participants management
│   │   ├── surveys.js         # Survey builder + responses
│   │   ├── todos.js           # Todo list management
│   │   ├── dashboard.js       # Dashboard metrics
│   │   └── search.js          # Global search
│   └── utils/
│       └── auditLog.js        # Audit logging utility
│
├── client/                      # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   ├── pages/             # Page components
│   │   ├── context/           # React Context (Auth)
│   │   ├── utils/             # API utilities
│   │   ├── App.jsx            # Main app with routing
│   │   └── main.jsx           # Entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── prisma/
│   └── schema.prisma          # Database schema
│
├── uploads/                    # File uploads directory
├── package.json               # Root package.json
├── .env                       # Environment variables
└── README.md                  # This file
```

## 🗄️ Database Schema

### Main Models

- **User**: System users with roles (Admin, Manager, Staff)
- **Alumni**: Alumni profiles with full contact information
- **AlumniHistory**: Tracks all interactions with alumni
- **Event**: Events with date ranges and descriptions
- **EventParticipant**: Links alumni to events with roles and notes
- **Survey**: Survey definitions
- **SurveyQuestion**: Questions with various types (TEXT, TEXTAREA, NUMBER, RATING, SELECT, MULTISELECT, DATE, EMAIL, PHONE)
- **SurveyResponse**: Survey submission records
- **SurveyAnswer**: Individual question answers
- **Todo**: Task management
- **AuditLog**: Audit trail for all actions

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Alumni
- `GET /api/alumni` - Get all alumni (with filters)
- `GET /api/alumni/:id` - Get alumni by ID
- `POST /api/alumni` - Create alumni
- `PUT /api/alumni/:id` - Update alumni
- `DELETE /api/alumni/:id` - Delete alumni
- `GET /api/alumni/export/csv` - Export alumni to CSV
- `POST /api/alumni/import/csv` - Import alumni from CSV

### Events
- `GET /api/events` - Get all events
- `GET /api/events/:id` - Get event by ID
- `POST /api/events` - Create event
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event
- `POST /api/events/:id/participants` - Add participant
- `PUT /api/events/:id/participants/:participantId` - Update participant
- `DELETE /api/events/:id/participants/:participantId` - Remove participant
- `POST /api/events/:id/participants/import` - Import participants from CSV

### Surveys
- `GET /api/surveys` - Get all surveys
- `GET /api/surveys/:id` - Get survey by ID
- `POST /api/surveys` - Create survey
- `PUT /api/surveys/:id` - Update survey
- `DELETE /api/surveys/:id` - Delete survey
- `POST /api/surveys/:id/questions` - Add question
- `PUT /api/surveys/:id/questions/:questionId` - Update question
- `DELETE /api/surveys/:id/questions/:questionId` - Delete question
- `POST /api/surveys/:id/responses` - Submit response
- `GET /api/surveys/:id/responses` - Get responses
- `POST /api/surveys/:id/send` - Send survey to alumni

### Todos
- `GET /api/todos` - Get all todos
- `GET /api/todos/:id` - Get todo by ID
- `POST /api/todos` - Create todo
- `PUT /api/todos/:id` - Update todo
- `DELETE /api/todos/:id` - Delete todo
- `PATCH /api/todos/:id/toggle` - Toggle completion

### Dashboard
- `GET /api/dashboard/metrics` - Get dashboard metrics
- `GET /api/dashboard/inactive-alumni` - Get inactive alumni
- `GET /api/dashboard/activity` - Get recent activity
- `GET /api/dashboard/event-stats` - Get event statistics

### Search
- `GET /api/search?q=query&type=all|alumni|events` - Global search

## 🎨 Frontend Pages

### Completed
- ✅ Layout with sidebar navigation and global search
- ✅ Authentication (Login, Register)
- ✅ Auth Context and API utilities

### To Be Implemented
You need to create these page components in `client/src/pages/`:

1. **Dashboard.jsx** - Main dashboard with metrics and widgets
2. **Alumni.jsx** - Alumni list with filters and actions
3. **AlumniProfile.jsx** - Individual alumni profile with history
4. **Events.jsx** - Events list with calendar view
5. **EventDetails.jsx** - Event details with participants
6. **Surveys.jsx** - Surveys list
7. **SurveyBuilder.jsx** - Custom survey form builder
8. **SurveyResponses.jsx** - View survey responses
9. **Todos.jsx** - Todo list management

And these components in `client/src/components/`:

1. **SearchModal.jsx** - Global search modal
2. **Login.jsx** - Login page (in pages/auth/)
3. **Register.jsx** - Register page (in pages/auth/)

## 🔧 Development

### Running Prisma Studio

View and edit your database with Prisma Studio:

```bash
npx prisma studio
```

### Database Migrations

When you change the schema:

```bash
npx prisma migrate dev --name your_migration_name
```

### Generating Prisma Client

After schema changes:

```bash
npx prisma generate
```

## 📊 Key Features Details

### Alumni Management
- Full profile with: email, name, phone, area, education, current job, birthday, description
- Last contacted tracking
- Do Not Contact flag
- Event participation history
- Survey response history
- CSV import/export with automatic duplicate handling

### Event Management
- Single or multi-day events
- Calendar date picker
- Add participants with roles (Participant, Staff, Facilitator, Organizer)
- Individual participant descriptions and notes
- Import participants from CSV (auto-creates alumni if not exist)
- Link to alumni profiles from event
- Link to events from alumni profile

### Survey System
- Custom form builder
- 9 question types: TEXT, TEXTAREA, NUMBER, RATING, SELECT, MULTISELECT, DATE, EMAIL, PHONE
- Required/optional questions
- Question ordering
- Send to specific alumni
- Track responses
- Update alumni history when survey completed

### Dashboard
- Total alumni, events, surveys count
- Active vs inactive alumni
- Alumni not contacted for 1+ year
- Most active alumni (last year)
- Upcoming events (next 90 days)
- Pending todos (top 5 by priority)
- Do Not Contact count

### To-Do List
- Create tasks with title, description, due date
- Priority levels: LOW, MEDIUM, HIGH, URGENT
- Assign to users
- Mark as complete/incomplete
- Filter by completion status, priority, assigned user
- Top upcoming todos show on dashboard

## 🎯 Next Steps

1. **Create the remaining React pages** listed above
2. **Install and run the application**:
   ```bash
   npm install
   cd client && npm install && cd ..
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```
3. **Create an admin user** via register page
4. **Test all features** end-to-end
5. **Delete old Python/HTML files** once confirmed working

## 📝 Notes

- All API routes are protected with JWT authentication except survey submission
- Audit logs track all major actions
- Alumni are identified by unique email addresses
- Event participants are linked via alumni email
- Survey responses can be anonymous or linked to alumni
- File uploads are stored in `/uploads` directory
- CORS is configured for local development

## 🐛 Troubleshooting

### Database connection issues
- Ensure PostgreSQL is running
- Verify DATABASE_URL in .env
- Check database exists: `psql -l`

### Port already in use
- Backend: Change PORT in .env
- Frontend: Change port in client/vite.config.js

### Dependencies issues
```bash
rm -rf node_modules client/node_modules
rm package-lock.json client/package-lock.json
npm install
cd client && npm install
```

## 📄 License

MIT

## 👥 Support

For issues and questions, please check the GitHub repository or contact the development team.
