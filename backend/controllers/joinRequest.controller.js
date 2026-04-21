const JoinRequest = require('../models/JoinRequest.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');
const createNotification = require('../utils/createNotification');

// POST /api/join-requests
const sendJoinRequest = async (req, res, next) => {
  try {
    const { toUserId } = req.body;

    // Fetch full user from DB to get current groupId
    const sender = await User.findById(req.user.id);
    if (!sender) return res.status(404).json({ success: false, message: 'User not found' });

    if (sender.groupId) {
      return res.status(400).json({ success: false, message: 'You already belong to a group' });
    }

    if (String(toUserId) === String(sender._id)) {
      return res.status(400).json({ success: false, message: 'Cannot send request to yourself' });
    }

    const recipient = await User.findById(toUserId);
    if (!recipient || recipient.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Block cross-department join requests
    if (sender.department !== recipient.department) {
      return res.status(400).json({ success: false, message: 'You can only send join requests to students in your own department.' });
    }

    // Block if recipient is in an approved group
    if (recipient.groupId) {
      const recipientGroup = await Group.findById(recipient.groupId).select('isApproved');
      if (recipientGroup && recipientGroup.isApproved) {
        return res.status(400).json({ success: false, message: 'That student already belongs to an approved group' });
      }
    }

    const existing = await JoinRequest.findOne({
      $or: [
        { from: sender._id, to: toUserId },
        { from: toUserId, to: sender._id },
      ],
      status: 'pending',
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A pending request already exists between you two' });
    }

    const joinRequest = await JoinRequest.create({ from: sender._id, to: toUserId, status: 'pending' });

    const io = req.app.get('io');
    await createNotification(
      toUserId,
      {
        title: 'New Join Request',
        message: `${sender.name} sent you a join request.`,
        type: 'general',
      },
      io
    );

    return res.status(201).json({ success: true, joinRequest });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/join-requests/:id
const respondToJoinRequest = async (req, res, next) => {
  try {
    const { action } = req.body;
    if (!['accept', 'reject'].includes(action)) {
      return res.status(422).json({ success: false, message: 'action must be accept or reject' });
    }

    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ success: false, message: 'Join request not found' });
    }

    if (String(joinRequest.to) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not authorised to respond to this request' });
    }

    if (joinRequest.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request already processed' });
    }

    const io = req.app.get('io');

    if (action === 'reject') {
      joinRequest.status = 'rejected';
      await joinRequest.save();

      await createNotification(
        joinRequest.from,
        {
          title: 'Join Request Rejected',
          message: `Your join request was rejected.`,
          type: 'general',
        },
        io
      );

      return res.status(200).json({ success: true, message: 'Request rejected' });
    }

    // Accept logic
    const senderUser = await User.findById(joinRequest.from);
    const receiverUser = await User.findById(joinRequest.to);

    if (!senderUser || !receiverUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let group;

    if (!senderUser.groupId && !receiverUser.groupId) {
      // Case A: Neither has a group — receiver (who accepted) becomes admin
      // Use a temporary groupId based on ObjectId — will be replaced with sequential
      // GRP-DEPT-NNN when admin approves the group request
      const tempGroup = new Group({
        groupId: 'TEMP', // placeholder, will be replaced below
        groupName: 'Forming Group',
        adminStudent: receiverUser._id,
        members: [receiverUser._id, senderUser._id],
        status: 'forming',
        isApproved: false,
        department: receiverUser.department || '',
      });
      // Use the MongoDB _id as the temporary groupId to guarantee uniqueness
      tempGroup.groupId = `FORMING-${tempGroup._id}`;
      tempGroup.groupName = `Forming Group`;
      group = await tempGroup.save();

      receiverUser.groupId = group._id;
      receiverUser.isGroupAdmin = true;           // acceptor is admin
      senderUser.groupId = group._id;
      senderUser.isGroupAdmin = false;            // sender is normal member
      await senderUser.save();
      await receiverUser.save();

      // Cancel all other pending requests involving either student
      await JoinRequest.updateMany(
        {
          _id: { $ne: joinRequest._id },
          status: 'pending',
          $or: [{ from: senderUser._id }, { to: senderUser._id }],
        },
        { $set: { status: 'rejected' } }
      );
    } else if (receiverUser.groupId) {
      // Case B: Receiver already has a group — add sender to it
      group = await Group.findById(receiverUser.groupId);
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }

      if (!group.members.map(String).includes(String(senderUser._id))) {
        group.members.push(senderUser._id);
        await group.save();
      }

      senderUser.groupId = group._id;
      senderUser.isGroupAdmin = false;
      await senderUser.save();

      await JoinRequest.updateMany(
        {
          _id: { $ne: joinRequest._id },
          status: 'pending',
          $or: [{ from: senderUser._id }, { to: senderUser._id }],
        },
        { $set: { status: 'rejected' } }
      );
    } else {
      return res.status(400).json({ success: false, message: 'Cannot accept: sender already belongs to a group' });
    }

    joinRequest.status = 'accepted';
    await joinRequest.save();

    await createNotification(
      senderUser._id,
      {
        title: 'Join Request Accepted',
        message: `Your join request was accepted. You are now in ${group.groupName}.`,
        type: 'general',
      },
      io
    );

    // Tell both users to refresh their profile (groupId + isGroupAdmin updated)
    if (io) {
      io.to(senderUser._id.toString()).emit('profile_updated');
      io.to(receiverUser._id.toString()).emit('profile_updated');
    }

    return res.status(200).json({ success: true, group });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/join-requests/:id
const cancelJoinRequest = async (req, res, next) => {
  try {
    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ success: false, message: 'Join request not found' });
    }

    if (String(joinRequest.from) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Only the sender can cancel this request' });
    }

    if (joinRequest.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending requests can be cancelled' });
    }

    await joinRequest.deleteOne();
    return res.status(200).json({ success: true, message: 'Join request cancelled' });
  } catch (err) {
    next(err);
  }
};

// GET /api/join-requests
const getJoinRequests = async (req, res, next) => {
  try {
    const requests = await JoinRequest.find({
      $or: [{ from: req.user.id }, { to: req.user.id }],
    })
      .populate('from', 'name rollNo department previousMarks email')
      .populate('to', 'name rollNo department previousMarks email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, requests });
  } catch (err) {
    next(err);
  }
};

// GET /api/join-requests/available-students
const getStudentsWithoutGroup = async (req, res, next) => {
  try {
    const mongoose = require('mongoose');
    const currentUserId = new mongoose.Types.ObjectId(req.user.id);

    // Find all forming (unapproved) group IDs — students in these groups are still joinable
    const formingGroupIds = await Group.find({ isApproved: false, status: 'forming' }).distinct('_id');

    // Scope results to the requesting student's department
    const requestingStudent = await User.findById(req.user.id).select('department');
    const dept = requestingStudent?.department?.trim();

    // Build base filter
    const filter = {
      role: 'student',
      _id: { $ne: currentUserId },
      $or: [
        { groupId: null },
        { groupId: { $exists: false } },
        { groupId: { $in: formingGroupIds } },
      ],
    };

    // If the student has a department, scope to same department only
    if (dept) {
      filter.department = dept;
    }
    // If no department set (legacy account), return all ungrouped students

    const students = await User.find(filter)
      .select('name rollNo department previousMarks email groupId isGroupAdmin');

    return res.status(200).json({ success: true, students });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sendJoinRequest,
  respondToJoinRequest,
  cancelJoinRequest,
  getJoinRequests,
  getStudentsWithoutGroup,
};
