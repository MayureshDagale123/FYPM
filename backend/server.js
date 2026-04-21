require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const helmet = require('helmet');
const connectDB = require('./config/db');

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/groups', require('./routes/group.routes'));
app.use('/api/join-requests', require('./routes/joinRequest.routes'));
app.use('/api/group-requests', require('./routes/groupRequest.routes'));
app.use('/api/projects', require('./routes/project.routes'));
app.use('/api/project-requests', require('./routes/projectRequest.routes'));
app.use('/api/messages', require('./routes/message.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/feedback', require('./routes/feedback.routes'));
app.use('/api/attendance', require('./routes/attendance.routes'));
app.use('/api/files', require('./routes/file.routes'));
app.use('/api/diary', require('./routes/dailyDiary.routes'));

// Global error handler (must be last)
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// HTTP server
const server = http.createServer(app);

// Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

// Make io accessible in controllers via req.app.get('io')
app.set('io', io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Join personal userId room + groupId room
  socket.on('join_rooms', async ({ userId, groupId }) => {
    if (userId) {
      socket.join(userId.toString());
    }
    if (groupId) {
      try {
        const Group = require('./models/Group.model');
        const group = await Group.findById(groupId);

        if (!group) {
          socket.emit('error', { message: 'Group not found' });
          return;
        }

        const isMember = group.members.map(String).includes(String(userId));
        const isSupervisor = group.supervisor && String(group.supervisor) === String(userId);

        if (!isMember && !isSupervisor) {
          socket.emit('error', { message: 'Not a member of this group' });
          return;
        }

        socket.join(groupId.toString());
        console.log(`User ${userId} joined group room ${groupId}`);
      } catch (err) {
        console.error('join_rooms error:', err.message);
        socket.emit('error', { message: 'Failed to join room' });
      }
    }
  });

  // Send chat message
  socket.on('send_message', async ({ groupId, senderId, content, senderRole }) => {
    try {
      const Message = require('./models/Message.model');
      const message = await Message.create({
        groupId,
        senderId,
        senderRole,
        content,
      });

      // Populate sender info
      const populated = await Message.findById(message._id)
        .populate('senderId', 'name role');

      // Broadcast to all in the group room
      io.to(groupId.toString()).emit('new_message', populated);
    } catch (err) {
      console.error('send_message error:', err.message);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Start server
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});

module.exports = { io };
