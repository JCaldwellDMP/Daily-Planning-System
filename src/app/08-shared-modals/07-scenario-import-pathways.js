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
  const close=useEditorClose(text,'scenario import',onClose);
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
      if(onSaveScenarios(merged)===false)return;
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
      if(onSavePathways(mergedP)===false)return;
    }
    if(parsed.bankMeta&&onSaveBankMeta(parsed.bankMeta)===false)return;
    onClose();
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: close, width: 720, maxH: '90vh', flex: true },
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
  const allow=useDraftGuard(editId!==null&&(addVal||JSON.stringify(draft)!==JSON.stringify(pathways.find(p=>p.id===editId)?.callIds)),'pathway');
  var startEdit = function (pw) {
    if(!allow())return;
    setEditId(pw.id);
    setDraft(pw.callIds.slice());
    setAddVal('');
    setErr('');
  };
  var cancelEdit = function () {
    if(!allow())return;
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
    if(addVal.trim()){setErr('Add or clear the scenario number before saving.');return;}
    if(onSavePathways(
      pathways.map(function (p) {
        return p.id === editId ? Object.assign({}, p, { callIds: draft.slice() }) : p;
      })
    )===false)return;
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
    if(onSavePathways(mergeStandardPathways(pathways))===false)return;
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
    { onClose: ()=>allow()&&onClose(), width: 720, maxH: '90vh', flex: true },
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
                    var isWO = cid === 29 || cid === 30 || (cid !== 28 && !!(s && s.isWriteOff));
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
                        submitRapidEntry(e,addItem);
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
