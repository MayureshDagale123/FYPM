import { useState } from 'react';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';
import {
  useGetTeacherGroupsQuery,
  useCreateFeedbackMutation,
  useGetFeedbackByGroupQuery,
} from '../../features/teacher/teacherApi';
import { MdFeedback, MdPerson, MdGroup, MdSend } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

const TYPE_CONFIG = {
  positive: { label: 'Positive', classes: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  negative: { label: 'Negative', classes: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  general: { label: 'General', classes: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300' },
};

function FeedbackHistory({ groupId }) {
  const { data, isLoading } = useGetFeedbackByGroupQuery(groupId, { skip: !groupId });
  const feedback = data?.feedback || [];

  if (isLoading) {
    return (
      <div className="space-y-0">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton.Row key={i} />
        ))}
      </div>
    );
  }

  if (feedback.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">No feedback given yet.</p>;
  }

  return (
    <motion.ul
      className="divide-y divide-gray-100 dark:divide-gray-700"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      {feedback.map((f) => {
        const typeConfig = TYPE_CONFIG[f.type] || TYPE_CONFIG.general;
        return (
          <motion.li key={f._id} variants={staggerItem} className="p-4">
            <div className="flex items-start justify-between gap-3 mb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig.classes}`}>
                  {typeConfig.label}
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  {f.studentId ? (
                    <><MdPerson size={12} /> {f.studentId.name} ({f.studentId.rollNo})</>
                  ) : (
                    <><MdGroup size={12} /> Group-wide</>
                  )}
                </span>
              </div>
              <span className="text-xs text-gray-400 shrink-0">
                {formatDistanceToNow(new Date(f.createdAt), { addSuffix: true })}
              </span>
            </div>
            <p className="text-sm text-gray-800 dark:text-white">{f.message}</p>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}

export default function TeacherFeedback() {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [form, setForm] = useState({ studentId: '', type: 'general', message: '' });

  const { data: groupsData, isLoading: groupsLoading } = useGetTeacherGroupsQuery();
  const groups = groupsData?.groups || [];

  const [createFeedback, { isLoading: submitting }] = useCreateFeedbackMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedGroup) return;
    try {
      await createFeedback({
        groupId: selectedGroup._id,
        studentId: form.studentId || undefined,
        type: form.type,
        message: form.message,
      }).unwrap();
      toast.success('Feedback submitted');
      setForm({ studentId: '', type: 'general', message: '' });
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit feedback');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Feedback" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Group Selector */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Select Group</h2>
          </div>
          {groupsLoading ? (
            <div className="space-y-0">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton.Row key={i} />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No groups assigned.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {groups.map((g) => (
                <li
                  key={g._id}
                  onClick={() => { setSelectedGroup(g); setForm({ studentId: '', type: 'general', message: '' }); }}
                  className={`px-4 py-3 cursor-pointer transition ${
                    selectedGroup?._id === g._id
                      ? 'bg-teal-50 dark:bg-teal-900/20 border-l-4 border-teal-500'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{g.groupName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{g.members?.length || 0} members</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Feedback Form + History */}
        <div className="md:col-span-2 space-y-4">
          {!selectedGroup ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <MdFeedback size={36} />
              <p className="mt-2 text-sm">Select a group to give feedback</p>
            </div>
          ) : (
            <>
              {/* Feedback Form */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
                  New Feedback — {selectedGroup.groupName}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                        Target (optional)
                      </label>
                      <select
                        value={form.studentId}
                        onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                      >
                        <option value="">Group-wide</option>
                        {selectedGroup.members?.map((m) => (
                          <option key={m._id} value={m._id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Type</label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                      >
                        <option value="positive">Positive</option>
                        <option value="negative">Negative</option>
                        <option value="general">General</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Message</label>
                    <textarea
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      rows={3}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm resize-none"
                      placeholder="Write your feedback..."
                    />
                  </div>
                  <Button type="submit" variant="primary" loading={submitting}>
                    <MdSend size={16} />
                    Submit Feedback
                  </Button>
                </form>
              </div>

              {/* Feedback History */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Feedback History</h3>
                </div>
                <FeedbackHistory groupId={selectedGroup._id} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
