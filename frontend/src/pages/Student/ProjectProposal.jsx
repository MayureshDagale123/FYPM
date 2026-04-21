import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetMyProjectRequestsQuery,
  useGetMyGroupQuery,
  useSubmitProjectRequestMutation,
} from '../../features/student/studentApi';
import { MdSend, MdLock, MdHistory } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

const initialForm = { title: '', description: '', techStack: '', objectives: '' };

export default function ProjectProposal() {
  const user = useSelector((s) => s.auth.user);
  const [form, setForm] = useState(initialForm);

  const { data: groupData } = useGetMyGroupQuery();
  const { data: requestsData, isLoading, isError, refetch } = useGetMyProjectRequestsQuery();
  const [submitProjectRequest, { isLoading: submitting }] = useSubmitProjectRequestMutation();

  const group = groupData?.group;
  const requests = requestsData?.requests || [];

  const hasPending = requests.some((r) => r.status === 'pending');
  const hasApproved = requests.some((r) => r.status === 'approved');
  const isGroupApproved = group?.isApproved;
  const isAdmin = user?.isGroupAdmin;
  const hasSupervisor = !!(group?.supervisor);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    try {
      await submitProjectRequest({
        title: form.title.trim(),
        description: form.description.trim(),
        techStack: form.techStack.split(',').map((s) => s.trim()).filter(Boolean),
        objectives: form.objectives.split(',').map((s) => s.trim()).filter(Boolean),
      }).unwrap();
      toast.success('Project proposal submitted');
      setForm(initialForm);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit proposal');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Project Proposal" />
        <Skeleton.Card count={2} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Project Proposal" />
        <ErrorState message="Failed to load project proposals." onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Project Proposal" />

      {/* Guard: group not approved */}
      {!isGroupApproved && (
        <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl p-4">
          <MdLock size={20} className="text-yellow-600 dark:text-yellow-400" />
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            Your group must be approved before submitting a project proposal.
          </p>
        </div>
      )}

      {/* Guard: no supervisor assigned */}
      {isGroupApproved && !hasSupervisor && (
        <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl p-4">
          <MdLock size={20} className="text-yellow-600 dark:text-yellow-400" />
          <p className="text-sm text-yellow-800 dark:text-yellow-300">
            A supervisor must be assigned to your group before submitting a project proposal.
          </p>
        </div>
      )}

      {/* Proposal Form (admin only, group approved, supervisor assigned, no pending/approved) */}
      {isAdmin && isGroupApproved && hasSupervisor && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Submit New Proposal</h2>
          {(hasPending || hasApproved) && (
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <MdLock size={16} />
              {hasApproved ? 'Your group already has an approved project.' : 'A pending proposal already exists.'}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                disabled={hasPending || hasApproved}
                placeholder="Project title"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                disabled={hasPending || hasApproved}
                rows={3}
                placeholder="Brief description of the project"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tech Stack <span className="text-xs text-gray-400">(comma-separated)</span>
              </label>
              <input
                name="techStack"
                value={form.techStack}
                onChange={handleChange}
                disabled={hasPending || hasApproved}
                placeholder="React, Node.js, MongoDB"
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Objectives <span className="text-xs text-gray-400">(comma-separated)</span>
              </label>
              <input
                name="objectives"
                value={form.objectives}
                onChange={handleChange}
                disabled={hasPending || hasApproved}
                placeholder="Build REST API, Implement auth, ..."
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={submitting || hasPending || hasApproved}
            >
              <MdSend size={16} />
              Submit Proposal
            </Button>
          </form>
        </div>
      )}

      {/* Past Requests */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Proposal History</h2>
        {requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <MdHistory size={32} />
            <p className="text-sm mt-2">No proposals submitted yet.</p>
          </div>
        ) : (
          <motion.ul
            className="space-y-3"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {requests.map((r) => (
              <motion.li key={r._id} variants={staggerItem} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-gray-800 dark:text-white text-sm">{r.title}</span>
                  <StatusBadge status={r.status} />
                </div>
                {r.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{r.description}</p>
                )}
                {r.adminComment && (
                  <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                    Admin comment: {r.adminComment}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                </p>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>
    </div>
  );
}
