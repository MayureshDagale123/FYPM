const GroupRequest = require('../models/GroupRequest.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');
const createNotification = require('../utils/createNotification');
const { getDeptAbbr } = require('../utils/deptAbbr');

// GET /api/group-requests
const getGroupRequests = async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;

    // Find student IDs in the admin's department
    const deptStudentIds = await User.find({ role: 'student', department: req.adminDept }).distinct('_id');

    const requests = await GroupRequest.find({ status, requestedBy: { $in: deptStudentIds } })
      .populate('requestedBy', 'name email rollNo department previousMarks')
      .populate('members', 'name email rollNo department previousMarks')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, requests });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/group-requests/:id
const handleGroupRequest = async (req, res, next) => {
  try {
    const { action } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(422).json({ success: false, message: 'action must be approve or reject' });
    }

    const request = await GroupRequest.findById(req.params.id)
      .populate('requestedBy')
      .populate('members');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Group request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request already processed' });
    }

    if (action === 'approve') {
      // Department ownership check
      if (request.requestedBy.department !== req.adminDept) {
        return res.status(403).json({ success: false, message: 'Forbidden: resource belongs to a different department' });
      }

      // Only block if a member belongs to a DIFFERENT already-approved group
      // (members of the forming group will have groupId set — that's expected)
      const memberIds = request.members.map((m) => m._id);
      const conflicting = await User.find({
        _id: { $in: memberIds },
        groupId: { $ne: null },
      }).populate('groupId', 'isApproved');

      const blockers = conflicting.filter(
        (u) => u.groupId && u.groupId.isApproved === true
      );

      if (blockers.length > 0) {
        return res.status(400).json({
          success: false,
          message: `${blockers.map((b) => b.name).join(', ')} already belong to an approved group`,
        });
      }

      // Auto-generate groupId — per-department sequential naming
      const adminDept = req.adminDept;
      const count = await Group.countDocuments({ department: adminDept, isApproved: true });
      const padded = String(count + 1).padStart(3, '0');
      const groupId = `GRP-${getDeptAbbr(adminDept)}-${padded}`;
      const groupName = `Group ${padded}`;

      // Check if the group admin already has a forming group (from JoinRequest flow)
      // If so, upgrade that group instead of creating a new one
      const existingGroup = await Group.findOne({
        adminStudent: request.requestedBy._id,
        isApproved: false,
      });

      let group;
      if (existingGroup) {
        // Upgrade the existing forming group
        existingGroup.groupId = groupId;
        existingGroup.groupName = groupName;
        existingGroup.isApproved = true;
        existingGroup.status = 'active';
        existingGroup.department = request.requestedBy.department || '';
        await existingGroup.save();
        group = existingGroup;
      } else {
        group = await Group.create({
          groupId,
          groupName,
          adminStudent: request.requestedBy._id,
          members: memberIds,
          status: 'active',
          isApproved: true,
          department: request.requestedBy.department || '',
        });
      }

      // Set groupId on all member User documents
      await User.updateMany({ _id: { $in: memberIds } }, { $set: { groupId: group._id } });

      // Set isGroupAdmin on requestedBy
      await User.findByIdAndUpdate(request.requestedBy._id, { isGroupAdmin: true });

      request.status = 'approved';
      await request.save();

      // Notify requestedBy
      const io = req.app.get('io');
      await createNotification(
        request.requestedBy._id,
        {
          title: 'Group Request Approved',
          message: `Your group request has been approved. Your group is ${groupName}.`,
          type: 'group_request',
        },
        io
      );

      // Tell all group members to refresh their profile (groupId is now set)
      if (io) {
        memberIds.forEach((id) => io.to(id.toString()).emit('profile_updated'));
      }

      return res.status(200).json({ success: true, message: 'Group request approved', group });
    }

    // Reject
    request.status = 'rejected';
    await request.save();

    const io = req.app.get('io');
    await createNotification(
      request.requestedBy._id,
      {
        title: 'Group Request Rejected',
        message: 'Your group request has been rejected by the admin.',
        type: 'group_request',
      },
      io
    );

    return res.status(200).json({ success: true, message: 'Group request rejected' });
  } catch (err) {
    next(err);
  }
};

// POST /api/group-requests (student — group admin only)
const submitGroupRequest = async (req, res, next) => {
  try {
    // Fetch full user from DB — JWT payload doesn't carry isGroupAdmin/groupId
    const student = await User.findById(req.user.id);
    if (!student) return res.status(404).json({ success: false, message: 'User not found' });

    if (!student.isGroupAdmin) {
      return res.status(403).json({ success: false, message: 'Only the group admin can submit a group request' });
    }

    const group = await Group.findById(student.groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    if (group.isApproved) {
      return res.status(400).json({ success: false, message: 'Group is already approved' });
    }

    const existing = await GroupRequest.findOne({ requestedBy: student._id, status: 'pending' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A pending group request already exists' });
    }

    const groupRequest = await GroupRequest.create({
      requestedBy: student._id,
      members: group.members,
      status: 'pending',
    });

    // Notify admins in the same department
    const io = req.app.get('io');
    const admins = await User.find({ role: 'admin', department: student.department }).select('_id');
    for (const admin of admins) {
      await createNotification(
        admin._id,
        {
          title: 'New Group Request',
          message: `${student.name} submitted a group request for approval.`,
          type: 'group_request',
        },
        io
      );
    }

    return res.status(201).json({ success: true, groupRequest });
  } catch (err) {
    next(err);
  }
};

// GET /api/group-requests/my (student)
const getMyGroupRequest = async (req, res, next) => {
  try {
    const groupRequest = await GroupRequest.findOne({ requestedBy: req.user.id })
      .populate('members', 'name rollNo email department previousMarks')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, groupRequest });
  } catch (err) {
    next(err);
  }
};

module.exports = { getGroupRequests, handleGroupRequest, submitGroupRequest, getMyGroupRequest };
