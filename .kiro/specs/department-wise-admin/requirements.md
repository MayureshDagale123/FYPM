# Requirements Document

## Introduction

The FYP Management System currently operates with a single global admin who manages all departments — approving groups, assigning supervisors, and reviewing project proposals across every department. This feature introduces department-scoped administration, meaning each admin account is tied to one department and can only see and act on data belonging to that department.

Alongside the scoping change, the project-proposal workflow is redirected: proposals now go to the assigned supervisor (teacher) instead of the admin. Students are also restricted to seeing only same-department peers when forming groups, group naming resets per-department, a delete-group action is added, and unnecessary UI filters are removed. All notification flows are updated to reflect these routing changes.

---

## Glossary

- **Admin**: A user with role `admin` who is assigned to exactly one department and manages only that department's students, teachers, groups, and workflows.
- **Department**: One of the defined academic departments (e.g., Information Technology, Computer Technology, etc.).
- **Group**: A student team in the forming or active state, belonging to a single department.
- **Group_Admin**: The student member of a group who has the `isGroupAdmin` flag set to `true` and can submit group and project requests on behalf of the group.
- **Supervisor**: A teacher assigned to a group as its academic supervisor.
- **Project_Proposal**: A `ProjectRequest` document submitted by a Group_Admin describing the group's intended FYP project.
- **System**: The FYP Management System backend and frontend as a whole.
- **Department_Counter**: A per-department integer that tracks how many groups have been approved in that department, used to generate sequential group IDs and names.

---

## Requirements

### Requirement 1: Department-Scoped Admin Account

**User Story:** As an admin, I want my account to be tied to a specific department, so that I only manage the students, teachers, groups, and requests that belong to my department.

#### Acceptance Criteria

1. THE System SHALL require a non-empty `department` field on every user account with role `admin` at registration time.
2. WHEN an admin registers, THE System SHALL validate that the provided `department` value matches one of the defined department names in the departments list.
3. WHEN an admin is authenticated, THE System SHALL attach the admin's `department` to the JWT payload or make it available via the `/api/auth/me` endpoint so the frontend can scope all requests.
4. THE Admin SHALL only be able to view students whose `department` field matches the admin's own `department`.
5. THE Admin SHALL only be able to view teachers whose `department` field matches the admin's own `department`.
6. THE Admin SHALL only be able to view groups whose `department` field matches the admin's own `department`.
7. THE Admin SHALL only be able to view group requests submitted by students whose `department` matches the admin's own `department`.
8. THE Admin SHALL only be able to view project requests that belong to groups in the admin's own `department`.
9. WHEN an admin attempts to perform an action (approve, reject, assign supervisor, delete) on a resource belonging to a different department, THE System SHALL return a 403 Forbidden response.
10. THE Admin Dashboard SHALL display statistics (total students, teachers, groups, projects) scoped to the admin's own department only.

---

### Requirement 2: Department-Scoped Group Naming Convention

**User Story:** As an admin, I want approved groups in my department to be numbered sequentially starting from "Group 001", so that group names are consistent and predictable within my department.

#### Acceptance Criteria

1. WHEN an admin approves a group request, THE System SHALL count only the previously approved groups within that admin's department to determine the next sequence number.
2. WHEN the first group in a department is approved, THE System SHALL assign the group name `Group 001`.
3. WHEN the Nth group in a department is approved, THE System SHALL assign the group name `Group <N padded to 3 digits>` (e.g., `Group 003`).
4. THE System SHALL generate the `groupId` field using the same department-scoped counter (e.g., `GRP-001`, `GRP-002`).
5. THE group name SHALL NOT include the department abbreviation suffix (e.g., `Group 001` is correct; `Group 001 IT` is not).
6. IF two admins from different departments approve groups concurrently, THEN THE System SHALL ensure each department's counter increments independently without collision.

---

### Requirement 3: Project Proposal Routing to Supervisor

**User Story:** As a Group_Admin student, I want my project proposal to be sent to my group's assigned supervisor (teacher), so that the teacher reviews and approves it instead of the admin.

#### Acceptance Criteria

1. WHEN a Group_Admin submits a project proposal, THE System SHALL route the proposal to the group's assigned Supervisor rather than to any admin.
2. WHEN a project proposal is submitted, THE System SHALL send a notification to the Supervisor with the proposal title and group name.
3. THE System SHALL NOT send project proposal notifications to admin users.
4. THE Supervisor SHALL be able to view all pending project proposals for groups assigned to them.
5. WHEN a Supervisor approves a project proposal, THE System SHALL create a `Project` document, link it to the group, and notify the Group_Admin.
6. WHEN a Supervisor rejects a project proposal, THE System SHALL update the proposal status to `rejected`, store an optional comment, and notify the Group_Admin.
7. THE Admin SHALL NOT have access to the project requests review workflow (approve/reject project proposals).
8. THE Admin's navigation SHALL NOT include a "Project Requests" menu item.

