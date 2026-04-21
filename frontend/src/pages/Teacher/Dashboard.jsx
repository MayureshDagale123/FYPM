import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useGetTeacherGroupsQuery } from '../../features/teacher/teacherApi';
import { MdGroup, MdPeople, MdCheckCircle, MdPending } from 'react-icons/md';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem } from '../../utils/animations';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/Badge';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const { data, isLoading, isError, refetch } = useGetTeacherGroupsQuery();
  const groups = data?.groups || [];

  const totalStudents = groups.reduce((acc, g) => acc + (g.members?.length || 0), 0);
  const completedProjects = groups.filter((g) => g.project?.isCompleted).length;
  const inProgressProjects = groups.filter((g) => g.project && !g.project.isCompleted).length;

  const statCards = [
    { label: 'Assigned Groups', value: groups.length, icon: MdGroup, color: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20' },
    { label: 'Total Students', value: totalStudents, icon: MdPeople, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' },
    { label: 'Completed Projects', value: completedProjects, icon: MdCheckCircle, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
    { label: 'In Progress', value: inProgressProjects, icon: MdPending, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20' },
  ];

  if (isLoading) {
    return <Skeleton.Card count={4} />;
  }

  if (isError) return <ErrorState message="Failed to load groups" onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome, ${user?.name || 'Teacher'}`} subtitle="Here's your FYP overview" />

      {/* Stat Cards */}
      <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <motion.div key={label} variants={staggerItem} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
              <Icon size={22} />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Assigned Groups */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white">Assigned Groups</h2>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/teacher/groups')}
            >
              View all
            </Button>
          </motion.div>
        </div>
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <MdGroup size={40} />
            <p className="mt-2 text-sm">No groups assigned yet.</p>
          </div>
        ) : (
          <motion.ul variants={staggerContainer} initial="initial" animate="animate" className="divide-y divide-gray-100 dark:divide-gray-700">
            {groups.map((g) => (
              <motion.li key={g._id} variants={staggerItem} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 dark:text-white text-sm">{g.groupName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {g.project?.title || 'No project yet'} · {g.members?.length || 0} members
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={g.project?.status || g.status} />
                </div>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>
    </div>
  );
}
