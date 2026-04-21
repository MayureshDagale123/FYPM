const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult, body } = require('express-validator');
const User = require('../models/User.model');
const { generateAccessToken, generateRefreshToken } = require('../utils/generateTokens');
const sendEmail = require('../utils/sendEmail');

const DEPARTMENTS = [
  'Information Technology',
  'Computer Technology',
  'Electronics and Telecommunications',
  'Electrical',
  'Mechanical',
  'Mechatronics',
  'Polymer',
  'Civil',
  'Automobile',
  'Dress Design',
  'Interior Design',
];

// Validation rules
const registerValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['admin', 'student', 'teacher']).withMessage('Role must be admin, student, or teacher'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const emailValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
];

const otpValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('otp').notEmpty().withMessage('OTP is required'),
];

const resetPasswordValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

// Helper to set refresh token cookie
const setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, role, rollNo, previousMarks, department, mobile } = req.body;

    // Check duplicate email
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    // Admin department + secret check
    if (role === 'admin') {
      if (!department || department.trim() === '') {
        return res.status(422).json({ success: false, message: 'department is required for admin accounts' });
      }
      if (!DEPARTMENTS.includes(department.trim())) {
        return res.status(422).json({ success: false, message: 'Invalid department' });
      }
      if (req.body.adminSecret !== process.env.ADMIN_SECRET) {
        return res.status(403).json({ success: false, message: 'Invalid admin secret' });
      }
    }

    // Teacher secret check
    if (role === 'teacher') {
      if (req.body.teacherSecret !== process.env.TEACHER_SECRET) {
        return res.status(403).json({ success: false, message: 'Invalid teacher secret' });
      }
    }

    // Handle marksheet upload for students (skip if Cloudinary not configured)
    let marksheetUrl;
    if (role === 'student' && req.file) {
      try {
        const uploadToCloudinary = require('../utils/uploadToCloudinary');
        const uploaded = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
        marksheetUrl = uploaded.url;
      } catch (uploadErr) {
        console.warn('Marksheet upload skipped (Cloudinary not configured):', uploadErr.message);
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Build user data
    const userData = {
      name,
      email,
      password: hashedPassword,
      role,
      department: department || '',
      mobile: mobile || '',
      isActive: true,
    };

    if (role === 'student') {
      userData.rollNo = rollNo;
      userData.previousMarks = previousMarks ? Number(previousMarks) : undefined;
      userData.marksheetUrl = marksheetUrl;
      userData.isGroupAdmin = false;
    }
    const user = await User.create(userData);

    return res.status(201).json({
      success: true,
      message: 'Registered successfully',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    await user.save();

    setRefreshCookie(res, refreshToken);

    return res.status(200).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        profileImage: user.profileImage,
        isGroupAdmin: user.isGroupAdmin,
        groupId: user.groupId,
        assignedGroups: user.assignedGroups,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me — returns fresh user data (used after token refresh)
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      '-password -refreshToken -resetOTP -resetOTPExpiry'
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        mobile: user.mobile,
        profileImage: user.profileImage,
        isGroupAdmin: user.isGroupAdmin,
        groupId: user.groupId,
        assignedGroups: user.assignedGroups,
        rollNo: user.rollNo,
        previousMarks: user.previousMarks,
        marksheetUrl: user.marksheetUrl,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
const refresh = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, message: 'No refresh token' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ success: false, message: 'Refresh token mismatch' });
    }

    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);

    user.refreshToken = newRefreshToken;
    await user.save();

    setRefreshCookie(res, newRefreshToken);

    return res.status(200).json({ success: true, accessToken: newAccessToken });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      const user = await User.findOne({ refreshToken: token });
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
    }

    res.clearCookie('refreshToken');
    return res.status(200).json({ success: true, message: 'Logged out' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/auth/profile — update own profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, mobile, department, previousMarks } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name.trim();
    if (mobile !== undefined && mobile !== null) user.mobile = String(mobile).trim();
    if (department !== undefined && department !== null) user.department = String(department).trim();
    if (user.role === 'student' && previousMarks !== undefined && previousMarks !== null && previousMarks !== '') {
      const marks = Number(previousMarks);
      if (!isNaN(marks) && marks >= 0 && marks <= 100) user.previousMarks = marks;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        mobile: user.mobile,
        profileImage: user.profileImage,
        isGroupAdmin: user.isGroupAdmin,
        groupId: user.groupId,
        assignedGroups: user.assignedGroups,
        rollNo: user.rollNo,
        previousMarks: user.previousMarks,
        marksheetUrl: user.marksheetUrl,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/auth/marksheet — upload or replace marksheet
const uploadMarksheet = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(422).json({ success: false, message: 'File is required' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can upload marksheets' });
    }

    const uploadToCloudinary = require('../utils/uploadToCloudinary');
    const uploaded = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
    user.marksheetUrl = uploaded.url;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Marksheet uploaded successfully',
      marksheetUrl: user.marksheetUrl,
    });
  } catch (err) {
    next(err);
  }
};


const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(422).json({ success: false, message: 'currentPassword and newPassword are required' });
    }
    if (newPassword.length < 6) {
      return res.status(422).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    // Don't reveal whether user exists
    if (!user) {
      return res.status(200).json({ success: true, message: 'OTP sent to email' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = await bcrypt.hash(otp, 10);

    user.resetOTP = hashedOtp;
    user.resetOTPExpiry = new Date(Date.now() + 10 * 60 * 1000);
    user.otpVerified = false;
    await user.save();

    await sendEmail({
      to: email,
      subject: 'Password Reset OTP',
      html: `<p>Your OTP for password reset is: <strong>${otp}</strong></p><p>This OTP expires in 10 minutes.</p>`,
    });

    return res.status(200).json({ success: true, message: 'OTP sent to email' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/verify-otp
const verifyOTP = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email, otp } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }

    if (!user.resetOTPExpiry || user.resetOTPExpiry < Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP has expired' });
    }

    const isMatch = await bcrypt.compare(otp, user.resetOTP);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }

    user.otpVerified = true;
    await user.save();

    return res.status(200).json({ success: true, message: 'OTP verified' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, errors: errors.array() });
    }

    const { email, newPassword } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }

    if (!user.otpVerified) {
      return res.status(403).json({ success: false, message: 'OTP not verified' });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.resetOTP = undefined;
    user.resetOTPExpiry = undefined;
    user.otpVerified = false;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  registerValidation,
  login,
  loginValidation,
  getMe,
  updateProfile,
  uploadMarksheet,
  changePassword,
  refresh,
  logout,
  forgotPassword,
  emailValidation,
  verifyOTP,
  otpValidation,
  resetPassword,
  resetPasswordValidation,
};
