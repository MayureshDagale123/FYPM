const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const { getMessages } = require('../controllers/message.controller');

router.use(verifyToken);
router.get('/:groupId', getMessages);

module.exports = router;
