import { motion } from 'framer-motion';
import { useGetMyFeedbackQuery } from '../../features/student/studentApi';
import { MdFeedback, MdPerson, MdGroup } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import PageHeader from '../../components/ui/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

const TYPE_CONFIG = {
  positive: {
    label: 'Positive',
    classes: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  },
  negative: {
    label: 'Negative',
    classes: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  },
  general: {
    label: 'General',
    classes: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  },
};

export default function StudentFeedback() {
  const { data, isLoading, isError, refetch } = useGetMyFeedbackQuery();
  const feedback = data?.feedback || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Feedback" />

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {isLoading ? (
          <div className="space-y-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton.Row key={i} />
            ))}
          </div>
        ) : isError ? (
          <ErrorState message="Failed to load feedback." onRetry={refetch} />
        ) : feedback.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <MdFeedback size={40} />
            <p className="mt-2 text-sm">No feedback yet.</p>
          </div>
        ) : (
          <motion.ul
            className="divide-y divide-gray-100 dark:divide-gray-700"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {feedback.map((f) => {
              const typeConfig = TYPE_CONFIG[f.type] || TYPE_CONFIG.general;
              const isIndividual = !!f.studentId;
              return (
                <motion.li key={f._id} variants={staggerItem} className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig.classes}`}>
                        {typeConfig.label}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        {isIndividual ? (
                          <>
                            <MdPerson size={14} /> Individual
                          </>
                        ) : (
                          <>
                            <MdGroup size={14} /> Group-wide
                          </>
                        )}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400 shrink-0">
                      {formatDistanceToNow(new Date(f.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-800 dark:text-white mb-2">{f.message}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    From: <span className="font-medium">{f.teacherId?.name || 'Teacher'}</span>
                    {f.teacherId?.email && ` · ${f.teacherId.email}`}
                  </p>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </div>
    </div>
  );
}
