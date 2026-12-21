// ── Section 12: Schedule Tab ──
// Shows the daily schedule in 15-minute slots. The block editor links tasks to time slots, and coverage
// alerts use roster and absence data.

/**
 * Edits a time block in a scrollable panel anchored below the planner header.
 * Shows existing block contents, quick-add defaults, and tasks available to schedule.
 * @param {string} slot - Time slot label being edited (e.g. "8:00 AM").
 * @param {Object} timeBlocks - Full day timeBlocks map {slot: tasks[]}.
 * @param {Object[]} allTasks - All active tasks available to schedule.
 * @param {string[]} blockDefaults - Default task labels for quick-add.
 * @param {Function} onSaveDefaults - Persist updated block defaults.
 * @param {Function} onSave - Persist updated time block.
 * @param {Function} onClose - Modal close handler.
 * @param {Object} headerRef - Planner header element used to position the panel.
 */
function BlockEditor({ slot, timeBlocks, allTasks, blockDefaults, onSaveDefaults, onSave, onClose, headerRef }) {
  const slotIdx = ALL_TIME_SLOTS.indexOf(slot);
  const nextSlot = ALL_TIME_SLOTS[slotIdx + 1] || slot;
  const [startSlot, setStartSlot] = useState(slot);
  const [endSlot, setEndSlot] = useState(nextSlot);
  const [items, setItems] = useState(() =>
    slotArr(timeBlocks[slot]).map((entry) => {
      const item = typeof entry === 'string' ? { text: entry } : entry;
      return { item, text: item.text || '' };
    })
  );
  const [custom, setCustom] = useState('');
  const [selTaskId, setSelTaskId] = useState(null);
  const [flashId, setFlashId] = useState(null);
  const [showDefaultsEditor, setShowDefaultsEditor] = useState(false);
  const [top, setTop] = useState(12);
  useLayoutEffect(() => {
    const header = headerRef.current;
    const position = () => setTop(Math.max(12, Math.ceil(header.getBoundingClientRect().bottom) + 8));
    position();
    const observer = new ResizeObserver(position);
    observer.observe(header);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position);
    };
  }, [headerRef]);
  const triggerFlash = (id) => {
    setFlashId(null);
    setTimeout(() => setFlashId(id), 10);
  };
  const addItem = (text, itemId) => {
    const t = nz(text, custom).trim(),
      id = nz(itemId, selTaskId);
    if (!t) return;
    setItems((p) => [...p, { item: { text: t, itemId: id }, text: t }]);
    setCustom('');
    setSelTaskId(null);
  };
  const pickDefault = (text) => {
    triggerFlash('default-' + text);
    addItem(text, null);
    if (text === 'Lunch') {
      const si = ALL_TIME_SLOTS.indexOf(startSlot);
      const lunchEnd = si >= 0 ? ALL_TIME_SLOTS[Math.min(si + 4, ALL_TIME_SLOTS.length - 1)] : null;
      if (lunchEnd) {
        setEndSlot(lunchEnd);
      }
    }
  };
  const pickTask = (task) => {
    triggerFlash(task.id);
    addItem(task.text, task.id);
  };
  const removeItem = (idx) => setItems((p) => p.filter((_, i) => i !== idx));
  const editItemTitle = (index, text) => setItems((current) => {
    const { itemId } = current[index].item;
    return current.map((draft, position) =>
      position === index || (isTaskId(itemId) && String(itemId) === String(draft.item.itemId))
        ? { ...draft, text }
        : draft
    );
  });
  const canSave = items.every(({ text }) => text.trim());
  const save = () => {
    if (!canSave) return;
    const si = ALL_TIME_SLOTS.indexOf(startSlot),
      ei = ALL_TIME_SLOTS.indexOf(endSlot);
    const nb = { ...timeBlocks };
    const renames = new Map();
    const val = items.length ? items.map(({ item, text }) => {
      const title = text.trim();
      if (isTaskId(item.itemId) && title !== item.text) renames.set(String(item.itemId), title);
      return { ...item, text: title };
    }) : undefined;
    if (si >= 0 && ei > si) {
      for (let i = si; i < ei; i++) nb[ALL_TIME_SLOTS[i]] = val;
    } else if (si >= 0) {
      nb[ALL_TIME_SLOTS[si]] = val;
    }
    onSave(nb, renames);
    onClose();
  };
  const clearAll = () => {
    const si = ALL_TIME_SLOTS.indexOf(startSlot),
      ei = ALL_TIME_SLOTS.indexOf(endSlot);
    const nb = { ...timeBlocks };
    if (si >= 0 && ei > si) {
      for (let i = si; i < ei; i++) nb[ALL_TIME_SLOTS[i]] = undefined;
    } else if (si >= 0) {
      nb[ALL_TIME_SLOTS[si]] = undefined;
    }
    onSave(nb);
    onClose();
  };
  const inpStyle = {
    fontFamily: MO,
    fontSize: 12,
    background: '#1a1d26',
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '7px 10px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  };
  const tagStyle = (active) => ({
    fontFamily: MO,
    fontSize: 11,
    padding: '5px 10px',
    borderRadius: 5,
    cursor: 'pointer',
    border: '1px solid ' + (active ? C.or : C.bo),
    background: active ? C.or + '22' : C.ca,
    color: active ? C.or : C.tx,
    transition: 'all .12s',
  });
  const scheduledIds = new Set(
    Object.values(timeBlocks)
      .flatMap((v) => slotArr(v).map((i) => i.itemId))
      .filter(Boolean)
  );
  const unscheduled = [...allTasks].filter((t) => !scheduledIds.has(t.id)).sort(priSort);
  const scheduled = [...allTasks].filter((t) => scheduledIds.has(t.id)).sort(priSort);
  const sortedTasks = [...unscheduled, ...scheduled];
  return ReactDOM.createPortal(React.createElement(
    'div',
    {
      role: 'region',
      'aria-label': 'Block editor',
      className: 'dps-block-editor',
      onClick: (e) => e.stopPropagation(),
      style: {
        position: 'fixed',
        top,
        right: 'clamp(12px, 2vw, 24px)',
        width: 'min(50%, max(480px, 42%))',
        maxHeight: 'calc(100dvh - ' + (top + 12) + 'px)',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        background: '#1a1d26',
        border: '1px solid ' + C.or + '88',
        borderRadius: 10,
        zIndex: 500,
        boxShadow: '0 8px 32px rgba(0,0,0,.6)',
        fontFamily: MO,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '10px 14px',
          borderBottom: '1px solid ' + C.bo,
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: C.or, letterSpacing: 2 } },
        'BLOCK EDITOR'
      ),
      React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            disabled: !canSave,
            onClick: (e) => {
              flash(e);
              save();
            },
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '7px 12px',
              background: canSave ? C.or : C.bo,
              color: canSave ? '#000' : C.mu,
              border: 'none',
              borderRadius: 6,
              cursor: canSave ? 'pointer' : 'default',
              fontWeight: 'bold',
            },
          },
          'Save'
        ),
        slotArr(timeBlocks[startSlot]).length > 0 &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: clearAll,
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '7px 10px',
                background: 'transparent',
                color: C.rd,
                border: '1px solid ' + C.rd + '44',
                borderRadius: 6,
                cursor: 'pointer',
              },
            },
            'Clear All'
          ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            'aria-label': 'Close block editor',
            style: {
              background: 'none',
              border: 'none',
              color: C.mu,
              cursor: 'pointer',
              fontSize: 14,
              padding: '0 2px',
            },
          },
          '\u2715'
        )
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 14, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain' },
        role: 'region', 'aria-label': 'Block editor contents', tabIndex: 0 },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 115px), 1fr))',
          gap: 8, marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
            'START'
          ),
          /*#__PURE__*/ React.createElement(
            'select',
            {
              value: startSlot,
              onChange: (e) => {
                const v = e.target.value;
                setStartSlot(v);
                const si = ALL_TIME_SLOTS.indexOf(v),
                  ei = ALL_TIME_SLOTS.indexOf(endSlot);
                if (ei <= si) setEndSlot(ALL_TIME_SLOTS[Math.min(si + 1, ALL_TIME_SLOTS.length - 1)]);
              },
              style: inpStyle,
            },
            ALL_TIME_SLOTS.map((s) => /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s))
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
            'END'
          ),
          /*#__PURE__*/ React.createElement(
            'select',
            { value: endSlot, onChange: (e) => setEndSlot(e.target.value), style: inpStyle },
            ALL_TIME_SLOTS.slice(ALL_TIME_SLOTS.indexOf(startSlot) + 1).map((s) =>
              /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s)
            )
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 4 } },
          'CUSTOM'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6 } },
          /*#__PURE__*/ React.createElement('input', {
            value: custom,
            onChange: (e) => {
              setCustom(e.target.value);
              setSelTaskId(null);
            },
            onKeyDown: (e) => e.key === 'Enter' && addItem(),
            placeholder: 'Type custom and press Enter or +',
            style: {
              flex: 1,
              minWidth: 0,
              fontFamily: MO,
              fontSize: 12,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '7px 8px',
              outline: 'none',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => addItem(),
              disabled: !custom.trim(),
              style: {
                fontFamily: MO,
                fontSize: 13,
                padding: '7px 10px',
                background: custom.trim() ? C.or : C.mu,
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: custom.trim() ? 'pointer' : 'default',
                fontWeight: 'bold',
                flexShrink: 0,
              },
            },
            '+'
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2 } },
            'DEFAULTS'
          ),
          onSaveDefaults &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setShowDefaultsEditor(true);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  padding: '1px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: C.mu,
                  cursor: 'pointer',
                  lineHeight: 1,
                },
              },
              '\u270E'
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
          (blockDefaults || DEFAULTS).map((d) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                key: d,
                onClick: () => pickDefault(d),
                className: flashId === 'default-' + d ? 'dps-flash' : '',
                style: tagStyle(!selTaskId && custom === d),
              },
              d
            )
          )
        )
      ),
      showDefaultsEditor &&
        onSaveDefaults &&
        /*#__PURE__*/ React.createElement(BlockDefaultsEditorModal, {
          current: blockDefaults || DEFAULTS,
          onSave: function (arr) {
            onSaveDefaults(arr);
            setShowDefaultsEditor(false);
          },
          onClose: function () {
            setShowDefaultsEditor(false);
          },
        }),
      items.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 12 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 } },
            'IN THIS BLOCK'
          ),
          items.map(({ text }, i) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: i,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 8px',
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  marginBottom: 4,
                },
              },
              React.createElement('input', {
                type: 'text',
                'aria-label': items.length === 1 ? 'Block title' : 'Block title ' + (i + 1),
                placeholder: 'Block title',
                value: text,
                onChange: (event) => editItemTitle(i, event.target.value),
                style: { ...inpStyle, flex: 1, minWidth: 0, fontSize: 11, padding: '4px 6px' },
              }),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => removeItem(i),
                  style: {
                    background: 'none',
                    border: 'none',
                    color: C.mu,
                    cursor: 'pointer',
                    fontSize: 12,
                    flexShrink: 0,
                    padding: '0 2px',
                  },
                  onMouseEnter: (e) => (e.currentTarget.style.color = C.rd),
                  onMouseLeave: (e) => (e.currentTarget.style.color = C.mu),
                },
                '\u2715'
              )
            )
          )
        ),
      sortedTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 12 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 6 } },
            'ADD FROM TASKS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              role: 'group',
              'aria-label': 'Tasks available for this block',
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
              },
            },
            sortedTasks.map((task) => {
              const active = selTaskId === task.id,
                isSched = scheduledIds.has(task.id);
              const col = { High: C.rd, Medium: C.yl, Low: C.gr }[task.priority] || C.mu;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: task.id,
                  onClick: () => pickTask(task),
                  className: flashId === task.id ? 'dps-flash' : '',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '6px 8px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    border: '1px solid ' + (active ? C.or : isSched ? C.bo + '88' : C.bo),
                    background: active ? C.or + '22' : isSched ? C.bg : C.ca,
                    color: active ? C.or : isSched ? C.mu : C.tx,
                    textAlign: 'left',
                    width: '100%',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 6,
                    lineHeight: 1.4,
                    opacity: isSched ? 0.5 : 1,
                  },
                },
                /*#__PURE__*/ React.createElement('span', {
                  style: {
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: isSched ? C.mu : col,
                    flexShrink: 0,
                    marginTop: 4,
                    display: 'inline-block',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { flex: 1, wordBreak: 'break-word' } },
                  task.isMainTask && React.createElement('span', { style: { color: C.te, marginRight: 6 } }, 'Master'),
                  todoTaskTitle(task.text)
                ),
                isSched &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 8, color: C.mu, flexShrink: 0, marginTop: 3 } },
                    '\u2713'
                  )
              );
            })
          )
        )
    )
  ), document.body);
}

