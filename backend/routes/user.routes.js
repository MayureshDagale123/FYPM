const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const requireSameDept = require('../middleware/requireSameDept');
const {
  createTeacher,
  getTeachers,
  deleteTeacher,
  createStudent,
  getStudents,
  forceAssignGroup,
  deleteStudent,
  deleteAllStudents,
} = require('../controllers/user.controller');

router.use(verifyToken, authorizeRole('admin'), requireSameDept);

router.post('/teachers', createTeacher);
router.get('/teachers', getTeachers);
router.delete('/teachers/:id', deleteTeacher);

router.post('/students', createStudent);
router.get('/students', getStudents);
router.patch('/students/:id/assign-group', forceAssignGroup);
router.delete('/students', deleteAllStudents);
router.delete('/students/:id', deleteStudent);

module.exports = router;
