// ── Section 26: Department: Seating ──
// Shows private floor-plan imagery and manages seating assignments, seat roles, and positions. FolderIO
// loads the image.

/**
 * AssignSeatsModal — drag-and-drop seat assignment modal.
 * Displays the seating chart grid and an unassigned agent list;
 * agents can be dragged to seats or swapped between seats.
 * @param {Object[]} seats - Array of seat definition objects.
 * @param {Object} seatMap - Map of {seatId: agent} current assignments.
 * @param {Object[]} allAgents - Full agent roster.
 * @param {Function} onSave - Persist the updated seat assignments.
 * @param {Function} onClose - Modal close handler.
 */
function AssignSeatsModal({ seats, seatMap, allAgents, seatLabel, onSave, onSaveBatch, onClose }) {
  // Build initial draft: {seatId: agentId string | ''}
  var initDraft = function () {
    var d = {};
    seats.forEach(function (s) {
      var id = s[0];
      var ag = seatMap[id];
      d[id] = ag ? String(ag.id) : '';
    });
    return d;
  };
  var [draft, setDraft] = React.useState(initDraft);
  var setSlot = function (seatId, agentId) {
    setDraft(function (prev) {
      var next = { ...prev }; // If this agent is assigned somewhere else, clear that slot
      if (agentId) {
        Object.keys(next).forEach(function (sid) {
          if (sid !== seatId && next[sid] === agentId) next[sid] = '';
        });
      }
      next[seatId] = agentId;
      return next;
    });
  };
  var handleSave = function () {
    const changes = [];
    allAgents.forEach(function (agent) {
      var newSeatId = null;
      Object.keys(draft).forEach(function (sid) {
        if (draft[sid] === String(agent.id)) newSeatId = sid;
      });
      var oldSeatId = agent.seatId || null;
      if (newSeatId === oldSeatId) return;
      if (onSaveBatch) changes.push({ id: agent.id, seatId: newSeatId || '' });
      else onSave({ ...agent, seatId: newSeatId });
    });
    if (changes.length) onSaveBatch(changes);
    onClose();
  }; // Group seats by prefix
  var groups = {};
  var groupOrder = [];
  seats.forEach(function (s) {
    var id = s[0];
    var prefix = onSaveBatch ? 'seats' : id.replace(/-\d+$/, '');
    if (!groups[prefix]) {
      groups[prefix] = [];
      groupOrder.push(prefix);
    }
    groups[prefix].push(id);
  });
  var GROUP_LABELS = {
    seats: 'Seats',
    adv: 'Advanced Tech',
    net: 'Networking',
    conf: 'Conference',
    quad: 'Quad',
    main: 'Main Floor',
    'inv': 'Inventory',
  };
  var MO2 = "'Courier New', Courier, monospace";
  var activeAgents = allAgents
    .filter(function (a) {
      return a.status === 'active' || a.status === 'trainee';
    })
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    }); // Count unassigned in draft
  var assignedIds = {};
  Object.keys(draft).forEach(function (sid) {
    if (draft[sid]) assignedIds[draft[sid]] = true;
  });
  var unassignedAgents = activeAgents.filter(function (a) {
    return !assignedIds[String(a.id)];
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,.8)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        overflowY: 'auto',
        padding: '20px 12px',
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: '#1c1f2b',
          border: '1px solid #252836',
          borderRadius: 12,
          padding: 24,
          width: 520,
          maxWidth: '100%',
          fontFamily: MO2,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 4,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontSize: 14, fontWeight: 'bold', color: '#e8ebf4' } },
          'Assign Seats'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '3px 10px',
              borderRadius: 4,
              border: '1px solid #252836',
              background: 'transparent',
              color: '#8b90a8',
              cursor: 'pointer',
            },
          },
          '\u2715'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: 11, color: '#8b90a8', marginBottom: 18 } },
        'Pick an agent for each seat. Assigning an agent to a new seat automatically clears their old one.'
      ),
      unassignedAgents.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: '#eab30811',
              border: '1px solid #eab30844',
              borderRadius: 6,
              padding: '8px 12px',
              marginBottom: 16,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO2, fontSize: 9, color: '#eab308', letterSpacing: 1, flexShrink: 0 } },
            'UNSEATED'
          ),
          unassignedAgents.map(function (a) {
            return /*#__PURE__*/ React.createElement(
              'span',
              { key: a.id, style: { fontFamily: MO2, fontSize: 10, color: '#eab308' } },
              a.name.split(' ')[0]
            );
          })
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { maxHeight: '55vh', overflowY: 'auto', marginBottom: 16 } },
        groupOrder.map(function (prefix) {
          var label = GROUP_LABELS[prefix] || prefix;
          return /*#__PURE__*/ React.createElement(
            'div',
            { key: prefix, style: { marginBottom: 16 } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO2,
                  fontSize: 9,
                  color: '#8b90a8',
                  letterSpacing: 2,
                  marginBottom: 6,
                  paddingBottom: 4,
                  borderBottom: '1px solid #252836',
                },
              },
              label.toUpperCase()
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              groups[prefix].map(function (seatId) {
                var val = draft[seatId] || '';
                var selStyle = {
                  fontFamily: MO2,
                  fontSize: 12,
                  background: '#111318',
                  border: '1px solid #252836',
                  borderRadius: 4,
                  padding: '5px 8px',
                  color: val ? '#e8ebf4' : '#52566a',
                  outline: 'none',
                  width: '100%',
                  cursor: 'pointer',
                };
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { key: seatId, style: { display: 'flex', alignItems: 'center', gap: 10 } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: { fontFamily: MO2, fontSize: 10, color: '#8b90a8', width: 72, flexShrink: 0 },
                    },
                    seatLabel(seatId)
                  ),
                  /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      'aria-label': 'Occupant for ' + seatLabel(seatId),
                      value: val,
                      onChange: function (e) {
                        setSlot(seatId, e.target.value);
                      },
                      style: selStyle,
                    },
                    /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014 Unassigned \u2014'),
                    activeAgents.map(function (a) {
                      return /*#__PURE__*/ React.createElement(
                        'option',
                        { key: a.id, value: String(a.id) },
                        a.name
                      );
                    })
                  ),
                  val &&
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function () {
                          setSlot(seatId, '');
                        },
                        style: {
                          fontFamily: MO2,
                          fontSize: 10,
                          padding: '4px 8px',
                          borderRadius: 4,
                          border: '1px solid #ef444444',
                          background: 'transparent',
                          color: '#ef4444',
                          cursor: 'pointer',
                          flexShrink: 0,
                        },
                        title: 'Clear seat',
                      },
                      '\u2715'
                    )
                );
              })
            )
          );
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '7px 14px',
              borderRadius: 5,
              border: '1px solid #252836',
              background: 'transparent',
              color: '#8b90a8',
              cursor: 'pointer',
            },
          },
          'Cancel'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: handleSave,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '7px 20px',
              borderRadius: 5,
              border: 'none',
              background: '#22c55e',
              color: '#000',
              cursor: 'pointer',
              fontWeight: 'bold',
            },
          },
          'Save Assignments'
        )
      )
    )
  );
}

