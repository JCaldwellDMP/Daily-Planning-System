function buildEodReport({date,style,platform,completed,undone,deferredCount,timers,metrics}) {
 const all=[...completed,...undone],high=all.filter(t=>t.priority==='High').length,highDone=completed.filter(t=>t.priority==='High').length;
 const pct=all.length?Math.round(100*completed.length/all.length)+'%':'N/A';
 const hm=m=>fmtMs(Math.round(m*60000));
 const title='EOD Update — '+date,heading=t=>platform==='teams'?'**'+t+'**':t;
 const lines=[platform==='email'?'Subject: '+title:heading(title),'',completed.length+'/'+all.length+' tasks completed ('+pct+') · High priority: '+highDone+'/'+high+' · Outstanding: '+undone.length+(deferredCount?' · Deferred: '+deferredCount:'')];
 const used=timers.filter(t=>t[1]>0).sort((a,b)=>b[1]-a[1]), focus=used.find(t=>t[2]!=='away');
 lines.push('Unique working time: '+hm(metrics.work)+(metrics.away?' · Away: '+hm(metrics.away):''));
 if(metrics.workday){const w=metrics.workday;lines.push('Net clocked time: '+hm(w.net)+' · Planned net: '+hm(w.expected)+' · Unpaid lunch: '+hm(w.lunch)+' · Untracked: '+hm(w.untracked));if(w.overtime)lines.push('Outside scheduled shift: '+hm(w.overtime));if(Object.keys(w.leaveTotals).length)lines.push('Confirmed leave: '+Object.entries(w.leaveTotals).map(([k,v])=>k+': '+hm(v)).join(' · '));if(w.needsReview||w.open||w.outside||w.leaveConflict)lines.push('Workday requires review (open punch or conflicting time).');}else lines.push('Workday punches unavailable; time totals use historical timer estimates.');
 if(style==='minimal'){if(focus)lines.push('Largest logged work category: '+focus[0]+' ('+fmtMs(focus[1])+')');return lines.join('\n');}
 const list=(name,items)=>{if(!items.length)return;lines.push('',heading(name+' ('+items.length+')'));const ordered=[...items].sort((a,b)=>['High','Medium','Low'].indexOf(a.priority)+1-(['High','Medium','Low'].indexOf(b.priority)+1)||0);if(style==='structured')for(const priority of ['High','Medium','Low','None']){const group=items.filter(t=>(t.priority||'None')===priority);if(group.length){lines.push(heading(priority));group.forEach(t=>lines.push('• '+t.text+(t.dueDate?' (due '+t.dueDate+')':'')));}}else items.forEach(t=>lines.push('• '+t.text+(t.dueDate?' (due '+t.dueDate+')':'')));};
 list(style==='structured'?'Results':'Completed',completed);list('Outstanding',undone);
 if(used.length){lines.push('',heading('Time allocation'));used.forEach(([label,ms])=>lines.push('• '+label+': '+fmtMs(ms)));lines.push('Category times may overlap; unique working time is not additive.');}
 if(metrics.unconfirmed)lines.push('Unconfirmed timer time: '+hm(metrics.unconfirmed)+' (needs review).');
 if(style==='structured'&&metrics.duplicates)lines.push('Suspected duplicate timer pairs: '+metrics.duplicates+' (review required).');
 return lines.join('\n');
}
// ── Section 13: Wrap Up Tab ──
// Builds an end-of-day summary from tasks and timers. Saved summaries feed Day History and Stats.

/**
 * WrapUpTab — end-of-day summary and time-log wrap-up tab.
 * Aggregates task completion, timer totals, and schedule highlights into
 * a summary card that can be saved to the history store.
 * @param {string} ds - Current date string (YYYY-MM-DD).
 * @param {Function} onSaveSummary - Persist the generated daily summary.
 * @param {boolean} isMobile - Mobile layout mode flag.
 */
