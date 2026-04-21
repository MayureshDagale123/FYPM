const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const { submitAttendance, getAttendanceByGroup, getAttendanceByDate, getAttendanceSummary } = require('../controllers/attendance.controller');

router.use(verifyToken);
router.post('/', authorizeRole('teacher'), submitAttendance);
router.get('/:groupId/summary', authorizeRole('teacher', 'student'), getAttendanceSummary);
router.get('/:groupId/date/:date', authorizeRole('teacher', 'student'), getAttendanceByDate);
router.get('/:groupId', authorizeRole('teacher', 'student'), getAttendanceByGroup);

module.exports = router;