---

### Requirement 4: Supervisor Assignment Prerequisite for Project Proposal

**User Story:** As a Group_Admin student, I want the system to prevent me from submitting a project proposal until a supervisor has been assigned to my group, so that proposals always have a designated reviewer.

#### Acceptance Criteria

1. WHEN a Group_Admin attempts to submit a project proposal and the group has no assigned Supervisor, THE System SHALL return a 400 error with the message "A supervisor must be assigned to your group before submitting a project proposal."
2. WHILE a group has no assigned Supervisor, THE Student frontend SHALL display the project proposal form in a disabled/locked state with an explanatory message.
3. WHEN a Supervisor is assigned to the group, THE Student frontend SHALL enable the project proposal submission form without requiring a page reload (via real-time notification or data refetch).

---

### Requirement 5: Delete Individual Group

**User Story:** As an admin, I want to delete a single group from my department, so that I can remove invalid or test groups without deleting all groups at once.

#### Acceptance Criteria

1. THE Admin SHALL see a "Delete Group" action button for each group in the Groups tab, scoped to the admin's own department.
2. WHEN an admin clicks "Delete Group", THE System SHALL display a confirmation modal before proceeding.
3. WHEN an admin confirms deletion of a group, THE System SHALL delete the Group document and all associated data: GroupRequest, ProjectRequest, Project, JoinRequest records linked to that group, and Message, Attendance, Feedback, File, and DailyDiary records linked to that group.
4. WHEN a group is deleted, THE System SHALL reset the `groupId` and `isGroupAdmin` fields to `null` / `false` on all member User documents.
5. WHEN a group is deleted, THE System SHALL remove the group from the assigned Supervisor's `assignedGroups` array.
6. WHEN a group is deleted, THE System SHALL send a notification to each former group member informing them the group was deleted by the admin.
7. IF the group being deleted belongs to a different department than the requesting admin, THEN THE System SHALL return a 403 Forbidden response.

---

### Requirement 6: Department-Scoped Student Discovery for Group Formation

**User Story:** As a student, I want to see only students from my own department when searching for group members, so that I don't accidentally send join requests to students from other departments.

#### Acceptance Criteria

1. WHEN a student requests the list of available students for group formation, THE System SHALL return only students whose `department` matches the requesting student's own `department`.
2. THE Student frontend SHALL NOT display a department filter dropdown on the Group Formation page, since all listed students are already from the same department.
3. IF a student attempts to send a join request to a student from a different department, THEN THE System SHALL return a 400 error with the message "You can only send join requests to students in your own department."

---

### Requirement 7: Remove Unnecessary Filters

**User Story:** As a user of any role, I want the UI to be free of filters that are no longer relevant after the department-scoping changes, so that the interface is clean and uncluttered.

#### Acceptance Criteria

1. THE Admin Students page SHALL NOT display a department filter dropdown, since all students shown are already scoped to the admin's department.
2. THE Admin Teachers page SHALL NOT display a department filter dropdown, since all teachers shown are already scoped to the admin's department.
3. THE Admin Groups page SHALL NOT display a department filter dropdown, since all groups shown are already scoped to the admin's department.
4. THE Student Group Formation page SHALL NOT display a department filter dropdown (covered by Requirement 6).
5. THE Admin Students page SHALL retain the search-by-name/email/roll-number input and the group-assignment-status filter (assigned / unassigned), as these remain useful.
6. THE Admin Teachers page SHALL retain the search-by-name/email input, as this remains useful.
7. THE Admin Groups page SHALL retain the supervisor-status filter (assigned / unassigned) and the group-status filter (forming / active / completed), as these remain useful.

---

### Requirement 8: Teacher Project Proposal Review UI

**User Story:** As a teacher (Supervisor), I want a dedicated page to review and act on project proposals submitted by my assigned groups, so that I can approve or reject them with an optional comment.

#### Acceptance Criteria

