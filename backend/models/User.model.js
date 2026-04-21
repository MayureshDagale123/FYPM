const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'student', 'teacher'], required: true },
    department: { type: String, trim: true },
    mobile: { type: String, trim: true },
    profileImage: { type: String },
    refreshToken: { type: String },
    resetOTP: { type: String },
    resetOTPExpiry: { type: Date },
    otpVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    // Student-only fields
    rollNo: { type: String, unique: true, sparse: true },
    previousMarks: { type: Number, min: 0, max: 100 },
    marksheetUrl: { type: String },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    isGroupAdmin: { type: Boolean, default: false },

    // Teacher-only fields
    assignedGroups: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Group' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