function WrapUpTab({
  tasks,
  dayTasks = tasks,
  done,
  timeBlocks,
  timerDefs = [],
  timerMsMap = {},
  awayMs,
  trainMs,
  watchMs,
  pullMs,
  timerLogs,
  plannerState={},
  onOpenTimerLog,
  onOpenWorkday,
  workEnd='17:00',
  ds,
  sums,
  onSaveSummary,
  isMobile,
  deferred = {},
}) {
  const [saved, setSaved] = useState(!!sums[ds]);
  const [showUnused,setShowUnused]=useState(false);
  const legacy=timerRangeSummary({...plannerState,['timerLogs-'+ds]:timerLogs},timerDefs,ds,ds,'08:00',workEnd);
  const clock=workdayReconcile(plannerState,timerDefs,ds);
  const combined=clock?.actualKnown?{...legacy,...clock}:legacy;
  const clockIssues=[...(clock?.needsReview?['Unconfirmed midnight clock-out']:[]),...(clock?.open?['Workday is still open']:[]),...(clock?.outside?['Activity outside clocked hours']:[]),...(clock?.leaveConflict?['Work overlaps lunch or leave']:[]),...(!clock?.actualKnown&&legacy.work>0?['No workday punches; time is estimated']:[])];
  const h=React.createElement;
  const doneSet = new Set(done.map(String));
  const deferredSet = new Set(Object.keys(deferred).map(String));
  const activeTasks = tasks.filter((i) => !deferredSet.has(String(i.id)) && !i.subtaskMovedTo);
  const compItems = plannerDailyCompletions(plannerState,ds).map(row=>row.item);
  const undoItems = activeTasks.filter((i) => !doneSet.has(String(i.id)));
  const pct = compItems.length+undoItems.length > 0 ? Math.round((compItems.length / (compItems.length+undoItems.length)) * 100) : 0;
  const logAway =
    timerLogs.filter((r) => r.type === 'Away').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) * 60000;
  const logTrain =
    timerLogs.filter((r) => r.type === 'Training').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const logWatch =
    timerLogs.filter((r) => r.type === 'Watching').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const logPull =
    timerLogs.filter((r) => r.type === 'Pull Calls').reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
    60000;
  const saveSummary = () => {
    const warnings=[...clockIssues,...(timerDuplicatePairs(timerLogs).length?['Suspected duplicate entries']:[]),...(timerDefs.some(d=>plannerTimerIsRunning(plannerState,ds,d.key))?['Activity timers still running']:[])];
    if(warnings.length&&!window.confirm('Review before saving: '+warnings.join('; ')+'. Save summary anyway?'))return;
    onSaveSummary({
      dateKey: ds,
      dateLabel: fmtDate(ds),
      savedAt: new Date().toISOString(),
      completed: compItems,
      undone: undoItems,
      timerTotals: Object.assign(
        {
          away: awayMs + logAway,
          training: trainMs + logTrain,
          watching: watchMs + logWatch,
          pulling: pullMs + logPull,
        },
        (function () {
          var cu = buildCustomTimerTotals(timerDefs, timerMsMap, timerLogs);
          return cu ? { custom: cu } : {};
        })()
      ),
      timerMetrics: {work:combined.work,away:combined.away,concurrent:combined.concurrent,untracked:combined.untracked,unconfirmed:combined.unconfirmed,duplicates:timerDuplicatePairs(timerLogs).length,workStart:'08:00',workEnd,workday:clock?.actualKnown?{net:clock.net,expected:clock.expected,lunch:clock.lunch,overtime:clock.overtime,leaveTotals:clock.leaveTotals,needsReview:clock.needsReview}:null},
      snapshot: { tasks: dayTasks, done, timeBlocks: timeBlocks || {}, deferred },
    });
    setSaved(true);
  };
  const [copyStyle, setCopyStyle] = useState('plain');
  const [copyPlatform, setCopyPlatform] = useState('email');
  const [copied, setCopied] = useState(false);
  const fmtMsShort = (ms) => {
    const tot = Math.floor(ms / 1000),
      m = Math.floor(tot / 60),
      h = Math.floor(m / 60);
    return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
  };
  const awayTotal = awayMs + logAway;
  const trainTotal = trainMs + logTrain;
  const watchTotal = watchMs + logWatch;
  const pullTotal = pullMs + logPull;
  const shown = {
    away: builtinTimerShown(timerDefs, 'away', ds, awayTotal > 0),
    training: builtinTimerShown(timerDefs, 'training', ds, trainTotal > 0),
    watching: builtinTimerShown(timerDefs, 'watching', ds, watchTotal > 0),
    pull: builtinTimerShown(timerDefs, 'pull', ds, pullTotal > 0),
  };
  const customTimers = timerDefs
    .filter((d) => !BUILTIN_TIMER_IDS[d.id])
    .map((d) => {
      const ms =
        (timerMsMap[d.id] || 0) +
        timerLogs.filter((r) => r.type === d.logType).reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) *
          60000;
      return { def: d, label: d.label, color: timerDefColor(d), ms: ms };
    })
    .filter((t) => timerVisibleOn(t.def, ds, t.ms > 0));
  const timerList = [
    ['Training', trainTotal, 'training'],
    ['Watching', watchTotal, 'watching'],
    ['Pull Calls', pullTotal, 'pull'],
    ['Away', awayTotal, 'away'],
  ]
    .filter((x) => shown[x[2]])
    .map(([label, ms, id]) => [timerDisplayLabel(timerDefs, id, label), ms])
    .concat(customTimers.map((t) => [t.label, t.ms]));
  const duplicates=timerDuplicatePairs(timerLogs);
  const high=activeTasks.filter(t=>t.priority==='High').length,highDone=compItems.filter(t=>t.priority==='High').length;
  const generateCopy=()=>buildEodReport({date:fmtDate(ds),style:copyStyle,platform:copyPlatform,completed:compItems,undone:undoItems,deferredCount:deferredSet.size,timers:breakdown.map(t=>[t.label,t.ms,t.k]),metrics:{...combined,workday:clock?.actualKnown?clock:null,duplicates:duplicates.length}});
  const doCopy = () => {
    const text = generateCopy();
    clipboardWriteOrSelect(text).then(ok=>{if(ok){setCopied(true);setTimeout(()=>setCopied(false),2500);}});
  };
  useEffect(() => {
    setSaved(!!sums[ds]);
  }, [ds, sums]);
  const AM = '#f59e0b';
  const hml = (items) => {
    const h = items.filter((i) => i.priority === 'High').length,
      m = items.filter((i) => i.priority === 'Medium').length,
      l = items.filter((i) => i.priority === 'Low').length;
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', justifyContent: 'center', gap: 8, marginTop: 5 } },
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.rd } },
        h,
        'H'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        '\xB7'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.yl } },
        m,
        'M'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
        '\xB7'
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 12, color: C.gr } },
        l,
        'L'
      )
    );
  };
  const breakdown=[
    {label:timerDisplayLabel(timerDefs,'training','Training'),ms:trainTotal,color:C.pu,k:'training'},
    {label:timerDisplayLabel(timerDefs,'watching','Watching'),ms:watchTotal,color:C.bl,k:'watching'},
    {label:timerDisplayLabel(timerDefs,'pull','Pull Calls'),ms:pullTotal,color:C.yl,k:'pull'},
    {label:timerDisplayLabel(timerDefs,'away','Away'),ms:awayTotal,color:C.rd,k:'away'},
  ].filter(x=>shown[x.k]).concat(customTimers.map(t=>({label:t.label,ms:t.ms,color:t.color,k:t.def.id}))).sort((a,b)=>b.ms-a.ms||a.label.localeCompare(b.label));
  const unused=breakdown.filter(x=>x.ms<=0).length, max=Math.max(1,...breakdown.map(x=>x.ms));
  const dur=minutes=>fmtMs(Math.round(minutes*60000));
  const saveTime=sums[ds]?.savedAt?new Date(sums[ds].savedAt):null;
  return h('div',{className:'dps-wrapup'},
    timerPendingDrafts(plannerState,ds).length>0&&h('div',{style:{display:'flex',gap:8,alignItems:'center',padding:8}},h('span',null,timerPendingDrafts(plannerState,ds).length+' pending timer drafts (not included in tracked time)'),h(Btn,{onClick:onOpenTimerLog},'Review drafts')),
    h('h2',{style:{fontSize:20,margin:'0 0 8px'}},'Wrap Up'),
    deferredSet.size>0&&h('div',{style:{color:C.bl,fontSize:12,marginBottom:8}},deferredSet.size+' deferred tasks excluded from today’s counts and summary.'),
    h('div',{className:'dps-wrapup-metrics'},[
      {l:'Started with',v:activeTasks.length,c:C.or,items:activeTasks},
      {l:'Completed',v:compItems.length,c:C.gr,items:compItems},
      {l:'Left undone',v:undoItems.length,c:AM,items:undoItems},
      {l:'Day completion',v:pct+'%',c:C.bl,items:null}
    ].map(x=>h('div',{key:x.l,className:'dps-wrapup-metric'},h('div',{style:{fontSize:13,color:C.mu}},x.l),h('strong',{style:{fontSize:28,color:x.c}},x.v),x.items?hml(x.items):h('div',{style:{height:6,background:C.bo,borderRadius:3,marginTop:8}},h('div',{style:{height:'100%',width:pct+'%',background:C.bl,borderRadius:3}}))))),
    h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',margin:'8px 0'}},h('button',{style:snapshotButtonStyle,onClick:onOpenWorkday},'Workday Log'),h('span',{style:{color:clock?.actualKnown?C.gr:C.mu}},clock?.actualKnown?'Actual clocked workday · Net '+dur(clock.net)+' · Expected '+dur(clock.expected)+' · Unpaid lunch '+dur(clock.lunch):'Estimated timer totals — no confirmed workday punches'),clock?.actualKnown&&clock.overtime>0&&h('span',null,'Outside scheduled shift '+dur(clock.overtime))),
    clockIssues.length>0&&h('p',{style:{color:C.yl,fontSize:12}},clockIssues.join(' · ')),
    h('div',{className:'dps-wrapup-totals','aria-label':'Working time totals'},
      [['Unique working time',combined.work,C.gr],['Away',combined.away,C.rd],[clock?.actualKnown?'Untracked working time':'Estimated untracked (weekday 08:00–'+workEnd+')',combined.untracked,C.yl],...(combined.unconfirmed?[['Needs review',combined.unconfirmed,C.or]]:[])].map(([label,n,color])=>h('div',{key:label},h('span',{style:{color:C.mu,fontSize:12}},label),h('strong',{style:{color,fontSize:20}},dur(n))))),
    h('div',{style:{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',margin:'8px 0'}},h('strong',{style:{color:C.gr}},'High-priority completion: '+highDone+'/'+high+(high?' ('+Math.round(highDone*100/high)+'%)':'')),h('span',{style:{color:C.mu}},'Concurrent activity time: '+dur(combined.concurrent)),duplicates.length>0&&h('button',{style:{...snapshotButtonStyle,color:C.yl},onClick:onOpenTimerLog},'Resolve duplicates ('+duplicates.length+')')),
    h('div',{className:'dps-wrapup-breakdown'},
      h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}},h('h3',{style:{margin:0,fontSize:15}},'Time breakdown'),unused>0&&h('button',{type:'button',style:snapshotButtonStyle,'aria-expanded':showUnused,onClick:()=>setShowUnused(v=>!v)},showUnused?'Hide unused timers':'Show '+unused+' unused timers')),
      h('div',{className:'dps-wrapup-timer-grid'},breakdown.filter(x=>showUnused||x.ms>0).map(x=>h('div',{key:x.k,className:'dps-wrapup-timer'},h('span',{style:{color:C.tx,fontSize:13,overflowWrap:'anywhere'}},x.label),h('div',{style:{height:8,background:C.bo,borderRadius:4}},h('div',{style:{height:'100%',width:(100*x.ms/max)+'%',background:x.color,borderRadius:4}})),h('strong',{style:{color:x.color,whiteSpace:'nowrap',fontSize:15,textAlign:'right'}},fmtMs(x.ms))))),
      h('div',{style:{fontSize:11,color:C.mu,marginTop:6}},'Category durations can overlap; unique working time counts each minute once.')),
    h('div',{className:'dps-wrapup-save'},
      h('div',null,saved?h('strong',{style:{color:C.gr}},'Summary saved'):h('span',{style:{color:C.mu}},'Summary not yet saved'),saved&&saveTime&&Number.isFinite(saveTime.getTime())&&h('div',{style:{color:C.mu,fontSize:12}},'Last saved at '+saveTime.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}))),
      h('button',{type:'button',onClick:e=>{flash(e);saveSummary();},style:{...snapshotButtonStyle,background:saved?C.gr+'22':C.or,color:saved?C.gr:'#fff',padding:'10px 14px',fontSize:13,fontWeight:'bold'}},saved?'☑ SAVED — Click to Overwrite':"💾 SAVE TODAY'S SUMMARY")),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2, marginBottom: 10 } },
        '\uD83D\uDCE4 EOD REPORT'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: '1 1 140px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'STYLE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4 } },
            [
              ['plain', 'Plain'],
              ['structured', 'Structured'],
              ['minimal', 'Minimal'],
            ].map(([v, l]) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: v,
                  onClick: () => setCopyStyle(v),
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '5px 0',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (copyStyle === v ? C.or : C.bo),
                    background: copyStyle === v ? C.or + '22' : C.ca,
                    color: copyStyle === v ? C.or : C.mu,
                    transition: 'all .12s',
                  },
                },
                l
              )
            )
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: '1 1 100px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 5 } },
            'PLATFORM'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 4 } },
            [
              ['email', 'Email'],
              ['teams', 'Teams'],
            ].map(([v, l]) =>
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: v,
                  onClick: () => setCopyPlatform(v),
                  style: {
                    flex: 1,
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '5px 0',
                    borderRadius: 4,
                    cursor: 'pointer',
                    border: '1px solid ' + (copyPlatform === v ? C.bl : C.bo),
                    background: copyPlatform === v ? C.bl + '22' : C.ca,
                    color: copyPlatform === v ? C.bl : C.mu,
                    transition: 'all .12s',
                  },
                },
                l
              )
            )
          )
        )
      ),
      React.createElement('textarea',{'aria-label':'EOD report preview',readOnly:true,value:generateCopy(),style:{boxSizing:'border-box',width:'100%',minHeight:180,maxHeight:360,resize:'vertical',background:C.bg,color:C.tx,border:'1px solid '+C.bo,borderRadius:6,padding:10,fontFamily:MO,fontSize:12,marginBottom:8}}),
    /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: (e) => {
            flash(e);
            doCopy();
          },
          style: {
            display: 'block',
            width: '100%',
            fontFamily: MO,
            fontSize: 12,
            padding: '10px',
            border: `1px solid ${copied ? C.gr : C.bo}`,
            borderRadius: 6,
            cursor: 'pointer',
            background: copied ? C.gr + '22' : C.ca,
            color: copied ? C.gr : C.tx,
            transition: 'all .3s',
          },
        },
        copied ? '✓ COPIED TO CLIPBOARD' : '↑ COPY EOD REPORT'
      )
    )
  );
}

