/**
 * DeptProjectsOverview — read-only summary view of all department project buckets.
 * Shows project counts and milestone progress across all status buckets at a glance.
 * @param {Object} allBuckets - Map of {bucketId: projects[]} for all buckets.
 */
function DeptProjectsOverview({ allBuckets }) {
  var [noteModal, setNoteModal] = useState(null);
  var hasAny = ADDITIONAL_ROLES.some(function (r) {
    return (allBuckets[r.id] || []).some((project) => project.archived !== true);
  });
  if (!hasAny)
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.mu, padding: '40px 0', textAlign: 'center' } },
      'No department projects yet.'
    );
  var noteBtn = function (noteText, label) {
    if (!noteText || !noteText.trim()) return null;
    return /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function (e) {
          e.stopPropagation();
          setNoteModal({ label: label, note: noteText.trim() });
        },
        title: noteText.trim(),
        style: {
          fontFamily: MO,
          fontSize: 9,
          padding: '1px 6px',
          borderRadius: 3,
          cursor: 'pointer',
          border: '1px solid ' + C.te + '88',
          background: C.te + '18',
          color: C.te,
          flexShrink: 0,
          lineHeight: 1.4,
          maxWidth: 160,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        },
      },
      noteText.trim().length > 28 ? noteText.trim().slice(0, 28) + '...' : noteText.trim()
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { fontFamily: MO } },
    noteModal &&
      /*#__PURE__*/ React.createElement(
        Modal,
        {
          onClose: function () {
            setNoteModal(null);
          },
          width: 480,
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              padding: '16px 20px',
              borderBottom: '1px solid ' + C.bo,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 11, color: C.te, letterSpacing: 2 } },
            'NOTE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 12, color: C.mu, flex: 1, marginLeft: 12, marginRight: 12 } },
            noteModal.label
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setNoteModal(null);
              },
              style: {
                background: 'none',
                border: 'none',
                color: C.mu,
                cursor: 'pointer',
                fontSize: 14,
                padding: '0 4px',
              },
            },
            'X'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: '18px 20px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { fontFamily: MO, fontSize: 12, color: C.tx, lineHeight: 1.7, whiteSpace: 'pre-wrap' },
            },
            noteModal.note
          )
        )
      ),
    ADDITIONAL_ROLES.map(function (r) {
      var ps = (allBuckets[r.id] || []).filter((project) => project.archived !== true);
      if (ps.length === 0) return null;
      return /*#__PURE__*/ React.createElement(
        'div',
        { key: r.id, style: { marginBottom: 22 } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              fontSize: 11,
              color: C.bl,
              letterSpacing: 2,
              marginBottom: 8,
              paddingBottom: 4,
              borderBottom: '1px solid ' + C.bo,
            },
          },
          r.label.toUpperCase()
        ),
        ps.map(function (p) {
          var items = p.items || [];
          var doneCount = items.filter(function (i) {
            return i.type === 'milestone' ? i.status === 'done' || i.done : i.done;
          }).length;
          var pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
          var barCol = pct === 100 ? C.gr : pct >= 50 ? C.bl : C.mu;
          var milestones = items.filter(function (i) {
            return i.type === 'milestone';
          });
          var standaloneTasks = items.filter(function (i) {
            return i.type === 'task';
          });
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: p.id,
              style: {
                marginBottom: 10,
                padding: '10px 12px',
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: items.length ? 6 : 0,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontSize: 12, color: C.tx, flex: 1, fontWeight: 'bold' } },
                p.title
              ),
              noteBtn(p.description, p.title),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontSize: 9,
                    color: projectStatusColor(p),
                    border: '1px solid ' + projectStatusColor(p) + '44',
                    padding: '1px 5px',
                    borderRadius: 3,
                  },
                },
                STATUS_LABEL[p.status]
              ),
              items.length > 0 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 10, color: barCol, flexShrink: 0 } },
                  pct,
                  '%'
                )
            ),
            items.length > 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    height: 3,
                    background: C.bo,
                    borderRadius: 2,
                    overflow: 'hidden',
                    marginBottom: 8,
                  },
                },
                /*#__PURE__*/ React.createElement('div', {
                  style: { height: '100%', width: pct + '%', background: barCol, borderRadius: 2 },
                })
              ),
            milestones.map(function (ms) {
              var isDone = ms.status === 'done' || ms.done;
              var steps = ms.steps || [];
              var stepDone = steps.filter(function (s) {
                return s.done;
              }).length;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: ms.id,
                  style: { marginBottom: 5, borderLeft: '2px solid ' + C.pu + '55', paddingLeft: 8 },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: steps.length ? 3 : 0,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.pu, flexShrink: 0, width: 58, letterSpacing: 0 } },
                    'milestone'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontSize: 11,
                        color: isDone ? C.mu : C.tx,
                        flex: 1,
                        textDecoration: isDone ? 'line-through' : 'none',
                      },
                    },
                    ms.title
                  ),
                  noteBtn(ms.notes, 'Milestone: ' + ms.title),
                  ms.dueDate &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.yl, flexShrink: 0 } },
                      'due ',
                      fmtShortDate(ms.dueDate)
                    ),
                  steps.length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.mu, flexShrink: 0 } },
                      stepDone,
                      '/',
                      steps.length
                    ),
                  isDone &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.gr, flexShrink: 0 } },
                      'done'
                    )
                ),
                steps.map(function (st) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: st.id,
                      style: { display: 'flex', alignItems: 'center', gap: 6, padding: '1px 0 1px 16px' },
                    },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 8, color: st.done ? C.gr : C.mu, flexShrink: 0 } },
                      st.done ? '[x]' : '[ ]'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontSize: 10,
                          color: st.done ? C.mu : C.tx,
                          flex: 1,
                          textDecoration: st.done ? 'line-through' : 'none',
                        },
                      },
                      st.text
                    ),
                    noteBtn(st.notes, 'Step: ' + st.text)
                  );
                })
              );
            }),
            standaloneTasks.map(function (task) {
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: task.id,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '2px 0',
                    borderLeft: '2px solid ' + C.mu + '44',
                    paddingLeft: 8,
                    marginBottom: 3,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 9, color: C.mu, flexShrink: 0, width: 58 } },
                  'task'
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontSize: 11,
                      color: task.done ? C.mu : C.tx,
                      flex: 1,
                      textDecoration: task.done ? 'line-through' : 'none',
                    },
                  },
                  task.text
                ),
                noteBtn(task.notes, 'Task: ' + task.text),
                task.done &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.gr, flexShrink: 0 } },
                    'done'
                  )
              );
            })
          );
        })
      );
    })
  );
}
/**
 * DeptAuditLog — scrollable audit log display for department project changes.
 * Shows timestamped entries for all project create/edit/delete/status events.
 * @param {Object[]} log - Array of audit log entry objects {ts, action, detail}.
 */
