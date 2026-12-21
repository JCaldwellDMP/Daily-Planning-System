// ── Section 10: Shared Modal Components ──
// Provides feature dialogs, including Settings, Day History, session import, and full-backup restore.
// The planner supplies handlers that apply changes.

/**
 * HistoryModal — browser for saved daily summaries (local history).
 * Allows loading, deleting, and importing past sessions.
 * @param {Object[]} sums - Array of saved daily summary objects.
 * @param {number} idx - Index of the currently active summary.
 * @param {Function} onClose - Modal close handler.
 * @param {Function} onLoad - Load a past summary by index.
 * @param {Function} onDelete - Delete a summary by index.
 * @param {Function} onImport - Import a summary from clipboard/file.
 */ /**
 * ObservationLogModal — quick capture for team member observations.
 * Pick an agent, then either start a new observation thread or reply to an existing one.
 * Writes directly onto the agent's existing `notes` array (same schema used by the
 * Agent Detail Notes tab), so everything stays in sync across both entry points.
 */
 function ObservationLogModal({ agents, onUpdateAgent, onClose }) {
  const [agentId, setAgentId] = useState(null);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('list'); // 'list' | 'new' | 'reply'
  const [replyTo, setReplyTo] = useState(null);
  const [tag, setTag] = useState('positive');
  const [date, setDate] = useState(localISO());
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5));
  const [body, setBody] = useState('');
  const [saved, setSaved] = useState(false);
  const tagCol = (t) => ({ positive: C.gr, coaching: C.pu, improvement: C.yl, milestone: C.bl })[t] || C.mu;
  const tagIcon = (t) =>
    ({ positive: '👍', coaching: '🎯', improvement: '⚠️', milestone: '📌' })[t] || '📌';
  const tagLabel = (t) =>
    ({ positive: 'Positive', coaching: 'Coaching', improvement: 'Growth Area', milestone: 'Milestone' })[
      t
    ] || t;
  const eligible = agents.filter((a) => a.status === 'active' || a.status === 'trainee');
  const filtered = search.trim()
    ? eligible.filter((a) => a.name.toLowerCase().includes(search.trim().toLowerCase()))
    : eligible;
  const agent = agentId ? agents.find((a) => a.id === agentId) : null;
  const notes = agent ? agent.notes || [] : [];
  const topLevel = [...notes]
    .filter((n) => !n.parentId)
    .sort((a, b) => (b.date + (b.time || '00:00')).localeCompare(a.date + (a.time || '00:00')));
  const resetForm = () => {
    setTag('positive');
    setDate(localISO());
    setTime(new Date().toTimeString().slice(0, 5));
    setBody('');
  };
  const startNew = () => {
    resetForm();
    setReplyTo(null);
    setMode('new');
  };
  const startReply = (n) => {
    resetForm();
    setTag(n.tag);
    setReplyTo(n);
    setMode('reply');
  };
  const save = () => {
    if (!body.trim() || !agent) return;
    const newEntry = {
      id: nid(),
      date,
      time: time || null,
      tag,
      body: body.trim(),
      parentId: replyTo ? replyTo.id : null,
    };
    onUpdateAgent({ ...agent, notes: [...(agent.notes || []), newEntry] });
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
    resetForm();
    setReplyTo(null);
    setMode('list');
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 520 },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.pu, letterSpacing: 1 } },
          '\uD83D\uDCDD LOG OBSERVATION'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            style: { background: 'none', border: 'none', color: C.mu, cursor: 'pointer', fontSize: 16 },
          },
          '\u2715'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement('input', {
          value: agent ? agent.name : search,
          onChange: (e) => {
            setSearch(e.target.value);
            setAgentId(null);
            setMode('list');
          },
          placeholder: 'Search agent name\u2026',
          style: {
            fontFamily: MO,
            fontSize: 13,
            color: C.tx,
            background: C.ca,
            border: `1px solid ${C.bo}`,
            borderRadius: 6,
            padding: '8px 10px',
            width: '100%',
            boxSizing: 'border-box',
            outline: 'none',
          },
        }),
        !agent &&
          search.trim() &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                marginTop: 4,
                maxHeight: 160,
                overflowY: 'auto',
                border: `1px solid ${C.bo}`,
                borderRadius: 6,
                background: C.ca,
              },
            },
            filtered.length === 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.mu, padding: '8px 10px' } },
                'No matching active/trainee agents.'
              ),
            filtered.map((a) =>
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: a.id,
                  onClick: () => {
                    setAgentId(a.id);
                    setSearch('');
                    setMode('list');
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 12,
                    color: C.tx,
                    padding: '7px 10px',
                    cursor: 'pointer',
                    borderBottom: `1px solid ${C.bo}`,
                  },
                },
                a.name
              )
            )
          ),
        agent &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => {
                setAgentId(null);
                setSearch('');
                setMode('list');
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.mu,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                marginTop: 4,
                padding: 0,
              },
            },
            '\u2190 Change agent'
          )
      ),
      !agent &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 12, color: C.mu, textAlign: 'center', padding: '16px 0' } },
          'Search and select an agent to begin.'
        ),
      agent &&
        mode === 'list' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            OBtn,
            { onClick: startNew, style: { width: '100%', marginBottom: 10 } },
            '+ New Observation'
          ),
          topLevel.length === 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                  textAlign: 'center',
                  padding: '12px 0',
                },
              },
              'No observations logged yet for ',
              agent.name,
              '.'
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { maxHeight: 280, overflowY: 'auto' } },
            topLevel.map((n) =>
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: n.id,
                  style: {
                    background: C.ca,
                    border: `1px solid ${C.bo}`,
                    borderRadius: 7,
                    padding: 10,
                    marginBottom: 6,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 5,
                      gap: 8,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 6px',
                        borderRadius: 3,
                        border: `1px solid ${tagCol(n.tag)}55`,
                        color: tagCol(n.tag),
                        background: tagCol(n.tag) + '11',
                      },
                    },
                    tagIcon(n.tag),
                    ' ',
                    tagLabel(n.tag)
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    fmtShortDate(n.date),
                    n.time ? ' · ' + fmtTime(n.time) : ''
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      color: C.tx,
                      lineHeight: 1.4,
                      marginBottom: 6,
                      whiteSpace: 'pre-wrap',
                    },
                  },
                  n.body
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => startReply(n),
                    style: {
                      background: 'none',
                      border: 'none',
                      color: C.bl,
                      cursor: 'pointer',
                      fontSize: 11,
                      fontFamily: MO,
                      padding: 0,
                    },
                  },
                  '\u21A9 Reply'
                )
              )
            )
          )
        ),
      agent &&
        (mode === 'new' || mode === 'reply') &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          mode === 'reply' &&
            replyTo &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.bg,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 6,
                  padding: '6px 10px',
                  marginBottom: 8,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu, lineHeight: 1.4 } },
                '\u21A9 Replying to: ',
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { color: C.tx } },
                  replyTo.body.slice(0, 80),
                  replyTo.body.length > 80 ? '…' : ''
                )
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' } },
            ['positive', 'coaching', 'improvement', 'milestone'].map((k) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: k,
                  onClick: () => setTag(k),
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '4px 10px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: `1px solid ${tag === k ? tagCol(k) : C.bo}`,
                    background: tag === k ? tagCol(k) + '22' : C.ca,
                    color: tag === k ? tagCol(k) : C.mu,
                  },
                },
                tagIcon(k),
                ' ',
                tagLabel(k)
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: date,
              onChange: (e) => setDate(e.target.value),
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.tx,
                background: C.ca,
                border: `1px solid ${C.bo}`,
                borderRadius: 6,
                padding: '6px 8px',
                width: 140,
                colorScheme: 'dark',
                outline: 'none',
              },
            }),
            /*#__PURE__*/ React.createElement('input', {
              type: 'time',
              value: time,
              onChange: (e) => setTime(e.target.value),
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.tx,
                background: C.ca,
                border: `1px solid ${C.bo}`,
                borderRadius: 6,
                padding: '6px 8px',
                width: 110,
                colorScheme: 'dark',
                outline: 'none',
              },
            }),
            time &&
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => setTime(''),
                  title: 'Clear time (date only)',
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '4px 8px',
                    background: C.ca,
                    border: `1px solid ${C.bo}`,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: 'pointer',
                  },
                },
                '\u2715 time'
              )
          ),
          /*#__PURE__*/ React.createElement('textarea', {
            value: body,
            onChange: (e) => setBody(e.target.value),
            onKeyDown: (e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save();
            },
            placeholder:
              mode === 'reply'
                ? 'Add a reply… Ctrl+Enter to save'
                : 'What did you observe… Ctrl+Enter to save',
            rows: 4,
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: `1px solid ${C.bo}`,
              borderRadius: 6,
              padding: '8px 10px',
              width: '100%',
              boxSizing: 'border-box',
              resize: 'vertical',
              lineHeight: 1.5,
              marginBottom: 8,
              outline: 'none',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', gap: 8 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => {
                  resetForm();
                  setReplyTo(null);
                  setMode('list');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '6px 12px',
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 6,
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              '\u2190 Back'
            ),
            /*#__PURE__*/ React.createElement(
              OBtn,
              { onClick: save, disabled: !body.trim() },
              saved ? '✓ Saved' : mode === 'reply' ? '+ Add Reply' : '+ Add Observation'
            )
          )
        )
    )
  );
}
/**
 * HistoryModal — browses saved daily task-history summaries by date, shows
 * per-day completion stats, and supports loading, deleting, or importing a
 * past day's data.
 * @param {Object} sums - Map of date-key -> summary object ({completed, undone}).
 * @param {Array} idx - Ordered list of date keys with saved summaries.
 * @param {Function} onClose - Called to dismiss the modal.
 * @param {Function} onLoad - Called with a date key to load that day's data.
 * @param {Function} onDelete - Called with a date key to delete that day's summary.
 * @param {Function} onImport - Called with parsed data to import an external backup.
 */
