// ── Section 30: Department Mode ──
// Routes between roster, seating, scheduling, queues, and inventory. It passes shared agent updates
// back to the planner.

/** Legacy and externally created profiles have a Tech Support home until reassigned. */
function homeDepartmentFor(person, departments) {
  return departments.some((department) => department.id === person.homeDepartmentId)
    ? person.homeDepartmentId : TECH_SUPPORT_ID;
}

function belongsToDepartment(person, departmentId, departments) {
  return homeDepartmentFor(person, departments) === departmentId ||
    (person.departmentAssignments || []).some((assignment) => assignment.departmentId === departmentId && !assignment.archived);
}

/** Retires one membership while keeping the same person and every other department assignment. */
function removeDepartmentFromPerson(person, departmentId, replacementId) {
  const movingHome = person.homeDepartmentId === departmentId;
  const assignments = person.departmentAssignments || [];
  if (!movingHome && !assignments.some((assignment) => assignment.departmentId === departmentId)) return person;
  return {
    ...person,
    ...(movingHome ? { homeDepartmentId: replacementId } : {}),
    departmentAssignments: assignments.filter((assignment) => assignment.departmentId !== departmentId)
      .map((assignment) => movingHome && assignment.departmentId === replacementId && assignment.archived
        ? { ...assignment, archived: false } : assignment),
  };
}

function departmentAssignmentFor(person, departmentId) {
  return (person.departmentAssignments || []).find((assignment) => assignment.departmentId === departmentId) ||
    { departmentId, supervisor: '', role: '' };
}

/** Applies details for one department without touching the profile or other assignments. */
function updateDepartmentAssignment(person, departmentId, changes) {
  const current = departmentAssignmentFor(person, departmentId);
  return { ...person, departmentAssignments: [
    ...(person.departmentAssignments || []).filter((assignment) => assignment.departmentId !== departmentId),
    { ...current, ...changes },
  ] };
}

/** Applies a seat move or swap to one roster in a single state update. */
function assignDepartmentSeats(agents, departmentId, departments, changes, removedSeatId) {
  const updates = new Map(changes.map(({ id, seatId }) => [id, seatId]));
  const claimedSeats = new Set(changes.map(({ seatId }) => seatId).filter(Boolean));
  return agents.map((person) => {
    if (!belongsToDepartment(person, departmentId, departments)) return person;
    const currentSeat = departmentAssignmentFor(person, departmentId).seatId || '';
    const nextSeat = updates.get(person.id) ??
      (currentSeat === removedSeatId || claimedSeats.has(currentSeat) ? '' : currentSeat);
    return currentSeat === nextSeat ? person : updateDepartmentAssignment(person, departmentId, { seatId: nextSeat });
  });
}

const departmentFieldStyle = {
  fontFamily: MO, fontSize: 11, color: C.tx, background: C.ca, border: '1px solid ' + C.bo,
  borderRadius: 5, padding: '5px 8px', boxSizing: 'border-box', minWidth: 0,
};

function DepartmentSettings({ config, agents, onChange, onSelect, onDelete, onClose }) {
  const h = React.createElement;
  const [editingId, setEditingId] = useState('');
  const [name, setName] = useState('');
  const [deleteId, setDeleteId] = useState('');
  const [replacementId, setReplacementId] = useState(TECH_SUPPORT_ID);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nameField = useRef(null);
  const builtIn = config.departments.find(({ id }) => id === TECH_SUPPORT_ID);
  const deleting = config.departments.find(({ id }) => id === deleteId);
  const homeCount = deleting ? agents.filter((person) => person.homeDepartmentId === deleting.id).length : 0;
  const canDelete = deleting && confirmation.trim() === deleting.name && !busy;
  const title = name.trim();
  const duplicate = config.departments.some((department) =>
    department.id !== editingId && departmentNameKey(department.name) === departmentNameKey(title));
  const save = (event) => {
    event.preventDefault();
    if (!title || duplicate || deleting) return;
    const department = { id: editingId || 'dept-' + nid(), name: title };
    onChange((current) => ({
      ...current,
      departments: editingId ? current.departments.map((item) =>
        item.id === editingId ? { ...item, name: department.name } : item) : [...current.departments, department],
    }));
    if (!editingId) onSelect(department.id);
    setEditingId('');
    setName('');
    nameField.current?.focus();
  };
  const cancelDelete = () => {
    setDeleteId('');
    setConfirmation('');
    setError('');
  };
  const confirmDelete = async () => {
    if (!canDelete) return;
    setBusy(true);
    setError('');
    try {
      await onDelete(deleting.id, replacementId);
      if (editingId === deleting.id) {
        setEditingId('');
        setName('');
      }
      cancelDelete();
    } catch (failure) {
      setError(failure.message || 'The department could not be deleted.');
    } finally {
      setBusy(false);
    }
  };
  return h(Modal, { width: 560 },
    h('section', { role: 'dialog', 'aria-label': 'Manage Departments', style: { padding: 16 } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 } },
        h('h2', { style: { margin: 0, fontSize: 17 } }, 'Manage Departments'),
        h('button', { type: 'button', onClick: onClose, disabled: busy, style: snapshotButtonStyle }, 'Close')),
      h('ul', { style: { paddingLeft: 20, lineHeight: 2 } }, config.departments.map((department) =>
        h('li', { key: department.id }, department.name, ' ',
          department.id === TECH_SUPPORT_ID && h('span', { style: { color: C.mu } }, '(default) '),
          h('button', { type: 'button', style: snapshotButtonStyle, 'aria-label': 'Rename ' + department.name,
            disabled: Boolean(deleting), onClick: () => {
              setEditingId(department.id);
              setName(department.name);
              nameField.current?.focus();
            } }, 'Rename'),
          department.id !== TECH_SUPPORT_ID && h('button', { type: 'button',
            style: { ...snapshotButtonStyle, marginLeft: 6 }, 'aria-label': 'Delete ' + department.name,
            disabled: Boolean(deleting), onClick: () => {
              setDeleteId(department.id);
              setReplacementId(TECH_SUPPORT_ID);
            } }, 'Delete')))),
      deleting && h('section', { 'aria-label': 'Confirm department deletion',
        style: { display: 'grid', gap: 8, padding: 12, marginBottom: 12, border: '1px solid ' + C.rd, borderRadius: 6 } },
        h('strong', null, 'Delete ' + deleting.name + '?'),
        h('div', null, 'This removes its roster assignments, seats, and staffing data. People and training records are kept.'),
        homeCount > 0 && h('label', { style: { display: 'grid', gap: 4 } },
          'New home for ' + homeCount + (homeCount === 1 ? ' person' : ' people'),
          h('select', { 'aria-label': 'Replacement home department', value: replacementId, style: departmentFieldStyle,
            disabled: busy, onChange: (event) => setReplacementId(event.target.value) },
            config.departments.filter(({ id }) => id !== deleteId).map(({ id, name: departmentName }) =>
              h('option', { key: id, value: id }, departmentName)))),
        h('label', { style: { display: 'grid', gap: 4 } }, 'Type the department name to confirm',
          h('input', { value: confirmation, onChange: (event) => setConfirmation(event.target.value),
            maxLength: 80, disabled: busy, autoFocus: true, style: departmentFieldStyle })),
        error && h('div', { role: 'alert', style: { color: C.yl } }, error),
        h('div', { style: { display: 'flex', gap: 8 } },
          h('button', { type: 'button', style: snapshotButtonStyle, disabled: busy, onClick: cancelDelete }, 'Cancel'),
          h('button', { type: 'button', style: { ...snapshotButtonStyle, color: C.rd },
            disabled: !canDelete, onClick: confirmDelete }, busy ? 'Deleting…' : 'Confirm Delete'))),
      h('form', { onSubmit: save, style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 } },
        h('input', { ref: nameField, 'aria-label': 'Department name', placeholder: 'Department name',
          value: name, maxLength: 80, disabled: Boolean(deleting),
          style: departmentFieldStyle, onChange: (event) => setName(event.target.value) }),
        h('button', { type: 'submit', disabled: !title || duplicate || Boolean(deleting), style: snapshotButtonStyle },
          editingId ? 'Save Department' : 'Add Department'),
        editingId && h('button', { type: 'button', style: snapshotButtonStyle, disabled: Boolean(deleting),
          onClick: () => { setEditingId(''); setName(''); } }, 'Cancel Rename'),
        duplicate && h('div', { role: 'status', style: { color: C.yl, width: '100%' } }, 'That department already exists.')),
      h('label', null, h('input', { type: 'checkbox', checked: config.showTechSupportProducts, disabled: Boolean(deleting),
        onChange: (event) => {
          const enabled = event.target.checked;
          onChange((current) => ({ ...current, showTechSupportProducts: enabled }));
        } }), ' Show Department Products in ' + builtIn.name)));
}

