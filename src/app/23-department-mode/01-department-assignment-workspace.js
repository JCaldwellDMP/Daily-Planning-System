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