function HistoryModal({ sums, idx, timerDefs = [], onClose, onLoad, onDelete, onImport }) {
  const [sel, setSel] = useState(null);
  const [checked, setChecked] = useState([]);
  const [copyMsg, setCopyMsg] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef();
  const days = [...new Set(idx)].filter(day=>Boolean(day)&&sums[day]).sort().reverse();
  const chosen = sel ? sums[sel] : days[0] ? sums[days[0]] : null;
  if (sel === null && days[0]) setTimeout(() => setSel(days[0]), 0);
  const toggleCheck = (d) => setChecked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  const allChecked = days.length > 0 && checked.length === days.length;
  const pct = (s) => {
    if (!s) return 0;
    const tot = (s.completed || []).length + (s.undone || []).length;
    return tot === 0 ? 0 : Math.round(((s.completed || []).length / tot) * 100);
  };
  const doCopy = (data, label) => {
    const text = JSON.stringify(data, null, 2);
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopyMsg(label + ' copied!');
        setTimeout(() => setCopyMsg(''), 2500);
      })
      .catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopyMsg(label + ' copied!');
        setTimeout(() => setCopyMsg(''), 2500);
      });
  };
  const handleImport = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setImporting(true);
    setImportError('');
    setImportMsg('');
    try {
      const history = validateHistoryImport(await readDpsJson(file));
      onImport(history);
      setImportMsg(
        'Imported ' + history.idx.length + (history.idx.length === 1 ? ' saved day.' : ' saved days.')
      );
    } catch (error) {
      setImportError(folderErrText(error));
    } finally {
      setImporting(false);
    }
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 780, maxH: '92vh', flex: true },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '16px 20px',
          borderBottom: `1px solid ${C.bo}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.or, fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
          'DAY HISTORY'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.tx, fontFamily: MO, fontSize: 16, fontWeight: 'bold' } },
          days.length,
          ' saved days'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
        copyMsg &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.gr } },
            '\u2713 ',
            copyMsg
          ),
        /*#__PURE__*/ importError &&
          React.createElement(
            'span',
            { role: 'alert', style: { fontFamily: MO, fontSize: 11, color: C.rd } },
            importError
          ),
        importMsg &&
          React.createElement(
            'span',
            { role: 'status', style: { fontFamily: MO, fontSize: 11, color: C.gr } },
            importMsg
          ),
        React.createElement(
          Btn,
          { onClick: () => fileRef.current.click(), disabled: importing },
          importing ? 'Importing…' : '\u2191 Import'
        ),
        /*#__PURE__*/ React.createElement(
          Btn,
          {
            onClick: () => {
              const s = {};
              checked.forEach((k) => {
                if (sums[k]) s[k] = sums[k];
              });
              doCopy({ summaries: s, idx: checked }, 'Selected');
            },
            disabled: checked.length === 0,
          },
          '\uD83D\uDCCB Copy Selected'
        ),
        /*#__PURE__*/ React.createElement(
          Btn,
          {
            onClick: () => {
              if (window.confirm('Delete selected?')) {
                onDelete(checked);
                setChecked([]);
              }
            },
          },
          '\u2613 Delete'
        ),
        /*#__PURE__*/ React.createElement(
          OBtn,
          { onClick: () => doCopy({ summaries: sums, idx }, 'All history') },
          '\uD83D\uDCCB Copy All'
        ),
        /*#__PURE__*/ React.createElement(
          Btn,
          { onClick: onClose, style: { padding: '6px 10px' } },
          '\u2715'
        ),
        /*#__PURE__*/ React.createElement('input', {
          ref: fileRef,
          type: 'file',
          accept: '.json',
          onChange: handleImport,
          style: { display: 'none' },
        })
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', flex: 1, overflow: 'hidden' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            width: 200,
            borderRight: `1px solid ${C.bo}`,
            padding: 12,
            flexShrink: 0,
            overflowY: 'auto',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              marginBottom: 12,
              paddingBottom: 8,
              borderBottom: `1px solid ${C.bo}`,
            },
          },
          /*#__PURE__*/ React.createElement('input', {
            type: 'checkbox',
            checked: allChecked,
            onChange: () => setChecked(allChecked ? [] : [...days]),
            style: { accentColor: C.or },
          }),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
            'SELECT ALL'
          )
        ),
        days.map((d) => {
          const s = sums[d];
          const p = pct(s);
          const tot = ((s || {}).completed || []).length + ((s || {}).undone || []).length;
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: d,
              onClick: () => setSel(d),
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: '10px 8px',
                borderRadius: 6,
                marginBottom: 4,
                cursor: 'pointer',
                background: sel === d ? C.ca : 'transparent',
                border: sel === d ? `1px solid ${C.bo}` : '1px solid transparent',
              },
            },
            /*#__PURE__*/ React.createElement('input', {
              type: 'checkbox',
              checked: checked.includes(d),
              onClick: (e) => e.stopPropagation(),
              onChange: () => toggleCheck(d),
              style: { accentColor: C.or, marginTop: 2 },
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, marginBottom: 2 } },
                d.split('-')[1],
                '/',
                d.split('-')[2],
                '/',
                d.split('-')[0]
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 } },
                ((s || {}).completed || []).length,
                '/',
                tot,
                ' tasks'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { height: 3, background: C.bo, borderRadius: 2 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    height: '100%',
                    width: `${p}%`,
                    background: p >= 75 ? C.gr : p >= 40 ? C.yl : C.or,
                    borderRadius: 2,
                    transition: 'width .3s',
                  },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    color: p >= 75 ? C.gr : C.or,
                    marginTop: 2,
                    textAlign: 'right',
                  },
                },
                p,
                '%'
              )
            )
          );
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, padding: 20, overflowY: 'auto' } },
        chosen
          ? /*#__PURE__*/ React.createElement(
              React.Fragment,
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: 16,
                    flexWrap: 'wrap',
                    gap: 8,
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
                        color: C.tx,
                        fontWeight: 'bold',
                        marginBottom: 2,
                      },
                    },
                    chosen.dateLabel
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                    'Saved ',
                    chosen.savedAt
                      ? new Date(chosen.savedAt).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—',
                    chosen.autoSaved ? ' · auto' : ''
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                  /*#__PURE__*/ React.createElement(
                    Btn,
                    {
                      onClick: (e) => {
                        flash(e);
                        if (onLoad({...chosen,dateKey:sel||days[0]}, 'copy')) onClose();
                      },
                      style: { background: '#1a2e1a', border: `1px solid ${C.gr}`, color: C.gr },
                    },
                    'Copy unfinished tasks to active day'
                  ),
                  chosen.snapshot && React.createElement(Btn,{onClick:()=>{if(onLoad({...chosen,dateKey:sel||days[0]},'restore'))onClose();}},'Restore original date'),
                  /*#__PURE__*/ React.createElement(
                    Btn,
                    {
                      onClick: () => {
                        if (sel && sums[sel])
                          doCopy({ summaries: { [sel]: sums[sel] }, idx: [sel] }, 'Day');
                      },
                    },
                    '\uD83D\uDCCB Copy'
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3,1fr)',
                    gap: 10,
                    marginBottom: 16,
                  },
                },
                [
                  {
                    label: 'STARTED',
                    val: (chosen.completed || []).length + (chosen.undone || []).length,
                    color: C.or,
                  },
                  { label: 'COMPLETED', val: (chosen.completed || []).length, color: C.gr },
                  { label: 'UNDONE', val: (chosen.undone || []).length, color: C.mu },
                ].map((x) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: x.label,
                      style: {
                        background: C.ca,
                        border: `1px solid ${C.bo}`,
                        borderRadius: 8,
                        padding: '14px 0',
                        textAlign: 'center',
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 26, color: x.color, fontWeight: 'bold' } },
                      x.val
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: C.mu,
                          letterSpacing: 2,
                          marginTop: 4,
                        },
                      },
                      x.label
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
                    marginBottom: 6,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 12, color: C.tx } },
                  'Completion'
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 12, color: C.or } },
                  pct(chosen),
                  '%'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { height: 4, background: C.bo, borderRadius: 2, marginBottom: 16 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: { height: '100%', width: `${pct(chosen)}%`, background: C.or, borderRadius: 2 },
                })
              ),
              chosen.timerTotals &&
                (() => {
                  const tt = chosen.timerTotals;
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit,minmax(90px,1fr))',
                        gap: 8,
                        marginBottom: 14,
                      },
                    },
                    [
                      { label: 'TRAINING', ms: tt.training || 0, color: C.pu, k: 'training' },
                      { label: 'WATCHING', ms: tt.watching || 0, color: C.bl, k: 'watching' },
                      { label: 'PULL CALLS', ms: tt.pulling || 0, color: C.yl, k: 'pull' },
                      { label: 'AWAY', ms: tt.away || 0, color: C.rd, k: 'away' },
                    ]
                      .filter(
                        (x) => x.ms > 0 || builtinTimerShown(timerDefs, x.k, chosen.dateKey || '', false)
                      )
                      .map((x) => ({ ...x, label: timerDisplayLabel(timerDefs, x.k, x.label).toUpperCase() }))
                      .concat(
                        Object.keys(tt.custom || {}).map((id) => ({
                          label: String(timerDisplayLabel(timerDefs, id, tt.custom[id].label || id)).toUpperCase(),
                          ms: tt.custom[id].ms || 0,
                          color: tt.custom[id].color || C.mu,
                        }))
                      )
                      .map((x) =>
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: x.label,
                            style: {
                              background: C.ca,
                              border: '1px solid ' + x.color + '44',
                              borderRadius: 6,
                              padding: '8px 0',
                              textAlign: 'center',
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { fontFamily: MO, fontSize: 14, fontWeight: 'bold', color: x.color } },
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
                                marginTop: 3,
                              },
                            },
                            x.label
                          )
                        )
                      )
                  );
                })(),
              /*#__PURE__*/ React.createElement(Collapser, {
                title: 'COMPLETED',
                count: (chosen.completed || []).length,
                color: C.gr,
                items: chosen.completed || [],
                defaultOpen: true,
              }),
              /*#__PURE__*/ React.createElement(Collapser, {
                title: 'LEFT UNDONE',
                count: (chosen.undone || []).length,
                color: C.yl,
                items: chosen.undone || [],
              })
            )
          : /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 13, color: C.mu, textAlign: 'center', marginTop: 60 } },
              'No saved days yet.'
            )
      )
    )
  );
}

// ── SettingsModal ──────────────────────────────────────────────────────────────
/**
 * Presents data, feature, diagnostic, and release settings. The planner supplies the actions. Sample
 * mode offers a session reset and limits the data tools to the preview.
 */
function SettingsModal({
  onClose,
  plannerState,
  today,
  onClearSampleSession,
  onDedup,
  onStripUndone,
  onExportSession,
  onRestoreSession,
  onExportFullBackup,
  onOpenFullRestore,
  onClearData,
  onSave,
  savedFlash = false,
  features = {},
  onUpdateFeature,
}) {
  const [section, setSection] = React.useState('data');
  var [stripFrom, setStripFrom] = React.useState('2026-04-01');
  var [stripTo, setStripTo] = React.useState(localISO());
  var [stripMsg, setStripMsg] = React.useState('');
  const [stripBusy, setStripBusy] = React.useState(false);
  var [dedupMsg, setDedupMsg] = React.useState('');
  var [diagData, setDiagData] = React.useState(null);
  var sections = [
    { id: 'data', label: '💾 Data' },
    { id: 'repair', label: '🧹 Repair' },
    { id: 'features', label: '🧩 Features' },
    { id: 'diag', label: '🩺 Diagnostics' },
    { id: 'log', label: '📋 Changelog' },
  ].filter((s) => !onClearSampleSession || s.id === 'data' || s.id === 'features' || s.id === 'log');
  function runDiag() {
    try {
      var rows = FolderIO.describeKeys().map(function (r) {
        return { key: r.key + '  [' + r.where + ']', size: r.size };
      });
      setDiagData({ keys: rows, totalKeys: rows.length });
    } catch (e) {
      setDiagData({ error: e.message });
    }
  }
  const taskDays = React.useMemo(
    () => section === 'diag' ? recentPlannerTaskCounts(plannerState, today) : [],
    [section, plannerState, today]
  );
  var overlay = {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    zIndex: 9000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };
  var box = {
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 10,
    width: 'min(560px,96vw)',
    maxHeight: '85vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  };
  var hdr = {
    padding: '14px 18px 10px',
    borderBottom: '1px solid ' + C.bo,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  };
  var tabRow = {
    display: 'flex',
    gap: 4,
    padding: '10px 18px 0',
    borderBottom: '1px solid ' + C.bo,
    flexWrap: 'wrap',
  };
  var body = { padding: '16px 18px', overflowY: 'auto', flex: 1 };
  var label = {
    fontFamily: MO,
    fontSize: 10,
    color: C.mu,
    letterSpacing: 2,
    marginBottom: 6,
    marginTop: 14,
  };
  var inp = {
    fontFamily: MO,
    fontSize: 12,
    padding: '7px 10px',
    background: C.su,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    color: C.tx,
    width: '100%',
    boxSizing: 'border-box',
  };
  var btn = function (col) {
    return {
      fontFamily: MO,
      fontSize: 11,
      padding: '7px 14px',
      background: 'none',
      border: '1px solid ' + (col || C.bo),
      borderRadius: 6,
      color: col || C.tx,
      cursor: 'pointer',
      width: '100%',
      marginTop: 6,
    };
  };
  var row2 = { display: 'flex', gap: 6, marginTop: 6 };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: overlay,
      onClick: function (e) {
        if (e.target === e.currentTarget) onClose();
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: box },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: hdr },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 14, fontWeight: 'bold', color: C.tx, letterSpacing: 1 } },
          '\u2699 SETTINGS'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onClose,
            style: {
              background: 'none',
              border: 'none',
              color: C.mu,
              fontSize: 18,
              cursor: 'pointer',
              lineHeight: 1,
            },
          },
          '\xD7'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: tabRow },
        sections.map(function (s) {
          var active = section === s.id;
          return /*#__PURE__*/ React.createElement(
            'button',
            {
              key: s.id,
              onClick: function () {
                setSection(s.id);
                if (s.id === 'diag') runDiag();
              },
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '5px 10px',
                background: active ? C.bl + '33' : 'none',
                border: 'none',
                borderBottom: active ? '2px solid ' + C.bl : '2px solid transparent',
                color: active ? C.bl : C.mu,
                cursor: 'pointer',
                letterSpacing: 1,
                marginBottom: -1,
              },
            },
            s.label
          );
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: body },
        section === 'data' &&
          onClearSampleSession &&
          React.createElement(
            'div',
            null,
            React.createElement('h2', { style: { fontSize: 15, margin: '0 0 8px' } }, 'Sample preview'),
            React.createElement(
              'p',
              { style: { color: C.mu, fontSize: 12, lineHeight: 1.5 } },
              'This session is temporary. Clear it to start with an empty planner, training list, and roster.'
            ),
            React.createElement(
              'button',
              {
                style: btn(C.rd),
                onClick: () => {
                  if (window.confirm('Clear the sample session and start with an empty planner?'))
                    onClearSampleSession();
                },
              },
              'Clear sample data and start fresh'
            )
          ),
        section === 'data' &&
          !onClearSampleSession &&
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement('div', { style: label }, 'SAVE SESSION'),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  if (onSave) onSave();
                },
                style: Object.assign({}, btn(C.gr), { marginBottom: 6, transition: 'all .3s' }),
              },
              savedFlash ? '✓ Saved' : '💾 Save Session Now'
            ),
            /*#__PURE__*/ React.createElement(FolderSettingsBlock, { label: label, btn: btn }),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: Object.assign({}, label, { marginTop: 12 }) },
              'BACKUP & EXPORT'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: onExportFullBackup, style: btn(C.gr) },
              '💾 Back Up Now (records only)'
            ),
            React.createElement(CompleteBackupActions, { btn }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: onExportSession,
                title:
                  'Downloads a file to your Downloads folder with the daily planner state only (tasks, notes, history). It does NOT include trainees or mock calls and is not saved to the data folder. Use Back Up Now for a real backup.',
                style: btn(C.tx),
              },
              '\u2191 Export planner day (download only)'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: Object.assign({}, label, { marginTop: 16 }) },
              'RESTORE & IMPORT'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: onRestoreSession, style: btn(C.or) },
              '\u2191 Restore Session Snapshot'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginTop: 6 } },
              /*#__PURE__*/ React.createElement(
                'button',
                { onClick: onOpenFullRestore, style: btn(C.rd) },
                '\u2191 Full Restore from a data-folder backup\u2026'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: Object.assign({}, label, { marginTop: 16 }) },
              'DANGER ZONE'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  if (
                    window.confirm(
                      'Clear task data (dps-v2)? This removes all tasks and daily data. Other settings (agents, projects, mode) are preserved.'
                    )
                  ) {
                    onClearData();
                  }
                },
                style: Object.assign({}, btn(C.rd), { border: '1px solid ' + C.rd }),
              },
              '\uD83D\uDDD1 Clear Task Data (dps-v2)'
            )
          ),
        section === 'repair' &&
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement('div', { style: label }, 'DEDUP ALL DAYS'),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
               'Reconciles open copies linked to completed source tasks. Independent same-name tasks and saved history are preserved.'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  onDedup();
                   setDedupMsg('✓ Linked carryovers reconciled.');
                },
                style: btn(C.yl),
              },
              '\uD83E\uDDF9 Dedup All Days'
            ),
            dedupMsg &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.gr, marginTop: 4 } },
                dedupMsg
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: Object.assign({}, label, { marginTop: 16 }) },
              'STRIP UNDONE BY DATE RANGE'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8 } },
              'Removes all undone tasks between two dates. Use to clear carry-forward accumulation.'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: row2 },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                  'FROM'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'date',
                  value: stripFrom,
                  onChange: function (e) {
                    setStripFrom(e.target.value);
                  },
                  style: inp,
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                  'TO'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'date',
                  value: stripTo,
                  onChange: function (e) {
                    setStripTo(e.target.value);
                  },
                  style: inp,
                })
              )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: async function () {
                  setStripBusy(true);
                  setStripMsg('');
                  try {
                    setStripMsg(await onStripUndone(stripFrom, stripTo));
                  } catch (error) {
                    setStripMsg(folderErrText(error));
                  } finally {
                    setStripBusy(false);
                  }
                },
                disabled: stripBusy,
                style: Object.assign({}, btn(C.rd), { marginTop: 8 }),
              },
              '\uD83D\uDDD1 Strip Undone Tasks'
            ),
            stripMsg &&
              /*#__PURE__*/ React.createElement(
                'div',
                { role: 'status', style: { fontFamily: MO, fontSize: 10, color: C.or, marginTop: 4 } },
                stripMsg
              )
          ),
        section === 'features' &&
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 12, lineHeight: 1.5 } },
              'Visibility only \u2014 turning a feature OFF hides its UI but never stops its data, storage, or sync. Saved per-browser.'
            ),
            FEATURE_DEFS.map(function (d) {
              var on = features[d.key] !== false;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: d.key,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 0',
                    borderBottom: '1px solid ' + C.bo + '66',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 1, minWidth: 0 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 12, color: C.tx, marginBottom: 2 } },
                    d.label
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu, lineHeight: 1.4 } },
                    d.desc
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    'aria-label': d.label,
                    'aria-pressed': on,
                    onClick: function () {
                      if (onUpdateFeature) onUpdateFeature(d.key, !on);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      fontWeight: 'bold',
                      padding: '5px 14px',
                      borderRadius: 14,
                      cursor: 'pointer',
                      border: '1px solid ' + (on ? C.gr : C.bo),
                      background: on ? C.gr + '22' : C.ca,
                      color: on ? C.gr : C.mu,
                      minWidth: 56,
                      transition: 'all .15s',
                    },
                  },
                  on ? 'ON' : 'OFF'
                )
              );
            })
          ),
        section === 'diag' &&
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            !diagData &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                'Loading diagnostics...'
              ),
            diagData &&
              diagData.error &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.rd } },
                diagData.error
              ),
            diagData &&
              !diagData.error &&
              /*#__PURE__*/ React.createElement(
                'div',
                null,
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: label },
                  'LOCALSTORAGE KEYS (',
                  diagData.totalKeys,
                  ' total)'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.su,
                      borderRadius: 6,
                      padding: 8,
                      maxHeight: 120,
                      overflowY: 'auto',
                    },
                  },
                  diagData.keys.map(function (r) {
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: r.key,
                        style: {
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '2px 0',
                          borderBottom: '1px solid ' + C.bo,
                        },
                      },
                      /*#__PURE__*/ React.createElement('span', { style: { color: C.tx } }, r.key),
                      /*#__PURE__*/ React.createElement('span', { style: { color: C.mu } }, r.size)
                    );
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: Object.assign({}, label, { marginTop: 12 }) },
                  'RECENT TO-DO COUNTS'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.su,
                      borderRadius: 6,
                      padding: 8,
                      maxHeight: 200,
                      overflowY: 'auto',
                    },
                  },
                  taskDays.map(function (d) {
                    var warn = d.count > 30;
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: d.date,
                        style: {
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 0',
                          borderBottom: '1px solid ' + C.bo,
                        },
                      },
                      /*#__PURE__*/ React.createElement('span', { style: { color: C.tx } },
                        d.date === today ? 'Today · ' + d.date : d.date),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            color: warn ? C.rd : d.count > 15 ? C.yl : C.gr,
                            fontWeight: warn ? 'bold' : 'normal',
                          },
                        },
                        d.count,
                        ' tasks',
                        warn ? ' ⚠' : ''
                      )
                    );
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  { onClick: runDiag, style: Object.assign({}, btn(C.bl), { marginTop: 10 }) },
                  '\u21BB Refresh'
                )
              )
          ),
        section === 'log' &&
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            DPS_CHANGELOG.map(function (entry) {
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: entry.v,
                  style: { marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid ' + C.bo },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, fontWeight: 'bold', color: C.tx } },
                    'v',
                    entry.v
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    entry.d
                  )
                ),
                entry.items.map(function (item, i) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: i,
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.mu,
                        paddingLeft: 10,
                        marginBottom: 2,
                      },
                    },
                    '\u2022 ',
                    item
                  );
                })
              );
            })
          )
      )
    )
  );
}
/** Keeps linked training rows when clearing a timer category. */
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
  const [noteEditIdx, setNoteEditIdx] = useState(null);
  const rowTotal = (d) =>
    rows.filter((r) => r.type === d.logType).reduce((s, r) => s + (parseInt(r.duration) || 0), 0) * 60000;
  const [showSettings, setShowSettings] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(C.te);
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
        barLabel: name,
        logType: name,
        color: newColor,
        addedDate: todayStr,
        retiredDate: null,
      },
    ]);
    setNewName('');
    setSetErr('');
  };
  const saveTimerName = (event, def) => {
    event.preventDefault();
    const name = rename.value.trim();
    if (name === def.label) {
      setRename(null);
      return;
    }
    const error = timerNameError(timerDefs, name, def.id);
    if (error) {
      setRename({ ...rename, error });
      return;
    }
    // Logs, counters, and linked department sessions still reference the original timer identity.
    onSaveDefs(timerDefs.map((timer) => timer.id === def.id ? { ...timer, label: name, barLabel: name } : timer));
    setRename(null);
  };
  const upField = (i, k, v) => {
    setRows((p) => {
      let n = [...p];
      const row = { ...n[i], [k]: v };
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
    onClick: () => setRename({ id: def.id, value: def.label, error: '' }),
    style: { ...inp, width: 'auto', fontSize: 10, padding: '3px 8px', cursor: 'pointer' },
    'aria-label': 'Rename ' + def.label,
  }, 'Rename');
  const nameEditor = (def) => rename?.id === def.id && h('form', {
    onSubmit: (event) => saveTimerName(event, def),
    style: { flex: '1 0 100%', minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  },
    h('input', {
      'aria-label': 'New name for ' + def.label,
      'aria-invalid': Boolean(rename.error),
      value: rename.value, maxLength: 20, autoFocus: true,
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
              maxLength: 20,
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
                  style: {
                    display: 'grid',
                    gridTemplateColumns: '110px 1fr 1fr 80px 80px 28px 30px',
                    gap: 6,
                    alignItems: 'center',
                    marginBottom: 7,
                    opacity: r.source === 'dept' ? 0.75 : 1,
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
                  r.source === 'dept' ? 'Dept. Log' : 'Completed'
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
/**
 * TimerLogNoteModal — free-text reason/notes editor for a single manually-added
 * timer log entry. Opened from the 📝 button on each row in TimerLogModal.
 * @param {string} value - Current notes text for the row.
 * @param {Function} onSave - Called with the new notes text.
 * @param {Function} onClose - Modal close handler (cancels without saving).
 */
function TimerLogNoteModal({ value, onSave, onClose }) {
  const [val, setVal] = useState(value || '');
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 440 },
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
        { style: { color: C.tx, fontFamily: MO, fontSize: 14, fontWeight: 'bold' } },
        '\uD83D\uDCDD Timer Notes'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose, style: { padding: '4px 10px' } }, '\u2715')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '16px 20px' } },
      /*#__PURE__*/ React.createElement('textarea', {
        value: val,
        onChange: (e) => setVal(e.target.value),
        autoFocus: true,
        placeholder: 'Reason for this timer\u2026',
        rows: 5,
        style: {
          fontFamily: MO,
          fontSize: 12,
          color: C.tx,
          background: C.ca,
          border: '1px solid ' + C.bo,
          borderRadius: 6,
          padding: '8px 10px',
          outline: 'none',
          width: '100%',
          resize: 'vertical',
          boxSizing: 'border-box',
          lineHeight: 1.5,
        },
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 10,
          padding: '12px 20px',
          borderTop: '1px solid ' + C.bo,
        },
      },
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Cancel'),
      /*#__PURE__*/ React.createElement(OBtn, { onClick: () => onSave(val) }, 'Save')
    )
  );
}
/**
 * RestoreModal — single-day session restore dialog.
 * Accepts pasted JSON to restore one day's task/schedule state.
 * @param {Function} onRestore - Called with parsed session data to restore.
 * @param {Function} onClose - Modal close handler.
 */
function RestoreModal({ onRestore, onClose }) {
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const handle = () => {
    try {
      if (new Blob([val]).size > MAX_IMPORT_BYTES)
        throw new Error('DPS JSON files must be 64 MB or smaller.');
      let snapshot;
      try {
        snapshot = JSON.parse(val);
      } catch {
        throw new Error('Paste a valid planner snapshot in JSON format.');
      }
      onRestore(validatePlannerSession(snapshot));
      onClose();
    } catch (error) {
      setErr(error.message);
    }
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 500 },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '16px 20px',
          borderBottom: `1px solid ${C.bo}`,
          display: 'flex',
          justifyContent: 'space-between',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
        '\u2191 Restore Session'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose, style: { padding: '4px 10px' } }, '\u2715')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 20 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 12, color: C.mu, marginBottom: 10 } },
        'Paste your backup JSON below:'
      ),
      /*#__PURE__*/ React.createElement('textarea', {
        value: val,
        onChange: (e) => {
          setVal(e.target.value);
          setErr('');
        },
        rows: 8,
        style: {
          width: '100%',
          boxSizing: 'border-box',
          fontFamily: MO,
          fontSize: 11,
          color: C.tx,
          background: C.ca,
          border: `1px solid ${err ? C.rd : C.bo}`,
          borderRadius: 6,
          padding: 10,
          resize: 'vertical',
          outline: 'none',
        },
      }),
      err &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginTop: 6 } },
          err
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 10, marginTop: 12 } },
        /*#__PURE__*/ React.createElement(
          OBtn,
          { onClick: handle, style: { flex: 1 } },
          '\u2191 Restore Session'
        ),
        /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Cancel')
      )
    )
  );
}
/**
 * FullBackupRestoreModal — restore from the backups stored in the data folder (backups/).
 * Also accepts an older downloaded Full Backup file (read-only import) so pre-v34 backups still work.
 * @param {Function} onRestore - Called with the parsed backup JSON to restore.
 * @param {Function} onClose - Modal close handler.
 */
function FullBackupRestoreModal({ onRestore, onClose }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState('merge');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  useEffect(function () {
    FolderIO.listBackups()
      .then(setList)
      .catch(function (e) {
        setErr(folderErrText(e));
        setList([]);
      });
  }, []);
  const confirmRestore = async function (data, name) {
    const map = FolderIO.normalizeBackup(data);
    if (!map) throw new Error('That file is not a DPS backup.');
    const preview = FolderIO.previewRestore(map);
    const message = (mode === 'replace' ? 'REPLACE private record collections' : 'MERGE collections') +
      ' from ' + name + '?\n\n' + preview.supplied + ' supplied private collection(s) will replace their respective current collections.\n' +
      (mode === 'replace' ? preview.omitted.length + ' omitted current collection(s) will be removed: ' + (preview.omitted.join(', ') || 'none') :
        preview.omitted.length + ' omitted collection(s) will be kept.') +
      '\n' + preview.preferences + ' supplied browser preference(s) will be applied. Attachments are not changed. A verified recovery checkpoint is created first.';
    if (window.confirm(message)) await onRestore(data, mode);
  };
  const pick = async function (name) {
    if (busy) return;
    setBusy(true); setErr('');
    try { await confirmRestore(await FolderIO.readBackup(name), name); }
    catch (error) { setErr(folderErrText(error)); }
    finally { setBusy(false); }
  };
  const handleFile = async function (event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file || busy) return;
    setBusy(true); setErr('');
    try { await confirmRestore(await readDpsJson(file), file.name); }
    catch (error) { setErr(folderErrText(error)); }
    finally { setBusy(false); }
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 520 },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '16px 20px',
          borderBottom: `1px solid ${C.bo}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.rd, letterSpacing: 2, marginBottom: 2 } },
          '\u26A0 FULL BACKUP RESTORE'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.tx } },
          'Restore from the data folder'
        )
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose, style: { padding: '4px 10px' } }, '\u2715')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 20 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            fontFamily: MO,
            fontSize: 11,
            color: C.yl,
            background: C.yl + '11',
            border: '1px solid ' + C.yl + '44',
            borderRadius: 6,
            padding: '8px 12px',
            marginBottom: 14,
          },
        },
        'Choose how to restore record collections. Both modes replace the contents of supplied collections, not individual items. Attachments are restored separately.'
      ),
      React.createElement('div', { style: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' } },
        React.createElement('button', { disabled: busy, type: 'button', onClick: () => setMode('merge'), style: { padding: '7px 10px', fontFamily: MO, color: mode === 'merge' ? C.te : C.tx, background: C.su, border: '1px solid ' + (mode === 'merge' ? C.te : C.bo), borderRadius: 5 } }, 'Merge · keep omitted collections'),
        React.createElement('button', { disabled: busy, type: 'button', onClick: () => setMode('replace'), style: { padding: '7px 10px', fontFamily: MO, color: mode === 'replace' ? C.rd : C.tx, background: C.su, border: '1px solid ' + (mode === 'replace' ? C.rd : C.bo), borderRadius: 5 } }, 'Replace · remove omitted collections')
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
        'BACKUPS IN THE DATA FOLDER (daily: 30 days; manual: protected)'
      ),
      list === null &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
          'Loading\u2026'
        ),
      list !== null &&
        list.length === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 8 } },
          'No backups found in the folder yet.'
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { maxHeight: 260, overflowY: 'auto', marginBottom: 12 } },
        (list || []).map(function (b) {
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: b.name,
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 0',
                borderBottom: '1px solid ' + C.bo,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.tx, wordBreak: 'break-all' } },
                b.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                b.kind,
                ' \xB7 ',
                new Date(b.modified).toLocaleString(),
                ' \xB7 ',
                Math.round(b.size / 1024),
                ' KB'
              )
            ),
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  pick(b.name);
                },
                style: { padding: '4px 10px' },
              },
              'Restore'
            )
          );
        })
      ),
      /*#__PURE__*/ React.createElement(
        OBtn,
        { onClick: () => fileRef.current.click(), style: { width: '100%' } },
        '\uD83D\uDCC2 Import an older backup file\u2026'
      ),
      /*#__PURE__*/ React.createElement('input', {
        ref: fileRef,
        type: 'file',
        accept: '.json',
        onChange: handleFile,
        style: { display: 'none' },
      }),
      err &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginTop: 8 } },
          err
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginTop: 12 } },
        /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Cancel')
      )
    )
  );
}
/**
 * TourModal — create or edit a daily tour schedule entry.
 * A tour is a structured check-in visit with time, agent, and notes.
 * @param {Function} onSave - Called with the tour object on save.
 * @param {Function} onClose - Modal close handler.
 * @param {Object|null} existing - Existing tour to edit, or null to create new.
 */
