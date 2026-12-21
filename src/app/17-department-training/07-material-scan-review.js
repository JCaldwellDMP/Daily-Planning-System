// ── NewHireTraining ───────────────────────────────────────────────────────────
/**
 * TrainDocsReviewModal — shown after Connect Folder scans a directory. Lists every
 * matched file per day (checked by default) plus any top-level folders that didn't
 * match a "Day N" pattern, so nothing is imported without a chance to review it first.
 * @param {Object} scan - {matched, unmatched} from scanTrainingFolder.
 * @param {Function} onConfirm - (selectedMatched) => void — files the user kept checked.
 * @param {Function} onCancel
 */
function TrainDocsReviewModal({ scan, onConfirm, onCancel }) {
  const savedCheckState = loadTrainDocsCheckState();
  const initialChecked = {};
  Object.keys(scan.matched).forEach((day) => {
    scan.matched[day].forEach((f, i) => {
      const key = day + '|' + i;
      initialChecked[key] = Object.prototype.hasOwnProperty.call(savedCheckState, f.path) ? !!savedCheckState[f.path] : true;
    });
  });
  const [checked, setChecked] = useState(initialChecked);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const toggle = (key) => setChecked((c) => ({ ...c, [key]: !c[key] }));
  const days = Object.keys(scan.matched)
    .map(Number)
    .sort((a, b) => a - b);
  const confirm = async () => {
    if (importing) return;
    setImporting(true); setImportError('');
    const selected = {};
    const newCheckState = { ...savedCheckState };
    days.forEach((day) => {
      scan.matched[day].forEach((f, i) => {
        newCheckState[f.path] = !!checked[day + '|' + i];
      });
      const files = scan.matched[day].filter((f, i) => checked[day + '|' + i]);
      if (files.length) selected[day] = files;
    });
    try {
      await onConfirm(selected);
      saveTrainDocsCheckState(newCheckState);
    } catch (e) { setImportError(e?.message || 'Import failed'); }
    finally { setImporting(false); }
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        inset: 0,
        background: '#000000aa',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 10,
          maxWidth: 640,
          width: '100%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { padding: '14px 18px', borderBottom: '1px solid ' + C.bo } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, color: C.pu, fontWeight: 'bold' } },
          'Review Training Materials'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
          'Found ',
          days.length,
          " matching day folder(s). Selected files will be merged; unchecked or missing files already saved will be retained. Checkbox state is remembered per full folder path."
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { overflowY: 'auto', padding: '10px 18px', flex: 1 } },
        days.map((day) =>
          /*#__PURE__*/ React.createElement(
            'div',
            { key: day, style: { marginBottom: 14 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.tx, fontWeight: 'bold', marginBottom: 5 } },
              'DAY ',
              day
            ),
            scan.matched[day].map((f, i) => {
              const key = day + '|' + i;
              return /*#__PURE__*/ React.createElement(
                'label',
                {
                  key: key,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 0',
                    cursor: 'pointer',
                  },
                },
                /*#__PURE__*/ React.createElement('input', {
                  type: 'checkbox',
                  checked: !!checked[key],
                  disabled: importing,
                  onChange: () => toggle(key),
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: f.ext === 'pdf' ? C.gr : C.bl,
                      flexShrink: 0,
                    },
                  },
                  f.ext.toUpperCase()
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.mu,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    },
                  },
                  f.path
                )
              );
            })
          )
        ),
        scan.unmatched.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginTop: 10, paddingTop: 10, borderTop: '1px solid ' + C.bo } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.yl, marginBottom: 4 } },
              '\u26A0 Not imported (unmatched or ambiguous day):'
            ),
            scan.unmatched.map((n) =>
              /*#__PURE__*/ React.createElement(
                'div',
                { key: n, style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                n
              )
            )
          ),
        importError && React.createElement('div', {role:'alert',style:{color:C.rd,fontSize:11}},importError),
        days.length === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
            'No "Day N" folders with pdf/docx files found in that folder.'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            padding: '12px 18px',
            borderTop: '1px solid ' + C.bo,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
          },
        },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: onCancel,
            disabled: importing,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '7px 16px',
              borderRadius: 5,
              border: '1px solid ' + C.bo,
              background: 'transparent',
              color: C.mu,
              cursor: 'pointer',
            },
          },
          'Cancel'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: confirm,
            disabled: importing || days.length === 0,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '7px 16px',
              borderRadius: 5,
              border: '1px solid ' + C.gr + '66',
              background: days.length ? C.gr + '18' : C.ca,
              color: days.length ? C.gr : C.mu,
              cursor: days.length ? 'pointer' : 'default',
            },
          },
          importing ? 'Importing…' : 'Import Selected'
        )
      )
    )
  );
}
/**
 * STEP_PRESETS — the Add Step presets in the Training Outline editor. Every preset creates an ordinary custom step
 * (no hire-record shape change): Quiz and Review Quiz switch the Q flag on, Homework switches the D (date) flag on.
 */
const STEP_PRESETS = [
  {
    k: 'checkbox',
    l: 'Checkbox',
    defLabel: '',
    make: function () {
      return {};
    },
  },
  {
    k: 'quiz',
    l: 'Quiz (scored)',
    defLabel: 'Quiz',
    make: function () {
      return { isQuiz: true };
    },
  },
  {
    k: 'homework',
    l: 'Homework (dated)',
    defLabel: 'Homework',
    make: function () {
      return { plannedDate: '' };
    },
  },
  {
    k: 'review',
    l: 'Review Quiz (scored)',
    defLabel: 'Review Quiz',
    make: function () {
      return { isQuiz: true };
    },
  },
];
