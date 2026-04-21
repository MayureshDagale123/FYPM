const Project = require('../models/Project.model');
const Group = require('../models/Group.model');
const createNotification = require('../utils/createNotification');

// GET /api/projects (admin)
const getProjects = async (req, res, next) => {
  try {
    const { search, groupName } = req.query;
    const filter = {};

    if (search) filter.title = { $regex: search, $options: 'i' };

    let projects = await Project.find(filter)
      .populate({
        path: 'groupId',
        select: 'groupId groupName adminStudent',
        populate: { path: 'adminStudent', select: 'name email' },
      })
      .populate('supervisor', 'name email')
      .sort({ createdAt: -1 });

    if (groupName) {
      projects = projects.filter(
        (p) => p.groupId && p.groupId.groupName &&
          p.groupId.groupName.toLowerCase().includes(groupName.toLowerCase())
      );
    }

    return res.status(200).json({ success: true, projects });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/projects/:id/deadline (admin)
const setDeadline = async (req, res, next) => {
  try {
    const { deadline } = req.body;
    if (!deadline) {
      return res.status(422).json({ success: false, message: 'deadline is required' });
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { deadline: new Date(deadline) },
      { new: true }
    );

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    return res.status(200).json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/projects/:id/complete (teacher)
const markProjectComplete = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Verify teacher is the supervisor of the group that owns this project
    const group = await Group.findById(project.groupId);
    if (!group || String(group.supervisor) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not the supervisor of this project' });
    }

    if (project.isCompleted) {
      return res.status(400).json({ success: false, message: 'Project already completed' });
    }

    project.isCompleted = true;
    project.completedAt = new Date();
    project.status = 'completed';
    await project.save();

    await group.updateOne({ status: 'completed' });
    await group.populate('members', '_id');

    const io = req.app.get('io');

    if (group) {
      for (const member of group.members) {
        await createNotification(
          member._id,
          {
            title: 'Project Completed',
            message: `Your project "${project.title}" has been marked as completed by your supervisor.`,
            type: 'general',
          },
          io
        );
      }
    }

    return res.status(200).json({ success: true, project });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProjects, setDeadline, markProjectComplete };