function TourModal({ onSave, onClose, existing }) {
  var isEdit = !!(existing && existing.id);
  var [dealer, setDealer] = useState(isEdit ? existing.dealer : '');
  var [date, setDate] = useState(() => isEdit ? existing.date : localISO());
  var [time, setTime] = useState(isEdit ? existing.time : '10:00');
  var [endTime, setEndTime] = useState(isEdit ? existing.endTime : '10:30');
  var [dndEnabled, setDndEnabled] = useState(isEdit ? existing.dndEnabled !== false : true);
  var [dndTime, setDndTime] = useState(isEdit ? existing.dndTime : '09:30');
  var [dndEdited, setDndEdited] = useState(false);
  var handleTimeChange = function (val) {
    setTime(val);
    if (!dndEdited) setDndTime(subtractMins(val, 30));
  };
  var teamsLabel = '';
  var tourLabel = '';
  if (date) {
    var tdStr = tourTeamsDate(date);
    teamsLabel = new Date(tdStr + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    tourLabel = new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  var timeDisp = toSlot(time);
  var canSave = dealer.trim().length > 0 && date.length > 0;
  var handleSave = function () {
    if (!canSave) return;
    var saved = {
      id: isEdit ? existing.id : nid(),
      dealer: dealer.trim(),
      date: date,
      time: time,
      endTime: endTime,
      dndEnabled: dndEnabled,
      dndTime: dndEnabled ? dndTime : null,
      taskIds: isEdit ? existing.taskIds || [] : [],
      existingDate: isEdit ? existing.date : null,
      createdAt: isEdit ? existing.createdAt : new Date().toISOString(),
    };
    onSave(saved);
  };
  var inp = {
    fontFamily: MO,
    fontSize: 13,
    color: C.tx,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '8px 12px',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };
  var lbl = {
    fontFamily: MO,
    fontSize: 10,
    color: C.mu,
    letterSpacing: 1,
    marginBottom: 4,
    display: 'block',
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 480 },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 20 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 13, color: C.or, letterSpacing: 2, marginBottom: 16 } },
        isEdit ? 'EDIT TOUR' : 'SCHEDULE TOUR'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement('span', { style: lbl }, 'DEALER / COMPANY'),
        /*#__PURE__*/ React.createElement('input', {
          value: dealer,
          onChange: function (e) {
            setDealer(e.target.value);
          },
          placeholder: 'e.g. Atronic',
          style: inp,
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement('span', { style: lbl }, 'TOUR DATE'),
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          value: date,
          onChange: function (e) {
            setDate(e.target.value);
          },
          style: {
            fontFamily: MO,
            fontSize: 13,
            color: date ? C.tx : C.mu,
            background: C.ca,
            border: '1px solid ' + (date ? C.bl : C.bo),
            borderRadius: 6,
            padding: '8px 12px',
            width: '100%',
            boxSizing: 'border-box',
            outline: 'none',
            colorScheme: 'dark',
          },
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 12, marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lbl }, 'TOUR TIME IN DEPT'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: time,
            onChange: function (e) {
              handleTimeChange(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lbl }, 'END TIME'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: endTime,
            onChange: function (e) {
              setEndTime(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 16 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 } },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1 } },
            'DND BLACKOUT'
          ),
          /*#__PURE__*/ React.createElement(
            'label',
            { style: { display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer' } },
            /*#__PURE__*/ React.createElement('input', {
              type: 'checkbox',
              checked: dndEnabled,
              onChange: function (e) {
                setDndEnabled(e.target.checked);
              },
              style: { accentColor: C.yl },
            }),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 10, color: dndEnabled ? C.yl : C.mu } },
              dndEnabled ? 'Enabled (30 min before)' : 'Disabled'
            )
          )
        ),
        dndEnabled &&
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: dndTime,
            onChange: function (e) {
              setDndTime(e.target.value);
              setDndEdited(true);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
      ),
      date &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.bg,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: 10,
              marginBottom: 16,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            isEdit ? 'TASKS TO BE RECREATED' : 'TASKS TO BE CREATED'
          ),
          dndEnabled &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.pu, marginBottom: 5 } },
              'Tour: Future Date Teams - ' + (dealer || '[Dealer]'),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { color: C.mu, fontSize: 10 } },
                ' -> ' + teamsLabel
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.or } },
            'Tour: ' + (dealer || '[Dealer]') + ' @ ' + timeDisp,
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { color: C.mu, fontSize: 10 } },
              ' -> ' + tourLabel
            )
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
              fontFamily: MO,
              fontSize: 12,
              padding: '8px 16px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.mu,
            },
          },
          'Cancel'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: handleSave,
            disabled: !canSave,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '8px 16px',
              borderRadius: 6,
              cursor: canSave ? 'pointer' : 'not-allowed',
              border: '1px solid ' + (canSave ? C.or : C.bo),
              background: canSave ? C.or + '22' : C.ca,
              color: canSave ? C.or : C.mu,
              fontWeight: 'bold',
            },
          },
          isEdit ? 'Update Tour' : 'Schedule Tour'
        )
      )
    )
  );
}

