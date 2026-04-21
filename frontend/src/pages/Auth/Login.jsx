import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { useLoginMutation } from '../../features/auth/authApi';
import { setCredentials } from '../../features/auth/authSlice';
import { studentApi } from '../../features/student/studentApi';
import { teacherApi } from '../../features/teacher/teacherApi';
import { adminApi } from '../../features/admin/adminApi';
import { fadeInUp } from '../../utils/animations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.email.trim()) newErrors.email = 'Email is required';
    if (!form.password.trim()) newErrors.password = 'Password is required';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

    try {
      const res = await login(form).unwrap();
      const { accessToken } = res;

      // Reset ALL cached API data from any previous session before setting new credentials
      dispatch(studentApi.util.resetApiState());
      dispatch(teacherApi.util.resetApiState());
      dispatch(adminApi.util.resetApiState());

      // Fetch fresh user profile so groupId / isGroupAdmin are current
      let freshUser = res.user;
      try {
        const meRes = await fetch(`${BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          credentials: 'include',
        });
        const meData = await meRes.json();
        if (meData.success && meData.user) freshUser = meData.user;
      } catch (_) { /* fallback to login response user */ }

      dispatch(setCredentials({ user: freshUser, accessToken }));
      toast.success('Logged in successfully');
      const role = freshUser.role;
      if (role === 'admin') navigate('/admin/dashboard');
      else if (role === 'teacher') navigate('/teacher/dashboard');
      else navigate('/student/dashboard');
    } catch (err) {
      toast.error(err?.data?.message || 'Login failed');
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
          <p className="text-white/70 text-lg">Streamline your Final Year Project journey</p>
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
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome back</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Sign in to your account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className={errors.email ? 'animate-shake' : ''}>
                <Input
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="example@gmail.com"
                  error={errors.email}
                  autoComplete="email"
                />
              </div>

              <div className={errors.password ? 'animate-shake' : ''}>
                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="••••••••"
                    error={errors.password}
                    autoComplete="current-password"
                    inputClassName="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                className="w-full"
              >
                Sign In
              </Button>
            </form>

            <p className="mt-4 text-sm text-center text-gray-500 dark:text-gray-400">
              <Link to="/forgot-password" className="text-brand-600 hover:underline dark:text-brand-400">
                Forgot password?
              </Link>
            </p>
            <p className="mt-2 text-sm text-center text-gray-500 dark:text-gray-400">
              No account?{' '}
              <Link to="/register" className="text-brand-600 hover:underline dark:text-brand-400">
                Register
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