function DepartmentAssignmentEditor({ agents, departments, currentDepartmentId, initialId, addToDepartment,
  onAddAgent, onSave, onClose }) {
  const h = React.createElement;
  const [personId, setPersonId] = useState(initialId == null ? '' : String(initialId));
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [draft, setDraft] = useState(null);
  const person = agents.find((agent) => String(agent.id) === personId);
  const blankAssignment = (departmentId) => ({ departmentId, supervisor: '', role: '' });
  const draftFor = (agent) => {
    const homeId = agent ? homeDepartmentFor(agent, departments) : currentDepartmentId;
    const rows = (agent?.departmentAssignments || []).filter((row) =>
      departments.some((department) => department.id === row.departmentId));
    const shared = rows.filter(({ departmentId, archived }) => departmentId !== homeId && !archived)
      .map(({ departmentId }) => departmentId);
    if (agent && addToDepartment && homeId !== currentDepartmentId && !shared.includes(currentDepartmentId)) {
      shared.push(currentDepartmentId);
    }
    return { homeId, shared, rows };
  };
  const assignment = draft || draftFor(person);
  const { homeId, shared, rows } = assignment;
  const members = new Set([homeId, ...shared]);
  const personName = newName.trim();
  const matchingProfile = creating && agents.find((agent) => departmentNameKey(agent.name) === departmentNameKey(personName));
  const save = (event) => {
    event.preventDefault();
    if (creating ? !personName || matchingProfile : !person) return;
    const departmentAssignments = departments.flatMap(({ id }) => {
      const row = rows.find((entry) => entry.departmentId === id);
      if (members.has(id)) return [{ ...(row || blankAssignment(id)), archived: false }];
      return row ? [{ ...row, archived: true, seatId: '', leaderTitle: '' }] : [];
    });
    const membership = { homeDepartmentId: homeId, departmentAssignments };
    if (creating) onAddAgent(sanitizeAgent({ ...initAgent(personName, localISO()), ...membership, status: 'active' }));
    else onSave(person.id, membership);
    onClose();
  };
  const choose = (id) => {
    setCreating(false);
    setPersonId(id);
    setDraft(null);
  };
  const editField = (id, field, value) => {
    const row = rows.find((entry) => entry.departmentId === id) || blankAssignment(id);
    setDraft({ ...assignment, rows: [...rows.filter((entry) => entry.departmentId !== id), { ...row, [field]: value }] });
  };
  return h(Modal, { onClose, width: 620 },
    h('section', { role: 'dialog', 'aria-label': 'Roster Assignments', style: { padding: 16 } },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 } },
        h('h2', { style: { margin: 0, fontSize: 17 } }, 'Roster Assignments'),
        h('button', { type: 'button', onClick: onClose, style: snapshotButtonStyle }, 'Close')),
      h('form', { onSubmit: save, style: { display: 'grid', gap: 10, marginTop: 12 } },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
          h('select', { 'aria-label': 'Existing person', style: departmentFieldStyle,
            value: creating ? '' : personId, onChange: (event) => choose(event.target.value) },
            h('option', { value: '' }, 'Choose an existing person'),
            [...agents].sort((a, b) => a.name.localeCompare(b.name)).map((agent) =>
              h('option', { key: agent.id, value: String(agent.id) }, agent.name, agent.status === 'inactive' ? ' (inactive)' : ''))),
          h('button', { type: 'button', style: snapshotButtonStyle,
            onClick: () => { setCreating(true); setPersonId(''); setDraft(null); setNewName(''); } }, 'Create New Person')),
        creating && h('input', { 'aria-label': 'Person name', placeholder: 'Person name', value: newName,
          onChange: (event) => setNewName(event.target.value), style: departmentFieldStyle, maxLength: 120 }),
        matchingProfile && h('button', { type: 'button', style: snapshotButtonStyle,
          onClick: () => choose(String(matchingProfile.id)) }, 'Use existing profile for ' + matchingProfile.name),
        (person || creating) && h(React.Fragment, null,
          h('label', { style: { display: 'grid', gap: 4 } }, 'Home department',
            h('select', { value: homeId, style: departmentFieldStyle, onChange: (event) =>
              setDraft({ ...assignment, homeId: event.target.value, shared: shared.filter((id) => id !== event.target.value) }) },
              departments.map((department) => h('option', { key: department.id, value: department.id }, department.name)))),
          homeId !== (person && homeDepartmentFor(person, departments)) && person &&
            h('div', { role: 'status', style: { color: C.mu } }, 'To keep the former home on the roster, select it under Shared departments.'),
          h('fieldset', { style: { border: '1px solid ' + C.bo, borderRadius: 6 } }, h('legend', null, 'Shared departments'),
            departments.filter(({ id }) => id !== homeId).map(({ id, name }) =>
              h('label', { key: id, style: { display: 'block' } }, h('input', { type: 'checkbox', checked: shared.includes(id),
                onChange: (event) => setDraft({ ...assignment, shared: event.target.checked
                  ? [...shared, id] : shared.filter((item) => item !== id) }) }), ' ', name)),
            departments.length === 1 && h('span', { style: { color: C.mu } }, 'Add another department to share this profile.')),
          departments.filter(({ id }) => id !== TECH_SUPPORT_ID && members.has(id)).map(({ id, name }) => {
            const row = rows.find((entry) => entry.departmentId === id) || blankAssignment(id);
            return h('fieldset', { key: id, style: { border: '1px solid ' + C.bo, borderRadius: 6 } },
              h('legend', null, name + ' assignment'),
              h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                h('input', { 'aria-label': name + ' supervisor', placeholder: 'Supervisor', value: row.supervisor,
                  maxLength: 120, style: departmentFieldStyle, onChange: (event) => editField(id, 'supervisor', event.target.value) }),
                h('input', { 'aria-label': name + ' role', placeholder: 'Role', value: row.role,
                  maxLength: 120, style: departmentFieldStyle, onChange: (event) => editField(id, 'role', event.target.value) })));
          }),
          h('div', null, h('button', { type: 'submit', style: snapshotButtonStyle,
            disabled: creating && (!personName || Boolean(matchingProfile)) }, creating ? 'Create and Assign' : 'Save Assignments'))))));
}

function ScopedDepartmentRoster({ people, department, departments, inactive, onEdit }) {
  const h = React.createElement;
  const [search, setSearch] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const rows = people.filter((person) => (person.status === 'inactive') === inactive)
    .map((person) => ({ person, assignment: departmentAssignmentFor(person, department.id) }))
    .sort((a, b) => a.person.name.localeCompare(b.person.name));
  const supervisors = [...new Set(rows.map(({ assignment }) => assignment?.supervisor).filter(Boolean))].sort();
  const visible = rows.filter(({ person, assignment }) => person.name.toLowerCase().includes(search.trim().toLowerCase()) &&
    (!supervisor || assignment?.supervisor === supervisor));
  return h('section', { 'aria-label': department.name + ' roster', style: { padding: '0 20px 20px' } },
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 12 } },
      h('input', { 'aria-label': 'Search roster', placeholder: 'Search roster', style: departmentFieldStyle,
        value: search, onChange: (event) => setSearch(event.target.value) }),
      h('select', { 'aria-label': 'Filter by supervisor', style: departmentFieldStyle, value: supervisor,
        onChange: (event) => setSupervisor(event.target.value) },
        h('option', { value: '' }, 'All Supervisors'), supervisors.map((name) => h('option', { key: name }, name)))),
    visible.length === 0 ? h('p', { style: { color: C.mu } }, 'No people match this roster view.') :
      h('div', { style: { overflowX: 'auto' } },
        h('table', { style: { width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: 13 } },
          h('thead', null, h('tr', null, ['Name', 'Membership', 'Role', 'Supervisor', ''].map((column) =>
            h('th', { key: column, scope: 'col', style: { padding: 8, background: C.su } }, column)))),
          h('tbody', null, visible.map(({ person, assignment }) => {
            const homeId = homeDepartmentFor(person, departments);
            const homeName = departments.find(({ id }) => id === homeId)?.name;
            const cells = [person.name, homeId === department.id ? 'Home' : 'Shared · ' + homeName,
              assignment?.role || '—', assignment?.supervisor || '—',
              h('button', { type: 'button', style: snapshotButtonStyle, 'aria-label': 'Edit assignments for ' + person.name,
                onClick: () => onEdit(person.id) }, 'Edit Assignments')];
            return h('tr', { key: person.id }, cells.map((cell, index) => h('td',
              { key: index, style: { borderBottom: '1px solid ' + C.bo, padding: 8 } }, cell)));
          })))));
}

/** Presents department seat assignments to the shared chart without changing canonical profiles. */
function DepartmentSeating({ department, people, onChangeSeats, onSeatAssignments, onUpdateAgent }) {
  const seatIds = new Set((department.seats || []).map(({ id }) => id));
  const agents = people.map((person) => {
    const assignment = departmentAssignmentFor(person, department.id);
    return { id: person.id, name: person.name, status: person.status,
      seatId: seatIds.has(assignment.seatId) ? assignment.seatId : '',
      supervisor: assignment.supervisor, departmentLeader: Boolean(departmentLeaderTitle(person, department.id)) };
  });
  return React.createElement(SeatingChart, {
    agents, department, departmentName: department.name, onChangeSeats, onSeatAssignments,
    onRenamePerson: (id, name) => {
      const person = people.find((item) => item.id === id);
      if (person) onUpdateAgent({ ...person, name });
    },
  });
}

function departmentLeaderTitle(person, departmentId) {
  const assignment = departmentAssignmentFor(person, departmentId);
  if (Object.hasOwn(assignment, 'leaderTitle')) return assignment.leaderTitle;
  if (departmentId !== TECH_SUPPORT_ID) return '';
  if (person.specializedRole === 'supervisor') return person.title || 'Supervisor';
  if (person.specializedRole === 'directorCX') return person.title || 'Director of Customer Experience';
  return '';
}

