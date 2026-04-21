import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetMyGroupQuery,
  useGetMyGroupRequestQuery,
  useGetMyProjectRequestsQuery,
  useSubmitGroupRequestMutation,
} from '../../features/student/studentApi';
import { MdGroup, MdSend, MdCheckCircle } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

export default function GroupDetail() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const { data: groupData, isLoading, isError, refetch } = useGetMyGroupQuery();
  const { data: groupReqData } = useGetMyGroupRequestQuery();
  const { data: projectReqData } = useGetMyProjectRequestsQuery();
  const [submitGroupRequest, { isLoading: submitting }] = useSubmitGroupRequestMutation();

  const group = groupData?.group;
  const groupRequest = groupReqData?.groupRequest;
  // Latest project request or the approved project linked to the group
  const project = group?.project;
  const latestProjectReq = projectReqData?.requests?.[0];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Group Detail" />
        <Skeleton.Card count={2} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Group Detail" />
        <ErrorState message="Failed to load group data." onRetry={refetch} />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="flex flex-col items-center justify-center h-60 gap-4 text-center">
        <MdGroup size={48} className="text-gray-300 dark:text-gray-600" />
        <div>
          <p className="text-lg font-semibold text-gray-600 dark:text-gray-300">You are not in any group yet</p>
          <p className="text-sm text-gray-400 mt-1">Go to Group Formation to send or accept join requests.</p>
        </div>
        <Button variant="primary" onClick={() => navigate('/student/group-formation')}>
          Go to Group Formation
        </Button>
      </div>
    );
  }

  const isAdmin = user?.isGroupAdmin;
  const isApproved = group.isApproved;

  const handleSubmitGroupRequest = async () => {
    try {
      await submitGroupRequest().unwrap();
      toast.success('Group request submitted');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit group request');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={group.groupName}
        action={<StatusBadge status={group.status} />}
      />

      {/* Group Request Section (admin only, not yet approved) */}
      {isAdmin && !isApproved && (
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-700 rounded-xl p-5">
          <h2 className="text-base font-semibold text-indigo-800 dark:text-indigo-300 mb-2">
            Submit Group for Approval
          </h2>
          {groupRequest ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Group request status:
                </p>
                <StatusBadge status={groupRequest.status} />
              </div>
              {groupRequest.status === 'rejected' && (
                <>
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Your group request was rejected. You can submit a new request.
                  </p>
                  <Button
                    variant="primary"
                    loading={submitting}
                    onClick={handleSubmitGroupRequest}
                  >
                    <MdSend size={16} />
                    Re-submit Group Request
                  </Button>
                </>
              )}
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                As group admin, you can submit your group for admin approval.
              </p>
              <Button
                variant="primary"
                loading={submitting}
                onClick={handleSubmitGroupRequest}
              >
                <MdSend size={16} />
                Submit Group Request
              </Button>
            </>
          )}
        </div>
      )}

      {/* Members Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white">
            Members ({group.members?.length || 0})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {['Name', 'Roll No', 'Role', 'Mobile', 'Email', 'Department', 'Marks %'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <motion.tbody
              className="divide-y divide-gray-100 dark:divide-gray-700"
              variants={staggerContainer}
              initial="initial"
              animate="animate"
            >
              {group.members?.map((m) => (
                <motion.tr key={m._id} variants={staggerItem} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition">
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{m.name}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.rollNo || '—'}</td>
                  <td className="px-4 py-3">
                    {m.isGroupAdmin ? (
                      <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs rounded-full font-medium">
                        Admin
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full">
                        Member
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.mobile || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.email}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{m.department || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                    {m.previousMarks != null ? `${m.previousMarks}%` : '—'}
                  </td>
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      </div>

      {/* Project Info — always shows submitted proposal data */}
      {latestProjectReq ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5" id="project-details">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">Project Details</h2>
            <StatusBadge status={latestProjectReq.status} />
          </div>

          <div className="space-y-3">
            {/* Title */}
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Title</p>
              <p className="font-medium text-gray-800 dark:text-white">{latestProjectReq.title}</p>
            </div>

            {/* Description */}
            {latestProjectReq.description && (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Description</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{latestProjectReq.description}</p>
              </div>
            )}

            {/* Objectives */}
            {latestProjectReq.objectives?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Objectives</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {latestProjectReq.objectives.map((o, i) => (
                    <li key={i} className="text-sm text-gray-600 dark:text-gray-300">{o}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tech Stack */}
            {latestProjectReq.techStack?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Tech Stack</p>
                <div className="flex flex-wrap gap-1.5">
                  {latestProjectReq.techStack.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Deadline & completion — from approved project if available */}
            {project?.deadline && (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Deadline</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{new Date(project.deadline).toLocaleDateString()}</p>
              </div>
            )}

            {project?.isCompleted && (
              <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1 font-medium">
                <MdCheckCircle size={15} /> Project Completed
              </p>
            )}

            {/* Admin rejection reason */}
            {latestProjectReq.status === 'rejected' && latestProjectReq.adminComment && (
              <div className="mt-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-1">Rejection Reason</p>
                <p className="text-sm text-red-600 dark:text-red-300">{latestProjectReq.adminComment}</p>
              </div>
            )}
          </div>
        </div>
      ) : isApproved && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-3">Project</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">No project proposal submitted yet.</p>
          {isAdmin && (
            group.supervisor ? (
              <Button variant="primary" onClick={() => navigate('/student/project')}>
                <MdSend size={15} /> Submit Proposal
              </Button>
            ) : (
              <p className="text-xs text-yellow-600 dark:text-yellow-400">
                A supervisor must be assigned to your group before submitting a proposal.
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
