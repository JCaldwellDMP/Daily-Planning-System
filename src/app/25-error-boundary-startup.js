// ── Section 32: Error Boundary ──
// Catches render errors and shows recovery controls. The app mounts below the startup and data-folder
// section.

/**
 * ErrorBoundary — React error boundary that catches render errors app-wide.
 * Displays a styled error card with the error message and stack trace
 * instead of a blank screen, aiding diagnosis in production.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(e) {
    return { error: e };
  }
  render() {
    if (this.state.error)
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            minHeight: '100vh',
            background: '#111318',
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
              background: '#1c1f2b',
              border: '1px solid #ef4444',
              borderRadius: 10,
              padding: 24,
              maxWidth: 700,
              width: '100%',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: "'Courier New',monospace",
                fontSize: 13,
                color: '#ef4444',
                marginBottom: 8,
                letterSpacing: 2,
              },
            },
            '\u26A0 RENDER ERROR'
          ),
          /*#__PURE__*/ React.createElement(
            'pre',
            {
              style: {
                fontFamily: "'Courier New',monospace",
                fontSize: 11,
                color: '#dde1ee',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              },
            },
            this.state.error.toString(),
            '\n\n',
            this.state.error.stack
          )
        )
      );
    return this.props.children;
  }
}

// ── Section 33: Startup, Sample Preview, and Data Folder ──
// Shows the welcome screen, starts a temporary sample session, or activates a chosen folder. Folder
// status and Settings surface the connection, saves, and conflicts.

/**
 * Creates today’s fictional planner, trainee, roster, project, and meeting records after FolderGate
 * has enabled the in-memory sample store.
 */
function seedSampleSession() {
  const today = localISO();
  const previousDay = new Date(today + 'T12:00:00');
  previousDay.setDate(previousDay.getDate() - 1);
  const yesterday = localISO(previousDay);
  const tasks = [
    { id: 'sample-plan', text: 'Confirm morning coverage', priority: 'High', source: 'manual' },
    {
      id: 'sample-coaching',
      text: 'Review the trainee’s practice call',
      priority: 'High',
      source: 'manual',
    },
    { id: 'sample-project', text: 'Update the onboarding checklist', priority: 'Medium', source: 'manual' },
    { id: 'sample-priorities', text: 'Set priorities for today', priority: 'Medium', source: 'manual' },
  ];
  const day = initDay(today);
  day['tasks-' + today] = tasks;
  day['done-' + today] = [tasks[3].id];
  day['time-' + today] = {
    '9:00 AM': [{ text: tasks[0].text, itemId: tasks[0].id }],
    '10:30 AM': [{ text: tasks[1].text, itemId: tasks[1].id }],
    '2:00 PM': [{ text: tasks[2].text, itemId: tasks[2].id }],
  };
  const lead = {
    ...initAgent('Sample Team Lead', yesterday),
    status: 'active',
    specializedRole: 'supervisor',
    team: 'blue',
    teamColor: 'blue',
    shiftStart: '08:00',
    shiftEnd: '16:30',
  };
  const technician = {
    ...initAgent('Sample Technician', yesterday),
    status: 'active',
    supervisor: lead.name,
    team: 'blue',
    shiftStart: '09:00',
    shiftEnd: '17:30',
  };
  technician.queues.programming = { active: true, date: yesterday };
  technician.callReviewPriority = true;
  technician.callReviews = [
    { id: 'sample-call-review', date: yesterday, score: 94, reference: 'SAMPLE-CALL-001' },
  ];
  const trainee = {
    ...initAgent('Sample Trainee', yesterday),
    supervisor: lead.name,
    team: 'blue',
    shiftStart: '08:00',
    shiftEnd: '16:30',
  };
  Object.assign(trainee.days.d_01, {
    completed: true,
    completedDate: yesterday,
    quizSent: true,
    quizComplete: true,
    quizCorrect: 9,
    quizTotal: 10,
    notes: 'Reviewed the practice checklist.',
  });
  const departmentProjects = loadDeptProjects();
  departmentProjects.wikiEditor = [
    {
      id: 'sample-onboarding',
      title: 'Refresh the onboarding checklist',
      description: 'Review the first-week steps and update the team’s reference guide.',
      status: 'active',
      created: new Date().toISOString(),
      items: [
        { id: 'sample-collect', type: 'task', text: 'Collect feedback from trainers', done: true },
        { id: 'sample-update', type: 'task', text: 'Publish the revised checklist', done: false },
      ],
    },
  ];
  const records = {
    'dps-v2': { sd: day, sums: {}, summaryIndex: [], savedAt: new Date().toISOString() },
    'dps-agents': [lead, technician, trainee],
    'dps-absences': {
      [today]: [
        {
          id: 'sample-coverage',
          agentId: technician.id,
          kind: 'late',
          time: '10:00',
          absenceType: 'Approved Time Off',
        },
      ],
    },
    'dps-dept-projects': departmentProjects,
    'dps-projects': [
      {
        id: 'sample-personal-project',
        title: 'Prepare a coaching guide',
        status: 'active',
        created: new Date().toISOString(),
        items: [
          {
            id: 'sample-coaching-guide-step',
            type: 'task',
            text: 'Draft two practice scenarios',
            done: false,
          },
        ],
      },
    ],
    'dps-meetings': [
      {
        id: 'sample-standup',
        type: 'Standup',
        timestamp: new Date(today + 'T09:00:00').toISOString(),
        attendees: [lead.name, technician.name],
        topics: [
          {
            id: 'sample-standup-topic',
            title: 'Morning coverage',
            notes: 'Confirm the updated start time.',
            resolved: false,
            actionItems: [],
          },
        ],
      },
    ],
  };
  Object.entries(records).forEach(([key, value]) => store.setItem(key, JSON.stringify(value)));
}


