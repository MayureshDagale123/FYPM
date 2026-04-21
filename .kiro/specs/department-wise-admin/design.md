# Design Document — Department-Wise Admin

## Overview

This feature scopes every admin account to a single academic department. After the change, an admin can only see and act on students, teachers, groups, group requests, and project requests that belong to their own department. Alongside the scoping change, the project-proposal review workflow moves from admin to the assigned supervisor (teacher), a per-department sequential group-naming scheme replaces the global counter, a delete-group action is added, and several now-redundant UI filters are removed.

### Goals

- Each admin manages exactly one department; cross-department access returns 403.
- Group names are sequential per department (`Group 001`, `Group 002`, …) with no department-abbreviation suffix.
- Project proposals are reviewed by the group's supervisor, not the admin.
- Students can only discover and join peers from their own department.
- Notification routing is updated to match the new workflow.

### Non-Goals

- Multi-department admin accounts are not supported.
- Migrating existing data automatically is out of scope; backward-compatibility rules are defined but migration scripts are not part of this feature.
- Changes to the Socket.io room structure are not required.

---

## Architecture

The system follows a standard MERN layered architecture. This feature touches all four layers but introduces no new architectural patterns.

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend (React + Vite + RTK Query)                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ AdminLayout  │  │ TeacherLayout│  │ StudentLayout        │  │
│  │ (nav update) │  │ (nav update) │  │ (proposal lock)      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ adminApi.js  │  │ teacherApi.js│  │ studentApi.js        │  │
│  │ (new: delete │  │ (new: project│  │ (unchanged)          │  │
│  │  group)      │  │  proposals)  │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                          │ HTTPS / JWT
┌─────────────────────────────────────────────────────────────────┐
│  Backend (Express.js)                                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ verifyToken → authorizeRole → requireSameDept (new)      │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ user.ctrl    │  │ group.ctrl   │  │ projectRequest.ctrl  │  │
│  │ (dept filter)│  │ (dept filter,│  │ (supervisor routing) │  │
│  │              │  │  delete grp) │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐                            │
│  │ groupRequest │  │ joinRequest  │                            │
│  │ .ctrl        │  │ .ctrl        │                            │
│  │ (dept notify)│  │ (dept filter)│                            │
│  └──────────────┘  └──────────────┘                            │
└─────────────────────────────────────────────────────────────────┘
                          │ Mongoose
┌─────────────────────────────────────────────────────────────────┐
│  MongoDB                                                        │
│  User (department required for admin)                           │
│  Group (department, sequential per-dept naming)                 │
│  GroupRequest, ProjectRequest, Notification (unchanged schema)  │
└─────────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **Department stored on User, not JWT** — The JWT payload currently carries only `{ id, role }`. Rather than expanding the JWT (which would require re-issuing tokens on department change), the department is read from the database on every admin request via `req.user.id`. The `/api/auth/me` endpoint already returns `department`, so the frontend always has it after login.

2. **Department enforcement via middleware** — A new `requireSameDept` middleware reads `req.user.id`, fetches the admin's department from the DB, and attaches it to `req.adminDept`. All admin controllers then filter by `req.adminDept` instead of accepting a `department` query param from the client.

3. **Per-department group counter** — Instead of a separate counter collection, the approval handler counts `Group.countDocuments({ department: adminDept, isApproved: true })` at approval time. This is atomic enough for the expected load (no high-concurrency requirement stated).

4. **Supervisor-routed project proposals** — The `projectRequest.routes.js` PATCH handler is moved from `authorizeRole('admin')` to `authorizeRole('teacher')`. A new teacher-facing GET endpoint returns proposals for the teacher's assigned groups.

5. **Delete group as a new endpoint** — `DELETE /api/groups/:id` is added. It performs the same cascade cleanup as `deleteAllGroups` but scoped to a single group, with a department ownership check.

---

## Components and Interfaces

### Backend — New / Modified Files

#### `backend/middleware/requireSameDept.js` (NEW)

```js
// Middleware that reads the authenticated admin's department from the DB
// and attaches it to req.adminDept. Returns 403 if admin has no department.
const requireSameDept = async (req, res, next) => { ... }
```

Applied to all admin-only routes in `user.routes.js`, `group.routes.js`, `groupRequest.routes.js`, and `projectRequest.routes.js`.

