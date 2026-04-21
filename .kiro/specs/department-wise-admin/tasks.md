# Implementation Plan: Department-Wise Admin

## Overview

Scope every admin account to a single department. Implement the `requireSameDept` middleware, update all admin controllers to filter by department, redirect project proposals to the assigned supervisor, add per-department sequential group naming, add a delete-group endpoint with cascade cleanup, and update the frontend to remove redundant filters and add the teacher project-proposals page.

Backend changes are ordered before frontend changes. Foundational pieces (middleware, model validation) come before the features that depend on them.

---

## Tasks

- [x] 1. Create `requireSameDept` middleware
  - Create `backend/middleware/requireSameDept.js`
  - Fetch the authenticated admin's `department` from `User.findById(req.user.id)` and attach it to `req.adminDept`
  - If the admin has no department (empty string or null), return `403` with message `"Forbidden: your account has no department assigned"`
  - Export the middleware and add it to `backend/middleware/` alongside `authorizeRole.js`
  - _Requirements: 1.9, 10.1_

- [x] 2. Backend auth — admin registration department validation and login response
  - [x] 2.1 Add department validation to `register` in `backend/controllers/auth.controller.js`
    - Import `DEPARTMENTS` list (hardcode matching `frontend/src/utils/departments.js` values, or read from a shared constant)
    - When `role === 'admin'`, validate that `department` is non-empty and is one of the defined department names; return `422` with `"department is required for admin accounts"` or `"Invalid department"` otherwise
    - _Requirements: 1.1, 1.2, 9.2, 9.4_
  - [x] 2.2 Add `department` to the `login` response user object in `backend/controllers/auth.controller.js`
    - In the `login` handler, add `department: user.department` to the returned user object (alongside `id`, `name`, `email`, `role`, etc.)
    - _Requirements: 1.3, 9.3_
  - [ ]* 2.3 Write property test for admin registration department validation
    - **Property 6: Admin registration department validation**
    - **Validates: Requirements 1.1, 1.2, 9.2**

- [x] 3. Backend user controller — department-scoped student and teacher queries
  - [x] 3.1 Apply `requireSameDept` middleware to all admin user routes in `backend/routes/user.routes.js`
    - Import and add `requireSameDept` after `authorizeRole('admin')` in the `router.use(...)` chain
    - _Requirements: 1.4, 1.5_
  - [x] 3.2 Scope `getStudents` to `req.adminDept` in `backend/controllers/user.controller.js`
    - Replace the `if (department) filter.department = ...` query-param branch with `filter.department = req.adminDept` (always applied, no query-param override)
    - _Requirements: 1.4_
  - [x] 3.3 Scope `getTeachers` to `req.adminDept` in `backend/controllers/user.controller.js`
    - Replace the `if (department) filter.department = ...` query-param branch with `filter.department = req.adminDept`
    - _Requirements: 1.5_
  - [x] 3.4 Add department ownership check to `deleteTeacher` and `deleteStudent` in `backend/controllers/user.controller.js`
    - Before deleting, verify `target.department === req.adminDept`; return `403` with `"Forbidden: resource belongs to a different department"` if not
    - _Requirements: 1.9_
  - [ ]* 3.5 Write property tests for admin department scoping — students and teachers
    - **Property 1: Admin department scoping — students**
    - **Property 2: Admin department scoping — teachers**
    - **Validates: Requirements 1.4, 1.5**

