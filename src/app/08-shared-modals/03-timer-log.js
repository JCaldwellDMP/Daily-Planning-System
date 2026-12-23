function timerRowsAfterReset(rows, logType) {
  return rows.filter((row) => row.type !== logType || row.source === 'dept');
}

/** Finds an unlinked row produced by stopping the built-in Training timer. */
function recordedTrainingTimer(state, date, id) {
  if (!isPlannerDate(date) || !isTaskId(id)) return null;
  return (state['timerLogs-' + date] || []).find((row) =>
    row.id === id && row.timerId === 'training' && row.type === 'Training' && !row.source && row.duration > 0
  ) || null;
}

/** Converts the existing timer row into a linked session without adding a new row. */
function linkRecordedTrainingTimer(state, date, id) {
  const entry = recordedTrainingTimer(state, date, id);
  if (!entry) return state;
  const key = 'timerLogs-' + date;
  return { ...state, [key]: state[key].map((row) => row === entry ? { ...row, source: 'dept' } : row) };
}

/** Removes a session’s row from its saved day and cleans up any older copies with the same ID. */
function removeLinkedTrainingTimerLog(state, id, savedDate) {
  if (!isTaskId(id)) return state;
  const keys = new Set(['timerLogs-' + savedDate, ...Object.keys(state).filter((key) => key.startsWith('timerLogs-'))]);
  let next = state;
  for (const key of keys) {
    const rows = state[key];
    if (!Array.isArray(rows)) continue;
    const remaining = rows.filter((row) => row.source !== 'dept' || String(row.id) !== String(id));
    if (remaining.length === rows.length) continue;
    if (next === state) next = { ...state };
    next[key] = remaining;
  }
  return next;
}

/** Places a linked entry on its session date after clearing its previous placement. */
function saveLinkedTrainingTimerLog(state, id, startTime, endTime, duration, savedDate) {
  if (!isTaskId(id) || !isPlannerDate(savedDate) || !Number.isFinite(duration) || duration <= 0) return state;
  const next = removeLinkedTrainingTimerLog(state, id, savedDate);
  const key = 'timerLogs-' + savedDate;
  const entry = { id, type: 'Training', startTime, endTime, duration, source: 'dept' };
  const minutes = (row) => {
    const [hours, mins] = (row.startTime || '').split(':').map(Number);
    return hours * 60 + (mins || 0);
  };
  return { ...next, [key]: [...(next[key] || []), entry].sort((a, b) => minutes(a) - minutes(b)) };
}

/**
 * TimerLogModal — timer log editor for categorizing tracked time blocks.
 * Displays Away, Training, Watchlist, and Pull timer totals with log entries.
 * @param {Object[]} logs - Array of timer log entries for the day.
 * @param {Function} onSave - Persist updated logs.
 * @param {Function} onReset - Clear the selected timer’s live and manual entries.
 */