// ── Agent History Modal ────────────────────────────────────────────────────────
/** Resolves a routine's chosen priority and preserves the built-in default for older tours. */
function routineDefaultPriority(routine) {
  if (Object.hasOwn(priOrder, routine.priority)) return routine.priority;
  return routine.priority === null || routine.kind !== 'tour' ? null : 'High';
}

/**
 * RoutineEditModal — create or edit a recurring task routine.
 * Routines inject task items into the Collect tab on selected days.
 * @param {Object|null} routine - Existing routine to edit, or null to create.
 * @param {Function} onSave - Called with updated routine on save.
 * @param {Function} onDelete - Called to delete this routine.
 * @param {Function} onClose - Modal close handler.
 */
function RoutineEditModal({ routine, meetingTeams, meetingRoster, onSave, onDelete, onClose }) {
  var inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '5px 8px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  };
  var DAY_LABELS = [
    { v: 1, l: 'Mon' },
    { v: 2, l: 'Tue' },
    { v: 3, l: 'Wed' },
    { v: 4, l: 'Thu' },
    { v: 5, l: 'Fri' },
    { v: 6, l: 'Sat' },
    { v: 0, l: 'Sun' },
  ];
  var WEEK_OPTS = [
    { v: 1, l: '1st' },
    { v: 2, l: '2nd' },
    { v: 3, l: '3rd' },
    { v: 4, l: '4th' },
    { v: 5, l: '5th' },
    { v: -1, l: 'Last' },
  ];
  var blank = {
    id: nid(),
    title: '',
    kind: 'standard',
    frequency: 'weekly',
    repeatEvery: 1,
    days: [],
    monthlyType: 'date',
    monthDay: 1,
    monthWeek: 1,
    monthDow: 1,
    skipWeekends: false,
    startDate: localISO(),
    endDate: '',
    indefinite: true,
    timeBlock: false,
    startTime: '08:00',
    endTime: '08:30',
    generated: {},
  };
  const [initialDraft] = useState(() => routine ? { ...blank, ...routine } : blank);
  var [draft, setDraft] = useState(initialDraft);
  var [confirmDel, setConfirmDel] = useState(false);
  var sf = function (k, v) {
    setDraft(function (p) {
      return Object.assign({}, p, { [k]: v });
    });
  };
  var toggleDay = function (v) {
    setDraft(function (p) {
      var days = p.days || [];
      var has = days.indexOf(v) !== -1;
      return Object.assign({}, p, {
        days: has
          ? days.filter(function (d) {
              return d !== v;
            })
          : [...days, v].sort(),
      });
    });
  };
  var isMonthly = draft.frequency === 'monthly';
  const isTour = draft.kind === 'tour';
  const isStandup = draft.kind === 'standup';
  const hasTimeBlock = isTour || isStandup || draft.timeBlock;
  var weeklyOk = (draft.days || []).length > 0;
  var monthlyOk =
    draft.monthlyType === 'date'
      ? draft.monthDay >= 1 && draft.monthDay <= 31
      : draft.monthWeek && Number.isInteger(Number(draft.monthDow)) && Number(draft.monthDow)>=0 && Number(draft.monthDow)<=6;
  var timeOk = !hasTimeBlock || (draft.startTime && draft.endTime && draft.startTime < draft.endTime);
  var canSave =
    draft.title.trim() &&
    (isMonthly ? monthlyOk : weeklyOk) &&
    isPlannerDate(draft.startDate) &&
    (draft.indefinite || (isPlannerDate(draft.endDate) && draft.endDate >= draft.startDate)) &&
    timeOk;
  var btnBase = { fontFamily: MO, fontSize: 11, padding: '5px 14px', borderRadius: 5, cursor: 'pointer' };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 500 },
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
        { style: { color: C.gr, fontFamily: MO, fontSize: 11, letterSpacing: 2 } },
        routine ? 'EDIT ROUTINE' : '+ NEW ROUTINE'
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
        '\u2715'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '18px 20px' } },
      React.createElement(
        'label',
        { style: { display: 'grid', gap: 5, marginBottom: 14, color: C.mu, fontSize: 11 } },
        'Routine type',
        React.createElement(
          'select',
          { value: draft.kind || 'standard', onChange: (event) => sf('kind', event.target.value), style: inpS },
          React.createElement('option', { value: 'standard' }, 'Standard'),
          React.createElement('option', { value: 'tour' }, 'Tour'),
          React.createElement('option', { value: 'standup' }, 'Stand-up')
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
          isTour ? 'DEALER / TOUR NAME' : 'TITLE'
        ),
        /*#__PURE__*/ React.createElement('input', {
          value: draft.title || '',
          onChange: function (e) {
            sf('title', e.target.value);
          },
          'aria-label': isTour ? 'Dealer or tour name' : 'Routine title',
          placeholder: isTour ? 'e.g. Dealer onboarding tour' : 'e.g. Monday Report',
          style: inpS,
        })
      ),
      React.createElement(
        'label',
        { style: { display: 'grid', gap: 5, marginBottom: 14, color: C.mu, fontSize: 11 } },
        'Default priority',
        React.createElement(
          'select',
          {
            value: routineDefaultPriority(draft) ?? '',
            onChange: (event) => sf('priority', event.target.value || null),
            style: inpS,
          },
          React.createElement('option', { value: '' }, 'No priority'),
          Object.keys(priOrder).map((priority) => React.createElement('option', { key: priority, value: priority }, priority))
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
          'FREQUENCY'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              gap: 0,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid ' + C.bo,
              width: 'fit-content',
            },
          },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                sf('frequency', 'weekly');
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 16px',
                background: !isMonthly ? C.gr + '22' : C.ca,
                color: !isMonthly ? C.gr : C.mu,
                border: 'none',
                borderRight: '1px solid ' + C.bo,
                cursor: 'pointer',
                fontWeight: !isMonthly ? 'bold' : 'normal',
              },
            },
            'Weekly'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                sf('frequency', 'monthly');
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 16px',
                background: isMonthly ? C.te + '22' : C.ca,
                color: isMonthly ? C.te : C.mu,
                border: 'none',
                cursor: 'pointer',
                fontWeight: isMonthly ? 'bold' : 'normal',
              },
            },
            'Monthly'
          )
        )
      ),
      React.createElement('label', { style: { display:'flex', alignItems:'center', gap:8, marginBottom:14, color:C.mu, fontSize:11 } },
        'Repeat every',
        React.createElement('select', { value:routineInterval(draft), onChange:e=>sf('repeatEvery',Number(e.target.value)), style:{...inpS,width:70}, 'aria-label':'Repeat interval' },
          Array.from({length:12},(_,i)=>React.createElement('option',{key:i+1,value:i+1},i+1))),
        isMonthly ? 'month(s)' : 'week(s)'),
      !isMonthly &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 14 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
            'REPEAT ON'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            DAY_LABELS.map(function (d) {
              var on = (draft.days || []).indexOf(d.v) !== -1;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: d.v,
                  onClick: function () {
                    toggleDay(d.v);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + (on ? C.gr : C.bo),
                    background: on ? C.gr + '22' : C.ca,
                    color: on ? C.gr : C.mu,
                    cursor: 'pointer',
                    fontWeight: on ? 'bold' : 'normal',
                  },
                },
                d.l
              );
            })
          )
        ),
      isMonthly &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              marginBottom: 14,
              padding: '12px 14px',
              background: C.su,
              borderRadius: 7,
              border: '1px solid ' + C.te + '33',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 8 } },
            'REPEAT ON'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 0,
                borderRadius: 6,
                overflow: 'hidden',
                border: '1px solid ' + C.bo,
                width: 'fit-content',
                marginBottom: 12,
              },
            },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  sf('monthlyType', 'date');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 14px',
                  background: draft.monthlyType === 'date' ? C.te + '22' : C.ca,
                  color: draft.monthlyType === 'date' ? C.te : C.mu,
                  border: 'none',
                  borderRight: '1px solid ' + C.bo,
                  cursor: 'pointer',
                  fontWeight: draft.monthlyType === 'date' ? 'bold' : 'normal',
                },
              },
              'By Date'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  sf('monthlyType', 'weekday');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 14px',
                  background: draft.monthlyType === 'weekday' ? C.te + '22' : C.ca,
                  color: draft.monthlyType === 'weekday' ? C.te : C.mu,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: draft.monthlyType === 'weekday' ? 'bold' : 'normal',
                },
              },
              'By Weekday'
            )
          ),
          draft.monthlyType === 'date' &&
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Day of month (1–31; short months use the last day):'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 } },
                [
                  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
                  26, 27, 28, 29, 30, 31,
                ].map(function (n) {
                  var on = draft.monthDay === n;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: n,
                      onClick: function () {
                        sf('monthDay', n);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        width: 30,
                        height: 28,
                        borderRadius: 4,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    n
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'label',
                { style: { display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' } },
                /*#__PURE__*/ React.createElement('input', {
                  type: 'checkbox',
                  checked: !!draft.skipWeekends,
                  onChange: function (e) {
                    sf('skipWeekends', e.target.checked);
                  },
                  style: { accentColor: C.te },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: draft.skipWeekends ? C.te : C.mu } },
                  'If date falls on weekend, use next weekday'
                )
              )
            ),
          draft.monthlyType === 'weekday' &&
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Which occurrence:'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 5, marginBottom: 10, flexWrap: 'wrap' } },
                WEEK_OPTS.map(function (w) {
                  var on = draft.monthWeek === w.v;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: w.v,
                      onClick: function () {
                        sf('monthWeek', w.v);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    w.l
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Day of week:'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 5, flexWrap: 'wrap' } },
                DAY_LABELS.map(function (d) {
                  var on = draft.monthDow === d.v;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: d.v,
                      onClick: function () {
                        sf('monthDow', d.v);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    d.l
                  );
                })
              )
            )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
            'START DATE'
          ),
          /*#__PURE__*/ React.createElement('input', {
            type: 'date',
            value: draft.startDate || '',
            onChange: function (e) {
              sf('startDate', e.target.value);
            },
            style: Object.assign({}, inpS, { colorScheme: 'dark' }),
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
              'END DATE'
            ),
            /*#__PURE__*/ React.createElement(
              'label',
              { style: { display: 'flex', gap: 4, alignItems: 'center', cursor: 'pointer' } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'checkbox',
                checked: !!draft.indefinite,
                onChange: function (e) {
                  sf('indefinite', e.target.checked);
                },
                style: { accentColor: C.gr },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: draft.indefinite ? C.gr : C.mu } },
                'Indefinite'
              )
            )
          ),
          /*#__PURE__*/ React.createElement('input', {
            type: 'date',
            value: draft.endDate || '',
            onChange: function (e) {
              sf('endDate', e.target.value);
            },
            disabled: !!draft.indefinite,
            style: Object.assign({}, inpS, { colorScheme: 'dark', opacity: draft.indefinite ? 0.4 : 1 }),
          })
        )
      ),
      isStandup && React.createElement(MeetingAttendeePicker, {
        teams: meetingTeams, roster: meetingRoster, selection: draft.attendeeSelection,
        onChange: (selection) => sf('attendeeSelection', selection),
      }),
      !isTour && !isStandup && /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'label',
          { style: { display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' } },
          /*#__PURE__*/ React.createElement('input', {
            type: 'checkbox',
            checked: !!draft.timeBlock,
            onChange: function (e) {
              sf('timeBlock', e.target.checked);
            },
            style: { accentColor: C.or },
          }),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: draft.timeBlock ? C.or : C.mu } },
            'Add to Schedule (time block)'
          )
        )
      ),
      hasTimeBlock &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 14,
              padding: '10px 12px',
              background: C.su,
              borderRadius: 6,
              border: '1px solid ' + C.or + '33',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'START TIME'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'time',
              'aria-label': 'Start time',
              value: draft.startTime || '',
              onChange: function (e) {
                sf('startTime', e.target.value);
              },
              style: Object.assign({}, inpS, { colorScheme: 'dark' }),
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'END TIME'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'time',
              'aria-label': 'End time',
              value: draft.endTime || '',
              onChange: function (e) {
                sf('endTime', e.target.value);
              },
              style: Object.assign({}, inpS, { colorScheme: 'dark' }),
            })
          )
        ),
      isTour &&
        React.createElement(
          'div',
          { style: { marginBottom: 14, fontSize: 11 } },
          React.createElement(
            'label',
            { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            React.createElement('input', {
              type: 'checkbox',
              checked: draft.tourPrep !== false,
              onChange: (event) => sf('tourPrep', event.target.checked),
            }),
            'Add the advance Teams / DND prep task'
          ),
          draft.tourPrep !== false &&
            React.createElement(
              'label',
              { style: { display: 'grid', gap: 5, marginTop: 8, color: C.mu } },
              'DND time',
              React.createElement('input', {
                type: 'time',
                value: draft.tourDndTime || (draft.startTime ? subtractMins(draft.startTime, 30) : ''),
                onChange: (event) => sf('tourDndTime', event.target.value),
                style: { ...inpS, colorScheme: 'dark' },
              })
            )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 } },
        routine
          ? confirmDel
            ? /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  'Delete this routine?'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      onDelete(routine.id);
                    },
                    style: Object.assign({}, btnBase, {
                      border: '1px solid ' + C.rd,
                      background: '#2a1515',
                      color: C.rd,
                    }),
                  },
                  'Yes'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      setConfirmDel(false);
                    },
                    style: Object.assign({}, btnBase, {
                      border: '1px solid ' + C.bo,
                      background: 'transparent',
                      color: C.mu,
                    }),
                  },
                  'Cancel'
                )
              )
            : /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    setConfirmDel(true);
                  },
                  style: Object.assign({}, btnBase, {
                    border: '1px solid ' + C.rd + '44',
                    background: 'transparent',
                    color: C.rd,
                  }),
                },
                'Delete'
              )
          : /*#__PURE__*/ React.createElement('div', null),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 8 } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: onClose,
              style: Object.assign({}, btnBase, {
                border: '1px solid ' + C.bo,
                background: 'transparent',
                color: C.mu,
              }),
            },
            'Cancel'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                if (canSave) {
                  const keepOccurrences = routine && Object.keys(draft).every((key) =>
                    key === 'priority' || JSON.stringify(draft[key]) === JSON.stringify(initialDraft[key]));
                  onSave(draft, keepOccurrences);
                }
              },
              disabled: !canSave,
              style: Object.assign({}, btnBase, {
                border: '1px solid ' + (canSave ? C.gr : C.bo + '44'),
                background: canSave ? C.gr + '22' : 'transparent',
                color: canSave ? C.gr : C.mu,
                cursor: canSave ? 'pointer' : 'not-allowed',
              }),
            },
            'Save'
          )
        )
      )
    )
  );
}

