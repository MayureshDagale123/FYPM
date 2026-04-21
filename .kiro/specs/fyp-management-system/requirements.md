# Requirements Document

## Introduction

The FYP Management System is a web-based platform built on the MERN stack that facilitates the end-to-end management of Final Year Projects. It supports three roles — Admin, Student, and Teacher — and covers group formation, project proposal and approval, supervisor assignment, real-time chat, file sharing, attendance tracking, feedback, and notifications. The system uses JWT-based authentication with refresh token rotation, real-time communication via Socket.io, and cloud-based file storage via Cloudinary.

---

## Glossary

- **System**: The FYP Management System as a whole
- **Admin**: A privileged user responsible for managing teachers, students, groups, projects, and supervisor assignments
- **Student**: A registered user who forms groups, proposes projects, uploads files, and communicates with supervisors
- **Teacher**: A registered user who supervises groups, provides feedback, marks attendance, and reviews project progress
- **Group**: A collection of students working on a shared FYP project, identified by an auto-generated ID (e.g., "GRP-001")
- **Group_Admin**: The student within a group who initiated the group and has elevated group management permissions
- **Supervisor**: A teacher assigned to oversee a specific group's project
- **Project**: A proposed and approved FYP topic associated with a group and supervisor
- **GroupRequest**: A formal request submitted by a student to create a group with specified members, pending admin approval
- **JoinRequest**: A request sent from one student to another to join their group
- **ProjectRequest**: A formal proposal submitted by a group to propose a project title, description, tech stack, and objectives
- **OTP**: A 6-digit one-time password used for password reset, valid for 10 minutes
- **Access_Token**: A short-lived JWT (15 minutes) used to authenticate API requests
- **Refresh_Token**: A long-lived JWT (7 days) stored in an httpOnly cookie used to obtain new access tokens
- **Cloudinary**: The cloud storage service used for file and image uploads
- **RTK_Query**: Redux Toolkit Query, used on the frontend for data fetching and caching
- **Socket_Server**: The Socket.io server instance managing real-time events
- **Notification**: An in-app alert sent to a user about a relevant system event
- **Attendance**: A per-meeting record of student presence, absence, or leave status maintained by a teacher
- **Feedback**: A structured message from a teacher directed at a group or individual student
- **Round_Robin_Algorithm**: The supervisor assignment algorithm that distributes groups evenly across available teachers

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register an account with my role, so that I can access the features appropriate to my role.

#### Acceptance Criteria

1. WHEN a registration request is submitted with role "admin", THE System SHALL require a valid `ADMIN_SECRET` value before creating the account.
2. WHEN a registration request is submitted with role "student", THE System SHALL require a marksheet file upload and store the file URL via Cloudinary.
3. WHEN a registration request is submitted, THE System SHALL hash the password using bcrypt with a salt round of 12 before persisting it.
4. IF a registration request contains an email that already exists in the database, THEN THE System SHALL return a 409 conflict error with a descriptive message.
5. IF a registration request is missing required fields, THEN THE System SHALL return a 422 validation error listing each missing or invalid field.
6. THE System SHALL assign the `isActive` flag as `true` upon successful registration.

---

### Requirement 2: Authentication and Session Management

**User Story:** As a registered user, I want to log in and maintain a secure session, so that I can access protected resources without re-authenticating on every request.

#### Acceptance Criteria

1. WHEN a user submits valid credentials, THE System SHALL return an Access_Token (15-minute expiry) in the response body and set a Refresh_Token (7-day expiry) in an httpOnly cookie.
2. WHEN a request is made to the refresh endpoint with a valid Refresh_Token cookie, THE System SHALL issue a new Access_Token and rotate the Refresh_Token.
3. WHEN a user logs out, THE System SHALL clear the Refresh_Token cookie and invalidate the stored refresh token in the database.
4. IF an Access_Token is expired or invalid, THEN THE System SHALL return a 401 Unauthorized response.
5. IF a Refresh_Token is expired, missing, or does not match the stored value, THEN THE System SHALL return a 401 Unauthorized response.
6. WHILE a user is authenticated, THE System SHALL enforce role-based access control on every protected route using the `authorizeRole` middleware.

---

### Requirement 3: Password Reset via OTP

**User Story:** As a user who has forgotten their password, I want to receive a one-time password via email, so that I can securely reset my password.

#### Acceptance Criteria