1. THE Teacher dashboard navigation SHALL include a "Project Proposals" menu item.
2. WHEN a Supervisor visits the Project Proposals page, THE System SHALL display all pending project proposals for groups where the Supervisor is the assigned supervisor.
3. WHEN a Supervisor approves a proposal, THE System SHALL create the Project, link it to the group, update the proposal status to `approved`, and notify the Group_Admin.
4. WHEN a Supervisor rejects a proposal, THE System SHALL update the proposal status to `rejected`, store the optional comment in `adminComment`, and notify the Group_Admin.
5. THE Teacher Project Proposals page SHALL display the proposal title, description, tech stack, objectives, group name, and submitting student's name for each pending proposal.
6. WHEN there are no pending proposals, THE Teacher Project Proposals page SHALL display an empty-state message.

---

### Requirement 9: Admin Registration with Department

**User Story:** As a new admin, I want to register with a department selection, so that my account is correctly scoped from the moment it is created.

#### Acceptance Criteria

1. THE Registration form SHALL display a department selector when the user selects the "admin" role.
2. WHEN an admin registers without selecting a department, THE System SHALL display a validation error and prevent form submission.
3. WHEN an admin registers with a valid department, THE System SHALL store the department on the User document and return it in the login and `/api/auth/me` responses.
4. THE System SHALL continue to require the `adminSecret` environment variable for admin registration to prevent unauthorized admin account creation.

---

### Requirement 10: Backward Compatibility and Data Integrity

**User Story:** As a system operator, I want existing data to remain functional after the department-scoping changes are deployed, so that no data is lost or corrupted during the migration.

#### Acceptance Criteria

1. THE System SHALL treat existing admin accounts with an empty `department` field as having no department scope, and SHALL NOT allow them to access any department-scoped data until a department is assigned.
2. THE System SHALL treat existing groups with an empty `department` field as unscoped, and they SHALL NOT appear in any department-scoped admin view until their department is set.
3. WHEN the `getStudentsWithoutGroup` endpoint is called by a student whose `department` field is empty, THE System SHALL return an empty list rather than all students.
4. THE System SHALL preserve all existing `ProjectRequest` documents; those with no associated supervisor SHALL remain visible only to the teacher assigned to the group at the time of the query.

---

### Requirement 11: Notification — Group Request Outcome

**User Story:** As a Group_Admin student, I want to receive a notification when my group request is approved or rejected, so that I know the outcome without having to poll the system.

#### Acceptance Criteria

1. WHEN an admin approves a group request, THE System SHALL send a notification to the Group_Admin with the title "Group Request Approved" and a message stating the assigned group name (e.g., "Your group request has been approved. Your group is Group 001.").
2. WHEN an admin rejects a group request, THE System SHALL send a notification to the Group_Admin with the title "Group Request Rejected" and a message stating the rejection.
3. THE System SHALL deliver both notifications in real time via Socket.io to the Group_Admin's active session.
4. THE System SHALL NOT send group request outcome notifications to admin users or other group members.

---

### Requirement 12: Notification — New Group Request to Admin

**User Story:** As an admin, I want to receive a real-time notification when a student in my department submits a group request, so that I can review it promptly.

#### Acceptance Criteria

1. WHEN a Group_Admin submits a group request, THE System SHALL send a notification only to the admin whose `department` matches the submitting student's `department`.
2. THE notification SHALL include the submitting student's name and the title "New Group Request".
3. THE System SHALL NOT send the group request notification to admins of other departments.
4. THE System SHALL deliver the notification in real time via Socket.io to the admin's active session.

---

### Requirement 13: Notification — Group Deleted (to Members)

**User Story:** As a group member, I want to receive a notification when my group is deleted by the admin, so that I know I need to re-form a group.

#### Acceptance Criteria

1. WHEN an admin deletes a group, THE System SHALL send a notification to every former member of that group (including the Group_Admin student).
2. THE notification SHALL include the title "Group Deleted" and a message identifying the deleted group name and stating it was deleted by the admin.
3. THE System SHALL deliver the notifications in real time via Socket.io to each member's active session.
4. THE System SHALL NOT send the group-deleted notification to the Supervisor or to admin users.

---

### Requirement 14: Notification — Supervisor Assigned (to Group Members)

**User Story:** As a group member, I want to receive a notification when a supervisor is assigned to my group, so that I know who my supervisor is and that I can now submit a project proposal.

#### Acceptance Criteria

