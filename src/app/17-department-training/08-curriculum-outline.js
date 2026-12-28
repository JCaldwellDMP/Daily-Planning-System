/**
 * TrainingOutline — editable training curriculum outline editor (any number of days).
 * Allows supervisors to add/remove/reorder days, customize titles, quiz/hw toggles, and steps
 * for the training outline used when initializing new agents. Days are identified by permanent id.
 * @param {Object[]} trainees - Current trainee agent array (for preview context).
 * @param {Object[]} [agents=[]] - Full agent roster (for header display).
 * @param {Function} onUpdateAgent - Persist agent updates triggered from within.
 * @param {Function} [onOutlineChanged] - Called after a day is added so the app can give every hire a blank record for it.
 */
function TrainingOutline({ trainees, agents = [], onUpdateAgent, onOutlineChanged }) {
  const allActive = agents
    .filter((a) => (a.status === 'active' || a.status === 'trainee') && !a.specializedRole &&
      !a.trainingEval?.signedOff && (!a.trainingOutlineSnapshot?.length || (a.status === 'trainee' && !a.trainingDaysComplete)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const [outline, setOutline] = useState(loadOutline);
  const [undoStack, setUndoStack] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [newStep, setNewStep] = useState({});
  const [newStepType, setNewStepType] = useState({});
  const [newDayNo, setNewDayNo] = useState('');
  const [dayNoDraft, setDayNoDraft] = useState({});
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [targetAgentId, setTargetAgentId] = useState('');
  const [pushMsg, setPushMsg] = useState({});
  const [versionState, setVersionState] = useState(()=>{
    try { return { versions: loadOutlineVersions(), message: '', error: false }; }
    catch(e) { return { versions: [], message: 'Saved outlines could not be read: '+e.message, error: true }; }
  });
  const [archiveBusy, setArchiveBusy] = useState(false);
  const archiveLock = React.useRef(false);
  const [versionName, setVersionName] = useState('');
  const [versionKind, setVersionKind] = useState('version');
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [selectedSavedDay, setSelectedSavedDay] = useState('');
  const [quizLinkMessage,setQuizLinkMessage]=useState({});
  const selectedVersion = versionState.versions.find(v=>v.id===selectedVersionId);
  const historyCatalog=React.useMemo(()=>trainingQuizHistoryCatalog(agents,versionState.versions,outline),[agents,versionState.versions,outline]);
  const inpS = {
    fontFamily: MO,
    fontSize: 11,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '5px 8px',
    color: C.tx,
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  }; // Training materials (Connect Folder / print / download)
  const [trainDocs, setTrainDocs] = useState({});
  const [pendingScan, setPendingScan] = useState(null);
  const [syncStatus, setSyncStatus] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState(function () {
    try {
      return store.getItem('dps-traindocs-lastsync') || '';
    } catch (e) {
      return '';
    }
  });
  useEffect(function () {
    getAllTrainDocs()
      .then(setTrainDocs)
      .catch(function () {});
  }, []);
  const connectFolder = async function () {
    if (sampleSession) return;
    if (!window.showDirectoryPicker) {
      setSyncStatus('Not supported in this browser — use Chrome or Edge on desktop.');
      return;
    }
    try {
      setSyncStatus('Scanning…');
      const dirHandle = await window.showDirectoryPicker();
      const scan = await scanTrainingFolder(dirHandle);
      setSyncStatus('');
      setPendingScan(scan);
    } catch (e) {
      if (e && e.name === 'AbortError') {
        setSyncStatus('');
        return;
      }
      setSyncStatus('Scan failed: ' + (e && e.message ? e.message : 'unknown error'));
    }
  };
  const confirmImport = async function (selected) {
    setSyncStatus('Importing…');
    try {
      const ol = loadOutline();
      const batch = [];
      for (const dayStr of Object.keys(selected)) {
        const matches = ol.filter(o => o.day === Number(dayStr));
        if (matches.length !== 1) throw new Error('Day ' + dayStr + ' has no unique outline match. Rescan after correcting the outline.');
        const od = matches[0];
        const files = [];
        for (const entry of selected[dayStr]) {
          const file = await entry.handle.getFile();
          files.push({ id: nid(), name: entry.name, ext: entry.ext, path: entry.path, size: file.size, blob: file });
        }
        batch.push({ dayId: od.id, files });
      }
      await mergeTrainingMaterialBatch(batch);
      setTrainDocs(await getAllTrainDocs());
      setPendingScan(null);
      const now = new Date().toLocaleString();
      setLastSyncAt(now);
      try { store.setItem('dps-traindocs-lastsync', now); } catch (e) {}
      setSyncStatus('Merged ' + batch.length + ' day(s); existing unselected files retained.');
    } catch (e) {
      setSyncStatus('Import failed: ' + (e?.message || 'unknown error'));
      throw e;
    }
  };
  const removeDoc = async function (dayId, fileId) {
    const next = await removeTrainDoc(dayId, fileId, trainDocs[dayId] || []);
    setTrainDocs((prev) => ({ ...prev, [dayId]: next }));
  };
  const applyChange = (newOutline) => {
    if (archiveLock.current) return false;
    newOutline = normalizeOutline(newOutline);
    const quizKeys=trainingOutlineQuizzes(newOutline).map(q=>q.key);
    if(new Set(quizKeys).size!==quizKeys.length){showVersionMessage('Two quizzes would share a history. Keep each quiz linked independently.',true);return false;}
    setUndoStack((prev) => [...prev.slice(-19), outline]);
    setOutline(newOutline);
    saveOutline(newOutline);
    return true;
  };
  const undo = () => {
    if (archiveLock.current || !undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setOutline(prev);
    saveOutline(prev);
  };
  const showVersionMessage = (message,error=false) => setVersionState(v=>({...v,message,error}));
  const saveVersion = () => {
    if (archiveLock.current) return;
    try {
      const next = addOutlineVersion(loadOutlineVersions(),versionName,versionKind,outline,localISO(),nid());
      const raw = JSON.stringify(next);
      store.setItem('dps-training-outline-versions',raw);
      if (store.getItem('dps-training-outline-versions') !== raw) throw new Error('The saved copy could not be verified.');
      setVersionState({versions:next,message:'Saved immutable '+versionKind+'.',error:false});
      setSelectedVersionId(next[next.length-1].id);
      setSelectedSavedDay('');
      setVersionName('');
    } catch(e) { showVersionMessage(e.message,true); }
  };
  const archiveCurrent = async () => {
    if (archiveLock.current || !versionName.trim()) return;
    if (!window.confirm('Archive the current outline as "'+versionName.trim()+'" and start with one blank Day 1? Existing assigned trainee outlines and scores stay unchanged. The blank outline becomes the current curriculum for future trainees; complete it before starting a new trainee.')) return;
    archiveLock.current=true;setArchiveBusy(true);
    showVersionMessage('Saving the archive before starting a new outline…');
    try {
      const plan=await archiveAndStartOutline(store,()=>sampleSession?Promise.resolve(true):FolderIO.flushNow(),
        outline,versionName,localISO(),nid(),'d_'+nid(),agents);
      setUndoStack(prev=>[...prev.slice(-19),outline]);
      setOutline(plan.outline);setExpanded(plan.outline[0].id);
      setNewStep({});setNewStepType({});setDayNoDraft({});setNewDayNo('');setQuizLinkMessage({});
      setVersionState({versions:plan.versions,message:'Archived current outline. Started a blank Day 1.',error:false});
      setSelectedVersionId(plan.versions[plan.versions.length-1].id);
      setSelectedSavedDay('');setVersionName('');setVersionKind('version');
    } catch(e) {
      let versions;
      try { versions=loadOutlineVersions(); } catch (_) {}
      setVersionState(v=>({versions:versions||v.versions,message:e.message,error:true}));
    } finally {archiveLock.current=false;setArchiveBusy(false);}
  };
  const loadVersion = () => {
    if (!selectedVersion) return;
    if (!window.confirm('Load "'+selectedVersion.name+'" as the current outline? Save your current draft as a named copy first if needed. Assigned trainee outlines and saved versions remain unchanged.')) return;
    if(!applyChange(JSON.parse(JSON.stringify(selectedVersion.outline))))return;
    setExpanded(null);
    showVersionMessage('Loaded as an editable current outline.');
  };
  const reuseDay = () => {
    if (!selectedVersion || !selectedSavedDay) return;
    try {
      const next=reuseOutlineDay(outline,selectedVersion,selectedSavedDay);
      if(!applyChange(next))return;setExpanded(selectedSavedDay);
      showVersionMessage('Reused the saved day; assigned trainee outlines are unchanged.');
    } catch(e) { showVersionMessage(e.message,true); }
  };
  const updateDay = (id, patch) => {
    applyChange(outline.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }; // renumber — recompute display numbers (override, else previous row + 1) after any move/add/remove.
  const linkQuizHistory=(day,stepId,value)=>{
    const ownKey=stepId==null?'day:'+day.id:'step:'+day.id+':'+stepId;
    const key=value==='__own__'?ownKey:value;
    const conflict=trainingOutlineQuizzes(outline).some(q=>q.key===key&&(q.dayId!==day.id||q.stepId!==stepId));
    if(conflict){setQuizLinkMessage(p=>({...p,[day.id]:'That history is already assigned to another quiz in the current outline. Keep each quiz separate.'}));return;}
    const def=key===ownKey?undefined:key;
    if(stepId==null)updateDay(day.id,{quizHistoryKey:def});
    else updateDay(day.id,{customSteps:(day.customSteps||[]).map(s=>s.id===stepId?{...s,quizHistoryKey:def}:s)});
    setQuizLinkMessage(p=>({...p,[day.id]:'Quiz history linked for future assignments. Historical scores stay unchanged.'}));
  };
  const renumber = (arr) => normalizeOutline(arr); // Add Step (any preset) — always a custom step, appended to the end of the day's step order.
  const addStep = (id) => {
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    const preset = STEP_PRESETS.find((p) => p.k === (newStepType[id] || 'checkbox')) || STEP_PRESETS[0];
    const label = (newStep[id] || '').trim() || preset.defLabel;
    if (!label) return;
    const taken = {};
    (d.customSteps || []).forEach((s) => {
      taken[s.id] = true;
    });
    BUILTIN_STEP_IDS.forEach((b) => {
      taken[b] = true;
    });
    let stepId = String(Date.now());
    while (taken[stepId]) stepId = String(Number(stepId) + 1);
    const step = { ...preset.make(), id: stepId, label };
    const curOrder = d.stepOrder || defaultStepOrder(d);
    updateDay(id, { customSteps: [...(d.customSteps || []), step], stepOrder: [...curOrder, step.id] });
    setNewStep((p) => ({ ...p, [id]: '' }));
  };
  const removeStep = (id, stepId) => {
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    var curOrder = (d.stepOrder || defaultStepOrder(d)).filter(function (sid) {
      return sid !== stepId;
    });
    updateDay(id, {
      customSteps: (d.customSteps || []).filter((s) => s.id !== stepId),
      stepOrder: curOrder,
    });
  };
  const moveSlot = (id, slotId, dir) => {
    var d = outline.find((o) => o.id === id);
    if (!d) return;
    var order = (d.stepOrder || defaultStepOrder(d)).slice();
    var idx = order.indexOf(slotId);
    var to = idx + dir;
    if (idx < 0 || to < 0 || to >= order.length) return;
    var tmp = order[idx];
    order[idx] = order[to];
    order[to] = tmp;
    updateDay(id, { stepOrder: order });
  }; // nextDayNo — the number a new day gets by default (last row's number + 1, or 1 for an empty outline).
  const nextDayNo = outline.length ? outline[outline.length - 1].day + 1 : 1; // Add Day — the Day # box sets the new day's number; the day is inserted after the last row whose number is at or
  // below it (0 goes to the top). A number the position would not produce by itself is stored as the day's override.
  const addDay = () => {
    const taken = {};
    outline.forEach((o) => {
      taken[o.id] = true;
    });
    let stamp = Date.now();
    while (taken['d_' + stamp]) stamp++;
    const id = 'd_' + stamp;
    let n = parseInt(String(newDayNo).trim(), 10);
    if (isNaN(n) || n < 0) n = nextDayNo;
    n = Math.min(n, 999);
    let at = 0;
    outline.forEach((o, i) => {
      if (o.day <= n) at = i + 1;
    });
    const nd = {
      id,
      day: n,
      title: 'New Day',
      showHwToggle: false,
      showQuizToggle: true,
      hasReviewQuiz: false,
      isReviewDay: false,
      isFinalQuiz: false,
      customSteps: [],
      stepOrder: defaultStepOrder({ customSteps: [] }),
    };
    const next = outline.slice();
    next.splice(at, 0, nd);
    let out = renumber(next);
    const made = out.find((o) => o.id === id);
    if (made && made.day !== n) out = renumber(out.map((o) => (o.id === id ? { ...o, dayNo: n } : o)));
    applyChange(out);
    setNewDayNo('');
    setExpanded(id);
    if (onOutlineChanged) onOutlineChanged();
  }; // commitDayNo — set this day's number override from the typed value (integer >= 0). Blank/invalid = no change.
  // The day does not move; use the up/down buttons or drag for that. Template only.
  const commitDayNo = (id, raw) => {
    setDayNoDraft((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    let n = parseInt(String(raw).trim(), 10);
    if (isNaN(n) || n < 0) return;
    n = Math.min(n, 999);
    if (d.dayNo === n) return;
    applyChange(renumber(outline.map((o) => (o.id === id ? { ...o, dayNo: n } : o))));
  }; // clearDayNo — remove the override so the day numbers itself by position again.
  const clearDayNo = (id) => {
    setDayNoDraft((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    applyChange(renumber(outline.map((o) => (o.id === id ? { ...o, dayNo: null } : o))));
  }; // moveDayBy — swap a day with its neighbour (dir -1 = up, +1 = down). Numbers recompute from position/overrides.
  const moveDayBy = (id, dir) => {
    const from = outline.findIndex((o) => o.id === id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= outline.length) return;
    const next = outline.slice();
    const tmp = next[from];
    next[from] = next[to];
    next[to] = tmp;
    applyChange(renumber(next));
  }; // Remove Day — template only. Never edits a hire record: their saved data for the day stays as an orphan.
  const removeDay = (id) => {
    if (outline.length <= 1) return;
    const d = outline.find((o) => o.id === id);
    if (!d) return;
    const fqNote = d.isFinalQuiz
      ? '\n\nThis day is flagged Final Quiz. Final Quiz wording in reports follows the day with that flag, so flag another day if you still want it.'
      : '';
    if (
      !window.confirm(
        'Remove Day ' +
          d.day +
          ' ("' +
          d.title +
        '") from the current outline?\n\nAssigned outlines and saved trainee records are unchanged. Future trainees will not have this day. Attached training materials stay in storage. Undo is available until you leave this screen.' +
          fqNote
      )
    )
      return;
    applyChange(renumber(outline.filter((o) => o.id !== id)));
    if (expanded === id) setExpanded(null);
  }; // Drag-to-reorder days
  const handleDragStart = (idx) => setDragIdx(idx);
  const handleDragOver = (e, idx) => {
    e.preventDefault();
    setDragOver(idx);
  };
  const handleDrop = (e, toIdx) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === toIdx) {
      setDragIdx(null);
      setDragOver(null);
      return;
    }
    const next = [...outline];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(toIdx, 0, moved); // Renumber days by position
    applyChange(renumber(next));
    setDragIdx(null);
    setDragOver(null);
  };
  const executePushTo = (daysToProcess, msgKey) => {
    if (archiveLock.current) return;
    var agent = allActive.find(function (a) {
      return String(a.id) === String(targetAgentId);
    });
    if (!agent) return;
    const pinned = !!agent.trainingOutlineSnapshot?.length;
    if (pinned && (agent.status !== 'trainee' || agent.trainingDaysComplete || agent.trainingEval?.signedOff)) {
      setPushMsg(p=>({...p,[String(msgKey)]:'Assigned curriculum is protected after classroom completion.'}));
      return;
    }
    if (pinned && msgKey !== 'all' && !agent.trainingOutlineSnapshot.some(d=>d.id===daysToProcess[0])) {
      setPushMsg(p=>({...p,[String(msgKey)]:'This day is not in the assigned outline. Use Push All to deliberately assign the current outline.'}));
      return;
    }
    if (
      (msgKey === 'all' || pinned) &&
      !window.confirm(
        (msgKey === 'all' ? 'Push full outline to ' : 'Push this day to ') + agent.name +
          '? Adds missing steps and updates definition fields. Entered checkmarks, dates, quiz scores and partners are retained.' +
          (pinned ? '\n\nThis explicitly changes the assigned outline for this trainee only. '+(msgKey==='all'?'Days removed from the current outline will no longer count, but their records remain.':'Other assigned days stay unchanged.') : '')
      )
    )
      return;
    var freshOutline = loadOutline();
    var updatedDays = {};
    Object.keys(agent.days || {}).forEach(function (k) {
      updatedDays[k] = { ...(agent.days[k] || {}) };
    });
    var addedCount = 0;
    var updatedCount = 0;
    daysToProcess.forEach(function (dayId) {
      var od = freshOutline.find(function (o) {
        return o.id === dayId;
      });
      if (!od) return;
      var dayKey = od.id;
      var dayRec = updatedDays[dayKey] || {};
      var existing = dayRec.customSteps || [];
      var freshById = {};
      (od.customSteps || []).forEach(function (s) {
        freshById[s.id] = s;
      }); // Definition fields (label, Q/D/P flags) sync from the outline even for steps the hire already has.
      // Entered data (complete, completeDate, quizCorrect/Total, pairedWith) is never touched here.
      var hasDateFlag = function (s) {
        return s.plannedDate !== null && s.plannedDate !== undefined;
      };
      var syncedExisting = existing.map(function (s) {
        var f = freshById[s.id];
        if (!f) return s; // step removed from outline — leave hire's copy as-is
        var changed =
          s.label !== f.label ||
          !!s.isQuiz !== !!f.isQuiz ||
          !!s.isPersonPick !== !!f.isPersonPick ||
          hasDateFlag(s) !== hasDateFlag(f);
        if (changed) updatedCount++;
        return {
          ...s,
          label: f.label,
          isQuiz: f.isQuiz,
          isPersonPick: f.isPersonPick,
          plannedDate: f.plannedDate,
          quizHistoryKey: f.quizHistoryKey,
        };
      });
      var existSet = {};
      existing.forEach(function (s) {
        existSet[s.id] = true;
      });
      var fresh = (od.customSteps || []).filter(function (s) {
        return !existSet[s.id];
      });
      addedCount += fresh.length;
      updatedDays[dayKey] = {
        ...dayRec,
        showHwToggle: od.showHwToggle,
        showQuizToggle: od.showQuizToggle,
        hasReviewQuiz: od.hasReviewQuiz,
        quizHistoryKey: od.quizHistoryKey,
        stepOrder: od.stepOrder || defaultStepOrder(od),
        customSteps: syncedExisting.concat(
          fresh.map(function (s) {
            return {
              ...s,
              complete: false,
              completeDate: null,
              quizCorrect: null,
              quizTotal: null,
              pairedWith: null,
            };
          })
        ),
      };
    });
    const assigned = pinned ? (msgKey === 'all' ? freshOutline : agent.trainingOutlineSnapshot.map(old=>{
      const replacement = freshOutline.find(d=>d.id===old.id && daysToProcess.includes(d.id));
      return replacement ? {...replacement,day:old.day,...(Object.hasOwn(old,'dayNo')?{dayNo:old.dayNo}:{dayNo:undefined})} : old;
    })) : null;
    onUpdateAgent(sanitizeAgent({ ...agent, days: updatedDays, ...(assigned?{
      trainingOutlineSnapshot:JSON.parse(JSON.stringify(assigned)),trainingOutlineCapturedAt:localISO(),trainingOutlineCaptureSource:'explicit-outline-push'
    }:{}) }));
    var parts = [];
    if (addedCount > 0) parts.push(addedCount + ' new step' + (addedCount !== 1 ? 's' : '') + ' added');
    if (updatedCount > 0) parts.push(updatedCount + ' step' + (updatedCount !== 1 ? 's' : '') + ' updated');
    var resultMsg = parts.length
      ? '✓ Pushed to ' + agent.name + ' — ' + parts.join(', ')
      : '✓ Pushed to ' + agent.name + ' — flags updated';
    setPushMsg(function (p) {
      var n = {};
      Object.keys(p).forEach(function (k) {
        n[k] = p[k];
      });
      n[String(msgKey)] = resultMsg;
      return n;
    });
    setTimeout(function () {
      setPushMsg(function (p) {
        var n = {};
        Object.keys(p).forEach(function (k) {
          n[k] = p[k];
        });
        n[String(msgKey)] = null;
        return n;
      });
    }, 4000);
  };
  const resetToDefault = () => {
    if (!window.confirm('Reset outline to default? Existing agent records are not changed.')) return;
    applyChange(DEFAULT_OUTLINE.map((d) => ({ ...d, customSteps: [] })));
  };
  const toggleField = (id, field) => updateDay(id, { [field]: !outline.find((d) => d.id === id)[field] });
  return /*#__PURE__*/ React.createElement(
    'fieldset',
    {disabled:archiveBusy,'aria-busy':archiveBusy,style:{border:0,padding:0,margin:0,minWidth:0}},
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 14,
          flexWrap: 'wrap',
          gap: 8,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.pu, letterSpacing: 2, marginBottom: 2 } },
          'TRAINING OUTLINE'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 12, color: C.mu } },
          "Drag or use \u25B2 \u25BC to reorder days. A day's number is automatic unless overridden. Changes auto-save for future trainees; assigned outlines stay pinned."
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
        undoStack.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: undo,
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '5px 12px',
                borderRadius: 5,
                border: '1px solid ' + C.yl + '55',
                background: C.yl + '11',
                color: C.yl,
                cursor: 'pointer',
              },
            },
            '\u21A9 Undo (',
            undoStack.length,
            ')'
          ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: resetToDefault,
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
          '\u21BA Reset to Default'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: connectFolder,
            disabled: !!sampleSession,
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '5px 12px',
              borderRadius: 5,
              border: '1px solid ' + C.pu + '55',
              background: C.pu + '11',
              color: C.pu,
              cursor: 'pointer',
            },
          },
          sampleSession
            ? 'Training files require a data folder'
            : '\uD83D\uDD17 Connect / Re-sync Training Folder'
        )
      )
    ),
    React.createElement('div',{style:{padding:'10px 12px',border:'1px solid '+C.bo,borderRadius:7,background:C.ca,marginBottom:12}},
      React.createElement('div',{style:{color:C.tx,fontSize:13,fontWeight:600,marginBottom:6}},'Saved outlines & templates'),
      React.createElement('div',{style:{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap',marginBottom:6}},
        React.createElement('input',{value:versionName,maxLength:80,placeholder:'Name this outline', 'aria-label':'Saved outline name',onChange:e=>setVersionName(e.target.value),style:{...inpS,width:220}}),
        React.createElement('select',{value:versionKind,'aria-label':'Saved outline type',onChange:e=>setVersionKind(e.target.value),style:{...inpS,width:'auto'}},
          React.createElement('option',{value:'version'},'Historical version'),React.createElement('option',{value:'template'},'Reusable template')),
        React.createElement('button',{onClick:saveVersion,disabled:!versionName.trim(),style:{...inpS,width:'auto',cursor:'pointer',color:C.gr}},'Save copy'),
        React.createElement('button',{onClick:archiveCurrent,disabled:archiveBusy||!versionName.trim(),style:{...inpS,width:'auto',cursor:'pointer',color:C.yl,borderColor:C.yl}},'Archive & Start New')),
      React.createElement('div',{style:{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}},
        React.createElement('select',{value:selectedVersionId,'aria-label':'Saved outline',onChange:e=>{setSelectedVersionId(e.target.value);setSelectedSavedDay('');},style:{...inpS,width:285}},
          React.createElement('option',{value:''},'Select saved outline'),...versionState.versions.map(v=>React.createElement('option',{key:v.id,value:v.id},v.name+' · '+v.kind+' · '+v.savedDate))),
        React.createElement('button',{onClick:loadVersion,disabled:!selectedVersion,style:{...inpS,width:'auto',cursor:'pointer'}},'Load as current'),
        selectedVersion && React.createElement('select',{value:selectedSavedDay,'aria-label':'Saved outline day',onChange:e=>setSelectedSavedDay(e.target.value),style:{...inpS,width:245}},
          React.createElement('option',{value:''},'Select a day to reuse'),...selectedVersion.outline.map(d=>React.createElement('option',{key:d.id,value:d.id,disabled:outline.some(x=>x.id===d.id)},'Day '+d.day+' · '+d.title))),
        selectedVersion && React.createElement('button',{onClick:reuseDay,disabled:!selectedSavedDay,style:{...inpS,width:'auto',cursor:'pointer'}},'Reuse day')),
      React.createElement('div',{style:{fontSize:10,color:C.mu,marginTop:6}},'Archive & Start New saves a historical copy, then begins a blank current outline. Saved definitions are immutable; files remain shared by stable day ID.'),
      versionState.message && React.createElement('div',{role:versionState.error?'alert':'status',style:{fontSize:11,color:versionState.error?C.rd:C.gr,marginTop:5}},versionState.message)),
    (syncStatus || lastSyncAt) &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 10 } },
        syncStatus && /*#__PURE__*/ React.createElement('span', null, syncStatus, ' '),
        lastSyncAt && /*#__PURE__*/ React.createElement('span', null, 'Last synced: ', lastSyncAt)
      ),
    pendingScan &&
      /*#__PURE__*/ React.createElement(TrainDocsReviewModal, {
        scan: pendingScan,
        onConfirm: confirmImport,
        onCancel: () => setPendingScan(null),
      }),
    allActive.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            flexWrap: 'wrap',
            marginBottom: 14,
            padding: '10px 12px',
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 7,
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, flexShrink: 0 } },
          'PUSH TO AGENT'
        ),
        /*#__PURE__*/ React.createElement(
          'select',
          {
            value: targetAgentId,
            onChange: (e) => setTargetAgentId(e.target.value),
            style: {
              fontFamily: MO,
              fontSize: 11,
              background: C.su,
              border: '1px solid ' + (targetAgentId ? C.pu : C.bo),
              borderRadius: 5,
              padding: '4px 8px',
              color: targetAgentId ? C.tx : C.mu,
              outline: 'none',
              flex: 1,
              minWidth: 140,
            },
          },
          /*#__PURE__*/ React.createElement('option', { value: '' }, '\u2014 Select agent \u2014'),
          allActive.map((a) =>
            /*#__PURE__*/ React.createElement(
              'option',
              { key: a.id, value: a.id },
              a.name,
              ' (',
              a.status,
              ')'
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () =>
              executePushTo(
                outline.map(function (d) {
                  return d.id;
                }),
                'all'
              ),
            disabled: !targetAgentId,
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '5px 14px',
              borderRadius: 5,
              border: '1px solid ' + (targetAgentId ? C.pu + '55' : C.bo),
              background: targetAgentId ? C.pu + '18' : C.ca,
              color: targetAgentId ? C.pu : C.mu,
              cursor: targetAgentId ? 'pointer' : 'default',
              flexShrink: 0,
              fontWeight: 'bold',
            },
          },
          '\u2B06 Push All'
        ),
        pushMsg['all'] &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.gr } },
            pushMsg['all']
          )
      ),
    outline.map((d, idx) => {
      const isExp = expanded === d.id;
      const isDragging = dragIdx === idx;
      const isOver = dragOver === idx;
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          key: d.id,
          draggable: true,
          onDragStart: () => handleDragStart(idx),
          onDragOver: (e) => handleDragOver(e, idx),
          onDrop: (e) => handleDrop(e, idx),
          onDragEnd: () => {
            setDragIdx(null);
            setDragOver(null);
          },
          style: {
            marginBottom: 6,
            border: '1px solid ' + (isOver ? C.pu : isExp ? C.pu + '55' : C.bo),
            borderRadius: 7,
            overflow: 'hidden',
            opacity: isDragging ? 0.4 : 1,
            transition: 'opacity .15s,border-color .15s',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: C.ca,
              cursor: 'grab',
              userSelect: 'none',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
            '\u28FF'
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { display: 'flex', gap: 2, flexShrink: 0 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  moveDayBy(d.id, -1);
                },
                disabled: idx === 0,
                title: 'Move this day up',
                style: {
                  fontFamily: MO,
                  fontSize: 8,
                  padding: '2px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: idx === 0 ? C.mu + '44' : C.mu,
                  cursor: idx === 0 ? 'default' : 'pointer',
                },
              },
              '\u25B2'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  e.stopPropagation();
                  moveDayBy(d.id, 1);
                },
                disabled: idx === outline.length - 1,
                title: 'Move this day down',
                style: {
                  fontFamily: MO,
                  fontSize: 8,
                  padding: '2px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: idx === outline.length - 1 ? C.mu + '44' : C.mu,
                  cursor: idx === outline.length - 1 ? 'default' : 'pointer',
                },
              },
              '\u25BC'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.pu,
                fontWeight: 'bold',
                minWidth: 40,
                flexShrink: 0,
              },
            },
            'DAY ',
            d.day
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: () => setExpanded(isExp ? null : d.id),
              style: {
                fontFamily: MO,
                fontSize: 11,
                color: C.tx,
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              },
            },
            d.title
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4, flexShrink: 0 } },
            [
              { k: 'showHwToggle', l: 'HW', c: C.gr },
              { k: 'showQuizToggle', l: 'QZ', c: C.bl },
              { k: 'hasReviewQuiz', l: 'RQ', c: C.pu },
              { k: 'isReviewDay', l: 'REV', c: C.yl },
              { k: 'isFinalQuiz', l: 'FQ', c: C.or },
            ].map(({ k, l, c }) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: k,
                  onClick: (e) => {
                    e.stopPropagation();
                    toggleField(d.id, k);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 8,
                    padding: '2px 5px',
                    borderRadius: 3,
                    cursor: 'pointer',
                    border: `1px solid ${d[k] ? c + '66' : C.bo}`,
                    background: d[k] ? c + '18' : C.ca,
                    color: d[k] ? c : C.mu + '66',
                    transition: 'all .15s',
                  },
                },
                l
              )
            ),
            (d.customSteps || []).length > 0 &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.pu,
                    border: '1px solid ' + C.pu + '44',
                    borderRadius: 4,
                    padding: '1px 6px',
                  },
                },
                d.customSteps.length
              ),
            (trainDocs[d.id] || []).length > 0 &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  title: 'Training materials attached',
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.gr,
                    border: '1px solid ' + C.gr + '44',
                    borderRadius: 4,
                    padding: '1px 6px',
                  },
                },
                '\uD83D\uDCCE',
                trainDocs[d.id].length
              )
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              onClick: () => setExpanded(isExp ? null : d.id),
              style: { fontFamily: MO, fontSize: 11, color: C.mu, cursor: 'pointer', flexShrink: 0 },
            },
            isExp ? '▲' : '▼'
          )
        ),
        isExp &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '10px 14px', background: C.su } },
            (()=>{
              const quizzes=trainingOutlineQuizzes([d]);
              if(!quizzes.length)return null;
              return React.createElement('div',{style:{border:'1px solid '+C.bo,borderRadius:6,marginBottom:10,padding:'8px 10px'}},
                React.createElement('div',{style:{fontSize:11,fontWeight:600,color:C.tx,marginBottom:5}},'Quiz history links'),
                quizzes.map(q=>{
                  const natural=q.stepId==null?'day:'+d.id:'step:'+d.id+':'+q.stepId;
                  const ownLabel=q.stepId==null?'Regular quiz':(d.customSteps||[]).find(s=>s.id===q.stepId)?.label||'Custom quiz';
                  return React.createElement('label',{key:q.stepId||'regular',style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',fontSize:11,color:C.mu,marginBottom:4}},
                    React.createElement('span',{style:{minWidth:115}},ownLabel),
                    React.createElement('select',{value:q.key===natural?'__own__':q.key,onChange:e=>linkQuizHistory(d,q.stepId,e.target.value),style:{...inpS,width:'auto',maxWidth:'100%',flex:'1'},'aria-label':'Quiz history for '+ownLabel},
                      React.createElement('option',{value:'__own__'},'Independent history ('+natural+')'),
                      ...historyCatalog.filter(h=>h.key!==natural).map(h=>React.createElement('option',{key:h.key,value:h.key},h.label+' ['+h.key+']'))));
                }),React.createElement('div',{style:{fontSize:10,color:C.mu}},'Link only the same quiz content. Relocated quizzes can use different historical identities; no scores are copied or renamed.'),
                quizLinkMessage[d.id]&&React.createElement('div',{style:{fontSize:11,color:C.te,marginTop:4},role:'status'},quizLinkMessage[d.id]));
            })(),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  marginBottom: 10,
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flexShrink: 0 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 },
                  },
                  'DAY NUMBER'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'number',
                    min: 0,
                    max: 999,
                    step: 1,
                    placeholder: 'Auto (' + d.day + ')',
                    title:
                      "Type a number (0 or higher) to override this day's number, then press Enter. Leave it on Auto to number by position. Use the up/down buttons or drag to move the day.",
                    value:
                      dayNoDraft[d.id] !== undefined
                        ? dayNoDraft[d.id]
                        : d.dayNo != null
                          ? String(d.dayNo)
                          : '',
                    onChange: (e) => {
                      var v = e.target.value;
                      setDayNoDraft((p) => ({ ...p, [d.id]: v }));
                    },
                    onBlur: (e) => commitDayNo(d.id, e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitDayNo(d.id, e.target.value);
                      } else if (e.key === 'Escape') {
                        setDayNoDraft((p) => {
                          var n = { ...p };
                          delete n[d.id];
                          return n;
                        });
                      }
                    },
                    style: { ...inpS, width: 96 },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => clearDayNo(d.id),
                      disabled: d.dayNo == null,
                      title: 'Clear the override and number this day by position',
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '6px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: d.dayNo == null ? C.mu + '55' : C.tx,
                        cursor: d.dayNo == null ? 'default' : 'pointer',
                      },
                    },
                    'Auto'
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1, minWidth: 180 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 },
                  },
                  'DAY TITLE'
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: d.title,
                  onChange: (e) => updateDay(d.id, { title: e.target.value }),
                  style: inpS,
                })
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => toggleField(d.id, 'isReviewDay'),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 10px',
                    borderRadius: 5,
                    cursor: 'pointer',
                    border: '1px solid ' + (d.isReviewDay ? C.yl + '66' : C.bo),
                    background: d.isReviewDay ? C.yl + '18' : C.ca,
                    color: d.isReviewDay ? C.yl : C.mu,
                    transition: 'all .15s',
                  },
                },
                d.isReviewDay ? '✓ ' : '',
                ' Review Day Badge'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                'cosmetic only'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
              'STEP ORDER \u2014 use \u25B2\u25BC to reorder'
            ),
            (function () {
              var order = d.stepOrder || defaultStepOrder(d);
              var BUILTIN = {
                hw: { label: '📎 Homework', flag: 'showHwToggle', color: C.gr },
                quizSent: { label: '📤 Quiz Sent', flag: 'showQuizToggle', color: C.bl },
                quiz: {
                  label: d.isFinalQuiz ? '🏁 Final Quiz' : '📝 Quiz Score',
                  flag: 'showQuizToggle',
                  color: d.isFinalQuiz ? C.or : C.bl,
                },
                reviewQuiz: { label: '📝 Review Quiz - In Class', flag: 'hasReviewQuiz', color: C.pu },
              };
              var arrowBtn = function (dis) {
                return {
                  fontFamily: MO,
                  fontSize: 8,
                  width: 18,
                  height: 14,
                  borderRadius: 2,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: dis ? C.bo : C.mu,
                  cursor: dis ? 'default' : 'pointer',
                  padding: 0,
                  lineHeight: 1,
                  flexShrink: 0,
                };
              };
              return order.map(function (slotId, si) {
                var isFirst = si === 0,
                  isLast = si === order.length - 1;
                var bDef = BUILTIN[slotId];
                if (bDef) {
                  var flagOn = !!d[bDef.flag];
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: slotId,
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 5,
                        padding: '5px 8px',
                        background: C.ca,
                        borderRadius: 5,
                        border: '1px solid ' + (flagOn ? bDef.color + '33' : C.bo + '55'),
                        opacity: flagOn ? 1 : 0.5,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', gap: 1 } },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => moveSlot(d.id, slotId, -1),
                          disabled: isFirst,
                          style: arrowBtn(isFirst),
                        },
                        '\u25B2'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => moveSlot(d.id, slotId, 1),
                          disabled: isLast,
                          style: arrowBtn(isLast),
                        },
                        '\u25BC'
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: { fontFamily: MO, fontSize: 11, color: flagOn ? bDef.color : C.mu, flex: 1 },
                      },
                      bDef.label
                    ),
                    slotId === 'quiz' &&
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => toggleField(d.id, 'isFinalQuiz'),
                          style: {
                            fontFamily: MO,
                            fontSize: 8,
                            padding: '2px 6px',
                            borderRadius: 3,
                            cursor: 'pointer',
                            border: '1px solid ' + (d.isFinalQuiz ? C.or + '66' : C.bo),
                            background: d.isFinalQuiz ? C.or + '18' : C.ca,
                            color: d.isFinalQuiz ? C.or : C.mu + '66',
                            flexShrink: 0,
                            transition: 'all .15s',
                          },
                        },
                        'Final Quiz'
                      ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => toggleField(d.id, bDef.flag),
                        style: {
                          fontFamily: MO,
                          fontSize: 8,
                          padding: '2px 8px',
                          borderRadius: 3,
                          cursor: 'pointer',
                          border: '1px solid ' + (flagOn ? bDef.color + '66' : C.bo),
                          background: flagOn ? bDef.color + '18' : C.ca,
                          color: flagOn ? bDef.color : C.mu + '66',
                          flexShrink: 0,
                          transition: 'all .15s',
                        },
                      },
                      flagOn ? '✓ ON' : 'OFF'
                    )
                  );
                }
                var cs = (d.customSteps || []).find(function (s) {
                  return s.id === slotId;
                });
                if (!cs) return null;
                var csIdx = (d.customSteps || []).indexOf(cs);
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: slotId,
                    style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 1 } },
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => moveSlot(d.id, slotId, -1),
                        disabled: isFirst,
                        style: arrowBtn(isFirst),
                      },
                      '\u25B2'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => moveSlot(d.id, slotId, 1),
                        disabled: isLast,
                        style: arrowBtn(isLast),
                      },
                      '\u25BC'
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, isQuiz: !cs.isQuiz };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title: cs.isQuiz ? 'Remove quiz scoring' : 'Add quiz scoring',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.isQuiz ? C.bl + '66' : C.bo),
                        background: cs.isQuiz ? C.bl + '18' : C.ca,
                        color: cs.isQuiz ? C.bl : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'Q'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = cs.plannedDate
                          ? { ...cs, plannedDate: null }
                          : { ...cs, plannedDate: '' };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title:
                        cs.plannedDate !== undefined && cs.plannedDate !== null ? 'Clear date' : 'Add date',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.plannedDate ? C.or + '66' : C.bo),
                        background: cs.plannedDate ? C.or + '18' : C.ca,
                        color: cs.plannedDate ? C.or : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'D'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, isPersonPick: !cs.isPersonPick };
                        updateDay(d.id, { customSteps: steps });
                      },
                      title: cs.isPersonPick
                        ? 'Remove person picker'
                        : 'Add person picker (who they sat with)',
                      style: {
                        fontFamily: MO,
                        fontSize: 8,
                        padding: '2px 5px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: '1px solid ' + (cs.isPersonPick ? C.pu + '66' : C.bo),
                        background: cs.isPersonPick ? C.pu + '18' : C.ca,
                        color: cs.isPersonPick ? C.pu : C.mu + '66',
                        flexShrink: 0,
                        transition: 'all .15s',
                      },
                    },
                    'P'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: cs.label,
                    onChange: (e) => {
                      var steps = [...(d.customSteps || [])];
                      steps[csIdx] = { ...cs, label: e.target.value };
                      updateDay(d.id, { customSteps: steps });
                    },
                    style: { ...inpS, flex: 1 },
                  }),
                  cs.plannedDate !== undefined &&
                    cs.plannedDate !== null &&
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: cs.plannedDate || '',
                      onChange: (e) => {
                        var steps = [...(d.customSteps || [])];
                        steps[csIdx] = { ...cs, plannedDate: e.target.value };
                        updateDay(d.id, { customSteps: steps });
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        background: C.ca,
                        border: '1px solid ' + C.or + '66',
                        borderRadius: 4,
                        padding: '3px 6px',
                        color: C.tx,
                        outline: 'none',
                        colorScheme: 'dark',
                        flexShrink: 0,
                      },
                    }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => removeStep(d.id, cs.id),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        width: 24,
                        height: 24,
                        borderRadius: 4,
                        border: '1px solid ' + C.rd + '44',
                        background: '#1a0d0d',
                        color: C.rd,
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                );
              });
            })(),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, marginTop: 6, marginBottom: 12, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  value: newStepType[d.id] || 'checkbox',
                  onChange: (e) => {
                    var v = e.target.value;
                    setNewStepType((p) => ({ ...p, [d.id]: v }));
                  },
                  title: 'Type of step to add',
                  style: { ...inpS, width: 'auto', flexShrink: 0 },
                },
                STEP_PRESETS.map((p) =>
                  /*#__PURE__*/ React.createElement('option', { key: p.k, value: p.k }, p.l)
                )
              ),
              /*#__PURE__*/ React.createElement('input', {
                value: newStep[d.id] || '',
                onChange: (e) => {
                  var v = e.target.value;
                  setNewStep((p) => ({ ...p, [d.id]: v }));
                },
                onKeyDown: (e) => submitRapidEntry(e,()=>{if((newStep[d.id]||'').trim())addStep(d.id);}),
                placeholder: (function () {
                  var pr = STEP_PRESETS.find(function (x) {
                    return x.k === (newStepType[d.id] || 'checkbox');
                  });
                  return pr && pr.defLabel
                    ? 'Step label (blank = "' + pr.defLabel + '")…'
                    : 'New checkbox label…';
                })(),
                style: { ...inpS, flex: 1, minWidth: 140 },
              }),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: e=>{addStep(d.id);e.currentTarget.parentElement.querySelector('input')?.focus();},
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + C.gr + '55',
                    background: C.gr + '18',
                    color: C.gr,
                    cursor: 'pointer',
                    flexShrink: 0,
                  },
                },
                '+ Add Step'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginTop: 12, paddingTop: 10, borderTop: '1px solid ' + C.bo } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
                'TRAINING MATERIALS'
              ),
              (trainDocs[d.id] || []).length === 0 &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  'No materials imported \u2014 use Connect / Re-sync Training Folder above.'
                ),
              (trainDocs[d.id] || []).map(function (f) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: f.id,
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 8px',
                      marginBottom: 4,
                      background: C.ca,
                      borderRadius: 5,
                      border: '1px solid ' + C.bo,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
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
                        color: C.tx,
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      },
                    },
                    f.name
                  ),
                  f.ext === 'pdf'
                    ? /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => printBlob(f.blob),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 10px',
                            borderRadius: 4,
                            border: '1px solid ' + C.gr + '55',
                            background: C.gr + '18',
                            color: C.gr,
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                        },
                        '\uD83D\uDDA8 Print'
                      )
                    : /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => downloadBlob(f.blob, f.name),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 10px',
                            borderRadius: 4,
                            border: '1px solid ' + C.bl + '55',
                            background: C.bl + '18',
                            color: C.bl,
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                        },
                        '\u2B07 Download'
                      ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => removeDoc(d.id, f.id),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        border: '1px solid ' + C.rd + '44',
                        background: '#1a0d0d',
                        color: C.rd,
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                );
              })
            ),
            allActive.length > 0 &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    paddingTop: 8,
                    borderTop: '1px solid ' + C.bo,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => executePushTo([d.id], d.id),
                    disabled: !targetAgentId,
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '4px 12px',
                      borderRadius: 5,
                      border: '1px solid ' + (targetAgentId ? C.pu + '55' : C.bo),
                      background: targetAgentId ? C.pu + '18' : C.ca,
                      color: targetAgentId ? C.pu : C.mu,
                      cursor: targetAgentId ? 'pointer' : 'default',
                    },
                  },
                  '\u2B06 Push Day ',
                  d.day
                ),
                !targetAgentId &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'Select agent above first'
                  ),
                pushMsg[String(d.id)] &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.gr } },
                    pushMsg[String(d.id)]
                  )
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: '1px solid ' + C.bo,
                },
              },
              outline.length <= 1 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                  'The outline must keep at least one day'
                ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => removeDay(d.id),
                  disabled: outline.length <= 1,
                  title:
                    outline.length <= 1
                      ? 'The outline must keep at least one day'
                      : 'Remove this day from the outline (trainee records are not changed)',
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '4px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + C.rd + '44',
                    background: '#1a0d0d',
                    color: C.rd,
                    cursor: outline.length <= 1 ? 'not-allowed' : 'pointer',
                    opacity: outline.length <= 1 ? 0.4 : 1,
                  },
                },
                '\uD83D\uDDD1 Remove Day ',
                d.day
              )
            )
          )
      );
    }),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1 } },
        'DAY #'
      ),
      /*#__PURE__*/ React.createElement('input', {
        type: 'number',
        min: 0,
        max: 999,
        step: 1,
        title:
          'Which day number should the new day be? It is inserted after the last day numbered at or below this. 0 goes to the top.',
        value: newDayNo !== '' ? newDayNo : String(nextDayNo),
        onChange: (e) => setNewDayNo(e.target.value),
        onKeyDown: (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addDay();
          }
        },
        style: { ...inpS, width: 76 },
      }),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: addDay,
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '7px 16px',
            borderRadius: 6,
            border: '1px solid ' + C.gr + '55',
            background: C.gr + '18',
            color: C.gr,
            cursor: 'pointer',
            fontWeight: 'bold',
          },
        },
        '+ Add Day'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        outline.length,
        ' day',
        outline.length !== 1 ? 's' : '',
        ' in the outline. The new day goes after the last day numbered at or below the number you type (0 = top).'
      )
    )
  );
}

// ── Training Mode ─────────────────────────────────────────────────────────────