1. WHEN a forgot-password request is submitted with a registered email, THE System SHALL generate a 6-digit OTP, hash it, store it with a 10-minute expiry, and send it to the user's email via Gmail SMTP.
2. WHEN an OTP verification request is submitted with a matching, non-expired OTP, THE System SHALL confirm the OTP as valid.
3. IF an OTP verification request contains an incorrect OTP, THEN THE System SHALL return a 400 error with a descriptive message.
4. IF an OTP verification request is submitted after the 10-minute expiry window, THEN THE System SHALL return a 400 error indicating the OTP has expired.
5. WHEN a password reset request is submitted after successful OTP verification, THE System SHALL hash the new password and update the user record, then clear the stored OTP fields.
6. IF a password reset request is submitted without prior OTP verification, THEN THE System SHALL return a 403 error.

---

### Requirement 4: Admin — Teacher Management

**User Story:** As an admin, I want to manage teacher accounts, so that I can maintain an accurate roster of supervisors available for group assignment.

#### Acceptance Criteria

1. THE Admin SHALL be able to create a teacher account by providing name, email, department, and mobile number.
2. WHEN a teacher account is created, THE System SHALL hash the default password and send login credentials to the teacher's email.
3. THE Admin SHALL be able to search teachers by name or email and filter by department.
4. WHEN an admin deletes a teacher, THE System SHALL remove the teacher's supervisor assignment from all associated groups and update those groups' supervisor field to null.
5. THE Admin_Dashboard SHALL display a bar chart showing the number of groups assigned to each teacher.

---

### Requirement 5: Admin — Student Management

**User Story:** As an admin, I want to manage student accounts, so that I can oversee enrollment and group membership.

#### Acceptance Criteria

1. THE Admin SHALL be able to add a student by providing name, email, roll number, department, and previous marks percentage.
2. THE Admin SHALL be able to search students by name, email, or roll number and filter by department or group membership status.
3. WHEN an admin force-assigns a student to a group, THE System SHALL add the student to the group's members array and update the student's `groupId` reference.
4. WHEN an admin deletes a student, THE System SHALL remove the student from any associated group and delete all JoinRequests involving that student.
5. IF an admin attempts to add a student with a duplicate roll number, THEN THE System SHALL return a 409 conflict error.

---

### Requirement 6: Admin — Group Management

**User Story:** As an admin, I want to manage groups, so that I can oversee group formation, supervisor assignments, and project progress.

#### Acceptance Criteria

1. THE Admin SHALL be able to view all groups with filters for status ("forming", "active", "completed") and supervisor assignment.
2. WHEN an admin assigns a supervisor to a group, THE System SHALL update the group's `supervisor` field and add the group reference to the teacher's `assignedGroups` array.
3. WHEN an admin removes a supervisor from a group, THE System SHALL set the group's `supervisor` field to null and remove the group reference from the teacher's `assignedGroups` array.
4. THE Admin SHALL be able to export the full group list as a PDF document using jsPDF.
5. THE Admin_Dashboard SHALL display summary statistics including total groups, active groups, and groups without a supervisor.

---

### Requirement 7: Admin — Group Request Approval

**User Story:** As an admin, I want to review and approve or reject group formation requests, so that I can control which groups are officially created.

#### Acceptance Criteria

1. WHEN a GroupRequest is approved by the admin, THE System SHALL create a new Group record with an auto-generated `groupId` (format: "GRP-NNN") and `groupName` (format: "Group NNN"), set the requesting student as `adminStudent`, and mark the GroupRequest status as "approved".
2. WHEN a GroupRequest is rejected by the admin, THE System SHALL update the GroupRequest status to "rejected" and send a Notification to the requesting student.
3. THE Admin SHALL be able to view all pending GroupRequests with the list of requested members and submission date.
4. IF a GroupRequest references a student who is already a member of an approved group, THEN THE System SHALL reject the request automatically and notify the admin.

---

### Requirement 8: Admin — Project Request Approval

**User Story:** As an admin, I want to review and approve or reject project proposals, so that I can ensure only suitable projects are undertaken.

#### Acceptance Criteria