- [x] 4. Backend group controller — department-scoped queries and new `deleteGroup` endpoint
  - [x] 4.1 Apply `requireSameDept` middleware to admin group routes in `backend/routes/group.routes.js`
    - Import and add `requireSameDept` to the admin-only routes: `GET /`, `GET /stats`, `POST /assign-supervisors`, `POST /confirm-supervisors`, `DELETE /all`, `PATCH /:id/supervisor`, `PATCH /:id/remove-members`
    - _Requirements: 1.6, 1.9_
  - [x] 4.2 Scope `getGroups` to `req.adminDept` in `backend/controllers/group.controller.js`
    - Add `filter.department = req.adminDept` to the query filter
    - Scope the stats counts (`total`, `active`, `withoutSupervisor`) to `{ department: req.adminDept }` as well
    - _Requirements: 1.6, 1.10_
  - [x] 4.3 Scope `getDashboardStats` to `req.adminDept` in `backend/controllers/group.controller.js`
    - Add `{ department: req.adminDept }` filter to `Group.countDocuments()` and `Project.countDocuments()` (via group join)
    - Add `{ department: req.adminDept }` filter to `User.countDocuments({ role: 'student' })` and `User.countDocuments({ role: 'teacher' })`
    - _Requirements: 1.10_
  - [x] 4.4 Add department ownership check to `assignSupervisor` and `removeMembers` in `backend/controllers/group.controller.js`
    - After fetching the group, verify `group.department === req.adminDept`; return `403` if not
    - _Requirements: 1.9_
  - [x] 4.5 Scope `deleteAllGroups` to `req.adminDept` in `backend/controllers/group.controller.js`
    - Change `Group.deleteMany({})` to `Group.deleteMany({ department: req.adminDept })`
    - Scope all cascade deletes (GroupRequest, ProjectRequest, Project, JoinRequest) to only documents linked to those groups
    - Reset only students and teachers whose groups were in `req.adminDept`
    - _Requirements: 1.6_
  - [x] 4.6 Scope `previewSupervisorAssignment` and `confirmSupervisorAssignment` to `req.adminDept`
    - In `previewSupervisorAssignment`, add `{ department: req.adminDept }` to the `Group.find({ supervisor: null, isApproved: true })` query
    - In `confirmSupervisorAssignment`, add a department ownership check before processing each assignment
    - _Requirements: 1.6, 1.9_
  - [x] 4.7 Implement `deleteGroup` in `backend/controllers/group.controller.js`
    - Create a new exported function `deleteGroup` for `DELETE /api/groups/:id`
    - Fetch the group; return `404` if not found
    - Check `group.department === req.adminDept`; return `403` if not
    - Cascade delete: `GroupRequest`, `ProjectRequest`, `Project`, `JoinRequest`, `Message`, `Attendance`, `Feedback`, `File`, `DailyDiary` records linked to `group._id`
    - Reset `groupId: null` and `isGroupAdmin: false` on all member `User` documents
    - Remove `group._id` from the supervisor's `assignedGroups` array if a supervisor is assigned
    - Send a `"Group Deleted"` notification to each former member via `createNotification`
    - Emit `profile_updated` socket event to each former member's room
    - _Requirements: 5.1, 5.3, 5.4, 5.5, 5.6, 5.7, 13.1, 13.2, 13.4_
  - [x] 4.8 Register `deleteGroup` route in `backend/routes/group.routes.js`
    - Add `router.delete('/:id', requireSameDept, deleteGroup)` (after the `DELETE /all` route to avoid conflicts)
    - Import `deleteGroup` from the controller
    - _Requirements: 5.1, 5.7_
  - [ ]* 4.9 Write property tests for group deletion cascade and member notifications
    - **Property 11: Group deletion cascade**
    - **Property 12: Group deletion member notifications**
    - **Validates: Requirements 5.3, 5.4, 5.5, 5.6, 13.1, 13.4**
  - [ ]* 4.10 Write property tests for admin department scoping — groups
    - **Property 3: Admin department scoping — groups and group requests**
    - **Property 4: Cross-department action enforcement**
    - **Validates: Requirements 1.6, 1.7, 1.9, 5.7**

