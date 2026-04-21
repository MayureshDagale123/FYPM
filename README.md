# FYP Management System

A full-stack MERN application for managing Final Year Projects — group formation, project proposals, supervisor assignment, real-time chat, file uploads, attendance, and feedback.

## Tech Stack

**Backend:** Node.js, Express.js, MongoDB (Mongoose), Socket.io, JWT, Nodemailer, Multer + Cloudinary, bcryptjs  
**Frontend:** React (Vite), Redux Toolkit + RTK Query, Tailwind CSS, Framer Motion, Recharts, Socket.io-client

---

## Setup

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

**`backend/.env`** — fill in your values:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/fyp-management
JWT_ACCESS_SECRET=your_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
CLIENT_URL=http://localhost:5173
ADMIN_SECRET=your_admin_registration_key
GMAIL_USER=yourapp@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NODE_ENV=development
```

**`frontend/.env`**:
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Gmail App Password Setup

1. Go to Google Account → Security → 2-Step Verification → App Passwords
2. Generate an App Password for "Mail"
3. Add to `.env`: `GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx`

### 4. Seed the database

```bash
cd backend
npm run seed
```

Default credentials after seeding:
- **Admin:** `admin@fyp.com` / `Password@123`
- **Teachers:** `alice@fyp.com` ... `eva@fyp.com` / `Password@123`
- **Students:** `student01@fyp.com` ... `student20@fyp.com` / `Password@123`

### 5. Run the application

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Roles

| Role | Access |
|------|--------|
| Admin | Manage teachers, students, groups, projects, supervisor assignment |
| Student | Group formation, project proposals, chat, files, feedback |
| Teacher | Supervise groups, attendance, feedback, chat |

---

## API Routes

| Route | Description |
|-------|-------------|
| `/api/auth` | Register, login, logout, refresh, OTP password reset |
| `/api/users` | Teacher/student CRUD (admin) |
| `/api/groups` | Group management, supervisor assignment |
| `/api/join-requests` | Student group formation |
| `/api/group-requests` | Group approval workflow |
| `/api/projects` | Project management |
| `/api/project-requests` | Project proposal workflow |
| `/api/messages` | Group chat history |
| `/api/notifications` | User notifications |
| `/api/feedback` | Teacher feedback |
| `/api/attendance` | Attendance tracking |
| `/api/files` | File uploads (Cloudinary) |