1. WHEN a ProjectRequest is approved, THE System SHALL create a Project record with status "approved", link it to the group, and send a Notification to the Group_Admin.
2. WHEN a ProjectRequest is rejected, THE System SHALL update the ProjectRequest status to "rejected", store the admin's comment, and send a Notification to the Group_Admin.
3. THE Admin SHALL be able to view all pending ProjectRequests with title, description, tech stack, objectives, and submitting group details.
4. THE Admin SHALL be able to set a deadline date on an approved Project.

---

### Requirement 9: Admin — Supervisor Assignment

**User Story:** As an admin, I want to auto-assign supervisors to groups using a round-robin algorithm, so that the workload is distributed evenly across teachers.

#### Acceptance Criteria

1. WHEN the admin triggers the supervisor assignment, THE System SHALL apply the Round_Robin_Algorithm to distribute unassigned groups evenly across all active teachers.
2. THE System SHALL display a preview of the proposed assignments before the admin confirms.
3. WHEN the admin confirms the assignment, THE System SHALL persist all assignments and send a Notification to each affected group's Group_Admin and to each assigned teacher.
4. THE Admin SHALL be able to regenerate the assignment preview without confirming, discarding the previous preview.
5. IF no unassigned groups exist, THEN THE System SHALL inform the admin that all groups already have supervisors.

---

### Requirement 10: Student — Group Formation via Join Requests

**User Story:** As a student without a group, I want to send and receive join requests, so that I can form a group with other students.

#### Acceptance Criteria

1. WHEN a student sends a JoinRequest to another student, THE System SHALL create a JoinRequest record with status "pending" and send a Notification to the recipient.
2. WHEN a student accepts a JoinRequest, THE System SHALL update the JoinRequest status to "accepted" and, if no group exists for either student, automatically create a new Group with the accepting student as Group_Admin.
3. WHEN a student accepts a JoinRequest and the accepting student already has a group, THE System SHALL add the requesting student to the existing group.
4. WHEN a student rejects a JoinRequest, THE System SHALL update the JoinRequest status to "rejected" and send a Notification to the requesting student.
5. IF a student already belongs to a group, THEN THE System SHALL prevent that student from sending or accepting new JoinRequests.
6. THE Group_Admin SHALL be able to submit a GroupRequest to the admin for official group approval.

---

### Requirement 11: Student — Project Proposal

**User Story:** As a Group_Admin, I want to submit a project proposal, so that my group can get an approved project to work on.

#### Acceptance Criteria

1. WHEN a Group_Admin submits a ProjectRequest, THE System SHALL store the title, description, tech stack, and objectives and set the status to "pending".
2. IF a group already has an approved Project, THEN THE System SHALL prevent submission of a new ProjectRequest.
3. THE Group_Admin SHALL be able to view the current status and admin comment of all previously submitted ProjectRequests.
4. WHILE a ProjectRequest is in "pending" status, THE System SHALL prevent the Group_Admin from submitting another ProjectRequest for the same group.

---

### Requirement 12: Student — File Upload

**User Story:** As a student, I want to upload project-related files, so that my group and supervisor can access shared documents.

#### Acceptance Criteria

1. WHEN a student uploads a file, THE System SHALL store the file via Cloudinary and create a File record with category, fileUrl, fileName, fileSize, groupId, and uploadedBy fields.
2. THE System SHALL support file categories: "report", "document", "presentation", "code", and "other".
3. WHEN a file is uploaded successfully, THE System SHALL send a Notification to the group's Supervisor with type "file_uploaded".
4. THE Student SHALL be able to view all files uploaded by their group, filterable by category.
5. IF a file upload fails at the Cloudinary level, THEN THE System SHALL return a 500 error with a descriptive message and not create a File record.

---

### Requirement 13: Teacher — Feedback

**User Story:** As a teacher, I want to provide structured feedback to groups and individual students, so that I can guide their project progress.

#### Acceptance Criteria

1. WHEN a teacher submits feedback, THE System SHALL create a Feedback record with type ("positive", "negative", or "general"), message, groupId, and optionally a studentId.
2. WHEN feedback is created, THE System SHALL send a Notification to the target student (if specified) or to all members of the target group.
3. THE Teacher SHALL be able to view all feedback previously submitted for their assigned groups.
4. WHEN a student reads a feedback notification, THE System SHALL update the Feedback record's `isRead` field to true.

---

### Requirement 14: Teacher — Attendance Tracking

**User Story:** As a teacher, I want to record attendance for group meetings, so that I can monitor student engagement.

#### Acceptance Criteria

