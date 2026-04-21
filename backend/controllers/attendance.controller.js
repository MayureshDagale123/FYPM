const Attendance = require('../models/Attendance.model');
const Group = require('../models/Group.model');
const createNotification = require('../utils/createNotification');

// POST /api/attendance
const submitAttendance = async (req, res, next) => {
  try {
    const { groupId, date, records } = req.body;

    if (!groupId || !date || !records || !Array.isArray(records)) {
      return res.status(422).json({ success: false, message: 'groupId, date, and records are required' });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }
    if (String(group.supervisor) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not the supervisor of this group' });
    }

    const io = req.app.get('io');

    const attendance = await Attendance.findOneAndUpdate(
      { groupId, date: new Date(date) },
      { teacherId: req.user.id, records },
      { upsert: true, new: true }
    );

    for (const record of records) {
      await createNotification(
        record.studentId,
        {
          title: 'Attendance Marked',
          message: `Your attendance for ${new Date(date).toLocaleDateString()} has been marked as ${record.status}.`,
          type: 'attendance',
        },
        io
      );
    }

    return res.status(200).json({ success: true, attendance });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance/:groupId
const getAttendanceByGroup = async (req, res, next) => {
  try {
    const records = await Attendance.find({ groupId: req.params.groupId })
      .populate('records.studentId', 'name rollNo')
      .sort({ date: -1 });

    return res.status(200).json({ success: true, records });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance/:groupId/date/:date
const getAttendanceByDate = async (req, res, next) => {
  try {
    const { groupId, date } = req.params;
    const record = await Attendance.findOne({ groupId, date: new Date(date) })
      .populate('records.studentId', 'name rollNo');

    return res.status(200).json({ success: true, record: record || null });
  } catch (err) {
    next(err);
  }
};

// GET /api/attendance/:groupId/summary — per-student attendance summary
const getAttendanceSummary = async (req, res, next) => {
  try {
    const records = await Attendance.find({ groupId: req.params.groupId }).sort({ date: 1 });

    const totalSessions = records.length;
    if (totalSessions === 0) {
      return res.status(200).json({ success: true, summary: [], totalSessions: 0 });
    }

    // Build per-student summary
    const summaryMap = {};
    for (const session of records) {
      for (const r of session.records) {
        const sid = String(r.studentId);
        if (!summaryMap[sid]) summaryMap[sid] = { present: 0, absent: 0 };
        if (r.status === 'present') summaryMap[sid].present++;
        else summaryMap[sid].absent++;
      }
    }

    const summary = Object.entries(summaryMap).map(([studentId, counts]) => ({
      studentId,
      present: counts.present,
      absent: counts.absent,
      totalSessions,
      percentage: +(((counts.present) / totalSessions) * 100).toFixed(1),
    }));

    return res.status(200).json({ success: true, summary, totalSessions });
  } catch (err) {
    next(err);
  }
};

module.exports = { submitAttendance, getAttendanceByGroup, getAttendanceByDate, getAttendanceSummary };
