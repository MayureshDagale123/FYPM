const Feedback = require('../models/Feedback.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');
const createNotification = require('../utils/createNotification');

// GET /api/feedback/my (student)
const getMyFeedback = async (req, res, next) => {
  try {
    const student = await User.findById(req.user.id);
    const query = student?.groupId
      ? {
          $or: [
            { studentId: req.user.id },                          // individual feedback for this student
            { groupId: student.groupId, studentId: null },       // group-wide feedback (no specific target)
          ],
        }
      : { studentId: req.user.id };

    const feedback = await Feedback.find(query)
      .populate('teacherId', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};

// POST /api/feedback (teacher)
const createFeedback = async (req, res, next) => {
  try {
    const { groupId, studentId, type, message } = req.body;

    if (!groupId || !type || !message) {
      return res.status(422).json({ success: false, message: 'groupId, type, and message are required' });
    }

    // Check teacher is supervisor of the group
    const group = await Group.findById(groupId).populate('members', '_id');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }
    if (String(group.supervisor) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not the supervisor of this group' });
    }

    const feedback = await Feedback.create({
      groupId,
      teacherId: req.user.id,
      studentId: studentId || null,
      type,
      message,
    });

    const io = req.app.get('io');

    if (studentId) {
      await createNotification(
        studentId,
        { title: 'New Feedback', message: `You received ${type} feedback from your supervisor.`, type: 'feedback' },
        io
      );
    } else {
      // Notify all group members
      for (const member of group.members) {
        await createNotification(
          member._id,
          { title: 'New Group Feedback', message: `Your supervisor left ${type} feedback for the group.`, type: 'feedback' },
          io
        );
      }
    }

    return res.status(201).json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};

// GET /api/feedback/group/:groupId (teacher)
const getFeedbackByGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const feedback = await Feedback.find({ groupId })
      .populate('teacherId', 'name email')
      .populate('studentId', 'name rollNo')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyFeedback, createFeedback, getFeedbackByGroup };
