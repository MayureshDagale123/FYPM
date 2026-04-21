import { useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { MdBook, MdAdd, MdEdit, MdDelete, MdClose, MdCheck, MdLock } from 'react-icons/md';
import {
  useGetMyGroupQuery,
  useGetMyDiaryEntriesQuery,
  useUpsertDiaryEntryMutation,
  useDeleteDiaryEntryMutation,
} from '../../features/student/studentApi';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const labelCls = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

function EntryForm({ existing, onClose, onSaved }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState({
    date: existing ? format(new Date(existing.date), 'yyyy-MM-dd') : today,
    title: existing?.title || '',
    content: existing?.content || '',
    hoursWorked: existing?.hoursWorked ?? 0,
    tagInput: '',
    tags: existing?.tags || [],
  });
  const [upsert, { isLoading }] = useUpsertDiaryEntryMutation();

  const addTag = () => {
    const t = form.tagInput.trim();
    if (t && !form.tags.includes(t)) setForm({ ...form, tags: [...form.tags, t], tagInput: '' });
    else setForm({ ...form, tagInput: '' });
  };

  const removeTag = (t) => setForm({ ...form, tags: form.tags.filter((x) => x !== t) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Title and content are required');
      return;
    }
    try {
      await upsert({ date: form.date, title: form.title, content: form.content, hoursWorked: Number(form.hoursWorked), tags: form.tags }).unwrap();
      toast.success(existing ? 'Entry updated' : 'Entry saved');
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save entry');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-white">{existing ? 'Edit Entry' : 'New Diary Entry'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><MdClose size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Date</label>
              <input type="date" value={form.date} max={today}
                onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Hours Worked</label>
              <input type="number" min={0} max={24} step={0.5} value={form.hoursWorked}
                onChange={(e) => setForm({ ...form, hoursWorked: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls} placeholder="What did you work on today?" maxLength={200} />
          </div>
          <div>
            <label className={labelCls}>Content *</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={5} className={inputCls} placeholder="Describe your progress, challenges, and plans..." maxLength={3000} />
            <p className="text-xs text-gray-400 mt-1 text-right">{form.content.length}/3000</p>
          </div>
          <div>
            <label className={labelCls}>Tags (optional)</label>
            <div className="flex gap-2 mb-2">
              <input value={form.tagInput} onChange={(e) => setForm({ ...form, tagInput: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                className={inputCls} placeholder="e.g. backend, research" />
              <button type="button" onClick={addTag}
                className="px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm hover:bg-gray-200 dark:hover:bg-gray-600">Add</button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.tags.map((t) => (
                  <span key={t} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                    {t}
                    <button type="button" onClick={() => removeTag(t)} className="hover:text-red-500">&times;</button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-3 justify-end pt-1">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isLoading}>
              <MdCheck size={16} /> {isLoading ? 'Saving…' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EntryCard({ entry, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteEntry, { isLoading: deleting }] = useDeleteDiaryEntryMutation();

  const handleDelete = async () => {
    try {
      await deleteEntry(entry._id).unwrap();
      toast.success('Entry deleted');
      onDelete?.();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded">
                {format(new Date(entry.date), 'dd MMM yyyy')}
              </span>
              {entry.hoursWorked > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">{entry.hoursWorked}h worked</span>
              )}
            </div>
            <p className="font-medium text-gray-800 dark:text-white mt-1 truncate">{entry.title}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={(e) => { e.stopPropagation(); onEdit(entry); }}
              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition">
              <MdEdit size={16} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(true); }}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition">
              <MdDelete size={16} />
            </button>
            <span className="text-gray-400 text-sm ml-1">{expanded ? '▲' : '▼'}</span>
          </div>
        </div>
        {entry.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {entry.tags.map((t) => (
              <span key={t} className="px-1.5 py-0.5 rounded text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">{t}</span>
            ))}
          </div>
        )}
      </div>
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700 pt-3">
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{entry.content}</p>
        </div>
      )}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirmDelete(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-gray-800 dark:text-white mb-2">Delete Entry?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
              <Button variant="danger" loading={deleting} onClick={handleDelete}>
                {deleting ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentDailyDiary() {
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState(null);

  const { data: groupData } = useGetMyGroupQuery();
  const group = groupData?.group;
  const hasSupervisor = !!group?.supervisor;

  const { data, isLoading, refetch } = useGetMyDiaryEntriesQuery(undefined, { skip: !hasSupervisor });
  const entries = data?.entries || [];

  // Locked state — no supervisor yet
  if (!hasSupervisor) {
    return (
      <div className="space-y-4">
        <PageHeader title="Daily Diary" />
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-center px-6">
          <MdLock size={48} className="text-gray-300 dark:text-gray-600 mb-4" />
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Daily Diary Locked</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
            The daily diary becomes available once a supervisor has been assigned to your group. Please wait for the admin to assign a supervisor.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Diary"
        action={
          <Button
            variant="primary"
            onClick={() => { setEditEntry(null); setShowForm(true); }}
          >
            <MdAdd size={18} /> New Entry
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton.Card count={3} />
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <MdBook size={48} className="text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No diary entries yet. Start writing!</p>
        </div>
      ) : (
        <motion.div
          className="space-y-3"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {entries.map((entry) => (
            <motion.div key={entry._id} variants={staggerItem}>
              <EntryCard
                entry={entry}
                onEdit={(e) => { setEditEntry(e); setShowForm(true); }}
                onDelete={refetch}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {showForm && (
        <EntryForm
          existing={editEntry}
          onClose={() => { setShowForm(false); setEditEntry(null); }}
          onSaved={refetch}
        />
      )}
    </div>
  );
}