// ── ScenarioLibraryModal ───────────────────────────────────────────────────────
/**
 * ScenarioLibraryModal — manage the mock call scenario library.
 * Supports add, edit, delete, and reorder of scenario entries.
 * @param {Object[]} scenarios - Current scenario library array.
 * @param {Function} onSave - Called with updated scenarios array on save.
 * @param {Function} onClose - Modal close handler.
 */
function ScenarioLibraryModal({
  scenarios,
  onSave,
  pathways,
  onSavePathways,
  bankMeta,
  onSaveBankMeta,
  onClose,
}) {
  var inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: '#1c1f2b',
    color: '#e8ebf4',
    border: '1px solid #252836',
    borderRadius: 6,
    padding: '5px 8px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  };
  var taS = {
    fontFamily: MO,
    fontSize: 11,
    background: '#1c1f2b',
    color: '#e8ebf4',
    border: '1px solid #252836',
    borderRadius: 6,
    padding: '6px 8px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical',
    lineHeight: 1.5,
  };
  var lblS = { fontFamily: MO, fontSize: 11, color: '#8b90a8', letterSpacing: 0.5, marginBottom: 2 };
  var [showImport, setShowImport] = useState(false);
  var [showPathways, setShowPathways] = useState(false);
  var sorted = [...scenarios].sort(function (a, b) {
    return (parseInt(a.num) || 0) - (parseInt(b.num) || 0);
  });
  var [selId, setSelId] = useState(sorted.length > 0 ? sorted[0].id : null);
  var [draft, setDraft] = useState(null);
  var [dirty, setDirty] = useState(false);
  var [confirm, setConfirm] = useState(false);
  var [editing, setEditing] = useState(false);
  var [copiedField, setCopiedField] = useState(null);
  var [filterPanel, setFilterPanel] = useState('');
  var [activeTab, setActiveTab] = useState('caller');
  var sel =
    scenarios.find(function (s) {
      return s.id === selId;
    }) || null;
  var openScenario = function (s) {
    setSelId(s.id);
    setDraft({ ...s });
    setDirty(false);
    setConfirm(false);
    setEditing(false);
    setCopiedField(null);
    setActiveTab('caller');
  };
  var newScenario = function () {
    var ns = {
      id: nid(),
      num: '',
      callTitle: '',
      panel: '',
      difficultyBand: '',
      isWriteOff: false,
      trainingDays: '',
      personaCode: '',
      personaName: '',
      continuityGroup: null,
      openingStatement: '',
      callerInstructions: '',
      volunteerInitially: '',
      onlyIfAsked: '',
      doNotVolunteer: '',
      misleadingInfo: '',
      testsAvailable: '',
      hardwareCapabilities: '',
      requiresDealerAdmin: null,
      requiresRemoteLink: null,
      requiresNetwork: null,
      requiresCellular: null,
      requiresPriorWinTouch: null,
      requiresPictures: null,
      requiresLiveTesting: null,
      faultSetup: '',
      resetReuse: '',
      verificationStatus: '',
      expectedOutcome: '',
      evaluationIntent: '',
      winTouchExpectation: '',
      wintouchOptional: false,
      problemStatement: '',
      moreInfo: '',
      answer: '',
    };
    var updated = [...scenarios, ns];
    onSave(updated);
    setSelId(ns.id);
    setDraft({ ...ns });
    setDirty(false);
    setConfirm(false);
    setEditing(true);
    setCopiedField(null);
    setActiveTab('caller');
  };
  var saveDraft = function () {
    if (!draft) return;
    var updated = scenarios.map(function (s) {
      return s.id === draft.id ? { ...draft } : s;
    });
    onSave(updated);
    setDirty(false);
    setEditing(false);
  };
  var deleteSel = function () {
    if (!selId) return;
    var updated = scenarios.filter(function (s) {
      return s.id !== selId;
    });
    onSave(updated);
    var remaining = updated.sort(function (a, b) {
      return (parseInt(a.num) || 0) - (parseInt(b.num) || 0);
    });
    if (remaining.length > 0) {
      setSelId(remaining[0].id);
      setDraft({ ...remaining[0] });
    } else {
      setSelId(null);
      setDraft(null);
    }
    setConfirm(false);
    setDirty(false);
  };
  var setField = function (k, v) {
    setDraft(function (p) {
      return { ...p, [k]: v };
    });
    setDirty(true);
  }; // Sync draft when sel changes externally (e.g. after new/save)
  React.useEffect(
    function () {
      if (selId && !draft) {
        var found = scenarios.find(function (s) {
          return s.id === selId;
        });
        if (found) setDraft({ ...found });
      }
    },
    [selId, scenarios]
  );
  var panelObj = {};
  scenarios.forEach(function (s) {
    if (s.panel) panelObj[s.panel] = true;
  });
  var panels = Object.keys(panelObj).sort();
  var filtered = filterPanel
    ? sorted.filter(function (s) {
        return s.panel === filterPanel;
      })
    : sorted;
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 820, maxH: '92vh', flex: true },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '14px 20px',
          borderBottom: '1px solid #252836',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flexShrink: 0 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: '#a855f7', fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
          '\uD83D\uDCD6 MOCK CALL SCENARIO LIBRARY'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: '#e8ebf4', fontFamily: MO, fontSize: 15, fontWeight: 'bold' } },
          filterPanel ? filtered.length + ' of ' + scenarios.length : scenarios.length,
          ' Scenario',
          scenarios.length !== 1 ? 's' : ''
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              setFilterPanel('');
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 12px',
              borderRadius: 20,
              border: '1px solid ' + (filterPanel === '' ? '#a855f7' : '#252836'),
              background: filterPanel === '' ? '#a855f722' : 'transparent',
              color: filterPanel === '' ? '#a855f7' : '#8b90a8',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            },
          },
          'All'
        ),
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: filterPanel,
            onChange: function (e) {
              setFilterPanel(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 10px',
              borderRadius: 20,
              border: '1px solid ' + (filterPanel ? '#a855f7' : '#252836'),
              background: filterPanel ? '#a855f722' : '#1c1f2b',
              color: filterPanel ? '#a855f7' : '#8b90a8',
              cursor: 'pointer',
              outline: 'none',
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, 'Panel type...'),
          panels.map(function (p) {
            return /*#__PURE__*/ React.createElement('option', { key: p, value: p }, p);
          })
        )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: onClose,
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '4px 10px',
            background: 'transparent',
            border: '1px solid #252836',
            borderRadius: 5,
            color: '#8b90a8',
            cursor: 'pointer',
            flexShrink: 0,
          },
        },
        '\u2715'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', flex: 1, overflow: 'hidden' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            width: 180,
            flexShrink: 0,
            borderRight: '1px solid #252836',
            display: 'flex',
            flexDirection: 'column',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: '10px 10px 6px', flexShrink: 0 } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: newScenario,
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 0',
                width: '100%',
                borderRadius: 5,
                border: '1px solid #a855f7' + '66',
                background: '#a855f7' + '11',
                color: '#a855f7',
                cursor: 'pointer',
              },
            },
            '+ New Scenario'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowImport(true);
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 0',
                width: '100%',
                marginTop: 6,
                borderRadius: 5,
                border: '1px solid #3b82f666',
                background: '#3b82f611',
                color: '#3b82f6',
                cursor: 'pointer',
              },
            },
            '\uD83D\uDCE5 Import'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowPathways(true);
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 0',
                width: '100%',
                marginTop: 6,
                borderRadius: 5,
                border: '1px solid #22c55e66',
                background: '#22c55e11',
                color: '#22c55e',
                cursor: 'pointer',
              },
            },
            '\uD83D\uDDFA Pathways'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { overflowY: 'auto', flex: 1, padding: '0 6px 10px' } },
          filtered.map(function (s) {
            var active = s.id === selId;
            var dc = DIFFICULTY_COLORS[s.difficultyBand] || '#8b90a8';
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: s.id,
                onClick: function () {
                  openScenario(s);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '7px 9px',
                  borderRadius: 5,
                  marginBottom: 3,
                  cursor: 'pointer',
                  background: active ? '#a855f7' + '22' : 'transparent',
                  border: '1px solid ' + (active ? '#a855f7' + '55' : 'transparent'),
                  color: active ? '#e8ebf4' : '#8b90a8',
                  transition: 'all .15s',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 5 } },
                s.difficultyBand &&
                  /*#__PURE__*/ React.createElement('span', {
                    style: { width: 6, height: 6, borderRadius: '50%', background: dc, flexShrink: 0 },
                  }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontWeight: 'bold', color: active ? '#a855f7' : '#8b90a8' } },
                  '#',
                  s.num || '—'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontSize: 10,
                    marginTop: 1,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  },
                },
                s.callTitle || s.panel || 'No title'
              )
            );
          }),
          scenarios.length === 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  color: '#8b90a8',
                  padding: '10px 4px',
                  textAlign: 'center',
                },
              },
              'No scenarios yet'
            ),
          scenarios.length > 0 &&
            filtered.length === 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  color: '#8b90a8',
                  padding: '10px 4px',
                  textAlign: 'center',
                },
              },
              'No matches'
            )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, overflowY: 'auto', padding: '10px 16px' } },
        draft
          ? editing
            ? /*#__PURE__*/ React.createElement(
                'div',
                null,
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: '#a855f7',
                      letterSpacing: 1,
                      marginBottom: 6,
                      marginTop: 2,
                    },
                  },
                  'BASIC INFO'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'MOCK CALL #'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.num || '',
                      onChange: function (e) {
                        setField('num', e.target.value);
                      },
                      placeholder: 'e.g. 19',
                      style: inpS,
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'PANEL / PRODUCT'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.panel || '',
                      onChange: function (e) {
                        setField('panel', e.target.value);
                      },
                      placeholder: 'e.g. XT50',
                      style: inpS,
                    })
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement('div', { style: lblS }, 'CALL TITLE'),
                  /*#__PURE__*/ React.createElement('input', {
                    value: draft.callTitle || '',
                    onChange: function (e) {
                      setField('callTitle', e.target.value);
                    },
                    placeholder: 'e.g. Zone fault on XT30',
                    style: inpS,
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'DIFFICULTY'),
                    /*#__PURE__*/ React.createElement(
                      'select',
                      {
                        value: draft.difficultyBand || '',
                        onChange: function (e) {
                          setField('difficultyBand', e.target.value);
                        },
                        style: inpS,
                      },
                      /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014'),
                      /*#__PURE__*/ React.createElement('option', { value: 'Basic' }, 'Basic'),
                      /*#__PURE__*/ React.createElement(
                        'option',
                        { value: 'Intermediate' },
                        'Intermediate'
                      ),
                      /*#__PURE__*/ React.createElement('option', { value: 'Advanced' }, 'Advanced'),
                      /*#__PURE__*/ React.createElement('option', { value: 'Write-Off' }, 'Write-Off')
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'TRAINING SOURCE DAY(S)'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.trainingDays || '',
                      onChange: function (e) {
                        setField('trainingDays', e.target.value);
                      },
                      placeholder: 'e.g. Day 5',
                      style: inpS,
                    })
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'PERSONA CODE'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.personaCode || '',
                      onChange: function (e) {
                        setField('personaCode', e.target.value);
                      },
                      placeholder: 'e.g. P1 or P9+P8',
                      style: inpS,
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'PERSONA NAME'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.personaName || '',
                      onChange: function (e) {
                        setField('personaName', e.target.value);
                      },
                      placeholder: 'e.g. Open Book',
                      style: inpS,
                    })
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: 1 } },
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, 'CONTINUITY GROUP'),
                    /*#__PURE__*/ React.createElement('input', {
                      value: draft.continuityGroup || '',
                      onChange: function (e) {
                        setField('continuityGroup', e.target.value || null);
                      },
                      placeholder: 'e.g. XT50-INSTALL-A',
                      style: inpS,
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'label',
                    {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontFamily: MO,
                        fontSize: 11,
                        color: '#8b90a8',
                        cursor: 'pointer',
                        paddingTop: 14,
                      },
                    },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      checked: !!draft.isWriteOff,
                      onChange: function (e) {
                        setField('isWriteOff', e.target.checked);
                      },
                    }),
                    'Write-off call'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'label',
                    {
                      title:
                        'Ticket preferred but not required. A logged ticket still counts; no ticket is not counted against the trainee in reports.',
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontFamily: MO,
                        fontSize: 11,
                        color: '#8b90a8',
                        cursor: 'pointer',
                        paddingTop: 14,
                      },
                    },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      checked: !!draft.wintouchOptional,
                      onChange: function (e) {
                        setField('wintouchOptional', e.target.checked);
                      },
                    }),
                    'HubSpot ticket optional'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: '#a855f7',
                      letterSpacing: 1,
                      marginBottom: 6,
                      borderTop: '1px solid #252836',
                      paddingTop: 12,
                    },
                  },
                  '\uD83D\uDC64 SEASONED CALLER FIELDS'
                ),
                [
                  { key: 'openingStatement', label: 'OPENING STATEMENT', ph: 'Caller opening line...' },
                  {
                    key: 'callerInstructions',
                    label: 'HOW THE SEASONED CALLER SHOULD PLAY IT',
                    ph: 'Persona-specific play instructions...',
                  },
                  { key: 'volunteerInitially', label: 'VOLUNTEER INITIALLY', ph: '' },
                  { key: 'onlyIfAsked', label: 'ONLY IF ASKED / PROPERLY DISCOVERED', ph: '' },
                  { key: 'doNotVolunteer', label: 'DO NOT VOLUNTEER', ph: '' },
                  { key: 'misleadingInfo', label: 'MISLEADING / INCORRECT CALLER INFORMATION', ph: '' },
                  { key: 'testsAvailable', label: 'TESTS AVAILABLE', ph: '' },
                ].map(function (f) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    { key: f.key, style: { marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, f.label),
                    /*#__PURE__*/ React.createElement('textarea', {
                      value: draft[f.key] || '',
                      onChange: function (e) {
                        setField(f.key, e.target.value);
                      },
                      placeholder: f.ph,
                      rows: 3,
                      style: taS,
                    })
                  );
                }),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: '#a855f7',
                      letterSpacing: 1,
                      marginBottom: 6,
                      borderTop: '1px solid #252836',
                      paddingTop: 12,
                    },
                  },
                  '\uD83D\uDD27 TRAINER SETUP FIELDS'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: lblS },
                    'REQUIRED HARDWARE / CAPABILITIES (RAW)'
                  ),
                  /*#__PURE__*/ React.createElement('textarea', {
                    value: draft.hardwareCapabilities || '',
                    onChange: function (e) {
                      setField('hardwareCapabilities', e.target.value);
                    },
                    rows: 3,
                    style: taS,
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 } },
                  [
                    { key: 'requiresDealerAdmin', label: 'DEALER ADMIN' },
                    { key: 'requiresRemoteLink', label: 'REMOTE LINK' },
                    { key: 'requiresNetwork', label: 'NETWORK' },
                    { key: 'requiresCellular', label: 'CELLULAR' },
                    { key: 'requiresPriorWinTouch', label: 'PRIOR HUBSPOT' },
                    { key: 'requiresPictures', label: 'PICTURES' },
                    { key: 'requiresLiveTesting', label: 'LIVE TESTING' },
                  ].map(function (f) {
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      { key: f.key },
                      /*#__PURE__*/ React.createElement('div', { style: lblS }, f.label),
                      /*#__PURE__*/ React.createElement(
                        'select',
                        {
                          value: draft[f.key] || '',
                          onChange: function (e) {
                            setField(f.key, e.target.value || null);
                          },
                          style: inpS,
                        },
                        /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014'),
                        /*#__PURE__*/ React.createElement('option', { value: 'Required' }, 'Required'),
                        /*#__PURE__*/ React.createElement('option', { value: 'Optional' }, 'Optional'),
                        /*#__PURE__*/ React.createElement('option', { value: 'Not Needed' }, 'Not Needed'),
                        /*#__PURE__*/ React.createElement(
                          'option',
                          { value: 'Not Available' },
                          'Not Available'
                        )
                      )
                    );
                  })
                ),
                [
                  { key: 'faultSetup', label: 'FAULT SETUP' },
                  { key: 'resetReuse', label: 'RESET / REUSE' },
                  { key: 'verificationStatus', label: 'TECHNICAL VERIFICATION STATUS' },
                ].map(function (f) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    { key: f.key, style: { marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, f.label),
                    /*#__PURE__*/ React.createElement('textarea', {
                      value: draft[f.key] || '',
                      onChange: function (e) {
                        setField(f.key, e.target.value);
                      },
                      rows: 3,
                      style: taS,
                    })
                  );
                }),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: '#a855f7',
                      letterSpacing: 1,
                      marginBottom: 6,
                      borderTop: '1px solid #252836',
                      paddingTop: 12,
                    },
                  },
                  '\u2705 EVALUATION FIELDS'
                ),
                [
                  { key: 'expectedOutcome', label: 'EXPECTED SOLUTION / ACCEPTABLE OUTCOME' },
                  { key: 'evaluationIntent', label: 'EVALUATION INTENT' },
                  { key: 'winTouchExpectation', label: 'HUBSPOT EXPECTATION' },
                ].map(function (f) {
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    { key: f.key, style: { marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement('div', { style: lblS }, f.label),
                    /*#__PURE__*/ React.createElement('textarea', {
                      value: draft[f.key] || '',
                      onChange: function (e) {
                        setField(f.key, e.target.value);
                      },
                      rows: 3,
                      style: taS,
                    })
                  );
                }),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      gap: 8,
                      alignItems: 'center',
                      marginTop: 12,
                      borderTop: '1px solid #252836',
                      paddingTop: 12,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: saveDraft,
                      disabled: !dirty,
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '6px 16px',
                        borderRadius: 5,
                        border: '1px solid #22c55e' + (dirty ? '' : '44'),
                        background: dirty ? '#22c55e22' : 'transparent',
                        color: dirty ? '#22c55e' : '#8b90a8',
                        cursor: dirty ? 'pointer' : 'not-allowed',
                      },
                    },
                    '\uD83D\uDCBE Save'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        setEditing(false);
                        setDirty(false);
                        var orig = scenarios.find(function (s) {
                          return s.id === selId;
                        });
                        if (orig) setDraft({ ...orig });
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '6px 14px',
                        borderRadius: 5,
                        border: '1px solid #252836',
                        background: 'transparent',
                        color: '#8b90a8',
                        cursor: 'pointer',
                      },
                    },
                    'Cancel'
                  ),
                  !confirm
                    ? /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: function () {
                            setConfirm(true);
                          },
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            padding: '6px 14px',
                            borderRadius: 5,
                            border: '1px solid #ef444444',
                            background: 'transparent',
                            color: '#ef4444',
                            cursor: 'pointer',
                            marginLeft: 'auto',
                          },
                        },
                        '\uD83D\uDDD1 Delete'
                      )
                    : /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6, alignItems: 'center', marginLeft: 'auto' } },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 10, color: '#8b90a8' } },
                          'Delete this scenario?'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: deleteSel,
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              padding: '4px 12px',
                              borderRadius: 5,
                              border: '1px solid #ef4444',
                              background: '#2a1515',
                              color: '#ef4444',
                              cursor: 'pointer',
                            },
                          },
                          'Yes, delete'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function () {
                              setConfirm(false);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              padding: '4px 10px',
                              borderRadius: 5,
                              border: '1px solid #252836',
                              background: 'transparent',
                              color: '#8b90a8',
                              cursor: 'pointer',
                            },
                          },
                          'Cancel'
                        )
                      )
                )
              )
            : /*#__PURE__*/ React.createElement(
                'div',
                null,
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 10,
                      gap: 8,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: 4,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: '#e8ebf4' } },
                        '#',
                        draft.num || '—',
                        ' ',
                        draft.callTitle || 'Untitled'
                      ),
                      draft.difficultyBand &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 8px',
                              borderRadius: 10,
                              border:
                                '1px solid ' +
                                (DIFFICULTY_COLORS[draft.difficultyBand] || '#8b90a8') +
                                '55',
                              color: DIFFICULTY_COLORS[draft.difficultyBand] || '#8b90a8',
                              background: (DIFFICULTY_COLORS[draft.difficultyBand] || '#8b90a8') + '11',
                            },
                          },
                          draft.difficultyBand
                        ),
                      draft.isWriteOff &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 8px',
                              borderRadius: 10,
                              border: '1px solid #ef444455',
                              color: '#ef4444',
                              background: '#ef444411',
                            },
                          },
                          'WRITE-OFF'
                        ),
                      draft.wintouchOptional &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 8px',
                              borderRadius: 10,
                              border: '1px solid #14b8a655',
                              color: '#14b8a6',
                              background: '#14b8a611',
                            },
                          },
                          'HUBSPOT OPTIONAL'
                        ),
                      draft.verificationStatus &&
                        /needs verification/i.test(draft.verificationStatus) &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 8px',
                              borderRadius: 10,
                              border: '1px solid #eab30855',
                              color: '#eab308',
                              background: '#eab30811',
                            },
                          },
                          '\u26A0 NEEDS VERIFICATION'
                        )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          color: '#8b90a8',
                          display: 'flex',
                          gap: 12,
                          flexWrap: 'wrap',
                        },
                      },
                      draft.panel &&
                        /*#__PURE__*/ React.createElement('span', null, '\uD83D\uDD27 ', draft.panel),
                      (draft.personaCode || draft.personaName) &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          null,
                          '\uD83C\uDFAD ',
                          draft.personaCode,
                          draft.personaName ? ' - ' + draft.personaName : ''
                        ),
                      draft.trainingDays &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          null,
                          '\uD83D\uDCC5 ',
                          draft.trainingDays
                        ),
                      draft.continuityGroup &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          null,
                          '\uD83D\uDD17 ',
                          draft.continuityGroup
                        )
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        setEditing(true);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '5px 14px',
                        borderRadius: 5,
                        border: '1px solid #a855f766',
                        background: '#a855f711',
                        color: '#a855f7',
                        cursor: 'pointer',
                        flexShrink: 0,
                      },
                    },
                    '\u270F\uFE0F Edit'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { display: 'flex', gap: 4, marginBottom: 12, borderBottom: '1px solid #252836' },
                  },
                  [
                    { key: 'caller', label: '👤 Seasoned Caller' },
                    { key: 'trainer', label: '🔧 Trainer Setup' },
                    { key: 'eval', label: '✅ Evaluation' },
                  ].map(function (t) {
                    var on = activeTab === t.key;
                    return /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: t.key,
                        onClick: function () {
                          setActiveTab(t.key);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '6px 12px',
                          border: 'none',
                          borderBottom: '2px solid ' + (on ? '#a855f7' : 'transparent'),
                          background: 'transparent',
                          color: on ? '#a855f7' : '#8b90a8',
                          cursor: 'pointer',
                        },
                      },
                      t.label
                    );
                  })
                ),
                (function () {
                  var tabFields =
                    activeTab === 'caller'
                      ? [
                          { key: 'openingStatement', label: 'OPENING STATEMENT' },
                          { key: 'callerInstructions', label: 'HOW THE SEASONED CALLER SHOULD PLAY IT' },
                          { key: 'volunteerInitially', label: 'VOLUNTEER INITIALLY' },
                          { key: 'onlyIfAsked', label: 'ONLY IF ASKED / PROPERLY DISCOVERED' },
                          { key: 'doNotVolunteer', label: 'DO NOT VOLUNTEER' },
                          { key: 'misleadingInfo', label: 'MISLEADING / INCORRECT CALLER INFORMATION' },
                          { key: 'testsAvailable', label: 'TESTS AVAILABLE' },
                        ]
                      : activeTab === 'trainer'
                        ? [
                            { key: 'hardwareCapabilities', label: 'REQUIRED HARDWARE / CAPABILITIES' },
                            { key: 'faultSetup', label: 'FAULT SETUP' },
                            { key: 'resetReuse', label: 'RESET / REUSE' },
                            { key: 'verificationStatus', label: 'TECHNICAL VERIFICATION STATUS' },
                          ]
                        : [
                            { key: 'expectedOutcome', label: 'EXPECTED SOLUTION / ACCEPTABLE OUTCOME' },
                            { key: 'evaluationIntent', label: 'EVALUATION INTENT' },
                            { key: 'winTouchExpectation', label: 'HUBSPOT EXPECTATION' },
                          ];
                  return tabFields.map(function (f) {
                    var val = draft[f.key] || '';
                    var isCopied = copiedField === f.key;
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      { key: f.key, style: { marginBottom: 8 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: 2,
                          },
                        },
                        /*#__PURE__*/ React.createElement('div', { style: lblS }, f.label),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function () {
                              navigator.clipboard.writeText(val).then(function () {
                                setCopiedField(f.key);
                                setTimeout(function () {
                                  setCopiedField(null);
                                }, 1500);
                              });
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 8px',
                              borderRadius: 4,
                              border: '1px solid ' + (isCopied ? '#22c55e44' : '#252836'),
                              background: 'transparent',
                              color: isCopied ? '#22c55e' : '#8b90a8',
                              cursor: 'pointer',
                              flexShrink: 0,
                              transition: 'color .15s',
                            },
                          },
                          isCopied ? '✓ Copied' : '📋'
                        )
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            color: val ? '#e8ebf4' : '#5a5f72',
                            lineHeight: 1.4,
                            whiteSpace: 'pre-wrap',
                            userSelect: 'text',
                          },
                        },
                        val || '—'
                      )
                    );
                  });
                })()
              )
          : /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  fontFamily: MO,
                  fontSize: 12,
                  color: '#8b90a8',
                },
              },
              'Select a scenario or create a new one'
            )
      )
    ),
    showImport &&
      /*#__PURE__*/ React.createElement(ImportScenariosModal, {
        scenarios: scenarios,
        pathways: pathways || [],
        bankMeta: bankMeta,
        onSaveScenarios: onSave,
        onSavePathways: onSavePathways,
        onSaveBankMeta: onSaveBankMeta,
        onClose: function () {
          setShowImport(false);
        },
      }),
    showPathways &&
      /*#__PURE__*/ React.createElement(PathwayViewerModal, {
        pathways: pathways || [],
        scenarios: scenarios,
        onSavePathways: onSavePathways,
        onClose: function () {
          setShowPathways(false);
        },
      })
  );
}
/**
 * ImportScenariosModal — paste-parse importer for the DMP mock-call bank format.
 * Accepts either a full 30-call bank paste or a single scenario paste; upserts by
 * scenario number (never blind-appends) per DMP_Mock_Call_Parser_Handoff_V1_0.
 * @param {Object[]} scenarios - Current scenario library array.
 * @param {Object[]} pathways - Current pathway variant array.
 * @param {Object|null} bankMeta - Current bank metadata (or null).
 * @param {Function} onSaveScenarios - Called with merged scenario array on confirm.
 * @param {Function} onSavePathways - Called with merged pathway array on confirm.
 * @param {Function} onSaveBankMeta - Called with new bank metadata on confirm.
 * @param {Function} onClose - Modal close handler.
 */
