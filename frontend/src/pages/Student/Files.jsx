import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  useGetGroupFilesQuery,
  useUploadFileMutation,
  useGetMyGroupQuery,
} from '../../features/student/studentApi';
import { MdUpload, MdDownload, MdInsertDriveFile, MdInfo, MdClose, MdOpenInNew, MdVisibility } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

const TABS = [
  {
    key: 'report',
    label: 'Report',
    accept: '.pdf,.doc,.docx',
    hint: 'Allowed: PDF, DOC, DOCX',
    types: ['application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
  {
    key: 'document',
    label: 'Documents',
    accept: '.pdf,.doc,.docx,.txt,.xlsx,.xls',
    hint: 'Allowed: PDF, DOC, DOCX, TXT, XLSX, XLS',
    types: ['application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  },
  {
    key: 'presentation',
    label: 'Presentation',
    accept: '.ppt,.pptx',
    hint: 'Allowed: PPT, PPTX',
    types: ['application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  },
  {
    key: 'code',
    label: 'Code Files',
    accept: '.zip,.js,.ts,.jsx,.tsx,.py,.java,.cpp,.c,.h,.html,.css,.json,.php,.rb,.go,.rs,.kt,.swift,.sh,.yaml,.yml,.xml,.sql',
    hint: 'Allowed: ZIP, JS, TS, PY, JAVA, CPP, C, HTML, CSS, JSON, PHP, and more',
    types: [],
  },
  {
    key: 'other',
    label: 'Other',
    accept: '.png,.jpg,.jpeg,.svg,.csv,.zip,.xlsx,.xls,.pdf,.tldr',
    hint: 'Allowed: PNG, JPG, JPEG, SVG, CSV, ZIP, XLSX, XLS, PDF, TLDR',
    types: [],
  },
];

const CODE_EXTENSIONS = new Set([
  'zip','js','ts','jsx','tsx','py','java','cpp','c','h','html','css',
  'json','php','rb','go','rs','kt','swift','sh','yaml','yml','xml','sql',
]);

function getExtension(filename) {
  return filename.split('.').pop().toLowerCase();
}

function validateFile(file, tab) {
  const ext = getExtension(file.name);
  if (tab.key === 'code') return CODE_EXTENSIONS.has(ext);
  if (tab.key === 'other') {
    return ['png','jpg','jpeg','svg','csv','zip','xlsx','xls','pdf','tldr'].includes(ext);
  }
  if (tab.types.length > 0 && tab.types.includes(file.type)) return true;
  const acceptedExts = tab.accept.split(',').map((a) => a.replace('.', '').toLowerCase());
  return acceptedExts.includes(ext);
}

// ─── File Viewer Modal ────────────────────────────────────────────────────────
function FileViewerModal({ file, onClose }) {
  const url = file.fileUrl;
  const ext = getExtension(file.fileName);
  const isImage = ['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'].includes(ext);
  const isPdf = ext === 'pdf';
  const canPreview = isImage || isPdf;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-white truncate max-w-xs">{file.fileName}</h3>
            <p className="text-xs text-gray-400 mt-0.5">{file.uploadedBy?.name}</p>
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
                className="flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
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
    // Fallback: open in new tab
    window.open(url, '_blank');
  }
}

export default function StudentFiles() {
  const [activeTab, setActiveTab] = useState('report');
  const [viewFile, setViewFile] = useState(null);
  const fileInputRef = useRef(null);

  const { data: groupData } = useGetMyGroupQuery();
  const group = groupData?.group;

  const currentTab = TABS.find((t) => t.key === activeTab);

  const { data: filesData, isLoading } = useGetGroupFilesQuery(
    { groupId: group?._id, category: activeTab },
    { skip: !group?._id }
  );

  const [uploadFile, { isLoading: uploading }] = useUploadFileMutation();
  const files = filesData?.files || [];

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!validateFile(file, currentTab)) {
      toast.error(`Invalid file type. ${currentTab.hint}`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', activeTab);
    formData.append('groupId', group._id);
    try {
      await uploadFile(formData).unwrap();
      toast.success('File uploaded successfully');
    } catch (err) {
      toast.error(err?.data?.message || 'Upload failed');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!group) {
    return (
      <div className="flex flex-col items-center justify-center h-60 gap-3 text-center">
        <MdInsertDriveFile size={48} className="text-gray-300 dark:text-gray-600" />
        <p className="text-lg font-semibold text-gray-600 dark:text-gray-300">You are not in any group yet</p>
        <p className="text-sm text-gray-400">Join or form a group to access file uploads.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Files" />

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-lg overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 px-4 py-2 rounded-md text-sm font-medium transition ${
              activeTab === tab.key
                ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Upload section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-start justify-between mb-3 flex-wrap gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">{currentTab?.label}</h2>
            <div className="flex items-center gap-1 mt-1">
              <MdInfo size={14} className="text-indigo-400 shrink-0" />
              <p className="text-xs text-gray-500 dark:text-gray-400">{currentTab?.hint}</p>
            </div>
          </div>
          <div>
            <input ref={fileInputRef} type="file" accept={currentTab?.accept} className="hidden" onChange={handleUpload} disabled={uploading} />
            <Button
              variant="primary"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {!uploading && <MdUpload size={16} />}
              Upload File
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton.Row key={i} />
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <MdInsertDriveFile size={32} />
            <p className="text-sm mt-2">No files in this category yet.</p>
          </div>
        ) : (
          <motion.ul
            className="divide-y divide-gray-100 dark:divide-gray-700"
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            {files.map((f) => (
              <motion.li key={f._id} variants={staggerItem} className="flex items-center justify-between py-3 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MdInsertDriveFile size={20} className="text-indigo-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-white truncate">{f.fileName}</p>
                    <p className="text-xs text-gray-400">
                      {f.uploadedBy?.name} · {formatDistanceToNow(new Date(f.createdAt), { addSuffix: true })}
                      {f.fileSize && ` · ${(f.fileSize / 1024).toFixed(1)} KB`}
                    </p>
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
        )}
      </div>

      {viewFile && <FileViewerModal file={viewFile} onClose={() => setViewFile(null)} />}
    </div>
  );
}
