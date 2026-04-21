const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const { getProjects, setDeadline, markProjectComplete } = require('../controllers/project.controller');

router.use(verifyToken);
router.get('/', authorizeRole('admin'), getProjects);
router.patch('/:id/deadline', authorizeRole('admin'), setDeadline);
router.patch('/:id/complete', authorizeRole('teacher'), markProjectComplete);

module.exports = router;
