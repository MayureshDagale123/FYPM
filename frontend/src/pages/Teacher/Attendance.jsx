import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import {
  useGetTeacherGroupsQuery,
  useGetAttendanceByGroupQuery,
  useGetAttendanceByDateQuery,
  useSubmitAttendanceMutation,
} from '../../features/teacher/teacherApi';
import { MdChecklist, MdCalendarToday } from 'react-icons/md';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { staggerContainer, staggerItem } from '../../utils/animations';

const STATUS_OPTIONS = ['present', 'absent'];

const STATUS_COLORS = {
  present: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  absent: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

export default function TeacherAttendance() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [editMode, setEditMode] = useState(false);
  const [records, setRecords] = useState({});

  const { data: groupsData, isLoading: groupsLoading } = useGetTeacherGroupsQuery();
  const groups = groupsData?.groups || [];

  const { data: historyData } = useGetAttendanceByGroupQuery(selectedGroup?._id, {
    skip: !selectedGroup,
  });
  const history = historyData?.records || [];

  const { data: dateData, isFetching: dateFetching } = useGetAttendanceByDateQuery(
    { groupId: selectedGroup?._id, date: selectedDate },
    { skip: !selectedGroup }
  );
  const existingRecord = dateData?.record;

  const [submitAttendance, { isLoading: submitting }] = useSubmitAttendanceMutation();

  const handleGroupSelect = (group) => {
    setSelectedGroup(group);
    setEditMode(false);
    setRecords({});
  };

  const initRecords = () => {
    if (existingRecord) {
      const init = {};
      existingRecord.records.forEach((r) => {
        init[r.studentId?._id || r.studentId] = r.status;
      });
      setRecords(init);
    } else {
      const init = {};
      selectedGroup.members?.forEach((m) => { init[m._id] = 'present'; });
      setRecords(init);
    }
    setEditMode(true);
  };

  const handleSubmit = async () => {
    const recordsArr = Object.entries(records).map(([studentId, status]) => ({ studentId, status }));
    try {
      await submitAttendance({
        groupId: selectedGroup._id,
        date: selectedDate,
        records: recordsArr,
      }).unwrap();
      toast.success('Attendance submitted');
      setEditMode(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit attendance');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Group List */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Groups</h2>
          </div>
          {groupsLoading ? (
            <div className="p-4">
              <Skeleton.Card count={2} />
            </div>
          ) : groups.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No groups assigned.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {groups.map((g) => (
                <li
                  key={g._id}
                  onClick={() => handleGroupSelect(g)}
                  className={`px-4 py-3 cursor-pointer transition ${
                    selectedGroup?._id === g._id
                      ? 'bg-teal-50 dark:bg-teal-900/20 border-l-4 border-teal-500'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{g.groupName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{g.members?.length || 0} members</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: Attendance Panel */}
        <div className="md:col-span-2 space-y-4">
          {!selectedGroup ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-400 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <MdChecklist size={36} />
              <p className="mt-2 text-sm">Select a group to manage attendance</p>
            </div>
          ) : (
            <>
              {/* Date Picker + Status */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                <div className="flex items-center gap-4 flex-wrap mb-4">
                  <div className="flex items-center gap-2">
                    <MdCalendarToday size={18} className="text-teal-500" />
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => { setSelectedDate(e.target.value); setEditMode(false); }}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
                    />
                  </div>
                  {dateFetching && (
                    <div className="w-4 h-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                  )}
                </div>

                {!editMode ? (
                  <>
                    {existingRecord ? (
                      <div className="space-y-3">
                        <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                          Attendance already submitted for this date.
                        </p>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                                <th className="pb-2 pr-4">Student</th>
                                <th className="pb-2">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                              {existingRecord.records.map((r) => (
                                <tr key={r._id || r.studentId?._id}>
                                  <td className="py-2 pr-4 text-gray-800 dark:text-white">
                                    {r.studentId?.name || '—'}
                                    {r.studentId?.rollNo && <span className="text-gray-400 ml-1">({r.studentId.rollNo})</span>}
                                  </td>
                                  <td className="py-2">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[r.status]}`}>
                                      {r.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <Button variant="secondary" onClick={initRecords}>
                          Edit Attendance
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-sm text-gray-500 dark:text-gray-400">No attendance recorded for this date.</p>
                        <Button variant="primary" onClick={initRecords}>
                          Take Attendance
                        </Button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                            <th className="pb-2 pr-4">Student</th>
                            {STATUS_OPTIONS.map((s) => (
                              <th key={s} className="pb-2 pr-3 capitalize">{s}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                          {selectedGroup.members?.map((m) => (
                            <tr key={m._id}>
                              <td className="py-2.5 pr-4 text-gray-800 dark:text-white">
                                {m.name}
                                {m.rollNo && <span className="text-gray-400 ml-1 text-xs">({m.rollNo})</span>}
                              </td>
                              {STATUS_OPTIONS.map((s) => (
                                <td key={s} className="py-2.5 pr-3">
                                  <input
                                    type="radio"
                                    name={`status-${m._id}`}
                                    value={s}
                                    checked={records[m._id] === s}
                                    onChange={() => setRecords({ ...records, [m._id]: s })}
                                    className="accent-teal-600"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex gap-3">
                      <Button variant="primary" loading={submitting} onClick={handleSubmit}>
                        {submitting ? 'Submitting...' : 'Submit Attendance'}
                      </Button>
                      <Button variant="secondary" onClick={() => setEditMode(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* History */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Attendance History</h3>
                </div>
                {history.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">No history yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700">
                          <th className="px-5 py-2">Date</th>
                          <th className="px-5 py-2">Present</th>
                          <th className="px-5 py-2">Absent</th>
                        </tr>
                      </thead>
                      <motion.tbody
                        className="divide-y divide-gray-100 dark:divide-gray-700"
                        variants={staggerContainer}
                        initial="initial"
                        animate="animate"
                      >
                        {history.map((h) => {
                          const present = h.records.filter((r) => r.status === 'present').length;
                          const absent = h.records.filter((r) => r.status === 'absent').length;
                          return (
                            <motion.tr key={h._id} variants={staggerItem}>
                              <td className="px-5 py-3 text-gray-800 dark:text-white">
                                {new Date(h.date).toLocaleDateString()}
                              </td>
                              <td className="px-5 py-3 text-green-600 dark:text-green-400 font-medium">{present}</td>
                              <td className="px-5 py-3 text-red-600 dark:text-red-400 font-medium">{absent}</td>
                            </motion.tr>
                          );
                        })}
                      </motion.tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
