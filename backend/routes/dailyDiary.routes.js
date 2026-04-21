const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const { upsertEntry, getMyEntries, deleteEntry, getStudentEntries } = require('../controllers/dailyDiary.controller');

router.use(verifyToken);

// Student routes
router.post('/', authorizeRole('student'), upsertEntry);
router.get('/my', authorizeRole('student'), getMyEntries);
router.delete('/:id', authorizeRole('student'), deleteEntry);

// Teacher routes
router.get('/student/:studentId', authorizeRole('teacher'), getStudentEntries);

module.exports = router;
