const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const requireSameDept = require('../middleware/requireSameDept');
const {
  getGroups,
  assignSupervisor,
  getDashboardStats,
  getMyGroup,
  getTeacherGroups,
  previewSupervisorAssignment,
  confirmSupervisorAssignment,
  deleteAllGroups,
  deleteGroup,
  removeMembers,
} = require('../controllers/group.controller');

router.use(verifyToken);
router.get('/stats', authorizeRole('admin'), requireSameDept, getDashboardStats);
router.get('/my', authorizeRole('student'), getMyGroup);
router.get('/teacher', authorizeRole('teacher'), getTeacherGroups);
router.post('/assign-supervisors', authorizeRole('admin'), requireSameDept, previewSupervisorAssignment);
router.post('/confirm-supervisors', authorizeRole('admin'), requireSameDept, confirmSupervisorAssignment);
router.delete('/all', authorizeRole('admin'), requireSameDept, deleteAllGroups);
router.get('/', authorizeRole('admin'), requireSameDept, getGroups);
router.patch('/:id/supervisor', authorizeRole('admin'), requireSameDept, assignSupervisor);
router.patch('/:id/remove-members', authorizeRole('admin'), requireSameDept, removeMembers);
router.delete('/:id', authorizeRole('admin'), requireSameDept, deleteGroup);

module.exports = router;
