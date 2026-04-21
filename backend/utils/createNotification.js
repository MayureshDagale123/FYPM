// Will be fully implemented in Task 10
const Notification = require('../models/Notification.model');

const createNotification = async (userId, payload, io) => {
  try {
    const notification = await Notification.create({
      userId,
      title: payload.title,
      message: payload.message,
      type: payload.type || 'general',
      link: payload.link || '',
    });
    if (io) {
      io.to(userId.toString()).emit('notification', notification);
    }
    return notification;
  } catch (err) {
    console.error('createNotification error:', err.message);
  }
};

module.exports = createNotification;