1. WHEN a teacher submits an attendance record, THE System SHALL create an Attendance document containing the groupId, teacherId, date, and a records array with each student's status ("present", "absent", or "leave").
2. THE Teacher SHALL be able to view historical attendance records for each of their assigned groups.
3. IF an attendance record already exists for the same group and date, THEN THE System SHALL update the existing record rather than creating a duplicate.
4. THE Student SHALL be able to view their own attendance records for their group.

---

### Requirement 15: Teacher — Mark Project Complete

**User Story:** As a teacher, I want to mark a group's project as complete, so that the system reflects the final status of the project.

#### Acceptance Criteria

1. WHEN a teacher marks a project as complete, THE System SHALL set the Project's `isCompleted` field to true, record the `completedAt` timestamp, and update the Project status to "completed".
2. WHEN a project is marked complete, THE System SHALL update the associated Group's status to "completed" and send a Notification to all group members.
3. IF the project is already marked as complete, THEN THE System SHALL return a 400 error indicating no action is needed.

---

### Requirement 16: Real-Time Group Chat

**User Story:** As a student or teacher, I want to send and receive messages in a group chat in real time, so that I can communicate with my group without page refreshes.

#### Acceptance Criteria

1. WHEN a user sends a message to a group chat, THE Socket_Server SHALL broadcast the message to all connected clients in the corresponding groupId room.
2. THE System SHALL persist each Message to the database with groupId, senderId, senderRole, content, and createdAt fields.
3. WHEN a user opens the chat page, THE System SHALL load the last 50 messages for the group from the database.
4. WHILE a user is connected to the Socket_Server, THE System SHALL maintain the user in their groupId room and their userId room.
5. IF a user is not a member of the group, THEN THE System SHALL deny the socket room join request.

---

### Requirement 17: Real-Time Notifications

**User Story:** As any authenticated user, I want to receive in-app notifications in real time, so that I am immediately informed of relevant events.

#### Acceptance Criteria

1. WHEN a system event occurs (group request, project request, supervisor assigned, feedback, attendance, file uploaded, or general), THE Socket_Server SHALL emit a notification event to the target user's userId room.
2. THE System SHALL persist each Notification to the database with userId, title, message, type, isRead, link, and createdAt fields.
3. WHEN a user marks a notification as read, THE System SHALL update the Notification's `isRead` field to true.
4. THE System SHALL display the count of unread notifications in the UI navigation.
5. WHEN a user opens the notifications page, THE System SHALL load all notifications for that user sorted by createdAt descending.

---

### Requirement 18: Theme and Responsive Layout

**User Story:** As a user, I want to switch between light and dark mode and use the application on any device, so that I have a comfortable and accessible experience.

#### Acceptance Criteria

1. THE System SHALL default to the user's operating system color scheme preference on first load.
2. WHEN a user toggles the theme, THE System SHALL persist the preference in localStorage and apply it immediately without a page reload.
3. THE System SHALL render a collapsible sidebar on desktop viewports and a bottom navigation bar on mobile viewports.
4. THE System SHALL apply Tailwind CSS responsive utility classes to ensure all pages are usable on screen widths from 320px and above.

---

### Requirement 19: Global Error Handling and Loading States

**User Story:** As a user, I want clear feedback on errors and loading progress, so that I understand the state of the application at all times.

#### Acceptance Criteria

1. THE System SHALL display a toast notification via React Hot Toast for every API error response received on the frontend.
2. WHILE an asynchronous operation is in progress, THE System SHALL display a loading indicator on the triggering UI element.
3. IF an unhandled server error occurs, THEN THE System SHALL return a standardized JSON error response with a message field and appropriate HTTP status code via the global `errorHandler` middleware.
4. THE System SHALL log all server-side errors using Morgan in development mode.

---

### Requirement 20: Seed Data

**User Story:** As a developer, I want a seed script to populate the database with initial data, so that I can test the system without manual data entry.

#### Acceptance Criteria

1. THE Seed_Script SHALL create 1 admin user, 5 teacher users, and 20 student users with hashed passwords.
2. THE Seed_Script SHALL create 4 groups with members drawn from the seeded students.
3. WHEN the seed script is run, THE Seed_Script SHALL clear existing seed data before inserting new records to ensure idempotency.
4. THE Seed_Script SHALL assign at least 2 of the 4 groups a supervisor from the seeded teachers.