const CONFIGURABLE_SEAT_ROLES = {
  supervisor: { label: 'Open Supervisor Seat', color: '#ef4444' },
  'adv-tech': { label: 'Open Advanced Technician Seat', color: '#ef4444' },
  trainer: { label: 'Open Trainer Seat', color: '#ef4444' },
};

/** Default positions also lay out desks saved by the previous department seating list. */
function defaultDepartmentSeatPosition(index) {
  return { x: 16 + (index % 18) * 60, y: 16 + (Math.floor(index / 18) % 9) * 52 };
}

/** Keeps the original PDF available for download from this department's seating toolbar. */
function SeatingReference({ departmentId }) {
  const h = React.createElement;
  const picker = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let current = true;
    FolderIO.readSeatingReference(departmentId)
      .then((pdf) => { if (current) setFile(pdf); })
      .catch((cause) => { if (current) setError(folderErrText(cause)); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [departmentId]);
  const save = async (event) => {
    const pdf = event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!pdf || busy) return;
    setError('');
    setBusy(true);
    try {
      setFile(await FolderIO.saveSeatingReference(departmentId, pdf));
    } catch (cause) {
      setError(folderErrText(cause));
    } finally {
      setBusy(false);
    }
  };
  return h(React.Fragment, null,
    h('input', { type: 'file', accept: '.pdf,application/pdf', hidden: true, ref: picker, onChange: save }),
    h('button', { type: 'button', style: snapshotButtonStyle, disabled: busy,
      onClick: () => picker.current?.click() }, file ? 'Replace PDF Reference' : 'Add PDF Reference'),
    file && h('button', { type: 'button', style: snapshotButtonStyle,
      onClick: () => downloadBlob(file, departmentId + '-seating-reference.pdf') }, 'Download PDF Reference'),
    error && h('span', { role: 'status', style: { color: C.yl, fontSize: 11 } }, error));
}

/**
 * SeatingChart — interactive department seating chart component.
 * Renders the full seat grid with agent name chips color-coded by team.
 * Launches AssignSeatsModal for drag-and-drop reassignment.
 * @param {Object[]} agents - Full active agent roster.
 * @param {Function} onUpdateAgent - Persist seatId changes to an agent.
 */
