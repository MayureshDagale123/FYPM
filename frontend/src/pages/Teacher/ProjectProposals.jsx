import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useGetProjectProposalsQuery, useHandleProjectProposalMutation } from '../../features/teacher/teacherApi';
import { MdAssignment } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

function RejectModal({ onClose, onConfirm, isLoading }) {
  const [comment, setComment] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Reject Project Proposal</h3>
        <textarea
          placeholder="Supervisor comment (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 mb-4"
        />
        <div className="flex gap-2">
          <Button variant="danger" className="flex-1" onClick={() => onConfirm(comment)} disabled={isLoading} loading={isLoading}>
            {isLoading ? 'Rejecting...' : 'Reject'}
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectProposals() {
  const { data, isLoading, isError, refetch } = useGetProjectProposalsQuery({ status: 'pending' });
  const [handleProposal, { isLoading: processing }] = useHandleProjectProposalMutation();
  const [rejectTarget, setRejectTarget] = useState(null);

  const requests = data?.requests || [];

  const handleApprove = async (id) => {
    try {
      await handleProposal({ id, action: 'approve' }).unwrap();
      toast.success('Project proposal approved');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async (comment) => {
    try {
      await handleProposal({ id: rejectTarget, action: 'reject', adminComment: comment }).unwrap();
      toast.success('Project proposal rejected');
      setRejectTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to reject');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader title="Project Proposals" />
        <Skeleton.Card count={3} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-5">
        <PageHeader title="Project Proposals" />
        <ErrorState message="Failed to load project proposals." onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Project Proposals" />

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <MdAssignment size={48} />
          <p className="mt-3 text-sm">No pending project proposals.</p>
        </div>
      ) : (
        <motion.div
          className="space-y-4"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {requests.map((req) => (
            <motion.div key={req._id} variants={staggerItem} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white text-lg">{req.title}</p>
                  <p className="text-sm text-gray-400">
                    {req.groupId?.groupName} ({req.groupId?.groupId}) · Submitted by {req.submittedBy?.name}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApprove(req._id)}
                    disabled={processing}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setRejectTarget(req._id)}
                    disabled={processing}
                  >
                    Reject
                  </Button>
                </div>
              </div>

              {req.description && (
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{req.description}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {req.techStack?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tech Stack</p>
                    <div className="flex flex-wrap gap-1">
                      {req.techStack.map((t, i) => (
                        <span key={i} className="bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded text-xs">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
                {req.objectives?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Objectives</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {req.objectives.map((o, i) => (
                        <li key={i} className="text-xs text-gray-600 dark:text-gray-300">{o}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {req.groupId?.members?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Members</p>
                  <div className="flex flex-wrap gap-2">
                    {req.groupId.members.map((m) => (
                      <span key={m._id} className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded text-xs">
                        {m.name} ({m.rollNo})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>
      )}

      {rejectTarget && (
        <RejectModal
          onClose={() => setRejectTarget(null)}
          onConfirm={handleReject}
          isLoading={processing}
        />
      )}
    </div>
  );
}
