const DailyDiary = require('../models/DailyDiary.model');
const Group = require('../models/Group.model');
const User = require('../models/User.model');

// Helper — verify student belongs to a group with a supervisor assigned
const getStudentGroup = async (studentId) => {
  const group = await Group.findOne({ members: studentId, supervisor: { $ne: null } });
  return group;
};

// POST /api/diary — student creates/updates an entry for a date
const upsertEntry = async (req, res, next) => {
  try {
    const { date, title, content, hoursWorked, tags } = req.body;
    const studentId = req.user.id;

    if (!date || !title || !content) {
      return res.status(422).json({ success: false, message: 'date, title, and content are required' });
    }

    const group = await getStudentGroup(studentId);
    if (!group) {
      return res.status(403).json({ success: false, message: 'Daily diary is only available after a supervisor is assigned to your group' });
    }

    const entryDate = new Date(date);
    entryDate.setHours(0, 0, 0, 0);

    const entry = await DailyDiary.findOneAndUpdate(
      { student: studentId, date: entryDate },
      { student: studentId, group: group._id, date: entryDate, title, content, hoursWorked: hoursWorked || 0, tags: tags || [] },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ success: true, entry });
  } catch (err) {
    next(err);
  }
};

// GET /api/diary/my — student gets own entries
const getMyEntries = async (req, res, next) => {
  try {
    const studentId = req.user.id;

    const group = await getStudentGroup(studentId);
    if (!group) {
      return res.status(403).json({ success: false, message: 'Daily diary is only available after a supervisor is assigned to your group' });
    }

    const entries = await DailyDiary.find({ student: studentId })
      .sort({ date: -1 });

    return res.status(200).json({ success: true, entries });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/diary/:id — student deletes own entry
const deleteEntry = async (req, res, next) => {
  try {
    const entry = await DailyDiary.findById(req.params.id);
    if (!entry) return res.status(404).json({ success: false, message: 'Entry not found' });
    if (String(entry.student) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Not your entry' });
    }
    await DailyDiary.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Entry deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /api/diary/student/:studentId — teacher views a specific student's entries
const getStudentEntries = async (req, res, next) => {
  try {
    const teacherId = req.user.id;
    const { studentId } = req.params;

    // Verify teacher is supervisor of the student's group
    const group = await Group.findOne({ members: studentId, supervisor: teacherId });
    if (!group) {
      return res.status(403).json({ success: false, message: 'You are not the supervisor of this student\'s group' });
    }

    const entries = await DailyDiary.find({ student: studentId })
      .populate('student', 'name rollNo email')
      .sort({ date: -1 });

    return res.status(200).json({ success: true, entries });
  } catch (err) {
    next(err);
  }
};

module.exports = { upsertEntry, getMyEntries, deleteEntry, getStudentEntries };
