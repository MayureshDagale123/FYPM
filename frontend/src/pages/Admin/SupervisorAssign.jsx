import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useAssignSupervisorsMutation, useConfirmSupervisorsMutation } from '../../features/admin/adminApi';
import { MdRefresh, MdCheck } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { staggerContainer, staggerItem } from '../../utils/animations';

export default function SupervisorAssign() {
  const [preview, setPreview] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [offset, setOffset] = useState(0);

  const [assignSupervisors, { isLoading: previewing, reset: resetAssign }] = useAssignSupervisorsMutation();
  const [confirmSupervisors, { isLoading: confirming }] = useConfirmSupervisorsMutation();

  const handleGenerate = async () => {
    setConfirmed(false);
    setPreview(null);
    resetAssign();
    try {
      const result = await assignSupervisors(offset).unwrap();
      setPreview(result);
      setOffset((prev) => prev + 1);
      if (!result.assignments?.length && !result.unassignable?.length) {
        toast(result.message || 'All groups already have supervisors', { icon: 'ℹ️' });
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to generate assignments');
    }
  };

  const handleConfirm = async () => {
    if (!preview?.assignments?.length) return;
    try {
      await confirmSupervisors(preview.assignments).unwrap();
      toast.success('Supervisors assigned successfully');
      setConfirmed(true);
      setPreview(null);
      setOffset(0);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to confirm assignments');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Assign Supervisors" />

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Assigns supervisors using a <strong>department-strict round-robin</strong> algorithm —
          IT teachers go to IT groups, CS teachers to CS groups, etc.
          Groups with no matching department teacher are flagged for manual assignment via the Groups tab.
        </p>

        <div className="flex gap-3 flex-wrap">
          <Button variant="primary" onClick={handleGenerate} disabled={previewing} loading={previewing}>
            {!previewing && <MdRefresh size={16} />}
            Generate Preview to assign Supervisor
          </Button>

          {preview?.assignments?.length > 0 && !confirmed && (
            <Button
              onClick={handleConfirm}
              disabled={confirming}
              loading={confirming}
              className="bg-green-600 hover:bg-green-700 text-white focus:ring-green-500"
            >
              {!confirming && <MdCheck size={16} />}
              Confirm Assignments
            </Button>
          )}
        </div>
      </div>

      {confirmed && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl p-4 text-green-800 dark:text-green-300 text-sm">
          Supervisors assigned successfully. Click "Generate Preview" to create a new assignment.
        </div>
      )}

      {/* Assignable groups preview */}
      {preview?.assignments?.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">
              Preview — {preview.assignments.length} assignment{preview.assignments.length !== 1 ? 's' : ''}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">All assignments are department-matched. Review before confirming.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Group</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Department</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Assigned Teacher</th>
                </tr>
              </thead>
              <motion.tbody
                className="divide-y divide-gray-100 dark:divide-gray-700"
                variants={staggerContainer}
                initial="initial"
                animate="animate"
              >
                {preview.assignments.map((a, i) => (
                  <motion.tr key={i} variants={staggerItem} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{a.groupName}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                        {a.groupDepartment || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                      {a.teacherName}
                      <span className="ml-2 text-xs text-gray-400">({a.teacherDepartment})</span>
                    </td>
                  </motion.tr>
                ))}
              </motion.tbody>
            </table>
          </div>
        </div>
      )}

      {/* Unassignable groups — no matching dept teacher */}
      {preview?.unassignable?.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-yellow-200 dark:border-yellow-700">
            <h2 className="text-base font-semibold text-yellow-800 dark:text-yellow-300">
              ⚠ {preview.unassignable.length} group{preview.unassignable.length !== 1 ? 's' : ''} need manual assignment
            </h2>
            <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-0.5">
              No teacher found for these departments. Go to the <strong>Groups</strong> tab to assign a supervisor manually.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-yellow-100/50 dark:bg-yellow-900/10">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-yellow-700 dark:text-yellow-400 uppercase">Group</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-yellow-700 dark:text-yellow-400 uppercase">Department (no teacher)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-yellow-100 dark:divide-yellow-900/20">
                {preview.unassignable.map((u, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">{u.groupName}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-yellow-200 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300">
                        {u.groupDepartment || 'No department set'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {preview?.assignments?.length === 0 && preview?.unassignable?.length === 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl p-4 text-blue-800 dark:text-blue-300 text-sm">
          {preview.message || 'All groups already have supervisors assigned.'}
        </div>
      )}
    </div>
  );
}
