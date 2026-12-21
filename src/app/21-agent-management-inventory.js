// ── Section 27: Department: Agent Management ──
// Provides roster and role changes, including promotions and inactive status. Updates flow to the
// shared agent records.

/**
 * SetInactiveModal — confirmation dialog for deactivating an agent.
 * If agent is a supervisor, requires selecting a replacement supervisor first.
 * @param {string} agentName - Display name of the agent being deactivated.
 * @param {Function} onConfirm - Called with optional replacement supervisor name.
 * @param {Function} onClose - Modal close handler.
 * @param {boolean} isSupervisor - True if this agent is a supervisor.
 * @param {string[]} replacementSupervisors - Available supervisor names to replace them.
 */
function SetInactiveModal({ agentName, onConfirm, onClose, isSupervisor, replacementSupervisors }) {
  var today = localISO();
  var [mode, setMode] = useState('immediate');
  var [schedDate, setSchedDate] = useState('');
  var [transferTo, setTransferTo] = useState('');
  var [transferDate, setTransferDate] = useState('');
  var needsTransfer = isSupervisor && (mode === 'scheduled' || mode === 'immediate');
  var transferValid = !needsTransfer || (transferTo && transferDate);
  var canConfirm =
    transferValid && (mode === 'immediate' || (mode === 'scheduled' && schedDate && schedDate > today));
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 400 },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '14px 20px',
          borderBottom: '1px solid ' + C.bo,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.rd, letterSpacing: 2 } },
        'SET INACTIVE'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onClose,
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '3px 9px',
            background: 'transparent',
            border: '1px solid ' + C.bo,
            borderRadius: 5,
            color: C.mu,
            cursor: 'pointer',
          },
        },
        'x'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '18px 20px' } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 13, color: C.tx, marginBottom: 16 } },
        agentName
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 } },
        /*#__PURE__*/ React.createElement(
          'label',
          {
            style: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' },
            onClick: function () {
              setMode('immediate');
            },
          },
          /*#__PURE__*/ React.createElement('div', {
            style: {
              width: 16,
              height: 16,
              borderRadius: '50%',
              border: '2px solid ' + (mode === 'immediate' ? C.rd : C.bo),
              background: mode === 'immediate' ? C.rd : 'transparent',
              flexShrink: 0,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 12, color: mode === 'immediate' ? C.tx : C.mu } },
            'Set inactive immediately'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'label',
          {
            style: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' },
            onClick: function () {
              setMode('scheduled');
            },
          },
          /*#__PURE__*/ React.createElement('div', {
            style: {
              width: 16,
              height: 16,
              borderRadius: '50%',
              border: '2px solid ' + (mode === 'scheduled' ? C.yl : C.bo),
              background: mode === 'scheduled' ? C.yl : 'transparent',
              flexShrink: 0,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 12, color: mode === 'scheduled' ? C.tx : C.mu } },
            'Schedule for a future date'
          )
        ),
        mode === 'scheduled' &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginLeft: 26 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'INACTIVE ON'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: schedDate,
              onChange: function (e) {
                setSchedDate(e.target.value);
              },
              min: today,
              style: {
                fontFamily: MO,
                fontSize: 12,
                background: C.ca,
                color: C.tx,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '5px 8px',
                outline: 'none',
                colorScheme: 'dark',
              },
            }),
            schedDate &&
              schedDate <= today &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.rd, marginTop: 4 } },
                'Date must be in the future.'
              )
          )
      ),
      needsTransfer &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 8,
              padding: '12px 14px',
              marginBottom: 16,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.pu, letterSpacing: 2, marginBottom: 10 } },
            'TEAM TRANSFER'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'TRANSFER TEAM TO'
            ),
            /*#__PURE__*/ React.createElement(
              'select',
              {
                value: transferTo,
                onChange: function (e) {
                  setTransferTo(e.target.value);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  background: C.su,
                  color: transferTo ? C.tx : C.mu,
                  border: '1px solid ' + (transferTo ? C.pu : C.bo),
                  borderRadius: 6,
                  padding: '5px 8px',
                  outline: 'none',
                  width: '100%',
                },
              },
              /*#__PURE__*/ React.createElement('option', { value: '' }, '-- Select supervisor --'),
              (replacementSupervisors || []).map(function (s) {
                return /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s);
              })
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'TRANSFER EFFECTIVE DATE'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: transferDate,
              onChange: function (e) {
                setTransferDate(e.target.value);
              },
              style: {
                fontFamily: MO,
                fontSize: 12,
                background: C.su,
                color: C.tx,
                border: '1px solid ' + (transferDate ? C.pu : C.bo),
                borderRadius: 6,
                padding: '5px 8px',
                outline: 'none',
                colorScheme: 'dark',
                width: '100%',
              },
            })
          ),
          needsTransfer &&
            !transferValid &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.yl, marginTop: 8 } },
              'Supervisor and transfer date required.'
            )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8 } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              if (canConfirm)
                onConfirm({
                  schedDate: mode === 'immediate' ? null : schedDate,
                  transferTo: transferTo || null,
                  transferDate: transferDate || null,
                });
            },
            disabled: !canConfirm,
            style: {
              fontFamily: MO,
              fontSize: 12,
              fontWeight: 'bold',
              padding: '8px 18px',
              borderRadius: 6,
              border: 'none',
              background: canConfirm ? C.rd : C.bo,
              color: canConfirm ? '#fff' : C.mu,
              cursor: canConfirm ? 'pointer' : 'not-allowed',
              flex: 1,
            },
          },
          mode === 'immediate' ? 'Set Inactive' : 'Schedule'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '8px 14px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: 'transparent',
              color: C.mu,
              cursor: 'pointer',
            },
          },
          'Cancel'
        )
      )
    )
  );
}
/**
 * DeptLeadsPanel — team leads management panel within Department Mode.
 * Lists lead-eligible agents with selection, role toggles, and profile editing.
 * @param {Object[]} leadsAgents - Filtered array of agents with lead roles.
 * @param {string|null} selectedId - ID of the currently selected lead agent.
 * @param {Function} setSelectedId - Set the selected lead ID.
 * @param {Function} onUpdateAgent - Persist agent role changes.
 * @param {string[]} supervisorNames - List of supervisor names for assignment.
 */
