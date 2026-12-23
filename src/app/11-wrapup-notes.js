// ── Section 13: Wrap Up Tab ──
// Builds an end-of-day summary from tasks and timers. Saved summaries feed Day History and Stats.

/**
 * WrapUpTab — end-of-day summary and time-log wrap-up tab.
 * Aggregates task completion, timer totals, and schedule highlights into
 * a summary card that can be saved to the history store.
 * @param {string} ds - Current date string (YYYY-MM-DD).
 * @param {Function} onSaveSummary - Persist the generated daily summary.
 * @param {boolean} isMobile - Mobile layout mode flag.
 */
function WrapUpTab({
  tasks,
  dayTasks = tasks,
  done,
  timeBlocks,
  timerDefs = [],
  timerMsMap = {},
  awayMs,
  trainMs,
  watchMs,
  pullMs,
  timerLogs,
  ds,
  sums,
  onSaveSummary,
  isMobile,
  deferred = {},
}) {
  const [saved, setSaved] = useState(!!sums[ds]);
  const doneSet = new Set(done);
  const deferredSet = new Set(Object.keys(deferred).map(String));
  const activeTasks = tasks.filter((i) => !deferredSet.has(String(i.id)) && !i.subtaskMovedTo);
  const compItems = activeTasks.filter((i) => doneSet.has(i.id));
  const undoItems = activeTasks.filter((i) => !doneSet.has(i.id));
  const pct = activeTasks.length > 0 ? Math.round((compItems.length / activeTasks.length) * 100) : 0;
  const logAway =
    timerLogs.filter((r) => r.type === 'Away').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) * 60000;
  const logTrain =
    timerLogs.filter((r) => r.type === 'Training').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const logWatch =
    timerLogs.filter((r) => r.type === 'Watching').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const logPull =
    timerLogs.filter((r) => r.type === 'Pull Calls').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const saveSummary = () => {
    onSaveSummary({
      dateKey: ds,
      dateLabel: fmtDate(ds),
      savedAt: new Date().toISOString(),
      completed: compItems,
      undone: undoItems,
      timerTotals: Object.assign(
        {
          away: awayMs + logAway,
          training: trainMs + logTrain,
          watching: watchMs + logWatch,
          pulling: pullMs + logPull,
        },
        (function () {
          var cu = buildCustomTimerTotals(timerDefs, timerMsMap, timerLogs);
          return cu ? { custom: cu } : {};
        })()
      ),
      snapshot: { tasks: dayTasks, done, timeBlocks: timeBlocks || {}, deferred },
    });
    setSaved(true);
  };
  const [copyStyle, setCopyStyle] = useState('plain');
  const [copyPlatform, setCopyPlatform] = useState('email');
  const [copied, setCopied] = useState(false);
  const fmtMsShort = (ms) => {
    const tot = Math.floor(ms / 1000),
      m = Math.floor(tot / 60),
      h = Math.floor(m / 60);
    return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
  };
  const awayTotal = awayMs + logAway;
  const trainTotal = trainMs + logTrain;
  const watchTotal = watchMs + logWatch;
  const pullTotal = pullMs + logPull;
  const shown = {
    away: builtinTimerShown(timerDefs, 'away', ds, awayTotal > 0),
    training: builtinTimerShown(timerDefs, 'training', ds, trainTotal > 0),
    watching: builtinTimerShown(timerDefs, 'watching', ds, watchTotal > 0),
    pull: builtinTimerShown(timerDefs, 'pull', ds, pullTotal > 0),
  };
  const customTimers = timerDefs
    .filter((d) => !BUILTIN_TIMER_IDS[d.id])
    .map((d) => {
      const ms =
        (timerMsMap[d.id] || 0) +
        timerLogs.filter((r) => r.type === d.logType).reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
          60000;
      return { def: d, label: d.label, color: timerDefColor(d), ms: ms };
    })
    .filter((t) => timerVisibleOn(t.def, ds, t.ms > 0));
  const timerList = [
    ['Training', trainTotal, 'training'],
    ['Watching', watchTotal, 'watching'],
    ['Pull Calls', pullTotal, 'pull'],
    ['Away', awayTotal, 'away'],
  ]
    .filter((x) => shown[x[2]])
    .map(([label, ms, id]) => [timerDisplayLabel(timerDefs, id, label), ms])
    .concat(customTimers.map((t) => [t.label, t.ms]));
  const timerLines = timerList.map(
    (x) => '  ' + (x[0] + ':').padEnd(Math.max(11, x[0].length + 2)) + fmtMsShort(x[1])
  );
  const generateCopy = () => {
    const dateStr = fmtDate(ds);
    const pctStr = pct + '%';
    const priTag = (i) => (i.priority ? '[' + i.priority[0] + '] ' : '');
    if (copyStyle === 'minimal') {
      return copyPlatform === 'teams'
        ? `📅 EOD ${ds}: ✅ ${compItems.length}/${activeTasks.length} (${pctStr}) | 🎓 ${fmtMsShort(trainTotal)} | 👁 ${fmtMsShort(watchTotal)} | 🚶 ${fmtMsShort(awayTotal)}${customTimers.map((t) => ' | ' + t.label + ' ' + fmtMsShort(t.ms)).join('')}`
        : `EOD Update ${dateStr} — ${compItems.length}/${activeTasks.length} tasks (${pctStr}). ${timerList.map((x) => x[0] + ' ' + fmtMsShort(x[1])).join(', ')}.`;
    }
    if (copyStyle === 'plain') {
      if (copyPlatform === 'teams') {
        const L = [`📅 **EOD Update — ${dateStr}**`, ''];
        if (compItems.length) {
          L.push(`✅ **Completed (${compItems.length}):**`);
          compItems.forEach((i) => L.push('  • ' + i.text));
          L.push('');
        }
        if (undoItems.length) {
          L.push(`⏳ **Carrying Forward (${undoItems.length}):**`);
          undoItems.forEach((i) => L.push('  • ' + i.text));
          L.push('');
        }
        L.push('⏱ ' + timerList.map((x) => x[0] + ': ' + fmtMsShort(x[1])).join(' | '));
        L.push(`📊 Day completion: ${pctStr}`);
        return L.join('\n');
      } else {
        const L = [
          `Subject: EOD Update — ${dateStr}`,
          '',
          `Here's my end of day update for ${dateStr}:`,
          '',
        ];
        if (compItems.length) {
          L.push(`Completed (${compItems.length}):`);
          compItems.forEach((i) => L.push('  ✓ ' + i.text));
          L.push('');
        }
        if (undoItems.length) {
          L.push(`Left for tomorrow (${undoItems.length}):`);
          undoItems.forEach((i) => L.push('  · ' + i.text));
          L.push('');
        }
        L.push('Time breakdown:', ...timerLines, '', `Completion: ${pctStr}`);
        return L.join('\n');
      }
    } // structured
    if (copyPlatform === 'teams') {
      const L = [`📅 **DAILY WRAP-UP — ${dateStr}**`, ''];
      L.push(`✅ **COMPLETED ${compItems.length}/${activeTasks.length} — ${pctStr}**`);
      compItems.forEach((i) => L.push('  [✓] ' + priTag(i) + i.text));
      if (undoItems.length) {
        L.push('');
        L.push(`⏳ **LEFT UNDONE (${undoItems.length})**`);
        undoItems.forEach((i) => L.push('  [ ] ' + priTag(i) + i.text));
      }
      L.push('', '⏱ **TIMER SUMMARY**', ...timerLines);
      return L.join('\n');
    } else {
      const sep = '─'.repeat(42);
      const L = [`Subject: Daily Wrap-Up — ${dateStr}`, '', sep, `DAILY WRAP-UP — ${dateStr}`, sep, ''];
      L.push(`COMPLETED (${compItems.length}/${activeTasks.length} — ${pctStr})`);
      compItems.forEach((i) => L.push('  [✓] ' + priTag(i) + i.text));
      if (undoItems.length) {
        L.push('');
        L.push(`LEFT UNDONE (${undoItems.length})`);
        undoItems.forEach((i) => L.push('  [ ] ' + priTag(i) + i.text));
      }
      L.push('', 'TIMER SUMMARY', ...timerLines, '', sep);
      return L.join('\n');
    }
  };
  const doCopy = () => {
    const text = generateCopy();
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
  };
  useEffect(() => {
    setSaved(!!sums[ds]);
  }, [ds, sums]);
  const AM = '#f59e0b';
  const hml = (items) => {
    const h = items.filter((i) => i.priority === 'High').length,
      m = items.filter((i) => i.priority === 'Medium').length,
      l = items.filter((i) => i.priority === 'Low').length;
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', justifyContent: 'center', gap: 8, marginTop: 5 } },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.rd } },
        h,
        'H'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        '\xB7'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.yl } },
        m,
        'M'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        '\xB7'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.gr } },
        l,
        'L'
      )
    );
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'h2',
      { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: '0 0 6px' } },
      'Wrap Up'
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 13, color: C.mu, margin: '0 0 20px' } },
      'Review your day, save a summary, and carry unfinished work forward.'
    ),
    deferredSet.size > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            fontFamily: MO,
            fontSize: 11,
            color: C.bl,
            background: '#0d1520',
            border: '1px solid ' + C.bl + '44',
            borderRadius: 6,
            padding: '8px 14px',
            marginBottom: 14,
          },
        },
        '\u23ED ',
        deferredSet.size,
        ' deferred task',
        deferredSet.size !== 1 ? 's' : '',
        " excluded from today's counts and summary."
      ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3,1fr)',
          gap: 10,
          marginBottom: 16,
        },
      },
      [
        { l: 'STARTED WITH', v: activeTasks.length, c: C.or, items: activeTasks },
        { l: 'COMPLETED', v: compItems.length, c: C.gr, items: compItems },
        { l: 'LEFT UNDONE', v: undoItems.length, c: AM, items: undoItems },
      ].map((x) =>
        /*#__PURE__*/ React.createElement(
          'div',
          {
            key: x.l,
            style: {
              background: C.ca,
              border: '1px solid ' + (x.l === 'LEFT UNDONE' ? AM + '55' : C.bo),
              borderRadius: 8,
              padding: '14px 8px 10px',
              textAlign: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: isMobile ? 22 : 28, color: x.c, fontWeight: 'bold' } },
            x.v
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: isMobile ? 8 : 9,
                color: x.l === 'LEFT UNDONE' ? AM : C.mu,
                letterSpacing: isMobile ? 1 : 2,
                marginTop: 4,
              },
            },
            x.l
          ),
          hml(x.items)
        )
      )
    ),
    [
      { label: 'TRAINING TIME', ms: trainMs + logTrain, color: C.pu, k: 'training' },
      { label: 'WATCHING DEPT', ms: watchMs + logWatch, color: C.bl, k: 'watching' },
      { label: 'PULL CALLS', ms: pullMs + logPull, color: C.yl, k: 'pull' },
      { label: 'TIME AWAY', ms: awayMs + logAway, color: C.rd, k: 'away' },
    ]
      .filter((x) => shown[x.k])
      .map((x) => ({ ...x, label: timerDisplayLabel(timerDefs, x.k, x.label).toUpperCase() }))
      .concat(customTimers.map((t) => ({ label: t.label.toUpperCase(), ms: t.ms, color: t.color })))
      .map((x) =>
        /*#__PURE__*/ React.createElement(
          'div',
          {
            key: x.label,
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: C.ca,
              border: `1px solid ${C.bo}`,
              borderRadius: 6,
              padding: '11px 16px',
              marginBottom: 8,
              flexWrap: 'wrap',
              gap: 6,
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.tx, letterSpacing: 1 } },
            x.label
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 13, color: x.color, fontWeight: 'bold' } },
            fmtMs(x.ms)
          )
        )
      ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', justifyContent: 'space-between', marginBottom: 6, marginTop: 4 } },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.tx } },
        'Day completion'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.or } },
        pct,
        '%'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { height: 4, background: C.bo, borderRadius: 2, marginBottom: 20 } },
      /*#__PURE__*/ React.createElement('div', {
        style: {
          height: '100%',
          width: `${pct}%`,
          background: C.or,
          borderRadius: 2,
          transition: 'width .5s',
        },
      })
    ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: (e) => {
          flash(e);
          saveSummary();
        },
        style: {
          display: 'block',
          width: '100%',
          fontFamily: MO,
          fontSize: 14,
          fontWeight: 'bold',
          padding: '15px',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          marginBottom: 8,
          background: saved ? C.gr : C.or,
          color: '#fff',
          transition: 'all .3s',
        },
      },
      saved ? '☑ SAVED — Click to Overwrite' : "💾 SAVE TODAY'S SUMMARY"
    ),
    saved &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu, textAlign: 'center', marginBottom: 8 } },
        'Last saved at ',
        new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        ' \xB7 ',
        compItems.length,
        ' task',
        compItems.length !== 1 ? 's' : '',
        ' complete'
      ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2, marginBottom: 10 } },
        '\uD83D\uDCE4 EOD REPORT'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: '1 1 140px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'STYLE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4 } },
            [
              ['plain', 'Plain'],
              ['structured', 'Structured'],
              ['minimal', 'Minimal'],
            ].map(([v, l]) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: v,
                  onClick: () => setCopyStyle(v),
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '5px 0',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (copyStyle === v ? C.or : C.bo),
                    background: copyStyle === v ? C.or + '22' : C.ca,
                    color: copyStyle === v ? C.or : C.mu,
                    transition: 'all .12s',
                  },
                },
                l
              )
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: '1 1 100px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'PLATFORM'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4 } },
            [
              ['email', 'Email'],
              ['teams', 'Teams'],
            ].map(([v, l]) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: v,
                  onClick: () => setCopyPlatform(v),
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '5px 0',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (copyPlatform === v ? C.bl : C.bo),
                    background: copyPlatform === v ? C.bl + '22' : C.ca,
                    color: copyPlatform === v ? C.bl : C.mu,
                    transition: 'all .12s',
                  },
                },
                l
              )
            )
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            flash(e);
            doCopy();
          },
          style: {
            display: 'block',
            width: '100%',
            fontFamily: MO,
            fontSize: 12,
            padding: '10px',
            border: `1px solid ${copied ? C.gr : C.bo}`,
            borderRadius: 6,
            cursor: 'pointer',
            background: copied ? C.gr + '22' : C.ca,
            color: copied ? C.gr : C.tx,
            transition: 'all .3s',
          },
        },
        copied ? '✓ COPIED TO CLIPBOARD' : '↑ COPY EOD REPORT'
      )
    )
  );
}