function DeptAuditLog({ log }) {
  const [search, setSearch] = useState('');
  const entries = log.filter(function (e) {
    return search
      ? (e.who + e.action + e.what + e.bucket).toLowerCase().includes(search.toLowerCase())
      : true;
  });
  if (log.length === 0)
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.mu, padding: '40px 0', textAlign: 'center' } },
      'No audit entries yet. Changes made in leads.html will appear here.'
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { fontFamily: MO } },
    /*#__PURE__*/ React.createElement('input', {
      value: search,
      onChange: (e) => setSearch(e.target.value),
      placeholder: 'Search log...',
      style: {
        fontFamily: MO,
        fontSize: 12,
        background: C.ca,
        border: '1px solid ' + C.bo,
        borderRadius: 6,
        padding: '6px 10px',
        color: C.tx,
        outline: 'none',
        width: '100%',
        boxSizing: 'border-box',
        marginBottom: 12,
      },
    }),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontSize: 10, color: C.mu, marginBottom: 8 } },
      entries.length,
      ' ',
      entries.length === 1 ? 'entry' : 'entries'
    ),
    entries.map(function (e) {
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          key: e.id,
          style: {
            display: 'flex',
            gap: 8,
            alignItems: 'flex-start',
            padding: '6px 10px',
            borderRadius: 4,
            background: C.ca,
            border: '1px solid ' + C.bo,
            marginBottom: 4,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 10, color: C.mu, flexShrink: 0, minWidth: 130 } },
          e.ts
            ? new Date(e.ts).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              }) +
                ' ' +
                new Date(e.ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
            : ''
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.bl, flexShrink: 0, minWidth: 90, fontWeight: 'bold' } },
          e.who
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.or, flexShrink: 0, minWidth: 80 } },
          e.action
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 11, color: C.tx, flex: 1 } },
          e.what
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontSize: 10, color: C.mu, flexShrink: 0 } },
          e.bucket
        )
      );
    })
  );
}
/**
 * DeptProjectsIndexTab — top-level department projects tab with bucket routing.
 * Renders the Overview, per-bucket tabs, and Audit Log as sub-tabs.
 * Stores department projects and audit entries locally.
 * @param {Object} allBuckets - Map of all project buckets.
 * @param {Function} setAllBuckets - Update the full bucket map.
 * @param {Object[]} deptLog - Department audit log entries.
 */
