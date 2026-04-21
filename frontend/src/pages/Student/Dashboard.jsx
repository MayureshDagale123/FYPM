import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  useGetMyGroupQuery,
  useGetJoinRequestsQuery,
  useGetNotificationsQuery,
  useGetMyAttendanceSummaryQuery,
} from '../../features/student/studentApi';
import { MdGroup, MdPeople, MdNotifications, MdArrowForward, MdCheckCircle } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem, fadeInUp } from '../../utils/animations';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/Badge';

const PIE_COLORS = { Present: '#22c55e', Absent: '#ef4444' };

function AttendancePie({ groupId, userId }) {
  const { data } = useGetMyAttendanceSummaryQuery(groupId, { skip: !groupId });

  if (!data || data.totalSessions === 0) return null;

  const mySummary = data.summary?.find((s) => String(s.studentId) === String(userId));
  if (!mySummary) return null;

  const pieData = [
    { name: 'Present', value: mySummary.present },
    { name: 'Absent', value: mySummary.absent },
  ].filter((d) => d.value > 0);

  if (pieData.length === 0) return null;

  const pct = mySummary.percentage;
  const pctColor = pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <motion.div variants={fadeInUp} initial="initial" animate="animate">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Attendance</h2>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Donut chart */}
          <div className="relative flex-shrink-0">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={2}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} session${value !== 1 ? 's' : ''}`]} />
              </PieChart>
            </ResponsiveContainer>
            {/* Centre label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold" style={{ color: pctColor }}>{pct}%</span>
              <span className="text-xs text-gray-400">attendance</span>
            </div>
          </div>

          {/* Stats */}
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500 inline-block" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Present</span>
              </div>
              <span className="text-sm font-semibold text-gray-800 dark:text-white">
                {mySummary.present} / {mySummary.totalSessions}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Absent</span>
              </div>
              <span className="text-sm font-semibold text-gray-800 dark:text-white">
                {mySummary.absent} / {mySummary.totalSessions}
              </span>
            </div>
            <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">Total sessions</span>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{mySummary.totalSessions}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const userId = user?.id || user?._id;

  const { data: groupData, isLoading: groupLoading, isError: groupError, refetch } = useGetMyGroupQuery();
  const { data: joinData } = useGetJoinRequestsQuery();
  const { data: notifData } = useGetNotificationsQuery();

  const group = groupData?.group;
  const project = group?.project;

  const pendingIncoming = joinData?.requests?.filter(
    (r) => String(r.to?._id) === String(userId) && r.status === 'pending'
  ).length || 0;

  const recentNotifs = notifData?.notifications?.slice(0, 5) || [];

  if (groupLoading) {
    return <Skeleton.Card count={2} />;
  }

  if (groupError) return <ErrorState message="Failed to load group data" onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user?.name || 'Student'}`} />

      {/* No group yet */}
      {!group ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-4">
            <MdGroup size={24} className="text-indigo-500" />
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white">No Group Yet</h2>
          </div>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            You don't have a group yet. Find students to form a group.
          </p>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button variant="primary" onClick={() => navigate('/student/group-formation')}>
              Go to Group Formation <MdArrowForward size={16} />
            </Button>
          </motion.div>
        </div>
      ) : (
        <>
          {/* Attendance Pie — only shows once teacher has taken at least 1 session */}
          <AttendancePie groupId={group._id} userId={userId} />

          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Group Info */}
            <motion.div variants={staggerItem}>
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{group.groupName}</h2>
                  <StatusBadge status={group.status} />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {group.members?.length || 0} member{group.members?.length !== 1 ? 's' : ''}
                </p>
                {group.supervisor && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Supervisor: <span className="font-medium text-gray-700 dark:text-gray-300">{group.supervisor.name}</span>
                  </p>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/student/group')}
                  className="mt-4 flex items-center gap-1"
                >
                  View Group <MdArrowForward size={14} />
                </Button>
              </div>
            </motion.div>

            {/* Project Info */}
            <motion.div variants={staggerItem}>
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-3">Project</h2>
                {!project ? (
                  <>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">No project proposal yet.</p>
                    {group.isApproved && user?.isGroupAdmin && (
                      group.supervisor ? (
                        <motion.div whileTap={{ scale: 0.95 }}>
                          <Button variant="primary" onClick={() => navigate('/student/project')}>
                            Submit a project proposal <MdArrowForward size={16} />
                          </Button>
                        </motion.div>
                      ) : (
                        <p className="text-xs text-yellow-600 dark:text-yellow-400">
                          A supervisor must be assigned before submitting a proposal.
                        </p>
                      )
                    )}
                  </>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-gray-800 dark:text-white text-sm leading-snug">{project.title}</span>
                      <StatusBadge status={project.status} />
                    </div>
                    {project.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-3">{project.description}</p>
                    )}
                    {project.techStack?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {project.techStack.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {project.deadline && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Deadline: <span className="font-medium">{new Date(project.deadline).toLocaleDateString()}</span>
                      </p>
                    )}
                    {project.isCompleted && (
                      <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1 font-medium">
                        <MdCheckCircle size={13} /> Project Completed
                      </p>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('/student/group')}
                      className="mt-1 flex items-center gap-1"
                    >
                      More Details <MdArrowForward size={14} />
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}

      {/* Pending Join Requests Badge */}
      {pendingIncoming > 0 && (
        <div
          className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl p-4 cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 transition"
          onClick={() => navigate('/student/group-formation')}
        >
          <MdPeople size={20} className="text-yellow-600 dark:text-yellow-400" />
          <span className="text-sm text-yellow-800 dark:text-yellow-300 font-medium">
            You have {pendingIncoming} pending join request{pendingIncoming !== 1 ? 's' : ''}
          </span>
          <span className="ml-auto w-6 h-6 bg-yellow-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
            {pendingIncoming}
          </span>
        </div>
      )}

      {/* Recent Notifications */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <MdNotifications size={20} className="text-indigo-500" />
            Recent Notifications
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/student/notifications')}
          >
            View all
          </Button>
        </div>
        {recentNotifs.length === 0 ? (
          <p className="text-gray-400 text-sm">No notifications yet.</p>
        ) : (
          <ul className="space-y-2">
            {recentNotifs.map((n) => (
              <li
                key={n._id}
                className={`p-3 rounded-lg text-sm ${
                  !n.isRead
                    ? 'border-l-4 border-yellow-400 bg-yellow-50 dark:bg-yellow-900/10'
                    : 'bg-gray-50 dark:bg-gray-700/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800 dark:text-white">{n.title}</span>
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-gray-500 dark:text-gray-400 mt-0.5">{n.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