function DeptLeadsPanel({ leadsAgents, selectedId, setSelectedId, onUpdateAgent, supervisorNames }) {
  var [bucketFilter, setBucketFilter] = useState('all');
  var BUCKET_COLORS = {
    emailManagement: C.or,
    publicBoards: C.bl,
    videoBoard: C.pu,
    repairScrap: C.rd,
    inventory: C.yl,
    wikiEditor: C.te,
  };
  var displayed =
    bucketFilter === 'all'
      ? leadsAgents
      : leadsAgents.filter(function (a) {
          return a.additionalRoles && a.additionalRoles[bucketFilter];
        });
  var selLead =
    leadsAgents.find(function (a) {
      return a.id === selectedId;
    }) || null;
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 } },
      [['all', 'All Leads']]
        .concat(
          ADDITIONAL_ROLES.map(function (r) {
            return [r.id, r.label];
          })
        )
        .map(function (kl) {
          var k = kl[0];
          var l = kl[1];
          var col = k === 'all' ? C.bl : BUCKET_COLORS[k] || C.mu;
          var active = bucketFilter === k;
          var cnt =
            k === 'all'
              ? leadsAgents.length
              : leadsAgents.filter(function (a) {
                  return a.additionalRoles && a.additionalRoles[k];
                }).length;
          return /*#__PURE__*/ React.createElement(
            'button',
            {
              key: k,
              onClick: function () {
                setBucketFilter(k);
                setSelectedId(null);
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                fontWeight: 'bold',
                padding: '4px 10px',
                borderRadius: 4,
                border: '1px solid ' + (active ? col : C.bo),
                background: active ? col + '22' : C.ca,
                color: active ? col : C.mu,
                cursor: 'pointer',
                transition: 'all .15s',
                whiteSpace: 'nowrap',
              },
            },
            l,
            ' (',
            cnt,
            ')'
          );
        })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 0, alignItems: 'flex-start', minHeight: 400 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            width: 240,
            flexShrink: 0,
            background: C.su,
            border: '1px solid ' + C.bo,
            borderRadius: 8,
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 260px)',
            marginRight: 12,
          },
        },
        displayed.length === 0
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
              'No leads in this bucket.'
            )
          : displayed.map(function (a) {
              var roles = ADDITIONAL_ROLES.filter(function (r) {
                return a.additionalRoles && a.additionalRoles[r.id];
              });
              var isSel = selectedId === a.id;
              var firstCol = roles.length > 0 ? BUCKET_COLORS[roles[0].id] || C.mu : C.mu;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: a.id,
                  onClick: function () {
                    setSelectedId(isSel ? null : a.id);
                  },
                  style: {
                    padding: '9px 12px',
                    cursor: 'pointer',
                    borderBottom: '1px solid ' + C.bo,
                    background: isSel ? C.ca : 'transparent',
                    borderLeft: '3px solid ' + (isSel ? firstCol : 'transparent'),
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
                      marginBottom: 4,
                    },
                  },
                  a.name
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                  roles.map(function (r) {
                    var col = BUCKET_COLORS[r.id] || C.mu;
                    return /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        key: r.id,
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          padding: '1px 5px',
                          borderRadius: 3,
                          border: '1px solid ' + col + '44',
                          color: col,
                          background: col + '11',
                        },
                      },
                      r.label
                    );
                  })
                )
              );
            })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, minWidth: 0 } },
        !selLead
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
              'Select a lead to view or edit their profile.'
            )
          : /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.su,
                  border: '1px solid ' + C.bl + '44',
                  borderRadius: 8,
                  padding: 16,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { fontFamily: MO, fontSize: 16, fontWeight: 'bold', color: C.tx, marginBottom: 6 },
                },
                selLead.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 } },
                ADDITIONAL_ROLES.filter(function (r) {
                  return selLead.additionalRoles && selLead.additionalRoles[r.id];
                }).map(function (r) {
                  var col = BUCKET_COLORS[r.id] || C.mu;
                  return /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      key: r.id,
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 8px',
                        borderRadius: 4,
                        border: '1px solid ' + col + '66',
                        color: col,
                        background: col + '18',
                      },
                    },
                    r.label
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(AgentDetail, {
                key: selLead.id,
                hire: selLead,
                onUpdate: function (updated) {
                  onUpdateAgent(updated);
                },
                supervisorList: supervisorNames,
              })
            )
      )
    )
  );
}
/**
 * SupervisorColorControl — pick a supervisor's team color (4 presets or any custom color).
 * Presets apply instantly; a custom color applies when Apply is pressed.
 * @param {string} current - Current team value (named key or #rrggbb).
 * @param {Function} onApply - Called with the chosen color (named key or #rrggbb).
 */
function SupervisorColorControl({ current, onApply }) {
  var cur = teamHex(current) || '#3b82f6';
  var [draft, setDraft] = React.useState(cur);
  React.useEffect(
    function () {
      setDraft(teamHex(current) || '#3b82f6');
    },
    [current]
  );
  var PRESETS = [
    ['blue', 'Blue'],
    ['dark-green', 'Dark Green'],
    ['light-green', 'Light Green'],
    ['red', 'Red'],
  ];
  var validDraft = /^#[0-9a-fA-F]{6}$/.test(draft);
  var changed = validDraft && draft.toLowerCase() !== cur.toLowerCase();
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 10 } },
    /*#__PURE__*/ React.createElement(
      'span',
      { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
      'TEAM COLOR'
    ),
    PRESETS.map(function (pr) {
      var hex = TEAM_COLORS[pr[0]];
      var sel = current === pr[0];
      return /*#__PURE__*/ React.createElement('button', {
        key: pr[0],
        title: pr[1],
        onClick: function () {
          onApply(pr[0]);
        },
        style: {
          width: 20,
          height: 20,
          borderRadius: 4,
          cursor: 'pointer',
          padding: 0,
          background: hex,
          border: '2px solid ' + (sel ? C.tx : 'transparent'),
        },
      });
    }),
    /*#__PURE__*/ React.createElement('input', {
      type: 'color',
      value: validDraft ? draft : cur,
      onChange: function (e) {
        setDraft(e.target.value);
      },
      style: {
        width: 32,
        height: 24,
        padding: 0,
        border: '1px solid ' + C.bo,
        borderRadius: 4,
        background: 'transparent',
        cursor: 'pointer',
      },
    }),
    /*#__PURE__*/ React.createElement('input', {
      value: draft,
      onChange: function (e) {
        setDraft(e.target.value);
      },
      maxLength: 7,
      placeholder: '#rrggbb',
      spellCheck: false,
      style: {
        fontFamily: MO,
        fontSize: 11,
        width: 80,
        background: C.su,
        border: '1px solid ' + (validDraft ? C.bo : C.rd),
        borderRadius: 4,
        padding: '3px 6px',
        color: C.tx,
        outline: 'none',
      },
    }),
    changed &&
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            onApply(draft.toLowerCase());
          },
          style: {
            fontFamily: MO,
            fontSize: 10,
            padding: '3px 10px',
            borderRadius: 4,
            cursor: 'pointer',
            border: '1px solid ' + C.gr,
            background: C.gr + '22',
            color: C.gr,
          },
        },
        'Apply & recolor team'
      )
  );
}
/**
 * PromoteModal — confirmation dialog for promoting an agent to supervisor.
 * Collects the new supervisor's team color assignment before confirming.
 * @param {string} agentName - Display name of the agent being promoted.
 * @param {Function} onConfirm - Called with the chosen team color on confirm.
 * @param {Function} onClose - Modal close handler.
 * @param {Object[]} allAgents - Full roster (to check team color availability).
 */