/**
 * Explains the planning, training, and department workflows before a reviewer opens sample data or a
 * private folder.
 */
function SampleWelcome({ textStyle }) {
  return React.createElement(
    'div',
    { style: textStyle },
    React.createElement(
      'h1',
      { style: { fontFamily: 'system-ui, sans-serif', fontSize: 24, color: C.tx, margin: '0 0 10px' } },
      'Daily Planning System'
    ),
    React.createElement(
      'p',
      null,
      'Plan your workday, track new-hire training, and manage department coverage and priorities in one place.'
    ),
    React.createElement(
      'ul',
      { style: { paddingLeft: 19, margin: '12px 0 16px' } },
      React.createElement(
        'li',
        null,
        React.createElement('strong', null, 'Daily planning'),
        ' — Schedule time, organize tasks, and review what got done.'
      ),
      React.createElement(
        'li',
        null,
        React.createElement('strong', null, 'Training workflow'),
        ' — Follow onboarding progress, quizzes, and coaching.'
      ),
      React.createElement(
        'li',
        null,
        React.createElement('strong', null, 'Department management'),
        ' — View the roster, monitor coverage, and track department projects.'
      )
    )
  );
}

/** Formats an error for the folder gate, Settings, or the restore dialog. */
function folderErrText(e) {
  return e && e.message ? e.message : String(e);
}

/**
 * Chooses the startup flow for sample review or saved work. It checks folder access and legacy data,
 * then mounts the planner after the selected storage route is ready.
 */
