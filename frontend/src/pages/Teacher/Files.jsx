import { useState, useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';
import { useGetTeacherFilesQuery, useGetTeacherGroupsQuery } from '../../features/teacher/teacherApi';
import { MdFolder, MdDownload, MdInsertDriveFile, MdSearch, MdClose, MdOpenInNew, MdVisibility } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

const CATEGORY_COLORS = {
  report: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  document: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  presentation: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  code: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  other: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

const CATEGORIES = ['', 'report', 'document', 'presentation', 'code', 'other'];

function getExtension(filename) {
  return filename?.split('.').pop().toLowerCase() || '';
}

// ─── File Viewer Modal ────────────────────────────────────────────────────────
function FileViewerModal({ file, onClose }) {
  const url = file.fileUrl;
  const ext = getExtension(file.fileName);
  const isImage = ['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'].includes(ext);
  const isPdf = ext === 'pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-white truncate max-w-xs">{file.fileName}</h3>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[file.category] || CATEGORY_COLORS.other}`}>
                {file.category}
              </span>
              <span className="text-xs text-gray-400">{file.groupId?.groupName}</span>
              <span className="text-xs text-gray-400">{file.uploadedBy?.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href={url} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition">
              <MdOpenInNew size={14} /> Open in new tab
            </a>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1">
              <MdClose size={22} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 min-h-0">
          {isPdf ? (
            <iframe src={url} title={file.fileName} className="w-full min-h-[65vh] rounded border border-gray-200 dark:border-gray-700" />
          ) : isImage ? (
            <img src={url} alt={file.fileName} className="max-w-full mx-auto rounded shadow" />
          ) : (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-gray-400">
              <MdInsertDriveFile size={56} />
              <p className="text-sm">Preview not available for this file type.</p>
              <button
                onClick={() => downloadFile(file.fileUrl, file.fileName)}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition"
              >
                <MdDownload size={16} /> Download File
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Force download helper ────────────────────────────────────────────────────
async function downloadFile(url, fileName) {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, '_blank');
  }
}

export default function TeacherFiles() {
  const [search, setSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [viewFile, setViewFile] = useState(null);

  const params = {};
  if (filterGroup) params.groupId = filterGroup;
  if (filterCategory) params.category = filterCategory;

  const { data, isLoading } = useGetTeacherFilesQuery(params);
  const { data: groupsData } = useGetTeacherGroupsQuery();

  const groups = groupsData?.groups || [];

  const files = useMemo(() => {
    let list = data?.files || [];
    if (search) {
      list = list.filter((f) => f.fileName.toLowerCase().includes(search.toLowerCase()));
    }
    list = [...list].sort((a, b) => {
      const diff = new Date(b.createdAt) - new Date(a.createdAt);
      return sortOrder === 'newest' ? diff : -diff;
    });
    return list;
  }, [data, search, sortOrder]);

  return (
    <div className="space-y-6">
      <PageHeader title="Files" />

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <MdSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
            />
          </div>
          <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm">
            <option value="">All Groups</option>
            {groups.map((g) => <option key={g._id} value={g._id}>{g.groupName}</option>)}
          </select>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm">
            <option value="">All Categories</option>
            {CATEGORIES.filter(Boolean).map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm">
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Files list */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="space-y-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton.Row key={i} />
            ))}
          </div>
        </div>
      ) : files.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <MdFolder size={48} />
          <p className="mt-3 text-sm">No files found.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <motion.ul
            className="divide-y divide-gray-100 dark:divide-gray-700"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {files.map((f) => (
              <motion.li key={f._id} variants={staggerItem} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <MdInsertDriveFile size={22} className="text-teal-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{f.fileName}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[f.category] || CATEGORY_COLORS.other}`}>
                        {f.category}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{f.groupId?.groupName || '—'}</span>
                      <span className="text-xs text-gray-400">
                        {f.uploadedBy?.name}{f.uploadedBy?.rollNo && ` (${f.uploadedBy.rollNo})`}
                      </span>
                      <span className="text-xs text-gray-400">
                        {formatDistanceToNow(new Date(f.createdAt), { addSuffix: true })}
                      </span>
                      {f.fileSize && <span className="text-xs text-gray-400">{(f.fileSize / 1024).toFixed(1)} KB</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setViewFile(f)}
                  >
                    <MdVisibility size={14} /> View
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => downloadFile(f.fileUrl, f.fileName)}
                  >
                    <MdDownload size={14} /> Download
                  </Button>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      )}

      {viewFile && <FileViewerModal file={viewFile} onClose={() => setViewFile(null)} />}
    </div>
  );
}