function DeptProjectsIndexTab({ allBuckets, setAllBuckets, deptLog, setDeptLog, setSd, isCompact, initialOrigin }) {
  const [activeView, setActiveView] = useState(initialOrigin?.bucket || 'overview');
  const [initialProjectId] = useState(initialOrigin?.id);
  const setBucket = (bucketId, next) => {
    setAllBuckets((prev) => {
      const updated = { ...prev };
      updated[bucketId] = typeof next === 'function' ? next(prev[bucketId] || []) : next;
      var meta = updated._meta ? { ...updated._meta } : {};
      meta[bucketId] = new Date().toISOString();
      updated._meta = meta;
      return updated;
    });
  };
  const addAudit = (action, what, bucketId) => {
    var bucketLabel = '';
    for (var i = 0; i < ADDITIONAL_ROLES.length; i++) {
      if (ADDITIONAL_ROLES[i].id === bucketId) {
        bucketLabel = ADDITIONAL_ROLES[i].label;
        break;
      }
    }
    const entry = {
      id: nid(),
      who: 'Local user',
      action: action,
      what: what,
      bucket: bucketLabel || bucketId || '',
      ts: new Date().toISOString(),
    };
    const next = [entry, ...deptLog].slice(0, 500);
    setDeptLog(next);
    try {
      store.setItem('dps-dept-log', JSON.stringify(next));
    } catch (e) {}
  };
  const views = [
    ['overview', 'Overview'],
    ['log', 'Audit Log'],
    ...ADDITIONAL_ROLES.map((r) => [r.id, r.label]),
  ];
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 0,
          borderBottom: '1px solid ' + C.bo,
          marginBottom: 0,
          overflowX: 'auto',
          flexShrink: 0,
          alignItems: 'center',
        },
      },
      views.map(function (kl) {
        var k = kl[0];
        var l = kl[1];
        const isActive = activeView === k;
        const col = k === 'overview' ? C.te : k === 'log' ? C.yl : C.bl;
        return /*#__PURE__*/ React.createElement(
          'button',
          {
            key: k,
            onClick: () => setActiveView(k),
            style: {
              fontFamily: MO,
              fontSize: 11,
              fontWeight: 'bold',
              padding: '8px 14px',
              border: 'none',
              borderBottom: '2px solid ' + (isActive ? col : 'transparent'),
              background: isActive ? col + '11' : C.ca,
              color: isActive ? col : C.mu,
              cursor: 'pointer',
              transition: 'all .15s',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            },
          },
          l
        );
      }),
      /*#__PURE__*/ React.createElement('div', { style: { flex: 1 } })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '16px 0 0' } },
      activeView === 'overview' &&
        /*#__PURE__*/ React.createElement(DeptProjectsOverview, { allBuckets: allBuckets }),
      activeView === 'log' && /*#__PURE__*/ React.createElement(DeptAuditLog, { log: deptLog }),
      ADDITIONAL_ROLES.map((r) => {
        if (activeView !== r.id) return null;
        return /*#__PURE__*/ React.createElement(DeptBucketTab, {
          key: r.id,
          projects: allBuckets[r.id] || [],
          initialProjectId: initialOrigin?.bucket === r.id ? initialProjectId : undefined,
          setProjects: (next) => setBucket(r.id, next),
          onAudit: addAudit,
          bucketLabel: r.label,
          bucketId: r.id,
          setSd: setSd,
          isCompact: isCompact,
        });
      })
    )
  );
}

// ── BlockDefaultsEditorModal ───────────────────────────────────────────────────
