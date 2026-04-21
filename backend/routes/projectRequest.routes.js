const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const {
  getProjectRequests,
  handleProjectRequest,
  getMyProjectRequests,
  submitProjectRequest,
} = require('../controllers/projectRequest.controller');

// Student routes (must come before /:id)
router.get('/my', verifyToken, authorizeRole('student'), getMyProjectRequests);
router.post('/', verifyToken, authorizeRole('student'), submitProjectRequest);

// Teacher routes
router.get('/', verifyToken, authorizeRole('teacher'), getProjectRequests);
router.patch('/:id', verifyToken, authorizeRole('teacher'), handleProjectRequest);

module.exports = router;