function ImportScenariosModal({
  scenarios,
  pathways,
  bankMeta,
  onSaveScenarios,
  onSavePathways,
  onSaveBankMeta,
  onClose,
}) {
  var [text, setText] = useState('');
  var [parsed, setParsed] = useState(null);
  var [stage, setStage] = useState('paste');
  var [fileError, setFileError] = useState('');
  var fileInputRef = useRef(null);
  var taS = {
    fontFamily: MO,
    fontSize: 11,
    background: '#1c1f2b',
    color: '#e8ebf4',
    border: '1px solid #252836',
    borderRadius: 6,
    padding: '8px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    resize: 'vertical',
    lineHeight: 1.5,
  };
  var handleFile = function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    setFileError('');
    var reader = new FileReader();
    reader.onload = function (ev) {
      setText(ev.target.result);
    };
    reader.onerror = function () {
      setFileError('Could not read that file. Try pasting the text instead.');
    };
    reader.readAsText(f);
    e.target.value = '';
  };
  var doParse = function () {
    var r = parseMockCallBankText(text);
    setParsed(r);
    setStage('review');
  };
  var doConfirm = function () {
    if (!parsed || parsed.errors.length > 0) return;
    if (parsed.scenarios.length > 0) {
      var byNum = {};
      scenarios.forEach(function (s) {
        byNum[s.num] = s;
      });
      parsed.scenarios.forEach(function (s) {
        var ex = byNum[s.num];
        byNum[s.num] =
          ex && ex.wintouchOptional && s.wintouchOptional === undefined
            ? Object.assign({}, s, { wintouchOptional: true })
            : s;
      });
      var merged = Object.keys(byNum).map(function (k) {
        return byNum[k];
      });
      onSaveScenarios(merged);
    }
    if (parsed.pathways.length > 0) {
      var byKey = {};
      pathways.forEach(function (p) {
        byKey[p.level + '|' + p.variant] = p;
      });
      parsed.pathways.forEach(function (p) {
        var k = p.level + '|' + p.variant;
        var ex = byKey[k];
        byKey[k] = ex ? Object.assign({}, p, { id: ex.id }) : p;
      });
      var mergedP = Object.keys(byKey).map(function (k) {
        return byKey[k];
      });
      onSavePathways(mergedP);
    }
    if (parsed.bankMeta) onSaveBankMeta(parsed.bankMeta);
    onClose();
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 720, maxH: '90vh', flex: true },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '14px 20px', borderBottom: '1px solid #252836', flexShrink: 0 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { color: '#a855f7', fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
        '\uD83D\uDCE5 IMPORT MOCK CALL BANK'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { color: '#e8ebf4', fontFamily: MO, fontSize: 14, fontWeight: 'bold' } },
        stage === 'paste' ? 'Paste bank text or a single scenario' : 'Review before import'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1, overflowY: 'auto', padding: '14px 20px' } },
      stage === 'paste' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  fileInputRef.current && fileInputRef.current.click();
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '6px 14px',
                  borderRadius: 5,
                  border: '1px solid #a855f766',
                  background: '#a855f711',
                  color: '#a855f7',
                  cursor: 'pointer',
                },
              },
              '\uD83D\uDCC1 Upload .md / .txt File'
            ),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 10, color: '#8b90a8' } },
              'or paste below'
            ),
            /*#__PURE__*/ React.createElement('input', {
              ref: fileInputRef,
              type: 'file',
              accept: '.md,.txt,text/markdown,text/plain',
              onChange: handleFile,
              style: { display: 'none' },
            })
          ),
          fileError &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: '#ef4444', marginBottom: 8 } },
              fileError
            ),
          /*#__PURE__*/ React.createElement('textarea', {
            value: text,
            onChange: function (e) {
              setText(e.target.value);
            },
            rows: 16,
            placeholder: "Paste the full bank markdown, or a single '## Mock Call #N - Title' block...",
            style: taS,
          })
        ),
      stage === 'review' &&
        parsed &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 12, color: '#e8ebf4' } },
              '\uD83D\uDCCB ',
              parsed.scenarios.length,
              ' scenario',
              parsed.scenarios.length !== 1 ? 's' : '',
              ' parsed'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 12, color: '#e8ebf4' } },
              '\uD83D\uDDFA ',
              parsed.pathways.length,
              ' pathway variant',
              parsed.pathways.length !== 1 ? 's' : '',
              ' parsed'
            ),
            parsed.bankMeta &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: '#8b90a8' } },
                'Bank v',
                parsed.bankMeta.bankVersion,
                ' \xB7 ',
                parsed.bankMeta.bankDate
              )
          ),
          parsed.errors.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  marginBottom: 12,
                  padding: 10,
                  borderRadius: 6,
                  border: '1px solid #ef444455',
                  background: '#ef444411',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    fontWeight: 'bold',
                    color: '#ef4444',
                    marginBottom: 4,
                  },
                },
                '\u26D4 ',
                parsed.errors.length,
                ' error',
                parsed.errors.length !== 1 ? 's' : '',
                ' \u2014 must fix before import'
              ),
              parsed.errors.map(function (e, i) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { key: i, style: { fontFamily: MO, fontSize: 11, color: '#e8ebf4', marginBottom: 2 } },
                  '\u2022 ',
                  e
                );
              })
            ),
          parsed.warnings.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  marginBottom: 12,
                  padding: 10,
                  borderRadius: 6,
                  border: '1px solid #eab30855',
                  background: '#eab30811',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    fontWeight: 'bold',
                    color: '#eab308',
                    marginBottom: 4,
                  },
                },
                '\u26A0 ',
                parsed.warnings.length,
                ' warning',
                parsed.warnings.length !== 1 ? 's' : '',
                " \u2014 review, won't block import"
              ),
              parsed.warnings.map(function (w, i) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { key: i, style: { fontFamily: MO, fontSize: 11, color: '#e8ebf4', marginBottom: 2 } },
                  '\u2022 ',
                  w
                );
              })
            ),
          parsed.scenarios.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 8 } },
              parsed.scenarios
                .slice()
                .sort(function (a, b) {
                  return a.num - b.num;
                })
                .map(function (s) {
                  var existing = scenarios.filter(function (x) {
                    return x.num === s.num;
                  })[0];
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: s.id,
                      style: {
                        display: 'flex',
                        gap: 8,
                        alignItems: 'center',
                        padding: '5px 0',
                        borderBottom: '1px solid #25283644',
                        fontFamily: MO,
                        fontSize: 11,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: '#a855f7', width: 34, flexShrink: 0 } },
                      '#',
                      s.num
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: '#e8ebf4', flex: 1 } },
                      s.callTitle
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: '#8b90a8' } },
                      s.difficultyBand
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: existing ? '#eab308' : '#22c55e', fontSize: 10 } },
                      existing ? 'update' : 'new'
                    )
                  );
                })
            )
        )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '12px 20px',
          borderTop: '1px solid #252836',
          flexShrink: 0,
          display: 'flex',
          gap: 8,
        },
      },
      stage === 'paste'
        ? /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: doParse,
              disabled: !text.trim(),
              style: {
                fontFamily: MO,
                fontSize: 12,
                padding: '7px 16px',
                borderRadius: 5,
                border: '1px solid ' + (text.trim() ? '#a855f7' : '#252836'),
                background: text.trim() ? '#a855f722' : 'transparent',
                color: text.trim() ? '#a855f7' : '#8b90a8',
                cursor: text.trim() ? 'pointer' : 'not-allowed',
              },
            },
            'Parse'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, width: '100%' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setStage('paste');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 14px',
                  borderRadius: 5,
                  border: '1px solid #252836',
                  background: 'transparent',
                  color: '#8b90a8',
                  cursor: 'pointer',
                },
              },
              '\u2190 Back to Edit'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: doConfirm,
                disabled: parsed.errors.length > 0,
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 16px',
                  borderRadius: 5,
                  border: '1px solid ' + (parsed.errors.length > 0 ? '#252836' : '#22c55e'),
                  background: parsed.errors.length > 0 ? 'transparent' : '#22c55e22',
                  color: parsed.errors.length > 0 ? '#8b90a8' : '#22c55e',
                  cursor: parsed.errors.length > 0 ? 'not-allowed' : 'pointer',
                  marginLeft: 'auto',
                },
              },
              '\u2713 Confirm Import'
            )
          )
    )
  );
}
/**
 * PathwayViewerModal — read-only reference view of the approved mock-call pathway
 * variants (Developing/Typical/Strong × A/B/C). Cross-references each call number
 * against the scenario library for title/difficulty; flags missing calls and the
 * Call #3 -> Call #13 continuity link.
 * @param {Object[]} pathways - Pathway variant array from dps-mock-pathways.
 * @param {Object[]} scenarios - Scenario library, used to resolve call titles.
 * @param {Function} onClose - Modal close handler.
 */
