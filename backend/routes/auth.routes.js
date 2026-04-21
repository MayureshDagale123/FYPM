const router = require('express').Router();
const upload = require('../middleware/upload');
const verifyToken = require('../middleware/verifyToken');
const {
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
} = require('../controllers/auth.controller');

router.post('/register', upload.single('marksheet'), registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/me', verifyToken, getMe);
router.patch('/profile', verifyToken, updateProfile);
router.patch('/marksheet', verifyToken, upload.single('marksheet'), uploadMarksheet);
router.patch('/change-password', verifyToken, changePassword);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', emailValidation, forgotPassword);
router.post('/verify-otp', otpValidation, verifyOTP);
router.post('/reset-password', resetPasswordValidation, resetPassword);

module.exports = router;
