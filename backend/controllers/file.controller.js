const File = require('../models/File.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');
const createNotification = require('../utils/createNotification');

// POST /api/files (student)
const uploadFile = async (req, res, next) => {
  try {
    const { groupId, category } = req.body;

    if (!groupId || !category) {
      return res.status(422).json({ success: false, message: 'groupId and category are required' });
    }

    if (!req.file) {
      return res.status(422).json({ success: false, message: 'File is required' });
    }

    // Lazy-load to avoid crashing server if Cloudinary env vars are missing
    const uploadToCloudinary = require('../utils/uploadToCloudinary');

    let url;
    try {
      const result = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
      url = result.url;
    } catch (cloudErr) {
      const err = new Error('File upload to Cloudinary failed: ' + cloudErr.message);
      err.statusCode = 500;
      return next(err);
    }

    const file = await File.create({
      groupId,
      uploadedBy: req.user.id,
      category,
      fileName: req.file.originalname,
      fileUrl: url,
      fileSize: req.file.size,
    });

    const group = await Group.findById(groupId);
    if (group && group.supervisor) {
      const io = req.app.get('io');
      await createNotification(
        group.supervisor,
        {
          title: 'New File Uploaded',
          message: `A new file "${req.file.originalname}" has been uploaded to your group.`,
          type: 'file_uploaded',
        },
        io
      );
    }

    return res.status(201).json({ success: true, file });
  } catch (err) {
    next(err);
  }
};

// GET /api/files/:groupId (student or teacher)
const getGroupFiles = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = { groupId: req.params.groupId };
    if (category) filter.category = category;

    const files = await File.find(filter)
      .populate('uploadedBy', 'name rollNo')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, files });
  } catch (err) {
    next(err);
  }
};

// GET /api/files/teacher (teacher)
const getTeacherFiles = async (req, res, next) => {
  try {
    const teacher = await User.findById(req.user.id).select('assignedGroups');
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const { groupId, category, dateFrom, dateTo } = req.query;

    const filter = { groupId: { $in: teacher.assignedGroups } };
    if (groupId) filter.groupId = groupId;
    if (category) filter.category = category;
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const files = await File.find(filter)
      .populate('groupId', 'groupName')
      .populate('uploadedBy', 'name rollNo')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, files });
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadFile, getGroupFiles, getTeacherFiles };
