const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Group = require('../models/Group.model');
const JoinRequest = require('../models/JoinRequest.model');
const GroupRequest = require('../models/GroupRequest.model');
const ProjectRequest = require('../models/ProjectRequest.model');
const Project = require('../models/Project.model');
const Message = require('../models/Message.model');
const Attendance = require('../models/Attendance.model');
const Feedback = require('../models/Feedback.model');
const Notification = require('../models/Notification.model');
const DailyDiary = require('../models/DailyDiary.model');
const File = require('../models/File.model');
const sendEmail = require('../utils/sendEmail');

// ─── TEACHER ENDPOINTS ────────────────────────────────────────────────────────

// POST /api/users/teachers
const createTeacher = async (req, res, next) => {
  try {
    const { name, email, department, mobile } = req.body;

    if (!name || !email || !department) {
      return res.status(422).json({ success: false, message: 'name, email, and department are required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    const tempPassword = 'Temp@1234';
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    const teacher = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'teacher',
      department,
      mobile: mobile || '',
      isActive: true,
    });

    await sendEmail({
      to: email,
      subject: 'Your FYP Management System Credentials',
      html: `<p>Hello ${name},</p><p>Your account has been created.</p><p><strong>Email:</strong> ${email}</p><p><strong>Temporary Password:</strong> ${tempPassword}</p><p>Please log in and change your password.</p>`,
    });

    const { password: _pw, ...teacherData } = teacher.toObject();
    return res.status(201).json({ success: true, teacher: teacherData });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/teachers
const getTeachers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { role: 'teacher' };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    filter.department = req.adminDept;

    const teachers = await User.find(filter)
      .select('-password -refreshToken -resetOTP -resetOTPExpiry')
      .populate('assignedGroups', '_id groupName members'); // include members for student count

    const result = teachers.map((t) => {
      const obj = t.toObject();
      obj.assignedGroupsCount = obj.assignedGroups ? obj.assignedGroups.length : 0;
      obj.totalStudents = obj.assignedGroups
        ? obj.assignedGroups.reduce((sum, g) => sum + (g.members ? g.members.length : 0), 0)
        : 0;
      return obj;
    });

    return res.status(200).json({ success: true, teachers: result });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/teachers/:id
const deleteTeacher = async (req, res, next) => {
  try {
    const teacher = await User.findById(req.params.id);
    if (!teacher || teacher.role !== 'teacher') {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    if (teacher.department !== req.adminDept) {
      return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
    }

    const teacherId = teacher._id;

    // Unassign supervisor from all groups
    await Group.updateMany({ supervisor: teacherId }, { $set: { supervisor: null } });

    // Delete all feedback authored by this teacher
    await Feedback.deleteMany({ teacherId });

    // Delete all attendance records taken by this teacher
    await Attendance.deleteMany({ teacherId });

    // Delete all notifications for this teacher
    await Notification.deleteMany({ userId: teacherId });

    // Delete all messages sent by this teacher
    await Message.deleteMany({ senderId: teacherId });

    await User.findByIdAndDelete(teacherId);
    return res.status(200).json({ success: true, message: 'Teacher deleted' });
  } catch (err) {
    next(err);
  }
};

// ─── STUDENT ENDPOINTS ────────────────────────────────────────────────────────

// POST /api/users/students
const createStudent = async (req, res, next) => {
  try {
    const { name, email, rollNo, department, previousMarks } = req.body;

    if (!name || !email || !rollNo || !department || previousMarks === undefined) {
      return res.status(422).json({ success: false, message: 'name, email, rollNo, department, and previousMarks are required' });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    const existingRoll = await User.findOne({ rollNo });
    if (existingRoll) {
      return res.status(409).json({ success: false, message: 'Roll number already in use' });
    }

    const tempPassword = 'Temp@1234';
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    const student = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'student',
      rollNo,
      department,
      previousMarks,
      isGroupAdmin: false,
      isActive: true,
    });

    const { password: _pw, ...studentData } = student.toObject();
    return res.status(201).json({ success: true, student: studentData });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/students
const getStudents = async (req, res, next) => {
  try {
    const { search, groupStatus } = req.query;
    const filter = { role: 'student' };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } },
      ];
    }
    filter.department = req.adminDept;
    if (groupStatus === 'assigned') filter.groupId = { $ne: null };
    if (groupStatus === 'unassigned') filter.groupId = null;

    const students = await User.find(filter)
      .select('-password -refreshToken -resetOTP -resetOTPExpiry')
      .populate('groupId', 'groupId groupName');

    return res.status(200).json({ success: true, students });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/students/:id/assign-group
const forceAssignGroup = async (req, res, next) => {
  try {
    const { groupId } = req.body;
    if (!groupId) {
      return res.status(422).json({ success: false, message: 'groupId is required' });
    }

    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Add student to group members if not already there
    if (!group.members.map(String).includes(String(student._id))) {
      group.members.push(student._id);
      await group.save();
    }

    student.groupId = group._id;
    await student.save();

    return res.status(200).json({ success: true, message: 'Student assigned to group' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/students/:id
const deleteStudent = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    if (student.department !== req.adminDept) {
      return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
    }

    const studentId = student._id;

    // Handle group membership
    if (student.groupId) {
      const group = await Group.findById(student.groupId);
      if (group) {
        group.members = group.members.filter((m) => String(m) !== String(studentId));

        if (group.members.length === 0) {
          // No members left — delete the group and all its data
          await Message.deleteMany({ groupId: group._id });
          await Attendance.deleteMany({ groupId: group._id });
          await Feedback.deleteMany({ groupId: group._id });
          await File.deleteMany({ groupId: group._id });
          await ProjectRequest.deleteMany({ group: group._id });
          await Project.deleteMany({ group: group._id });
          await GroupRequest.deleteMany({ group: group._id });
          await Group.findByIdAndDelete(group._id);
        } else {
          // Promote next member if this student was group admin
          if (String(group.adminStudent) === String(studentId)) {
            group.adminStudent = group.members[0];
            await User.findByIdAndUpdate(group.members[0], { isGroupAdmin: true });
          }
          await group.save();
        }
      }
    }

    // Delete all join requests involving this student
    await JoinRequest.deleteMany({ $or: [{ from: studentId }, { to: studentId }] });

    // Delete all messages sent by this student
    await Message.deleteMany({ senderId: studentId });

    // Delete all diary entries by this student
    await DailyDiary.deleteMany({ student: studentId });

    // Delete all notifications for this student
    await Notification.deleteMany({ userId: studentId });

    // Delete all files uploaded by this student
    await File.deleteMany({ uploadedBy: studentId });

    // Delete all feedback targeted at this student
    await Feedback.deleteMany({ studentId });

    // Remove this student's records from attendance sessions
    await Attendance.updateMany(
      { 'records.studentId': studentId },
      { $pull: { records: { studentId } } }
    );

    // Delete project requests proposed by this student
    await ProjectRequest.deleteMany({ proposedBy: studentId });

    await User.findByIdAndDelete(studentId);
    return res.status(200).json({ success: true, message: 'Student deleted' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/students (delete all)
const deleteAllStudents = async (req, res, next) => {
  try {
    // Delete everything related to students and groups
    await Message.deleteMany({});
    await Attendance.deleteMany({});
    await Feedback.deleteMany({});
    await File.deleteMany({});
    await DailyDiary.deleteMany({});
    await Notification.deleteMany({ userId: { $in: await User.find({ role: 'student' }).distinct('_id') } });
    await JoinRequest.deleteMany({});
    await GroupRequest.deleteMany({});
    await ProjectRequest.deleteMany({});
    await Project.deleteMany({});
    await Group.deleteMany({});
    await User.deleteMany({ role: 'student' });

    // Unassign all supervisors since groups are gone
    await User.updateMany({ role: 'teacher' }, { $set: { assignedGroups: [] } });

    return res.status(200).json({ success: true, message: 'All students and their data deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTeacher,
  getTeachers,
  deleteTeacher,
  createStudent,
  getStudents,
  forceAssignGroup,
  deleteStudent,
  deleteAllStudents,
};
