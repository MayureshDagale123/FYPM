import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useGetGroupsQuery, useAssignSupervisorMutation, useGetTeachersQuery, useDeleteAllGroupsMutation, useRemoveGroupMembersMutation, useDeleteGroupMutation } from '../../features/admin/adminApi';
import { MdPersonRemove, MdDeleteSweep, MdClose, MdFolderOpen, MdGroupRemove, MdDelete, MdInbox } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { staggerContainer, staggerItem } from '../../utils/animations';

function ConfirmModal({ onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Delete All Groups?</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          This will permanently delete all groups, group requests, project requests, projects, and reset all student group assignments. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-60 transition">
            {loading ? 'Deleting...' : 'Yes, Delete All'}
          </button>
          <button onClick={onCancel} disabled={loading}
            className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm transition">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteGroupModal({ groupName, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Delete Group?</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
          This will permanently delete <strong>{groupName}</strong> and all its associated data (requests, project, messages, attendance, files). This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-60 transition">
            {loading ? 'Deleting...' : 'Yes, Delete'}
          </button>
          <button onClick={onCancel} disabled={loading}
            className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm transition">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectDetailsModal({ project, groupName, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h3 className="text-base font-semibold text-gray-800 dark:text-white">Project Details</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{groupName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <MdClose size={20} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {/* Status */}
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              project.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
              : project.status === 'completed' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
              : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
            }`}>{project.status}</span>
            {project.isCompleted && (
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">✓ Completed</span>
            )}
          </div>

          {/* Title */}
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Title</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">{project.title}</p>
          </div>

          {/* Description */}
          {project.description && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Description</p>
              <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{project.description}</p>
            </div>
          )}

          {/* Objectives */}
          {project.objectives?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Objectives</p>
              <ul className="list-disc list-inside space-y-0.5">
                {project.objectives.map((o, i) => (
                  <li key={i} className="text-sm text-gray-600 dark:text-gray-300">{o}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tech Stack */}
          {project.techStack?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Tech Stack</p>
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Deadline */}
          {project.deadline && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Deadline</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">{new Date(project.deadline).toLocaleDateString()}</p>
            </div>
          )}

          {/* Completed at */}
          {project.completedAt && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Completed On</p>
              <p className="text-sm text-gray-600 dark:text-gray-300">{new Date(project.completedAt).toLocaleDateString()}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Remove Members Modal ─────────────────────────────────────────────────────
function RemoveMembersModal({ group, onClose, onSuccess }) {
  const [selected, setSelected] = useState(new Set());
  const [removeMembers, { isLoading }] = useRemoveGroupMembersMutation();

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleConfirm = async () => {
    if (selected.size === 0) {
      toast.error('Select at least one member to remove');
      return;
    }
    try {
      await removeMembers({ id: group._id, memberIds: Array.from(selected) }).unwrap();
      toast.success(`${selected.size} member(s) removed`);
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to remove members');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h3 className="text-base font-semibold text-gray-800 dark:text-white">Remove Members</h3>
            <p className="text-xs text-gray-400 mt-0.5">{group.groupName}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <MdClose size={20} />
          </button>
        </div>

        {/* Member list */}
        <div className="px-6 py-4 max-h-72 overflow-y-auto">
          {group.members?.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No members in this group.</p>
          ) : (
            <ul className="space-y-2">
              {group.members.map((m) => (
                <li key={m._id}>
                  <label className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={selected.has(m._id)}
                      onChange={() => toggle(m._id)}
                      className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-white">
                        {m.name}
                        {group.adminStudent === m._id && (
                          <span className="ml-1.5 text-xs text-indigo-500 font-normal">(Group Admin)</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-400">{m.rollNo || m.email}</p>
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-400">
            {selected.size > 0 ? `${selected.size} selected` : 'No members selected'}
          </p>
          <div className="flex gap-2">
            <button onClick={onClose} disabled={isLoading}
              className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition">
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isLoading || selected.size === 0}
              className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50 transition"
            >
              {isLoading ? 'Removing…' : 'Remove Selected'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Groups() {
  const [supervisorStatus, setSupervisorStatus] = useState('');
  const [status, setStatus] = useState('');
  const [exporting, setExporting] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [projectModal, setProjectModal] = useState(null); // { project, groupName }
  const [removeMembersGroup, setRemoveMembersGroup] = useState(null);
  const [deleteGroupId, setDeleteGroupId] = useState(null);

  const { data, isLoading, isError, refetch } = useGetGroupsQuery({ supervisorStatus, status });
  const { data: teachersData } = useGetTeachersQuery();
  const [assignSupervisor, { isLoading: assigning }] = useAssignSupervisorMutation();
  const [deleteAllGroups, { isLoading: deletingAll }] = useDeleteAllGroupsMutation();
  const [deleteGroup, { isLoading: deletingGroup }] = useDeleteGroupMutation();

  const groups = data?.groups || [];
  const stats = data?.stats || {};
  const teachers = teachersData?.teachers || [];

  const handleAssign = async (groupId, teacherId) => {
    if (!teacherId) return;
    try {
      await assignSupervisor({ id: groupId, teacherId }).unwrap();
      toast.success('Supervisor assigned');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to assign supervisor');
    }
  };

  const handleRemove = async (groupId) => {
    try {
      await assignSupervisor({ id: groupId, teacherId: null }).unwrap();
      toast.success('Supervisor removed');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to remove supervisor');
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      const pageW = doc.internal.pageSize.getWidth();
      const margin = 14;
      const colWidths = [50, 55, 75]; // Group | Supervisor | Members
      const headers = ['Group', 'Supervisor', 'Members'];
      let y = 20;

      // Title
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Groups Report', margin, y);
      y += 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(120);
      doc.text(`Generated: ${new Date().toLocaleDateString()}  |  Total: ${groups.length} groups`, margin, y);
      doc.setTextColor(0);
      y += 8;

      // Header row
      doc.setFillColor(59, 130, 246); // blue-500
      doc.rect(margin, y, colWidths[0] + colWidths[1] + colWidths[2], 8, 'F');
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255);
      let x = margin;
      headers.forEach((h, i) => {
        doc.text(h, x + 3, y + 5.5);
        x += colWidths[i];
      });
      doc.setTextColor(0);
      y += 8;

      // Data rows
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);

      groups.forEach((g, idx) => {
        const memberLines = (g.members || []).map((m) => `${m.name}${m.rollNo ? ` (${m.rollNo})` : ''}`);
        const memberText = memberLines.join('\n') || '—';
        const memberSplit = doc.splitTextToSize(memberText, colWidths[2] - 6);
        const rowH = Math.max(10, memberSplit.length * 4.5 + 4);

        // Check page overflow
        if (y + rowH > doc.internal.pageSize.getHeight() - 14) {
          doc.addPage();
          y = 14;
        }

        // Alternating row background
        if (idx % 2 === 0) {
          doc.setFillColor(243, 244, 246); // gray-100
          doc.rect(margin, y, colWidths[0] + colWidths[1] + colWidths[2], rowH, 'F');
        }

        // Row border
        doc.setDrawColor(220, 220, 220);
        doc.rect(margin, y, colWidths[0] + colWidths[1] + colWidths[2], rowH, 'S');

        x = margin;

        // Group column
        doc.setFont('helvetica', 'bold');
        doc.text(g.groupName || '—', x + 3, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100);
        doc.text(g.groupId || '', x + 3, y + 9);
        doc.setTextColor(0);
        x += colWidths[0];

        // Supervisor column
        const supName = g.supervisor?._id ? g.supervisor.name : 'Unassigned';
        const supDept = g.supervisor?._id ? (g.supervisor.department || '') : '';
        doc.setFont('helvetica', 'bold');
        doc.text(supName, x + 3, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100);
        if (supDept) doc.text(supDept, x + 3, y + 9);
        doc.setTextColor(0);
        x += colWidths[1];

        // Members column
        doc.text(memberSplit, x + 3, y + 5);

        y += rowH;
      });

      doc.save('groups-report.pdf');
      toast.success('PDF exported');
    } catch (err) {
      console.error(err);
      toast.error('PDF export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    try {
      await deleteAllGroups().unwrap();
      toast.success('All groups deleted');
      setShowDeleteAll(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete groups');
    }
  };

  const handleDeleteGroup = async () => {
    try {
      await deleteGroup(deleteGroupId).unwrap();
      toast.success('Group deleted');
      setDeleteGroupId(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete group');
    }
  };

  if (isError) return <ErrorState message="Failed to load groups" onRetry={refetch} />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title="Groups"
        action={
          <div className="flex gap-2">
            <Button variant="danger" onClick={() => setShowDeleteAll(true)}>
              <MdDeleteSweep size={16} /> Delete All
            </Button>
            <Button variant="secondary" onClick={handleExportPDF} disabled={exporting} loading={exporting}>
              {exporting ? 'Exporting…' : 'Export PDF'}
            </Button>
          </div>
        }
      />

      {/* Stats */}
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full">
          {stats.total || 0} total
        </span>
        <span className="bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full">
          {stats.active || 0} active
        </span>
        <span className="bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-3 py-1 rounded-full">
          {stats.withoutSupervisor || 0} without supervisor
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={supervisorStatus}
          onChange={(e) => setSupervisorStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Supervisor Status</option>
          <option value="assigned">Has Supervisor</option>
          <option value="unassigned">No Supervisor</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Statuses</option>
          <option value="forming">Forming</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
              <th className="px-4 py-3 font-medium">Group</th>
              <th className="px-4 py-3 font-medium">Supervisor</th>
              <th className="px-4 py-3 font-medium">Members</th>
              <th className="px-4 py-3 font-medium">Remove Members</th>
              <th className="px-4 py-3 font-medium">Assign Supervisor</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              {Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-32" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-24" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-28" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-20" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-28" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-20" /></td>
                </tr>
              ))}
            </tbody>
          ) : groups.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <MdInbox size={40} />
                    <p className="mt-2 text-sm">No groups found</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
              {groups.map((g) => {
                const hasSupervisor = !!(g.supervisor && g.supervisor._id);
                const canAssign = g.isApproved;
                return (
                  <motion.tr key={g._id} variants={staggerItem} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    {/* Group info */}
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800 dark:text-white">{g.groupName}</p>
                      <p className="text-xs text-gray-400">{g.groupId}</p>
                      <StatusBadge status={g.status} />
                    </td>

                    {/* Current supervisor */}
                    <td className="px-4 py-3">
                      {hasSupervisor ? (
                        <div>
                          <p className="text-gray-800 dark:text-white font-medium">{g.supervisor.name}</p>
                          <p className="text-xs text-gray-400">{g.supervisor.department}</p>
                        </div>
                      ) : (
                        <span className="text-yellow-500 text-xs font-medium">Unassigned</span>
                      )}
                    </td>

                    {/* Members */}
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        {(g.members || []).map((m) => (
                          <p key={m._id} className="text-xs text-gray-600 dark:text-gray-300">
                            {m.name} <span className="text-gray-400">({m.rollNo})</span>
                          </p>
                        ))}
                      </div>
                    </td>

                    {/* Remove Members */}
                    <td className="px-4 py-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setRemoveMembersGroup(g)}
                        disabled={!g.members?.length}
                        className="flex items-center gap-1.5 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-40"
                      >
                        <MdGroupRemove size={14} /> Remove Members
                      </Button>
                    </td>

                    {/* Assign supervisor */}
                    <td className="px-4 py-3">
                      {!canAssign ? (
                        <span className="text-xs text-gray-400 dark:text-gray-500 italic">Pending approval</span>
                      ) : (
                        <select
                          key={g._id + (g.supervisor?._id || 'none')}
                          defaultValue=""
                          disabled={hasSupervisor || assigning}
                          onChange={(e) => { if (e.target.value) handleAssign(g._id, e.target.value); }}
                          className={`px-2 py-1.5 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                            hasSupervisor
                              ? 'border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700/50 text-gray-400 cursor-not-allowed'
                              : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white'
                          }`}
                        >
                          <option value="">— Select Teacher —</option>
                          {teachers.map((t) => (
                            <option key={t._id} value={t._id}>{t.name}{(t.department==="Information Technology")?" - IT":(t.department==="Computer Technology")?" - CM":(t.department==="Electronics and Telecommunications")?" - E&TC":(t.department==="Electrical")?" - EL":(t.department==="Mechanical")?" - ME":(t.department==="Polymer")?" - PM":(t.department==="Civil")?" - CE":(t.department==="Automobile")?" - AE":(t.department==="Dress Design")?" - DD":(t.department==="Interior Design")?" - ID":""}</option>
                          ))}
                        </select>
                      )}
                    </td>

                    {/* Actions column */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2 w-max">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => g.project && setProjectModal({ project: g.project, groupName: g.groupName })}
                          disabled={!g.project}
                          title={g.project ? 'View project details' : 'No approved project'}
                          className={`flex items-center gap-1.5 ${
                            g.project
                              ? 'text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                              : 'text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-gray-600 cursor-not-allowed'
                          }`}
                        >
                          <MdFolderOpen size={14} /> Project Details
                        </Button>

                        {hasSupervisor && canAssign ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(g._id)}
                            disabled={assigning}
                            className="flex items-center gap-1.5 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <MdPersonRemove size={14} /> Remove Supervisor
                          </Button>
                        ) : null}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteGroupId(g._id)}
                          className="flex items-center gap-1.5 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <MdDelete size={14} /> Delete Group
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </motion.tbody>
          )}
        </table>
      </div>

      {showDeleteAll && (
        <ConfirmModal
          onConfirm={handleDeleteAll}
          onCancel={() => setShowDeleteAll(false)}
          loading={deletingAll}
        />
      )}

      {projectModal && (
        <ProjectDetailsModal
          project={projectModal.project}
          groupName={projectModal.groupName}
          onClose={() => setProjectModal(null)}
        />
      )}

      {removeMembersGroup && (
        <RemoveMembersModal
          group={removeMembersGroup}
          onClose={() => setRemoveMembersGroup(null)}
          onSuccess={refetch}
        />
      )}

      {deleteGroupId && (
        <DeleteGroupModal
          groupName={groups.find((g) => g._id === deleteGroupId)?.groupName || 'this group'}
          onConfirm={handleDeleteGroup}
          onCancel={() => setDeleteGroupId(null)}
          loading={deletingGroup}
        />
      )}
    </div>
  );
}