#### `backend/utils/generateTokens.js` (UNCHANGED)

JWT payload stays `{ id, role }`. Department is fetched from DB by middleware.

#### `backend/controllers/auth.controller.js` (MODIFIED)

- `register`: Add validation — if `role === 'admin'`, `department` must be non-empty and must be one of the values in the `DEPARTMENTS` list (imported from a shared constant or hardcoded to match `frontend/src/utils/departments.js`).
- `login`: Add `department` to the returned user object.
- `getMe`: Already returns `department` — no change needed.

#### `backend/controllers/user.controller.js` (MODIFIED)

- `getStudents`: Remove the `department` query-param filter; replace with `filter.department = req.adminDept` (set by middleware).
- `getTeachers`: Same — replace query-param department filter with `req.adminDept`.
- `createTeacher`: No change to logic; the teacher's department is provided in the request body (admin creates teachers for their own dept).
- `createStudent`: No change to logic.
- `deleteTeacher`, `deleteStudent`, `deleteAllStudents`: Add department ownership check — verify the target resource belongs to `req.adminDept` before proceeding; return 403 otherwise.

#### `backend/controllers/group.controller.js` (MODIFIED)

- `getGroups`: Add `filter.department = req.adminDept`.
- `getDashboardStats`: Scope all counts to `req.adminDept`.
- `assignSupervisor`: Add department ownership check on the group.
- `removeMembers`: Add department ownership check on the group.
- `deleteAllGroups`: Scope deletion to `req.adminDept` (rename semantics: "delete all groups in my department").
- `previewSupervisorAssignment` / `confirmSupervisorAssignment`: Scope to `req.adminDept`.
- **NEW `deleteGroup`**: `DELETE /api/groups/:id` — cascade delete a single group with department ownership check.

#### `backend/controllers/groupRequest.controller.js` (MODIFIED)

- `getGroupRequests`: Add filter — only return requests where `requestedBy.department === req.adminDept`. Requires a join/populate + filter or a lookup via the student's department.
- `handleGroupRequest` (approve path):
  - Replace `Group.countDocuments()` with `Group.countDocuments({ department: adminDept, isApproved: true })`.
  - Remove `getDeptAbbr` suffix from `groupName` — format is `Group ${padded}` only.
  - Add department ownership check before processing.
- `submitGroupRequest` (student): Replace "notify all admins" with "notify only the admin whose department matches the student's department".

#### `backend/controllers/projectRequest.controller.js` (MODIFIED)

- `getProjectRequests`: Change from admin-only to teacher-only; filter by groups where `supervisor === req.user.id`.
- `handleProjectRequest`: Change from admin-only to teacher-only; add ownership check (teacher must be the supervisor of the group).
- `submitProjectRequest`: Replace "notify all admins" with "notify the group's supervisor". Add guard: if `group.supervisor === null`, return 400 with message "A supervisor must be assigned to your group before submitting a project proposal."

#### `backend/routes/projectRequest.routes.js` (MODIFIED)

```js
// Before:
router.get('/', verifyToken, authorizeRole('admin'), getProjectRequests);
router.patch('/:id', verifyToken, authorizeRole('admin'), handleProjectRequest);

// After:
router.get('/', verifyToken, authorizeRole('teacher'), getProjectRequests);
router.patch('/:id', verifyToken, authorizeRole('teacher'), handleProjectRequest);
```

#### `backend/routes/group.routes.js` (MODIFIED)

Add new route:
```js
router.delete('/:id', authorizeRole('admin'), deleteGroup);
```

#### `backend/controllers/joinRequest.controller.js` (MODIFIED)

- `getStudentsWithoutGroup`: Add `filter.department = requestingStudent.department`. If the requesting student has no department, return `[]`.
- `sendJoinRequest`: Add cross-department check — if `sender.department !== recipient.department`, return 400 with "You can only send join requests to students in your own department."

---

### Frontend — New / Modified Files

#### `frontend/src/layouts/AdminLayout.jsx` (MODIFIED)

Remove `{ to: '/admin/project-requests', label: 'Project Requests', icon: MdFolderOpen }` from `navItems`.

#### `frontend/src/layouts/TeacherLayout.jsx` (MODIFIED)