function SeatingChart({ agents, onUpdateAgent, departmentName, department, onChangeSeats,
  onSeatAssignments, onRenamePerson }) {
  const departmentId = department?.id || TECH_SUPPORT_ID;
  const departmentSeats = department?.seats || [];
  const seatNames = new Map(departmentSeats.map(({ id, name }) => [id, name]));
  const seatLabel = (id) => seatNames.get(id) || id;
  const [floorPlan, setFloorPlan] = useState(null);
  const [floorPlanError, setFloorPlanError] = useState('');
  const [floorPlanRevision, setFloorPlanRevision] = useState(0);
  const [savingFloorPlan, setSavingFloorPlan] = useState(false);
  const floorPlanPicker = useRef(null);
  useEffect(() => {
    let current = true;
    setFloorPlan(null);
    setFloorPlanError('');
    FolderIO.readFloorPlan(departmentId)
      .then((image) => {
        if (current) setFloorPlan(image);
      })
      .catch((error) => {
        if (current) setFloorPlanError(folderErrText(error));
      });
    return () => {
      current = false;
    };
  }, [departmentId, floorPlanRevision]);
  const importFloorPlan = async (event) => {
    const file = event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!file || savingFloorPlan) return;
    setFloorPlanError('');
    setSavingFloorPlan(true);
    try {
      await FolderIO.saveFloorPlan(departmentId, file);
      setFloorPlanRevision((revision) => revision + 1);
    } catch (error) {
      setFloorPlanError(folderErrText(error));
    } finally {
      setSavingFloorPlan(false);
    }
  };
  const floorPlanNotice =
    floorPlanError &&
    React.createElement(
      'div',
      {
        role: 'status',
        style: { padding: 10, color: C.yl, fontFamily: MO, fontSize: 11 },
      },
      floorPlanError,
      ' ',
      React.createElement(
        OBtn,
        {
          onClick: () => setFloorPlanRevision((revision) => revision + 1),
        },
        'Reload image'
      )
    );
  const [dragId, setDragId] = useState(null);
  const [dragSource, setDragSource] = useState(null);
  const [dropHover, setDropHover] = useState(null);
  const [editSeat, setEditSeat] = useState(null);
  const [editName, setEditName] = useState('');

  // ── Calibration mode state ─────────────────────────────────────────────────
  const [calibMode, setCalibMode] = useState(false);
  const [showAssignSeats, setShowAssignSeats] = useState(false);
  const [showPrintView, setShowPrintView] = useState(false);
  const [selCalib, setSelCalib] = useState(null); // selected seatId in calib panel
  const [calibDrag, setCalibDrag] = useState(null); // {seatId, offX, offY}
  const [copied, setCopied] = useState(false);
  const [deletedSeats, setDeletedSeats] = useState(() => {
    if (department) return new Set();
    try {
      return new Set(JSON.parse(store.getItem('dps-deleted-seats') || '[]'));
    } catch (e) {
      return new Set();
    }
  });
  const [addedSeats, setAddedSeats] = useState(() => {
    if (department) return [];
    try {
      return JSON.parse(store.getItem('dps-added-seats') || '[]');
    } catch (e) {
      return [];
    }
  });
  const [newSeatId, setNewSeatId] = useState('');
  const floorRef = useRef(null);
  const [legacyRoles, setLegacyRoles] = useState(() => {
    if (department) return {};
    try {
      const s = store.getItem('dps-seat-roles');
      if (s) return JSON.parse(s);
    } catch (e) {}
    return JSON.parse(JSON.stringify(SEAT_ROLES));
  });
  const seatRoles = department
    ? Object.fromEntries(departmentSeats.filter(({ role }) => role)
      .map(({ id, role }) => [id, CONFIGURABLE_SEAT_ROLES[role]]))
    : legacyRoles;
  const updateSeatRole = (id, roleKey) => {
    if (department) {
      onChangeSeats((seats) => seats.map((seat) => seat.id === id ? { ...seat, role: roleKey || '' } : seat));
      return;
    }
    setLegacyRoles((prev) => {
      const next = { ...prev };
      if (!roleKey) {
        delete next[id];
      } else {
        next[id] = CONFIGURABLE_SEAT_ROLES[roleKey];
      }
      try {
        store.setItem('dps-seat-roles', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }; // [seatId, tx, ty, fixed?] -- tile top-left in 1120x540 container
  const SEATS_INIT = [
    ['adv-1', 14, 375],
    ['adv-2', 74, 375],
    ['adv-3', 14, 435],
    ['adv-4', 74, 435],
    ['net-1', 252, 375],
    ['net-2', 310, 375],
    ['net-3', 368, 375],
    ['net-4', 438, 375],
    ['inv-1', 438, 285],
    ['conf-1', 558, 272],
    ['conf-2', 616, 272],
    ['conf-3', 674, 272],
    ['conf-4', 558, 344],
    ['conf-5', 616, 344],
    ['conf-6', 674, 344],
    ['conf-7', 736, 344],
    ['quad-1', 964, 330],
    ['quad-2', 1022, 330],
    ['quad-3', 964, 390],
    ['quad-4', 1022, 390],
    ['main-01', 16, 470],
    ['main-02', 75, 470],
    ['main-03', 134, 470],
    ['main-04', 193, 470],
    ['main-05', 252, 470],
    ['main-06', 311, 470],
    ['main-07', 370, 470],
    ['main-08', 429, 470],
    ['main-09', 488, 470],
    ['main-10', 547, 470],
    ['main-11', 606, 470],
    ['main-12', 665, 470],
    ['main-13', 724, 470],
    ['main-14', 783, 470],
    ['main-15', 842, 470],
    ['main-16', 901, 470],
    ['main-17', 960, 470],
    ['main-18', 1019, 470],
  ];
  const [legacyPositions, setSeatPos] = useState(() => {
    const m = {};
    if (department) return m;
    SEATS_INIT.forEach(([id, x, y, fx]) => {
      m[id] = { x, y, fixed: !!fx };
    });
    try {
      const saved = JSON.parse(store.getItem('dps-seat-pos') || '{}');
      Object.keys(saved).forEach((id) => {
        m[id] = { ...m[id], ...saved[id] };
      });
    } catch (e) {}
    return m;
  });
  const seatPos = department ? Object.fromEntries(departmentSeats.map(({ id, x, y }, index) => {
    const initial = defaultDepartmentSeatPosition(index);
    return [id, { x: x ?? initial.x, y: y ?? initial.y }];
  })) : legacyPositions;
  const saveSeatPos = (pos) => {
    try {
      store.setItem('dps-seat-pos', JSON.stringify(pos));
    } catch (e) {}
  };
  const seatDefinitions = department ? departmentSeats.map(({ id }) => [id])
    : [...SEATS_INIT.filter(([id]) => !deletedSeats.has(id)), ...addedSeats];
  const SEATS = seatDefinitions.map(
    ([id, , , fx]) => [id, nz((seatPos[id] || {}).x, 0), nz((seatPos[id] || {}).y, 0), fx]
  );
  const updatePos = (id, x, y) => {
    if (department) {
      const position = { x: Math.min(1064, Math.max(0, Math.round(x))),
        y: Math.min(492, Math.max(0, Math.round(y))) };
      onChangeSeats((seats) => seats.map((seat, index) => seat.id === id
        ? { ...defaultDepartmentSeatPosition(index), ...seat, ...position } : seat));
      return;
    }
    setSeatPos((p) => {
      const n = { ...p, [id]: { ...p[id], x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) } };
      saveSeatPos(n);
      return n;
    });
  };
  const nudge = (id, dx, dy) => {
    if (department) {
      const { x, y } = seatPos[id];
      updatePos(id, x + dx, y + dy);
      return;
    }
    setSeatPos((p) => {
      const n = {
        ...p,
        [id]: {
          ...p[id],
          x: Math.max(0, ((p[id] || {}).x || 0) + dx),
          y: Math.max(0, ((p[id] || {}).y || 0) + dy),
        },
      };
      saveSeatPos(n);
      return n;
    });
  };
  const deleteSeat = (id) => {
    if (selCalib === id) setSelCalib(null);
    if (department) {
      // Keep the positions of older desks stable when the list order changes.
      onChangeSeats((seats) => seats.map((seat, index) => ({ ...defaultDepartmentSeatPosition(index), ...seat }))
        .filter((seat) => seat.id !== id));
      onSeatAssignments([], id);
      return;
    }
    setDeletedSeats((prev) => {
      const n = new Set(prev);
      n.add(id);
      try {
        store.setItem('dps-deleted-seats', JSON.stringify([...n]));
      } catch (e) {}
      return n;
    });
  };
  const seatName = newSeatId.trim();
  const duplicateSeatName = departmentSeats.some(({ name }) => departmentNameKey(name) === departmentNameKey(seatName));
  const addSeat = () => {
    if (department) {
      if (!seatName || duplicateSeatName) return;
      const id = 'seat-' + nid();
      onChangeSeats((seats) => [...seats, { id, name: seatName, ...defaultDepartmentSeatPosition(seats.length) }]);
      setNewSeatId('');
      setSelCalib(id);
      return;
    }
    const sid = newSeatId.trim().replace(/\s+/g, '-').toLowerCase();
    if (!sid || [...SEATS_INIT.map((s) => s[0]), ...addedSeats.map((s) => s[0])].includes(sid)) return;
    const entry = [sid, 500, 200];
    const next = [...addedSeats, entry];
    setAddedSeats(next);
    setSeatPos((p) => {
      const n = { ...p, [sid]: { x: 500, y: 200, fixed: false } };
      saveSeatPos(n);
      return n;
    });
    try {
      store.setItem('dps-added-seats', JSON.stringify(next));
    } catch (e) {}
    setNewSeatId('');
    setSelCalib(sid);
  };
  const copyArray = () => {
    const lines = SEATS.map(([id, x, y, fx]) => `  ['${id}', ${x}, ${y}${fx ? ', true' : ''}],`).join('\n');
    const out = `const SEATS = [\n${lines}\n];`;
    navigator.clipboard.writeText(out).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }; // Mouse handlers for calib drag
  const onFloorMouseMove = (e) => {
    if (!calibDrag) return;
    const rect = floorRef.current.getBoundingClientRect();
    const nx = e.clientX - rect.left - calibDrag.offX;
    const ny = e.clientY - rect.top - calibDrag.offY;
    updatePos(calibDrag.seatId, nx, ny);
  };
  const onFloorMouseUp = () => setCalibDrag(null);
  const FW = 1120,
    FH = 540;
  const activeAgents = agents.filter((a) => a.status !== 'inactive');
  const directors = getDirectors(activeAgents);
  const seatMap = Object.create(null);
  activeAgents
    .filter((a) => a.seatId)
    .forEach((a) => {
      seatMap[a.seatId] = a;
    });
  const unseated = activeAgents.filter((agent) => !agent.seatId);
  const agentColor = (a) => {
    if (!a) return null;
    if (isLeadershipAgent(a, directors) || a.departmentLeader) return '#eab308';
    const tc = supervisorColor(a.supervisor);
    return teamHex(tc) || C.mu;
  };
  const assignSeat = (agentId, toSeatId) => {
    const fromAgent = activeAgents.find((a) => a.id === agentId);
    if (!fromAgent) return;
    const toAgent = seatMap[toSeatId];
    if (department) {
      if (toAgent?.id === fromAgent.id) return;
      const changes = [{ id: fromAgent.id, seatId: toSeatId }];
      if (toAgent) changes.push({ id: toAgent.id, seatId: fromAgent.seatId || '' });
      onSeatAssignments(changes);
      return;
    }
    if (isDirector(toAgent)) return;
    if (toAgent) onUpdateAgent({ ...toAgent, seatId: fromAgent.seatId || null });
    onUpdateAgent({ ...fromAgent, seatId: toSeatId });
  };
  const unassignSeat = (agentId) => {
    const ag = activeAgents.find((a) => a.id === agentId);
    if (!ag || isDirector(ag)) return;
    if (department) onSeatAssignments([{ id: ag.id, seatId: '' }]);
    else onUpdateAgent({ ...ag, seatId: null });
  };
  const saveEdit = () => {
    if (!editSeat) return;
    const ag = seatMap[editSeat];
    if (ag && editName.trim()) {
      if (department) onRenamePerson(ag.id, editName.trim());
      else onUpdateAgent({ ...ag, name: editName.trim() });
    }
    setEditSeat(null);
  };
  const supColors = Array.from(
    new Set(
      activeAgents.filter((a) => !a.departmentLeader && !isLeadershipAgent(a, directors) && a.supervisor)
        .map((a) => a.supervisor)
    )
  )
    .sort()
    .map((n) => [n, teamHex(supervisorColor(n)) || C.mu]);
  const startSeatDrag = (event, agent, source) => {
    event.dataTransfer.setData('application/x-dps-seat', 'move');
    event.dataTransfer.effectAllowed = 'move';
    setDragId(agent.id);
    setDragSource(source);
  };

    // ── Panel tile (unassigned list) ───────────────────────────────────────────
  const renderUnseatedTile = (agent) => {
    const col = agentColor(agent);
    const parts = agent.name.split(' ');
    const initials = parts.map((w) => w[0]).join('');
    const last = parts.length > 1 ? parts[parts.length - 1].slice(0, 8) : agent.name.slice(0, 8);
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        key: agent.id,
        draggable: true,
        onDragStart: (event) => startSeatDrag(event, agent, 'panel'),
        onDragEnd: () => {
          setDragId(null);
          setDragSource(null);
        },
        title: agent.name,
        style: {
          width: 52,
          height: 44,
          borderRadius: 4,
          border: '2px solid ' + col,
          background: col + '2a',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'grab',
          fontFamily: MO,
          textAlign: 'center',
          lineHeight: 1.2,
          userSelect: 'none',
          opacity: dragId === agent.id ? 0.4 : 1,
          transition: 'opacity .15s',
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontSize: 9, fontWeight: 'bold', color: col } },
        initials
      ),
      /*#__PURE__*/ React.createElement('span', { style: { fontSize: 7, color: col } }, last)
    );
  };

  // ── Normal floor seat tile ─────────────────────────────────────────────────
  const renderSeatTile = (seatId, x, y, fixed) => {
    const agent = seatMap[seatId];
    const col = agentColor(agent) || '#ccc';
    const isFixed = fixed || isDirector(agent);
    const isHover = dropHover === seatId;
    const parts = agent ? agent.name.split(' ') : [];
    const initials = parts.map((w) => w[0]).join('');
    const last =
      parts.length > 1 ? parts[parts.length - 1].slice(0, 8) : agent ? agent.name.slice(0, 8) : '';
    const role = !agent ? seatRoles[seatId] : null;
    const emptyBg = isHover ? '#e8ffe8' : '#f5f5f5';
    const emptyBd = isHover ? '#4ade80' : role ? role.color : '#ddd';
    const h6 = (col || '#888').replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3');
    const lum =
      (0.299 * parseInt(h6.slice(0, 2), 16)) / 255 +
      (0.587 * parseInt(h6.slice(2, 4), 16)) / 255 +
      (0.114 * parseInt(h6.slice(4, 6), 16)) / 255;
    const txtCol = lum > 0.5 ? '#1a1a1a' : '#ffffff';
    const txtShadow = lum > 0.5 ? 'none' : '0 1px 2px rgba(0,0,0,0.6)';
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        key: seatId,
        draggable: !isFixed && !!agent,
        onDragStart: (event) => {
          if (!isFixed && agent) startSeatDrag(event, agent, 'floor');
        },
        onDragEnd: () => {
          setDragId(null);
          setDragSource(null);
          setDropHover(null);
        },
        onDragOver: (e) => {
          if (!isFixed) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setDropHover(seatId);
          }
        },
        onDragLeave: () => setDropHover(null),
        onDrop: (e) => {
          e.preventDefault();
          setDropHover(null);
          if (dragId && !isFixed) assignSeat(dragId, seatId);
          setDragId(null);
        },
        onDoubleClick: () => {
          if (agent) {
            setEditSeat(seatId);
            setEditName(agent.name);
          }
        },
        title: department
          ? seatLabel(seatId) + ' · ' + (agent?.name || role?.label || 'Open')
          : agent?.name || role?.label || 'Open',
        style: {
          position: 'absolute',
          left: x,
          top: y,
          width: 52,
          height: 44,
          borderRadius: 4,
          border: '2px solid ' + (agent ? col : emptyBd),
          background: agent ? col : emptyBg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: isFixed ? 'default' : agent ? 'grab' : 'default',
          fontFamily: MO,
          textAlign: 'center',
          lineHeight: 1.2,
          userSelect: 'none',
          transition: 'all .12s',
          opacity: dragId === (agent || {}).id ? 0.35 : 1,
          boxSizing: 'border-box',
          zIndex: 2,
        },
      },
      agent
        ? /*#__PURE__*/ React.createElement(
            React.Fragment,
            null,
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontSize: 9, fontWeight: 'bold', color: txtCol, textShadow: txtShadow } },
              initials
            ),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontSize: 7, color: txtCol, opacity: 0.85, textShadow: txtShadow } },
              last
            )
          )
        : /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontSize: 6,
                color: isHover ? '#15803d' : role ? role.color : department ? '#495164' : '#bbb',
                lineHeight: 1.3,
                padding: '0 3px',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: department && !role ? 'nowrap' : undefined,
              },
            },
            role?.label || (department ? seatLabel(seatId) : 'Open')
          )
    );
  };

  // ── Calibration seat tile ──────────────────────────────────────────────────
  const renderCalibTile = (seatId, x, y) => {
    const agent = seatMap[seatId];
    const isSel = selCalib === seatId;
    const isDragging = (calibDrag || {}).seatId === seatId;
    const parts = agent ? agent.name.split(' ') : [];
    const initials = parts.map((w) => w[0]).join('');
    const last =
      parts.length > 1 ? parts[parts.length - 1].slice(0, 6) : agent ? agent.name.slice(0, 6) : '';
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        key: seatId,
        title: seatLabel(seatId),
        onMouseDown: (e) => {
          e.stopPropagation();
          setSelCalib(seatId);
          const rect = floorRef.current.getBoundingClientRect();
          setCalibDrag({ seatId, offX: e.clientX - rect.left - x, offY: e.clientY - rect.top - y });
        },
        style: {
          position: 'absolute',
          left: x,
          top: y,
          width: 52,
          height: 44,
          borderRadius: 4,
          zIndex: 10,
          border: `2px solid ${isSel ? C.or : '#f97316aa'}`,
          background: isDragging ? C.or + '44' : isSel ? C.or + '22' : '#1c1f2bcc',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'grab',
          userSelect: 'none',
          boxSizing: 'border-box',
          boxShadow: isSel ? `0 0 8px ${C.or}88` : 'none',
        },
      },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 7, fontWeight: 'bold', color: C.or, lineHeight: 1.1,
          maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
        seatLabel(seatId)
      ),
      agent &&
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 6, color: '#ccc', lineHeight: 1.1 } },
          initials,
          ' ',
          last
        ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 6, color: C.mu, lineHeight: 1 } },
        x,
        ',',
        y
      )
    );
  };

  // ── Selected seat calib editor ─────────────────────────────────────────────
  const selPos = selCalib ? seatPos[selCalib] : null;
  const inpNum = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '4px 6px',
    color: C.tx,
    outline: 'none',
    width: 64,
    textAlign: 'center',
  };
  const nudgeBtn = (label, dx, dy) =>
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onMouseDown: (e) => {
          e.preventDefault();
          nudge(selCalib, dx, dy);
        },
        style: {
          fontFamily: MO,
          fontSize: 10,
          width: 24,
          height: 24,
          borderRadius: 4,
          border: '1px solid ' + C.bo,
          background: C.ca,
          color: C.tx,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0,
          flexShrink: 0,
        },
      },
      label
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { 'aria-label': departmentName + ' seating', style: { padding: '12px', display: 'flex', flexDirection: 'column', gap: 8 } },
    showAssignSeats &&
      /*#__PURE__*/ React.createElement(AssignSeatsModal, {
        seats: SEATS,
        seatMap: seatMap,
        allAgents: activeAgents,
        seatLabel,
        onSaveBatch: onSeatAssignments,
        onSave: function (updated) {
          onUpdateAgent(updated);
        },
        onClose: function () {
          setShowAssignSeats(false);
        },
      }),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => {
            setCalibMode((p) => !p);
            setSelCalib(null);
            setCalibDrag(null);
          },
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '5px 14px',
            borderRadius: 6,
            cursor: 'pointer',
            border: `1px solid ${calibMode ? C.or : C.bo}`,
            background: calibMode ? C.or + '22' : C.ca,
            color: calibMode ? C.or : C.mu,
            fontWeight: 'bold',
            transition: 'all .15s',
          },
        },
        '\uD83D\uDD27 ',
        calibMode ? 'Exit Configure' : 'Configure Seats'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => setShowAssignSeats(true),
          disabled: !!department && !SEATS.length,
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '5px 14px',
            borderRadius: 6,
            cursor: 'pointer',
            border: '1px solid ' + C.bl + '66',
            background: C.bl + '11',
            color: C.bl,
            fontWeight: 'bold',
            transition: 'all .15s',
          },
        },
        '\uD83D\uDCCB Assign Seats'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => setShowPrintView(true),
          disabled: !floorPlan && (!department || !SEATS.length),
          title: !floorPlan && !department ? 'A private floor plan is required to print the seating chart.' : undefined,
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '5px 14px',
            borderRadius: 6,
            cursor: 'pointer',
            border: '1px solid ' + C.gr + '66',
            background: C.gr + '11',
            color: C.gr,
            fontWeight: 'bold',
            transition: 'all .15s',
          },
        },
        '\uD83D\uDDA8 Export Print View'
      ),
      React.createElement('input', {
        ref: floorPlanPicker, type: 'file', accept: '.png,image/png', hidden: true, onChange: importFloorPlan,
      }),
      React.createElement(
        'button',
        { type: 'button', style: snapshotButtonStyle, disabled: savingFloorPlan,
          onClick: () => floorPlanPicker.current?.click() },
        savingFloorPlan ? 'Saving floor plan…' : floorPlan ? 'Replace Floor Plan' : 'Add Floor Plan'
      ),
      React.createElement(SeatingReference, { key: departmentId, departmentId }),
      calibMode && !department &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: copyArray,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 14px',
              borderRadius: 6,
              cursor: 'pointer',
              border: `1px solid ${copied ? C.gr : C.bo}`,
              background: copied ? C.gr + '22' : C.ca,
              color: copied ? C.gr : C.tx,
              transition: 'all .15s',
            },
          },
          copied ? '✓ Copied!' : '📋 Copy SEATS Array'
        ),
      calibMode &&
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 9, color: C.or } },
          department ? 'Drag seats to position them or enter coordinates.'
            : 'Drag tiles to position \xB7 Select to fine-tune \xB7 Copy array when done'
        )
    ),
    floorPlanNotice,
    department && !floorPlan && !floorPlanError && React.createElement('div',
      { style: { color: C.mu, fontSize: 11 } },
      SEATS.length ? 'Add a private PNG to use as the chart background.'
        : 'Use Configure Seats to add desks. A private PNG background is optional.'),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 10, alignItems: 'flex-start', overflowX: 'auto' } },
      !calibMode
        ? /*#__PURE__*/ React.createElement(
            'div',
            {
              onDragOver: (e) => {
                e.preventDefault();
                if (dragSource === 'floor') e.dataTransfer.dropEffect = 'move';
              },
              onDrop: (e) => {
                e.preventDefault();
                if (dragId && dragSource === 'floor') unassignSeat(dragId);
                setDragId(null);
              },
              style: {
                flexShrink: 0,
                width: 128,
                minHeight: FH,
                background: C.su,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '8px 6px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                boxSizing: 'border-box',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 8,
                  color: C.mu,
                  letterSpacing: 1,
                  marginBottom: 4,
                  textAlign: 'center',
                },
              },
              'UNASSIGNED'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' } },
              unseated.length === 0
                ? /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        color: C.mu,
                        textAlign: 'center',
                        padding: '12px 4px',
                        width: '100%',
                      },
                    },
                    'All agents seated'
                  )
                : unseated.map(renderUnseatedTile)
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginTop: 'auto', paddingTop: 8, borderTop: '1px solid ' + C.bo } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 7, color: C.mu, marginBottom: 4 } },
                'SUPERVISOR KEY'
              ),
              supColors.map(([name, col]) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  { key: name, style: { display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 } },
                  /*#__PURE__*/ React.createElement('span', {
                    style: {
                      width: 8,
                      height: 8,
                      borderRadius: 2,
                      background: col,
                      flexShrink: 0,
                      display: 'inline-block',
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 7, color: C.tx, lineHeight: 1.2 } },
                    name.split(' ')[1]
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 } },
                /*#__PURE__*/ React.createElement('span', {
                  style: {
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: '#eab308',
                    flexShrink: 0,
                    display: 'inline-block',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 7, color: C.tx } },
                  'Leadership Team'
                )
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 7,
                  color: C.mu,
                  marginTop: 6,
                  lineHeight: 1.4,
                  textAlign: 'center',
                },
              },
              'Drag to seat',
              /*#__PURE__*/ React.createElement('br', null),
              'Drag back to unassign',
              /*#__PURE__*/ React.createElement('br', null),
              'Double-click to rename'
            )
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                flexShrink: 0,
                width: 200,
                minHeight: FH,
                background: C.su,
                border: `1px solid ${C.or}44`,
                borderRadius: 6,
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                boxSizing: 'border-box',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 8, color: C.or, letterSpacing: 1, marginBottom: 4 } },
              '\uD83D\uDD27 SEAT EDITOR'
            ),
            selCalib && selPos
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.ca,
                      border: `1px solid ${C.or}66`,
                      borderRadius: 6,
                      padding: 10,
                      marginBottom: 6,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.or,
                        fontWeight: 'bold',
                        marginBottom: 8,
                      },
                    },
                    seatLabel(selCalib)
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 8, color: C.mu, marginBottom: 4 } },
                      'X (left)'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                      nudgeBtn('−−', -10, 0),
                      nudgeBtn('−', -1, 0),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'number',
                        value: selPos.x,
                        'aria-label': 'Seat horizontal position',
                        onChange: (e) => updatePos(selCalib, parseInt(e.target.value) || 0, selPos.y),
                        style: inpNum,
                      }),
                      nudgeBtn('+', 1, 0),
                      nudgeBtn('++', 10, 0)
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 8, color: C.mu, marginBottom: 4 } },
                      'Y (top)'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                      nudgeBtn('−−', 0, -10),
                      nudgeBtn('−', 0, -1),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'number',
                        value: selPos.y,
                        'aria-label': 'Seat vertical position',
                        onChange: (e) => updatePos(selCalib, selPos.x, parseInt(e.target.value) || 0),
                        style: inpNum,
                      }),
                      nudgeBtn('+', 0, 1),
                      nudgeBtn('++', 0, 10)
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginTop: 10 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 8, color: C.mu, marginBottom: 4 } },
                      'SEAT ROLE'
                    ),
                    (() => {
                      const cur = seatRoles[selCalib];
                      const curKey = !cur
                        ? ''
                        : cur.label.includes('Supervisor')
                          ? 'supervisor'
                          : cur.label.includes('Trainer')
                            ? 'trainer'
                            : cur.label.includes('Advanced')
                              ? 'adv-tech'
                              : '';
                      return /*#__PURE__*/ React.createElement(
                        'select',
                        {
                          value: curKey,
                          onChange: (e) => updateSeatRole(selCalib, e.target.value || null),
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            background: C.ca,
                            border: '1px solid ' + C.bo,
                            borderRadius: 4,
                            padding: '4px 6px',
                            color: C.tx,
                            outline: 'none',
                            width: '100%',
                            cursor: 'pointer',
                          },
                        },
                        /*#__PURE__*/ React.createElement('option', { value: '' }, 'Agent (Standard)'),
                        /*#__PURE__*/ React.createElement('option', { value: 'supervisor' }, 'Supervisor'),
                        /*#__PURE__*/ React.createElement(
                          'option',
                          { value: 'adv-tech' },
                          'Advanced Technician'
                        ),
                        /*#__PURE__*/ React.createElement('option', { value: 'trainer' }, 'Trainer')
                      );
                    })(),
                    seatRoles[selCalib] &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 } },
                        /*#__PURE__*/ React.createElement('span', {
                          style: {
                            width: 8,
                            height: 8,
                            borderRadius: 2,
                            background: '#ef4444',
                            flexShrink: 0,
                            display: 'inline-block',
                          },
                        }),
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 7, color: '#ef4444' } },
                          seatRoles[selCalib].label
                        )
                      )
                  )
                )
              : /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      color: C.mu,
                      padding: '8px 4px',
                      textAlign: 'center',
                      lineHeight: 1.6,
                    },
                  },
                  'Click a seat tile',
                  /*#__PURE__*/ React.createElement('br', null),
                  'on the floor to',
                  /*#__PURE__*/ React.createElement('br', null),
                  'select & edit'
                ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 8, color: C.mu, letterSpacing: 1, marginBottom: 2 } },
              'ALL SEATS'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { overflowY: 'auto', flex: 1 } },
              SEATS.map(([id, x, y]) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: id,
                    onClick: () => setSelCalib(id),
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '3px 6px',
                      borderRadius: 4,
                      marginBottom: 2,
                      cursor: 'pointer',
                      background: selCalib === id ? C.or + '22' : 'transparent',
                      border: `1px solid ${selCalib === id ? C.or + '66' : 'transparent'}`,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: { fontFamily: MO, fontSize: 9, color: selCalib === id ? C.or : C.tx, flex: 1 },
                    },
                    seatLabel(id)
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 8, color: C.mu, marginRight: 4 } },
                    x,
                    ',',
                    y
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: (e) => {
                        e.stopPropagation();
                        if (window.confirm('Delete seat "' + seatLabel(id) + '"?')) deleteSeat(id);
                      },
                      'aria-label': 'Delete seat ' + seatLabel(id),
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid ' + C.rd + '44',
                        background: 'transparent',
                        color: C.rd,
                        cursor: 'pointer',
                        lineHeight: 1,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                )
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { borderTop: '1px solid ' + C.bo, paddingTop: 6, marginTop: 4 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 8, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
                'ADD SEAT'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4 } },
                /*#__PURE__*/ React.createElement('input', {
                  value: newSeatId,
                  'aria-label': department ? 'Seat name' : 'Seat ID',
                  maxLength: department ? 80 : undefined,
                  onChange: (e) => setNewSeatId(e.target.value),
                  onKeyDown: (e) => e.key === 'Enter' && addSeat(),
                  placeholder: department ? 'Name or number' : 'seat-id',
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    background: C.ca,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    padding: '3px 6px',
                    color: C.tx,
                    outline: 'none',
                    flex: 1,
                    minWidth: 0,
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: addSeat,
                    disabled: !!department && (!seatName || duplicateSeatName),
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '3px 8px',
                      borderRadius: 4,
                      border: '1px solid ' + C.gr + '66',
                      background: C.gr + '22',
                      color: C.gr,
                      cursor: 'pointer',
                      flexShrink: 0,
                    },
                  },
                  '+ Add'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 7, color: C.mu, marginTop: 3, lineHeight: 1.4 } },
                department
                  ? duplicateSeatName ? 'That seat already exists.' : 'Drag the new seat to position it.'
                  : 'New seat placed at center. Drag to position.'
              )
            )
          ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          ref: floorRef,
          'aria-label': 'Seating chart',
          onMouseMove: calibMode ? onFloorMouseMove : undefined,
          onMouseUp: calibMode ? onFloorMouseUp : undefined,
          onMouseLeave: calibMode ? onFloorMouseUp : undefined,
          style: {
            flexShrink: 0,
            position: 'relative',
            width: FW,
            height: FH,
            borderRadius: 4,
            overflow: 'hidden',
            background: department ? C.ca : undefined,
            boxShadow: department ? 'inset 0 0 0 1px ' + C.bo : undefined,
            cursor: calibDrag ? 'grabbing' : 'default',
          },
        },
        /*#__PURE__*/ floorPlan
          ? React.createElement('img', {
              src: floorPlan,
              alt: 'Floor plan',
              onError: () => {
                setFloorPlan(null);
                setFloorPlanError('DPS could not display the private PNG.');
              },
              style: {
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'fill',
                pointerEvents: 'none',
                userSelect: 'none',
              },
            })
          : null,
        !calibMode &&
          editSeat &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'rgba(0,0,0,0.45)',
                zIndex: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.su,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  padding: 18,
                  minWidth: 230,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8, letterSpacing: 1 } },
                'RENAME \u2014 ',
                editSeat
              ),
              /*#__PURE__*/ React.createElement('input', {
                autoFocus: true,
                value: editName,
                onChange: (e) => setEditName(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') setEditSeat(null);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  padding: '6px 10px',
                  color: C.tx,
                  outline: 'none',
                  width: '100%',
                  boxSizing: 'border-box',
                  marginBottom: 10,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(OBtn, { onClick: saveEdit }, 'Save'),
                /*#__PURE__*/ React.createElement(Btn, { onClick: () => setEditSeat(null) }, 'Cancel')
              )
            )
          ),
        calibMode ? SEATS.map((seat) => renderCalibTile(...seat))
          : SEATS.map((seat) => renderSeatTile(...seat))
      )
    ),
    showPrintView &&
      /*#__PURE__*/ React.createElement(SeatingChartPrintView, {
        departmentName,
        agents: agents,
        SEATS: SEATS,
        seatRoles: seatRoles,
        seatNames,
        floorPlan: floorPlan,
        onClose: () => setShowPrintView(false),
      })
  );
}
/**
 * SeatingChartPrintView — full-page 11x17 landscape print/export layout for the
 * physical seating chart. Reuses the private floor plan background and the exact
 * same seat positions/roles as the interactive Configure Seats view, so the printed
 * layout never drifts from what's shown on screen. Legend groups agents by
 * the roster’s supervisor teams and leadership roles.
 * @param {Object[]} agents - Full agent roster.
 * @param {Array} SEATS - [seatId, x, y, fixed?] tuples, already resolved by the parent
 *   SeatingChart (includes calibration/added/deleted-seat state).
 * @param {Object} seatRoles - Map of seatId -> {label, color} for open special seats.
 * @param {Function} onClose - Close handler.
 */
