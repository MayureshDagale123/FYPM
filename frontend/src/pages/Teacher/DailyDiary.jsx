import { useState } from 'react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { MdBook, MdPeople, MdPerson, MdArrowBack } from 'react-icons/md';
import { useGetTeacherGroupsQuery, useGetStudentDiaryEntriesQuery } from '../../features/teacher/teacherApi';
import PageHeader from '../../components/ui/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

function EntryCard({ entry }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/30 px-2 py-0.5 rounded">
                {format(new Date(entry.date), 'dd MMM yyyy')}
              </span>
              {entry.hoursWorked > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">{entry.hoursWorked}h worked</span>
              )}
            </div>
            <p className="font-medium text-gray-800 dark:text-white mt-1 truncate">{entry.title}</p>
          </div>
          <span className="text-gray-400 text-sm shrink-0">{expanded ? '▲' : '▼'}</span>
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
    </div>
  );
}

function StudentDiaryView({ student, onBack }) {
  const { data, isLoading } = useGetStudentDiaryEntriesQuery(student._id);
  const entries = data?.entries || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-teal-600 dark:text-teal-400 hover:underline">
          <MdArrowBack size={16} /> Back to students
        </button>
      </div>

      <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="w-10 h-10 rounded-full bg-teal-600 flex items-center justify-center text-white font-bold shrink-0">
          {student.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <p className="font-semibold text-gray-800 dark:text-white">{student.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{student.rollNo} · {student.email}</p>
        </div>
        <span className="ml-auto text-sm text-gray-500 dark:text-gray-400">{entries.length} entr{entries.length !== 1 ? 'ies' : 'y'}</span>
      </div>

      {isLoading ? (
        <Skeleton.Card count={3} />
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <MdBook size={40} className="text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-sm text-gray-400">No diary entries yet from this student.</p>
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
              <EntryCard entry={entry} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export default function TeacherDailyDiary() {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const { data: groupsData, isLoading: groupsLoading } = useGetTeacherGroupsQuery();
  const groups = groupsData?.groups || [];

  // If viewing a student's diary
  if (selectedStudent) {
    return (
      <div className="space-y-6">
        <PageHeader title="Daily Diary" />
        <StudentDiaryView student={selectedStudent} onBack={() => setSelectedStudent(null)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Daily Diary" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Group list */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
              <MdPeople size={16} /> Groups
            </h2>
          </div>
          {groupsLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No groups assigned.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {groups.map((g) => (
                <li key={g._id}
                  onClick={() => { setSelectedGroup(g); setSelectedStudent(null); }}
                  className={`px-4 py-3 cursor-pointer transition ${
                    selectedGroup?._id === g._id
                      ? 'bg-teal-50 dark:bg-teal-900/20 border-l-4 border-teal-500'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{g.groupName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{g.members?.length || 0} members</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Student list or prompt */}
        <div className="md:col-span-2">
          {!selectedGroup ? (
            <div className="flex flex-col items-center justify-center h-48 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-400">
              <MdBook size={36} />
              <p className="mt-2 text-sm">Select a group to view student diaries</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                  <MdPerson size={16} /> Students — {selectedGroup.groupName}
                </h2>
              </div>
              {selectedGroup.members?.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">No members in this group.</p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {selectedGroup.members?.map((m) => (
                    <li key={m._id}
                      onClick={() => setSelectedStudent(m)}
                      className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                      <div className="w-9 h-9 rounded-full bg-teal-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {m.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 dark:text-white">{m.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{m.rollNo || m.email}</p>
                      </div>
                      <span className="text-xs text-teal-600 dark:text-teal-400 font-medium">View Diary →</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
