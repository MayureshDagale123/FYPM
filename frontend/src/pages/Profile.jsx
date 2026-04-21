import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { MdPerson, MdLock, MdEdit, MdCheck, MdClose, MdVisibility, MdVisibilityOff, MdUpload, MdOpenInNew } from 'react-icons/md';
import { useUpdateProfileMutation, useChangePasswordMutation, useGetMeQuery, useUploadMarksheetMutation } from '../features/auth/authApi';
import { updateUser } from '../features/auth/authSlice';

const BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed';
const labelCls = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

// ─── Avatar ──────────────────────────────────────────────────────────────────
function Avatar({ user, size = 20 }) {
  const colors = { admin: 'bg-blue-600', student: 'bg-indigo-600', teacher: 'bg-teal-600' };
  const bg = colors[user?.role] || 'bg-gray-500';
  return (
    <div
      className={`${bg} rounded-full flex items-center justify-center text-white font-bold shrink-0`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {user?.name?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

// ─── Read-only field ──────────────────────────────────────────────────────────
function ReadField({ label, value }) {
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <p className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-sm text-gray-800 dark:text-white border border-gray-200 dark:border-gray-600">
        {value || <span className="text-gray-400 italic">Not set</span>}
      </p>
    </div>
  );
}

// ─── Edit Profile Section ─────────────────────────────────────────────────────
function EditProfileSection({ user, onSaved }) {
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [form, setForm] = useState({ name: user?.name || '', mobile: user?.mobile || '', department: user?.department || '', previousMarks: user?.previousMarks ?? '' });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    try {
      const res = await updateProfile(form).unwrap();
      dispatch(updateUser(res.user));
      toast.success('Profile updated');
      setEditing(false);
      onSaved?.();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update profile');
    }
  };

  const handleCancel = () => {
    setForm({ name: user?.name || '', mobile: user?.mobile || '', department: user?.department || '', previousMarks: user?.previousMarks ?? '' });
    setErrors({});
    setEditing(false);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white flex items-center gap-2">
          <MdPerson size={18} className="text-blue-500" /> Profile Information
        </h2>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
          >
            <MdEdit size={15} /> Edit
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelCls}>Full Name *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
              placeholder="Your full name"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
          </div>
          <div>
            <label className={labelCls}>Mobile Number</label>
            <input
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              className={inputCls}
              placeholder="+92 300 0000000"
            />
          </div>
          {user?.role !== 'admin' && (
            <div>
              <label className={labelCls}>Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputCls}
                placeholder="e.g. Computer Science"
              />
            </div>
          )}
          {user?.role === 'student' && (
            <div>
              <label className={labelCls}>Previous Semester Marks (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.previousMarks}
                onChange={(e) => setForm({ ...form, previousMarks: e.target.value })}
                className={inputCls}
                placeholder="0 – 100"
              />
            </div>
          )}
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
            >
              <MdCheck size={16} /> {isLoading ? 'Saving…' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition"
            >
              <MdClose size={16} /> Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ReadField label="Full Name" value={user?.name} />
          <ReadField label="Email" value={user?.email} />
          <ReadField label="Mobile Number" value={user?.mobile} />
          <ReadField label="Role" value={user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)} />
          <ReadField label="Department" value={user?.department} />
          {user?.role === 'student' && (
            <>
              <ReadField label="Roll Number" value={user?.rollNo} />
              <ReadField
                label="Previous Semester Marks"
                value={user?.previousMarks !== undefined ? `${user.previousMarks}%` : null}
              />
            </>
          )}
          <ReadField label="Member Since" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : null} />
        </div>
      )}
    </div>
  );
}

