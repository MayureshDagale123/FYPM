import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MdPeople, MdSchool, MdGroup, MdFolder } from 'react-icons/md';
import { useGetDashboardStatsQuery, useGetTeachersQuery } from '../../features/admin/adminApi';
import { staggerContainer, staggerItem, fadeInUp } from '../../utils/animations';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';

function StatCard({ label, value, icon: Icon, color }) {
  const colorMap = {
    blue: {
      bg: 'bg-blue-100 dark:bg-blue-900/30',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-500',
    },
    green: {
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-600 dark:text-green-400',
      border: 'border-green-500',
    },
    purple: {
      bg: 'bg-purple-100 dark:bg-purple-900/30',
      text: 'text-purple-600 dark:text-purple-400',
      border: 'border-purple-500',
    },
    orange: {
      bg: 'bg-orange-100 dark:bg-orange-900/30',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-500',
    },
  };
  const c = colorMap[color] || colorMap.blue;

  return (
    <motion.div
      variants={staggerItem}
      className={`bg-white dark:bg-gray-800 rounded-xl p-5 shadow-raised border-l-4 ${c.border}`}
    >
      <div className="flex items-center gap-4">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${c.bg}`}
        >
          {Icon && <Icon size={22} className={c.text} />}
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value ?? '—'}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        </div>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    data: statsData,
    isLoading: statsLoading,
    isError: statsError,
    refetch,
  } = useGetDashboardStatsQuery();
  const { data: teachersData, isLoading: teachersLoading } = useGetTeachersQuery();

  const stats = statsData?.stats || {};
  const chartData = (teachersData?.teachers || []).map((t) => ({
    name: t.name.length > 10 ? t.name.slice(0, 10) + '…' : t.name,
    fullName: t.name,
    groups: t.assignedGroupsCount || 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Overview of your FYP system" />

      {statsError ? (
        <ErrorState message="Failed to load dashboard stats" onRetry={refetch} />
      ) : statsLoading ? (
        <Skeleton.Card count={4} />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          <StatCard
            label="Total Students"
            value={stats.totalStudents}
            icon={MdPeople}
            color="blue"
          />
          <StatCard
            label="Total Teachers"
            value={stats.totalTeachers}
            icon={MdSchool}
            color="green"
          />
          <StatCard
            label="Total Groups"
            value={stats.totalGroups}
            icon={MdGroup}
            color="purple"
          />
          <StatCard
            label="Total Projects"
            value={stats.totalProjects}
            icon={MdFolder}
            color="orange"
          />
        </motion.div>
      )}

      {(chartData.length > 0 || teachersLoading) && (
        <motion.div
          variants={fadeInUp}
          initial="initial"
          animate="animate"
          className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold text-gray-700 dark:text-gray-200 mb-4">
            Groups per Teacher
          </h2>
          {teachersLoading ? (
            <Skeleton height="h-64" />
          ) : (
            /* Scrollable container — chart width grows with teacher count so bars stay wide */
            <div className="overflow-x-scroll">
              <div style={{ minWidth: Math.max(360, chartData.length * 72) }}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={30} />
                    <Tooltip
                      formatter={(value) => [value, 'Assigned Groups']}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.fullName
                          ? `Teacher: ${payload[0].payload.fullName}`
                          : ''
                      }
                    />
                    <Bar dataKey="groups" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </motion.div>
      )}

      <div className="flex flex-wrap gap-3">
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button variant="primary" onClick={() => navigate('/admin/students')}>
            Manage Students
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button variant="secondary" onClick={() => navigate('/admin/teachers')}>
            Manage Teachers
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button variant="secondary" onClick={() => navigate('/admin/groups')}>
            Manage Groups
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
