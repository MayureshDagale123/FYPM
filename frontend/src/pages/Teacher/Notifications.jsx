import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  useGetTeacherNotificationsQuery,
  useMarkTeacherNotificationReadMutation,
  useDeleteTeacherNotificationMutation,
} from '../../features/teacher/teacherApi';
import { MdNotifications, MdDoneAll, MdDelete } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import { staggerContainer, staggerItem } from '../../utils/animations';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';

const TYPE_COLORS = {
  group_request: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  project_request: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  supervisor_assigned: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  feedback: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  attendance: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  file_uploaded: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
  general: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

export default function TeacherNotifications() {
  const [filter, setFilter] = useState('all');

  const { data, isLoading, isError, refetch } = useGetTeacherNotificationsQuery();
  const [markRead] = useMarkTeacherNotificationReadMutation();
  const [deleteNotification] = useDeleteTeacherNotificationMutation();

  const notifications = data?.notifications || [];
  const unread = notifications.filter((n) => !n.isRead);
  const displayed = filter === 'unread' ? unread : notifications;

  const handleMarkRead = async (id) => {
    try {
      await markRead(id).unwrap();
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await Promise.all(unread.map((n) => markRead(n._id).unwrap()));
      toast.success('All marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id).unwrap();
    } catch {
      toast.error('Failed to delete notification');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={`${unread.length} unread`}
        action={
          unread.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
              <MdDoneAll size={16} /> Mark All Read
            </Button>
          ) : null
        }
      />

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['all', 'unread'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === f
                ? 'bg-teal-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {f === 'all' ? `All (${notifications.length})` : `Unread (${unread.length})`}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {isError ? (
          <ErrorState message="Failed to load notifications" onRetry={refetch} />
        ) : isLoading ? (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {[...Array(5)].map((_, i) => (
              <Skeleton.Row key={i} />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <MdNotifications size={40} />
            <p className="mt-2 text-sm">No notifications</p>
          </div>
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="divide-y divide-gray-100 dark:divide-gray-700"
          >
            {displayed.map((n) => (
              <motion.li
                key={n._id}
                variants={staggerItem}
                className={`p-4 border-l-4 transition-colors duration-300 ${
                  !n.isRead
                    ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-900/10'
                    : 'border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium text-gray-800 dark:text-white text-sm">
                        {n.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          TYPE_COLORS[n.type] || TYPE_COLORS.general
                        }`}
                      >
                        {n.type?.replace('_', ' ')}
                      </span>
                      {!n.isRead && (
                        <span className="w-2 h-2 bg-teal-500 rounded-full shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  {!n.isRead ? (
                    <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n._id)}>
                      Mark read
                    </Button>
                  ) : (
                    <button
                      onClick={() => handleDelete(n._id)}
                      className="shrink-0 p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition"
                      title="Delete notification"
                    >
                      <MdDelete size={16} />
                    </button>
                  )}
                </div>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>
    </div>
  );
}
