const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const requireSameDept = require('../middleware/requireSameDept');
const {
  getGroupRequests,
  handleGroupRequest,
  submitGroupRequest,
  getMyGroupRequest,
} = require('../controllers/groupRequest.controller');

// Student routes (must come before /:id to avoid conflicts)
router.get('/my', verifyToken, authorizeRole('student'), getMyGroupRequest);
router.post('/', verifyToken, authorizeRole('student'), submitGroupRequest);

// Admin routes
router.get('/', verifyToken, authorizeRole('admin'), requireSameDept, getGroupRequests);
router.patch('/:id', verifyToken, authorizeRole('admin'), requireSameDept, handleGroupRequest);

module.exports = router;
