import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { useRegisterMutation } from '../../features/auth/authApi';
import { DEPARTMENTS } from '../../utils/departments';
import { fadeInUp } from '../../utils/animations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

function PasswordField({ label, value, onChange, show, onToggle, placeholder = '••••••••', required = true, error }) {
  return (
    <div className={error ? 'animate-shake' : ''}>
      <div className="relative">
        <Input
          label={label}
          type={show ? 'text' : 'password'}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="new-password"
          error={error}
          inputClassName="pr-10"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', role: 'student',
    rollNo: '', previousMarks: '', department: '', mobile: '',
    adminSecret: '', teacherSecret: '',
  });
  const [marksheetFile, setMarksheetFile] = useState(null);
  const [show, setShow] = useState({ password: false, confirm: false, adminSecret: false, teacherSecret: false });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const [register, { isLoading }] = useRegisterMutation();

  const toggle = (key) => setShow((s) => ({ ...s, [key]: !s[key] }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Name is required';
    if (!form.email.trim()) newErrors.email = 'Email is required';
    if (!form.password.trim()) newErrors.password = 'Password is required';
    if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});

    if (form.role === 'admin' && !form.department) {
      toast.error('Department is required for admin accounts');
      return;
    }

    const fd = new FormData();
    fd.append('name', form.name);
    fd.append('email', form.email);
    fd.append('password', form.password);
    fd.append('role', form.role);

    if (form.role === 'student') {
      fd.append('rollNo', form.rollNo);
      fd.append('previousMarks', form.previousMarks);
      fd.append('department', form.department);
      fd.append('mobile', form.mobile);
      if (marksheetFile) fd.append('marksheet', marksheetFile);
    }

    if (form.role === 'teacher') {
      fd.append('department', form.department);
      fd.append('mobile', form.mobile);
      fd.append('teacherSecret', form.teacherSecret);
    }

    if (form.role === 'admin') {
      fd.append('department', form.department);
      fd.append('mobile', form.mobile);
      fd.append('adminSecret', form.adminSecret);
    }

    try {
      await register(fd).unwrap();
      toast.success('Registered successfully');
      navigate('/login');
    } catch (err) {
      toast.error(err?.data?.message || err?.data?.errors?.[0]?.msg || 'Registration failed');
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
          <p className="text-white/70 text-lg">Join thousands of students managing their FYP</p>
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
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create Account</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Fill in your details to get started</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* Role */}
              <Input
                label="Role"
                type="select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </Input>

              {/* Name */}
              <div className={errors.name ? 'animate-shake' : ''}>
                <Input
                  label="Name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name"
                  error={errors.name}
                />
              </div>

              {/* Email */}
              <div className={errors.email ? 'animate-shake' : ''}>
                <Input
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="example@gmail.com"
                  error={errors.email}
                />
              </div>

              {/* Password */}
              <PasswordField
                label="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                show={show.password}
                onToggle={() => toggle('password')}
                error={errors.password}
              />

              {/* Confirm Password */}
              <PasswordField
                label="Confirm Password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                show={show.confirm}
                onToggle={() => toggle('confirm')}
                error={errors.confirmPassword}
              />

              {/* Department — student & teacher */}
              {(form.role === 'student' || form.role === 'teacher') && (
                <Input
                  label="Department"
                  type="select"
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                >
                  <option value="">— Select Department —</option>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </Input>
              )}

              {/* Student-only fields */}
              {form.role === 'student' && (
                <>
                  <Input
                    label="Roll No"
                    type="text"
                    value={form.rollNo}
                    required
                    onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
                    placeholder="Enter roll number"
                  />
                  <Input
                    label="Mobile"
                    type="tel"
                    value={form.mobile}
                    placeholder="Enter mobile number"
                    required
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                  <Input
                    label="Previous Semester Marks (%)"
                    type="number"
                    min="0"
                    max="100"
                    value={form.previousMarks}
                    onChange={(e) => setForm({ ...form, previousMarks: e.target.value })}
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Previous Semester Marksheet (optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setMarksheetFile(e.target.files?.[0] || null)}
                      className="w-full text-sm text-gray-600 dark:text-gray-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 dark:file:bg-brand-900/30 dark:file:text-brand-300 hover:file:bg-brand-100"
                    />
                  </div>
                </>
              )}

              {/* Teacher-only fields */}
              {form.role === 'teacher' && (
                <>
                  <Input
                    label="Mobile"
                    type="tel"
                    value={form.mobile}
                    placeholder="Enter mobile number"
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  />
                  <PasswordField
                    label="Teacher Secret"
                    value={form.teacherSecret}
                    onChange={(e) => setForm({ ...form, teacherSecret: e.target.value })}
                    show={show.teacherSecret}
                    onToggle={() => toggle('teacherSecret')}
                  />
                </>
              )}

              {/* Admin-only fields */}
              {form.role === 'admin' && (
                <>
                  <Input
                    label="Department"
                    type="select"
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  >
                    <option value="">— Select Department —</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </Input>
                  <PasswordField
                    label="Admin Secret"
                    value={form.adminSecret}
                    onChange={(e) => setForm({ ...form, adminSecret: e.target.value })}
                    show={show.adminSecret}
                    onToggle={() => toggle('adminSecret')}
                  />
                </>
              )}

              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                className="w-full"
              >
                Register
              </Button>
            </form>

            <p className="mt-4 text-sm text-center text-gray-500 dark:text-gray-400">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-600 hover:underline dark:text-brand-400">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