Add `{ to: '/teacher/project-proposals', label: 'Project Proposals', icon: MdFolderOpen }` to `navItems` (after Groups, before Attendance).

#### `frontend/src/App.jsx` (MODIFIED)

- Remove `<Route path="project-requests" element={<ProjectRequests />} />` from admin routes.
- Add `<Route path="project-proposals" element={<TeacherProjectProposals />} />` to teacher routes.

#### `frontend/src/pages/Auth/Register.jsx` (MODIFIED)

When `role === 'admin'` is selected, render a `<select>` populated from `DEPARTMENTS` for the `department` field. Add client-side validation: if role is admin and department is empty, show error and block submission.

#### `frontend/src/pages/Admin/Students.jsx` (MODIFIED)

Remove the department `<select>` filter. Remove the `department` state variable and the `localStorage.getItem('admin_students_dept')` persistence. Keep the search input and the group-status filter.

#### `frontend/src/pages/Admin/Teachers.jsx` (MODIFIED)

Remove the department `<select>` filter. Remove the `department` state variable and the `localStorage.getItem('admin_teachers_dept')` persistence. Keep the search input.

#### `frontend/src/pages/Admin/Groups.jsx` (MODIFIED)

- Remove any department filter if one is added in the future (currently none exists — no change needed for filters).
- Add a "Delete Group" button per row in the table.
- Add a `DeleteGroupModal` confirmation component.
- Wire up a new `useDeleteGroupMutation` RTK Query mutation.

#### `frontend/src/pages/Student/JoinRequests.jsx` (MODIFIED)

Remove the `deptFilter` state, the `<select>` department filter element, and the `allDepts` computation. The available students list is already department-scoped by the backend.

#### `frontend/src/pages/Student/ProjectProposal.jsx` (MODIFIED)

Add a guard: if `group.supervisor === null`, display a locked state with the message "A supervisor must be assigned to your group before submitting a project proposal." Disable the form. When `supervisor` becomes non-null (via RTK Query cache invalidation triggered by a `profile_updated` or `supervisor_assigned` socket event), the form unlocks automatically.

#### `frontend/src/pages/Teacher/ProjectProposals.jsx` (NEW)

New page for teachers to review pending project proposals. Mirrors the existing `Admin/ProjectRequests.jsx` but calls teacher-scoped endpoints. Includes approve/reject actions with optional comment modal.

#### `frontend/src/features/admin/adminApi.js` (MODIFIED)

- Remove `getProjectRequests` and `handleProjectRequest` endpoints (or keep them but they will no longer be used by admin pages).
- Add `deleteGroup` mutation: `DELETE /api/groups/:id`.

#### `frontend/src/features/teacher/teacherApi.js` (MODIFIED)

Add:
- `getProjectProposals`: `GET /api/project-requests` (teacher-scoped).
- `handleProjectProposal`: `PATCH /api/project-requests/:id` (teacher-scoped).

---

## Data Models

### `User` Model — Changes

The `department` field already exists as optional. The only change is enforcement at the application layer:

```js
// No schema change needed.
// Enforcement is in auth.controller.js register():
if (role === 'admin' && (!department || !DEPARTMENTS.includes(department))) {
  return res.status(422).json({ ... });
}
```

**Rationale**: Making `department` conditionally required at the Mongoose schema level (using a custom validator) is possible but adds complexity. Since the validation is already done in the controller for other fields, keeping it there is consistent.

### `Group` Model — Changes

No schema changes. The `department` field already exists (`{ type: String, trim: true, default: '' }`).

The naming logic changes:

| Before | After |
|--------|-------|
| `Group.countDocuments()` (global) | `Group.countDocuments({ department: adminDept, isApproved: true })` |
| `groupName = deptAbbr ? \`Group ${padded} ${deptAbbr}\` : \`Group ${padded}\`` | `groupName = \`Group ${padded}\`` (always, no suffix) |
| `groupId = \`GRP-${padded}\`` (global counter) | `groupId = \`GRP-${padded}\`` (per-dept counter) |

**Note on `groupId` uniqueness**: Since `groupId` is a unique index and two departments could both produce `GRP-001`, the `groupId` field must be made department-scoped. Two options:

