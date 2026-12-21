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