// ─── Marksheet Viewer Modal ───────────────────────────────────────────────────
function MarksheetViewerModal({ url, onClose }) {
  const isPdf = url?.toLowerCase().includes('.pdf');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <h3 className="font-semibold text-gray-800 dark:text-white">Marksheet Preview</h3>
          <div className="flex items-center gap-2">
            <a href={url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition">
              <MdOpenInNew size={14} /> Open in new tab
            </a>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1">
              <MdClose size={22} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 min-h-0">
          {isPdf ? (
            <iframe src={url} title="Marksheet" className="w-full min-h-[60vh] rounded border border-gray-200 dark:border-gray-700" />
          ) : (
            <img src={url} alt="Marksheet" className="max-w-full mx-auto rounded shadow" />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Role-specific info ───────────────────────────────────────────────────────
function RoleInfoSection({ user, onMarksheetUploaded }) {
  const dispatch = useDispatch();
  const marksheetInputRef = useRef(null);
  const [uploadMarksheet, { isLoading: uploading }] = useUploadMarksheetMutation();
  const [showViewer, setShowViewer] = useState(false);

  const handleMarksheetUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('marksheet', file);
    try {
      const res = await uploadMarksheet(fd).unwrap();
      dispatch(updateUser({ ...user, marksheetUrl: res.marksheetUrl }));
      toast.success(user?.marksheetUrl ? 'Marksheet replaced successfully' : 'Marksheet uploaded successfully');
      onMarksheetUploaded?.();
    } catch (err) {
      toast.error(err?.data?.message || 'Upload failed');
    } finally {
      if (marksheetInputRef.current) marksheetInputRef.current.value = '';
    }
  };

  if (user?.role === 'student') {
    return (
      <>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
            🎓 Academic Info
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ReadField label="Group Status" value={user?.groupId ? 'In a group' : 'Not in a group'} />
            <ReadField label="Group Admin" value={user?.isGroupAdmin ? 'Yes' : 'No'} />

            <div className="sm:col-span-2">
              <p className={labelCls}>Marksheet</p>
              <input
                ref={marksheetInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleMarksheetUpload}
                disabled={uploading}
              />
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {user?.marksheetUrl && (
                  <button
                    onClick={() => setShowViewer(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                  >
                    View Uploaded Marksheet
                  </button>
                )}
                <button
                  onClick={() => marksheetInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm text-white rounded-lg transition disabled:opacity-50 bg-indigo-600 hover:bg-indigo-700"
                >
                  {uploading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <MdUpload size={16} />
                  )}
                  {user?.marksheetUrl ? 'Reupload Marksheet' : 'Upload Marksheet'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {showViewer && user?.marksheetUrl && (
          <MarksheetViewerModal url={user.marksheetUrl} onClose={() => setShowViewer(false)} />
        )}
      </>
    );
  }

  if (user?.role === 'teacher') {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          👨‍🏫 Teaching Info
        </h2>
        <ReadField
          label="Assigned Groups"
          value={user?.assignedGroups?.length ? `${user.assignedGroups.length} group(s)` : 'None assigned'}
        />
      </div>
    );
  }

  return null;
}

// ─── Change Password Section ──────────────────────────────────────────────────
function ChangePasswordSection() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.currentPassword) e.currentPassword = 'Current password is required';
    if (!form.newPassword) e.newPassword = 'New password is required';
    else if (form.newPassword.length < 6) e.newPassword = 'Minimum 6 characters';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your new password';
    else if (form.confirmPassword !== form.newPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }).unwrap();
      toast.success('Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to change password');
    }
  };

  const field = (key, placeholder, show, setShow) => (
    <div>
      <label className={labelCls}>
        {key === 'currentPassword' ? 'Current Password *' : key === 'newPassword' ? 'New Password *' : 'Confirm New Password *'}
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className={inputCls + ' pr-10'}
          placeholder={placeholder}
        />
        <button type="button" onClick={() => setShow((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
          {show ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
        </button>
      </div>
      {errors[key] && <p className="mt-1 text-xs text-red-500">{errors[key]}</p>}
    </div>
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-5 flex items-center gap-2">
        <MdLock size={18} className="text-orange-500" /> Change Password
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
        {field('currentPassword', '••••••••', showCurrent, setShowCurrent)}
        {field('newPassword', '••••••••', showNew, setShowNew)}
        {field('confirmPassword', '••••••••', showConfirm, setShowConfirm)}
        <button
          type="submit"
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 transition"
        >
          <MdLock size={16} /> {isLoading ? 'Changing…' : 'Change Password'}
        </button>
      </form>
    </div>
  );
}

// ─── Main Profile Page ────────────────────────────────────────────────────────
export default function Profile() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);

  // Fetch fresh user data on mount so marksheetUrl / createdAt are always current
  const { data: meData, refetch: refetchMe } = useGetMeQuery();
  useEffect(() => {
    if (meData?.user) {
      dispatch(updateUser(meData.user));
    }
  }, [meData, dispatch]);

  const roleColors = { admin: 'bg-blue-600', student: 'bg-indigo-600', teacher: 'bg-teal-600' };
  const roleBg = roleColors[user?.role] || 'bg-gray-500';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-5">
          <div className={`${roleBg} w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold shrink-0`}>
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{user?.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
            <span className={`mt-1.5 inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${roleBg}`}>
              {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
            </span>
            {user?.role === 'admin' && user?.department && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{user.department}</p>
            )}
          </div>
        </div>
      </div>

      <EditProfileSection user={user} />
      <RoleInfoSection user={user} onMarksheetUploaded={refetchMe} />
      <ChangePasswordSection />
    </div>
  );
}