- **Option A (recommended)**: Prefix with department abbreviation: `GRP-IT-001`, `GRP-CM-001`. This preserves uniqueness without a schema change.
- **Option B**: Remove the unique index on `groupId` and rely on `(department, groupId)` composite uniqueness.

**Decision**: Use Option A. The `groupId` field becomes `GRP-<DEPT_ABBR>-<NNN>` (e.g., `GRP-IT-001`). The `groupName` remains `Group 001` (no suffix). This keeps the display name clean while keeping the internal ID unique and traceable.

### `GroupRequest` Model — No Changes

### `ProjectRequest` Model — No Changes

The `adminComment` field is reused for supervisor rejection comments (the field name is a legacy artifact but the semantics are the same).

### `Notification` Model — No Changes

The existing `type` enum values cover all new notification types. The `member_removed` type is reused for group-deleted notifications (or `general` can be used — see Notification Routing section).

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Admin department scoping — students

*For any* admin user with department D, calling `GET /api/users/students` should return only students where `student.department === D`. No student from any other department should appear in the result.

**Validates: Requirements 1.4**

---

### Property 2: Admin department scoping — teachers

*For any* admin user with department D, calling `GET /api/users/teachers` should return only teachers where `teacher.department === D`. No teacher from any other department should appear in the result.

**Validates: Requirements 1.5**

---

### Property 3: Admin department scoping — groups and group requests

*For any* admin user with department D, calling `GET /api/groups` should return only groups where `group.department === D`, and calling `GET /api/group-requests` should return only requests where the submitting student's department is D.

**Validates: Requirements 1.6, 1.7**

---

### Property 4: Cross-department action enforcement

*For any* admin with department D and any resource (group, student, teacher, group request) with department D' where D ≠ D', any mutating action (approve, reject, delete, assign supervisor) on that resource should return HTTP 403 Forbidden.

**Validates: Requirements 1.9, 5.7**

---

### Property 5: Per-department sequential group naming

*For any* department D with N previously approved groups, when the next group request in department D is approved, the resulting group should have `groupName === "Group <(N+1) padded to 3 digits>"` and `groupId === "GRP-<DEPT_ABBR>-<(N+1) padded to 3 digits>"`. The group name should match `/^Group \d{3}$/` exactly (no department suffix).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

---

### Property 6: Admin registration department validation

*For any* registration payload with `role === 'admin'` and a `department` value that is either empty, null, or not in the defined DEPARTMENTS list, the registration endpoint should return HTTP 422 and the user should NOT be created.

**Validates: Requirements 1.1, 1.2, 9.2**

---

### Property 7: Admin department round-trip

*For any* valid department D from the DEPARTMENTS list, registering an admin with department D and then calling `/api/auth/me` should return a user object where `user.department === D`.

**Validates: Requirements 9.3, 1.3**

---

### Property 8: Project proposal routing to supervisor

*For any* group G with assigned supervisor S, when the Group_Admin submits a project proposal, a `Notification` document should be created with `userId === S._id`. No `Notification` document should be created with `userId` equal to any admin's `_id`.

**Validates: Requirements 3.1, 3.2, 3.3, 15.1, 15.3**

---

### Property 9: Supervisor-only project proposal access

*For any* teacher T, calling `GET /api/project-requests` should return only proposals for groups where `group.supervisor === T._id`. Proposals for groups supervised by other teachers should not appear.

**Validates: Requirements 3.4, 8.2**

---

### Property 10: Supervisor prerequisite for proposal submission

*For any* group G where `G.supervisor === null`, a POST to `/api/project-requests` by the Group_Admin should return HTTP 400 with the message "A supervisor must be assigned to your group before submitting a project proposal."

**Validates: Requirements 4.1**

---

### Property 11: Group deletion cascade

*For any* group G with associated documents (GroupRequest, ProjectRequest, Project, JoinRequest, Message, Attendance, Feedback, File, DailyDiary), after `DELETE /api/groups/:id` completes successfully, no associated documents referencing G's `_id` should remain in the database, all former members should have `groupId === null` and `isGroupAdmin === false`, and if G had a supervisor S, G's `_id` should not appear in `S.assignedGroups`.

**Validates: Requirements 5.3, 5.4, 5.5**

---

### Property 12: Group deletion member notifications

*For any* group G with N members, after `DELETE /api/groups/:id` completes successfully, exactly N `Notification` documents should be created — one for each former member — with title "Group Deleted". No notification should be created for the supervisor or any admin.

