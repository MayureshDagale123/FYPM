import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import ErrorBoundary from './components/ErrorBoundary';
import PageTransition from './components/ui/PageTransition';

// Auth pages
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';

// Admin pages
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/Admin/Dashboard';
import Teachers from './pages/Admin/Teachers';
import Students from './pages/Admin/Students';
import Groups from './pages/Admin/Groups';
import GroupRequests from './pages/Admin/GroupRequests';
import SupervisorAssign from './pages/Admin/SupervisorAssign';
import AdminNotifications from './pages/Admin/Notifications';

// Student pages
import StudentLayout from './layouts/StudentLayout';
import StudentDashboard from './pages/Student/Dashboard';
import JoinRequests from './pages/Student/JoinRequests';
import GroupDetail from './pages/Student/GroupDetail';
import ProjectProposal from './pages/Student/ProjectProposal';
import StudentFiles from './pages/Student/Files';
import StudentNotifications from './pages/Student/Notifications';
import StudentFeedback from './pages/Student/Feedback';
import StudentChat from './pages/Student/Chat';

// Teacher pages
import TeacherLayout from './layouts/TeacherLayout';
import TeacherDashboard from './pages/Teacher/Dashboard';
import TeacherGroups from './pages/Teacher/Groups';
import TeacherProjectProposals from './pages/Teacher/ProjectProposals';
import TeacherAttendance from './pages/Teacher/Attendance';
import TeacherFeedback from './pages/Teacher/Feedback';
import TeacherFiles from './pages/Teacher/Files';
import TeacherNotifications from './pages/Teacher/Notifications';
import TeacherChat from './pages/Teacher/Chat';

// Shared
import Profile from './pages/Profile';
import StudentDailyDiary from './pages/Student/DailyDiary';
import TeacherDailyDiary from './pages/Teacher/DailyDiary';

function RequireAuth({ children, role }) {
  const { isAuthenticated, user } = useSelector((s) => s.auth);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to="/login" replace />;
  return children;
}

function RootRedirect() {
  const { isAuthenticated, user } = useSelector((s) => s.auth);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
  return <Navigate to="/student/dashboard" replace />;
}

export default function App() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.key}>
        {/* Root */}
        <Route path="/" element={<RootRedirect />} />

        {/* Auth */}
        <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
        <Route path="/forgot-password" element={<PageTransition><ForgotPassword /></PageTransition>} />

        {/* Admin */}
        <Route path="/admin" element={
          <RequireAuth role="admin">
            <ErrorBoundary>
              <PageTransition>
                <AdminLayout />
              </PageTransition>
            </ErrorBoundary>
          </RequireAuth>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="students" element={<Students />} />
          <Route path="groups" element={<Groups />} />
          <Route path="group-requests" element={<GroupRequests />} />
          <Route path="supervisor-assign" element={<SupervisorAssign />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Student */}
        <Route path="/student" element={
          <RequireAuth role="student">
            <ErrorBoundary>
              <PageTransition>
                <StudentLayout />
              </PageTransition>
            </ErrorBoundary>
          </RequireAuth>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="group-formation" element={<JoinRequests />} />
          <Route path="group" element={<GroupDetail />} />
          <Route path="project" element={<ProjectProposal />} />
          <Route path="files" element={<StudentFiles />} />
          <Route path="notifications" element={<StudentNotifications />} />
          <Route path="feedback" element={<StudentFeedback />} />
          <Route path="chat" element={<StudentChat />} />
          <Route path="diary" element={<StudentDailyDiary />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* Teacher */}
        <Route path="/teacher" element={
          <RequireAuth role="teacher">
            <ErrorBoundary>
              <PageTransition>
                <TeacherLayout />
              </PageTransition>
            </ErrorBoundary>
          </RequireAuth>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<TeacherDashboard />} />
          <Route path="groups" element={<TeacherGroups />} />
          <Route path="project-proposals" element={<TeacherProjectProposals />} />
          <Route path="attendance" element={<TeacherAttendance />} />
          <Route path="feedback" element={<TeacherFeedback />} />
          <Route path="files" element={<TeacherFiles />} />
          <Route path="notifications" element={<TeacherNotifications />} />
          <Route path="chat" element={<TeacherChat />} />
          <Route path="diary" element={<TeacherDailyDiary />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<div className="p-8 text-center text-gray-400">404 — Page not found</div>} />
      </Routes>
    </AnimatePresence>
  );
}
