# Design Document — FYP Management System

## Overview

The FYP Management System is a full-stack MERN application that manages the complete lifecycle of Final Year Projects — from student group formation and project proposal through supervisor assignment, real-time collaboration, attendance tracking, and project completion. Three roles interact with the system: Admin, Student, and Teacher.

### Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| API Framework | Express.js |
| Database | MongoDB + Mongoose |
| Real-time | Socket.io |
| Auth | JWT (access + refresh tokens), bcryptjs |
| Email | Nodemailer + Gmail SMTP |
| File Storage | Multer (memoryStorage) → Cloudinary |
| Validation | express-validator |
| Frontend Framework | React.js (Vite) |
| State / Data Fetching | Redux Toolkit + RTK Query |
| Routing | React Router v6 |
| Styling | Tailwind CSS + Framer Motion |
| Charts | Recharts |
| Notifications (UI) | React Hot Toast |
| Real-time (client) | Socket.io-client |
| PDF Export | jsPDF + html2canvas |
| Date Utilities | date-fns |

---

## Architecture

The system follows a classic three-tier architecture: React SPA (client) → Express REST API + Socket.io server (application) → MongoDB (data).

```mermaid
graph TD
    subgraph Client ["Frontend (React + Vite)"]
        UI[Pages / Components]
        RTK[RTK Query Cache]
        SOCK_C[Socket.io-client]
    end

    subgraph Server ["Backend (Node.js + Express)"]
        REST[REST API Routes]
        MW[Middleware: verifyToken, authorizeRole, errorHandler]
        CTRL[Controllers]
        SOCK_S[Socket.io Server]
        UTILS[Utils: email, cloudinary, roundRobin]
    end

    subgraph Data ["Data Layer"]
        MONGO[(MongoDB)]
        CLOUD[(Cloudinary)]
    end

    UI -->|HTTP / RTK Query| REST
    SOCK_C <-->|WebSocket| SOCK_S
    REST --> MW --> CTRL
    CTRL --> MONGO
    CTRL --> CLOUD
    SOCK_S --> MONGO
```

### Request Lifecycle

1. React component dispatches an RTK Query mutation/query.
2. RTK Query sends an HTTP request with the `Authorization: Bearer <accessToken>` header.
3. `verifyToken` middleware validates the JWT; `authorizeRole` checks the role.
4. The controller executes business logic, interacts with Mongoose models, and returns a JSON response.
5. On error, the global `errorHandler` middleware formats and returns a standardised error object.
6. For real-time events (chat, notifications), the controller emits a Socket.io event after persisting to MongoDB.

### Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    participant DB as MongoDB

    C->>S: POST /auth/login (email, password)
    S->>DB: Find user, compare bcrypt hash
    S-->>C: { accessToken } + Set-Cookie: refreshToken (httpOnly)

    C->>S: GET /protected (Authorization: Bearer <accessToken>)
    S-->>C: 200 OK (data)

    Note over C,S: accessToken expires after 15 min
    C->>S: POST /auth/refresh (cookie sent automatically)
    S->>DB: Validate stored refreshToken, rotate
    S-->>C: { newAccessToken } + Set-Cookie: newRefreshToken