**Validates: Requirements 5.6, 13.1, 13.4**

---

### Property 13: Department-scoped student discovery

*For any* student S with department D, calling `GET /api/join-requests/available-students` should return only students where `student.department === D`. If S has no department, the result should be an empty list.

**Validates: Requirements 6.1, 10.3**

---

### Property 14: Cross-department join request rejection

*For any* two students S1 (department D1) and S2 (department D2) where D1 ≠ D2, a POST to `/api/join-requests` from S1 targeting S2 should return HTTP 400 with the message "You can only send join requests to students in your own department."

**Validates: Requirements 6.3**

---

### Property 15: Group request notification routing

*For any* group request submitted by a student with department D, a `Notification` document should be created for the admin whose `department === D`. No `Notification` document should be created for admins with any other department.

**Validates: Requirements 12.1, 12.2, 12.3**

---

### Property 16: Supervisor assignment notifications

*For any* group G with members M (|M| = N) and a newly assigned supervisor S, the supervisor assignment action should create exactly N+1 `Notification` documents: one for each member in M (title "Supervisor Assigned") and one for S (title "Group Assigned").

**Validates: Requirements 14.1, 14.3**

---

### Property 17: Notification persistence

*For any* workflow event that triggers a notification (group request submitted, group request approved/rejected, supervisor assigned, project proposal submitted, project proposal approved/rejected, group deleted), the resulting `Notification` document should be retrievable via `GET /api/notifications` for the intended recipient and should contain the correct `userId`, `title`, `message`, and `type` fields.

**Validates: Requirements 19.1, 19.2, 19.4**

---

## Error Handling

### New Error Cases

| Scenario | HTTP Status | Message |
|----------|-------------|---------|
| Admin registers without department | 422 | "department is required for admin accounts" |
| Admin registers with invalid department | 422 | "Invalid department" |
| Admin accesses resource from different department | 403 | "Forbidden: resource belongs to a different department" |
| Admin has no department set (legacy account) | 403 | "Forbidden: your account has no department assigned" |
| Project proposal submitted without supervisor | 400 | "A supervisor must be assigned to your group before submitting a project proposal." |
| Student sends join request to different-department student | 400 | "You can only send join requests to students in your own department." |
| Delete group — group not found | 404 | "Group not found" |
| Delete group — department mismatch | 403 | "Forbidden: resource belongs to a different department" |
| Teacher tries to handle proposal for group they don't supervise | 403 | "Forbidden: you are not the supervisor of this group" |

### Existing Error Cases (Unchanged)

- 401 for missing/invalid JWT
- 403 for wrong role (authorizeRole middleware)
- 404 for missing resources
- 422 for validation failures

### Error Propagation

All new errors follow the existing pattern: throw an error with `error.statusCode` set, or return early with `res.status(N).json({ success: false, message: '...' })`. The global `errorHandler` middleware in `backend/middleware/errorHandler.js` handles uncaught errors.

---

## Testing Strategy

### Unit Tests

Focus on pure logic functions and controller behavior with mocked DB calls:

- `auth.controller.register` — admin department validation (valid dept, empty dept, invalid dept string)
- `groupRequest.controller.handleGroupRequest` (approve) — per-department counter logic, group name format
- `projectRequest.controller.submitProjectRequest` — supervisor guard, notification routing
- `projectRequest.controller.handleProjectRequest` — teacher ownership check
- `joinRequest.controller.getStudentsWithoutGroup` — department filter
- `joinRequest.controller.sendJoinRequest` — cross-department rejection
- `group.controller.deleteGroup` — cascade cleanup, department check
- `requireSameDept` middleware — attaches `req.adminDept`, returns 403 for no-dept admin

### Property-Based Tests