function DepartmentLeaders({ department, people, onUpdate }) {
  const h = React.createElement;
  const [personId, setPersonId] = useState('');
  const [title, setTitle] = useState('');
  const eligible = people.filter((person) => person.status !== 'inactive').sort((a, b) => a.name.localeCompare(b.name));
  const leaders = eligible.filter((person) => departmentLeaderTitle(person, department.id));
  const choose = (id) => {
    const person = eligible.find((item) => String(item.id) === id);
    setPersonId(id);
    setTitle(person ? departmentLeaderTitle(person, department.id) || 'Department Lead' : '');
  };
  return h('section', { 'aria-label': department.name + ' leaders', style: { marginBottom: 16 } },
    h('h2', { style: { fontSize: 16 } }, 'Department Leaders'),
    h('form', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }, onSubmit: (event) => {
      event.preventDefault();
      if (!personId || !title.trim()) return;
      onUpdate(personId, { leaderTitle: title.trim() });
      choose('');
    } },
      h('select', { 'aria-label': 'Choose department leader', style: departmentFieldStyle, value: personId,
        onChange: (event) => choose(event.target.value) }, h('option', { value: '' }, 'Choose someone on this roster'),
        eligible.map((person) => h('option', { key: person.id, value: String(person.id) }, person.name))),
      h('input', { 'aria-label': 'Leader title', placeholder: 'Leader title', style: departmentFieldStyle,
        value: title, maxLength: 120, onChange: (event) => setTitle(event.target.value) }),
      h('button', { type: 'submit', style: snapshotButtonStyle, disabled: !personId || !title.trim() }, 'Save Leader')),
    leaders.length === 0 && h('p', { style: { color: C.mu } }, 'No leaders assigned for this department.'),
    ...leaders.map((person) => h('div', { key: person.id, style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap',
      gap: 8, padding: '6px 0' } },
      h('strong', null, person.name), h('span', null, departmentLeaderTitle(person, department.id)),
      h('button', { type: 'button', style: snapshotButtonStyle, 'aria-label': 'Edit leader ' + person.name,
        onClick: () => choose(String(person.id)) }, 'Edit'),
      h('button', { type: 'button', style: snapshotButtonStyle, 'aria-label': 'Remove leader ' + person.name,
        onClick: () => { onUpdate(String(person.id), { leaderTitle: '' }); if (personId === String(person.id)) choose(''); } }, 'Remove'))));
}

const STAFFING_WEEKDAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'],
  [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];

function DepartmentWeeklyShifts({ people, departmentId, onUpdate, onClose }) {
  const h = React.createElement;
  const [personId, setPersonId] = useState('');
  const [shifts, setShifts] = useState({});
  const eligible = people.filter((person) => person.status === 'active').sort((a, b) => a.name.localeCompare(b.name));
  const used = Object.fromEntries(Object.entries(shifts).filter(([, shift]) => shift.start || shift.end));
  const canSave = personId && Object.values(used).every(validDepartmentShift);
  return h(Modal, { onClose, width: 510 },
    h('section', { role: 'dialog', 'aria-label': 'Weekly Shifts', style: { padding: 16 } },
      h('h2', { style: { fontSize: 16, marginTop: 0 } }, 'Weekly Shifts'),
      h('form', { style: { display: 'grid', gap: 10 }, onSubmit: (event) => {
        event.preventDefault();
        if (!canSave) return;
        onUpdate(personId, { weeklyShifts: used });
        onClose();
      } },
        h('select', { 'aria-label': 'Schedule person', value: personId, style: departmentFieldStyle, onChange: (event) => {
          const id = event.target.value;
          const person = eligible.find((item) => String(item.id) === id);
          setPersonId(id);
          setShifts(person ? departmentAssignmentFor(person, departmentId).weeklyShifts || {} : {});
        } }, h('option', { value: '' }, 'Choose an active roster member'),
        eligible.map((person) => h('option', { key: person.id, value: String(person.id) }, person.name))),
        personId && h(React.Fragment, null,
          h('span', { style: { color: C.mu, fontSize: 11 } }, 'Leave both times blank for a day off. Use the Schedule grid for one-day changes.'),
          ...STAFFING_WEEKDAYS.map(([day, label]) => h('div', { key: day,
            style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
            h('span', { style: { minWidth: 90 } }, label),
            ...['start', 'end'].map((field) => h('input', { key: field, type: 'time',
              'aria-label': label + ' ' + field, style: departmentFieldStyle, value: shifts[day]?.[field] || '',
              onChange: (event) => {
                const value = event.target.value;
                setShifts((current) => ({ ...current, [day]: { start: '', end: '', ...current[day], [field]: value } }));
              } })))),
          !canSave && h('span', { role: 'status', style: { color: C.yl } }, 'Enter both times, with the end after the start.')),
        h('div', { style: { display: 'flex', gap: 8 } },
          h('button', { type: 'submit', style: snapshotButtonStyle, disabled: !canSave }, 'Save Weekly Shifts'),
          h('button', { type: 'button', style: snapshotButtonStyle, onClick: onClose }, 'Close')))));
}

/** Presents scoped shifts to the existing coverage grid without inheriting Tech Support hours. */
function DepartmentStaffing({ department, people, date, onUpdate, coverageRoster }) {
  const h = React.createElement;
  const [editing, setEditing] = useState(false);
  const scopedRoster = day => (coverageRoster?coverageRoster(day):people).map((person) => {
    const assignment = departmentAssignmentFor({...person,...coverageRoleOn(person,day)}, department.id);
    return { ...person, supervisor: assignment.supervisor, team: assignment.supervisor ? 'dept:' + assignment.supervisor : 'none',
      employmentType: 'full', ptDays: {}, ptPattern: assignment.weeklyShifts || {}, shiftHistory: [], coverageShiftHistory:[], shiftStart: null, shiftEnd: null };
  });
  return h('section', { 'aria-label': department.name + ' schedule' },
    h('button', { type: 'button', style: { ...snapshotButtonStyle, marginBottom: 10 },
      onClick: () => setEditing(true) }, 'Edit Weekly Shifts'),
    h(CoverageGrid, { agents: scopedRoster(date), rosterForDate:scopedRoster, date, departmentId: department.id }),
    editing && h(DepartmentWeeklyShifts, { people, departmentId: department.id, onUpdate, onClose: () => setEditing(false) }));
}

function DepartmentWorkspace({ agents, config, setConfig, selectedId, selectedView, setView, onSelect, onSaveAssignments,
  onUpdateDepartmentAssignment, onAssignDepartmentSeats, onDeleteDepartment, ...actions }) {
  const h = React.createElement;
  const [showSettings, setShowSettings] = useState(false);
  const [editor, setEditor] = useState(null);
  const { departments } = config;
  const department = departments.find(({ id }) => id === selectedId) ||
    departments.find(({ id }) => id === TECH_SUPPORT_ID);
  const techSupport = department.id === TECH_SUPPORT_ID;
  const people = agents.filter((person) => belongsToDepartment(person, department.id, departments));
  const coverageRoster=React.useCallback(day=>coverageRosterForDepartment(agents,day,department.id,departments,techSupport),[agents,department.id,departments,techSupport]);
  const localViews = [['roster', 'Roster'], ['specialized', 'Specialized'], ['seating', 'Seating'],
    ['inactive', 'Inactive'], ['schedule', 'Schedule']];
  const view = techSupport || localViews.some(([id]) => id === selectedView) ? selectedView : 'roster';
  const updateAssignment = (id, changes) => onUpdateDepartmentAssignment(department.id, id, changes);
  const leaders = () => h(DepartmentLeaders, {
    department, people, onUpdate: updateAssignment,
  });
  return h(React.Fragment, null,
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '14px 20px 0' } },
      h('label', null, 'Department ', h('select', { style: departmentFieldStyle, value: department.id,
        onChange: (event) => onSelect(event.target.value) },
        departments.map(({ id, name }) => h('option', { key: id, value: id }, name)))),
      h('button', { type: 'button', style: snapshotButtonStyle, onClick: () => setShowSettings(true) }, 'Manage Departments'),
      h('button', { type: 'button', style: snapshotButtonStyle, onClick: () => setEditor({}) }, 'Manage Assignments'),
      !techSupport && view !== 'roster' && h('button', { type: 'button', style: snapshotButtonStyle,
        onClick: () => setEditor({ addToDepartment: true }) }, '+ Add Person')),
    techSupport ? h(DepartmentMode, { ...actions, agents: people, coverageRoster,
      departmentName: department.name,
      isShared: (person) => homeDepartmentFor(person, departments) !== TECH_SUPPORT_ID,
      showProducts: config.showTechSupportProducts,
      deptTab: view, setDeptTab: setView, renderLeaders: leaders,
      onEditAssignments: (id) => setEditor({ initialId: id }) }) :
      h('section', { key: department.id, style: { padding: '12px 20px 20px' } },
        h('nav', { 'aria-label': 'Department views', style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 } },
          localViews.map(([id, label]) => h('button', { key: id, type: 'button', 'aria-pressed': view === id,
            style: view === id ? { ...snapshotButtonStyle, borderColor: C.bl, color: C.bl } : snapshotButtonStyle,
            onClick: () => setView(id) }, label))),
        view === 'roster' && h(DepartmentMode, {
          ...actions, agents: people, deptTab: view, departmentName: department.name, customDepartment: department,
          isShared: (person) => homeDepartmentFor(person, departments) !== department.id,
          onAddRosterPerson: () => setEditor({ addToDepartment: true }),
          onEditAssignments: (id) => setEditor({ initialId: id }),
        }),
        view === 'inactive' && h(ScopedDepartmentRoster, {
          people, department, departments, inactive: true,
          onEdit: (id) => setEditor({ initialId: id }),
        }),
        view === 'specialized' && leaders(),
        view === 'seating' && h(DepartmentSeating, { department, people, onUpdateAgent: actions.onUpdateAgent,
          onSeatAssignments: (changes, removedSeatId) => onAssignDepartmentSeats(department.id, changes, removedSeatId),
          onChangeSeats: (update) => setConfig((current) => ({ ...current, departments: current.departments.map((item) =>
            item.id === department.id ? { ...item, seats: update(item.seats || []) } : item) })) }),
        view === 'schedule' && h(DepartmentStaffing, { department, people, date: actions.date, onUpdate: updateAssignment, coverageRoster })),
    showSettings && h(DepartmentSettings, { config, agents, onChange: setConfig, onSelect,
      onDelete: onDeleteDepartment, onClose: () => setShowSettings(false) }),
    editor && h(DepartmentAssignmentEditor, { ...editor, agents, departments, currentDepartmentId: department.id,
      onAddAgent: actions.onAddAgent, onSave: onSaveAssignments, onClose: () => setEditor(null) }));
}

