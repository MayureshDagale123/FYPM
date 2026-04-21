require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User.model');
const Group = require('./models/Group.model');
const Project = require('./models/Project.model');
const JoinRequest = require('./models/JoinRequest.model');
const GroupRequest = require('./models/GroupRequest.model');
const ProjectRequest = require('./models/ProjectRequest.model');
const Notification = require('./models/Notification.model');
const Message = require('./models/Message.model');
const Attendance = require('./models/Attendance.model');
const File = require('./models/File.model');
const Feedback = require('./models/Feedback.model');

const SALT = 12;
const DEFAULT_PASSWORD = 'Password@123';

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // ── Clear existing seed data ──────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Group.deleteMany({}),
    Project.deleteMany({}),
    JoinRequest.deleteMany({}),
    GroupRequest.deleteMany({}),
    ProjectRequest.deleteMany({}),
    Notification.deleteMany({}),
    Message.deleteMany({}),
    Attendance.deleteMany({}),
    File.deleteMany({}),
    Feedback.deleteMany({}),
  ]);
  console.log('Cleared existing data');

  const hash = await bcrypt.hash(DEFAULT_PASSWORD, SALT);

  // ── Admin ─────────────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@fyp.com',
    password: hash,
    role: 'admin',
    department: 'Administration',
    isActive: true,
  });

  // ── Teachers ──────────────────────────────────────────────────────────────
  const teacherData = [
    { name: 'Dr. Alice Johnson', email: 'alice@fyp.com', department: 'Computer Science' },
    { name: 'Dr. Bob Williams', email: 'bob@fyp.com', department: 'Software Engineering' },
    { name: 'Dr. Carol Davis', email: 'carol@fyp.com', department: 'Information Technology' },
    { name: 'Dr. David Martinez', email: 'david@fyp.com', department: 'Computer Science' },
    { name: 'Dr. Eva Thompson', email: 'eva@fyp.com', department: 'Software Engineering' },
  ];

  const teachers = await User.insertMany(
    teacherData.map((t) => ({ ...t, password: hash, role: 'teacher', isActive: true }))
  );

  // ── Students ──────────────────────────────────────────────────────────────
  const departments = ['Computer Science', 'Software Engineering', 'Information Technology'];
  const studentData = Array.from({ length: 20 }, (_, i) => ({
    name: `Student ${String(i + 1).padStart(2, '0')}`,
    email: `student${String(i + 1).padStart(2, '0')}@fyp.com`,
    password: hash,
    role: 'student',
    rollNo: `CS-${String(2021000 + i + 1)}`,
    department: departments[i % 3],
    previousMarks: 60 + Math.floor(Math.random() * 35),
    isGroupAdmin: false,
    isActive: true,
  }));

  const students = await User.insertMany(studentData);

  // ── Groups (4 groups, 5 students each) ───────────────────────────────────
  const groupDefs = [
    { name: 'Group 001', id: 'GRP-001', memberIndices: [0, 1, 2, 3, 4], adminIdx: 0, supervisorIdx: 0, projectTitle: 'Smart Campus Management System' },
    { name: 'Group 002', id: 'GRP-002', memberIndices: [5, 6, 7, 8, 9], adminIdx: 5, supervisorIdx: 1, projectTitle: 'AI-Powered Student Advisor' },
    { name: 'Group 003', id: 'GRP-003', memberIndices: [10, 11, 12, 13, 14], adminIdx: 10, supervisorIdx: null, projectTitle: 'Blockchain Certificate Verification' },
    { name: 'Group 004', id: 'GRP-004', memberIndices: [15, 16, 17, 18, 19], adminIdx: 15, supervisorIdx: null, projectTitle: 'IoT-Based Health Monitoring' },
  ];

  const createdGroups = [];
  const createdProjects = [];

  for (const def of groupDefs) {
    const memberIds = def.memberIndices.map((i) => students[i]._id);
    const adminId = students[def.adminIdx]._id;
    const supervisorId = def.supervisorIdx !== null ? teachers[def.supervisorIdx]._id : null;

    const group = await Group.create({
      groupId: def.id,
      groupName: def.name,
      adminStudent: adminId,
      members: memberIds,
      supervisor: supervisorId,
      isApproved: true,
      status: 'active',
    });

    // Create project for each group
    const project = await Project.create({
      title: def.projectTitle,
      description: `A comprehensive ${def.projectTitle.toLowerCase()} built using modern technologies.`,
      groupId: group._id,
      supervisor: supervisorId,
      status: 'approved',
      techStack: ['React', 'Node.js', 'MongoDB'],
      objectives: ['Design system architecture', 'Implement core features', 'Deploy and test'],
    });

    // Link project to group
    group.project = project._id;
    await group.save();

    createdGroups.push(group);
    createdProjects.push(project);

    // Update student groupId and isGroupAdmin
    await User.updateMany({ _id: { $in: memberIds } }, { groupId: group._id });
    await User.findByIdAndUpdate(adminId, { isGroupAdmin: true });

    // Update teacher's assignedGroups if supervisor assigned
    if (supervisorId) {
      await User.findByIdAndUpdate(supervisorId, { $addToSet: { assignedGroups: group._id } });
    }
  }

  // Add seed script to package.json scripts
  console.log('\n✅ Seed complete!');
  console.log('─────────────────────────────────────────');
  console.log(`Admin:    admin@fyp.com / ${DEFAULT_PASSWORD}`);
  console.log(`Teachers: alice@fyp.com ... eva@fyp.com / ${DEFAULT_PASSWORD}`);
  console.log(`Students: student01@fyp.com ... student20@fyp.com / ${DEFAULT_PASSWORD}`);
  console.log('─────────────────────────────────────────');
  console.log(`Created: 1 admin, ${teachers.length} teachers, ${students.length} students, ${createdGroups.length} groups, ${createdProjects.length} projects`);
  console.log(`Groups with supervisor: ${groupDefs.filter((g) => g.supervisorIdx !== null).length}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