Use [fast-check](https://github.com/dubzzz/fast-check) (JavaScript PBT library). Each property test runs a minimum of 100 iterations.

**Tag format**: `// Feature: department-wise-admin, Property N: <property_text>`

**Property 1 — Admin department scoping (students)**
```
// Feature: department-wise-admin, Property 1: admin sees only own-dept students
fc.assert(fc.asyncProperty(
  fc.constantFrom(...DEPARTMENTS),
  fc.array(studentArb, { minLength: 0, maxLength: 20 }),
  async (adminDept, students) => {
    // seed DB with students across random departments
    // call getStudents with req.adminDept = adminDept
    // assert all returned students have department === adminDept
  }
), { numRuns: 100 });
```

**Property 5 — Per-department sequential group naming**
```
// Feature: department-wise-admin, Property 5: group naming is sequential per dept
fc.assert(fc.asyncProperty(
  fc.constantFrom(...DEPARTMENTS),
  fc.integer({ min: 0, max: 50 }),
  async (dept, existingCount) => {
    // seed DB with existingCount approved groups in dept
    // approve a new group request in dept
    // assert groupName === `Group ${String(existingCount + 1).padStart(3, '0')}`
    // assert groupName matches /^Group \d{3}$/
  }
), { numRuns: 100 });
```

**Property 6 — Admin registration department validation**
```
// Feature: department-wise-admin, Property 6: invalid dept rejected at registration
fc.assert(fc.asyncProperty(
  fc.string().filter(s => !DEPARTMENTS.includes(s)),
  async (invalidDept) => {
    const res = await registerAdmin({ department: invalidDept });
    return res.status === 422;
  }
), { numRuns: 100 });
```

**Property 8 — Project proposal routing to supervisor**
```
// Feature: department-wise-admin, Property 8: proposal notifies supervisor not admin
fc.assert(fc.asyncProperty(
  groupWithSupervisorArb,
  async (group) => {
    await submitProposal(group.adminStudent);
    const supervisorNotifs = await Notification.find({ userId: group.supervisor });
    const adminNotifs = await Notification.find({ userId: { $in: adminIds }, type: 'project_request' });
    return supervisorNotifs.length >= 1 && adminNotifs.length === 0;
  }
), { numRuns: 100 });
```

**Property 10 — Supervisor prerequisite**
```
// Feature: department-wise-admin, Property 10: no supervisor → 400 on proposal submit
fc.assert(fc.asyncProperty(
  groupWithoutSupervisorArb,
  async (group) => {
    const res = await submitProposal(group.adminStudent);
    return res.status === 400 &&
      res.body.message === 'A supervisor must be assigned to your group before submitting a project proposal.';
  }
), { numRuns: 100 });
```

**Property 11 — Group deletion cascade**
```
// Feature: department-wise-admin, Property 11: delete group removes all associated data
fc.assert(fc.asyncProperty(
  groupWithDataArb,
  async (group) => {
    await deleteGroup(group._id, adminWithSameDept);
    const remaining = await countAssociatedDocs(group._id);
    const members = await User.find({ _id: { $in: group.memberIds } });
    return remaining === 0 &&
      members.every(m => m.groupId === null && m.isGroupAdmin === false);
  }
), { numRuns: 100 });
```

**Property 13 — Department-scoped student discovery**
```
// Feature: department-wise-admin, Property 13: available students scoped to own dept
fc.assert(fc.asyncProperty(
  fc.constantFrom(...DEPARTMENTS),
  fc.array(studentArb, { minLength: 0, maxLength: 30 }),
  async (studentDept, allStudents) => {
    const res = await getAvailableStudents(studentWithDept(studentDept));
    return res.students.every(s => s.department === studentDept);
  }
), { numRuns: 100 });
```

**Property 14 — Cross-department join request rejection**
```
// Feature: department-wise-admin, Property 14: cross-dept join request rejected
fc.assert(fc.asyncProperty(
  fc.tuple(fc.constantFrom(...DEPARTMENTS), fc.constantFrom(...DEPARTMENTS))
    .filter(([d1, d2]) => d1 !== d2),
  async ([dept1, dept2]) => {
    const res = await sendJoinRequest(studentInDept(dept1), studentInDept(dept2));
    return res.status === 400 &&
      res.body.message === 'You can only send join requests to students in your own department.';
  }
), { numRuns: 100 });
```

### Integration Tests

- Concurrent group approval from two different department admins — verify independent counters.
- Socket.io notification delivery — verify `notification` event is emitted to the correct userId room.
- End-to-end: register admin with dept → login → fetch students → verify scoping.

### Smoke Tests

- Admin account with no department cannot access any scoped endpoint (returns 403).
- Existing groups with empty department do not appear in any admin's group list.