function SeatingChartPrintView({ agents, SEATS, seatRoles, seatNames, floorPlan, departmentName, onClose }) {
  var FW = 1120,
    FH = 540;
  var activeAgents = agents.filter(function (a) {
    return a.status !== 'inactive';
  });
  const directors = getDirectors(activeAgents);
  var seatMap = {};
  activeAgents
    .filter(function (a) {
      return a.seatId;
    })
    .forEach(function (a) {
      seatMap[a.seatId] = a;
    }); // Auto-fit-to-one-page (v32.44.0 rewrite): v32.39.0-v32.42.0 all shrank the WHOLE
  // page (header+legend AND floor plan together) to a computed width, but the
  // header/legend's own height depends on that same width (legend text re-wraps
  // narrower), which the floor-plan width was computed FROM — a circular dependency
  // that only ever got measured once, so the committed width never matched the
  // page's actual rendered height. That's what caused the "blank page 1, floor plan
  // dumped to page 2" symptom even when the math looked right.
  // Fix: decouple them. The page (and header/legend inside it) is now a FIXED full
  // page width always — its height never depends on anything computed. Only the
  // floor plan is sized dynamically, computed from the header's now-stable height,
  // so there's a single one-way dependency instead of a loop. Still deliberately NOT
  // using CSS transform:scale() (confirmed unreliable in Chrome's print pipeline —
  // works on screen, ignored when actually printing) — this sets a real `width` in
  // inches, which print always respects. useLayoutEffect (not useEffect) so the
  // measurement/re-render happens synchronously before paint, removing the async
  // race between the prior beforeprint-triggered state update and window.print().
  var PAGE_PAD_IN = 0.15; // page's own padding, one side
  var PAGE_CONTENT_W_IN = 16.5 - PAGE_PAD_IN * 2; // full printable width minus page's own left+right padding
  var headerLegendRef = useRef(null);
  var floorplanWidthState = useState(PAGE_CONTENT_W_IN);
  var floorplanWidthIn = floorplanWidthState[0],
    setFloorplanWidthIn = floorplanWidthState[1];
  var recomputeFloorplanWidth = function () {
    if (!headerLegendRef.current) return;
    var headerLegendHpx = headerLegendRef.current.offsetHeight;
    if (!headerLegendHpx) return;
    var headerLegendHin = headerLegendHpx / 96;
    var availableHeightIn = 10.5 - PAGE_PAD_IN * 2 - headerLegendHin;
    var floorplanAspect = FH / FW;
    var requiredWidth = availableHeightIn / floorplanAspect;
    var finalWidth = Math.max(6, Math.min(requiredWidth, PAGE_CONTENT_W_IN));
    setFloorplanWidthIn(finalWidth);
  };
  useLayoutEffect(
    function () {
      recomputeFloorplanWidth();
      window.addEventListener('beforeprint', recomputeFloorplanWidth);
      window.addEventListener('resize', recomputeFloorplanWidth);
      return function () {
        window.removeEventListener('beforeprint', recomputeFloorplanWidth);
        window.removeEventListener('resize', recomputeFloorplanWidth);
      };
    },
    [agents, SEATS, seatRoles]
  );
  var agentColor = function (a) {
    if (!a) return '#6b7280';
    if (isLeadershipAgent(a, directors)) return '#eab308';
    var tc = supervisorColor(a.supervisor);
    return teamHex(tc) || '#6b7280';
  };
  var SPEC_LABELS = {
    supervisor: 'Supervisor',
    advTech: 'Adv Technician',
    trainer: 'Tech Support Trainer',
  };
  var textColorFor = function (bgHex) {
    if (!bgHex || bgHex[0] !== '#') return '#ffffff';
    var hex = bgHex.replace('#', '');
    if (hex.length === 3)
      hex = hex
        .split('')
        .map(function (c) {
          return c + c;
        })
        .join('');
    var r = parseInt(hex.substr(0, 2), 16),
      g = parseInt(hex.substr(2, 2), 16),
      b = parseInt(hex.substr(4, 2), 16);
    var luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? '#111111' : '#ffffff';
  };
  var supTeams = Array.from(
    new Set(
      activeAgents.filter((a) => !isLeadershipAgent(a, directors) && a.supervisor).map((a) => a.supervisor)
    )
  )
    .sort()
    .map(function (n) {
      return {
        name: n,
        color: teamHex(supervisorColor(n)) || '#6b7280',
        list: activeAgents
          .filter((a) => !isLeadershipAgent(a, directors) && a.supervisor === n)
          .sort(function (a, b) {
            return a.name.localeCompare(b.name);
          }),
      };
    });
  var leadershipTeam = activeAgents
    .filter((a) => isLeadershipAgent(a, directors))
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  var todayStr = new Date().toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: '2-digit',
  });
  var legendCol = function (title, list, uniformColor) {
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: '10pt', fontWeight: 'bold', textDecoration: 'underline', marginBottom: 3 } },
        title
      ),
      list.length === 0 &&
        /*#__PURE__*/ React.createElement('div', { style: { fontSize: '7pt', color: '#999' } }, '\u2014'),
      list.map(function (a) {
        var suffix = a.title || SPEC_LABELS[a.specializedRole] || '';
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: a.id, style: { fontSize: '7pt', lineHeight: 1.1, marginBottom: 0.3 } },
          '\u2022 ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: uniformColor || agentColor(a) } },
            a.name
          ),
          suffix
            ? /*#__PURE__*/ React.createElement('span', { style: { color: '#111' } }, ' — ' + suffix)
            : null
        );
      })
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      id: 'dps-print-root',
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: '#fff',
        zIndex: 9999,
        overflow: 'auto',
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'no-print',
        style: {
          padding: '10px 16px',
          background: '#111318',
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        },
      },
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            window.print();
          },
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '7px 16px',
            borderRadius: 5,
            border: '1px solid #22c55e',
            background: '#22c55e22',
            color: '#22c55e',
            cursor: 'pointer',
          },
        },
        '\uD83D\uDDA8 Print / Save as PDF'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onClose,
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '7px 16px',
            borderRadius: 5,
            border: '1px solid #8b90a8',
            background: 'transparent',
            color: '#8b90a8',
            cursor: 'pointer',
          },
        },
        '\u2715 Close'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: '#8b90a8' } },
        'Print target: 11\xD717 tabloid, landscape (in the print dialog, choose "Save as PDF" and set paper size to Tabloid / 11x17)'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className: 'dps-print-page',
        style: {
          width: '16.5in',
          margin: '12px auto',
          padding: PAGE_PAD_IN + 'in',
          boxSizing: 'border-box',
          fontFamily: 'Arial, sans-serif',
          color: '#111',
          position: 'relative',
          background: '#fff',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { ref: headerLegendRef },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              borderBottom: '2px solid #111',
              paddingBottom: 3,
              marginBottom: 6,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: '14pt', fontWeight: 'bold' } },
            departmentName + ' Seating Chart'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: '9pt', textDecoration: 'underline' } },
            'Last Updated: ',
            todayStr
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 14, marginBottom: 8 } },
          supTeams.map(function (t) {
            return /*#__PURE__*/ React.createElement(
              React.Fragment,
              { key: t.name },
              legendCol(t.name + "'s Team", t.list, t.color)
            );
          }),
          legendCol('Leadership Team', leadershipTeam, null)
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'relative',
            width: floorplanWidthIn + 'in',
            margin: '0 auto',
            aspectRatio: FW + '/' + FH,
            border: '2px solid #111',
            borderRadius: 4,
            overflow: 'hidden',
          },
        },
        floorPlan && /*#__PURE__*/ React.createElement('img', {
          src: floorPlan,
          alt: 'Floor plan',
          style: {
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
          },
        }),
        SEATS.map(function (s) {
          var sid = s[0],
            sx = s[1],
            sy = s[2];
          var agent = seatMap[sid];
          var role = seatRoles ? seatRoles[sid] : null;
          var bg = agent ? agentColor(agent) : role ? role.color : '#e5e7eb';
          var label = agent ? agent.name : role ? role.label.replace(' Seat', '') : seatNames.get(sid);
          var txtColor = agent || role ? textColorFor(bg) : '#6b7280';
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: sid,
              style: {
                position: 'absolute',
                left: (sx / FW) * 100 + '%',
                top: (sy / FH) * 100 + '%',
                width: (52 / FW) * 100 + '%',
                height: (44 / FH) * 100 + '%',
                background: bg,
                border: '1px solid #333',
                borderRadius: 3,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                fontSize: '6pt',
                fontWeight: 'bold',
                color: txtColor,
                lineHeight: 1.05,
                padding: '1px',
                overflow: 'hidden',
                boxSizing: 'border-box',
              },
            },
            (agent || role) &&
              /*#__PURE__*/ React.createElement('div', { style: { fontSize: '7pt' } }, '\uD83D\uDC64'),
            /*#__PURE__*/ React.createElement('div', null, label || 'Open')
          );
        })
      )
    )
  );
}

// ── CoverageGrid ──────────────────────────────────────────────────────────────
// ── Absence record helpers ─────────────────────────────────────────────────
