const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const {
  sendJoinRequest,
  respondToJoinRequest,
  cancelJoinRequest,
  getJoinRequests,
  getStudentsWithoutGroup,
} = require('../controllers/joinRequest.controller');

router.use(verifyToken, authorizeRole('student'));
router.get('/available-students', getStudentsWithoutGroup);
router.get('/', getJoinRequests);
router.post('/', sendJoinRequest);
router.patch('/:id', respondToJoinRequest);
router.delete('/:id', cancelJoinRequest);

module.exports = router;