- [x] 5. Backend groupRequest controller — department-scoped query and per-dept sequential naming
  - [x] 5.1 Apply `requireSameDept` middleware to admin group-request routes in `backend/routes/groupRequest.routes.js`
    - Import and add `requireSameDept` to `GET /` and `PATCH /:id` admin routes
    - _Requirements: 1.7_
  - [x] 5.2 Scope `getGroupRequests` to `req.adminDept` in `backend/controllers/groupRequest.controller.js`
    - After populating `requestedBy`, filter results to only include requests where `requestedBy.department === req.adminDept`
    - Alternatively, use a two-step query: find student IDs in `req.adminDept`, then query `GroupRequest` with `requestedBy: { $in: studentIds }`
    - _Requirements: 1.7_
  - [x] 5.3 Update `handleGroupRequest` (approve path) for per-department sequential naming
    - Replace `Group.countDocuments()` with `Group.countDocuments({ department: adminDept, isApproved: true })` where `adminDept = req.adminDept`
    - Change `groupName` format from `Group ${padded} ${deptAbbr}` to `Group ${padded}` (no suffix)
    - Change `groupId` format to `GRP-${getDeptAbbr(adminDept)}-${padded}` (e.g., `GRP-IT-001`) to maintain uniqueness across departments
    - Add department ownership check: verify `request.requestedBy.department === req.adminDept`; return `403` if not
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 1.9_
  - [x] 5.4 Update `submitGroupRequest` to notify only the matching-department admin
    - Replace `User.find({ role: 'admin' })` with `User.find({ role: 'admin', department: student.department })`
    - _Requirements: 12.1, 12.2, 12.3_
  - [ ] 5.5 Write property tests for per-department sequential group naming and notification routing
    - **Property 5: Per-department sequential group naming**
    - **Property 15: Group request notification routing**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 12.1, 12.2, 12.3**

- [x] 6. Backend projectRequest controller — supervisor routing and teacher-only access
  - [x] 6.1 Add supervisor prerequisite guard to `submitProjectRequest` in `backend/controllers/projectRequest.controller.js`
    - After fetching the group, check `if (!group.supervisor)` and return `400` with message `"A supervisor must be assigned to your group before submitting a project proposal."`
    - _Requirements: 4.1_
  - [x] 6.2 Update `submitProjectRequest` to notify the supervisor instead of all admins
    - Replace the `User.find({ role: 'admin' })` loop with a single `createNotification` call to `group.supervisor`
    - Notification title: `"New Project Proposal"`, message: `"${group.groupName} submitted a project proposal: '${title}'."`
    - If `group.supervisor` is null (already guarded above), this branch is unreachable
    - _Requirements: 3.1, 3.2, 3.3, 15.1, 15.2, 15.3_
  - [x] 6.3 Update `getProjectRequests` to be teacher-scoped
    - Change the query from `ProjectRequest.find({ status })` to `ProjectRequest.find({ status }).populate('groupId')` then filter where `groupId.supervisor === req.user.id`
    - Or use a direct query: find groups where `supervisor === req.user.id`, then query `ProjectRequest.find({ groupId: { $in: groupIds }, status })`
    - _Requirements: 3.4, 8.2_
  - [x] 6.4 Update `handleProjectRequest` to be teacher-scoped with ownership check
    - After fetching the request and populating `groupId`, verify `String(request.groupId.supervisor) === String(req.user.id)`; return `403` with `"Forbidden: you are not the supervisor of this group"` if not
    - _Requirements: 3.5, 3.6, 8.3, 8.4_
  - [ ]* 6.5 Write property tests for project proposal routing and supervisor prerequisite
    - **Property 8: Project proposal routing to supervisor**
    - **Property 9: Supervisor-only project proposal access**
    - **Property 10: Supervisor prerequisite for proposal submission**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 4.1, 15.1, 15.3**

- [x] 7. Backend routes — update projectRequest routes to teacher role
  - Modify `backend/routes/projectRequest.routes.js`
  - Change `authorizeRole('admin')` to `authorizeRole('teacher')` for `GET /` and `PATCH /:id`
  - _Requirements: 3.7, 8.2, 8.3_

- [x] 8. Backend joinRequest controller — department-scoped student list and cross-dept rejection
  - [x] 8.1 Scope `getStudentsWithoutGroup` to the requesting student's department
    - Fetch the requesting student from DB: `const student = await User.findById(req.user.id)`
    - If `!student.department`, return `{ success: true, students: [] }`
    - Add `department: student.department` to the `User.find(...)` filter
    - _Requirements: 6.1, 10.3_
  - [x] 8.2 Add cross-department check to `sendJoinRequest`
    - After fetching `sender` and `recipient`, check `if (sender.department !== recipient.department)` and return `400` with `"You can only send join requests to students in your own department."`
    - _Requirements: 6.3_
  - [ ]* 8.3 Write property tests for department-scoped student discovery and cross-dept rejection
    - **Property 13: Department-scoped student discovery**
    - **Property 14: Cross-department join request rejection**
    - **Validates: Requirements 6.1, 6.3, 10.3**

