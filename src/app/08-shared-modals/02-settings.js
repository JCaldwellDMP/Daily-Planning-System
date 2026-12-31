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
  onAccountabilityTarget,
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
        section === 'data' && React.createElement('section',{style:{marginBottom:18,padding:12,border:'1px solid '+C.bo,borderRadius:6}},React.createElement('strong',null,'Time accountability baseline'),React.createElement('p',{style:{color:C.mu,fontSize:12}},'A personal reflection guideline, not a productivity grade or pass/fail target.'),
          React.createElement('label',null,'Minimum baseline: ',React.createElement('select',{value:growthTarget(plannerState),onChange:e=>onAccountabilityTarget(Number(e.target.value)),style:snapshotButtonStyle},Array.from({length:101},(_,i)=>React.createElement('option',{key:i,value:i},i+'%'))))),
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
                      'Clear task data (dps-v2)? This removes all tasks and daily data. Capture Inbox identity/history stays, but links to cleared tasks may no longer work. Other settings (agents, projects, mode) are preserved.'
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
