const ProjectRequest = require('../models/ProjectRequest.model');
const Project = require('../models/Project.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');
const createNotification = require('../utils/createNotification');

// GET /api/project-requests
const getProjectRequests = async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;

    // Find groups supervised by this teacher
    const supervisedGroupIds = await Group.find({ supervisor: req.user.id }).distinct('_id');

    const requests = await ProjectRequest.find({ status, groupId: { $in: supervisedGroupIds } })
      .populate({
        path: 'groupId',
        select: 'groupId groupName members adminStudent',
        populate: [
          { path: 'members', select: 'name rollNo' },
          { path: 'adminStudent', select: 'name email' },
        ],
      })
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, requests });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/project-requests/:id
const handleProjectRequest = async (req, res, next) => {
  try {
    const { action, adminComment } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(422).json({ success: false, message: 'action must be approve or reject' });
    }

    const request = await ProjectRequest.findById(req.params.id).populate('groupId').populate('submittedBy');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Project request not found' });
    }

    if (!request.groupId || String(request.groupId.supervisor) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: you are not the supervisor of this group' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request already processed' });
    }

    const io = req.app.get('io');

    if (action === 'approve') {
      const project = await Project.create({
        title: request.title,
        description: request.description,
        techStack: request.techStack || [],
        objectives: request.objectives || [],
        groupId: request.groupId._id,
        status: 'approved',
      });

      // Link project to group
      await Group.findByIdAndUpdate(request.groupId._id, { project: project._id });

      request.status = 'approved';
      await request.save();

      // Notify group admin
      await createNotification(
        request.submittedBy._id,
        {
          title: 'Project Proposal Approved',
          message: `Your project proposal "${request.title}" has been approved.`,
          type: 'project_request',
        },
        io
      );

      return res.status(200).json({ success: true, message: 'Project request approved', project });
    }

    // Reject
    request.status = 'rejected';
    if (adminComment) request.adminComment = adminComment;
    await request.save();

    await createNotification(
      request.submittedBy._id,
      {
        title: 'Project Proposal Rejected',
        message: `Your project proposal "${request.title}" has been rejected.${adminComment ? ` Reason: ${adminComment}` : ''}`,
        type: 'project_request',
      },
      io
    );

    return res.status(200).json({ success: true, message: 'Project request rejected' });
  } catch (err) {
    next(err);
  }
};

// GET /api/project-requests/my (student)
const getMyProjectRequests = async (req, res, next) => {
  try {
    const student = await User.findById(req.user.id);
    if (!student || !student.groupId) {
      return res.status(200).json({ success: true, requests: [] });
    }
    const requests = await ProjectRequest.find({ groupId: student.groupId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, requests });
  } catch (err) {
    next(err);
  }
};

// POST /api/project-requests (student — group admin only)
const submitProjectRequest = async (req, res, next) => {
  try {
    const { title, description, techStack, objectives } = req.body;
    // Fetch full user from DB — JWT payload doesn't carry isGroupAdmin/groupId
    const student = await User.findById(req.user.id);
    if (!student) return res.status(404).json({ success: false, message: 'User not found' });

    if (!student.isGroupAdmin) {
      return res.status(403).json({ success: false, message: 'Only group admin can submit' });
    }
    const group = await Group.findById(student.groupId);
    if (!group || !group.isApproved) {
      return res.status(400).json({ success: false, message: 'Group must be approved first' });
    }
    if (!group.supervisor) {
      return res.status(400).json({ success: false, message: 'A supervisor must be assigned to your group before submitting a project proposal.' });
    }
    const existing = await ProjectRequest.findOne({ groupId: group._id, status: 'pending' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A pending request already exists' });
    }
    const approved = await Project.findOne({ groupId: group._id, status: 'approved' });
    if (approved) {
      return res.status(400).json({ success: false, message: 'Group already has an approved project' });
    }
    const request = await ProjectRequest.create({
      groupId: group._id,
      submittedBy: student._id,
      title,
      description,
      techStack: techStack || [],
      objectives: objectives || [],
      status: 'pending',
    });

    // Notify supervisor
    const io = req.app.get('io');
    await createNotification(
      group.supervisor,
      {
        title: 'New Project Proposal',
        message: `${group.groupName} submitted a project proposal: "${title}".`,
        type: 'project_request',
      },
      io
    );

    return res.status(201).json({ success: true, request });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjectRequests, handleProjectRequest, getMyProjectRequests, submitProjectRequest };
