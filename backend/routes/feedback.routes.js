const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const { getMyFeedback, createFeedback, getFeedbackByGroup } = require('../controllers/feedback.controller');

router.get('/my', verifyToken, authorizeRole('student'), getMyFeedback);
router.post('/', verifyToken, authorizeRole('teacher'), createFeedback);
router.get('/group/:groupId', verifyToken, authorizeRole('teacher'), getFeedbackByGroup);

module.exports = router;
