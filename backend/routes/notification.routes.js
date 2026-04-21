const router = require('express').Router();
const verifyToken = require('../middleware/verifyToken');
const { getNotifications, markRead, markAllRead, deleteNotification } = require('../controllers/notification.controller');

router.use(verifyToken);
router.get('/', getNotifications);
router.patch('/mark-all-read', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/:id', deleteNotification);

module.exports = router;