// ── Section 14: Notes Tab ──
// Manages tagged planner notes. The planner supplies the daily records and saves changes through its
// normal storage path.

/**
 * NotesTab — personal free-form notes tab with persistent per-day entries.
 * Supports add, edit, delete, and pin operations on note cards.
 * @param {Object[]} notes - Array of note objects {id, text, pinned, ts}.
 * @param {Function} onUpdateNotes - Persist updated notes array.
 * @param {number} fontSize - Base font size in pixels for note content.
 */
function NotesTab({ notes = [], onUpdateNotes, fontSize }) {
  const PRESET_TAGS = ['Idea', 'Observation', 'FYI'];
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [editId, setEditId] = useState(null);
  const [editBody, setEditBody] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editCustom, setEditCustom] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [search, setSearch] = useState('');
  const activeTag = tag === 'custom' ? customTag.trim() : tag;
  const editActiveTag = editTag === 'custom' ? editCustom.trim() : editTag;
  const addNote = () => {
    if (!body.trim()) return;
    const note = {
      id: nid(),
      body: body.trim(),
      tag: activeTag || '',
      createdAt: new Date().toISOString(),
    };
    onUpdateNotes([note, ...notes]);
    setBody('');
    setTag('');
    setCustomTag('');
  };
  const deleteNote = (id) => {
    const note=notes.find(n=>n.id===id);
    if (note && confirmPlannerDeletion('note',note.body)) onUpdateNotes(notes.filter(n=>n.id!==id));
  };
  const startEdit = (note) => {
    setEditId(note.id);
    setEditBody(note.body);
    const isPreset = PRESET_TAGS.includes(note.tag);
    setEditTag(isPreset ? note.tag : note.tag ? 'custom' : '');
    setEditCustom(isPreset ? '' : note.tag || '');
  };
  const commitEdit = (id) => {
    if (!editBody.trim()) return;
    onUpdateNotes(
      notes.map((n) => (n.id === id ? { ...n, body: editBody.trim(), tag: editActiveTag || '' } : n))
    );
    setEditId(null);
  };
  const allTags = [...new Set(notes.map((n) => n.tag).filter(Boolean))].sort();
  const filtered = notes
    .filter((n) => (filterTag ? n.tag === filterTag : true))
    .filter((n) =>
      search
        ? n.body.toLowerCase().includes(search.toLowerCase()) ||
          n.tag.toLowerCase().includes(search.toLowerCase())
        : true
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const tagColor = (t) => (t === 'Idea' ? C.yl : t === 'Observation' ? C.bl : t === 'FYI' ? C.gr : C.pu);
  const TagBadge = ({ t }) =>
    !t
      ? null
      : /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 9,
              padding: '1px 6px',
              borderRadius: 3,
              border: `1px solid ${tagColor(t)}55`,
              color: tagColor(t),
              background: tagColor(t) + '11',
              whiteSpace: 'nowrap',
            },
          },
          t
        );
  const TagPicker = ({ value, onSet, customVal, onCustom }) =>
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
      PRESET_TAGS.map((t) =>
        /*#__PURE__*/ React.createElement(
          'button',
          {
            key: t,
            onClick: () => onSet(value === t ? '' : t),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '3px 9px',
              borderRadius: 4,
              cursor: 'pointer',
              border: `1px solid ${value === t ? tagColor(t) : C.bo}`,
              background: value === t ? tagColor(t) + '22' : C.ca,
              color: value === t ? tagColor(t) : C.mu,
              transition: 'all .12s',
            },
          },
          t
        )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => onSet(value === 'custom' ? '' : 'custom'),
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '3px 9px',
            borderRadius: 4,
            cursor: 'pointer',
            border: `1px solid ${value === 'custom' ? C.pu : C.bo}`,
            background: value === 'custom' ? C.pu + '22' : C.ca,
            color: value === 'custom' ? C.pu : C.mu,
            transition: 'all .12s',
          },
        },
        '+ Custom'
      ),
      value === 'custom' &&
        /*#__PURE__*/ React.createElement('input', {
          autoFocus: true,
          value: customVal,
          onChange: (e) => onCustom(e.target.value),
          placeholder: 'Tag name\u2026',
          style: {
            fontFamily: MO,
            fontSize: 11,
            background: C.ca,
            border: '1px solid ' + C.pu,
            borderRadius: 4,
            padding: '3px 8px',
            color: C.tx,
            outline: 'none',
            width: 100,
          },
        })
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'h2',
      { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: '0 0 6px' } },
      '\uD83D\uDCDD Notes'
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 13, color: C.mu, margin: '0 0 16px' } },
      'Day-agnostic observations, ideas, and FYIs. Sorted by newest first.'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.su,
          border: `1px solid ${C.bo}`,
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.or, letterSpacing: 2, marginBottom: 10 } },
        'NEW NOTE'
      ),
      /*#__PURE__*/ React.createElement(TagPicker, {
        value: tag,
        onSet: setTag,
        customVal: customTag,
        onCustom: setCustomTag,
      }),
      /*#__PURE__*/ React.createElement('textarea', {
        value: body,
        onChange: (e) => setBody(e.target.value),
        onKeyDown: (e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addNote();
        },
        placeholder: 'Type your note\u2026 Ctrl+Enter to save',
        rows: 3,
        style: {
          fontFamily: MO,
          fontSize: 13,
          color: C.tx,
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: 6,
          padding: '10px 12px',
          width: '100%',
          resize: 'vertical',
          outline: 'none',
          marginTop: 10,
          boxSizing: 'border-box',
          lineHeight: 1.5,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 8 } },
        /*#__PURE__*/ React.createElement(OBtn, { onClick: addNote, disabled: !body.trim() }, '+ Add Note')
      )
    ),
    notes.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' } },
        /*#__PURE__*/ React.createElement('input', {
          value: search,
          onChange: (e) => setSearch(e.target.value),
          placeholder: 'Search notes\u2026',
          style: {
            fontFamily: MO,
            fontSize: 12,
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '6px 10px',
            color: C.tx,
            outline: 'none',
            flex: '1 1 160px',
            minWidth: 0,
          },
        }),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => setFilterTag(''),
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '4px 9px',
                borderRadius: 4,
                cursor: 'pointer',
                border: '1px solid ' + (filterTag === '' ? C.or : C.bo),
                background: filterTag === '' ? C.or + '22' : C.ca,
                color: filterTag === '' ? C.or : C.mu,
              },
            },
            'All'
          ),
          allTags.map((t) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                key: t,
                onClick: () => setFilterTag(filterTag === t ? '' : t),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 9px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: `1px solid ${filterTag === t ? tagColor(t) : C.bo}`,
                  background: filterTag === t ? tagColor(t) + '22' : C.ca,
                  color: filterTag === t ? tagColor(t) : C.mu,
                },
              },
              t
            )
          )
        )
      ),
    filtered.length === 0
      ? /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: `1px dashed ${C.bo}`,
              borderRadius: 8,
              padding: '50px 20px',
              textAlign: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 32, marginBottom: 10 } },
            '\uD83D\uDCDD'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 13, color: C.mu } },
            notes.length === 0 ? 'No notes yet. Add one above.' : 'No notes match your filter.'
          )
        )
      : filtered.map((note) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: note.id,
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                padding: 14,
                marginBottom: 10,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                  marginBottom: 6,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  fmtDateTime(note.createdAt)
                ),
                note.tag && /*#__PURE__*/ React.createElement(TagBadge, { t: note.tag })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                editId !== note.id &&
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => startEdit(note),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '2px 8px',
                        background: 'none',
                        border: '1px solid ' + C.bo,
                        borderRadius: 4,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '\u270E Edit'
                  ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => deleteNote(note.id),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      padding: '2px 8px',
                      background: 'none',
                      border: '1px solid ' + C.rd + '44',
                      borderRadius: 4,
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  '\u2715'
                )
              )
            ),
            editId === note.id
              ? /*#__PURE__*/ React.createElement(
                  React.Fragment,
                  null,
                  /*#__PURE__*/ React.createElement(TagPicker, {
                    value: editTag,
                    onSet: setEditTag,
                    customVal: editCustom,
                    onCustom: setEditCustom,
                  }),
                  /*#__PURE__*/ React.createElement('textarea', {
                    autoFocus: true,
                    value: editBody,
                    onChange: (e) => setEditBody(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) commitEdit(note.id);
                      if (e.key === 'Escape') setEditId(null);
                    },
                    rows: 3,
                    style: {
                      fontFamily: MO,
                      fontSize: 13,
                      color: C.tx,
                      background: C.su,
                      border: '1px solid ' + C.or,
                      borderRadius: 6,
                      padding: '8px 10px',
                      width: '100%',
                      resize: 'vertical',
                      outline: 'none',
                      marginTop: 8,
                      boxSizing: 'border-box',
                      lineHeight: 1.5,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 6 } },
                    /*#__PURE__*/ React.createElement(Btn, { onClick: () => setEditId(null) }, 'Cancel'),
                    /*#__PURE__*/ React.createElement(OBtn, { onClick: () => commitEdit(note.id) }, 'Save')
                  )
                )
              : /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 13,
                      color: C.tx,
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                    },
                  },
                  note.body
                )
          )
        )
  );
}