```

### Socket.io Room Strategy

Each connected client joins two rooms upon authentication:
- `groupId` room — for group chat messages broadcast to all group members + supervisor.
- `userId` room — for personal notifications targeted at a single user.

---

## Components and Interfaces

### Backend Folder Structure

```
/backend
├── config/
│   ├── db.js               # Mongoose connection
│   └── cloudinary.js       # Cloudinary SDK init
├── controllers/
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── group.controller.js
│   ├── joinRequest.controller.js
│   ├── groupRequest.controller.js
│   ├── project.controller.js
│   ├── projectRequest.controller.js
│   ├── message.controller.js
│   ├── notification.controller.js
│   ├── feedback.controller.js
│   ├── attendance.controller.js
│   └── file.controller.js
├── middleware/
│   ├── verifyToken.js       # JWT access token validation
│   ├── authorizeRole.js     # Role-based access control
│   ├── upload.js            # Multer memoryStorage config
│   └── errorHandler.js      # Global error handler
├── models/                  # (see Data Models section)
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── group.routes.js
│   ├── joinRequest.routes.js
│   ├── groupRequest.routes.js
│   ├── project.routes.js
│   ├── projectRequest.routes.js
│   ├── message.routes.js
│   ├── notification.routes.js
│   ├── feedback.routes.js
│   ├── attendance.routes.js
│   └── file.routes.js
├── utils/
│   ├── generateTokens.js    # Sign access + refresh JWTs
│   ├── sendEmail.js         # Nodemailer wrapper
│   ├── uploadToCloudinary.js# Buffer → Cloudinary upload
│   └── roundRobin.js        # Supervisor assignment algorithm
└── server.js                # Express + Socket.io bootstrap
```

### Frontend Folder Structure

```
/frontend/src
├── app/
│   └── store.js             # Redux store + RTK Query setup
├── features/
│   ├── auth/                # authSlice, authApi
│   ├── users/               # usersApi
│   ├── groups/              # groupsApi
│   ├── joinRequests/        # joinRequestsApi
│   ├── groupRequests/       # groupRequestsApi
│   ├── projects/            # projectsApi
│   ├── projectRequests/     # projectRequestsApi
│   ├── messages/            # messagesApi
│   ├── notifications/       # notificationsApi, notificationsSlice
│   ├── feedback/            # feedbackApi
│   ├── attendance/          # attendanceApi
│   └── files/               # filesApi
├── pages/
│   ├── Auth/                # Login, Register, ForgotPassword, ResetPassword
│   ├── Admin/               # Dashboard, Teachers, Students, Groups,
│   │                        #   GroupRequests, ProjectRequests, SupervisorAssign
│   ├── Student/             # Dashboard, JoinRequests, GroupDetail,
│   │                        #   ProjectProposal, Files, Chat, Notifications
│   └── Teacher/             # Dashboard, Groups, Attendance, Feedback,
│                            #   Files, Chat, Notifications
├── components/
│   ├── common/              # Button, Modal, Table, Badge, Spinner, Toast
│   ├── charts/              # BarChart (Recharts wrappers)
│   ├── layout/              # Sidebar, BottomNav, TopBar
│   └── notifications/       # NotificationBell, NotificationItem
├── layouts/
│   ├── AdminLayout.jsx
│   ├── StudentLayout.jsx
│   └── TeacherLayout.jsx
├── hooks/
│   ├── useSocket.js         # Socket.io-client connection + room join
│   ├── useTheme.js          # Dark/light mode toggle + localStorage
│   └── useAuth.js           # Current user from Redux state
└── utils/
    ├── pdfExport.js         # jsPDF + html2canvas helpers
    └── formatDate.js        # date-fns wrappers
```

### Key API Endpoints

#### Auth
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login, receive tokens |
| POST | `/api/auth/refresh` | Public | Rotate refresh token |
| POST | `/api/auth/logout` | Auth | Clear refresh token |
| POST | `/api/auth/forgot-password` | Public | Send OTP email |
| POST | `/api/auth/verify-otp` | Public | Verify OTP |
| POST | `/api/auth/reset-password` | Public | Reset password |

#### Admin
| Method | Path | Access | Description |
|---|---|---|---|
| GET/POST/DELETE | `/api/users/teachers` | Admin | Teacher CRUD |
| GET/POST/DELETE | `/api/users/students` | Admin | Student CRUD |
| GET | `/api/groups` | Admin | List all groups |
| PATCH | `/api/groups/:id/supervisor` | Admin | Assign/remove supervisor |
| GET/PATCH | `/api/group-requests` | Admin | List + approve/reject |
| GET/PATCH | `/api/project-requests` | Admin | List + approve/reject |
| POST | `/api/groups/assign-supervisors` | Admin | Round-robin preview |
| POST | `/api/groups/confirm-supervisors` | Admin | Confirm assignment |

#### Student
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/join-requests` | Student | Send join request |
| PATCH | `/api/join-requests/:id` | Student | Accept/reject |
| POST | `/api/group-requests` | GroupAdmin | Submit group request |
| POST | `/api/project-requests` | GroupAdmin | Submit project proposal |
| POST | `/api/files` | Student | Upload file |
| GET | `/api/files/:groupId` | Student/Teacher | List group files |

