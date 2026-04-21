import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetStudentsQuery, useCreateStudentMutation, useDeleteStudentMutation,
  useDeleteAllStudentsMutation, useForceAssignStudentMutation, useGetGroupsQuery,
} from '../../features/admin/adminApi';
import { DEPARTMENTS } from '../../utils/departments';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';
import { MdInbox } from 'react-icons/md';
import { staggerContainer, staggerItem } from '../../utils/animations';

const inputClass = "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Students() {
  const [search, setSearch] = useState('');
  const [groupStatus, setGroupStatus] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [assignStudent, setAssignStudent] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', rollNo: '', department: '', previousMarks: '' });

  const { data, isLoading, isError, refetch } = useGetStudentsQuery({ search, groupStatus });
  const { data: groupsData } = useGetGroupsQuery();
  const [createStudent, { isLoading: creating }] = useCreateStudentMutation();
  const [deleteStudent, { isLoading: deleting }] = useDeleteStudentMutation();
  const [deleteAllStudents, { isLoading: deletingAll }] = useDeleteAllStudentsMutation();
  const [forceAssign, { isLoading: assigning }] = useForceAssignStudentMutation();

  const students = data?.students || [];
  const groups = groupsData?.groups || [];
  const total = students.length;
  const assigned = students.filter((s) => s.groupId).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createStudent({ ...form, previousMarks: Number(form.previousMarks) }).unwrap();
      toast.success('Student created');
      setShowAdd(false);
      setForm({ name: '', email: '', rollNo: '', department: '', previousMarks: '' });
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to create student');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteStudent(deleteId).unwrap();
      toast.success('Student deleted');
      setDeleteId(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete');
    }
  };

  const handleDeleteAll = async () => {
    try {
      await deleteAllStudents().unwrap();
      toast.success('All students deleted');
      setShowDeleteAll(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete all');
    }
  };

  const handleAssign = async () => {
    if (!selectedGroup) return toast.error('Select a group');
    try {
      await forceAssign({ id: assignStudent._id, groupId: selectedGroup }).unwrap();
      toast.success('Student assigned');
      setAssignStudent(null);
      setSelectedGroup('');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to assign');
    }
  };

  if (isError) return <ErrorState message="Failed to load students" onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Students"
        action={
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => setShowAdd(true)}>
              + Add Student
            </Button>
            <Button variant="danger" onClick={() => setShowDeleteAll(true)}>
              Delete All
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full">{total} total</span>
        <span className="bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full">{assigned} assigned</span>
        <span className="bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-3 py-1 rounded-full">{total - assigned} unassigned</span>
      </div>

      <div className="flex flex-wrap gap-3">
        <input placeholder="Search name, email, roll no..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64" />
        <select value={groupStatus} onChange={(e) => setGroupStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All</option>
          <option value="assigned">Assigned</option>
          <option value="unassigned">Unassigned</option>
        </select>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
              <th className="px-4 py-3 font-medium">Student</th>
              <th className="px-4 py-3 font-medium">Roll No</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Group</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-32" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-20" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-24" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-20" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-24" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-16" /></td>
                </tr>
              ))}
            </tbody>
          ) : students.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <MdInbox size={40} />
                    <p className="mt-2 text-sm">No students found</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
              {students.map((s) => (
                <motion.tr key={s._id} variants={staggerItem} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800 dark:text-white">{s.name}</p>
                    <p className="text-xs text-gray-400">{s.email}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{s.rollNo}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{s.department || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{s.mobile || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                    {s.groupId ? s.groupId.groupName : <span className="text-yellow-500">Unassigned</span>}
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => { setAssignStudent(s); setSelectedGroup(''); }}
                      disabled={!!s.groupId}
                      title={s.groupId ? 'Already in a group' : 'Assign to group'}
                      className={s.groupId ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed' : 'text-blue-500 hover:text-blue-700'}
                    >
                      Assign
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteId(s._id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      Delete
                    </Button>
                  </td>
                </motion.tr>
              ))}
            </motion.tbody>
          )}
        </table>
      </div>

      {showAdd && (
        <Modal title="Add Student" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleCreate} className="space-y-3">
            {[
              { key: 'name', label: 'Name', type: 'text' },
              { key: 'email', label: 'Email', type: 'email' },
              { key: 'rollNo', label: 'Roll No', type: 'text' },
              { key: 'previousMarks', label: 'Previous Marks (%)', type: 'number' },
            ].map(({ key, label, type }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">{label}</label>
                <input type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className={inputClass} />
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">Department</label>
              <select required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputClass}>
                <option value="">— Select Department —</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="submit" variant="primary" disabled={creating} loading={creating} className="flex-1">
                {creating ? 'Creating...' : 'Create'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowAdd(false)} className="flex-1">
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {assignStudent && (
        <Modal title={`Assign ${assignStudent.name} to Group`} onClose={() => setAssignStudent(null)}>
          <div className="space-y-3">
            <select value={selectedGroup} onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select a group...</option>
              {groups.filter((g) => g.status === 'active').map((g) => (
                <option key={g._id} value={g._id}>{g.groupName} ({g.groupId})</option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button variant="primary" onClick={handleAssign} disabled={assigning} loading={assigning} className="flex-1">
                {assigning ? 'Assigning...' : 'Assign'}
              </Button>
              <Button variant="secondary" onClick={() => setAssignStudent(null)} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {deleteId && (
        <Modal title="Confirm Delete" onClose={() => setDeleteId(null)}>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Delete this student?</p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={handleDelete} disabled={deleting} loading={deleting} className="flex-1">
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
            <Button variant="secondary" onClick={() => setDeleteId(null)} className="flex-1">
              Cancel
            </Button>
          </div>
        </Modal>
      )}

      {showDeleteAll && (
        <Modal title="Delete All Students" onClose={() => setShowDeleteAll(false)}>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            This will delete ALL students and clear all group memberships. This cannot be undone.
          </p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={handleDeleteAll} disabled={deletingAll} loading={deletingAll} className="flex-1">
              {deletingAll ? 'Deleting...' : 'Delete All'}
            </Button>
            <Button variant="secondary" onClick={() => setShowDeleteAll(false)} className="flex-1">
              Cancel
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
