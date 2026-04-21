import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetTeacherGroupsQuery,
  useCreateFeedbackMutation,
  useMarkProjectCompleteMutation,
  useGetAttendanceSummaryQuery,
} from '../../features/teacher/teacherApi';
import { MdGroup, MdPeople, MdFeedback, MdCheckCircle, MdClose, MdOpenInNew } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

// ─── Marksheet Viewer Modal ───────────────────────────────────────────────────
function MarksheetModal({ student, onClose }) {
  const url = student.marksheetUrl;
  const isPdf = url?.toLowerCase().includes('.pdf') || url?.toLowerCase().includes('application/pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-white">Marksheet — {student.name}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{student.rollNo || student.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
            >
              <MdOpenInNew size={14} /> Open in new tab
            </a>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
            >
              <MdClose size={22} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 min-h-0">
          {isPdf ? (
            <iframe
              src={url}
              title="Marksheet PDF"
              className="w-full h-full min-h-[60vh] rounded border border-gray-200 dark:border-gray-700"
            />
          ) : (
            <img
              src={url}
              alt="Marksheet"
              className="max-w-full mx-auto rounded shadow"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function FeedbackModal({ group, onClose }) {
  const [form, setForm] = useState({ studentId: '', type: 'general', message: '' });
  const [createFeedback, { isLoading }] = useCreateFeedbackMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createFeedback({
        groupId: group._id,
        studentId: form.studentId || undefined,
        type: form.type,
        message: form.message,
      }).unwrap();
      toast.success('Feedback submitted');
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit feedback');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-white">Give Feedback — {group.groupName}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <MdClose size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Target (optional — leave blank for group-wide)
            </label>
            <select
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
            >
              <option value="">Group-wide</option>
              {group.members?.map((m) => (
                <option key={m._id} value={m._id}>{m.name} ({m.rollNo})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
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
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Message</label>
            <textarea
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              rows={4}
              required
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm resize-none"
              placeholder="Write your feedback..."
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isLoading}>
              {isLoading ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AttendanceBadge({ percentage }) {
  if (percentage === null || percentage === undefined) {
    return <span className="text-xs text-gray-400">—</span>;
  }
  const color =
    percentage >= 75
      ? 'text-green-600 dark:text-green-400'
      : percentage >= 50
      ? 'text-yellow-600 dark:text-yellow-400'
      : 'text-red-600 dark:text-red-400';
  return <span className={`text-sm font-semibold ${color}`}>{percentage}%</span>;
}

function GroupCard({ group, isExpanded, onToggle }) {
  const [showFeedback, setShowFeedback] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [marksheetStudent, setMarksheetStudent] = useState(null);
  const [markComplete, { isLoading: completing }] = useMarkProjectCompleteMutation();

  // Only fetch attendance summary when this card is expanded
  const { data: summaryData } = useGetAttendanceSummaryQuery(group._id, { skip: !isExpanded });
  const summaryMap = {};
  if (summaryData?.summary) {
    summaryData.summary.forEach((s) => { summaryMap[s.studentId] = s; });
  }

  const handleMarkComplete = async () => {
    try {
      await markComplete(group.project._id).unwrap();
      toast.success('Project marked as complete');
      setShowConfirm(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to mark complete');
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Header — click to toggle */}
        <div
          className="p-5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition select-none"
          onClick={onToggle}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-800 dark:text-white">{group.groupName}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{group.groupId}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={group.project?.status || group.status} />
              <span className="text-gray-400 dark:text-gray-500 text-sm">{isExpanded ? '▲' : '▼'}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1"><MdPeople size={14} /> {group.members?.length || 0} members</span>
            {group.project && <span className="truncate">{group.project.title}</span>}
          </div>
        </div>

        {/* Expanded content */}
        {isExpanded && (
          <div className="border-t border-gray-100 dark:border-gray-700 p-5 space-y-4">
            {/* Project Info */}
            {group.project ? (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Project</h4>
                  <StatusBadge status={group.project.status} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">Title</p>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{group.project.title}</p>
                </div>

                {group.project.description && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">Description</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{group.project.description}</p>
                  </div>
                )}

                {group.project.objectives?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-0.5">Objectives</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {group.project.objectives.map((o, i) => (
                        <li key={i} className="text-sm text-gray-600 dark:text-gray-300">{o}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {group.project.techStack?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Tech Stack</p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.project.techStack.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded text-xs bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-700">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                  {group.project.deadline && (
                    <span>Deadline: <span className="font-medium text-gray-700 dark:text-gray-300">{new Date(group.project.deadline).toLocaleDateString()}</span></span>
                  )}
                  {group.project.isCompleted && (
                    <span className="text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
                      <MdCheckCircle size={13} /> Completed {group.project.completedAt ? `on ${new Date(group.project.completedAt).toLocaleDateString()}` : ''}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No project assigned yet.</p>
            )}

            {/* Members Table with Attendance % */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Members</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                      <th className="pb-2 pr-4">Name</th>
                      <th className="pb-2 pr-4">Roll No</th>
                      <th className="pb-2 pr-4">Mobile</th>
                      <th className="pb-2 pr-4">Marksheet</th>
                      <th className="pb-2 pr-4">Prev. Marks</th>
                      <th className="pb-2">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {group.members?.map((m) => {
                      const att = summaryMap[String(m._id)];
                      return (
                        <tr key={m._id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-800 dark:text-white">{m.name}</p>
                            <p className="text-xs text-gray-400">{m.email}</p>
                          </td>
                          <td className="py-2 pr-4 text-gray-500 dark:text-gray-400">{m.rollNo || '—'}</td>
                          <td className="py-2 pr-4 text-gray-500 dark:text-gray-400">{m.mobile || '—'}</td>
                          <td className="py-2 pr-4">
                            {m.marksheetUrl ? (
                              <button
                                onClick={() => setMarksheetStudent(m)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
                              >
                                View Marksheet
                              </button>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                          <td className="py-2 pr-4 text-gray-500 dark:text-gray-400">{m.previousMarks ?? '—'}%</td>
                          <td className="py-2">
                            {att ? (
                              <div className="flex flex-col">
                                <AttendanceBadge percentage={att.percentage} />
                                <span className="text-xs text-gray-400">{att.present}/{att.totalSessions} sessions</span>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">No data</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 flex-wrap">
              <Button variant="primary" onClick={() => setShowFeedback(true)}>
                <MdFeedback size={16} /> Give Feedback
              </Button>
              {group.project && !group.project.isCompleted && (
                <Button variant="primary" onClick={() => setShowConfirm(true)}>
                  <MdCheckCircle size={16} /> Mark Complete
                </Button>
              )}
              {group.project?.isCompleted && (
                <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 font-medium">
                  <MdCheckCircle size={16} /> Project Completed
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {showFeedback && <FeedbackModal group={group} onClose={() => setShowFeedback(false)} />}

      {marksheetStudent && (
        <MarksheetModal student={marksheetStudent} onClose={() => setMarksheetStudent(null)} />
      )}

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm shadow-xl p-6">
            <h3 className="font-semibold text-gray-800 dark:text-white mb-2">Mark Project Complete?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              This will mark "{group.project?.title}" as completed. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowConfirm(false)}>
                Cancel
              </Button>
              <Button variant="primary" loading={completing} onClick={handleMarkComplete}>
                {completing ? 'Completing...' : 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function TeacherGroups() {
  const { data, isLoading, isError, refetch } = useGetTeacherGroupsQuery();
  const groups = data?.groups || [];

  // Multiple groups can be expanded independently
  const [expandedIds, setExpandedIds] = useState(new Set());

  const handleToggle = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Groups" />
        <Skeleton.Card count={3} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Groups" />
        <ErrorState message="Failed to load groups." onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Groups" />

      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <MdGroup size={48} />
          <p className="mt-3 text-sm">No groups assigned yet.</p>
        </div>
      ) : (
        <motion.div
          className="flex flex-col gap-4"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {groups.map((g) => (
            <motion.div key={g._id} variants={staggerItem}>
              <GroupCard
                group={g}
                isExpanded={expandedIds.has(g._id)}
                onToggle={() => handleToggle(g._id)}
              />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