#### Teacher
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/feedback` | Teacher | Submit feedback |
| GET | `/api/feedback/:groupId` | Teacher/Student | Get group feedback |
| POST | `/api/attendance` | Teacher | Submit attendance |
| GET | `/api/attendance/:groupId` | Teacher/Student | Get attendance records |
| PATCH | `/api/projects/:id/complete` | Teacher | Mark project complete |

#### Shared
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/messages/:groupId` | Auth | Last 50 messages |
| GET | `/api/notifications` | Auth | User notifications |
| PATCH | `/api/notifications/:id/read` | Auth | Mark as read |

### Socket.io Events

| Event | Direction | Payload | Description |
|---|---|---|---|
| `join_rooms` | Client → Server | `{ userId, groupId }` | Join personal + group rooms |
| `send_message` | Client → Server | `{ groupId, content }` | Send chat message |
| `new_message` | Server → Client | Message object | Broadcast to groupId room |
| `notification` | Server → Client | Notification object | Emit to userId room |
| `disconnect` | Client → Server | — | Auto-leave rooms |

---

## Data Models

### User

```js
{
  _id: ObjectId,
  name: String (required),
  email: String (required, unique),
  password: String (required, hashed),
  role: String (enum: ["admin", "student", "teacher"]),
  department: String,
  rollNumber: String (unique, sparse),   // students only
  mobileNumber: String,                  // teachers only
  marksheetUrl: String,                  // students only
  groupId: ObjectId (ref: "Group"),      // students only
  isGroupAdmin: Boolean (default: false),// students only
  assignedGroups: [ObjectId] (ref: "Group"), // teachers only
  isActive: Boolean (default: true),
  refreshToken: String,
  otpHash: String,
  otpExpiry: Date,
  otpVerified: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Group

```js
{
  _id: ObjectId,
  groupId: String (unique, e.g. "GRP-001"),
  groupName: String (e.g. "Group 001"),
  adminStudent: ObjectId (ref: "User"),
  members: [ObjectId] (ref: "User"),
  supervisor: ObjectId (ref: "User", nullable),
  project: ObjectId (ref: "Project", nullable),
  status: String (enum: ["forming", "active", "completed"], default: "forming"),
  createdAt: Date,
  updatedAt: Date
}
```

### JoinRequest

```js
{
  _id: ObjectId,
  sender: ObjectId (ref: "User"),
  receiver: ObjectId (ref: "User"),
  status: String (enum: ["pending", "accepted", "rejected"], default: "pending"),
  createdAt: Date,
  updatedAt: Date
}
```

### GroupRequest

```js
{
  _id: ObjectId,
  requestedBy: ObjectId (ref: "User"),
  members: [ObjectId] (ref: "User"),
  status: String (enum: ["pending", "approved", "rejected"], default: "pending"),
  createdAt: Date,
  updatedAt: Date
}
```

### Project

```js
{
  _id: ObjectId,
  title: String (required),
  description: String,
  techStack: [String],
  objectives: [String],
  group: ObjectId (ref: "Group"),
  supervisor: ObjectId (ref: "User"),
  status: String (enum: ["approved", "in_progress", "completed"], default: "approved"),
  isCompleted: Boolean (default: false),
  completedAt: Date,
  deadline: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### ProjectRequest

```js
{
  _id: ObjectId,
  group: ObjectId (ref: "Group"),
  submittedBy: ObjectId (ref: "User"),
  title: String (required),
  description: String,
  techStack: [String],
  objectives: [String],
  status: String (enum: ["pending", "approved", "rejected"], default: "pending"),
  adminComment: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Message

```js
{
  _id: ObjectId,
  groupId: ObjectId (ref: "Group"),
  senderId: ObjectId (ref: "User"),
  senderRole: String (enum: ["student", "teacher"]),
  content: String (required),
  createdAt: Date
}
```

### Notification

```js
{
  _id: ObjectId,
  userId: ObjectId (ref: "User"),
  title: String (required),
  message: String (required),
  type: String (enum: ["group_request", "project_request", "supervisor_assigned",
                        "feedback", "attendance", "file_uploaded", "general"]),
  isRead: Boolean (default: false),
  link: String,
  createdAt: Date
}
```

### Feedback

```js
{
  _id: ObjectId,
  teacher: ObjectId (ref: "User"),
  group: ObjectId (ref: "Group"),
  student: ObjectId (ref: "User", nullable),  // optional — individual feedback
  type: String (enum: ["positive", "negative", "general"]),
  message: String (required),
  isRead: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Attendance

```js
{
  _id: ObjectId,
  group: ObjectId (ref: "Group"),
  teacher: ObjectId (ref: "User"),
  date: Date (required),
  records: [{
    student: ObjectId (ref: "User"),
    status: String (enum: ["present", "absent", "leave"])
  }],
  createdAt: Date,
  updatedAt: Date
}
// Unique compound index: { group: 1, date: 1 }
```

### File

```js
{
  _id: ObjectId,
  group: ObjectId (ref: "Group"),
  uploadedBy: ObjectId (ref: "User"),
  category: String (enum: ["report", "document", "presentation", "code", "other"]),
  fileName: String (required),
  fileUrl: String (required),
  fileSize: Number,
  createdAt: Date
}
```

### Entity Relationship Overview

```mermaid
erDiagram
    User ||--o{ Group : "member of"
    User ||--o| Group : "adminStudent"
    User ||--o{ Group : "supervisor (teacher)"
    Group ||--o| Project : "has"
    Group ||--o{ Message : "has"
    Group ||--o{ Attendance : "has"
    Group ||--o{ File : "has"
    Group ||--o{ Feedback : "has"
    User ||--o{ JoinRequest : "sends/receives"
    User ||--o{ GroupRequest : "requests"
    User ||--o{ ProjectRequest : "submits"
    User ||--o{ Notification : "receives"
    User ||--o{ Feedback : "receives (optional)"
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Password is always stored as a bcrypt hash

*For any* password string submitted during registration or password reset, the value persisted to the database SHALL NOT equal the plaintext input, and `bcrypt.compare(plaintext, stored)` SHALL return `true`.

**Validates: Requirements 1.3, 3.5**

---

### Property 2: Missing required fields always produce a 422 response

*For any* registration request payload that omits at least one required field, the system SHALL return HTTP 422 and include the name of each missing or invalid field in the response body.

**Validates: Requirements 1.5**

---

### Property 3: Successful registration always sets isActive to true

*For any* valid registration payload (all required fields present, unique email), the created User document SHALL have `isActive === true`.

**Validates: Requirements 1.6**

---

### Property 4: Login issues tokens; logout invalidates them (session lifecycle)

*For any* registered user, after a successful login the response SHALL contain an `accessToken` and the `Set-Cookie` header SHALL include an `httpOnly` refresh token. After a subsequent logout, the `refreshToken` field on the User document SHALL be `null` or empty.

**Validates: Requirements 2.1, 2.3**

---

### Property 5: Refresh token rotation produces a new, distinct token

*For any* authenticated session, calling the refresh endpoint SHALL return a new `accessToken` that differs from the previous one, and the stored `refreshToken` in the database SHALL be updated to a new value (old token is no longer valid).

**Validates: Requirements 2.2**

---

### Property 6: Role-based access control rejects mismatched roles

*For any* user with role R attempting to access a route restricted to role R′ (where R ≠ R′), the system SHALL return HTTP 403 Forbidden.

**Validates: Requirements 2.6**

---

### Property 7: OTP generation stores a hashed value with a future expiry

*For any* registered user who triggers a forgot-password request, the User document SHALL have a non-null `otpHash` field and an `otpExpiry` that is approximately 10 minutes in the future (within a 5-second tolerance).

**Validates: Requirements 3.1**

---

### Property 8: Approved GroupRequest produces a correctly formatted group

*For any* approved GroupRequest, the resulting Group document SHALL have a `groupId` matching the pattern `/^GRP-\d{3}$/` and a `groupName` matching `/^Group \d{3}$/`.

**Validates: Requirements 7.1**

---

### Property 9: Round-robin distributes groups with maximum fairness

*For any* set of N unassigned groups and M active teachers (M > 0), the round-robin assignment SHALL produce a distribution where every teacher receives either `floor(N/M)` or `ceil(N/M)` groups — no teacher receives more than `ceil(N/M)`.

**Validates: Requirements 9.1**

---

### Property 10: Accepting a JoinRequest between ungrouped students creates a group

*For any* pair of students where neither belongs to a group, when the receiver accepts the sender's JoinRequest, a new Group document SHALL be created with the receiver as `adminStudent` and both students in the `members` array.

**Validates: Requirements 10.2**

---

### Property 11: Students with a group cannot send or accept JoinRequests

*For any* student who already has a non-null `groupId`, any attempt to send a new JoinRequest or accept an incoming JoinRequest SHALL be rejected with a 4xx error.

**Validates: Requirements 10.5**

---

### Property 12: File upload always produces a complete File record

*For any* successful file upload, the created File document SHALL contain non-null values for `category`, `fileUrl`, `fileName`, `fileSize`, `group`, and `uploadedBy`.

**Validates: Requirements 12.1**

---

### Property 13: Attendance submission for the same group+date is idempotent

*For any* group and date, submitting an attendance record twice SHALL result in exactly one Attendance document in the database (the second submission updates the existing record rather than inserting a duplicate).

**Validates: Requirements 14.3**

---

### Property 14: Every persisted Message contains all required fields

*For any* message sent through the system, the stored Message document SHALL contain non-null values for `groupId`, `senderId`, `senderRole`, `content`, and `createdAt`.

**Validates: Requirements 16.2**

---

### Property 15: Every persisted Notification contains all required fields

*For any* system event that triggers a notification, the stored Notification document SHALL contain non-null values for `userId`, `title`, `message`, `type`, `isRead`, and `createdAt`.

**Validates: Requirements 17.2**

---

### Property 16: Seed script execution is idempotent

*For any* number of consecutive seed script executions (≥ 2), the resulting document counts for users, groups, and related records SHALL be identical to the counts produced by a single execution.

**Validates: Requirements 20.3**

---

## Error Handling

### Backend

**Global Error Handler** (`middleware/errorHandler.js`):
- Catches all errors propagated via `next(err)` from controllers.
- Returns a standardised JSON shape: `{ success: false, message: string, errors?: array }`.
- Maps known error types to HTTP status codes:
  - `ValidationError` (Mongoose) → 422
  - `CastError` (invalid ObjectId) → 400
  - `MongoServerError code 11000` (duplicate key) → 409
  - `JsonWebTokenError` / `TokenExpiredError` → 401
  - Unhandled → 500
- In development, includes `stack` in the response for debugging.
- Morgan logs all requests in development mode.

**Controller-level guards**:
- All controllers use `express-validator` results checked at the top of each handler.
- Async controllers are wrapped in a `try/catch` that calls `next(err)`.
- Cloudinary upload failures propagate as 500 errors without creating a File record.

### Frontend

**RTK Query error handling**:
- A global `baseQuery` wrapper intercepts 401 responses, attempts a token refresh, and retries the original request once. If the refresh also fails, it dispatches a logout action.
- All mutation hooks expose an `error` object; components display a `React Hot Toast` error toast on failure.

**Loading states**:
- RTK Query `isLoading` / `isFetching` flags drive `Spinner` components on buttons and data tables.
- Framer Motion provides subtle skeleton animations during initial data loads.

**Unhandled errors**:
- A React `ErrorBoundary` component wraps each layout to catch render-time errors and display a fallback UI.

---

## Testing Strategy

### Overview

The testing strategy uses a dual approach: **property-based tests** for universal correctness guarantees and **example-based unit/integration tests** for specific scenarios, edge cases, and infrastructure wiring.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript, works with Jest/Vitest)

**Configuration**: Each property test runs a minimum of **100 iterations**.

**Tag format**: Each test file includes a comment:
```
// Feature: fyp-management-system, Property <N>: <property_text>
```

**Properties to implement** (one test per property):

| Property | Test File | fast-check Arbitraries |
|---|---|---|
| 1 — Password hashing | `auth.property.test.js` | `fc.string()` for passwords |
| 2 — Missing fields → 422 | `auth.property.test.js` | `fc.subarray(requiredFields)` |
| 3 — isActive on register | `auth.property.test.js` | `fc.record({ name, email, password })` |
| 4 — Session lifecycle | `auth.property.test.js` | `fc.record(userPayload)` |
| 5 — Refresh token rotation | `auth.property.test.js` | `fc.record(userPayload)` |
| 6 — RBAC enforcement | `auth.property.test.js` | `fc.constantFrom(roles)` × routes |
| 7 — OTP expiry | `auth.property.test.js` | `fc.record(userPayload)` |
| 8 — GroupRequest format | `group.property.test.js` | `fc.record(groupRequestPayload)` |
| 9 — Round-robin fairness | `roundRobin.property.test.js` | `fc.integer({ min:1 })` for N, M |
| 10 — JoinRequest creates group | `joinRequest.property.test.js` | `fc.record(studentPair)` |
| 11 — Grouped student blocked | `joinRequest.property.test.js` | `fc.record(groupedStudent)` |
| 12 — File record completeness | `file.property.test.js` | `fc.record(filePayload)` |
| 13 — Attendance idempotence | `attendance.property.test.js` | `fc.record(attendancePayload)` |
| 14 — Message completeness | `message.property.test.js` | `fc.record(messagePayload)` |
| 15 — Notification completeness | `notification.property.test.js` | `fc.record(eventPayload)` |
| 16 — Seed idempotence | `seed.property.test.js` | `fc.integer({ min:2, max:5 })` for run count |

### Unit and Integration Tests

**Framework**: Jest + Supertest (backend), Vitest + React Testing Library (frontend)

**Backend unit tests** focus on:
- `roundRobin.js` utility — specific distribution examples
- `generateTokens.js` — token shape and expiry
- Mongoose model validators — required fields, enum values, unique constraints
- `sendEmail.js` — mock Nodemailer, verify correct recipient and subject

**Backend integration tests** focus on:
- Auth flow end-to-end (register → login → refresh → logout)
- Admin CRUD for teachers and students
- GroupRequest approval creating a Group
- ProjectRequest approval creating a Project
- Supervisor assignment preview and confirm
- File upload with mocked Cloudinary
- Attendance upsert behaviour (unique index enforcement)

**Frontend tests** focus on:
- RTK Query cache invalidation after mutations
- Protected route redirects for unauthenticated users
- Theme toggle persisting to localStorage
- Notification badge count updating on new notification
- PDF export function producing a non-empty Blob

**Socket.io tests**:
- Room join/leave lifecycle
- Message broadcast to correct room
- Notification delivery to correct userId room
- Rejection of room join for non-members

### Test Environment

- MongoDB: `mongodb-memory-server` for in-memory test database
- Cloudinary: mocked with `jest.mock`
- Nodemailer: mocked transport
- Socket.io: `socket.io-mock` or in-process server with `socket.io-client`
