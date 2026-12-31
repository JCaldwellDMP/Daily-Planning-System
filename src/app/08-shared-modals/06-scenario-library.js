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
  const allow=useDraftGuard(dirty&&JSON.stringify(sel)!==JSON.stringify(draft),'scenario');
  const close=()=>{if(allow())onClose();};
  var openScenario = function (s) {
    if(!allow())return;
    setSelId(s.id);
    setDraft({ ...s });
    setDirty(false);
    setConfirm(false);
    setEditing(false);
    setCopiedField(null);
    setActiveTab('caller');
  };
  var newScenario = function () {
    if(!allow())return;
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
    if(onSave(updated)===false)return;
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
    if(onSave(updated)===false)return;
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
    { onClose: close, width: 820, maxH: '92vh', flex: true },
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
          onClick: close,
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
                        if(!allow())return;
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
                              clipboardWriteOrSelect(val).then(function (ok) {
                                if(!ok)return;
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