function FolderGate(props) {
  const [showPhilosophy,setShowPhilosophy]=useState(false);
  var [phase, setPhase] = useState('checking');
  var [info, setInfo] = useState(null);
  var [msg, setMsg] = useState('');
  var [busy, setBusy] = useState(false);
  var [backups, setBackups] = useState([]);
  var [stuckWhy, setStuckWhy] = useState('slow');
  const [previewRevision, setPreviewRevision] = useState(0); // 'slow' = folder not answering yet; 'lookup' = browser storage didn't answer
  var fileRef = useRef();
  var wrap = {
    minHeight: '100vh',
    background: C.bg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    boxSizing: 'border-box',
  };
  var card = {
    background: C.ca,
    border: '1px solid ' + C.te,
    borderRadius: 10,
    padding: 28,
    maxWidth: 460,
    width: '100%',
    fontFamily: MO,
    boxSizing: 'border-box',
  };
  var pbtn = {
    width: '100%',
    background: C.te,
    color: '#111318',
    border: 'none',
    padding: '10px 0',
    fontFamily: MO,
    fontSize: 13,
    fontWeight: 'bold',
    borderRadius: 5,
    cursor: 'pointer',
    marginBottom: 8,
  };
  var sbtn = {
    width: '100%',
    background: 'none',
    color: C.tx,
    border: '1px solid ' + C.bo,
    padding: '10px 0',
    fontFamily: MO,
    fontSize: 12,
    borderRadius: 5,
    cursor: 'pointer',
    marginBottom: 8,
  };
  var txt = { fontSize: 11, color: C.mu, lineHeight: 1.6, marginBottom: 16 };
  var enter = async function (handle, afterActivate, seedFromBrowser = true) {
    setBusy(true);
    setMsg('');
    try {
      await FolderIO.activate(handle, seedFromBrowser);
      if (afterActivate) await afterActivate();
      try {
        store.setItem('dps-local-ready', '1');
        store.setItem('dps-folder-linked', '1');
      } catch (e) {}
      FolderIO.autoDailyBackup();
      setPhase('ready');
    } catch (e) {
      setMsg(folderErrText(e));
      setPhase('error');
    }
    setBusy(false);
  };
  var openChosen = async function (h) {
    setBusy(true);
    setMsg('');
    try {
      var ins = await FolderIO.inspectFolder(h);
      var bk = FolderIO.browserFolderKeys();
      var linkedBefore = false;
      try {
        linkedBefore = store.getItem('dps-folder-linked') === '1';
      } catch (e) {}
      setInfo({ handle: h, name: h.name, ins: ins, browserKeys: bk });
      if (ins.hasData && bk.length > 0 && !linkedBefore) {
        setPhase('both');
        setBusy(false);
        return;
      }
      if (ins.hasData) {
        setBusy(false);
        await enter(h);
        return;
      }
      if (ins.backupCount > 0) setBackups(await FolderIO.listBackups(h));
      else setBackups([]);
      setPhase('empty');
    } catch (e) {
      setMsg(folderErrText(e));
      setPhase('error');
    }
    setBusy(false);
  }; // Watchdog: if the opening screen waits more than 10 seconds, offer a way out instead of hanging.
  useEffect(
    function () {
      if (phase !== 'checking') return;
      var t = setTimeout(function () {
        setStuckWhy('slow');
        setPhase(function (p) {
          return p === 'checking' ? 'stuck' : p;
        });
      }, 10000);
      return function () {
        clearTimeout(t);
      };
    },
    [phase]
  );
  var doResetRemembered = function () {
    try {
      window.sessionStorage.setItem('dps-reset-handle', '1');
    } catch (e) {}
    window.location.reload();
  };
  useEffect(function () {
    (async function () {
      if (!FolderIO.supported()) {
        setPhase('unsupported');
        return;
      }
      var wantReset = false;
      try {
        wantReset = window.sessionStorage.getItem('dps-reset-handle') === '1';
        window.sessionStorage.removeItem('dps-reset-handle');
      } catch (e) {}
      if (wantReset) {
        var okReset = await FolderIO.resetHandleDB();
        if (!okReset)
          setMsg(
            'Could not reset the remembered folder automatically. Close every DPS and Edge window, then reopen DPS.'
          );
      }
      var h = await FolderIO.loadSavedHandle();
      if (h === 'timeout') {
        setStuckWhy('lookup');
        setPhase('stuck');
        return;
      }
      if (!h) {
        setPhase('connect');
        return;
      }
      var p = await FolderIO.permissionState(h);
      if (p === 'granted') {
        await openChosen(h);
      } else {
        setInfo({ handle: h, name: h.name });
        setPhase('reconnect');
      }
    })();
  }, []);
  var choose = async function () {
    setMsg('');
    try {
      var h = await FolderIO.pickFolder();
      await openChosen(h);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      setMsg(folderErrText(e));
    }
  };
  var doReconnect = async function () {
    var p = await FolderIO.requestPermission(info.handle);
    if (p === 'granted') await openChosen(info.handle);
    else
      setMsg('Permission was not granted. Click Reconnect and choose Allow, or pick a different folder.');
  };
  var doMigrate = async function () {
    setBusy(true);
    setMsg('Copying and verifying…');
    try {
      await FolderIO.migrateFromBrowser(info.handle);
      setBusy(false);
      await enter(info.handle);
    } catch (e) {
      setMsg(folderErrText(e));
      setBusy(false);
    }
  };
  var doRestoreBackup = function (name) {
    enter(info.handle, async function () {
      var map = FolderIO.normalizeBackup(await FolderIO.readBackup(name));
      if (!map) throw new Error('That is not a DPS backup file.');
      await FolderIO.applySnapshot(map, 'replace');
    }, false);
  };

  /**
   * Validates a full backup selected during folder setup, activates the chosen folder, and applies
   * the validated backup there.
   */
  const doImportFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const map = FolderIO.normalizeBackup(await readDpsJson(file));
      if (!map) throw new Error('That file is not a DPS full backup.');
      await enter(info.handle, () => FolderIO.applySnapshot(map, 'replace'), false);
    } catch (error) {
      setMsg(folderErrText(error));
    }
  };
  const openSampleSession = () => {
    sampleSession = new Map();
    seedSampleSession();
    setPhase('preview');
  };
  const clearSampleSession = () => {
    sampleSession.clear();
    setPreviewRevision((revision) => revision + 1);
  };
  if (phase === 'preview')
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(
        'aside',
        {
          style: {
            background: C.te,
            color: '#111318',
            fontFamily: 'system-ui, sans-serif',
            fontSize: 13,
            padding: '6px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          },
        },
        React.createElement(
          'span',
          null,
          React.createElement('strong', null, 'Sample preview'),
          ' · Changes reset when you close or refresh.'
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => window.location.reload(),
            style: {
              font: 'inherit',
              color: 'inherit',
              border: '1px solid currentColor',
              borderRadius: 5,
              background: 'transparent',
              padding: '3px 9px',
              cursor: 'pointer',
            },
          },
          'Exit preview'
        )
      ),
      React.cloneElement(props.children, { key: previewRevision, onClearSampleSession: clearSampleSession })
    );
  if (phase === 'ready')
    return /*#__PURE__*/ React.createElement(
      React.Fragment,
      null,
      props.children,
      /*#__PURE__*/ React.createElement(FolderStatusBar, null)
    );
  var head = /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontSize: 13, color: C.te, letterSpacing: 2, marginBottom: 4 } },
      'DPS'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontSize: 9, color: C.mu, marginBottom: 12, letterSpacing: 1 } },
      DPS_VERSION,
      ' \u2014 data folder'
    )
  );
  var note = msg
    ? /*#__PURE__*/ React.createElement(
        'div',
        {
          style: { fontSize: 11, color: C.rd, marginBottom: 12, lineHeight: 1.5, wordBreak: 'break-word' },
        },
        msg
      )
    : null;
  var body = null;
  if (phase === 'checking')
    body = /*#__PURE__*/ React.createElement('div', { style: txt }, 'Opening your data folder\u2026');
  else if (phase === 'stuck')
    body = /*#__PURE__*/ React.createElement(
      'div',
      null,
      /*#__PURE__*/ React.createElement(
        'div',
        { style: txt },
        stuckWhy === 'lookup'
          ? 'The browser did not answer when DPS looked for your data folder.'
          : 'This is taking longer than usual.',
        ' Your data is safe \\u2014 nothing has been changed.'
      ),
      note,
      stuckWhy === 'slow' &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              setMsg('');
              setPhase('checking');
            },
            style: pbtn,
          },
          'Keep waiting'
        ),
      stuckWhy === 'lookup' &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              window.location.reload();
            },
            style: pbtn,
          },
          'Try again'
        ),
      /*#__PURE__*/ React.createElement('button', { onClick: choose, style: sbtn }, 'Choose data folder'),
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: doResetRemembered, style: sbtn },
        'Reset remembered folder'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontSize: 10, color: C.mu, lineHeight: 1.5 } },
        'Reset forgets only which folder this browser remembers, then asks you to pick it again. It never touches the folder or your data.'
      )
    );
  else if (phase === 'connect' || phase === 'unsupported')
    body = React.createElement(
      React.Fragment,
      null,
      React.createElement(SampleWelcome, {
        textStyle: { ...txt, fontFamily: 'system-ui, sans-serif', fontSize: 13 },
      }),
      React.createElement(
        'button',
        { type: 'button', onClick: openSampleSession, style: pbtn },
        'Explore with sample data'
      ),
      React.createElement(
        'p',
        { style: { ...txt, marginTop: 0 } },
        'Try DPS with fictional records. Your changes reset when you close or refresh.'
      ),
      note,
      phase === 'connect'
        ? React.createElement(
            React.Fragment,
            null,
            React.createElement(
              'button',
              { type: 'button', onClick: choose, style: sbtn },
              'Choose a data folder'
            ),
            React.createElement(
              'p',
              { style: { ...txt, marginBottom: 0 } },
              'To save your work, choose an approved, access-restricted folder on encrypted storage. DPS writes readable JSON.'
            )
          )
        : React.createElement(
            'p',
            { style: { ...txt, marginBottom: 0 } },
            'To save your work in a data folder, open DPS in desktop Chrome or Edge.'
          )
    );
  else if (phase === 'reconnect')
    body = /*#__PURE__*/ React.createElement(
      'div',
      null,
      /*#__PURE__*/ React.createElement(
        'div',
        { style: txt },
        'Your browser needs permission again to use the data folder ',
        /*#__PURE__*/ React.createElement('b', { style: { color: C.tx } }, info && info.name),
        '. This is normal after restarting the browser.'
      ),
      note,
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: doReconnect, style: pbtn },
        'Reconnect \u201C',
        info && info.name,
        '\u201D'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: choose, style: sbtn },
        'Choose a different folder'
      )
    );
  else if (phase === 'both')
    body = /*#__PURE__*/ React.createElement(
      'div',
      null,
      /*#__PURE__*/ React.createElement(
        'div',
        { style: txt },
        'The folder ',
        /*#__PURE__*/ React.createElement('b', { style: { color: C.tx } }, info.name),
        ' already contains DPS data, and this browser also has an older copy. DPS will use the ',
        /*#__PURE__*/ React.createElement('b', null, 'folder\u2019s'),
        ' data. The browser\u2019s older copy is left untouched (you can remove it later in Settings \u2192 Data).'
      ),
      note,
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            enter(info.handle);
          },
          disabled: busy,
          style: pbtn,
        },
        'Use the folder\u2019s data'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: choose, style: sbtn },
        'Choose a different folder'
      )
    );
  else if (phase === 'empty') {
    var hasBrowser = info && info.browserKeys && info.browserKeys.length > 0;
    body = /*#__PURE__*/ React.createElement(
      'div',
      null,
      /*#__PURE__*/ React.createElement(
        'div',
        { style: txt },
        'The folder ',
        /*#__PURE__*/ React.createElement('b', { style: { color: C.tx } }, info.name),
        ' has no DPS data yet.',
        hasBrowser ? ' This browser has existing DPS data (' + info.browserKeys.length + ' items).' : ''
      ),
      note,
      hasBrowser &&
        /*#__PURE__*/ React.createElement(
          'button',
          { onClick: doMigrate, disabled: busy, style: pbtn },
          busy ? 'Working…' : 'Move this browser’s data into the folder'
        ),
      hasBrowser &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontSize: 10, color: C.mu, marginBottom: 12, lineHeight: 1.5 } },
          'The data is copied, then read back and checked. The browser\u2019s copy is not deleted.'
        ),
      backups.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 10 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 10, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
            'RESTORE FROM A BACKUP IN THIS FOLDER'
          ),
          backups.slice(0, 8).map(function (b) {
            return /*#__PURE__*/ React.createElement(
              'button',
              {
                key: b.name,
                onClick: function () {
                  doRestoreBackup(b.name);
                },
                disabled: busy,
                style: Object.assign({}, sbtn, { textAlign: 'left', padding: '7px 10px', fontSize: 11 }),
              },
              b.name,
              ' ',
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { color: C.mu } },
                '\xB7 ',
                Math.round(b.size / 1024),
                ' KB'
              )
            );
          })
        ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            fileRef.current.click();
          },
          disabled: busy,
          style: sbtn,
        },
        'Import an older backup file\u2026'
      ),
      /*#__PURE__*/ React.createElement('input', {
        ref: fileRef,
        type: 'file',
        accept: '.json',
        onChange: doImportFile,
        style: { display: 'none' },
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            enter(info.handle, null, false);
          },
          disabled: busy,
          style: hasBrowser ? sbtn : pbtn,
        },
        'Start fresh (empty)'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: choose, style: sbtn },
        'Choose a different folder'
      )
    );
  } else if (phase === 'error')
    body = /*#__PURE__*/ React.createElement(
      'div',
      null,
      /*#__PURE__*/ React.createElement(
        'div',
        { style: txt },
        'DPS could not open the folder safely. Keep the folder and backups intact; see the details below.'
      ),
      note,
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            setPhase('checking');
            if (info && info.handle) openChosen(info.handle);
            else setPhase('connect');
          },
          style: pbtn,
        },
        'Try again'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        { onClick: choose, style: sbtn },
        'Choose a different folder'
      )
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: wrap },
    /*#__PURE__*/ React.createElement('div', { style: card }, head, body,React.createElement('button',{style:{...snapshotButtonStyle,marginTop:12},onClick:()=>setShowPhilosophy(true)},'What is DPS?')),showPhilosophy&&React.createElement(GrowthPhilosophy,{onClose:()=>setShowPhilosophy(false)})
  );
}