- [x] 9. Checkpoint — Ensure all backend tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Frontend auth — add department selector for admin role on Register page
  - Modify `frontend/src/pages/Auth/Register.jsx`
  - The admin section already renders a department `<select>` but it is not `required`; add `required` to the `<select>` element in the admin block
  - Add client-side validation in `handleSubmit`: if `form.role === 'admin' && !form.department`, call `toast.error('Department is required for admin accounts')` and `return`
  - _Requirements: 9.1, 9.2_

- [x] 11. Frontend admin layout — remove "Project Requests" nav item
  - Modify `frontend/src/layouts/AdminLayout.jsx`
  - Remove the `{ to: '/admin/project-requests', label: 'Project Requests', icon: MdFolderOpen }` entry from the `navItems` array
  - _Requirements: 3.7, 3.8_

- [x] 12. Frontend teacher layout — add "Project Proposals" nav item
  - Modify `frontend/src/layouts/TeacherLayout.jsx`
  - Add `{ to: '/teacher/project-proposals', label: 'Project Proposals', icon: MdFolderOpen }` to `navItems` after the Groups entry and before Attendance
  - Import `MdFolderOpen` from `react-icons/md` (already imported in AdminLayout; add to TeacherLayout imports)
  - _Requirements: 8.1_

- [x] 13. Frontend Admin/Students page — remove department filter
  - Modify `frontend/src/pages/Admin/Students.jsx`
  - Remove the `department` state variable and its `localStorage.getItem('admin_students_dept')` initializer
  - Remove the department `<select>` element from the filters row
  - Remove the `localStorage.setItem('admin_students_dept', ...)` call from the onChange handler
  - Remove `department` from the `useGetStudentsQuery({ search, department, groupStatus })` call (pass only `{ search, groupStatus }`)
  - Keep the search input and the group-status filter
  - _Requirements: 7.1, 7.5_

- [x] 14. Frontend Admin/Teachers page — remove department filter
  - Modify `frontend/src/pages/Admin/Teachers.jsx`
  - Remove the `department` state variable and its `localStorage.getItem('admin_teachers_dept')` initializer
  - Remove the department `<select>` element from the filters row
  - Remove the `localStorage.setItem('admin_teachers_dept', ...)` call
  - Remove `department` from the `useGetTeachersQuery({ search, department })` call (pass only `{ search }`)
  - Keep the search input
  - _Requirements: 7.2, 7.6_

- [x] 15. Frontend Admin/Groups page — add Delete Group button and confirmation modal
  - Modify `frontend/src/pages/Admin/Groups.jsx`
  - Add a `DeleteGroupModal` confirmation component (similar to the existing `ConfirmModal` but scoped to a single group name)
  - Add a `deleteGroupId` state variable (null when closed)
  - Add a "Delete Group" button in the Actions column for each group row, calling `setDeleteGroupId(g._id)`
  - Wire up the new `useDeleteGroupMutation` RTK Query hook (to be added in task 18)
  - On confirm, call `deleteGroup(deleteGroupId).unwrap()`, show toast, close modal
  - _Requirements: 5.1, 5.2_

- [x] 16. Frontend Student/JoinRequests page — remove department filter
  - Modify `frontend/src/pages/Student/JoinRequests.jsx`
  - Remove the `deptFilter` state variable
  - Remove the department `<select>` element from the "Find Students" section
  - Remove the `allDepts` computation
  - Remove the `matchesDept` filter from the `available` array derivation (keep only `matchesSearch`)
  - _Requirements: 6.2, 7.4_

