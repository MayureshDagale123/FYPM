const Message = require('../models/Message.model');
const Group = require('../models/Group.model');

// GET /api/messages/:groupId — last 50 messages sorted oldest first
const getMessages = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found' });

    const isMember = group.members.map(String).includes(String(userId));
    const isSupervisor = group.supervisor && String(group.supervisor) === String(userId);

    if (!isMember && !isSupervisor) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const messages = await Message.find({ groupId })
      .sort({ createdAt: 1 })
      .limit(50)
      .populate('senderId', 'name role');

    return res.status(200).json({ success: true, messages });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMessages };
