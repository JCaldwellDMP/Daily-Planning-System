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

