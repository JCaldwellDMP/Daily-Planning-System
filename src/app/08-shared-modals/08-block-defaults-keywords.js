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
  const cancel=useEditorClose(draft,'block defaults',onClose,!!newVal||(editIdx!==null&&editVal!==draft[editIdx]));
  const leaveItem=()=>editIdx===null||editVal===draft[editIdx]||confirm('Discard unsaved block label?');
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
    if(leaveItem())setEditIdx(i);else return;
    setEditVal(draft[i]);
  };
  var commitEdit = function () {
    var v = editVal.trim();
    if (!v) return;
    setDraft(function (p) {
      var n = p.slice();
      n[editIdx] = v;
      return n;
    });
    setEditIdx(null);
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: cancel, width: 440 },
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
      /*#__PURE__*/ React.createElement(Btn, { onClick: cancel, style: { padding: '4px 10px' } }, 'x')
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
                  if (e.key === 'Escape'&&leaveItem()) setEditIdx(null);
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
                  if(!leaveItem())return;setEditIdx(null);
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
                  if(!leaveItem())return;setEditIdx(null);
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
                  if(!leaveItem())return;setEditIdx(null);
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
            submitRapidEntry(e,addItem);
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
      /*#__PURE__*/ React.createElement(Btn, { onClick: cancel }, 'Cancel'),
      /*#__PURE__*/ React.createElement(
        OBtn,
        {
          onClick: function () {
            if(editIdx!==null&&!editVal.trim())return;
            const next=draft.map((label,i)=>i===editIdx?editVal.trim():label);
            onSave(newVal.trim()?[...next,newVal.trim()]:next);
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
  const cancel=useEditorClose(draft,'keywords',onClose);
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
    { onClose: cancel, width: 500 },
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
      /*#__PURE__*/ React.createElement(Btn, { onClick: cancel, style: { padding: '4px 10px' } }, 'x')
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
        /*#__PURE__*/ React.createElement(Btn, { onClick: cancel }, 'Cancel'),
        /*#__PURE__*/ React.createElement(OBtn, { onClick: handleSave }, 'Save')
      )
    )
  );
}