// ── CoverageAlertPanel ────────────────────────────────────────────────────────
/**
 * CoverageAlertPanel — alert banner shown when agents have coverage gaps.
 * Inspects the agent roster for the given date and lists coverage issues.
 * @param {Object[]} agents - Full agent roster array.
 * @param {string} date - Current date string (YYYY-MM-DD).
 */
function CoverageAlertPanel({ agents, date, nowMin }) {
  const TODAY = localISO();
  var gridDate = date || TODAY;
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(null);
  const absences = (() => {
    try {
      return JSON.parse(store.getItem('dps-absences') || '{}');
    } catch (e) {
      return {};
    }
  })();
  const [sampleTime,setSampleTime]=useState('');
  useEffect(()=>setSampleTime(''),[gridDate]);
  const minute=coverageMinute(sampleTime)??(gridDate===TODAY&&Number.isFinite(nowMin)?nowMin:720);
  const duringHours=minute>=420&&minute<1140;
  const active=agents.filter(a=>onScheduleOn(a,gridDate));
  const qMins=(()=>{try{return JSON.parse(store.getItem('dps-queue-minimums')||'null')||{};}catch(e){return {};}})();
  const lunchOmit=(()=>{try{return JSON.parse(store.getItem('dps-lunch-omit-'+gridDate)||'{}');}catch(e){return {};}})();
  const rows=active.map(a=>coverageAgentDay(a,gridDate,active,absences,lunchOmit));
  const hasSchedule=rows.some(m=>m.baseS!==null&&m.baseE!==null&&m.baseS<m.baseE);
  const qStats=coverageQueueStats(rows,QUEUES,gridDate,minute,qMins);
  const {missingOpeners,missingClosers}=coverageBoundaryGaps(rows);
  const lateAgents=rows.filter(m=>m.isLate&&m.s!==null&&minute<m.s).map(m=>({agent:m.a,rec:m.lateRec,shift:coverageShiftOn(m.a,gridDate)}));
  const alertCount =
    (duringHours && hasSchedule ? qStats.filter(s=>s.available===0||s.available<s.min||s.pct<90).length : 0) +
    missingOpeners.length +
    missingClosers.length +
    lateAgents.length;
  var dayLabel =
    gridDate === TODAY
      ? 'TODAY'
      : new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  var dayRecs = absences[gridDate] || [];
  var sickCount = 0,
    ptoCount = 0,
    approvedCount = 0,
    swapRecs = 0,
    earlyCount = 0,
    lateCount = 0;
  dayRecs.forEach(function (r) {
    if (typeof r === 'string') {
      sickCount++;
      return;
    }
    if (r.kind === 'swap') {
      swapRecs++;
    } else if (r.absenceType === 'Sick') {
      sickCount++;
    } else if (r.absenceType === 'PTO') {
      ptoCount++;
    } else if (r.absenceType === 'Approved Time Off') {
      approvedCount++;
    } else if (r.kind === 'early') {
      earlyCount++;
    } else if (r.kind === 'late') {
      lateCount++;
    }
  });
  var swapPairCount = Math.round(swapRecs / 2);
  const levelColor = (pct, present, min) =>
    pct === 0 ? C.rd : present < min ? C.rd : pct < 90 ? C.yl : C.gr;
  const levelLabel = (pct, present, min) =>
    pct === 0 ? '⛔ ZERO' : present < min ? '🔴 DANGER' : pct < 90 ? '🟡 THIN' : '✓';
  const agentQueues = (a) =>
    QUEUES.filter(q=>coverageQueueOn(a,q.id,gridDate))
      .map((q) => q.label.split('/')[0].trim())
      .join(', ') || 'None';
  const doCopy = (text, key) => {
    navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };
  const fmtT = (t) => {
    if (!t) return '—';
    const [h, m] = t.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${h12}:${String(m || 0).padStart(2, '0')} ${ap}`;
  };
  const copyNote = (agent, role, dayOf) => {
    const lines = [
      `⚠ ${role.toUpperCase()} ${dayOf ? 'OUT' : 'COVERAGE NEEDED'} — ${new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}`,
      `Agent: ${agent.name}`,
      `Shift: ${fmtT(getShiftFor(agent, gridDate).start)} – ${fmtT(getShiftFor(agent, gridDate).end)}`,
      `Queues: ${agentQueues(agent)}`,
      dayOf && role === 'Opener'
        ? `Note: Same-day opener replacement not available. Notify team.`
        : `Action: Same-day closer replacement still possible. Contact team lead.`,
    ];
    doCopy(lines.join('\n'), agent.id);
  };
  const panelBorder = alertCount > 0 ? C.rd + '66' : C.gr + '44';
  const btnS = (active) => ({
    fontFamily: MO,
    fontSize: 10,
    padding: '4px 8px',
    background: active ? C.gr + '22' : C.ca,
    border: '1px solid ' + (active ? C.gr : C.bo),
    borderRadius: 4,
    color: active ? C.gr : C.mu,
    cursor: 'pointer',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: { marginBottom: 12, border: '1px solid ' + panelBorder, borderRadius: 8, overflow: 'hidden' },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: () => setOpen((p) => !p),
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: C.ca,
          cursor: 'pointer',
          userSelect: 'none',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 10,
              color: alertCount > 0 ? C.rd : C.gr,
              letterSpacing: 2,
              fontWeight: 'bold',
            },
          },
          '\uD83D\uDCCA DEPT COVERAGE'
        ),
        alertCount > 0
          ? /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  background: C.rd + '22',
                  border: '1px solid ' + C.rd + '66',
                  borderRadius: 4,
                  padding: '1px 8px',
                  color: C.rd,
                },
              },
              alertCount,
              ' alert',
              alertCount > 1 ? 's' : ''
            )
          : /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 9, color: C.gr } },
              !hasSchedule ? 'No scheduled shifts' : !duringHours ? 'Outside coverage hours' : '\u2713 Nominal'
            ),
        sickCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.gr,
                background: C.gr + '18',
                border: '1px solid ' + C.gr + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            sickCount + ' sick'
          ),
        ptoCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            ptoCount + ' PTO'
          ),
        approvedCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            approvedCount + ' approved'
          ),
        swapPairCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.te,
                background: C.te + '18',
                border: '1px solid ' + C.te + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            swapPairCount + (swapPairCount === 1 ? ' swap' : ' swaps')
          ),
        earlyCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.yl,
                background: C.yl + '18',
                border: '1px solid ' + C.yl + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            earlyCount + ' early'
          ),
        lateCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.yl,
                background: C.yl + '18',
                border: '1px solid ' + C.yl + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            lateCount + ' late'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
        open ? '▲' : '▼'
      )
    ),
    open &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { padding: '10px 12px', background: C.su } },
        React.createElement('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:8,color:C.mu,fontSize:10}},
          React.createElement('label',null,'Coverage at ',React.createElement('input',{type:'time',value:coverageClock(minute)||'12:00',onChange:e=>setSampleTime(e.target.value),style:{background:C.ca,color:C.tx,border:'1px solid '+C.bo,colorScheme:'dark'}})),
          sampleTime&&React.createElement('button',{type:'button',style:snapshotButtonStyle,onClick:()=>setSampleTime('')},'Reset time'),
          'Estimated available / scheduled · planned lunch (30 min) and logged training excluded',!duringHours?' · Outside normal hours':'',gridDate<TODAY?' · Undated legacy history may be incomplete.':''),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill,minmax(155px,1fr))',
              gap: 8,
              marginBottom: missingOpeners.length || missingClosers.length ? 10 : 0,
            },
          },
          qStats.map(({ q, base, present, available, pct, min }) => {
            const applicable=duringHours&&hasSchedule;
            const col = applicable?levelColor(pct, available, min):C.mu;
            const flagged=applicable&&(available===0||pct<90||available<min);
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: q.id,
                style: {
                  background: C.ca,
                  border: '1px solid ' + (flagged ? col + '55' : C.bo),
                  borderRadius: 6,
                  padding: '8px 10px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 3,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                  q.label.split('/')[0].trim().toUpperCase()
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: col, fontWeight: 'bold' } },
                  applicable?levelLabel(pct, available, min):'—'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 5 } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: { fontFamily: MO, fontSize: 20, fontWeight: 'bold', color: col, lineHeight: 1 },
                  },
                  available
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                  '/ ',
                  base,
                  ' scheduled · ', present, ' present'
                ),
                min > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginLeft: 4 } },
                    'min ',
                    min
                  ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: col, marginLeft: 'auto' } },
                  applicable?pct+'%':'—'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { height: 4, background: C.bo, borderRadius: 2 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    height: '100%',
                    width: Math.min(100,pct) + '%',
                    background: col,
                    borderRadius: 2,
                    transition: 'width .3s',
                  },
                })
              )
            );
          })
        ),
        missingOpeners.map((agent) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: agent.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#1a0d0d',
                border: '1px solid ' + C.rd + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.rd, letterSpacing: 2, marginBottom: 2 } },
                '🔴 OPENER OUT — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                agent.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(getShiftFor(agent, gridDate).start),
                ' \u2013 ',
                fmtT(getShiftFor(agent, gridDate).end),
                ' \xB7 ',
                agentQueues(agent)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.rd, marginTop: 2 } },
                'Same-day replacement not available'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: () => copyNote(agent, 'Opener', true), style: btnS(copied === agent.id) },
              copied === agent.id ? '✓ Copied' : '📋 Copy Note'
            )
          )
        ),
        missingClosers.map((agent) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: agent.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#1a1200',
                border: '1px solid ' + C.yl + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 2, marginBottom: 2 } },
                '🟡 CLOSER OUT — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                agent.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(getShiftFor(agent, gridDate).start),
                ' \u2013 ',
                fmtT(getShiftFor(agent, gridDate).end),
                ' \xB7 ',
                agentQueues(agent)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, marginTop: 2 } },
                'Same-day replacement still possible'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: () => copyNote(agent, 'Closer', true), style: btnS(copied === agent.id) },
              copied === agent.id ? '✓ Copied' : '📋 Copy Note'
            )
          )
        ),
        lateAgents.map(function (item) {
          var a = item.agent;
          var rec = item.rec;
          var shift = item.shift;
          var arrivalStr = rec.time ? fmtTime(rec.time) : 'unknown time';
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: a.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#0d1520',
                border: '1px solid ' + C.bl + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 2, marginBottom: 2 } },
                '🔵 LATE IN — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                a.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(shift.start),
                ' \u2013 ',
                fmtT(shift.end),
                ' \xB7 ',
                agentQueues(a)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.bl, marginTop: 2 } },
                'Arriving at ' + arrivalStr
              )
            )
          );
        }),
        alertCount === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.gr, padding: '4px 0' } },
            '✓ All queues have sufficient coverage for ' + dayLabel + '.'
          )
      )
  );
}
/**
 * ScheduleTab — visual 15-minute schedule grid for the current day.
 * Renders time blocks, allows block editing via BlockEditor, and shows
 * coverage alerts for the agent roster.
 * @param {Object} timeBlocks - Map of time slot labels to scheduled task arrays.
 * @param {Function} getTaskPriority - Reads the current priority of a task linked to a block.
 * @param {Object[]} agents - Agent roster for coverage checking.
 * @param {boolean} isCompact - Compact layout mode flag.
 * @param {string} date - Current date string (YYYY-MM-DD).
 */
function ScheduleTab({
  timeBlocks,
  tasks,
  blockTaskOptions,
  getScheduledTaskState,
  done,
  dismissed = [],
  timerLogs,
  timerDefs = [],
  deferred = {},
  agents = [],
  blockDefaults,
  onSaveDefaults,
  onUpdateTime,
  isCompact,
  date,
  features = {},
  editSlot,
  setEditSlot,
  headerRef,
}) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [compactSidebarOpen, setCompactSidebarOpen] = useState(false);
  const [nowMin, setNowMin] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });
  const [nowLabel, setNowLabel] = useState(() =>
    new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
  const slotRefs = useRef({});
  const [overlays, setOverlays] = useState([]);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const dragState = useRef(null);
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      setNowMin(n.getHours() * 60 + n.getMinutes());
      setNowLabel(n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
    };
    const ms = 60000 - (Date.now() % 60000);
    let iv;
    const to = setTimeout(() => {
      tick();
      iv = setInterval(tick, 60000);
    }, ms);
    return () => {
      clearTimeout(to);
      clearInterval(iv);
    };
  }, []);
  const deferredTaskIds = new Set(Object.keys(deferred).map(String));
  const pMin = (t) => {
    if (!t) return null;
    const m12 = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (m12) {
      let h = parseInt(m12[1]),
        mn = parseInt(m12[2]);
      const ap = m12[3].toUpperCase();
      if (ap === 'PM' && h !== 12) h += 12;
      if (ap === 'AM' && h === 12) h = 0;
      return h * 60 + mn;
    }
    const m24 = t.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
      let h = parseInt(m24[1]);
      if (h >= 1 && h <= 7) h += 12;
      return h * 60 + parseInt(m24[2]);
    }
    return null;
  };
  const timerColor = (type) => {
    const d = timerDefs.find((x) => x.logType === type);
    if (d) return timerDefColor(d);
    return type === 'Away'
      ? C.rd
      : type === 'Training'
        ? C.pu
        : type === 'Watching'
          ? C.bl
          : type === 'Pull Calls'
            ? C.yl
            : null;
  };
  const legendDefs = timerDefs.filter((d) =>
    timerVisibleOn(
      d,
      date,
      (timerLogs || []).some((r) => r.type === d.logType)
    )
  );
  useEffect(() => {
    const out = [];
    (timerLogs || []).forEach((log, li) => {
      const ls = pMin(log.startTime);
      if (ls === null) return;
      const le = ls + (parseInt(log.duration) || 0);
      const col = timerColor(log.type);
      if (!col) return;
      let fi = -1,
        la = -1;
      SCHEDULE_GRID_SLOTS.forEach((s, i) => {
        const sm = slotToMin(s);
        if (ls < sm + 15 && le > sm) {
          if (fi === -1) fi = i;
          la = i;
        }
      });
      if (fi === -1) return;
      const firstEl = slotRefs.current[SCHEDULE_GRID_SLOTS[fi]];
      const lastEl = slotRefs.current[SCHEDULE_GRID_SLOTS[la]];
      if (!firstEl || !lastEl) return;
      const fsm = slotToMin(SCHEDULE_GRID_SLOTS[fi]);
      const lsm = slotToMin(SCHEDULE_GRID_SLOTS[la]);
      const fh = firstEl.offsetHeight;
      const lh = lastEl.offsetHeight;
      const topPx = firstEl.offsetTop + Math.max(0, ((ls - fsm) / 15) * fh);
      var botFrac = le >= lsm + 15 ? 1 : Math.min(1, (le - lsm) / 15);
      const botPx = lastEl.offsetTop + botFrac * lh;
      out.push({ col, top: topPx, height: Math.max(6, botPx - topPx), key: li });
    });
    setOverlays(out);
  }, [timerLogs, timerDefs, timeBlocks]);
  const removeSlotItem = (slot, idx, e) => {
    e.stopPropagation();
    const cur = slotArr(timeBlocks[slot]),
      nb = { ...timeBlocks },
      next = cur.filter((_, i) => i !== idx);
    nb[slot] = next.length > 0 ? next : undefined;
    onUpdateTime(nb);
  };
  const doneSet = new Set((done || []).map(String));
  const dismissedSet = new Set((dismissed || []).map(String));
  const deferredSet = new Set(Object.keys(deferred || {}).map(String));
  const scheduledIds = new Set(
    Object.values(timeBlocks)
      .flatMap((v) => slotArr(v).map((i) => i.itemId))
      .filter(isTaskId)
  );
  const scheduledTaskStates = new Map([...scheduledIds].map((id) => [String(id), getScheduledTaskState(id)]));
  const visible = tasks.filter(
    (t) => !doneSet.has(String(t.id)) && !dismissedSet.has(String(t.id)) && !deferredSet.has(String(t.id))
  );
  const unscheduled = visible.filter((t) => !scheduledIds.has(t.id)).sort(priSort);
  const scheduledSB = visible.filter((t) => scheduledIds.has(t.id)).sort(priSort);
  const sidebarTasks = [...unscheduled, ...scheduledSB];
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { position: 'relative' } },
    /*#__PURE__*/ React.createElement(
      'h2',
      { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: '0 0 6px' } },
      'Time Block Your Day'
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 13, color: C.mu, margin: '0 0 14px' } },
      'Click any slot to assign tasks. Multiple items per slot supported.'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 10,
          justifyContent: 'space-between',
          marginBottom: 12,
          flexWrap: 'wrap',
        },
      },
      sidebarTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            className: 'dps-wide-schedule-toggle',
            onClick: () => setShowSidebar((p) => !p),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 12px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + (showSidebar ? C.or : C.bo),
              background: showSidebar ? C.or + '22' : C.ca,
              color: showSidebar ? C.or : C.mu,
            },
          },
          showSidebar ? 'Hide Tasks ▸' : 'Show Tasks ◂'
        ),
      sidebarTasks.length > 0 && React.createElement('button', {
        type: 'button', className: 'dps-auto-schedule-toggle', style: snapshotButtonStyle,
        'aria-expanded': compactSidebarOpen, onClick: () => setCompactSidebarOpen((open) => !open),
      }, compactSidebarOpen ? 'Hide Tasks' : 'Show Tasks')
    ),
    features.deptCoverage !== false &&
      /*#__PURE__*/ React.createElement(CoverageAlertPanel, { agents: agents, date: date, nowMin }),
    features.timers !== false &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            marginBottom: 8,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
            padding: '4px 12px',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 12, flexWrap: 'wrap' } },
          legendDefs
            .map((d) => ({ c: timerDefColor(d), l: d.label }))
            .map((x) =>
              /*#__PURE__*/ React.createElement(
                'span',
                { key: x.l, style: { display: 'flex', alignItems: 'center', gap: 5 } },
                /*#__PURE__*/ React.createElement('span', {
                  style: {
                    width: 3,
                    height: 14,
                    background: x.c,
                    borderRadius: 2,
                    display: 'inline-block',
                  },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: x.c } },
                  x.l
                )
              )
            )
        )
      ),
    editSlot &&
      /*#__PURE__*/ React.createElement('div', {
        onClick: () => setEditSlot(null),
        style: { position: 'fixed', inset: 0, zIndex: 499 },
      }),
    /*#__PURE__*/ React.createElement(
      'div',
      { className: 'dps-schedule-grid', style: { display: 'flex', gap: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { className: 'dps-schedule-main', style: { flex: 1, minWidth: 0 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { position: 'relative' } },
          SCHEDULE_GRID_SLOTS.map((slot) => {
            const m = slotToMin(slot),
              isCurrentSlot = nowMin >= m && nowMin < m + 15;
            const measuredSlotH = (slotRefs.current[slot] && slotRefs.current[slot].offsetHeight) || 40;
            const nowOffset = isCurrentSlot ? Math.round(((nowMin - m) / 15) * measuredSlotH) : null;
            const slotItems = slotArr(timeBlocks[slot]);
            const isEditing = editSlot === slot,
              hasItems = slotItems.length > 0;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: slot,
                ref: (el) => {
                  slotRefs.current[slot] = el;
                },
                style: {
                  position: 'relative',
                  minHeight: 40,
                  borderTop: '1px solid ' + C.bo + '66',
                  background: C.bg,
                },
              },
              isCurrentSlot &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: nowOffset,
                      height: 1,
                      background: '#22d3ee',
                      zIndex: 3,
                      pointerEvents: 'none',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        position: 'absolute',
                        right: 6,
                        top: -9,
                        fontFamily: MO,
                        fontSize: 9,
                        color: '#22d3ee',
                        background: C.bg,
                        padding: '0 4px',
                        lineHeight: '16px',
                        whiteSpace: 'nowrap',
                      },
                    },
                    nowLabel
                  )
                ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    position: 'absolute',
                    top: -9,
                    left: 8,
                    fontFamily: MO,
                    fontSize: 10,
                    color: C.mu,
                    background: C.bg,
                    padding: '0 4px',
                    lineHeight: '18px',
                    zIndex: 2,
                    whiteSpace: 'nowrap',
                  },
                },
                slot
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    marginLeft: 78,
                    paddingTop: 4,
                    paddingBottom: 4,
                    minHeight: 36,
                    paddingRight: 4,
                  },
                },
                hasItems
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
                      slotItems.map((item, idx) => {
                        const isItemDeferred = item.itemId && deferredTaskIds.has(String(item.itemId));
                        const taskState = scheduledTaskStates.get(String(item.itemId));
                        const isDone = taskState?.done;
                        const crossedOut = isItemDeferred || isDone;
                        const priority = taskState?.priority;
                        const priorityColor = Object.hasOwn(PD, priority) ? PD[priority] : null;
                        const itemKey = slot + '-' + idx;
                        const isHov = hoveredItem === itemKey;
                        const isDragTarget = dragOver && dragOver.slot === slot && dragOver.idx === idx;
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: idx,
                            title: priorityColor ? priority + ' priority' : undefined,
                            draggable: !isItemDeferred,
                            onMouseEnter: () => setHoveredItem(itemKey),
                            onMouseLeave: () => setHoveredItem(null),
                            onDragStart: (e) => {
                              dragState.current = { slot, idx };
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', '');
                            },
                            onDragOver: (e) => {
                              e.preventDefault();
                              if (!dragState.current || dragState.current.slot !== slot) return;
                              setDragOver({ slot, idx });
                            },
                            onDrop: (e) => {
                              e.preventDefault();
                              if (!dragState.current || dragState.current.slot !== slot) return;
                              const { idx: fi } = dragState.current;
                              if (fi === idx) return;
                              const cur = slotArr(timeBlocks[slot]);
                              const next = [...cur];
                              const [moved] = next.splice(fi, 1);
                              next.splice(idx, 0, moved);
                              onUpdateTime({ ...timeBlocks, [slot]: next });
                              dragState.current = null;
                              setDragOver(null);
                            },
                            onDragEnd: () => {
                              dragState.current = null;
                              setDragOver(null);
                            },
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '4px 8px',
                              background: priorityColor ? priorityColor + '2b' : (isDragTarget || isEditing ? C.su : C.ca),
                              border: isDragTarget
                                ? '1px solid ' + C.or + '66'
                                : isEditing
                                  ? '1px solid ' + C.or + '44'
                                  : '1px solid transparent',
                              borderRadius: 4,
                              opacity: isItemDeferred ? 0.35 : isDone ? 0.65 : 1,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 13,
                                color: C.mu,
                                cursor: 'grab',
                                flexShrink: 0,
                                opacity: isHov && !isItemDeferred ? 1 : 0,
                                transition: 'opacity .12s',
                                userSelect: 'none',
                                padding: '0 2px',
                              },
                            },
                            '\u283F'
                          ),
                          isItemDeferred &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                title: 'Deferred',
                                style: {
                                  fontFamily: MO,
                                  fontSize: 8,
                                  color: C.bl,
                                  border: '1px solid ' + C.bl + '44',
                                  borderRadius: 2,
                                  padding: '0 3px',
                                  flexShrink: 0,
                                },
                              },
                              'defer'
                            ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              onClick: () => setEditSlot(slot),
                              style: {
                                fontFamily: MO,
                                fontSize: 12,
                                color: crossedOut ? C.mu : C.tx,
                                flex: 1,
                                cursor: 'pointer',
                                lineHeight: 1.4,
                                textDecoration: crossedOut ? 'line-through' : 'none',
                              },
                            },
                            item.text
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: (e) => removeSlotItem(slot, idx, e),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                lineHeight: 1,
                                padding: '2px 5px',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: 3,
                                color: C.mu,
                                cursor: 'pointer',
                                flexShrink: 0,
                                transition: 'all .15s',
                              },
                              onMouseEnter: (e) => {
                                e.currentTarget.style.color = C.rd;
                                e.currentTarget.style.borderColor = C.rd + '44';
                                e.currentTarget.style.background = '#2a1515';
                              },
                              onMouseLeave: (e) => {
                                e.currentTarget.style.color = C.mu;
                                e.currentTarget.style.borderColor = 'transparent';
                                e.currentTarget.style.background = 'transparent';
                              },
                            },
                            '\u2715'
                          )
                        );
                      }),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          onClick: () => setEditSlot(slot),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            color: C.or + '88',
                            cursor: 'pointer',
                            padding: '2px 8px',
                            lineHeight: 1.4,
                          },
                        },
                        '+ add more\u2026'
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 4, minHeight: 28 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          onClick: () => setEditSlot(slot),
                          style: {
                            fontFamily: MO,
                            fontSize: 12,
                            color: C.mu + '66',
                            padding: '5px 8px',
                            cursor: 'pointer',
                            flex: 1,
                            background: isEditing ? C.su : 'transparent',
                            border: isEditing ? '1px solid ' + C.or : '1px solid transparent',
                            borderRadius: 4,
                            minHeight: 28,
                            display: 'flex',
                            alignItems: 'center',
                          },
                        },
                        'click to add\u2026'
                      )
                    )
              )
            );
          }),
          features.timers !== false &&
            overlays.map((o) =>
              /*#__PURE__*/ React.createElement('div', {
                key: o.key,
                style: {
                  position: 'absolute',
                  left: 0,
                  top: o.top,
                  height: o.height,
                  width: 5,
                  background: o.col,
                  boxShadow: '0 0 8px ' + o.col + 'cc',
                  borderRadius: '0 2px 2px 0',
                  zIndex: 4,
                  pointerEvents: 'none',
                },
              })
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              borderTop: '1px solid ' + C.bo + '66',
              position: 'relative',
              height: 18,
              marginBottom: 2,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                position: 'absolute',
                top: -9,
                left: 8,
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                background: C.bg,
                padding: '0 4px',
                lineHeight: '18px',
              },
            },
            SCHEDULE_GRID_END
          )
        )
      ),
      sidebarTasks.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-schedule-tasks', 'data-wide-open': showSidebar, 'data-auto-open': compactSidebarOpen,
            role: 'region', 'aria-label': 'Schedule tasks', style: { width: 180, flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                letterSpacing: 2,
                marginBottom: 8,
                paddingBottom: 6,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            'TASKS'
          ),
          sidebarTasks.map((item) => {
            const sched = scheduledIds.has(item.id);
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: item.id,
                style: {
                  display: 'flex',
                  gap: 6,
                  alignItems: 'flex-start',
                  marginBottom: 5,
                  padding: '5px 8px',
                  borderRadius: 5,
                  background: sched ? '#1a1c22' : 'transparent',
                  border: sched ? '1px solid ' + C.bo : '1px solid transparent',
                  opacity: sched ? 0.5 : 1,
                },
              },
              sched
                ? /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 9, color: C.gr, flexShrink: 0, marginTop: 2, fontFamily: MO } },
                    '\u2713'
                  )
                : /*#__PURE__*/ React.createElement(Dot, { p: item.priority, size: 7 }),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    flex: 1,
                    lineHeight: 1.4,
                    color: sched ? C.mu : C.tx,
                    textDecoration: sched ? 'line-through' : 'none',
                  },
                },
                item.text
              )
            );
          }),
          scheduledIds.size > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  color: C.mu,
                  marginTop: 8,
                  paddingTop: 6,
                  borderTop: '1px solid ' + C.bo,
                },
              },
              scheduledIds.size,
              ' of ',
              sidebarTasks.length,
              ' scheduled'
            )
        )
    ),
    editSlot &&
      /*#__PURE__*/ React.createElement(BlockEditor, {
        key: editSlot,
        slot: editSlot,
        headerRef,
        timeBlocks: timeBlocks,
        allTasks: blockTaskOptions,
        blockDefaults: blockDefaults,
        onSaveDefaults: onSaveDefaults,
        onSave: onUpdateTime,
        onClose: () => setEditSlot(null),
      })
  );
}

