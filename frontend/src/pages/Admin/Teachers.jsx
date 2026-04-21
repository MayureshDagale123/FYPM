import { useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useGetTeachersQuery, useCreateTeacherMutation, useDeleteTeacherMutation } from '../../features/admin/adminApi';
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

export default function Teachers() {
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', department: '', mobile: '' });

  const { data, isLoading, isError, refetch } = useGetTeachersQuery({ search });
  const [createTeacher, { isLoading: creating }] = useCreateTeacherMutation();
  const [deleteTeacher, { isLoading: deleting }] = useDeleteTeacherMutation();

  const teachers = data?.teachers || [];

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createTeacher(form).unwrap();
      toast.success('Teacher created');
      setShowAdd(false);
      setForm({ name: '', email: '', department: '', mobile: '' });
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to create teacher');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTeacher(deleteId).unwrap();
      toast.success('Teacher deleted');
      setDeleteId(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete');
    }
  };

  if (isError) return <ErrorState message="Failed to load teachers" onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Teachers"
        action={
          <Button variant="primary" onClick={() => setShowAdd(true)}>
            + Add Teacher
          </Button>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="flex gap-2 text-sm text-gray-500 dark:text-gray-400">
          <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full">
            {teachers.length} teachers
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64" />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-500 dark:text-gray-400">
              <th className="px-4 py-3 font-medium">Teacher</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">Groups</th>
              <th className="px-4 py-3 font-medium">Students</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              {Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-100 dark:border-gray-700">
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-32" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-24" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-20" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-8" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-8" /></td>
                  <td className="px-4 py-3"><Skeleton height="h-4" width="w-16" /></td>
                </tr>
              ))}
            </tbody>
          ) : teachers.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                    <MdInbox size={40} />
                    <p className="mt-2 text-sm">No teachers found</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
              {teachers.map((t) => (
                <motion.tr key={t._id} variants={staggerItem} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800 dark:text-white">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.email}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.department || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.mobile || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.assignedGroupsCount}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{t.totalStudents}</td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" onClick={() => setDeleteId(t._id)} className="text-red-500 hover:text-red-700">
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
        <Modal title="Add Teacher" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleCreate} className="space-y-3">
            {[
              { key: 'name', label: 'Name' },
              { key: 'email', label: 'Email', type: 'email' },
              { key: 'mobile', label: 'Mobile' },
            ].map(({ key, label, type = 'text' }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1">{label}</label>
                <input type={type} required={key !== 'mobile'}
                  value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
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

      {deleteId && (
        <Modal title="Confirm Delete" onClose={() => setDeleteId(null)}>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Are you sure you want to delete this teacher?</p>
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
    </div>
  );
}