function PathwayViewerModal({ pathways, scenarios, onSavePathways, onClose }) {
  var byNum = {};
  scenarios.forEach(function (s) {
    byNum[s.num] = s;
  });
  var [editId, setEditId] = useState(null); // id of the variant being edited
  var [draft, setDraft] = useState([]); // working copy of that variant's callIds
  var [addVal, setAddVal] = useState('');
  var [err, setErr] = useState('');
  var LEVEL_ORDER = ['Developing', 'Typical', 'Strong'];
  var LEVEL_COLORS = { 'Developing': '#3b82f6', 'Typical': '#eab308', 'Strong': '#22c55e' };
  var grouped = {};
  pathways.forEach(function (p) {
    if (!grouped[p.level]) grouped[p.level] = [];
    grouped[p.level].push(p);
  });
  Object.keys(grouped).forEach(function (k) {
    grouped[k].sort(function (a, b) {
      return a.variant.localeCompare(b.variant);
    });
  });
  var startEdit = function (pw) {
    setEditId(pw.id);
    setDraft(pw.callIds.slice());
    setAddVal('');
    setErr('');
  };
  var cancelEdit = function () {
    setEditId(null);
    setErr('');
  };
  var moveItem = function (i, dir) {
    setDraft(function (p) {
      var n = p.slice();
      var j = i + dir;
      if (j < 0 || j >= n.length) return p;
      var t = n[i];
      n[i] = n[j];
      n[j] = t;
      return n;
    });
  };
  var removeItem = function (i) {
    setDraft(function (p) {
      return p.filter(function (_, j) {
        return j !== i;
      });
    });
  };
  var addItem = function () {
    var n = parseInt(addVal, 10);
    if (isNaN(n)) {
      setErr('Enter a scenario number.');
      return;
    }
    if (!byNum[n]) {
      setErr('#' + n + ' is not in the Scenario Library.');
      return;
    }
    if (draft.indexOf(n) !== -1) {
      setErr('#' + n + ' is already in this variant.');
      return;
    }
    setDraft(function (p) {
      return p.concat([n]);
    });
    setAddVal('');
    setErr('');
  };
  var saveEdit = function () {
    if (draft.length < 1) {
      setErr('A variant needs at least 1 scenario.');
      return;
    }
    onSavePathways(
      pathways.map(function (p) {
        return p.id === editId ? Object.assign({}, p, { callIds: draft.slice() }) : p;
      })
    );
    setEditId(null);
    setErr('');
  };
  var applyStandard = function () {
    if (
      !window.confirm(
        'Load the new standard pathway set (Routes A-I)? This replaces the scenario order in all 9 variants, including any edits you made. Hires already on a pathway keep their existing call slots.'
      )
    )
      return;
    onSavePathways(mergeStandardPathways(pathways));
    setEditId(null);
    setErr('');
  };
  var btn = function (color) {
    return {
      fontFamily: MO,
      fontSize: 11,
      padding: '3px 9px',
      borderRadius: 4,
      border: '1px solid ' + color + '66',
      background: color + '15',
      color: color,
      cursor: 'pointer',
    };
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 720, maxH: '90vh', flex: true },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '14px 20px', borderBottom: '1px solid #252836', flexShrink: 0 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { color: '#22c55e', fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
        '\uD83D\uDDFA APPROVED PATHWAY VARIANTS'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { color: '#e8ebf4', fontFamily: MO, fontSize: 14, fontWeight: 'bold' } },
        pathways.length,
        ' variant',
        pathways.length !== 1 ? 's' : '',
        ' loaded'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: 1, overflowY: 'auto', padding: '14px 20px' } },
      pathways.length === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              fontFamily: MO,
              fontSize: 12,
              color: '#8b90a8',
              textAlign: 'center',
              padding: '30px 0',
            },
          },
          'No pathway variants loaded yet. Use \u21BB Apply New Standard below, or import the bank document.'
        ),
      LEVEL_ORDER.filter(function (lv) {
        return grouped[lv];
      }).map(function (level) {
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: level, style: { marginBottom: 18 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 12,
                fontWeight: 'bold',
                color: LEVEL_COLORS[level] || '#e8ebf4',
                marginBottom: 8,
                letterSpacing: 1,
              },
            },
            level.toUpperCase()
          ),
          grouped[level].map(function (pw) {
            var editing = editId === pw.id;
            var list = editing ? draft : pw.callIds;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: pw.id,
                style: {
                  marginBottom: 10,
                  padding: 10,
                  borderRadius: 6,
                  border: '1px solid ' + (editing ? '#22c55e66' : '#252836'),
                  background: '#1c1f2b55',
                },
              },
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
                  { style: { fontFamily: MO, fontSize: 11, fontWeight: 'bold', color: '#e8ebf4' } },
                  'Variant ',
                  pw.variant,
                  ' ',
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { color: '#8b90a8', fontWeight: 'normal' } },
                    '\xB7 ',
                    list.length,
                    ' calls'
                  )
                ),
                !editing &&
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: function () {
                        startEdit(pw);
                      },
                      disabled: editId !== null,
                      style: Object.assign(btn('#22c55e'), { opacity: editId !== null ? 0.4 : 1 }),
                    },
                    '\u270F\uFE0F Edit'
                  )
              ),
              !editing &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' } },
                  pw.callIds.map(function (cid, idx) {
                    var s = byNum[cid];
                    var isWO = s ? s.isWriteOff : cid === 28 || cid === 29 || cid === 30;
                    var dc =
                      s && s.difficultyBand ? DIFFICULTY_COLORS[s.difficultyBand] || '#8b90a8' : '#8b90a8';
                    return /*#__PURE__*/ React.createElement(
                      React.Fragment,
                      { key: idx },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          title: s ? s.callTitle : 'Call #' + cid + ' not found in library',
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 8px',
                            borderRadius: 12,
                            border: '1px solid ' + (s ? dc + '66' : '#ef444466'),
                            background: isWO ? '#ef444422' : s ? dc + '11' : '#ef444411',
                            color: s ? (isWO ? '#ef4444' : dc) : '#ef4444',
                            whiteSpace: 'nowrap',
                          },
                        },
                        '#',
                        cid,
                        s ? '' : ' ⚠'
                      ),
                      idx < pw.callIds.length - 1 &&
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { color: '#5a5f72', fontSize: 10 } },
                          '\u2192'
                        )
                    );
                  })
                ),
              editing &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  draft.map(function (cid, idx) {
                    var s = byNum[cid];
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: cid + '-' + idx,
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '4px 0',
                          borderBottom: '1px solid #252836',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            color: '#5a5f72',
                            width: 20,
                            textAlign: 'right',
                          },
                        },
                        idx + 1,
                        '.'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            color: s ? '#e8ebf4' : '#ef4444',
                            flex: 1,
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          },
                        },
                        '#',
                        cid,
                        ' ',
                        s ? s.callTitle : '⚠ not in library'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: function () {
                            moveItem(idx, -1);
                          },
                          disabled: idx === 0,
                          style: Object.assign(btn('#8b90a8'), { opacity: idx === 0 ? 0.3 : 1 }),
                        },
                        '\u2191'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: function () {
                            moveItem(idx, 1);
                          },
                          disabled: idx === draft.length - 1,
                          style: Object.assign(btn('#8b90a8'), {
                            opacity: idx === draft.length - 1 ? 0.3 : 1,
                          }),
                        },
                        '\u2193'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: function () {
                            removeItem(idx);
                          },
                          style: btn('#ef4444'),
                        },
                        '\u2715'
                      )
                    );
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 8 } },
                    /*#__PURE__*/ React.createElement('input', {
                      value: addVal,
                      onChange: function (e) {
                        setAddVal(e.target.value);
                        setErr('');
                      },
                      onKeyDown: function (e) {
                        if (e.key === 'Enter') addItem();
                      },
                      placeholder: 'Add scenario #',
                      inputMode: 'numeric',
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 8px',
                        width: 130,
                        borderRadius: 4,
                        border: '1px solid #252836',
                        background: '#0f111a',
                        color: '#e8ebf4',
                      },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      { onClick: addItem, style: btn('#3b82f6') },
                      '+ Add'
                    ),
                    /*#__PURE__*/ React.createElement('div', { style: { flex: 1 } }),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      { onClick: cancelEdit, style: btn('#8b90a8') },
                      'Cancel'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      { onClick: saveEdit, style: btn('#22c55e') },
                      'Save'
                    )
                  ),
                  err &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 10, color: '#ef4444', marginTop: 6 } },
                      err
                    )
                )
            );
          })
        );
      })
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '10px 20px',
          borderTop: '1px solid #252836',
          flexShrink: 0,
          fontFamily: MO,
          fontSize: 10,
          color: '#8b90a8',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1 } },
        "Edits apply to pathways started afterward; a hire's existing call slots are not changed. Re-importing a bank document overwrites edited variants."
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: applyStandard,
          disabled: editId !== null,
          style: Object.assign(btn('#eab308'), {
            whiteSpace: 'nowrap',
            opacity: editId !== null ? 0.4 : 1,
          }),
        },
        '\u21BB Apply New Standard'
      )
    )
  );
}
/**
 * BlockDefaultsEditorModal — manage the default task list for schedule blocks.
 * Items in this list populate the quick-add menu in the block editor.
 * @param {string[]} current - Current array of default task label strings.
 * @param {Function} onSave - Called with updated defaults array on save.
 * @param {Function} onClose - Modal close handler.
 */
