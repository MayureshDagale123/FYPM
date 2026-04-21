const Group = require('../models/Group.model');
const User = require('../models/User.model');
const Project = require('../models/Project.model');
const { assignRoundRobin, assignRoundRobinByDepartment } = require('../utils/roundRobin');
const createNotification = require('../utils/createNotification');

// GET /api/groups (admin)
const getGroups = async (req, res, next) => {
  try {
    const { status, supervisorStatus } = req.query;

    // Scope to admin's department
    const filter = {};
    filter.department = req.adminDept;

    if (status) filter.status = status;
    if (supervisorStatus === 'assigned') filter.supervisor = { $ne: null };
    if (supervisorStatus === 'unassigned') filter.supervisor = null;

    const groups = await Group.find(filter)
      .populate('adminStudent', 'name rollNo')
      .populate('members', 'name rollNo')
      .populate('supervisor', 'name email department')
      .populate('project', 'title description techStack objectives status deadline isCompleted completedAt');

    // Enrich legacy projects missing techStack/objectives from ProjectRequest
    const ProjectRequest = require('../models/ProjectRequest.model');
    const enriched = await Promise.all(groups.map(async (g) => {
      const obj = g.toObject();
      if (obj.project) {
        const hasStack = obj.project.techStack?.length > 0;
        const hasObj = obj.project.objectives?.length > 0;
        if (!hasStack || !hasObj) {
          const pr = await ProjectRequest.findOne({ groupId: g._id, status: 'approved' })
            .select('techStack objectives').lean();
          if (pr) {
            if (!hasStack) obj.project.techStack = pr.techStack || [];
            if (!hasObj) obj.project.objectives = pr.objectives || [];
          }
        }
      }
      return obj;
    }));

    const total = await Group.countDocuments({ department: req.adminDept });
    const active = await Group.countDocuments({ status: 'active', department: req.adminDept });
    const withoutSupervisor = await Group.countDocuments({ isApproved: true, supervisor: null, department: req.adminDept });

    return res.status(200).json({
      success: true,
      groups: enriched,
      stats: { total, active, withoutSupervisor },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/groups/:id/supervisor (admin)
const assignSupervisor = async (req, res, next) => {
  try {
    const { teacherId } = req.body;
    const group = await Group.findById(req.params.id).populate('members', '_id');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    if (group.department !== req.adminDept) {
      return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
    }

    // Only allow supervisor assignment on approved groups
    if (!group.isApproved) {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign supervisor to an unapproved group. Approve the group request first.',
      });
    }

    const io = req.app.get('io');
    const oldSupervisorId = group.supervisor ? String(group.supervisor) : null;

    if (oldSupervisorId) {
      await User.findByIdAndUpdate(oldSupervisorId, { $pull: { assignedGroups: group._id } });
    }

    if (teacherId) {
      const teacher = await User.findById(teacherId);
      if (!teacher || teacher.role !== 'teacher') {
        return res.status(404).json({ success: false, message: 'Teacher not found' });
      }
      await User.findByIdAndUpdate(teacherId, { $addToSet: { assignedGroups: group._id } });
      group.supervisor = teacherId;
      // Promote forming groups to active when supervisor is assigned
      if (group.status === 'forming') group.status = 'active';

      // Notify all group members
      for (const member of group.members) {
        await createNotification(
          member._id,
          { title: 'Supervisor Assigned', message: `${teacher.name} has been assigned as your supervisor.`, type: 'supervisor_assigned' },
          io
        );
      }
      // Notify the teacher
      await createNotification(
        teacherId,
        { title: 'Group Assigned', message: `You have been assigned as supervisor for ${group.groupName}.`, type: 'supervisor_assigned' },
        io
      );
    } else {
      group.supervisor = null;

      // Notify all group members about removal
      for (const member of group.members) {
        await createNotification(
          member._id,
          { title: 'Supervisor Removed', message: `Your supervisor has been removed from ${group.groupName}.`, type: 'supervisor_assigned' },
          io
        );
      }
      // Notify the old supervisor
      if (oldSupervisorId) {
        await createNotification(
          oldSupervisorId,
          { title: 'Group Unassigned', message: `You have been removed as supervisor for ${group.groupName}.`, type: 'supervisor_assigned' },
          io
        );
      }
    }

    await group.save();
    return res.status(200).json({ success: true, message: 'Supervisor updated', group });
  } catch (err) {
    next(err);
  }
};

// GET /api/groups/stats (admin)
const getDashboardStats = async (req, res, next) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student', department: req.adminDept });
    const totalTeachers = await User.countDocuments({ role: 'teacher', department: req.adminDept });
    const totalGroups = await Group.countDocuments({ department: req.adminDept });

    const deptGroupIds = await Group.find({ department: req.adminDept }).distinct('_id');
    const totalProjects = await Project.countDocuments({ group: { $in: deptGroupIds } });

    return res.status(200).json({
      success: true,
      stats: { totalStudents, totalTeachers, totalGroups, totalProjects },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/groups/my (student)
const getMyGroup = async (req, res, next) => {
  try {
    const group = await Group.findOne({ members: req.user.id })
      .populate('members', 'name rollNo email mobile department previousMarks isGroupAdmin')
      .populate('supervisor', 'name email')
      .populate('project', 'title status deadline');

    return res.status(200).json({ success: true, group: group || null });
  } catch (err) {
    next(err);
  }
};

// GET /api/groups/teacher (teacher)
const getTeacherGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({ supervisor: req.user.id })
      .populate('members', 'name rollNo email mobile previousMarks marksheetUrl')
      .populate('project', 'title description techStack objectives status deadline isCompleted completedAt')
      .populate('adminStudent', 'name email');

    // For each group, if project is missing techStack/objectives, pull from ProjectRequest
    const ProjectRequest = require('../models/ProjectRequest.model');
    const enriched = await Promise.all(groups.map(async (g) => {
      const obj = g.toObject();
      if (obj.project) {
        const hasStack = obj.project.techStack?.length > 0;
        const hasObj = obj.project.objectives?.length > 0;
        if (!hasStack || !hasObj) {
          const req = await ProjectRequest.findOne({ groupId: g._id, status: 'approved' })
            .select('techStack objectives').lean();
          if (req) {
            if (!hasStack) obj.project.techStack = req.techStack || [];
            if (!hasObj) obj.project.objectives = req.objectives || [];
          }
        }
      }
      return obj;
    }));

    return res.status(200).json({ success: true, groups: enriched });
  } catch (err) {
    next(err);
  }
};

// POST /api/groups/assign-supervisors — preview (admin)
const previewSupervisorAssignment = async (req, res, next) => {
  try {
    const unassignedGroups = await Group.find({ supervisor: null, isApproved: true, department: req.adminDept });

    if (unassignedGroups.length === 0) {
      // Distinguish between "no approved groups at all" vs "all have supervisors"
      const totalApproved = await Group.countDocuments({ isApproved: true, department: req.adminDept });
      const message = totalApproved === 0
        ? 'No approved groups found in your department'
        : 'All groups already have supervisors';
      return res.status(200).json({
        success: true,
        message,
        assignments: [],
        unassignable: [],
      });
    }

    const teachers = await User.find({ role: 'teacher', isActive: true }).select('name department assignedGroups');

    if (teachers.length === 0) {
      return res.status(400).json({ success: false, message: 'No active teachers found' });
    }

    const offset = Number(req.body.offset) || 0;
    const { assignments, unassignable } = assignRoundRobinByDepartment(unassignedGroups, teachers, offset);

    return res.status(200).json({ success: true, assignments, unassignable, offset });
  } catch (err) {
    next(err);
  }
};

// POST /api/groups/confirm-supervisors — confirm (admin)
const confirmSupervisorAssignment = async (req, res, next) => {
  try {
    const { assignments } = req.body;
    if (!assignments || !Array.isArray(assignments)) {
      return res.status(422).json({ success: false, message: 'assignments array is required' });
    }

    const io = req.app.get('io');

    for (const { groupId, teacherId } of assignments) {
      const group = await Group.findById(groupId).populate('adminStudent', '_id');
      const teacher = await User.findById(teacherId);
      if (!group || !teacher) continue;

      // Skip groups from other departments
      if (group.department !== req.adminDept) continue;

      if (group.supervisor) {
        await User.findByIdAndUpdate(group.supervisor, { $pull: { assignedGroups: group._id } });
      }

      group.supervisor = teacherId;
      // Promote forming groups to active when supervisor is assigned
      if (group.status === 'forming') group.status = 'active';
      await group.save();
      await User.findByIdAndUpdate(teacherId, { $addToSet: { assignedGroups: group._id } });

      // Notify all group members
      const fullGroup = await Group.findById(groupId).populate('members', '_id');
      for (const member of fullGroup.members) {
        await createNotification(
          member._id,
          { title: 'Supervisor Assigned', message: `${teacher.name} has been assigned as your supervisor.`, type: 'supervisor_assigned' },
          io
        );
      }

      // Notify the teacher
      await createNotification(
        teacherId,
        { title: 'Group Assigned', message: `You have been assigned as supervisor for ${group.groupName}.`, type: 'supervisor_assigned' },
        io
      );
    }

    return res.status(200).json({ success: true, message: 'Supervisors assigned successfully' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/groups/:id/remove-members (admin)
const removeMembers = async (req, res, next) => {
  try {
    const { memberIds } = req.body;
    if (!Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(422).json({ success: false, message: 'memberIds array is required' });
    }

    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    if (group.department !== req.adminDept) {
      return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
    }

    // Remove selected members from group
    group.members = group.members.filter((m) => !memberIds.includes(String(m)));

    // If admin student is being removed, clear adminStudent and demote
    const removingAdmin = memberIds.includes(String(group.adminStudent));
    if (removingAdmin) {
      group.adminStudent = group.members.length > 0 ? group.members[0] : null;
    }

    await group.save();

    // Reset groupId and isGroupAdmin on removed students
    await User.updateMany(
      { _id: { $in: memberIds } },
      { $set: { groupId: null, isGroupAdmin: false } }
    );

    // If the removed student was admin, promote the new first member
    if (removingAdmin && group.adminStudent) {
      await User.findByIdAndUpdate(group.adminStudent, { isGroupAdmin: true });
    }

    const io = req.app.get('io');

    // Notify each removed student
    for (const memberId of memberIds) {
      await createNotification(
        memberId,
        {
          title: 'Removed from Group',
          message: `You have been removed from ${group.groupName} by the admin.`,
          type: 'member_removed',
        },
        io
      );
    }

    // Notify the supervisor if one is assigned
    if (group.supervisor) {
      const removedUsers = await User.find({ _id: { $in: memberIds } }).select('name').lean();
      const names = removedUsers.map((u) => u.name).join(', ');
      await createNotification(
        group.supervisor,
        {
          title: 'Group Members Removed',
          message: `${names} ${removedUsers.length === 1 ? 'has' : 'have'} been removed from ${group.groupName} by the admin.`,
          type: 'member_removed',
        },
        io
      );
    }

    return res.status(200).json({ success: true, message: 'Members removed successfully' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/groups/all (admin)
const deleteAllGroups = async (req, res, next) => {
  try {
    const GroupRequest = require('../models/GroupRequest.model');
    const ProjectRequest = require('../models/ProjectRequest.model');
    const Project = require('../models/Project.model');
    const JoinRequest = require('../models/JoinRequest.model');

    // Get IDs of groups in the admin's department
    const deptGroups = await Group.find({ department: req.adminDept }).select('_id');
    const deptGroupIds = deptGroups.map((g) => g._id);

    // Delete groups and related documents scoped to this department
    await Group.deleteMany({ department: req.adminDept });
    await GroupRequest.deleteMany({ group: { $in: deptGroupIds } });
    await ProjectRequest.deleteMany({ groupId: { $in: deptGroupIds } });
    await Project.deleteMany({ group: { $in: deptGroupIds } });
    // Join requests are student-to-student, not group-scoped — delete all
    await JoinRequest.deleteMany({});

    // Reset only students in this department
    await User.updateMany(
      { role: 'student', department: req.adminDept },
      { $set: { groupId: null, isGroupAdmin: false } }
    );

    // Clear only teachers in this department
    await User.updateMany(
      { role: 'teacher', department: req.adminDept },
      { $set: { assignedGroups: [] } }
    );

    return res.status(200).json({ success: true, message: 'All groups deleted' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/groups/:id (admin)
const deleteGroup = async (req, res, next) => {
  try {
    const GroupRequest = require('../models/GroupRequest.model');
    const ProjectRequest = require('../models/ProjectRequest.model');
    const Project = require('../models/Project.model');
    const JoinRequest = require('../models/JoinRequest.model');
    const Message = require('../models/Message.model');
    const Attendance = require('../models/Attendance.model');
    const Feedback = require('../models/Feedback.model');
    const File = require('../models/File.model');
    const DailyDiary = require('../models/DailyDiary.model');

    const group = await Group.findById(req.params.id).populate('members', '_id name');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    if (group.department !== req.adminDept) {
      return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
    }

    const groupId = group._id;
    const memberIds = group.members.map((m) => m._id);
    const io = req.app.get('io');

    // Cascade delete all associated data
    await GroupRequest.deleteMany({ group: groupId });
    await ProjectRequest.deleteMany({ groupId: groupId });
    await Project.deleteMany({ group: groupId });
    await JoinRequest.deleteMany({ group: groupId });
    await Message.deleteMany({ groupId: groupId });
    await Attendance.deleteMany({ groupId: groupId });
    await Feedback.deleteMany({ groupId: groupId });
    await File.deleteMany({ groupId: groupId });
    await DailyDiary.deleteMany({ groupId: groupId });

    // Reset all member users
    await User.updateMany(
      { _id: { $in: memberIds } },
      { $set: { groupId: null, isGroupAdmin: false } }
    );

    // Remove group from supervisor's assignedGroups
    if (group.supervisor) {
      await User.findByIdAndUpdate(group.supervisor, { $pull: { assignedGroups: groupId } });
    }

    // Send notification to each former member
    for (const memberId of memberIds) {
      await createNotification(
        memberId,
        {
          title: 'Group Deleted',
          message: `Your group "${group.groupName}" has been deleted by the admin.`,
          type: 'general',
        },
        io
      );
      // Emit profile_updated so frontend refetches user data
      if (io) io.to(String(memberId)).emit('profile_updated');
    }

    await Group.findByIdAndDelete(groupId);

    return res.status(200).json({ success: true, message: 'Group deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getGroups,
  assignSupervisor,
  getDashboardStats,
  getMyGroup,
  getTeacherGroups,
  previewSupervisorAssignment,
  confirmSupervisorAssignment,
  deleteAllGroups,
  deleteGroup,
  removeMembers,
};
