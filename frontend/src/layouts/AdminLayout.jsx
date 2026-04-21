import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { logout } from '../features/auth/authSlice';
import { useLogoutMutation } from '../features/auth/authApi';
import { studentApi } from '../features/student/studentApi';
import { teacherApi } from '../features/teacher/teacherApi';
import { adminApi, useGetAdminNotificationsQuery } from '../features/admin/adminApi';
import { useTheme } from '../hooks/useTheme';
import { useSocket } from '../hooks/useSocket';
import { slideInLeft } from '../utils/animations';
import {
  MdDashboard, MdPeople, MdSchool, MdGroup, MdAssignment,
  MdSupervisorAccount, MdPerson, MdMenu,
  MdLightMode, MdDarkMode, MdNotifications, MdLogout,
} from 'react-icons/md';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: MdDashboard },
  { to: '/admin/teachers', label: 'Teachers', icon: MdSchool },
  { to: '/admin/students', label: 'Students', icon: MdPeople },
  { to: '/admin/groups', label: 'Groups', icon: MdGroup },
  { to: '/admin/group-requests', label: 'Group Requests', icon: MdAssignment },
  { to: '/admin/supervisor-assign', label: 'Assign Supervisor', icon: MdSupervisorAccount },
  { to: '/admin/notifications', label: 'Notifications', icon: MdNotifications },
  { to: '/admin/profile', label: 'Profile', icon: MdPerson },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const { dark, toggle } = useTheme();
  const [logoutApi] = useLogoutMutation();
  const { data: notifData } = useGetAdminNotificationsQuery();
  const unreadCount = notifData?.notifications?.filter((n) => !n.isRead).length || 0;
  useSocket();

  const currentPage = navItems.find((item) => location.pathname.startsWith(item.to))?.label || 'Dashboard';

  const handleLogout = async () => {
    try { await logoutApi().unwrap(); } catch (_) {}
    dispatch(studentApi.util.resetApiState());
    dispatch(teacherApi.util.resetApiState());
    dispatch(adminApi.util.resetApiState());
    dispatch(logout());
    navigate('/login');
    toast.success('Logged out');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Gradient Wordmark */}
      <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
          <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
            FYP Admin
          </span>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={linkClass} onClick={() => setSidebarOpen(false)}>
            <Icon size={18} />
            <span className="flex-1">{label}</span>
            {to === '/admin/notifications' && unreadCount > 0 && (
              <span className="ml-auto px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full font-bold min-w-[18px] text-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Avatar Section */}
      <div className="px-3 py-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.name}</p>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
              Admin
            </span>
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="px-3 py-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-150"
        >
          <MdLogout size={18} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay — Framer Motion */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/50"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              variants={slideInLeft}
              initial="initial"
              animate="animate"
              exit="exit"
              className="absolute left-0 top-0 h-full w-64 bg-white dark:bg-gray-800 z-50 shadow-floating"
            >
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* TopBar — Frosted Glass */}
        <header className="flex items-center justify-between px-4 py-3 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              onClick={() => setSidebarOpen(true)}
            >
              <MdMenu size={22} className="text-gray-600 dark:text-gray-300" />
            </button>
            {/* Page title from route */}
            <span className="font-semibold text-gray-800 dark:text-white text-sm hidden md:block">
              {currentPage}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
            >
              {dark ? <MdLightMode size={20} /> : <MdDarkMode size={20} />}
            </button>
            <NavLink
              to="/admin/notifications"
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 relative"
            >
              <MdNotifications size={20} />
              <AnimatePresence>
                {unreadCount > 0 && (
                  <motion.span
                    key={unreadCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center leading-none"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
            <NavLink to="/admin/profile" className="flex items-center gap-2 ml-1 hover:opacity-80 transition">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                {user?.name?.[0]?.toUpperCase() || 'A'}
              </div>
              <span className="text-sm text-gray-700 dark:text-gray-200 hidden sm:block">
                {user?.name || 'Admin'}
              </span>
            </NavLink>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>

        {/* Mobile Bottom Nav */}
        <nav className="md:hidden flex border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          {navItems.slice(0, 5).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center flex-1 py-2 text-xs ${
                  isActive ? 'text-blue-600' : 'text-gray-500 dark:text-gray-400'
                }`
              }
            >
              <Icon size={20} />
              <span className="mt-0.5 truncate">{label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
