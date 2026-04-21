import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetJoinRequestsQuery,
  useGetAvailableStudentsQuery,
  useSendJoinRequestMutation,
  useRespondToJoinRequestMutation,
  useCancelJoinRequestMutation,
  useGetMyGroupQuery,
} from '../../features/student/studentApi';
import { MdSearch, MdCheck, MdClose, MdSend, MdLock, MdPeople } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

function StudentCard({ student, onSend, sending }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
      <div>
        <p className="font-medium text-gray-800 dark:text-white text-sm">{student.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {student.rollNo} · {student.department}
          {student.previousMarks != null && ` · ${student.previousMarks}%`}
        </p>
      </div>
      <Button
        variant="primary"
        size="sm"
        onClick={() => onSend(student._id)}
        disabled={sending}
      >
        <MdSend size={14} /> Send
      </Button>
    </div>
  );
}

export default function JoinRequests() {
  const user = useSelector((s) => s.auth.user);
  const [search, setSearch] = useState('');

  const { data: groupData } = useGetMyGroupQuery();
  const { data: joinData, isLoading, isError, refetch } = useGetJoinRequestsQuery();
  const { data: availableData } = useGetAvailableStudentsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const [sendRequest, { isLoading: sending }] = useSendJoinRequestMutation();
  const [respondRequest, { isLoading: responding }] = useRespondToJoinRequestMutation();
  const [cancelRequest, { isLoading: cancelling }] = useCancelJoinRequestMutation();

  const group = groupData?.group;
  const requests = joinData?.requests || [];

  const incoming = requests.filter(
    (r) => String(r.to?._id) === String(user?.id || user?._id) && r.status === 'pending'
  );
  const sent = requests.filter(
    (r) => String(r.from?._id) === String(user?.id || user?._id)
  );

  const available = (availableData?.students || []).filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.rollNo || '').toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const handleSend = async (toUserId) => {
    try {
      await sendRequest(toUserId).unwrap();
      toast.success('Request sent');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send request');
    }
  };

  const handleRespond = async (id, action) => {
    try {
      await respondRequest({ id, action }).unwrap();
      toast.success(action === 'accept' ? 'Request accepted' : 'Request rejected');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to respond');
    }
  };

  const handleCancel = async (id) => {
    try {
      await cancelRequest(id).unwrap();
      toast.success('Request cancelled');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to cancel');
    }
  };

  if (group?.isApproved) {
    return (
      <div className="flex flex-col items-center justify-center h-60 gap-3 text-gray-400">
        <MdLock size={40} />
        <p className="text-lg font-medium">Your group is already approved</p>
        <p className="text-sm">Group formation is locked.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Group Formation" />
        <Skeleton.Card count={3} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Group Formation" />
        <ErrorState message="Failed to load join requests." onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Group Formation" />

      {/* Section A — Incoming Requests */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">
          Incoming Requests
          {incoming.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs rounded-full">
              {incoming.length}
            </span>
          )}
        </h2>
        {/* Show ALL received requests with status so user can see auto-cancelled ones */}
        {requests.filter((r) => String(r.to?._id) === String(user?.id || user?._id)).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <MdPeople size={32} />
            <p className="text-sm mt-2">No incoming requests.</p>
          </div>
        ) : (
          <motion.ul
            className="space-y-3"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {requests
              .filter((r) => String(r.to?._id) === String(user?.id || user?._id))
              .map((r) => (
              <motion.li key={r._id} variants={staggerItem} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800 dark:text-white text-sm">{r.from?.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {r.from?.rollNo} · {r.from?.department}
                    {r.from?.previousMarks != null && ` · ${r.from.previousMarks}%`}
                  </p>
                </div>
                {r.status === 'pending' ? (
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleRespond(r._id, 'accept')}
                      disabled={responding}
                    >
                      <MdCheck size={14} /> Accept
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleRespond(r._id, 'reject')}
                      disabled={responding}
                    >
                      <MdClose size={14} /> Reject
                    </Button>
                  </div>
                ) : (
                  <StatusBadge status={r.status} />
                )}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>

      {/* Section B — Find Students */}
      {!group && (
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Find Students</h2>
          <div className="flex gap-2 mb-4 flex-wrap">
            <div className="relative flex-1 min-w-[160px]">
              <MdSearch size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or roll no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          {available.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <MdPeople size={32} />
              <p className="text-sm mt-2">No available students found.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {available.map((s) => (
                <StudentCard key={s._id} student={s} onSend={handleSend} sending={sending} />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Section C — Sent Requests */}
      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h2 className="text-base font-semibold text-gray-800 dark:text-white mb-4">Sent Requests</h2>
        {sent.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <MdSend size={32} />
            <p className="text-sm mt-2">No sent requests.</p>
          </div>
        ) : (
          <motion.ul
            className="space-y-3"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {sent.map((r) => (
              <motion.li key={r._id} variants={staggerItem} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800 dark:text-white text-sm">{r.to?.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {r.to?.rollNo} · {r.to?.department}
                  </p>
                </div>
                {r.status === 'pending' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCancel(r._id)}
                    disabled={cancelling}
                  >
                    <MdClose size={14} /> Cancel
                  </Button>
                ) : (
                  <StatusBadge status={r.status} />
                )}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>
    </div>
  );
}