/**
 * Displays save progress, access problems, and conflicts for the connected folder. Its recovery
 * buttons call FolderIO’s retry, reconnect, or conflict handlers.
 */
function FolderStatusBar() {
  var [s, setS] = useState(FolderIO.getStatus());
  var [busy, setBusy] = useState(false);
  useEffect(function () {
    setS(FolderIO.getStatus());
    return FolderIO.subscribe(setS);
  }, []);
  var tm = s.lastSavedAt
    ? s.lastSavedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '';
  var chip = {
    position: 'fixed',
    left: 8,
    bottom: 6,
    zIndex: 9000,
    fontFamily: MO,
    fontSize: 10,
    color: C.mu,
    background: C.su + 'ee',
    border: '1px solid ' + C.bo,
    borderRadius: 12,
    padding: '3px 10px',
    maxWidth: '70vw',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };
  var small = {
    fontFamily: MO,
    fontSize: 10,
    background: 'none',
    border: '1px solid currentColor',
    borderRadius: 4,
    padding: '1px 6px',
    marginLeft: 8,
    cursor: 'pointer',
    color: 'inherit',
  };
  if (s.restoring || s.state === 'recovery')
    return React.createElement('div', { style: { position: 'fixed', inset: 0, zIndex: 11000, background: '#111318ee', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 } },
      React.createElement('div', { role: 'status', style: { maxWidth: 560, background: C.ca, color: C.tx, padding: 24, borderRadius: 10, border: '1px solid ' + C.yl, fontFamily: MO, lineHeight: 1.6 } },
        React.createElement('strong', null, s.restoring ? 'Restoring and verifying records…' : 'Restore recovery required'),
        React.createElement('p', null, s.restoring ? 'Keep this window open. Editing is paused until verification finishes.' : s.error),
        !s.restoring && React.createElement('button', { onClick: () => FolderIO.reopenForRecovery(), style: small }, 'Reconnect, save recovery copy & reopen')
      )
    );
  if (s.state === 'conflict')
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.88)',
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
            background: C.ca,
            border: '1px solid ' + C.rd,
            borderRadius: 10,
            padding: 26,
            maxWidth: 480,
            width: '100%',
            fontFamily: MO,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontSize: 13, color: C.rd, letterSpacing: 2, marginBottom: 10 } },
          '\u26A0 DATA FOLDER CHANGED'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontSize: 11, color: C.tx, lineHeight: 1.6, marginBottom: 16 } },
          'The data folder was changed by something else since this page loaded (another tab, another computer, or a manual edit) \u2014 file(s): ',
          /*#__PURE__*/ React.createElement('b', null, s.conflicts.join(', ')),
          '. Saving is paused so nothing gets overwritten.'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              FolderIO.resolveConflict('reload');
            },
            style: {
              width: '100%',
              background: C.te,
              color: '#111318',
              border: 'none',
              padding: '10px 0',
              fontFamily: MO,
              fontSize: 12,
              fontWeight: 'bold',
              borderRadius: 5,
              cursor: 'pointer',
              marginBottom: 8,
            },
          },
          'Save recovery copy & reload from folder'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              if (window.confirm('Overwrite the folder’s newer data with what is in this tab?'))
                FolderIO.resolveConflict('overwrite');
            },
            style: {
              width: '100%',
              background: 'none',
              color: C.rd,
              border: '1px solid ' + C.rd,
              padding: '10px 0',
              fontFamily: MO,
              fontSize: 12,
              borderRadius: 5,
              cursor: 'pointer',
            },
          },
          'Back up newer folder records & overwrite'
        )
      )
    );
  if (s.state === 'needs-permission')
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: Object.assign({}, chip, { color: C.yl, borderColor: C.yl + '88' }) },
      '\u26A0 Data folder access paused \u2014 ',
      s.pending,
      ' change(s) waiting',
      /*#__PURE__*/ React.createElement(
        'button',
        {
          disabled: busy,
          onClick: function () {
            setBusy(true);
            FolderIO.reconnect().then(function () {
              setBusy(false);
            });
          },
          style: small,
        },
        'Reconnect'
      )
    );
  if (s.state === 'error')
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: Object.assign({}, chip, { color: C.rd, borderColor: C.rd + '88' }), title: s.error },
      '\u26A0 Can\u2019t save to the data folder (',
      s.error,
      ') \u2014 ',
      s.pending,
      ' change(s) waiting, retrying. Keep this window open until saving is verified.',
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: function () {
            FolderIO.flushNow();
          },
          style: small,
        },
        'Retry now'
      )
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: chip, title: 'Data folder: ' + s.folderName },
    '\uD83D\uDCC1 ',
    s.folderName,
    ' \xB7 ',
    s.pending > 0 || s.saving ? 'saving…' : tm ? 'saved ' + tm : 'connected',
    s.backupError ? ' · ⚠ daily backup pending' : ''
  );
}

