const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema(
  {
    groupId: { type: String, required: true, unique: true },
    groupName: { type: String, required: true },
    adminStudent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    isApproved: { type: Boolean, default: false },
    status: { type: String, enum: ['forming', 'active', 'completed'], default: 'forming' },
    department: { type: String, trim: true, default: '' }, // inherited from admin student's department
  },
  { timestamps: true }
);

module.exports = mongoose.model('Group', groupSchema);