function TimerLogModal({
  logs,
  onSave,
  onClose,
  timerDefs = [],
  visibleDefs = [],
  timerMsMap = {},
  todayStr,
  logDate,
  reviewTarget,
  onSaveDefs,
  onReset,
}) {
  const t2m = (t) => {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return h * 60 + (m || 0);
  };
  const m2t = (m) => {
    const mm = ((m % 1440) + 1440) % 1440;
    return String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
  };
  const calcEnd = (start, dur) => m2t(t2m(start) + (parseInt(dur) || 0));
  const calcDur = (start, end) => {
    const d = t2m(end) - t2m(start);
    return d < 0 ? d + 1440 : d;
  };
  const initRow = (r) => ({
    ...r,
    endTime: r.endTime || calcEnd(r.startTime, r.duration),
    notes: r.notes || '',
  });
  const parseT = (t) => {
    if (!t) return 0;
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
      return parseInt(m24[1]) * 60 + parseInt(m24[2]);
    }
    return 0;
  };
  const sortRows = (rs) => [...rs].sort((a, b) => parseT(a.startTime) - parseT(b.startTime));
  const [rows, setRows] = useState(() => sortRows(logs.map(initRow)));
  const [saved, setSaved] = useState(true);
  const reviewRef=useRef(null);
  useEffect(()=>{if(reviewTarget)reviewRef.current?.scrollIntoView({block:'center'});},[reviewTarget]);
  const [noteEditIdx, setNoteEditIdx] = useState(null);
  const rowTotal = (d) =>
    rows.filter((r) => r.type === d.logType).reduce((s, r) => s + (parseInt(r.duration) || 0), 0) * 60000;
  const [showSettings, setShowSettings] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(C.te);
  const [newShorthand, setNewShorthand] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [setErr, setSetErr] = useState('');
  const [rename, setRename] = useState(null);
  const isRetired = (d) => !!d.retiredDate && d.retiredDate <= todayStr;
  const activeDefs = timerDefs.filter((d) => !isRetired(d));
  const retiredDefs = timerDefs.filter(isRetired);
  const moveDef = (id, dir) => {
    const act = timerDefs.map((d, i) => [d, i]).filter(([d]) => !isRetired(d));
    const pos = act.findIndex(([d]) => d.id === id),
      to = pos + dir;
    if (pos < 0 || to < 0 || to >= act.length) return;
    const n = [...timerDefs];
    const x = act[pos][1],
      y = act[to][1];
    const t = n[x];
    n[x] = n[y];
    n[y] = t;
    onSaveDefs(n);
  };
  const retireDef = (d) => {
    if (
      !window.confirm(
        'Retire "' +
          d.label +
          '"?\n\nIt leaves the timer bar starting today. Every past day, log and total stays exactly as it is.'
      )
    )
      return;
    onSaveDefs(timerDefs.map((x) => (x.id === d.id ? { ...x, retiredDate: todayStr } : x)));
  };
  const addDef = () => {
    const name = newName.trim();
    const error = timerNameError(timerDefs, name);
    if (error) {
      setSetErr(error);
      return;
    }
    const id = 't' + Date.now().toString(36);
    onSaveDefs([
      ...timerDefs,
      {
        id: id,
        key: id,
        label: name,
        barLabel: newShorthand.trim(),
        description: newDescription.trim(),
        logType: name,
        color: newColor,
        addedDate: todayStr,
        retiredDate: null,
      },
    ]);
    setNewName('');
    setNewShorthand('');
    setNewDescription('');
    setSetErr('');
  };
  const saveTimerName = (event, def) => {
    event.preventDefault();
    const name = rename.value.trim();
    const error = timerNameError(timerDefs, name, def.id);
    if (error) {
      setRename({ ...rename, error });
      return;
    }
    // Logs, counters, and linked department sessions still reference the original timer identity.
    onSaveDefs(timerDefs.map((timer) => timer.id === def.id ? { ...timer, label: name, barLabel: rename.shorthand.trim(), color: rename.color, description: rename.description.trim() } : timer));
    setRename(null);
  };
  const upField = (i, k, v) => {
    setRows((p) => {
      let n = [...p];
      const row = { ...n[i], [k]: v };
      if (['startTime','endTime','duration'].includes(k)) delete row.elapsedMs;
      if (k === 'type') row.timerId = timerDefs.find(d=>d.logType===v)?.id || undefined;
      if (k === 'startTime') row.endTime = calcEnd(v, row.duration);
      if (k === 'endTime') row.duration = calcDur(row.startTime, v);
      if (k === 'duration') row.endTime = calcEnd(row.startTime, v);
      n[i] = row;
      return k === 'startTime' ? sortRows(n) : n;
    });
    setSaved(false);
  };
  const add = () => {
    setRows((p) =>
      sortRows([
        ...p,
        initRow({
          id: nid(),
          type: (visibleDefs[0] && visibleDefs[0].logType) || 'Away',
          startTime: '08:00',
          duration: 30,
        }),
      ])
    );
    setSaved(false);
  };
  const del = (i) => {
    setRows((p) => p.filter((_, j) => j !== i));
    setSaved(false);
  };
  const save = () => {
    onSave(rows);
    setSaved(true);
  };
  const defByLogType = new Map(timerDefs.map((def) => [def.logType, def]));
  const labelForLogType = (type) => defByLogType.get(type)?.label || type;
  const tc = (t) => {
    const d = defByLogType.get(t);
    return d ? timerDefColor(d) : C.mu;
  };
  const inp = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '5px 7px',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };
  const h = React.createElement;
  const editTimerButton = (def) => h('button', {
    type: 'button',
    onClick: () => setRename({ id: def.id, value: def.label, shorthand: def.barLabel === def.label ? '' : (def.barLabel || ''), color: timerDefColor(def), description: def.description || '', error: '' }),
    style: { ...inp, width: 'auto', fontSize: 10, padding: '3px 8px', cursor: 'pointer' },
    'aria-label': 'Rename ' + def.label,
  }, 'Edit');
  const nameEditor = (def) => rename?.id === def.id && h('form', {
    onSubmit: (event) => saveTimerName(event, def),
    style: { flex: '1 0 100%', minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  },
    h('input', {
      'aria-label': 'New name for ' + def.label,
      'aria-invalid': Boolean(rename.error),
      value: rename.value, autoFocus: true,
      onFocus: (event) => event.target.select(),
      onChange: (event) => setRename({ id: def.id, value: event.target.value, error: '' }),
      onKeyDown: (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          setRename(null);
        }
      },
      style: { ...inp, width: 'auto', flex: '1 1 140px', minWidth: 0 },
    }),
    h('input', { 'aria-label': 'Timer shorthand', placeholder: 'Optional shorthand', value: rename.shorthand, onChange: e => setRename({...rename,shorthand:e.target.value}), style: {...inp,flex:'1 1 120px',width:'auto'} }),
    h('input', { 'aria-label': 'Timer color', type:'color', value: rename.color, onChange:e=>setRename({...rename,color:e.target.value}), style:{width:40,height:30} }),
    h('textarea', { 'aria-label': 'Timer description', placeholder:'Timer description', value:rename.description, onChange:e=>setRename({...rename,description:e.target.value}), style:{...inp,flexBasis:'100%'} }),
    h('button', { type: 'submit', style: { ...inp, width: 'auto', cursor: 'pointer', color: C.te } }, 'Save'),
    h('button', {
      type: 'button', onClick: () => setRename(null), style: { ...inp, width: 'auto', cursor: 'pointer' },
    }, 'Cancel'),
    rename.error && h('div', { role: 'alert', style: { flexBasis: '100%', color: C.rd, fontSize: 11 } }, rename.error));
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 680, maxH: '95vh', flex: true },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '16px 20px',
          borderBottom: '1px solid ' + C.bo,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.or, fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
          '\u23F1 TIMER LOG'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.tx, fontFamily: MO, fontSize: 15, fontWeight: 'bold' } },
          'Session History \u2014 ' + (logDate === todayStr ? 'Today' : fmtShortDate(logDate))
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6 } },
        /*#__PURE__*/ React.createElement(
          Btn,
          { onClick: () => { setRename(null); setShowSettings((v) => !v); }, style: { padding: '4px 10px' } },
          showSettings ? '← Log' : '⚙ Timers'
        ),
        /*#__PURE__*/ React.createElement(
          Btn,
          { onClick: onClose, style: { padding: '4px 10px' } },
          '\u2715'
        )
      )
    ),
    showSettings
      ? /*#__PURE__*/ React.createElement(
          'div',
          { style: { overflowY: 'auto', flex: 1, padding: '16px 20px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, marginBottom: 8 } },
            'ACTIVE TIMERS \u2014 top to bottom is left to right on the timer bar'
          ),
          activeDefs.map((d, i) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: d.id,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 6,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                },
              },
              /*#__PURE__*/ React.createElement('span', {
                style: {
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: timerDefColor(d),
                  flexShrink: 0,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, flex: 1 } },
                d.label
              ),
              editTimerButton(d),
              h('button',{type:'button',style:{...inp,width:'auto'},title:'Copy timer description',onClick:()=>navigator.clipboard.writeText(d.description||'')},'Copy description'),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => moveDef(d.id, -1),
                  disabled: i === 0,
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '2px 8px',
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: i === 0 ? 'default' : 'pointer',
                    opacity: i === 0 ? 0.4 : 1,
                  },
                },
                '\u25B2'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => moveDef(d.id, 1),
                  disabled: i === activeDefs.length - 1,
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '2px 8px',
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: i === activeDefs.length - 1 ? 'default' : 'pointer',
                    opacity: i === activeDefs.length - 1 ? 0.4 : 1,
                  },
                },
                '\u25BC'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => retireDef(d),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 10px',
                    background: '#2a1515',
                    border: '1px solid ' + C.rd + '44',
                    borderRadius: 4,
                    color: C.rd,
                    cursor: 'pointer',
                  },
                },
                'Retire'
              ),
              nameEditor(d)
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, margin: '18px 0 8px' },
            },
            'ADD A TIMER'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement('input', {
              value: newName,
              onChange: (e) => {
                setNewName(e.target.value);
                setSetErr('');
              },
              onKeyDown: (e) => {
                if (e.key === 'Enter') addDef();
              },
              placeholder: 'Timer name',
              style: {
                fontFamily: MO,
                fontSize: 12,
                background: C.ca,
                color: C.tx,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '6px 8px',
                outline: 'none',
                flex: '1 1 160px',
              },
            }),
            /*#__PURE__*/ React.createElement('input', {
              type: 'color',
              'aria-label': 'Custom timer color',
              value: newColor,
              onChange: (e) => setNewColor(e.target.value),
              style: {
                width: 40,
                height: 30,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                background: C.ca,
                padding: 0,
                cursor: 'pointer',
              },
            }),
            h('input', { 'aria-label':'New timer shorthand', placeholder:'Optional shorthand', value:newShorthand,onChange:e=>setNewShorthand(e.target.value),style:{...inp,flex:'1 1 120px',width:'auto'} }),
            h('textarea',{ 'aria-label':'New timer description',placeholder:'Timer description',value:newDescription,onChange:e=>setNewDescription(e.target.value),style:inp }),
            /*#__PURE__*/ React.createElement(OBtn, { onClick: addDef }, '+ Add')
          ),
          h('div', {
            role: 'group', 'aria-label': 'Preset timer colors',
            style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 },
          }, TIMER_COLOR_PRESETS.map(([label, color]) => h('button', {
            key: label, type: 'button', title: label, 'aria-label': label, 'aria-pressed': newColor === color,
            onClick: () => setNewColor(color),
            style: {
              width: 24, height: 24, background: color, cursor: 'pointer', borderRadius: 5,
              border: `2px solid ${newColor === color ? C.tx : C.bo}`,
              color: C.bg, fontFamily: MO, fontWeight: 'bold',
            },
          }, newColor === color ? '\u2713' : null))),
          setErr &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginTop: 6 } },
              setErr
            ),
          retiredDefs.length > 0 &&
            /*#__PURE__*/ React.createElement(
              React.Fragment,
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    color: C.mu,
                    letterSpacing: 1,
                    margin: '18px 0 8px',
                  },
                },
                'RETIRED \u2014 history is kept on every day they existed'
              ),
              retiredDefs.map((d) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: d.id,
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 6,
                      opacity: 0.7,
                      border: '1px dashed ' + C.bo,
                      borderRadius: 6,
                      padding: '6px 10px',
                    },
                  },
                  /*#__PURE__*/ React.createElement('span', {
                    style: {
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: timerDefColor(d),
                      flexShrink: 0,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 12, color: C.tx, flex: 1 } },
                    d.label
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                    'retired ',
                    d.retiredDate
                  ),
                  editTimerButton(d),
                  nameEditor(d)
                )
              )
            )
        )
      : /*#__PURE__*/ React.createElement(
          React.Fragment,
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '20px 20px 0', flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))',
                  gap: 10,
                  marginBottom: 20,
                },
              },
              visibleDefs
                .map((d) => ({
                  label: d.label.toUpperCase() + ' TOTAL',
                  ms: (timerMsMap[d.id] || 0) + rowTotal(d),
                  color: timerDefColor(d),
                  type: d.id,
                  logType: d.logType,
                  name: d.label,
                }))
                .map((x) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: x.type,
                      style: {
                        background: C.ca,
                        border: '1px solid ' + x.color + '44',
                        borderRadius: 8,
                        padding: '12px 0 8px',
                        textAlign: 'center',
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 18, fontWeight: 'bold', color: x.color } },
                      fmtMs(x.ms)
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.mu,
                          letterSpacing: 2,
                          marginTop: 4,
                          marginBottom: 8,
                        },
                      },
                      x.label
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          if (
                            window.confirm(
                              'Reset the ' + x.name + ' timer and clear its live and manual entries for this date? ' +
                              'Linked training sessions will stay.'
                            )
                          ) {
                            setRows((current) => timerRowsAfterReset(current, x.logType));
                            onReset(x.type);
                          }
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 10px',
                          background: 'transparent',
                          border: '1px solid ' + C.bo,
                          borderRadius: 4,
                          color: C.mu,
                          cursor: 'pointer',
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.color = C.rd;
                          e.currentTarget.style.borderColor = C.rd + '66';
                          e.currentTarget.style.background = '#2a1515';
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.color = C.mu;
                          e.currentTarget.style.borderColor = C.bo;
                          e.currentTarget.style.background = 'transparent';
                        },
                      },
                      '\u21BA Reset'
                    )
                  )
                )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'grid',
                  gridTemplateColumns: '110px 1fr 1fr 80px 80px 28px 30px',
                  gap: 6,
                  paddingBottom: 6,
                  borderBottom: '1px solid ' + C.bo,
                },
              },
              ['TIMER', 'START', 'END', 'DUR (MIN)', 'STATUS', '', ''].map((h, hi) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  { key: h + hi, style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                  h
                )
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { overflowY: 'auto', flex: 1, padding: '8px 20px 0' } },
            rows.map((r, i) =>
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: r.id,
                  ref:r.id===reviewTarget?reviewRef:undefined,
                  style: {
                    display: 'grid',
                    gridTemplateColumns: '110px 1fr 1fr 80px 80px 28px 30px',
                    gap: 6,
                    alignItems: 'center',
                    marginBottom: 7,
                    opacity: r.source === 'dept' ? 0.75 : 1,
                    outline:r.id===reviewTarget?'2px solid '+C.yl:undefined,
                  },
                },
                r.source === 'dept'
                  ? /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '4px 6px',
                          borderRadius: 5,
                          border: '1px solid ' + C.pu + '66',
                          color: C.pu,
                          background: C.pu + '11',
                        },
                      },
                      '\uD83D\uDD17 ' + labelForLogType(r.type)
                    )
                  : /*#__PURE__*/ React.createElement(
                      'select',
                      {
                        value: r.type,
                        onChange: (e) => upField(i, 'type', e.target.value),
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          background: C.ca,
                          color: tc(r.type),
                          border: '1px solid ' + tc(r.type),
                          borderRadius: 5,
                          padding: '5px 6px',
                          outline: 'none',
                        },
                      },
                      [
                        ...visibleDefs.map((d) => d.logType),
                        ...(visibleDefs.some((d) => d.logType === r.type) ? [] : [r.type]),
                      ].map((t) => /*#__PURE__*/ React.createElement('option', { key: t, value: t }, labelForLogType(t)))
                    ),
                /*#__PURE__*/ React.createElement(TimePicker, {
                  value: r.startTime || '',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'startTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement(TimePicker, {
                  value: r.endTime || '',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'endTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'number',
                  value: r.duration,
                  min: 0,
                  onChange:
                    r.source === 'dept'
                      ? undefined
                      : (e) => upField(i, 'duration', parseInt(e.target.value) || 0),
                  readOnly: r.source === 'dept',
                  style: { ...inp, opacity: r.source === 'dept' ? 0.6 : 1 },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  r.source === 'dept' ? 'Dept. Log' : r.needsReview ? h('button',{type:'button',onClick:()=>upField(i,'needsReview',false),title:'Confirm corrected session, then Save Changes',style:{...inp,color:C.yl,padding:2,fontSize:10}},'Needs Review · Confirm') : 'Completed'
                ),
                r.source === 'dept'
                  ? /*#__PURE__*/ React.createElement('span', null)
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          setNoteEditIdx(i);
                        },
                        title: r.notes ? 'Edit notes' : 'Add notes',
                        style: {
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: '2px',
                          opacity: r.notes ? 1 : 0.4,
                          color: r.notes ? C.yl : C.mu,
                        },
                      },
                      '\uD83D\uDCDD'
                    ),
                r.source === 'dept'
                  ? /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, textAlign: 'center' } },
                      '\u2014'
                    )
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          del(i);
                        },
                        style: {
                          background: '#2a1515',
                          border: '1px solid ' + C.rd + '44',
                          borderRadius: 5,
                          color: C.rd,
                          cursor: 'pointer',
                          padding: '5px 6px',
                          fontFamily: MO,
                          fontSize: 11,
                        },
                      },
                      '\u2715'
                    )
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 20px',
                borderTop: '1px solid ' + C.bo,
                flexShrink: 0,
              },
            },
            /*#__PURE__*/ React.createElement(Btn, { onClick: add }, '+ Add Session'),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 10, alignItems: 'center' } },
              saved &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 12, color: C.gr } },
                  '\u2713 Saved'
                ),
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: save, disabled: saved },
                '\uD83D\uDCBE Save Changes'
              ),
              /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Close')
            )
          )
        ),
    noteEditIdx !== null &&
      rows[noteEditIdx] &&
      /*#__PURE__*/ React.createElement(TimerLogNoteModal, {
        value: rows[noteEditIdx].notes || '',
        onClose: () => setNoteEditIdx(null),
        onSave: (v) => {
          upField(noteEditIdx, 'notes', v);
          setNoteEditIdx(null);
        },
      })
  );
}