1. WHEN an admin assigns a Supervisor to a group (either manually via the single-assign action or via the bulk confirm-supervisors action), THE System SHALL send a notification to every member of that group.
2. THE notification SHALL include the title "Supervisor Assigned" and a message stating the supervisor's name (e.g., "Dr. Ahmed has been assigned as your supervisor.").
3. THE System SHALL also send a separate notification to the assigned Supervisor with the title "Group Assigned" and a message stating the group name.
4. THE System SHALL deliver all notifications in real time via Socket.io.
5. WHEN a Supervisor is removed from a group (supervisor field set to null), THE System SHALL send a notification to every member of that group with the title "Supervisor Removed" and a message stating the supervisor's name.
6. WHEN a Supervisor is removed from a group, THE System SHALL send a notification to the removed Supervisor with the title "Group Unassigned" and a message stating the group name.

---

### Requirement 15: Notification — Project Proposal Submitted (to Supervisor)

**User Story:** As a Supervisor, I want to receive a real-time notification when a group I supervise submits a project proposal, so that I can review it promptly.

#### Acceptance Criteria

1. WHEN a Group_Admin submits a project proposal, THE System SHALL send a notification to the group's assigned Supervisor.
2. THE notification SHALL include the title "New Project Proposal" and a message containing the proposal title and the group name (e.g., "Group 001 submitted a project proposal: 'Smart Attendance System'.").
3. THE System SHALL NOT send this notification to any admin user.
4. THE System SHALL deliver the notification in real time via Socket.io to the Supervisor's active session.

---

### Requirement 16: Notification — Project Proposal Outcome (to Group_Admin)

**User Story:** As a Group_Admin student, I want to receive a notification when my project proposal is approved or rejected by the supervisor, so that I know the outcome immediately.

#### Acceptance Criteria

1. WHEN a Supervisor approves a project proposal, THE System SHALL send a notification to the Group_Admin with the title "Project Proposal Approved" and a message containing the proposal title.
2. WHEN a Supervisor rejects a project proposal, THE System SHALL send a notification to the Group_Admin with the title "Project Proposal Rejected", a message containing the proposal title, and the rejection comment if one was provided.
3. THE System SHALL deliver both notifications in real time via Socket.io to the Group_Admin's active session.
4. THE System SHALL NOT send project proposal outcome notifications to other group members or to admin users.

---

### Requirement 17: Notification — Member Removed from Group (to Removed Members and Supervisor)

**User Story:** As a student removed from a group by the admin, I want to receive a notification so that I know I am no longer part of the group.

#### Acceptance Criteria

1. WHEN an admin removes one or more members from a group, THE System SHALL send a notification to each removed member with the title "Removed from Group" and a message identifying the group name.
2. WHEN an admin removes one or more members from a group and the group has an assigned Supervisor, THE System SHALL send a notification to the Supervisor listing the removed members' names and the group name.
3. THE notification to the Supervisor SHALL use the title "Group Members Removed".
4. THE System SHALL deliver all notifications in real time via Socket.io.
5. THE System SHALL NOT send member-removal notifications to remaining group members.

---

### Requirement 18: Notification — Join Request Events (between Students)

**User Story:** As a student, I want to receive notifications for join request events so that I can respond promptly and know when my request is accepted or rejected.

#### Acceptance Criteria

1. WHEN a student sends a join request to another student, THE System SHALL send a notification to the recipient with the title "New Join Request" and the sender's name.
2. WHEN a student accepts a join request, THE System SHALL send a notification to the original sender with the title "Join Request Accepted" and the group name they have joined.
3. WHEN a student rejects a join request, THE System SHALL send a notification to the original sender with the title "Join Request Rejected".
4. THE System SHALL deliver all join-request notifications in real time via Socket.io.
5. THE System SHALL NOT send join-request notifications to admin users or teachers.

---

### Requirement 19: Notification Delivery Infrastructure

**User Story:** As a system operator, I want all notifications to be persisted in the database and delivered in real time, so that users see them immediately when online and can retrieve them later when offline.

#### Acceptance Criteria

1. THE System SHALL persist every notification as a `Notification` document in the database with fields: `userId`, `title`, `message`, `type`, `isRead`, and `link`.
2. THE `type` field SHALL use one of the defined enum values: `group_request`, `project_request`, `supervisor_assigned`, `feedback`, `attendance`, `file_uploaded`, `member_removed`, `general`.
3. WHEN a notification is created, THE System SHALL emit a `notification` Socket.io event to the room identified by the recipient's user ID string.
4. WHEN a user fetches their notifications, THE System SHALL return all notifications for that user sorted by creation date descending.
5. WHEN a user marks a notification as read, THE System SHALL update the `isRead` field to `true` for that notification.
6. THE System SHALL NOT send notifications to users who are not the intended recipients of a given workflow event.
