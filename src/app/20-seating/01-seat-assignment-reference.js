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

