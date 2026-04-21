/**
 * Original round-robin (used nowhere now but kept for reference).
 */
function assignRoundRobin(groups, teachers, offset = 0) {
  if (!groups.length || !teachers.length) return [];
  const sorted = [...teachers].sort(
    (a, b) => (a.assignedGroups?.length || 0) - (b.assignedGroups?.length || 0)
  );
  return groups.map((g, i) => ({
    groupId: g._id,
    teacherId: sorted[(offset + i) % sorted.length]._id,
    groupName: g.groupName,
    teacherName: sorted[(offset + i) % sorted.length].name,
    groupDepartment: g.department || '',
    teacherDepartment: sorted[(offset + i) % sorted.length].department || '',
    isDepartmentMatch: true,
  }));
}

/**
 * Department-strict round-robin.
 *
 * Rules:
 *  1. Each group is ONLY assigned to a teacher from the SAME department.
 *  2. Within a department, teachers are sorted by current virtual load (ascending).
 *     Ties broken alphabetically so the result is stable.
 *  3. Groups are distributed evenly among same-dept teachers using round-robin
 *     (no single teacher gets all groups of a dept).
 *  4. If NO teacher exists for a group's department → group goes into `unassignable`
 *     list (admin must handle manually via Groups tab).
 *  5. NO cross-department fallback — ever.
 *
 * @param {Array}  groups   - Unassigned approved groups (each has .department)
 * @param {Array}  teachers - Active teachers (each has .department, .assignedGroups)
 * @param {number} offset   - Rotation seed (incremented on each "Generate Preview" click)
 * @returns {{ assignments: Array, unassignable: Array }}
 */
function assignRoundRobinByDepartment(groups, teachers, offset = 0) {
  // Build a map: dept (lowercase) → teacher list
  const deptTeachers = {};
  for (const t of teachers) {
    const dept = (t.department || '').trim().toLowerCase();
    if (!dept) continue;
    if (!deptTeachers[dept]) deptTeachers[dept] = [];
    deptTeachers[dept].push(t);
  }

  // Virtual load tracker — starts from real load, increments as we assign in this preview
  const virtualLoad = {};
  for (const t of teachers) virtualLoad[t._id.toString()] = t.assignedGroups?.length || 0;

  // Per-dept pick counter — used only to break ties (rotate starting teacher on regenerate)
  const deptPickCount = {};

  const assignments = [];
  const unassignable = [];

  for (const group of groups) {
    const dept = (group.department || '').trim().toLowerCase();
    const pool = deptTeachers[dept];

    if (!pool || pool.length === 0) {
      unassignable.push({
        groupId: group._id,
        groupName: group.groupName,
        groupDepartment: group.department || '',
      });
      continue;
    }

    if (deptPickCount[dept] === undefined) deptPickCount[dept] = 0;

    // Find the minimum virtual load among this dept's teachers
    const minLoad = Math.min(...pool.map((t) => virtualLoad[t._id.toString()]));

    // All teachers at minimum load — pick among them using round-robin (offset + pickCount)
    const tied = pool.filter((t) => virtualLoad[t._id.toString()] === minLoad)
                     .sort((a, b) => a.name.localeCompare(b.name)); // stable order

    const chosen = tied[(offset + deptPickCount[dept]) % tied.length];
    deptPickCount[dept]++;

    virtualLoad[chosen._id.toString()]++;

    assignments.push({
      groupId: group._id,
      teacherId: chosen._id,
      groupName: group.groupName,
      teacherName: chosen.name,
      groupDepartment: group.department || '',
      teacherDepartment: chosen.department || '',
      isDepartmentMatch: true,
    });
  }

  return { assignments, unassignable };
}

module.exports = { assignRoundRobin, assignRoundRobinByDepartment };