- [x] 17. Frontend Student/ProjectProposal page — lock form when no supervisor assigned
  - Modify `frontend/src/pages/Student/ProjectProposal.jsx`
  - Read `group.supervisor` from the `useGetMyGroupQuery` result
  - Add a `hasSupervisor` boolean: `const hasSupervisor = !!(group?.supervisor)`
  - When `isGroupApproved && !hasSupervisor`, render a locked-state banner (similar to the existing `!isGroupApproved` banner) with message `"A supervisor must be assigned to your group before submitting a project proposal."`
  - Disable the form and submit button when `!hasSupervisor` (add `|| !hasSupervisor` to the existing `disabled` conditions)
  - The form unlocks automatically when `useGetMyGroupQuery` refetches after a `profile_updated` or `supervisor_assigned` socket event
  - _Requirements: 4.2, 4.3_

- [x] 18. Frontend Teacher/ProjectProposals page — new page for reviewing proposals
  - Create `frontend/src/pages/Teacher/ProjectProposals.jsx`
  - Mirror the structure of `frontend/src/pages/Admin/ProjectRequests.jsx` but use teacher-scoped RTK Query hooks (`useGetProjectProposalsQuery`, `useHandleProjectProposalMutation` — to be added in task 19)
  - Display proposal title, description, tech stack, objectives, group name, and submitting student's name for each pending proposal
  - Include Approve button and Reject button (with optional comment modal, reuse the `RejectModal` pattern from `Admin/ProjectRequests.jsx`)
  - Show an empty-state message when there are no pending proposals
  - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 19. Frontend RTK Query — add `deleteGroup` mutation to `adminApi` and proposal endpoints to `teacherApi`
  - [x] 19.1 Add `deleteGroup` mutation to `frontend/src/features/admin/adminApi.js`
    - Add `deleteGroup` endpoint: `DELETE /api/groups/:id`
    - Add `'Groups'` and `'Students'` to `invalidatesTags`
    - Export `useDeleteGroupMutation`
    - _Requirements: 5.1_
  - [x] 19.2 Add project proposal endpoints to `frontend/src/features/teacher/teacherApi.js`
    - Add `getProjectProposals`: `GET /api/project-requests` with `params: { status: 'pending' }`, `providesTags: ['ProjectProposals']`
    - Add `handleProjectProposal`: `PATCH /api/project-requests/:id` with `body: { action, adminComment }`, `invalidatesTags: ['ProjectProposals']`
    - Add `'ProjectProposals'` to the `tagTypes` array
    - Export `useGetProjectProposalsQuery` and `useHandleProjectProposalMutation`
    - _Requirements: 8.2, 8.3, 8.4_

- [x] 20. Frontend App.jsx — update routes
  - Modify `frontend/src/App.jsx`
  - Remove the `import ProjectRequests from './pages/Admin/ProjectRequests'` import and the `<Route path="project-requests" element={<ProjectRequests />} />` route from the admin section
  - Add `import TeacherProjectProposals from './pages/Teacher/ProjectProposals'` and `<Route path="project-proposals" element={<TeacherProjectProposals />} />` to the teacher section
  - _Requirements: 3.7, 3.8, 8.1_

- [x] 21. Checkpoint — Ensure all tests pass and the full feature is wired end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 22. Property-based tests for remaining correctness properties
  - [ ]* 22.1 Write property test for admin department round-trip
    - **Property 7: Admin department round-trip**
    - **Validates: Requirements 9.3, 1.3**
  - [ ]* 22.2 Write property test for supervisor assignment notifications
    - **Property 16: Supervisor assignment notifications**
    - **Validates: Requirements 14.1, 14.3**
  - [ ]* 22.3 Write property test for notification persistence
    - **Property 17: Notification persistence**
    - **Validates: Requirements 19.1, 19.2, 19.4**

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- The `requireSameDept` middleware (Task 1) is a prerequisite for Tasks 3–6; implement it first
- The `deleteGroup` backend endpoint (Task 4.7–4.8) must be complete before the frontend Groups page change (Task 15)
- The teacher-scoped `projectRequest` routes (Task 7) must be complete before the teacher RTK Query endpoints (Task 19.2) and the new Teacher/ProjectProposals page (Task 18)
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) as described in the design document
- The `groupId` uniqueness issue is resolved by using `GRP-<DEPT_ABBR>-<NNN>` format (e.g., `GRP-IT-001`) — the `groupName` display remains `Group 001` with no suffix