function PromoteModal({ agentName, onConfirm, onClose, allAgents }) {
  var [role, setRole] = React.useState('supervisor');
  var [effectiveDate, setEffectiveDate] = React.useState('');
  var [shiftStart, setShiftStart] = React.useState('');
  var [shiftEnd, setShiftEnd] = React.useState('');
  var [seatId, setSeatId] = React.useState('');
  var [teamColor, setTeamColor] = React.useState('blue');
  var [customHex, setCustomHex] = React.useState('#3b82f6');
  var [assignedIds, setAssignedIds] = React.useState({});
  var [showSeatPicker, setShowSeatPicker] = React.useState(false);
  var SEAT_LIST = [
    'adv-1',
    'adv-2',
    'adv-3',
    'adv-4',
    'net-1',
    'net-2',
    'net-3',
    'net-4',
    'inv-1',
    'conf-1',
    'conf-2',
    'conf-3',
    'conf-4',
    'conf-5',
    'conf-6',
    'conf-7',
    'quad-1',
    'quad-2',
    'quad-3',
    'quad-4',
    'main-01',
    'main-02',
    'main-03',
    'main-04',
    'main-05',
    'main-06',
    'main-07',
    'main-08',
    'main-09',
    'main-10',
    'main-11',
    'main-12',
    'main-13',
    'main-14',
    'main-15',
    'main-16',
    'main-17',
    'main-18',
  ];
  var occupiedSeats = {};
  (allAgents || []).forEach(function (a) {
    if (a.seatId) occupiedSeats[a.seatId] = a.name;
  });
  var ROLE_OPTS = [
    { value: 'supervisor', label: 'Supervisor', color: '#3b82f6' },
    { value: 'advTech', label: 'Advanced Technician', color: '#eab308' },
    { value: 'trainer', label: 'Tech Support Trainer', color: '#a855f7' },
  ];
  var COLOR_OPTS = [
    { value: 'blue', label: 'Blue', hex: '#3b82f6' },
    { value: 'dark-green', label: 'Dark Green', hex: '#16a34a' },
    { value: 'light-green', label: 'Light Green', hex: '#86efac' },
    { value: 'red', label: 'Red', hex: '#ef4444' },
  ];
  var assignableAgents = (allAgents || [])
    .filter(function (a) {
      return (
        (a.status === 'active' || a.status === 'trainee') && !a.specializedRole && a.name !== agentName
      );
    })
    .sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
  var toggleAgent = function (id) {
    setAssignedIds(function (prev) {
      var next = { ...prev };
      if (next[String(id)]) {
        delete next[String(id)];
      } else {
        next[String(id)] = true;
      }
      return next;
    });
  };
  var handleConfirm = function () {
    if (!effectiveDate) {
      alert('Please select an effective date.');
      return;
    }
    onConfirm({
      role: role,
      effectiveDate: effectiveDate,
      shiftStart: shiftStart,
      shiftEnd: shiftEnd,
      seatId: seatId,
      teamColor: teamColor,
      assignedIds: Object.keys(assignedIds).filter(function (id) {
        return assignedIds[id];
      }),
    });
  };
  var MO2 = "'Courier New', Courier, monospace";
  var inpS = {
    fontFamily: MO2,
    fontSize: 12,
    background: '#111318',
    border: '1px solid #252836',
    borderRadius: 5,
    padding: '6px 8px',
    color: '#e8ebf4',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    colorScheme: 'dark',
  };
  var lblS = {
    fontFamily: MO2,
    fontSize: 9,
    color: '#8b90a8',
    letterSpacing: 2,
    marginBottom: 5,
    display: 'block',
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,.78)',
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
          width: 420,
          maxWidth: '100%',
          fontFamily: MO2,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: 14, fontWeight: 'bold', color: '#e8ebf4', marginBottom: 3 } },
        'Promote to Specialized Role'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: 11, color: '#8b90a8', marginBottom: 4 } },
        'Scheduling promotion for ',
        /*#__PURE__*/ React.createElement('strong', { style: { color: '#e8ebf4' } }, agentName),
        '. Changes apply on the effective date (pick today to apply immediately).'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            fontSize: 10,
            color: '#14b8a6',
            marginBottom: 18,
            background: '#14b8a611',
            border: '1px solid #14b8a622',
            borderRadius: 5,
            padding: '6px 10px',
          },
        },
        'Agent stays in roster with a pending badge until the effective date.'
      ),
      /*#__PURE__*/ React.createElement('span', { style: lblS }, 'ROLE'),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 } },
        ROLE_OPTS.map(function (opt) {
          var sel = role === opt.value;
          return /*#__PURE__*/ React.createElement(
            'button',
            {
              key: opt.value,
              onClick: function () {
                setRole(opt.value);
              },
              style: {
                fontFamily: MO2,
                fontSize: 12,
                padding: '9px 14px',
                borderRadius: 6,
                border: '2px solid ' + (sel ? opt.color : opt.color + '44'),
                background: sel ? opt.color + '22' : 'transparent',
                color: sel ? opt.color : '#8b90a8',
                cursor: 'pointer',
                textAlign: 'left',
                fontWeight: sel ? 'bold' : 'normal',
                transition: 'all .15s',
              },
            },
            opt.label
          );
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 14 } },
        /*#__PURE__*/ React.createElement('span', { style: lblS }, 'EFFECTIVE DATE *'),
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          value: effectiveDate,
          onChange: function (e) {
            setEffectiveDate(e.target.value);
          },
          style: inpS,
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lblS }, 'SHIFT START'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: shiftStart,
            onChange: function (e) {
              setShiftStart(e.target.value);
            },
            style: inpS,
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lblS }, 'SHIFT END'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: shiftEnd,
            onChange: function (e) {
              setShiftEnd(e.target.value);
            },
            style: inpS,
          })
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 16 } },
        /*#__PURE__*/ React.createElement('span', { style: lblS }, 'SEAT ASSIGNMENT'),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 8, alignItems: 'center' } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                flex: 1,
                fontFamily: MO2,
                fontSize: 12,
                background: '#111318',
                border: '1px solid #252836',
                borderRadius: 5,
                padding: '6px 10px',
                color: seatId ? '#e8ebf4' : '#52566a',
                minHeight: 32,
                display: 'flex',
                alignItems: 'center',
              },
            },
            seatId || 'None selected',
            seatId &&
              occupiedSeats[seatId] &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { marginLeft: 8, fontSize: 9, color: '#eab308' } },
                '(currently: ',
                occupiedSeats[seatId],
                ')'
              )
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowSeatPicker(function (p) {
                  return !p;
                });
              },
              style: {
                fontFamily: MO2,
                fontSize: 11,
                padding: '6px 12px',
                borderRadius: 5,
                border: '1px solid #3b82f666',
                background: '#3b82f611',
                color: '#3b82f6',
                cursor: 'pointer',
                flexShrink: 0,
              },
            },
            showSeatPicker ? 'Hide' : 'Browse'
          ),
          seatId &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setSeatId('');
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  padding: '6px 10px',
                  borderRadius: 5,
                  border: '1px solid #ef444444',
                  background: 'transparent',
                  color: '#ef4444',
                  cursor: 'pointer',
                  flexShrink: 0,
                },
              },
              '\u2715'
            )
        ),
        showSeatPicker &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                marginTop: 8,
                background: '#111318',
                border: '1px solid #252836',
                borderRadius: 6,
                padding: 10,
                maxHeight: 160,
                overflowY: 'auto',
              },
            },
            ['adv', 'net', 'inv', 'conf', 'quad', 'main'].map(function (prefix) {
              var group = SEAT_LIST.filter(function (s) {
                return s.startsWith(prefix);
              });
              var GLABELS = {
                'adv': 'Adv Tech',
                'net': 'Networking',
                'inv': 'Inventory',
                'conf': 'Conference',
                'quad': 'Quad',
                'main': 'Main Floor',
              };
              return /*#__PURE__*/ React.createElement(
                'div',
                { key: prefix, style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO2,
                      fontSize: 8,
                      color: '#8b90a8',
                      letterSpacing: 1,
                      marginBottom: 4,
                    },
                  },
                  GLABELS[prefix]
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                  group.map(function (sid) {
                    var occ = occupiedSeats[sid];
                    var sel = seatId === sid;
                    return /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: sid,
                        onClick: function () {
                          setSeatId(sid);
                          setShowSeatPicker(false);
                        },
                        style: {
                          fontFamily: MO2,
                          fontSize: 9,
                          padding: '3px 7px',
                          borderRadius: 3,
                          cursor: 'pointer',
                          border: '1px solid ' + (sel ? '#14b8a6' : occ ? '#eab30844' : '#252836'),
                          background: sel ? '#14b8a622' : occ ? '#eab30811' : 'transparent',
                          color: sel ? '#14b8a6' : occ ? '#eab308' : '#8b90a8',
                        },
                        title: occ ? 'Occupied: ' + occ : 'Open',
                      },
                      sid
                    );
                  })
                )
              );
            })
          )
      ),
      role === 'supervisor' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement('span', { style: lblS }, 'TEAM COLOR'),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' } },
            COLOR_OPTS.map(function (c) {
              var sel = teamColor === c.value;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: c.value,
                  onClick: function () {
                    setTeamColor(c.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 14px',
                    borderRadius: 5,
                    border: '2px solid ' + (sel ? c.hex : c.hex + '55'),
                    background: sel ? c.hex + '33' : 'transparent',
                    color: sel ? c.hex : '#8b90a8',
                    cursor: 'pointer',
                    fontWeight: sel ? 'bold' : 'normal',
                    transition: 'all .15s',
                  },
                },
                c.label
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 } },
            /*#__PURE__*/ React.createElement('input', {
              type: 'color',
              value: teamHex(teamColor) || '#3b82f6',
              onChange: function (e) {
                setTeamColor(e.target.value);
                setCustomHex(e.target.value);
              },
              style: {
                width: 44,
                height: 32,
                padding: 0,
                border: '1px solid #252836',
                borderRadius: 5,
                background: 'transparent',
                cursor: 'pointer',
              },
            }),
            /*#__PURE__*/ React.createElement('input', {
              value: customHex,
              onChange: function (e) {
                var v = e.target.value;
                setCustomHex(v);
                if (/^#[0-9a-fA-F]{6}$/.test(v)) setTeamColor(v.toLowerCase());
              },
              maxLength: 7,
              placeholder: '#rrggbb',
              spellCheck: false,
              style: { ...inpS, width: 110 },
            }),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO2, fontSize: 10, color: '#8b90a8' } },
              'Custom color'
            )
          ),
          /*#__PURE__*/ React.createElement('span', { style: lblS }, 'ASSIGN AGENTS TO THEIR TEAM'),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: '#111318',
                border: '1px solid #252836',
                borderRadius: 6,
                maxHeight: 180,
                overflowY: 'auto',
                marginBottom: 16,
              },
            },
            assignableAgents.length === 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    color: '#8b90a8',
                    padding: '14px',
                    textAlign: 'center',
                  },
                },
                'No agents available.'
              ),
            assignableAgents.map(function (a) {
              var chk = !!assignedIds[String(a.id)];
              return /*#__PURE__*/ React.createElement(
                'label',
                {
                  key: a.id,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '7px 12px',
                    borderBottom: '1px solid #252836',
                    cursor: 'pointer',
                    background: chk ? '#3b82f611' : 'transparent',
                  },
                },
                /*#__PURE__*/ React.createElement('input', {
                  type: 'checkbox',
                  checked: chk,
                  onChange: function () {
                    toggleAgent(a.id);
                  },
                  style: { accentColor: '#3b82f6', width: 14, height: 14, flexShrink: 0 },
                }),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 12, color: chk ? '#e8ebf4' : '#8b90a8' } },
                    a.name
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 9, color: '#52566a' } },
                    a.supervisor || 'No supervisor'
                  )
                )
              );
            })
          )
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
            onClick: handleConfirm,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '7px 20px',
              borderRadius: 5,
              border: 'none',
              background: '#14b8a6',
              color: '#000',
              cursor: 'pointer',
              fontWeight: 'bold',
            },
          },
          'Schedule Promotion'
        )
      )
    )
  );
}

// ── Section 28: Department: Inventory ──
// Tracks equipment, locations, and identifiers for the department inventory view.

var INV_KEY = 'dps-inventory';
var INV_LOC_KEY = 'dps-inventory-locations';
var INV_ID_KEY = 'dps-inventory-identifiers';
var DEFAULT_LOCATIONS = ['Public Board', 'Test Cell', 'Storage'];
var DEFAULT_IDENTIFIERS = [
  { key: 'serial', label: 'Serial Number' },
  { key: 'sim', label: 'SIM Number' },
  { key: 'mac', label: 'MAC Address' },
  { key: 'model', label: 'Model Number' },
];
/**
 * blankInvItem — generate a blank inventory item object with default fields.
 * @returns {Object} New inventory item with id, name, location, identifier, quantity, notes.
 */
function blankInvItem() {
  return {
    id: nid(),
    name: '',
    dept: 'Tech Support',
    location: '',
    subLocation: '',
    status: 'Active',
    loanedDate: '',
    loanedTo: '',
    serial: { on: false, val: '' },
    sim: { on: false, val: '' },
    mac: { on: false, val: '' },
    model: { on: false, val: '' },
    notes: '',
  };
}
/**
 * InventoryTab — department equipment inventory management tab.
 * Full CRUD for inventory items with location and identifier tracking.
 * Data persists to localStorage under INV_KEY, INV_LOC_KEY, INV_ID_KEY.
 */
function InventoryTab() {
  var [items, setItems] = useState(function () {
    try {
      var v = store.getItem(INV_KEY);
      return v ? JSON.parse(v) : [];
    } catch (e) {
      return [];
    }
  });
  var [locations, setLocations] = useState(function () {
    try {
      var v = store.getItem(INV_LOC_KEY);
      return v ? JSON.parse(v) : DEFAULT_LOCATIONS.slice();
    } catch (e) {
      return DEFAULT_LOCATIONS.slice();
    }
  });
  var [identifiers, setIdentifiers] = useState(function () {
    try {
      var v = store.getItem(INV_ID_KEY);
      return v ? JSON.parse(v) : DEFAULT_IDENTIFIERS.slice();
    } catch (e) {
      return DEFAULT_IDENTIFIERS.slice();
    }
  });
  var [search, setSearch] = useState('');
  var [filterDept, setFilterDept] = useState('all');
  var [filterStatus, setFilterStatus] = useState('all');
  var [sortBy, setSortBy] = useState('name');
  var [showAdd, setShowAdd] = useState(false);
  var [editId, setEditId] = useState(null);
  var [draft, setDraft] = useState(blankInvItem());
  var [showLocEdit, setShowLocEdit] = useState(false);
  var [newLoc, setNewLoc] = useState('');
  var [newIdLabel, setNewIdLabel] = useState('');
  function saveItems(next) {
    setItems(next);
    try {
      store.setItem(INV_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function saveLocs(next) {
    setLocations(next);
    try {
      store.setItem(INV_LOC_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function saveIds(next) {
    setIdentifiers(next);
    try {
      store.setItem(INV_ID_KEY, JSON.stringify(next));
    } catch (e) {}
  }
  function hydrateIds(base, ids) {
    var d = Object.assign({}, base);
    ids.forEach(function (id) {
      if (!d[id.key]) d[id.key] = { on: false, val: '' };
    });
    return d;
  }
  function openAdd() {
    setDraft(hydrateIds(blankInvItem(), identifiers));
    setEditId(null);
    setShowAdd(true);
  }
  function openEdit(item) {
    setDraft(hydrateIds(JSON.parse(JSON.stringify(item)), identifiers));
    setEditId(item.id);
    setShowAdd(true);
  }
  function handleSave() {
    if (!draft.name.trim()) {
      alert('Product name is required.');
      return;
    }
    if (editId) {
      saveItems(
        items.map(function (i) {
          return String(i.id) === String(editId) ? draft : i;
        })
      );
    } else {
      saveItems(items.concat([draft]));
    }
    setShowAdd(false);
  }
  function handleDelete(id) {
    if (!window.confirm('Delete this device from inventory?')) return;
    saveItems(
      items.filter(function (i) {
        return String(i.id) !== String(id);
      })
    );
  }
  function setField(k, v) {
    setDraft(function (d) {
      var n = Object.assign({}, d);
      n[k] = v;
      return n;
    });
  }
  function setInventoryStatus(status) {
    const today = localISO();
    setDraft((item) => ({
      ...item, status,
      ...(status === 'Loaner' && item.status !== 'Loaner' && !item.loanedDate && { loanedDate: today }),
    }));
  }
  function setIdField(type, k, v) {
    setDraft(function (d) {
      var n = Object.assign({}, d);
      n[type] = Object.assign({}, d[type]);
      n[type][k] = v;
      return n;
    });
  }
  var sq = search.toLowerCase();
  var filtered = items.filter(function (i) {
    if (filterDept !== 'all' && i.dept !== filterDept) return false;
    if (filterStatus !== 'all' && i.status !== filterStatus) return false;
    if (sq) {
      var idStr = identifiers
        .map(function (id) {
          var f = i[id.key];
          return f && f.on ? f.val : '';
        })
        .join(' ');
      var hay = (i.name + ' ' + idStr).toLowerCase();
      if (hay.indexOf(sq) < 0) return false;
    }
    return true;
  });
  filtered = filtered.slice().sort(function (a, b) {
    if (sortBy === 'dept') return (a.dept || '').localeCompare(b.dept || '');
    if (sortBy === 'location') return (a.location || '').localeCompare(b.location || '');
    if (sortBy === 'status') return (a.status || '').localeCompare(b.status || '');
    return (a.name || '').localeCompare(b.name || '');
  });
  var MO2 = MO;
  var statColor = function (s) {
    return s === 'Active' ? C.gr : s === 'Loaner' ? C.yl : C.mu;
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { padding: '10px 0' } },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 } },
      /*#__PURE__*/ React.createElement('input', {
        value: search,
        onChange: function (e) {
          setSearch(e.target.value);
        },
        placeholder: 'Search name or identifier...',
        style: {
          fontFamily: MO2,
          fontSize: 11,
          padding: '5px 10px',
          borderRadius: 6,
          border: '1px solid ' + C.bo,
          background: C.su,
          color: C.tx,
          flex: 1,
          minWidth: 140,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'select',
        {
          value: filterDept,
          onChange: function (e) {
            setFilterDept(e.target.value);
          },
          style: {
            fontFamily: MO2,
            fontSize: 11,
            padding: '5px 8px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.su,
            color: C.tx,
          },
        },
        /*#__PURE__*/ React.createElement('option', { value: 'all' }, 'All Depts'),
        /*#__PURE__*/ React.createElement('option', { value: 'Tech Support' }, 'Tech Support'),
        /*#__PURE__*/ React.createElement('option', { value: 'Training' }, 'Training')
      ),
      /*#__PURE__*/ React.createElement(
        'select',
        {
          value: filterStatus,
          onChange: function (e) {
            setFilterStatus(e.target.value);
          },
          style: {
            fontFamily: MO2,
            fontSize: 11,
            padding: '5px 8px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.su,
            color: C.tx,
          },
        },
        /*#__PURE__*/ React.createElement('option', { value: 'all' }, 'All Status'),
        /*#__PURE__*/ React.createElement('option', { value: 'Active' }, 'Active'),
        /*#__PURE__*/ React.createElement('option', { value: 'Loaner' }, 'Loaner'),
        /*#__PURE__*/ React.createElement('option', { value: 'Retired' }, 'Retired')
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            setShowLocEdit(true);
          },
          style: {
            fontFamily: MO2,
            fontSize: 12,
            padding: '5px 9px',
            borderRadius: 6,
            border: '1px solid ' + C.bo,
            background: C.ca,
            color: C.mu,
            cursor: 'pointer',
          },
          title: 'Edit location list',
        },
        '\u2699'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: openAdd,
          style: {
            fontFamily: MO2,
            fontSize: 11,
            fontWeight: 'bold',
            padding: '5px 14px',
            borderRadius: 6,
            border: 'none',
            background: C.bl,
            color: '#fff',
            cursor: 'pointer',
          },
        },
        '+ Add Device'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 8 } },
      filtered.length,
      ' of ',
      items.length,
      ' devices'
    ),
    filtered.length === 0
      ? /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: '1px dashed ' + C.bo,
              borderRadius: 10,
              padding: '40px 20px',
              textAlign: 'center',
              fontFamily: MO2,
              fontSize: 12,
              color: C.mu,
            },
          },
          'No devices found. Add one with the button above.'
        )
      : /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          filtered.map(function (item) {
            var ids = [];
            identifiers.forEach(function (id) {
              var f = item[id.key];
              if (f && f.on && f.val) ids.push(id.label.split(' ')[0] + ': ' + f.val);
            });
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: item.id,
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO2, fontSize: 13, fontWeight: 'bold', color: C.tx } },
                    item.name
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '1px 7px',
                        borderRadius: 10,
                        background: item.dept === 'Training' ? C.pu + '22' : C.bl + '22',
                        color: item.dept === 'Training' ? C.pu : C.bl,
                      },
                    },
                    item.dept
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '1px 7px',
                        borderRadius: 10,
                        background: statColor(item.status) + '22',
                        color: statColor(item.status),
                      },
                    },
                    item.status
                  ),
                  item.location &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO2, fontSize: 10, color: C.mu } },
                      item.location
                    ),
                  item.subLocation &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO2, fontSize: 10, color: C.mu } },
                      item.subLocation
                    )
                ),
                ids.length > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginTop: 3 } },
                    ids.join(' · ')
                  ),
                item.status === 'Loaner' &&
                  (item.loanedTo || item.loanedDate) &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO2, fontSize: 10, color: C.yl, marginTop: 3 } },
                    'Loaned to: ' +
                      (item.loanedTo || '—') +
                      (item.loanedDate
                        ? ' on ' + fmtShortDate(item.loanedDate + 'T12:00:00'.slice(item.loanedDate.length))
                        : '')
                  ),
                item.notes &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        color: C.mu,
                        marginTop: 3,
                        fontStyle: 'italic',
                      },
                    },
                    item.notes
                  )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      openEdit(item);
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '3px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.pu + '44',
                      background: C.pu + '11',
                      color: C.pu,
                      cursor: 'pointer',
                    },
                  },
                  'Edit'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      handleDelete(item.id);
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '3px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.rd + '44',
                      background: C.rd + '11',
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  'Del'
                )
              )
            );
          })
        ),
    showAdd &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.su,
              border: '1px solid ' + C.bo,
              borderRadius: 12,
              padding: 20,
              width: '100%',
              maxWidth: 480,
              maxHeight: '85vh',
              overflowY: 'auto',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 14, fontWeight: 'bold', color: C.tx, marginBottom: 14 } },
            editId ? 'Edit Device' : 'Add Device'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Product Name *'
          ),
          /*#__PURE__*/ React.createElement('input', {
            value: draft.name,
            onChange: function (e) {
              setField('name', e.target.value);
            },
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              marginBottom: 10,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 10, marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'Department'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: draft.dept,
                  onChange: function (e) {
                    setField('dept', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: 'Tech Support' }, 'Tech Support'),
                /*#__PURE__*/ React.createElement('option', { value: 'Training' }, 'Training')
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'Location'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: draft.location,
                  onChange: function (e) {
                    setField('location', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: '' }, '-- Select --'),
                locations.map(function (l) {
                  return /*#__PURE__*/ React.createElement('option', { key: l, value: l }, l);
                })
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Sub-Location ',
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { color: C.bo } },
              '(cabinet, desk, agent, etc.)'
            )
          ),
          /*#__PURE__*/ React.createElement('input', {
            value: draft.subLocation || '',
            onChange: function (e) {
              setField('subLocation', e.target.value);
            },
            placeholder: 'e.g. Cabinet B, shared workbench...',
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              marginBottom: 10,
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
            'Status'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 10 } },
            ['Active', 'Loaner', 'Retired'].map(function (s) {
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: s,
                  onClick: function () {
                    setInventoryStatus(s);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '4px 12px',
                    borderRadius: 6,
                    border: '1px solid ' + (draft.status === s ? statColor(s) : C.bo),
                    background: draft.status === s ? statColor(s) + '22' : C.ca,
                    color: draft.status === s ? statColor(s) : C.mu,
                    cursor: 'pointer',
                  },
                },
                s
              );
            })
          ),
          draft.status === 'Loaner' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 10, marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                  'Date Loaned Out'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'date',
                  value: draft.loanedDate,
                  onChange: function (e) {
                    setField('loanedDate', e.target.value);
                  },
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4 } },
                  'Loaned To'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: draft.loanedTo,
                  onChange: function (e) {
                    setField('loanedTo', e.target.value);
                  },
                  placeholder: 'Person or team...',
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                })
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 6 } },
            'Identifiers'
          ),
          identifiers.map(function (idDef) {
            var type = idDef.key;
            var label = idDef.label;
            var obj = draft[type] || { on: false, val: '' };
            return /*#__PURE__*/ React.createElement(
              'div',
              { key: type, style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'checkbox',
                checked: obj.on,
                onChange: function (e) {
                  setIdField(type, 'on', e.target.checked);
                },
                style: { cursor: 'pointer' },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO2, fontSize: 11, color: obj.on ? C.tx : C.mu, width: 100 } },
                label
              ),
              obj.on &&
                /*#__PURE__*/ React.createElement('input', {
                  value: obj.val,
                  onChange: function (e) {
                    setIdField(type, 'val', e.target.value);
                  },
                  placeholder: label + '...',
                  style: {
                    fontFamily: MO2,
                    fontSize: 11,
                    padding: '4px 8px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    flex: 1,
                  },
                })
            );
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, marginBottom: 4, marginTop: 6 } },
            'Notes'
          ),
          /*#__PURE__*/ React.createElement('textarea', {
            value: draft.notes,
            onChange: function (e) {
              setField('notes', e.target.value);
            },
            rows: 2,
            style: {
              fontFamily: MO2,
              fontSize: 11,
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.tx,
              width: '100%',
              resize: 'vertical',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setShowAdd(false);
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  padding: '6px 14px',
                  borderRadius: 6,
                  border: '1px solid ' + C.bo,
                  background: 'transparent',
                  color: C.mu,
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
                  fontWeight: 'bold',
                  padding: '6px 20px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.bl,
                  color: '#fff',
                  cursor: 'pointer',
                },
              },
              'Save'
            )
          )
        )
      ),
    showLocEdit &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,.7)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.su,
              border: '1px solid ' + C.bo,
              borderRadius: 12,
              padding: 20,
              width: '100%',
              maxWidth: 380,
              maxHeight: '85vh',
              overflowY: 'auto',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 13, fontWeight: 'bold', color: C.tx, marginBottom: 16 } },
            'Manage Settings'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            'LOCATIONS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 } },
            locations.map(function (l) {
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: l,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: C.ca,
                    borderRadius: 6,
                    padding: '6px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO2, fontSize: 11, color: C.tx } },
                  l
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      if (window.confirm('Remove location "' + l + '"?'))
                        saveLocs(
                          locations.filter(function (x) {
                            return x !== l;
                          })
                        );
                    },
                    style: {
                      fontFamily: MO2,
                      fontSize: 10,
                      padding: '2px 8px',
                      borderRadius: 5,
                      border: '1px solid ' + C.rd + '44',
                      background: C.rd + '11',
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  'Remove'
                )
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 20 } },
            /*#__PURE__*/ React.createElement('input', {
              value: newLoc,
              onChange: function (e) {
                setNewLoc(e.target.value);
              },
              placeholder: 'New location...',
              style: {
                fontFamily: MO2,
                fontSize: 11,
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.tx,
                flex: 1,
              },
            }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  var l = newLoc.trim();
                  if (!l || locations.indexOf(l) >= 0) return;
                  saveLocs(locations.concat([l]));
                  setNewLoc('');
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.gr,
                  color: '#000',
                  cursor: 'pointer',
                },
              },
              'Add'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO2, fontSize: 10, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            'IDENTIFIERS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 } },
            identifiers.map(function (id, idx) {
              var isDefault = DEFAULT_IDENTIFIERS.some(function (d) {
                return d.key === id.key;
              });
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: id.key,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: C.ca,
                    borderRadius: 6,
                    padding: '6px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0 } },
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (idx === 0) return;
                        var a = identifiers.slice();
                        var t = a[idx - 1];
                        a[idx - 1] = a[idx];
                        a[idx] = t;
                        saveIds(a);
                      },
                      disabled: idx === 0,
                      style: {
                        fontFamily: MO2,
                        fontSize: 9,
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid ' + C.bo,
                        background: 'transparent',
                        color: idx === 0 ? C.bo : C.mu,
                        cursor: idx === 0 ? 'default' : 'pointer',
                        lineHeight: 1.4,
                      },
                    },
                    'up'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (idx === identifiers.length - 1) return;
                        var a = identifiers.slice();
                        var t = a[idx + 1];
                        a[idx + 1] = a[idx];
                        a[idx] = t;
                        saveIds(a);
                      },
                      disabled: idx === identifiers.length - 1,
                      style: {
                        fontFamily: MO2,
                        fontSize: 9,
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid ' + C.bo,
                        background: 'transparent',
                        color: idx === identifiers.length - 1 ? C.bo : C.mu,
                        cursor: idx === identifiers.length - 1 ? 'default' : 'pointer',
                        lineHeight: 1.4,
                      },
                    },
                    'dn'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO2, fontSize: 11, color: C.tx, flex: 1 } },
                  id.label
                ),
                !isDefault &&
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        if (window.confirm('Remove identifier?'))
                          saveIds(
                            identifiers.filter(function (x) {
                              return x.key !== id.key;
                            })
                          );
                      },
                      style: {
                        fontFamily: MO2,
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 5,
                        border: '1px solid ' + C.rd + '44',
                        background: C.rd + '11',
                        color: C.rd,
                        cursor: 'pointer',
                      },
                    },
                    'Remove'
                  )
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 14 } },
            /*#__PURE__*/ React.createElement('input', {
              value: newIdLabel,
              onChange: function (e) {
                setNewIdLabel(e.target.value);
              },
              placeholder: 'New identifier name...',
              style: {
                fontFamily: MO2,
                fontSize: 11,
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.tx,
                flex: 1,
              },
            }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  var lbl = newIdLabel.trim();
                  if (!lbl) return;
                  var key = lbl.toLowerCase().replace(/[^a-z0-9]/g, '_');
                  if (
                    identifiers.some(function (x) {
                      return x.key === key;
                    })
                  )
                    return;
                  saveIds(identifiers.concat([{ key: key, label: lbl }]));
                  setNewIdLabel('');
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  background: C.gr,
                  color: '#000',
                  cursor: 'pointer',
                },
              },
              'Add'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setShowLocEdit(false);
                },
                style: {
                  fontFamily: MO2,
                  fontSize: 11,
                  padding: '6px 14px',
                  borderRadius: 6,
                  border: '1px solid ' + C.bo,
                  background: 'transparent',
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              'Done'
            )
          )
        )
      )
  );
}