function BlockDefaultsEditorModal({ current, onSave, onClose }) {
  var [draft, setDraft] = useState(function () {
    return current.slice();
  });
  var [newVal, setNewVal] = useState('');
  var [editIdx, setEditIdx] = useState(null);
  var [editVal, setEditVal] = useState('');
  var addItem = function () {
    var v = newVal.trim();
    if (!v) return;
    setDraft(function (p) {
      return [...p, v];
    });
    setNewVal('');
  };
  var removeItem = function (i) {
    setDraft(function (p) {
      return p.filter(function (_, j) {
        return j !== i;
      });
    });
  };
  var moveItem = function (i, dir) {
    setDraft(function (p) {
      var n = p.slice();
      var j = i + dir;
      if (j < 0 || j >= n.length) return p;
      var tmp = n[i];
      n[i] = n[j];
      n[j] = tmp;
      return n;
    });
  };
  var startEdit = function (i) {
    setEditIdx(i);
    setEditVal(draft[i]);
  };
  var commitEdit = function () {
    var v = editVal.trim();
    if (!v) {
      setEditIdx(null);
      return;
    }
    setDraft(function (p) {
      var n = p.slice();
      n[editIdx] = v;
      return n;
    });
    setEditIdx(null);
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 440 },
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
        { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
        'Block Defaults'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose, style: { padding: '4px 10px' } }, 'x')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 16, maxHeight: '55vh', overflowY: 'auto' } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 12, lineHeight: 1.6 } },
        'These appear as quick-pick buttons in the block editor.'
      ),
      draft.map(function (d, i) {
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: i, style: { display: 'flex', gap: 4, alignItems: 'center', marginBottom: 5 } },
          editIdx === i
            ? /*#__PURE__*/ React.createElement('input', {
                autoFocus: true,
                value: editVal,
                onChange: function (e) {
                  setEditVal(e.target.value);
                },
                onKeyDown: function (e) {
                  if (e.key === 'Enter') commitEdit();
                  if (e.key === 'Escape') setEditIdx(null);
                },
                style: {
                  flex: 1,
                  fontFamily: MO,
                  fontSize: 11,
                  background: C.ca,
                  border: '1px solid ' + C.or,
                  borderRadius: 4,
                  padding: '4px 7px',
                  color: C.tx,
                  outline: 'none',
                },
              })
            : /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 11,
                    color: C.tx,
                    padding: '4px 7px',
                    background: C.ca,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    cursor: 'pointer',
                  },
                  onClick: function () {
                    startEdit(i);
                  },
                },
                d
              ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 2, flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  moveItem(i, -1);
                },
                disabled: i === 0,
                style: { fontSize: 10, padding: '2px 6px' },
              },
              '^'
            ),
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  moveItem(i, 1);
                },
                disabled: i === draft.length - 1,
                style: { fontSize: 10, padding: '2px 6px' },
              },
              'v'
            ),
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  removeItem(i);
                },
                style: { fontSize: 10, padding: '2px 6px', color: C.rd },
              },
              'x'
            )
          )
        );
      }),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 4, marginTop: 10 } },
        /*#__PURE__*/ React.createElement('input', {
          value: newVal,
          onChange: function (e) {
            setNewVal(e.target.value);
          },
          onKeyDown: function (e) {
            if (e.key === 'Enter') addItem();
          },
          placeholder: 'New default label...',
          style: {
            flex: 1,
            fontFamily: MO,
            fontSize: 11,
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 4,
            padding: '5px 7px',
            color: C.tx,
            outline: 'none',
          },
        }),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: addItem,
            disabled: !newVal.trim(),
            style: {
              fontFamily: MO,
              fontSize: 13,
              padding: '5px 10px',
              background: newVal.trim() ? C.or : C.mu,
              color: '#000',
              border: 'none',
              borderRadius: 4,
              cursor: newVal.trim() ? 'pointer' : 'default',
              fontWeight: 'bold',
            },
          },
          '+'
        )
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '12px 20px',
          borderTop: '1px solid ' + C.bo,
          display: 'flex',
          gap: 8,
          justifyContent: 'flex-end',
        },
      },
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Cancel'),
      /*#__PURE__*/ React.createElement(
        OBtn,
        {
          onClick: function () {
            onSave(draft);
          },
        },
        'Save'
      )
    )
  );
}

// ── KeywordEditorModal ────────────────────────────────────────────────────────
/**
 * KeywordEditorModal — manage appointment keyword detection rules.
 * Keywords are matched against schedule block titles to color-code appointments.
 * @param {Object[]} current - Current keyword config array.
 * @param {Function} onSave - Called with updated keyword array on save.
 * @param {Function} onClose - Modal close handler.
 */
function KeywordEditorModal({ current, onSave, onClose }) {
  const [draft, setDraft] = useState(function () {
    return current.map(function (k) {
      return { ...k };
    });
  });
  const [pickerIdx, setPickerIdx] = useState(null);
  const ICON_LIST = [
    '📅',
    '📆',
    '🗓',
    '⏰',
    '⏱',
    '🕐',
    '🔔',
    '🔕',
    '📋',
    '📌',
    '📍',
    '📎',
    '🗂',
    '🗃',
    '📁',
    '📂',
    '💼',
    '🏢',
    '👔',
    '🤝',
    '👥',
    '👤',
    '🧑',
    '👩',
    '🎯',
    '✅',
    '☑',
    '❌',
    '⚠',
    '🚨',
    '🔴',
    '🟡',
    '🟢',
    '⭐',
    '💡',
    '🔧',
    '📊',
    '📈',
    '🖥',
    '💻',
    '🏠',
    '🚗',
    '✈',
    '🍽',
    '☕',
    '🎓',
    '📚',
    '🔑',
  ];
  const updateRow = function (i, field, val) {
    setDraft(function (prev) {
      var next = prev.map(function (r) {
        return { ...r };
      });
      next[i][field] = val;
      return next;
    });
  };
  const addRow = function () {
    setDraft(function (prev) {
      return [...prev, { match: '', icon: '📌', label: 'NEXT EVENT IN' }];
    });
  };
  const removeRow = function (i) {
    setDraft(function (prev) {
      return prev.filter(function (_, j) {
        return j !== i;
      });
    });
  };
  const moveRow = function (i, dir) {
    setDraft(function (prev) {
      var next = prev.map(function (r) {
        return { ...r };
      });
      var j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      var tmp = next[i];
      next[i] = next[j];
      next[j] = tmp;
      return next;
    });
  };
  const resetToDefaults = function () {
    setDraft(
      APPT_KEYWORDS_DEFAULT.map(function (k) {
        return { ...k };
      })
    );
  };
  const handleSave = function () {
    var valid = draft.filter(function (k) {
      return k.match.trim() && k.label.trim();
    });
    onSave(valid);
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width: 500 },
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
        { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
        'Appointment Keywords'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: onClose, style: { padding: '4px 10px' } }, 'x')
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 16, maxHeight: '60vh', overflowY: 'auto' } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 12, lineHeight: 1.6 } },
        'Type these at the start of any schedule block to trigger the countdown box.',
        /*#__PURE__*/ React.createElement('br', null),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { color: C.or } },
          'e.g. "meeting: 1:1 with a teammate" or "dept. training: onboarding"'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 4,
            marginBottom: 6,
            paddingBottom: 4,
            borderBottom: '1px solid ' + C.bo,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, width: 34, flexShrink: 0 },
          },
          'ICON'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, flex: '1 1 110px' } },
          'KEYWORD PREFIX'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, flex: '1 1 150px' } },
          'COUNTDOWN LABEL'
        ),
        /*#__PURE__*/ React.createElement('div', { style: { width: 62, flexShrink: 0 } })
      ),
      draft.map(function (kw, i) {
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: i, style: { display: 'flex', gap: 4, alignItems: 'center', marginBottom: 6 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { position: 'relative', flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  setPickerIdx(pickerIdx === i ? null : i);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 15,
                  width: 34,
                  height: 32,
                  background: C.ca,
                  border: '1px solid ' + (pickerIdx === i ? C.or : C.bo),
                  borderRadius: 4,
                  cursor: 'pointer',
                  color: C.tx,
                  textAlign: 'center',
                  padding: 0,
                },
              },
              kw.icon || '📌'
            ),
            pickerIdx === i &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    position: 'absolute',
                    top: 36,
                    left: 0,
                    zIndex: 200,
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 8,
                    padding: 8,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(8,28px)',
                    gap: 3,
                    boxShadow: '0 4px 20px #0008',
                    width: 272,
                  },
                },
                ICON_LIST.map(function (em) {
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: em,
                      onClick: function () {
                        updateRow(i, 'icon', em);
                        setPickerIdx(null);
                      },
                      style: {
                        background: kw.icon === em ? C.or + '33' : 'transparent',
                        border: '1px solid ' + (kw.icon === em ? C.or : 'transparent'),
                        borderRadius: 4,
                        fontSize: 15,
                        cursor: 'pointer',
                        padding: '2px 0',
                        width: 28,
                        height: 28,
                        textAlign: 'center',
                      },
                    },
                    em
                  );
                })
              )
          ),
          /*#__PURE__*/ React.createElement('input', {
            value: kw.match,
            onChange: function (e) {
              updateRow(i, 'match', e.target.value);
            },
            placeholder: 'meeting:',
            style: {
              fontFamily: MO,
              fontSize: 11,
              flex: '1 1 110px',
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 4,
              padding: '5px 7px',
              color: C.tx,
              outline: 'none',
            },
          }),
          /*#__PURE__*/ React.createElement('input', {
            value: kw.label,
            onChange: function (e) {
              updateRow(i, 'label', e.target.value);
            },
            placeholder: 'NEXT MEETING IN',
            style: {
              fontFamily: MO,
              fontSize: 11,
              flex: '1 1 150px',
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 4,
              padding: '5px 7px',
              color: C.tx,
              outline: 'none',
            },
          }),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 2, flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  moveRow(i, -1);
                },
                disabled: i === 0,
                style: { fontSize: 10, padding: '2px 6px' },
              },
              '^'
            ),
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  moveRow(i, 1);
                },
                disabled: i === draft.length - 1,
                style: { fontSize: 10, padding: '2px 6px' },
              },
              'v'
            ),
            /*#__PURE__*/ React.createElement(
              Btn,
              {
                onClick: function () {
                  removeRow(i);
                },
                style: { fontSize: 10, padding: '2px 6px', color: C.rd },
              },
              'x'
            )
          )
        );
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: addRow,
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '5px 14px',
            borderRadius: 5,
            border: '1px solid ' + C.bo,
            background: C.ca,
            color: C.mu,
            cursor: 'pointer',
            marginTop: 6,
          },
        },
        '+ Add Keyword'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '12px 20px',
          borderTop: '1px solid ' + C.bo,
          display: 'flex',
          gap: 8,
          justifyContent: 'space-between',
          alignItems: 'center',
        },
      },
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: resetToDefaults,
          style: {
            fontFamily: MO,
            fontSize: 10,
            padding: '5px 12px',
            borderRadius: 5,
            border: '1px solid ' + C.bo,
            background: C.ca,
            color: C.mu,
            cursor: 'pointer',
          },
        },
        'Reset to Defaults'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8 } },
        /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Cancel'),
        /*#__PURE__*/ React.createElement(OBtn, { onClick: handleSave }, 'Save')
      )
    )
  );
}