/**
 * Shows the active folder and last save. It also guides the user through verifying and removing
 * matching legacy browser records or choosing a different folder.
 */
/** Explicit complete backup and additive attachment recovery. The record JSON remains compatible with older restores. */
function CompleteBackupActions({ btn }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const complete = async function () {
    if (busy) return;
    setBusy(true); setMessage('Verifying record and attachment backup…');
    try {
      const result = await FolderIO.writeCompleteBackup();
      setMessage('Complete backup verified: ' + result.name + ' + ' + result.packageName + ' (' + result.attachmentCount + ' files). Keep both together.');
    } catch (error) { setMessage('Complete backup not finished: ' + folderErrText(error)); }
    finally { setBusy(false); }
  };
  const attachments = async function () {
    if (busy) return;
    try {
      const folder = await window.showDirectoryPicker({ mode: 'read' });
      if (!window.confirm('Restore missing training documents and seating files from this attachment package? Existing files will not be overwritten. Legacy training originals remain archived.')) return;
      setBusy(true); setMessage('Validating all attachment checksums…');
      const result = await FolderIO.restoreAttachmentPackage(folder);
      setMessage('Restored ' + result.added + ' missing file(s); kept ' + result.existing + ' existing; ' + result.legacy + ' legacy file(s) remain archived. Reload to see restored attachments.');
    } catch (error) {
      if (error?.name !== 'AbortError') setMessage('Attachment restore stopped: ' + folderErrText(error) + '. Any successful additions can safely be retried.');
    } finally { setBusy(false); }
  };
  return React.createElement('div', { style: { marginBottom: 8 } },
    React.createElement('button', { disabled: busy, onClick: complete, style: btn(C.te) }, 'Complete Backup (records + attachments)'),
    React.createElement('button', { disabled: busy, onClick: attachments, style: btn(C.tx) }, 'Restore missing attachments…'),
    message && React.createElement('div', { role: 'status', style: { fontFamily: MO, fontSize: 10, lineHeight: 1.5, color: C.mu, margin: '4px 0 8px', overflowWrap: 'anywhere' } }, message)
  );
}

