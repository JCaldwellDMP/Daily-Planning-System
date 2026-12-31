/**
 * TimerLogNoteModal — free-text reason/notes editor for a single manually-added
 * timer log entry. Opened from the 📝 button on each row in TimerLogModal.
 * @param {string} value - Current notes text for the row.
 * @param {Function} onSave - Called with the new notes text.
 * @param {Function} onClose - Modal close handler (cancels without saving).
 */
function TimerLogNoteModal({ value, onSave, onClose }) {
  const [val, setVal] = useState(value || '');
  const cancel=useEditorClose(val,'timer note',onClose);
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
        { style: { color: C.tx, fontFamily: MO, fontSize: 14, fontWeight: 'bold' } },
        '\uD83D\uDCDD Timer Notes'
      ),
      /*#__PURE__*/ React.createElement(Btn, { onClick: cancel, style: { padding: '4px 10px' } }, '\u2715')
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
      /*#__PURE__*/ React.createElement(Btn, { onClick: cancel }, 'Cancel'),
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
  const close=useEditorClose(val,'snapshot import',onClose);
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
      if(onRestore(validatePlannerSession(snapshot))===false)return;
      onClose();
    } catch (error) {
      setErr(error.message);
    }
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: close, width: 500 },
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
      /*#__PURE__*/ React.createElement(Btn, { onClick: close, style: { padding: '4px 10px' } }, '\u2715')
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
        /*#__PURE__*/ React.createElement(Btn, { onClick: close }, 'Cancel')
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
        'Choose how to restore record collections. Both modes replace the contents of supplied collections, not individual items. Restoring older planner data may roll back Capture Inbox history and duplicate prevention; keep a current private backup. Attachments are restored separately.'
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