/** Shared roster and profile view, plus the built-in department's specialist tools. */
function DepartmentMode({
  agents,
  coverageRoster,
  departmentName,
  customDepartment,
  onAddRosterPerson,
  isShared,
  showProducts,
  deptTab,
  setDeptTab,
  renderLeaders,
  onEditAssignments,
  onUpdateAgent,
  onAddAgent,
  onDeactivateAgent,
  onReactivateAgent,
  onDeleteAgent,
  date,
}) {
  const [selectedInactive, setSelectedInactive] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [filterSup, setFilterSup] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterQueue, setFilterQueue] = useState('');
  const [searchRoster, setSearchRoster] = useState('');
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [inactiveModalTarget, setInactiveModalTarget] = useState(null); // {id,name} of agent pending inactive
  const [promoteModalTarget, setPromoteModalTarget] = useState(null); // {id,name} of agent pending promotion
  const [historyModalAgent, setHistoryModalAgent] = useState(null); // agent object for history modal
  const [showSME, setShowSME] = useState(false);
  const [showLeads, setShowLeads] = useState(false);
  const [lunchQueue, setLunchQueue] = useState({ items: [], total: 0 });
  const [newName, setNewName] = useState('');
  const [newSup, setNewSup] = useState('');
  const [newDisc, setNewDisc] = useState('');
  const [newShiftStart, setNewShiftStart] = useState('');
  const [newShiftEnd, setNewShiftEnd] = useState('');
  const [newHireType, setNewHireType] = useState('dmp');
  const [newHireDate, setNewHireDate] = useState(localISO());
  const [showAddSpec, setShowAddSpec] = useState(false);
  const [newSpecName, setNewSpecName] = useState('');
  const [newSpecRole, setNewSpecRole] = useState('supervisor');
  const [newSpecShiftStart, setNewSpecShiftStart] = useState('');
  const [newSpecShiftEnd, setNewSpecShiftEnd] = useState('');
  const [newSpecDisc, setNewSpecDisc] = useState('');
  const rosterSupervisor = (person) => customDepartment
    ? departmentAssignmentFor(person, customDepartment.id).supervisor : person.supervisor;
  const activeAgents = agents.filter(
    (a) => (a.status === 'active' || a.status === 'trainee' || a.status === 'prehire') &&
      (customDepartment || !a.specializedRole)
  );
  const inactiveAgents = agents.filter((a) => a.status === 'inactive');
  const specializedAgents = agents.filter((a) => !!a.specializedRole && a.status !== 'inactive');
  const leadsAgents = agents
    .filter((a) => {
      if (a.specializedRole || a.status === 'inactive') return false;
      var r = a.additionalRoles || {};
      return (
        r.emailManagement || r.publicBoards || r.videoBoard || r.repairScrap || r.inventory || r.wikiEditor
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const supervisors = [
    ...new Set(
      (customDepartment ? activeAgents : agents.filter((agent) => !agent.specializedRole))
        .map(rosterSupervisor)
        .filter(Boolean)
    ),
  ].sort();
  const supervisorRoleNames = agents
    .filter((a) => a.specializedRole === 'supervisor' && a.status !== 'inactive')
    .map((a) => a.name)
    .sort();
  const filtered = activeAgents.filter((a) => {
    if (!a.name.toLowerCase().includes(searchRoster.trim().toLowerCase())) return false;
    if (filterSup && supervisors.includes(filterSup) && rosterSupervisor(a) !== filterSup) return false;
    if (filterTeam && (a.team || 'none') !== filterTeam) return false;
    if (!customDepartment && filterQueue && !((a.queues || {})[filterQueue] || {}).active) return false;
    return true;
  });
  const selectedAgent = [...activeAgents, ...inactiveAgents, ...specializedAgents].find(
    (a) => a.id === selectedId
  );
  const departmentProfile = customDepartment && selectedAgent ? (() => {
    const assignment = departmentAssignmentFor(selectedAgent, customDepartment.id);
    const shift = assignment.weeklyShifts?.[new Date(date + 'T12:00:00').getDay()];
    return { name: departmentName, supervisor: assignment.supervisor, role: assignment.role,
      shift: shift ? fmtShift(shift.start, shift.end) : '',
      seat: (customDepartment.seats || []).find((seat) => seat.id === assignment.seatId)?.name || '' };
  })() : null;
  useEffect(() => {
    if (!showProducts && deptTab === 'inventory') setDeptTab('roster');
  }, [showProducts, deptTab]);
  const inpS = {
    fontFamily: MO,
    fontSize: 11,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '4px 8px',
    color: C.tx,
    outline: 'none',
  };
  const saveNewAgent = () => {
    if (!newName.trim()) return;
    const a = sanitizeAgent({
      ...initAgent(newName.trim(), newHireDate),
      schedStart: newHireDate || null,
      status: 'prehire',
      supervisor: newSup.trim(),
      team: supervisorColor(newSup.trim()),
      shiftStart: newShiftStart || null,
      shiftEnd: newShiftEnd || null,
      discProfile: newDisc.trim(),
      hireType: newHireType,
      penmacHireDate: newHireType === 'penmac' ? newHireDate : null,
      email: deriveDmpEmail(newName.trim()),
    });
    onAddAgent(a);
    setShowAddAgent(false);
    setNewName('');
    setNewSup('');
    setNewShiftStart('');
    setNewShiftEnd('');
    setNewDisc('');
    setNewHireType('dmp');
    setNewHireDate(localISO());
    setSelectedId(a.id);
  };
  const saveNewSpec = () => {
    if (!newSpecName.trim()) return;
    const a = sanitizeAgent({
      ...initAgent(newSpecName.trim(), localISO()),
      status: 'active',
      specializedRole: newSpecRole,
      shiftStart: newSpecShiftStart || null,
      shiftEnd: newSpecShiftEnd || null,
      discProfile: newSpecDisc.trim(),
      email: deriveDmpEmail(newSpecName.trim()),
    });
    onAddAgent(a);
    setShowAddSpec(false);
    setNewSpecName('');
    setNewSpecRole('supervisor');
    setNewSpecShiftStart('');
    setNewSpecShiftEnd('');
    setNewSpecDisc('');
    setSelectedId(a.id);
  };
  const AgentRosterCard = ({ agent }) => {
    const teamColor = teamHex(agent.team || 'none') || C.mu;
    const activeQ = QUEUES.filter((q) => ((agent.queues || {})[q.id] || {}).active).length;
    const shiftStr =
      agent.employmentType === 'part' ? 'Part-time' : fmtShift(agent.shiftStart, agent.shiftEnd);
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: () => setSelectedId(selectedId === agent.id ? null : agent.id),
        style: {
          background: selectedId === agent.id ? C.ca : C.su,
          border: `2px solid ${selectedId === agent.id ? C.bl : C.bo}`,
          borderRadius: 10,
          padding: 12,
          cursor: 'pointer',
          transition: 'all .15s',
          flex: '1 1 200px',
          maxWidth: 300,
          position: 'relative',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 5,
            gap: 6,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.tx, marginBottom: 1 } },
            agent.name
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
            agent.supervisor || 'No supervisor'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 9,
              padding: '2px 7px',
              borderRadius: 3,
              border: `1px solid ${teamColor}44`,
              color: teamColor,
              flexShrink: 0,
              background: teamColor + '11',
            },
          },
          agent.supervisor ? agent.supervisor.split(' ').slice(-1)[0] : 'Unassigned'
        ),
        agent.status === 'trainee' &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 8,
                padding: '2px 6px',
                borderRadius: 3,
                border: `1px solid ${C.pu}55`,
                color: C.pu,
                background: C.pu + '11',
                flexShrink: 0,
              },
            },
            '\uD83C\uDF93 training'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
        agent.discProfile &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.pu } },
            'DISC: ',
            agent.discProfile
          ),
        shiftStr &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
            shiftStr
          ),
        activeQ > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.bl } },
            activeQ,
            ' queue',
            activeQ !== 1 ? 's' : ''
          ),
        agent.seatId &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
            'Seat: ',
            agent.seatId
          ),
        agent.scheduledInactiveDate &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { display: 'inline-flex', alignItems: 'center', gap: 4 } },
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  color: C.yl,
                  border: '1px solid ' + C.yl + '44',
                  borderRadius: 3,
                  padding: '1px 5px',
                  background: C.yl + '11',
                },
              },
              'inactive ' + agent.scheduledInactiveDate
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function (e) {
                  e.stopPropagation();
                  var a = agents.find(function (x) {
                    return String(x.id) === String(agent.id);
                  });
                  if (a)
                    onUpdateAgent({
                      ...a,
                      scheduledInactiveDate: null,
                      transferSupervisorTo: null,
                      transferTeamDate: null,
                    });
                },
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  background: 'transparent',
                  border: 'none',
                  color: C.mu,
                  cursor: 'pointer',
                  padding: '0 2px',
                  lineHeight: 1,
                },
                title: 'Cancel scheduled inactive',
              },
              'x'
            )
          ),
        agent.pendingPromotion &&
          agent.pendingPromotion.date &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { display: 'inline-flex', alignItems: 'center', gap: 4 } },
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  color: C.te,
                  border: '1px solid ' + C.te + '44',
                  borderRadius: 3,
                  padding: '1px 5px',
                  background: C.te + '11',
                },
              },
              'promoting ' + agent.pendingPromotion.date
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function (e) {
                  e.stopPropagation();
                  var a = agents.find(function (x) {
                    return String(x.id) === String(agent.id);
                  });
                  if (a) onUpdateAgent({ ...a, pendingPromotion: null });
                },
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  background: 'transparent',
                  border: 'none',
                  color: C.mu,
                  cursor: 'pointer',
                  padding: '0 2px',
                  lineHeight: 1,
                },
                title: 'Cancel promotion',
              },
              'x'
            )
          )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function (e) {
            e.stopPropagation();
            setInactiveModalTarget({ id: agent.id, name: agent.name });
          },
          title: 'Set Inactive',
          style: {
            position: 'absolute',
            top: 6,
            right: 6,
            fontFamily: MO,
            fontSize: 9,
            padding: '2px 8px',
            borderRadius: 4,
            border: '1px solid ' + C.rd + '55',
            background: C.rd + '11',
            color: C.rd,
            cursor: 'pointer',
          },
        },
        'Set Inactive'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function (e) {
            e.stopPropagation();
            setPromoteModalTarget({ id: agent.id, name: agent.name });
          },
          title: 'Promote to Specialized Role',
          style: {
            position: 'absolute',
            top: 30,
            right: 6,
            fontFamily: MO,
            fontSize: 9,
            padding: '2px 8px',
            borderRadius: 4,
            border: '1px solid ' + C.te + '55',
            background: C.te + '11',
            color: C.te,
            cursor: 'pointer',
          },
        },
        'Promote'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function (e) {
            e.stopPropagation();
            setHistoryModalAgent(agent);
          },
          title: 'Agent History',
          style: {
            position: 'absolute',
            top: 54,
            right: 6,
            fontFamily: MO,
            fontSize: 9,
            padding: '2px 8px',
            borderRadius: 4,
            border: '1px solid ' + C.mu + '55',
            background: C.mu + '11',
            color: C.mu,
            cursor: 'pointer',
          },
        },
        '\uD83D\uDD50 History'
      )
    );
  };
  var applySupervisorColor = function (sup, color) {
    onUpdateAgent({ ...sup, teamColor: color, team: color });
    agents.forEach(function (a) {
      if (String(a.id) !== String(sup.id) && a.supervisor === sup.name)
        onUpdateAgent({ ...a, team: color });
    });
  };
  var handleInactiveConfirm = function (result) {
    var id = inactiveModalTarget.id;
    var schedDate = result.schedDate !== undefined ? result.schedDate : result;
    var transferTo = result.transferTo || null;
    var transferDate = result.transferDate || null;
    setInactiveModalTarget(null);
    if (schedDate === null) {
      // Immediate — transfer team now if applicable
      if (transferTo && transferDate) {
        var today2 = localISO();
        if (transferDate <= today2) {
          var inactiveName = (
            agents.find(function (a) {
              return String(a.id) === String(id);
            }) || {}
          ).name;
          var reassigned = agents
            .filter(function (a) {
              return a.supervisor === inactiveName;
            })
            .map(function (a) {
              return { ...a, supervisor: transferTo };
            });
          reassigned.forEach(function (a) {
            onUpdateAgent(a);
          });
        }
      }
      onDeactivateAgent(id);
    } else {
      var updated = agents.find(function (a) {
        return String(a.id) === String(id);
      });
      if (updated)
        onUpdateAgent({
          ...updated,
          scheduledInactiveDate: schedDate,
          transferSupervisorTo: transferTo,
          transferTeamDate: transferDate,
        });
    }
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { padding: customDepartment ? 0 : '24px 20px' } },
    historyModalAgent &&
      /*#__PURE__*/ React.createElement(AgentHistoryModal, {
        agent: historyModalAgent,
        onClose: function () {
          setHistoryModalAgent(null);
        },
        onUpdate: function (updated) {
          onUpdateAgent(updated);
          setHistoryModalAgent(updated);
        },
      }),
    inactiveModalTarget &&
      (function () {
        var tgt = agents.find(function (a) {
          return String(a.id) === String(inactiveModalTarget.id);
        });
        var isSup = tgt && tgt.specializedRole === 'supervisor';
        var repSups = agents
          .filter(function (a) {
            return (
              a.specializedRole === 'supervisor' &&
              a.status !== 'inactive' &&
              String(a.id) !== String(inactiveModalTarget.id)
            );
          })
          .map(function (a) {
            return a.name;
          })
          .sort();
        return /*#__PURE__*/ React.createElement(SetInactiveModal, {
          agentName: inactiveModalTarget.name,
          onConfirm: handleInactiveConfirm,
          onClose: function () {
            setInactiveModalTarget(null);
          },
          isSupervisor: isSup,
          replacementSupervisors: repSups,
        });
      })(),
    promoteModalTarget &&
      /*#__PURE__*/ React.createElement(PromoteModal, {
        agentName: promoteModalTarget.name,
        allAgents: agents,
        onClose: function () {
          setPromoteModalTarget(null);
        },
        onConfirm: function (settings) {
          var agent = agents.find(function (a) {
            return String(a.id) === String(promoteModalTarget.id);
          });
          if (agent) {
            var promo = {
              role: settings.role,
              date: settings.effectiveDate,
              shiftStart: settings.shiftStart || null,
              shiftEnd: settings.shiftEnd || null,
              seatId: settings.seatId || null,
              teamColor: settings.teamColor || null,
              assignedIds: settings.assignedIds || [],
            };
            var nowD = new Date();
            var todayLocal =
              nowD.getFullYear() +
              '-' +
              String(nowD.getMonth() + 1).padStart(2, '0') +
              '-' +
              String(nowD.getDate()).padStart(2, '0');
            if (promo.date <= todayLocal) {
              // Effective today (or earlier): apply right now instead of waiting for a reload
              onUpdateAgent(promoteAgentRecord(agent, promo));
              if (promo.role === 'supervisor') {
                (promo.assignedIds || []).forEach(function (aid) {
                  var tgt = agents.find(function (x) {
                    return String(x.id) === String(aid);
                  });
                  if (tgt)
                    onUpdateAgent({ ...tgt, supervisor: agent.name, team: promo.teamColor || tgt.team });
                });
              }
            } else {
              onUpdateAgent({ ...agent, pendingPromotion: promo });
            }
          }
          setPromoteModalTarget(null);
          setSelectedId(null);
        },
      }),
    !customDepartment && /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.bl, letterSpacing: 2, marginBottom: 12 } },
      'DEPARTMENT MODE'
    ),
    !customDepartment && /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 0,
            borderRadius: 8,
            overflow: 'hidden',
            border: '1px solid ' + C.bo,
            flexShrink: 0,
          },
        },
        [
          ['roster', '👤 Agent Roster'],
          ['specialized', '⭐ Specialized'],
          ['seating', '🪑 Seating'],
          ['inactive', '💤 Inactive'],
          ['schedule', '📊 Schedule'],
          ['queues', '🟢 Active Queue'],
          ...(showProducts ? [['inventory', '📦 Dept. Products']] : []),
        ].map(([k, l]) =>
          /*#__PURE__*/ React.createElement(
            'button',
            {
              key: k,
              onClick: () => {
                setDeptTab(k);
                setSelectedId(null);
                setShowLeads(false);
              },
              style: {
                fontFamily: MO,
                fontSize: 12,
                fontWeight: 'bold',
                padding: '7px 18px',
                border: 'none',
                borderLeft: k !== 'roster' ? '1px solid ' + C.bo : 'none',
                background: deptTab === k ? C.bl : C.ca,
                color: deptTab === k ? '#fff' : C.mu,
                cursor: 'pointer',
                transition: 'all .15s',
              },
            },
            l,
            k === 'roster'
              ? ` (${activeAgents.length})`
              : k === 'inactive'
                ? ` (${inactiveAgents.length})`
                : k === 'specialized'
                  ? ` (${specializedAgents.length})`
                  : ''
          )
        )
      ),
      deptTab === 'schedule' &&
        lunchQueue.items.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '5px 12px',
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 8,
              flexShrink: 0,
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.yl,
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
                paddingTop: 2,
                flexShrink: 0,
              },
            },
            'NEXT LUNCH (' + lunchQueue.total + ')'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 20px' } },
            lunchQueue.items.map(function (item, i) {
              return /*#__PURE__*/ React.createElement(
                'span',
                {
                  key: item.id,
                  style: { fontFamily: MO, fontSize: 14, color: C.tx, whiteSpace: 'nowrap' },
                },
                i + 1 + '. ' + item.name + ' (' + fmtTime(item.lunchStr) + ')'
              );
            })
          )
        )
    ),
    deptTab === 'roster' &&
      /*#__PURE__*/ React.createElement(
        'div',
        { role: 'region', 'aria-label': departmentName + ' roster' },
        showAddAgent &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.su,
                border: '1px solid ' + C.gr,
                borderRadius: 8,
                padding: 14,
                marginBottom: 14,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.gr, letterSpacing: 2, marginBottom: 10 } },
              'ADD NEW AGENT'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
              /*#__PURE__*/ React.createElement('input', {
                autoFocus: true,
                value: newName,
                onChange: (e) => setNewName(e.target.value),
                onKeyDown: (e) => e.key === 'Enter' && saveNewAgent(),
                placeholder: 'Full name\u2026',
                style: { ...inpS, flex: '2 1 160px' },
              }),
              supervisorRoleNames.length > 0
                ? /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      value: newSup,
                      onChange: (e) => setNewSup(e.target.value),
                      style: { ...inpS, flex: '2 1 160px' },
                    },
                    /*#__PURE__*/ React.createElement('option', { value: '' }, '-- No Supervisor --'),
                    supervisorRoleNames.map(function (s) {
                      return /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s);
                    })
                  )
                : /*#__PURE__*/ React.createElement('input', {
                    value: newSup,
                    onChange: (e) => setNewSup(e.target.value),
                    placeholder: 'Supervisor\u2026',
                    style: { ...inpS, flex: '2 1 160px' },
                  })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 120px' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  'HIRE DATE'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'date',
                  value: newHireDate,
                  onChange: (e) => setNewHireDate(e.target.value),
                  style: { ...inpS, colorScheme: 'dark' },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 120px' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  'SHIFT START'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'time',
                  value: newShiftStart,
                  onChange: (e) => setNewShiftStart(e.target.value),
                  style: { ...inpS, colorScheme: 'dark' },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 120px' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  'SHIFT END'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'time',
                  value: newShiftEnd,
                  onChange: (e) => setNewShiftEnd(e.target.value),
                  style: { ...inpS, colorScheme: 'dark' },
                })
              ),
              /*#__PURE__*/ React.createElement('input', {
                value: newDisc,
                onChange: (e) => setNewDisc(e.target.value),
                placeholder: 'DISC profile\u2026',
                style: { ...inpS, flex: '1 1 100px' },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
                'HIRE TYPE'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                [
                  ['dmp', '🏢 DMP Hire', C.bl],
                  ['penmac', '📋 Penmac', C.or],
                ].map(function (arr) {
                  var type = arr[0],
                    label = arr[1],
                    col = arr[2];
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: type,
                      onClick: () => setNewHireType(type),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '5px 14px',
                        borderRadius: 5,
                        cursor: 'pointer',
                        border: '1px solid ' + (newHireType === type ? col : C.bo),
                        background: newHireType === type ? col + '22' : C.ca,
                        color: newHireType === type ? col : C.mu,
                        fontWeight: newHireType === type ? 'bold' : 'normal',
                      },
                    },
                    label
                  );
                })
              ),
              newHireType === 'penmac' &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.or, marginTop: 5 } },
                  '\u26A0 Penmac hire \u2014 Evaluation Period begins on start date.'
                )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.yl, marginBottom: 10 } },
              '\uD83D\uDD50 New agents are added as Pre-Hire. Status auto-moves to Trainee on the hire date, or you can graduate them manually any time from their detail panel.'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8 } },
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: saveNewAgent, disabled: !newName.trim() },
                '+ Add Agent'
              ),
              /*#__PURE__*/ React.createElement(
                Btn,
                {
                  onClick: () => {
                    setShowAddAgent(false);
                    setNewName('');
                    setNewSup('');
                    setNewShiftStart('');
                    setNewShiftEnd('');
                    setNewDisc('');
                    setNewHireType('dmp');
                    setNewHireDate(localISO());
                  },
                },
                'Cancel'
              )
            )
          ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' } },
          React.createElement('input', { value: searchRoster, placeholder: 'Search roster', 'aria-label': 'Search roster',
            onChange: (event) => setSearchRoster(event.target.value), style: inpS }),
          /*#__PURE__*/ React.createElement(
            'select',
            { 'aria-label': 'Filter by supervisor', value: supervisors.includes(filterSup) ? filterSup : '',
              onChange: (e) => setFilterSup(e.target.value), style: { ...inpS } },
            /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Supervisors'),
            supervisors.map((s) => /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s))
          ),
          !customDepartment && /*#__PURE__*/ React.createElement(
            'select',
            { value: filterQueue, onChange: (e) => setFilterQueue(e.target.value), style: { ...inpS } },
            /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Queues'),
            QUEUES.map((q) =>
              /*#__PURE__*/ React.createElement('option', { key: q.id, value: q.id }, q.label)
            )
          ),
          (searchRoster || filterSup || filterQueue) &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => {
                  setFilterSup('');
                  setFilterQueue('');
                  setSearchRoster('');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '4px 8px',
                  borderRadius: 5,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              '\u2715 Clear'
            ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
            filtered.length,
            ' of ',
            activeAgents.length
          ),
          !customDepartment && /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowSME(function (v) {
                  return !v;
                });
                setShowLeads(false);
                setSelectedId(null);
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid ' + (showSME ? C.te : C.bo),
                background: showSME ? C.te + '22' : 'transparent',
                color: showSME ? C.te : C.mu,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              },
            },
            '\u2B50 SME'
          ),
          !customDepartment && /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowLeads(function (v) {
                  return !v;
                });
                setShowSME(false);
                setSelectedId(null);
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid ' + (showLeads ? C.or : C.bo),
                background: showLeads ? C.or + '22' : 'transparent',
                color: showLeads ? C.or : C.mu,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              },
            },
            '\uD83C\uDFF7\uFE0F LEADS (',
            leadsAgents.length,
            ')'
          ),
          /*#__PURE__*/ React.createElement(
            OBtn,
            {
              onClick: () => {
                if (customDepartment) {
                  onAddRosterPerson();
                  return;
                }
                setShowAddAgent((v) => !v);
                setSelectedId(null);
              },
              style: { marginLeft: 'auto', fontSize: 10, padding: '3px 10px' },
            },
            customDepartment ? '+ Add Person' : showAddAgent ? '✕ Cancel' : '+ Add Agent'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 0, alignItems: 'flex-start', minHeight: 400 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                width: 220,
                flexShrink: 0,
                background: C.su,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                overflowY: 'auto',
                maxHeight: 'calc(100vh - 220px)',
                marginRight: 12,
              },
            },
            filtered.length === 0
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.mu,
                      padding: '20px 12px',
                      textAlign: 'center',
                    },
                  },
                  'No agents match filters.'
                )
              : [...filtered]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((a) => {
                    const teamColor = teamHex(a.team || 'none') || C.mu;
                    const supervisor = rosterSupervisor(a);
                    const isSel = selectedId === a.id;
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: a.id,
                        onClick: () => setSelectedId(isSel ? null : a.id),
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          padding: '9px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid ' + C.bo,
                          background: isSel ? C.bl + '22' : 'transparent',
                          borderLeft: `3px solid ${isSel ? C.bl : 'transparent'}`,
                          transition: 'all .1s',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        null,
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 12,
                              fontWeight: isSel ? 'bold' : 'normal',
                              color: isSel ? C.tx : '#c8ccd8',
                            },
                          },
                          a.name
                        ),
                        isShared(a) && React.createElement('span', { style: { fontSize: 9, color: C.te } }, 'Shared'),
                        a.status === 'trainee' &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 8, color: C.pu }, title: 'Trainee' },
                            '\uD83C\uDF93 Trainee'
                          ),
                        a.status === 'prehire' &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 8, color: C.yl }, title: 'Pre-Hire' },
                            '\uD83D\uDD50 Pre-Hire'
                          ),
                        !customDepartment && ADDITIONAL_ROLES.filter((r) => (a.additionalRoles || {})[r.id]).map((r) =>
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              key: r.id,
                              style: {
                                fontFamily: MO,
                                fontSize: 7,
                                color: C.or,
                                display: 'inline-block',
                                marginRight: 3,
                                marginTop: 1,
                              },
                            },
                            '\u25C6 ',
                            r.label
                          )
                        )
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: teamColor, flexShrink: 0 } },
                        supervisor ? supervisor.split(' ').slice(-1)[0] : '—'
                      )
                    );
                  })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { flex: 1, minWidth: 0 } },
            showLeads
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.su,
                      border: '1px solid ' + C.bo,
                      borderRadius: 8,
                      padding: '20px 24px',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.or,
                        letterSpacing: 2,
                        marginBottom: 6,
                      },
                    },
                    '\uD83C\uDFF7 DEPARTMENT LEADS'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 13, color: C.mu, marginBottom: 18 } },
                    (function () {
                      var n = leadsAgents.length;
                      return n + ' agent' + (n !== 1 ? 's' : '') + ' with lead designation';
                    })()
                  ),
                  leadsAgents.length === 0
                    ? /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 12,
                            color: C.mu,
                            padding: '40px 0',
                            textAlign: 'center',
                          },
                        },
                        'No department leads assigned yet.'
                      )
                    : /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))',
                            gap: 14,
                          },
                        },
                        leadsAgents
                          .slice()
                          .sort(function (a, b) {
                            return a.name.localeCompare(b.name);
                          })
                          .map(function (a) {
                            var supColor = teamHex(a.team || 'none') || C.mu;
                            var supLast = a.supervisor ? a.supervisor.split(' ').slice(-1)[0] : '—';
                            var roles = ADDITIONAL_ROLES.filter(function (r) {
                              return a.additionalRoles && a.additionalRoles[r.id];
                            });
                            return /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                key: a.id,
                                onClick: function () {
                                  setShowLeads(false);
                                  setSelectedId(a.id);
                                },
                                style: {
                                  background: C.ca,
                                  border: '1px solid ' + C.or + '44',
                                  borderRadius: 10,
                                  padding: '16px 18px',
                                  cursor: 'pointer',
                                  transition: 'border-color .15s',
                                },
                                onMouseEnter: function (e) {
                                  e.currentTarget.style.borderColor = C.or;
                                },
                                onMouseLeave: function (e) {
                                  e.currentTarget.style.borderColor = C.or + '44';
                                },
                              },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 15,
                                    fontWeight: 'bold',
                                    color: C.tx,
                                    marginBottom: 4,
                                  },
                                },
                                a.name
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: supColor,
                                    marginBottom: 12,
                                  },
                                },
                                supLast
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                                roles.map(function (r) {
                                  return /*#__PURE__*/ React.createElement(
                                    'div',
                                    { key: r.id, style: { display: 'flex', alignItems: 'center', gap: 6 } },
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 10, color: C.or } },
                                      '\u25C6'
                                    ),
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                      r.label
                                    )
                                  );
                                })
                              )
                            );
                          })
                      )
                )
              : showSME
                ? /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        background: C.su,
                        border: '1px solid ' + C.bo,
                        borderRadius: 8,
                        padding: '16px 20px',
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.te,
                          letterSpacing: 2,
                          marginBottom: 4,
                        },
                      },
                      '\u2B50 SUBJECT MATTER EXPERTS'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 12, color: C.mu, marginBottom: 14 } },
                      (function () {
                        var n = activeAgents.filter(function (a) {
                          return (a.smeQueues || []).length > 0;
                        }).length;
                        return n + ' agent' + (n !== 1 ? 's' : '') + ' with SME designation';
                      })()
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexWrap: 'wrap', gap: 10 } },
                      (function () {
                        var smeAgents = activeAgents
                          .filter(function (a) {
                            return (a.smeQueues || []).length > 0;
                          })
                          .sort(function (a, b) {
                            return a.name.localeCompare(b.name);
                          });
                        if (smeAgents.length === 0)
                          return /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                color: C.mu,
                                padding: '40px 0',
                                width: '100%',
                                textAlign: 'center',
                              },
                            },
                            'No SME designations set yet. Open an agent profile, click Edit Profile, and toggle SME on any queue.'
                          );
                        return smeAgents.map(function (a) {
                          var supColor = teamHex(a.team || 'none') || C.mu;
                          var supLast = a.supervisor ? a.supervisor.split(' ').slice(-1)[0] : '—';
                          return /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              key: a.id,
                              onClick: function () {
                                setShowSME(false);
                                setSelectedId(a.id);
                              },
                              style: {
                                background: C.ca,
                                border: '1px solid ' + C.te + '44',
                                borderRadius: 8,
                                padding: '12px 14px',
                                minWidth: 180,
                                maxWidth: 220,
                                flex: '1 1 180px',
                                cursor: 'pointer',
                                transition: 'border-color .15s',
                              },
                              onMouseEnter: function (e) {
                                e.currentTarget.style.borderColor = C.te;
                              },
                              onMouseLeave: function (e) {
                                e.currentTarget.style.borderColor = C.te + '44';
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 12,
                                  fontWeight: 'bold',
                                  color: C.tx,
                                  marginBottom: 2,
                                },
                              },
                              a.name
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { fontFamily: MO, fontSize: 9, color: supColor, marginBottom: 8 } },
                              supLast
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                              (a.smeQueues || []).map(function (qid) {
                                var qObj = QUEUES.find(function (q) {
                                  return q.id === qid;
                                });
                                var qLabel = qObj ? qObj.label.split('/')[0].trim() : qid;
                                return /*#__PURE__*/ React.createElement(
                                  'div',
                                  { key: qid, style: { display: 'flex', alignItems: 'center', gap: 5 } },
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                                    'Q'
                                  ),
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    { style: { fontFamily: MO, fontSize: 9, color: C.tx } },
                                    qLabel
                                  ),
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 8,
                                        padding: '1px 5px',
                                        borderRadius: 3,
                                        background: C.te + '22',
                                        border: '1px solid ' + C.te + '55',
                                        color: C.te,
                                        marginLeft: 2,
                                      },
                                    },
                                    'SME'
                                  )
                                );
                              })
                            )
                          );
                        });
                      })()
                    )
                  )
                : /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    !selectedAgent &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            background: C.su,
                            border: '1px dashed ' + C.bo,
                            borderRadius: 8,
                            padding: '60px 20px',
                            textAlign: 'center',
                            fontFamily: MO,
                            fontSize: 12,
                            color: C.mu,
                          },
                        },
                        'Select an agent from the list to view their profile.'
                      ),
                    selectedAgent &&
                      (selectedAgent.status === 'active' ||
                        selectedAgent.status === 'trainee' ||
                        selectedAgent.status === 'prehire') &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        null,
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              display: 'flex',
                              justifyContent: 'flex-end',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 8,
                            },
                          },
                          !customDepartment && selectedAgent.scheduledInactiveDate &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 9, color: C.yl } },
                                'Inactive on ' + selectedAgent.scheduledInactiveDate,
                                selectedAgent.transferSupervisorTo
                                  ? ' -> ' +
                                      selectedAgent.transferSupervisorTo +
                                      ' (' +
                                      selectedAgent.transferTeamDate +
                                      ')'
                                  : ''
                              ),
                              /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  onClick: function () {
                                    var a = agents.find(function (x) {
                                      return String(x.id) === String(selectedAgent.id);
                                    });
                                    if (a)
                                      onUpdateAgent({
                                        ...a,
                                        scheduledInactiveDate: null,
                                        transferSupervisorTo: null,
                                        transferTeamDate: null,
                                      });
                                  },
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    background: C.rd + '22',
                                    border: '1px solid ' + C.rd + '44',
                                    borderRadius: 3,
                                    color: C.rd,
                                    cursor: 'pointer',
                                    padding: '1px 6px',
                                  },
                                },
                                'Cancel'
                              )
                            ),
                          !customDepartment && /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                setInactiveModalTarget({ id: selectedAgent.id, name: selectedAgent.name });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '4px 10px',
                                borderRadius: 5,
                                border: '1px solid ' + C.rd,
                                background: C.rd + '18',
                                color: C.rd,
                                cursor: 'pointer',
                              },
                            },
                            'Set Inactive'
                          ),
                          !customDepartment && /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                setPromoteModalTarget({ id: selectedAgent.id, name: selectedAgent.name });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '4px 10px',
                                borderRadius: 5,
                                border: '1px solid ' + C.te,
                                background: C.te + '18',
                                color: C.te,
                                cursor: 'pointer',
                              },
                            },
                            'Promote'
                          ),
                          React.createElement('button', { type: 'button', style: snapshotButtonStyle,
                            onClick: () => onEditAssignments(selectedAgent.id) }, 'Edit Assignments')
                        ),
                        /*#__PURE__*/ React.createElement(AgentDetail, {
                          key: selectedAgent.id,
                          hire: selectedAgent,
                          departmentProfile,
                          onUpdate: (a, assignment) => onUpdateAgent(sanitizeAgent(a),
                            assignment ? { departmentId: customDepartment.id, changes: assignment } : undefined),
                          peerHires: agents.filter((a) => a.id !== selectedAgent.id),
                          supervisorList: agents
                            .filter((a) => a.specializedRole === 'supervisor' && a.status !== 'inactive')
                            .map((a) => a.name)
                            .sort(),
                          supervisorAgents: customDepartment ? agents : agents.filter(
                            (a) => a.specializedRole === 'supervisor' && a.status !== 'inactive'
                          ),
                        })
                      )
                  )
          )
        )
      ),
    deptTab === 'specialized' &&
      (() => {
        const ROLE_META = {
          directorCX: { label: 'Director of Customer Experience', color: C.rd },
          supervisor: { label: 'Supervisor', color: C.bl },
          advTech: { label: 'Advanced Technician', color: C.yl },
          trainer: { label: 'Tech Support Trainer', color: C.pu },
        };
        const roleOrder = ['directorCX', 'supervisor', 'advTech', 'trainer'];
        const sorted = [...specializedAgents].sort((a, b) => {
          const ri = (r) => roleOrder.indexOf(r.specializedRole);
          if (ri(a) !== ri(b)) return ri(a) - ri(b);
          return a.name.localeCompare(b.name);
        });
        const selSpec = specializedAgents.find((a) => a.id === selectedId);
        return /*#__PURE__*/ React.createElement(
          'div',
          null,
          renderLeaders(),
          showAddSpec &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.su,
                  border: '1px solid ' + C.pu,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { fontFamily: MO, fontSize: 10, color: C.pu, letterSpacing: 2, marginBottom: 10 },
                },
                'ADD SPECIALIZED ROLE'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
                /*#__PURE__*/ React.createElement('input', {
                  autoFocus: true,
                  value: newSpecName,
                  onChange: (e) => setNewSpecName(e.target.value),
                  onKeyDown: (e) => e.key === 'Enter' && saveNewSpec(),
                  placeholder: 'Full name\u2026',
                  style: { ...inpS, flex: '2 1 160px' },
                }),
                /*#__PURE__*/ React.createElement(
                  'select',
                  {
                    value: newSpecRole,
                    onChange: (e) => setNewSpecRole(e.target.value),
                    style: { ...inpS, flex: '1 1 160px' },
                  },
                  /*#__PURE__*/ React.createElement(
                    'option',
                    { value: 'directorCX' },
                    'Director of Customer Experience'
                  ),
                  /*#__PURE__*/ React.createElement('option', { value: 'supervisor' }, 'Supervisor'),
                  /*#__PURE__*/ React.createElement('option', { value: 'advTech' }, 'Advanced Technician'),
                  /*#__PURE__*/ React.createElement('option', { value: 'trainer' }, 'Tech Support Trainer')
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 120px' } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'SHIFT START'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'time',
                    value: newSpecShiftStart,
                    onChange: (e) => setNewSpecShiftStart(e.target.value),
                    style: { ...inpS, colorScheme: 'dark' },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 3, flex: '1 1 120px' } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'SHIFT END'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'time',
                    value: newSpecShiftEnd,
                    onChange: (e) => setNewSpecShiftEnd(e.target.value),
                    style: { ...inpS, colorScheme: 'dark' },
                  })
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: newSpecDisc,
                  onChange: (e) => setNewSpecDisc(e.target.value),
                  placeholder: 'DISC profile\u2026',
                  style: { ...inpS, flex: '1 1 100px' },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: saveNewSpec, disabled: !newSpecName.trim() },
                  '+ Add'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: () => {
                      setShowAddSpec(false);
                      setNewSpecName('');
                      setNewSpecRole('supervisor');
                      setNewSpecShiftStart('');
                      setNewSpecShiftEnd('');
                      setNewSpecDisc('');
                    },
                  },
                  'Cancel'
                )
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              OBtn,
              {
                onClick: () => {
                  setShowAddSpec((v) => !v);
                  setSelectedId(null);
                },
                style: { fontSize: 10, padding: '3px 10px' },
              },
              showAddSpec ? '✕ Cancel' : '+ Add Role'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 0, alignItems: 'flex-start', minHeight: 400 } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  width: 220,
                  flexShrink: 0,
                  background: C.su,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  overflowY: 'auto',
                  maxHeight: 'calc(100vh - 220px)',
                  marginRight: 12,
                },
              },
              sorted.length === 0
                ? /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        color: C.mu,
                        padding: '20px 12px',
                        textAlign: 'center',
                      },
                    },
                    'No specialized agents.'
                  )
                : sorted.map((a) => {
                    const meta = ROLE_META[a.specializedRole] || { label: a.specializedRole, color: C.mu };
                    const isSel = selectedId === a.id;
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: a.id,
                        onClick: () => setSelectedId(isSel ? null : a.id),
                        style: {
                          padding: '9px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid ' + C.bo,
                          background: isSel ? C.ca : 'transparent',
                          borderLeft: `3px solid ${isSel ? meta.color : 'transparent'}`,
                          transition: 'all .1s',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 12,
                            fontWeight: 'bold',
                            color: isSel ? C.tx : C.mu,
                            marginBottom: 2,
                          },
                        },
                        a.name
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '1px 5px',
                            borderRadius: 3,
                            border: `1px solid ${meta.color}44`,
                            color: meta.color,
                            background: meta.color + '11',
                          },
                        },
                        meta.label
                      ),
                      a.title &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.mu,
                              marginTop: 3,
                              fontStyle: 'italic',
                            },
                          },
                          a.title
                        )
                    );
                  })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              !selSpec
                ? /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        background: C.su,
                        border: '1px dashed ' + C.bo,
                        borderRadius: 8,
                        padding: '40px 20px',
                        textAlign: 'center',
                        fontFamily: MO,
                        fontSize: 12,
                        color: C.mu,
                      },
                    },
                    'Select a person to view details.'
                  )
                : (() => {
                    const meta = ROLE_META[selSpec.specializedRole] || {
                      label: selSpec.specializedRole,
                      color: C.mu,
                    };
                    const shiftInfo = null; // shift is free-text
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          background: C.su,
                          border: `1px solid ${meta.color}44`,
                          borderRadius: 8,
                          padding: 16,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            marginBottom: 14,
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 16,
                                fontWeight: 'bold',
                                color: C.tx,
                                marginBottom: 4,
                              },
                            },
                            selSpec.name
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '2px 8px',
                                borderRadius: 4,
                                border: `1px solid ${meta.color}66`,
                                color: meta.color,
                                background: meta.color + '18',
                              },
                            },
                            meta.label
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            value: selSpec.title || '',
                            onChange: (e) => onUpdateAgent({ ...selSpec, title: e.target.value }),
                            placeholder: 'Add title (e.g. Director of Customer Experience)\u2026',
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              color: C.tx,
                              background: 'transparent',
                              border: 'none',
                              borderBottom: `1px dashed ${C.bo}`,
                              outline: 'none',
                              padding: '4px 0',
                              marginTop: 8,
                              display: 'block',
                              width: 260,
                              maxWidth: '100%',
                            },
                          }),
                          selSpec.specializedRole === 'supervisor' &&
                            /*#__PURE__*/ React.createElement(SupervisorColorControl, {
                              current: selSpec.teamColor || selSpec.team,
                              onApply: function (c) {
                                applySupervisorColor(selSpec, c);
                              },
                            })
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              gap: 4,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                setInactiveModalTarget({ id: selSpec.id, name: selSpec.name });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '4px 10px',
                                borderRadius: 5,
                                border: '1px solid ' + C.rd,
                                background: C.rd + '18',
                                color: C.rd,
                                cursor: 'pointer',
                              },
                            },
                            'Set Inactive'
                          ),
                          selSpec.scheduledInactiveDate &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 9, color: C.yl } },
                                'Inactive on ' + selSpec.scheduledInactiveDate,
                                selSpec.transferSupervisorTo
                                  ? ' -> ' +
                                      selSpec.transferSupervisorTo +
                                      ' (' +
                                      selSpec.transferTeamDate +
                                      ')'
                                  : ''
                              ),
                              /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  onClick: function () {
                                    onUpdateAgent({
                                      ...selSpec,
                                      scheduledInactiveDate: null,
                                      transferSupervisorTo: null,
                                      transferTeamDate: null,
                                    });
                                  },
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    background: C.rd + '22',
                                    border: '1px solid ' + C.rd + '44',
                                    borderRadius: 3,
                                    color: C.rd,
                                    cursor: 'pointer',
                                    padding: '1px 6px',
                                  },
                                },
                                'Cancel'
                              )
                            )
                        )
                      ),
                      /*#__PURE__*/ React.createElement(AgentDetail, {
                        key: selSpec.id,
                        hire: selSpec,
                        onUpdate: (updated) =>
                          onUpdateAgent(
                            sanitizeAgent({ ...updated, specializedRole: selSpec.specializedRole })
                          ),
                        hideSnapshot: true,
                        isSpecialized: true,
                        supervisorList: agents
                          .filter(
                            (a) =>
                              (a.specializedRole === 'supervisor' || a.specializedRole === 'directorCX') &&
                              a.status !== 'inactive'
                          )
                          .map((a) => a.name)
                          .sort(),
                        supervisorAgents: agents.filter(
                          (a) =>
                            (a.specializedRole === 'supervisor' || a.specializedRole === 'directorCX') &&
                            a.status !== 'inactive'
                        ),
                      })
                    );
                  })()
            )
          )
        );
      })(),
    deptTab === 'seating' &&
      /*#__PURE__*/ React.createElement(SeatingChart, { agents, onUpdateAgent, departmentName }),
    deptTab === 'schedule' &&
      /*#__PURE__*/ React.createElement(CoverageGrid, {
        agents: coverageRoster?undefined:agents.filter(a=>!a.specializedRole),
        rosterForDate:coverageRoster,
        date: date,
        onQueueUpdate: setLunchQueue,
      }),
    deptTab === 'queues' &&
      /*#__PURE__*/ React.createElement(ActiveQueueGrid, { agents: coverageRoster?coverageRoster(date):agents.filter(a=>!a.specializedRole), date: date }),
    showProducts && deptTab === 'inventory' && /*#__PURE__*/ React.createElement(InventoryTab, null),
    deptTab === 'inactive' &&
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        inactiveAgents.length === 0
          ? /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 10,
                  padding: '40px 20px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                },
              },
              'No inactive agents.'
            )
          : /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    flexShrink: 0,
                    width: 180,
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 8,
                    overflow: 'hidden',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 8,
                      color: C.mu,
                      letterSpacing: 2,
                      padding: '8px 12px',
                      borderBottom: '1px solid ' + C.bo,
                      background: C.ca,
                    },
                  },
                  'INACTIVE \xB7 ',
                  inactiveAgents.length
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column' } },
                  [...inactiveAgents]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((a) => {
                      const isSel = selectedInactive === a.id;
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          key: a.id,
                          onClick: () => setSelectedInactive(isSel ? null : a.id),
                          style: {
                            padding: '9px 12px',
                            cursor: 'pointer',
                            borderBottom: '1px solid ' + C.bo,
                            background: isSel ? C.bo : 'transparent',
                            borderLeft: `3px solid ${isSel ? C.mu : 'transparent'}`,
                            transition: 'all .15s',
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              fontWeight: 'bold',
                              color: isSel ? C.tx : C.mu,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            },
                          },
                          a.name
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.mu,
                              marginTop: 2,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            },
                          },
                          a.supervisor || 'No supervisor'
                        )
                      );
                    })
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1, minWidth: 0 } },
                !selectedInactive
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          background: C.ca,
                          border: '1px dashed ' + C.bo,
                          borderRadius: 8,
                          padding: '40px 20px',
                          textAlign: 'center',
                          fontFamily: MO,
                          fontSize: 12,
                          color: C.mu,
                        },
                      },
                      'Select an agent from the list to view details.'
                    )
                  : (() => {
                      const a = inactiveAgents.find((x) => x.id === selectedInactive);
                      if (!a) return null;
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        null,
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 13,
                                fontWeight: 'bold',
                                color: C.mu,
                                flex: 1,
                              },
                            },
                            a.name
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                onReactivateAgent(a.id);
                                setSelectedInactive(null);
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                padding: '6px 14px',
                                borderRadius: 6,
                                border: '1px solid ' + C.gr,
                                background: C.gr + '22',
                                color: C.gr,
                                cursor: 'pointer',
                                fontWeight: 'bold',
                              },
                            },
                            '\u21BA Reactivate'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                if (window.confirm('Permanently delete all data for ' + a.name + '?')) {
                                  onDeleteAgent(a.id);
                                  setSelectedInactive(null);
                                }
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                padding: '6px 14px',
                                borderRadius: 6,
                                border: '1px solid ' + C.rd + '66',
                                background: C.rd + '11',
                                color: C.rd,
                                cursor: 'pointer',
                              },
                            },
                            '\u2715 Delete'
                          )
                        ),
                        /*#__PURE__*/ React.createElement(AgentDetail, {
                          hire: a,
                          onUpdate: (updated) => onUpdateAgent(updated),
                          onGraduate: () => {},
                          hideSnapshot: true,
                        })
                      );
                    })()
              )
            )
      )
  );
}

// ── Projects sub-components ───────────────────────────────────────────────────
