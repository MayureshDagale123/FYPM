const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const authorizeRole = require('../middleware/authorizeRole');
const upload = require('../middleware/upload');
const { uploadFile, getGroupFiles, getTeacherFiles } = require('../controllers/file.controller');

router.use(verifyToken);
// teacher route must come before /:groupId to avoid conflict
router.get('/teacher', authorizeRole('teacher'), getTeacherFiles);
router.post('/', authorizeRole('student'), upload.single('file'), uploadFile);
router.get('/:groupId', authorizeRole('student', 'teacher'), getGroupFiles);

module.exports = router;