// ── Section 14: Notes Tab ──
// Manages tagged planner notes. The planner supplies the daily records and saves changes through its
// normal storage path.

/**
 * NotesTab — personal free-form notes tab with persistent per-day entries.
 * Supports add, edit, delete, and pin operations on note cards.
 * @param {Object[]} notes - Array of note objects {id, text, pinned, ts}.
 * @param {Function} onUpdateNotes - Persist updated notes array.
 * @param {number} fontSize - Base font size in pixels for note content.
 */
function NotesTab({ notes = [], onUpdateNotes, fontSize, guardRef, onGuardSave }) {
  const PRESET_TAGS = ['Idea', 'Observation', 'FYI'];
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [editId, setEditId] = useState(null);
  const [editBody, setEditBody] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editCustom, setEditCustom] = useState('');
  const [filterTag, setFilterTag] = useState('');
  const [search, setSearch] = useState('');
  const activeTag = tag === 'custom' ? customTag.trim() : tag;
  const editActiveTag = editTag === 'custom' ? editCustom.trim() : editTag;
  const guardedId=useRef(null),guardRetry=useRef(false);
  const original=notes.find(n=>n.id===editId);
  const dirty=Boolean(guardRetry.current||body.trim()||editId&&(editBody!==original?.body||editActiveTag!==(original?.tag||'')));
  useLayoutEffect(()=>{
    if(!guardRef)return;
    guardRef.current={dirty,save:async()=>{
      if(editId&&!editBody.trim())return {ok:false,message:'Enter note text before saving.'};
      if(!body.trim()&&!editId)return {ok:true};
      const addition=body.trim()?{id:guardedId.current||(guardedId.current=nid()),body:body.trim(),tag:activeTag||'',createdAt:new Date().toISOString()}:null;
      guardRetry.current=true;
      const result=await onGuardSave(current=>{
        const next={...current};let matched=!editId;
        for(const [key,items] of Object.entries(current))if(key.startsWith('notes-')&&Array.isArray(items)){
          if(editId&&items.some(n=>n.id===editId)){matched=true;next[key]=items.map(n=>n.id===editId?{...n,body:editBody.trim(),tag:editActiveTag||''}:n);}
        }
        if(!matched)throw new Error('The note no longer exists. Your edit is retained.');
        if(addition&&!Object.entries(next).some(([key,items])=>key.startsWith('notes-')&&Array.isArray(items)&&items.some(n=>n.id===addition.id))){const key='notes-'+localISO();next[key]=[addition,...(next[key]||[])];}
        return next;
      });
      if(result.ok){guardRetry.current=false;guardedId.current=null;setBody('');setTag('');setCustomTag('');setEditId(null);}
      return result;
    }};
    return()=>{guardRef.current=null;};
  },[guardRef,dirty,body,editId,editBody,editActiveTag,activeTag,onGuardSave]);
  const addNote = () => {
    if (!body.trim()) return;
    const note = {
      id: nid(),
      body: body.trim(),
      tag: activeTag || '',
      createdAt: new Date().toISOString(),
    };
    onUpdateNotes([note, ...notes]);
    setBody('');
    setTag('');
    setCustomTag('');
  };
  const deleteNote = (id) => {
    const note=notes.find(n=>n.id===id);
    if (note && confirmPlannerDeletion('note',note.body)) onUpdateNotes(notes.filter(n=>n.id!==id));
  };
  const startEdit = (note) => {
    setEditId(note.id);
    setEditBody(note.body);
    const isPreset = PRESET_TAGS.includes(note.tag);
    setEditTag(isPreset ? note.tag : note.tag ? 'custom' : '');
    setEditCustom(isPreset ? '' : note.tag || '');
  };
  const commitEdit = (id) => {
    if (!editBody.trim()) return;
    onUpdateNotes(
      notes.map((n) => (n.id === id ? { ...n, body: editBody.trim(), tag: editActiveTag || '' } : n))
    );
    setEditId(null);
  };
  const allTags = [...new Set(notes.map((n) => n.tag).filter(Boolean))].sort();
  const filtered = notes
    .filter((n) => (filterTag ? n.tag === filterTag : true))
    .filter((n) =>
      search
        ? n.body.toLowerCase().includes(search.toLowerCase()) ||
          n.tag.toLowerCase().includes(search.toLowerCase())
        : true
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const tagColor = (t) => (t === 'Idea' ? C.yl : t === 'Observation' ? C.bl : t === 'FYI' ? C.gr : C.pu);
  const TagBadge = ({ t }) =>
    !t
      ? null
      : /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 9,
              padding: '1px 6px',
              borderRadius: 3,
              border: `1px solid ${tagColor(t)}55`,
              color: tagColor(t),
              background: tagColor(t) + '11',
              whiteSpace: 'nowrap',
            },
          },
          t
        );
  const TagPicker = ({ value, onSet, customVal, onCustom }) =>
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
      PRESET_TAGS.map((t) =>
        /*#__PURE__*/ React.createElement(
          'button',
          {
            key: t,
            onClick: () => onSet(value === t ? '' : t),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '3px 9px',
              borderRadius: 4,
              cursor: 'pointer',
              border: `1px solid ${value === t ? tagColor(t) : C.bo}`,
              background: value === t ? tagColor(t) + '22' : C.ca,
              color: value === t ? tagColor(t) : C.mu,
              transition: 'all .12s',
            },
          },
          t
        )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => onSet(value === 'custom' ? '' : 'custom'),
          style: {
            fontFamily: MO,
            fontSize: 11,
            padding: '3px 9px',
            borderRadius: 4,
            cursor: 'pointer',
            border: `1px solid ${value === 'custom' ? C.pu : C.bo}`,
            background: value === 'custom' ? C.pu + '22' : C.ca,
            color: value === 'custom' ? C.pu : C.mu,
            transition: 'all .12s',
          },
        },
        '+ Custom'
      ),
      value === 'custom' &&
        /*#__PURE__*/ React.createElement('input', {
          autoFocus: true,
          value: customVal,
          onChange: (e) => onCustom(e.target.value),
          placeholder: 'Tag name\u2026',
          style: {
            fontFamily: MO,
            fontSize: 11,
            background: C.ca,
            border: '1px solid ' + C.pu,
            borderRadius: 4,
            padding: '3px 8px',
            color: C.tx,
            outline: 'none',
            width: 100,
          },
        })
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'h2',
      { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: '0 0 6px' } },
      '\uD83D\uDCDD Notes'
    ),
    /*#__PURE__*/ React.createElement(
      'p',
      { style: { fontFamily: MO, fontSize: 13, color: C.mu, margin: '0 0 16px' } },
      'Day-agnostic observations, ideas, and FYIs. Sorted by newest first.'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          background: C.su,
          border: `1px solid ${C.bo}`,
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.or, letterSpacing: 2, marginBottom: 10 } },
        'NEW NOTE'
      ),
      /*#__PURE__*/ React.createElement(TagPicker, {
        value: tag,
        onSet: setTag,
        customVal: customTag,
        onCustom: setCustomTag,
      }),
      /*#__PURE__*/ React.createElement('textarea', {
        value: body,
        onChange: (e) => setBody(e.target.value),
        onKeyDown: (e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addNote();
        },
        placeholder: 'Type your note\u2026 Ctrl+Enter to save',
        rows: 3,
        style: {
          fontFamily: MO,
          fontSize: 13,
          color: C.tx,
          background: C.ca,
          border: `1px solid ${C.bo}`,
          borderRadius: 6,
          padding: '10px 12px',
          width: '100%',
          resize: 'vertical',
          outline: 'none',
          marginTop: 10,
          boxSizing: 'border-box',
          lineHeight: 1.5,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 8 } },
        /*#__PURE__*/ React.createElement(OBtn, { onClick: addNote, disabled: !body.trim() }, '+ Add Note')
      )
    ),
    notes.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' } },
        /*#__PURE__*/ React.createElement('input', {
          value: search,
          onChange: (e) => setSearch(e.target.value),
          placeholder: 'Search notes\u2026',
          style: {
            fontFamily: MO,
            fontSize: 12,
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '6px 10px',
            color: C.tx,
            outline: 'none',
            flex: '1 1 160px',
            minWidth: 0,
          },
        }),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => setFilterTag(''),
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '4px 9px',
                borderRadius: 4,
                cursor: 'pointer',
                border: '1px solid ' + (filterTag === '' ? C.or : C.bo),
                background: filterTag === '' ? C.or + '22' : C.ca,
                color: filterTag === '' ? C.or : C.mu,
              },
            },
            'All'
          ),
          allTags.map((t) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                key: t,
                onClick: () => setFilterTag(filterTag === t ? '' : t),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 9px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: `1px solid ${filterTag === t ? tagColor(t) : C.bo}`,
                  background: filterTag === t ? tagColor(t) + '22' : C.ca,
                  color: filterTag === t ? tagColor(t) : C.mu,
                },
              },
              t
            )
          )
        )
      ),
    filtered.length === 0
      ? /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: `1px dashed ${C.bo}`,
              borderRadius: 8,
              padding: '50px 20px',
              textAlign: 'center',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 32, marginBottom: 10 } },
            '\uD83D\uDCDD'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 13, color: C.mu } },
            notes.length === 0 ? 'No notes yet. Add one above.' : 'No notes match your filter.'
          )
        )
      : filtered.map((note) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: note.id,
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                padding: 14,
                marginBottom: 10,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                  marginBottom: 6,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  fmtDateTime(note.createdAt)
                ),
                note.tag && /*#__PURE__*/ React.createElement(TagBadge, { t: note.tag })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexShrink: 0 } },
                editId !== note.id &&
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => startEdit(note),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '2px 8px',
                        background: 'none',
                        border: '1px solid ' + C.bo,
                        borderRadius: 4,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '\u270E Edit'
                  ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => deleteNote(note.id),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      padding: '2px 8px',
                      background: 'none',
                      border: '1px solid ' + C.rd + '44',
                      borderRadius: 4,
                      color: C.rd,
                      cursor: 'pointer',
                    },
                  },
                  '\u2715'
                )
              )
            ),
            editId === note.id
              ? /*#__PURE__*/ React.createElement(
                  React.Fragment,
                  null,
                  /*#__PURE__*/ React.createElement(TagPicker, {
                    value: editTag,
                    onSet: setEditTag,
                    customVal: editCustom,
                    onCustom: setEditCustom,
                  }),
                  /*#__PURE__*/ React.createElement('textarea', {
                    autoFocus: true,
                    value: editBody,
                    onChange: (e) => setEditBody(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) commitEdit(note.id);
                      if (e.key === 'Escape') setEditId(null);
                    },
                    rows: 3,
                    style: {
                      fontFamily: MO,
                      fontSize: 13,
                      color: C.tx,
                      background: C.su,
                      border: '1px solid ' + C.or,
                      borderRadius: 6,
                      padding: '8px 10px',
                      width: '100%',
                      resize: 'vertical',
                      outline: 'none',
                      marginTop: 8,
                      boxSizing: 'border-box',
                      lineHeight: 1.5,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 6 } },
                    /*#__PURE__*/ React.createElement(Btn, { onClick: () => setEditId(null) }, 'Cancel'),
                    /*#__PURE__*/ React.createElement(OBtn, { onClick: () => commitEdit(note.id) }, 'Save')
                  )
                )
              : /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 13,
                      color: C.tx,
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                    },
                  },
                  note.body
                )
          )
        )
  );
}

