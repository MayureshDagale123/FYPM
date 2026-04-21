import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useGetGroupRequestsQuery, useHandleGroupRequestMutation } from '../../features/admin/adminApi';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';
import { MdInbox } from 'react-icons/md';
import { staggerContainer, staggerItem } from '../../utils/animations';

export default function GroupRequests() {
  const { data, isLoading, isError, refetch } = useGetGroupRequestsQuery({ status: 'pending' });
  const [handleRequest, { isLoading: processing }] = useHandleGroupRequestMutation();

  const requests = data?.requests || [];

  const handle = async (id, action) => {
    try {
      await handleRequest({ id, action }).unwrap();
      toast.success(`Request ${action}d`);
    } catch (err) {
      toast.error(err?.data?.message || `Failed to ${action}`);
    }
  };

  if (isLoading) return <Skeleton.Card count={3} />;
  if (isError) return <ErrorState message="Failed to load group requests" onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader title="Group Requests" />
      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <MdInbox size={40} />
          <p className="mt-2 text-sm">No pending group requests</p>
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
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <p className="font-semibold text-gray-800 dark:text-white">{req.requestedBy?.name}</p>
                  <p className="text-sm text-gray-400">{req.requestedBy?.email} · {req.requestedBy?.department}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Roll: {req.requestedBy?.rollNo} · Marks: {req.requestedBy?.previousMarks}%</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" size="sm" onClick={() => handle(req._id, 'approve')} disabled={processing}>
                    Approve
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handle(req._id, 'reject')} disabled={processing}>
                    Reject
                  </Button>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Members ({req.members?.length || 0})</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(req.members || []).map((m) => (
                    <div key={m._id} className="bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 text-sm">
                      <p className="font-medium text-gray-800 dark:text-white">{m.name}</p>
                      <p className="text-xs text-gray-400">{m.rollNo} · {m.department} · {m.previousMarks}%</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