function FolderSettingsBlock({ label, btn }) {
  var [s, setS] = useState(FolderIO.getStatus());
  var [n, setN] = useState(FolderIO.browserFolderKeys().length);
  var [busy, setBusy] = useState(false);
  useEffect(function () {
    return FolderIO.subscribe(setS);
  }, []);
  var tm = s.lastSavedAt ? s.lastSavedAt.toLocaleString() : 'nothing saved yet this session';
  var removeOld = async function () {
    setBusy(true);
    try {
      const result = await FolderIO.verifyBrowserCopy();
      if (!result.verified.length) {
        alert('No browser records exactly match their copies on disk. The browser records were kept.');
      } else if (
        window.confirm(
          'Remove ' +
            result.verified.length +
            ' verified matching private record(s) from this browser? ' +
            result.remaining +
            ' unmatched record(s) will be kept.'
        )
      ) {
        const latest = await FolderIO.verifyBrowserCopy();
        const confirmed = new Map(result.verified.map(({ key, value }) => [key, value]));
        const removed = FolderIO.removeBrowserCopy(
          latest.verified.filter(({ key, value }) => confirmed.get(key) === value)
        );
        setN(FolderIO.browserFolderKeys().length);
        alert('Removed ' + removed + ' verified matching private record(s) from this browser.');
      }
    } catch (e) {
      alert('Check failed: ' + folderErrText(e));
    }
    setBusy(false);
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { marginBottom: 6 } },
    /*#__PURE__*/ React.createElement('div', { style: label }, 'DATA FOLDER'),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6, lineHeight: 1.6 } },
      'Folder: ',
      /*#__PURE__*/ React.createElement('span', { style: { color: C.tx } }, s.folderName),
      /*#__PURE__*/ React.createElement('br', null),
      'Last saved: ',
      /*#__PURE__*/ React.createElement('span', { style: { color: C.tx } }, tm),
      s.pending > 0 ? ' · saving…' : '',
      React.createElement('br'), 'Daily record backup: ',
      React.createElement('span', { style: { color: s.backupError ? C.yl : C.tx } }, s.backupError || (s.lastBackupAt ? s.lastBackupAt.toLocaleString() : 'not yet verified'))
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8, lineHeight: 1.6 } },
      'Data backups contain readable work records. Keep this folder on approved, access-restricted encrypted storage. Complete Backup creates a JSON record copy plus a verified attachment folder for training files and seating images/PDFs.'
    ),
    n > 0 &&
      /*#__PURE__*/ React.createElement(
        'button',
        { disabled: busy, onClick: removeOld, style: btn(C.yl) },
        '\uD83E\uDDF9 Check & remove matching old browser copies (',
        n,
        ')'
      ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function () {
          if (
            window.confirm('Choose a different data folder? The page will reload and ask you to pick one.')
          )
            FolderIO.forgetFolder();
        },
        style: btn(C.mu),
      },
      '\uD83D\uDCC1 Change data folder\u2026'
    )
  );
}

// ── Mount ─────────────────────────────────────────────────────────────────────
/**
 * Mounts the planner inside FolderGate and ErrorBoundary. FolderGate selects the storage path before
 * the planner reads its records.
 */
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  /*#__PURE__*/ React.createElement(
    ErrorBoundary,
    null,
    /*#__PURE__*/ React.createElement(
      FolderGate,
      null,
      /*#__PURE__*/ React.createElement(DailyPlanner, null)
    )
  )
);
