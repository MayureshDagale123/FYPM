import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { useForgotPasswordMutation, useVerifyOTPMutation, useResetPasswordMutation } from '../../features/auth/authApi';
import { fadeInUp } from '../../utils/animations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState({ newPassword: false, confirmPassword: false });

  const [forgotPassword, { isLoading: sending }] = useForgotPasswordMutation();
  const [verifyOTP, { isLoading: verifying }] = useVerifyOTPMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    try {
      await forgotPassword({ email }).unwrap();
      toast.success('OTP sent to your email');
      setStep(2);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send OTP');
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    try {
      await verifyOTP({ email, otp }).unwrap();
      toast.success('OTP verified');
      setStep(3);
    } catch (err) {
      toast.error(err?.data?.message || 'Invalid OTP');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await resetPassword({ email, newPassword }).unwrap();
      toast.success('Password reset successfully');
      setStep(4);
    } catch (err) {
      toast.error(err?.data?.message || 'Reset failed');
    }
  };

  return (
    <div className="min-h-screen flex md:grid md:grid-cols-2">
      {/* Left Panel */}
      <div className="hidden md:flex flex-col items-center justify-center bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-10 right-10 w-32 h-32 rounded-full bg-white/10" />
        <div className="absolute bottom-20 left-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute top-1/2 left-1/4 w-20 h-20 rounded-full bg-white/10" />
        {/* Content */}
        <div className="relative z-10 text-center">
          <div className="text-6xl mb-6">🎓</div>
          <h1 className="text-3xl font-bold text-white mb-3">FYP Management System</h1>
          <p className="text-white/70 text-lg">Secure password recovery in minutes</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex items-center justify-center p-6 md:p-12 bg-gray-50 dark:bg-gray-900 min-h-screen md:min-h-0">
        <motion.div
          variants={fadeInUp}
          initial="initial"
          animate="animate"
          className="w-full max-w-md"
        >
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reset Password</h1>
              {/* Step indicator */}
              <div className="flex items-center gap-2 mt-3">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                      step > s
                        ? 'bg-brand-600'
                        : step === s
                        ? 'bg-brand-400'
                        : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-4" noValidate>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Enter your email to receive an OTP.
                </p>
                <Input
                  label="Email"
                  type="email"
                  required
                  placeholder="example@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
                <Button
                  type="submit"
                  variant="primary"
                  loading={sending}
                  className="w-full"
                >
                  Send OTP
                </Button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOTP} className="space-y-4" noValidate>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Enter the 6-digit OTP sent to <span className="font-medium text-gray-700 dark:text-gray-300">{email}</span>.
                </p>
                <Input
                  label="OTP"
                  type="text"
                  required
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  autoComplete="one-time-code"
                />
                <Button
                  type="submit"
                  variant="primary"
                  loading={verifying}
                  className="w-full"
                >
                  Verify OTP
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  loading={sending}
                  onClick={handleSendOTP}
                  className="w-full text-sm"
                >
                  Resend OTP
                </Button>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleReset} className="space-y-4" noValidate>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Enter your new password.
                </p>

                {/* New Password */}
                <div className="relative">
                  <Input
                    label="New Password"
                    type={show.newPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    inputClassName="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => ({ ...s, newPassword: !s.newPassword }))}
                    className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    aria-label={show.newPassword ? 'Hide password' : 'Show password'}
                  >
                    {show.newPassword ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>

                {/* Confirm Password */}
                <div className="relative">
                  <Input
                    label="Confirm Password"
                    type={show.confirmPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    inputClassName="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => ({ ...s, confirmPassword: !s.confirmPassword }))}
                    className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    aria-label={show.confirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {show.confirmPassword ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  loading={resetting}
                  className="w-full"
                >
                  Reset Password
                </Button>
              </form>
            )}

            {step === 4 && (
              <div className="text-center space-y-4 py-4">
                <div className="text-5xl mb-2">✅</div>
                <p className="text-green-600 dark:text-green-400 font-semibold text-lg">
                  Password reset successfully!
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  You can now sign in with your new password.
                </p>
                <Link
                  to="/login"
                  className="inline-block mt-2 text-brand-600 hover:underline dark:text-brand-400 text-sm font-medium"
                >
                  Back to Login
                </Link>
              </div>
            )}

            {step < 4 && (
              <p className="mt-4 text-sm text-center text-gray-500 dark:text-gray-400">
                <Link to="/login" className="text-brand-600 hover:underline dark:text-brand-400">
                  Back to Login
                </Link>
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
