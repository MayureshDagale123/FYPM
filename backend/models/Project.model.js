const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    techStack: [{ type: String, trim: true }],
    objectives: [{ type: String, trim: true }],
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: {
      type: String,
      enum: ['proposed', 'approved', 'rejected', 'in_progress', 'completed'],
      default: 'proposed',
    },
    deadline: { type: Date, default: null },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
