function statsIntervalMetrics(days,state,defs,sums) {
 const totals={work:0,away:0,concurrent:0,untracked:0,unconfirmed:0,covered:0,duplicates:0,clockDays:0,estimatedDays:0,net:0,expected:0,lunch:0,overtime:0,leaveTotals:{},clockTracked:0,clockUntracked:0,clockAway:0};
 const daily={};
 for(const d of days){
  const snapshot=sums[d.d]?.timerMetrics;
  const rows=state['timerLogs-'+d.d];
  const clock=workdayReconcile(state,defs,d.d);
  if(clock){for(const [k,v] of Object.entries(clock.leaveTotals))totals.leaveTotals[k]=(totals.leaveTotals[k]||0)+v;if(clock.actualKnown){totals.clockDays++;for(const k of ['net','expected','lunch','overtime'])totals[k]+=clock[k];totals.clockTracked+=clock.work;totals.clockUntracked+=clock.untracked;totals.clockAway+=clock.away;}}
  if(!snapshot&&!Array.isArray(rows)&&!clock?.actualKnown)continue;
  const r=clock?.actualKnown?clock:Array.isArray(rows)?timerRangeSummary(state,defs,d.d,d.d,snapshot?.workStart||'08:00',snapshot?.workEnd||'17:00'):snapshot;
  if(!clock?.actualKnown)totals.estimatedDays++;
  daily[d.d]=r;totals.covered++;
  for(const k of ['work','away','concurrent','untracked','unconfirmed'])totals[k]+=Number(r[k])||0;
  totals.duplicates+=Array.isArray(rows)?timerDuplicatePairs(rows).length:Number(r.duplicates)||0;
 }
 return {...totals,daily};
}
function buildStatsExport({days,series,intervals,taskMetrics,highDone,highTotal,rangeLabel}) {
 const hm=m=>fmtMs(Math.round(m*60000)),pct=(n,d)=>d?Math.round(100*n/d)+'%':'N/A';
 const totals=series.map(s=>({label:s.label,role:s.role,minutes:days.reduce((n,d)=>n+(Number(d[s.key])||0),0)})).filter(s=>s.minutes>0).sort((a,b)=>b.minutes-a.minutes);
 const training=totals.filter(s=>['training','newHire','live','development'].includes(s.role)).reduce((n,s)=>n+s.minutes,0);
 const support=totals.filter(s=>['tsSupport','pull'].includes(s.role)).reduce((n,s)=>n+s.minutes,0);
 const L=['# DPS statistics review','Selected range: '+rangeLabel,'Saved summary or workday dates: '+days.length,'','## Task outcomes','Completion: '+taskMetrics.totalComp+'/'+taskMetrics.totalTasks+' ('+pct(taskMetrics.totalComp,taskMetrics.totalTasks)+')','High priority: '+highDone+'/'+highTotal+' ('+pct(highDone,highTotal)+')','Carried task appearances: '+taskMetrics.totalCarried+' ('+pct(taskMetrics.totalCarried,taskMetrics.totalTasks)+')','','## Time allocation (category totals, may overlap)',...totals.map(s=>'- '+String(s.label).replace(/[\r\n]/g,' ')+': '+hm(s.minutes)),'Training / development categories: '+hm(training),'Operational support / call pulling categories: '+hm(support),'Only recognized timer roles are grouped; other categories remain separate.','','## Interval-based metrics','Coverage: '+intervals.covered+'/'+days.length+' saved days with interval data or a saved interval summary.'];
 if(intervals.covered)L.push('Unique working time: '+hm(intervals.work),'Away: '+hm(intervals.away),'Concurrent activity time: '+hm(intervals.concurrent),'Untracked time (clocked days plus legacy estimates): '+hm(intervals.untracked),'Unconfirmed: '+hm(intervals.unconfirmed),'Suspected duplicate pairs: '+intervals.duplicates);
 if(intervals.clockDays){L.push('','## Actual workday clock','Clocked / confirmed leave days: '+intervals.clockDays,'Net clocked: '+hm(intervals.net),'Expected net: '+hm(intervals.expected),'Unpaid lunch: '+hm(intervals.lunch),'Tracked work within punches: '+hm(intervals.clockTracked),'Untracked within punches: '+hm(intervals.clockUntracked),'Away / paid personal: '+hm(intervals.clockAway),'Outside scheduled shift (informational): '+hm(intervals.overtime));}
 if(intervals.leaveTotals)L.push('Confirmed leave usage: '+(Object.entries(intervals.leaveTotals).map(([k,v])=>k+': '+hm(v)).join(' · ')||'None'));
 if(intervals.estimatedDays)L.push('Historical estimated days: '+intervals.estimatedDays);
 L.push('Missing interval data is not treated as zero. Untracked time is an estimate, not a productivity judgment. Category totals may contain duplicates or concurrent activity.','','## Daily trend','Date | Completed / total | High priority | Unique working time','--- | --- | --- | ---');
 for(const d of days){const h=d._comp.filter(t=>t.priority==='High').length,ht=h+d._undo.filter(t=>t.priority==='High').length;L.push(d.d+' | '+d.comp+'/'+d.total+' | '+h+'/'+ht+' | '+(intervals.daily[d.d]?hm(intervals.daily[d.d].work):'Unavailable'));}
 L.push('','## Analysis request','Evaluate strengths, improvement opportunities, trends, high-priority completion, carryover, and time allocation. Consider my transition from Technical Support Trainer toward company-wide onboarding: current focus is evaluating and improving Tech Support training before expanding across departments. Distinguish evidence from assumptions; do not treat concurrency or untracked time as poor performance. Recommend practical next steps and identify missing data.');
 return L.join('\n');
}

/** Keeps actual clock coverage and legacy estimates explicit in the display; never changes saved facts. */
function statsOverviewModel(intervals,taskMetrics,highDone,highTotal,dayCount) {
 const actual=intervals.clockDays>0,legacy=intervals.estimatedDays>0,covered=intervals.covered>0;
 const actualValue=key=>actual?(Number(intervals[key])||0):null;
 const activityValue=key=>covered?(Number(intervals[key])||0):null;
 return {
  recordedDays:dayCount,taskDays:taskMetrics.taskDays,clockDays:intervals.clockDays,estimatedDays:intervals.estimatedDays,coveredDays:intervals.covered,missingDays:Math.max(0,dayCount-intervals.covered),
  highPct:highTotal?Math.round(100*highDone/highTotal):null,highDone,highTotal,
  task:taskMetrics,actual,legacy,covered,
  expected:actualValue('expected'),net:actualValue('net'),lunch:actualValue('lunch'),outside:actualValue('overtime'),clockUntracked:actualValue('clockUntracked'),clockTracked:actualValue('clockTracked'),clockAway:actualValue('clockAway'),
  unique:activityValue('work'),concurrent:activityValue('concurrent'),away:activityValue('away'),combinedUntracked:activityValue('untracked'),
  legacyUntracked:legacy?Math.max(0,(Number(intervals.untracked)||0)-(Number(intervals.clockUntracked)||0)):null,
  leave: Object.entries(intervals.leaveTotals||{})
 };
}
function StatsOverview({model}) {
 const h=React.createElement,m=model,t=m.task;
 const hm=v=>v==null?'—':fmtMs(Math.round(v*60000)),pct=v=>v==null?'—':v+'%',num=v=>v==null?'—':String(v);
 const completionColor=v=>v==null?C.mu:v>=75?C.gr:v>=50?C.yl:C.rd;
 const carryColor=t.carryRate==null?C.mu:t.carryRate>40?C.rd:t.carryRate>20?C.yl:C.gr;
 const metric=(id,label,value,color,sub,progress)=>h('div',{key:id,className:'dps-stats-metric','data-metric':id},h('div',{className:'dps-stats-metric-label'},label),h('strong',{className:'dps-stats-metric-value',style:{color}},value),sub&&h('div',{className:'dps-stats-sub'},sub),progress!=null&&h('div',{className:'dps-stats-progress',role:'progressbar','aria-label':label,'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':progress},h('span',{style:{width:Math.max(0,Math.min(100,progress))+'%',background:color}})));
 const row=(id,label,value,color)=>h('div',{key:id,className:'dps-stats-detail-row','data-metric':id},h('span',null,label),h('strong',{style:{color:color||C.tx}},value));
 const panel=(id,title,description,primary,details,footer)=>h('section',{className:'dps-stats-panel','aria-label':title,'data-section':id},h('h3',null,title),h('p',{className:'dps-stats-panel-desc'},description),h('div',{className:'dps-stats-primary'},primary),h('div',{className:'dps-stats-details'},details),footer);
 const leaveLabel=k=>({'pto':'PTO / Vacation','holiday':'Holiday','sick':'Sick leave','day-off':'Day off','paid-personal':'Paid personal','unpaid-personal':'Unpaid personal'})[k]||k;
 return h('div',{className:'dps-stats-overview','aria-label':'Statistics overview'},
  h('div',{className:'dps-stats-coverage'},
   h('span',null,h('strong',null,m.recordedDays),' recorded days'),
   h('span',null,h('strong',null,m.taskDays),' task days'),
   h('span',{style:{color:C.te}},h('strong',null,m.clockDays),' actual / confirmed leave'),
   h('span',{style:{color:C.yl}},h('strong',null,m.estimatedDays),' legacy estimated'),
   m.missingDays>0&&h('span',null,h('strong',null,m.missingDays),' without interval data')),
  h('div',{className:'dps-stats-overview-grid'},
   panel('tasks','Task performance','Saved task appearances, excluding deferred tasks.',
    [metric('completion','Overall completion',pct(t.avgPct),completionColor(t.avgPct),t.totalTasks?t.totalComp+' of '+t.totalTasks+' completed':'No saved tasks',t.avgPct),metric('high-priority','High-priority completion',pct(m.highPct),completionColor(m.highPct),m.highTotal?m.highDone+' of '+m.highTotal+' completed':'No high-priority tasks',m.highPct)],
    [row('carry','Carry rate',pct(t.carryRate),carryColor),row('avg-tasks','Avg tasks / active day',num(t.avgTasks),C.bl),row('best-streak','Best streak ≥80%',t.taskDays?num(t.bestStreak)+' days':'—'),row('latest-streak','Latest streak ≥80%',t.taskDays?num(t.curStreak)+' days':'—')],
    h('p',{className:'dps-stats-panel-foot'},t.totalCarried+' carried appearances (not unique tasks). Weekday gaps reset streaks.')),
   panel('clock','Actual workday hours',m.actual?m.clockDays+' measured / confirmed leave days; no legacy estimates.':'No measured or confirmed leave days in this range.',
    [metric('net-clocked','Net clocked',hm(m.net),C.gr,'Excludes unpaid lunch'),metric('expected-net','Expected net',hm(m.expected),C.bl,'After planned leave')],
    [row('tracked-clock','Tracked within punches',hm(m.clockTracked),C.gr),row('untracked-clock','Untracked within punches',hm(m.clockUntracked),C.yl),row('clock-away','Away / paid personal',hm(m.clockAway)),row('lunch','Unpaid lunch',hm(m.lunch)),row('outside-shift','Outside scheduled shift',hm(m.outside))],
    h('div',{className:'dps-stats-panel-foot','data-metric':'confirmed-leave'},h('strong',null,'Confirmed leave: '),m.leave.length?m.leave.map(([k,v])=>h('span',{key:k,className:'dps-stats-leave'},leaveLabel(k)+' '+hm(v))):'None recorded')),
   panel('activity','Activity tracking',m.covered?m.coveredDays+'/'+m.recordedDays+' recorded days with intervals'+(m.legacy?' · includes legacy estimates.':'.'):'No interval records or summaries in this range.',
    [metric('unique','Unique working time',hm(m.unique),C.te,'Each minute counted once'),metric('concurrent','Concurrent activity',hm(m.concurrent),C.pu,'Multiple categories at once')],
    [row('activity-away','Away (all covered days)',hm(m.away)),row('untracked-legacy','Estimated untracked (legacy only)',hm(m.legacyUntracked),C.yl),row('untracked-combined','Untracked (actual + legacy)',hm(m.combinedUntracked),C.yl)],
    h('p',{className:'dps-stats-panel-foot'},'Untracked time is not a performance judgment. Missing data is not counted as zero.'))));
}

// ── Section 15: Stats Tab ──
// Summarizes saved day history for completion, timer totals, streaks, and task carry-forward.

/** Finds the first calendar day of a Stats preset, including today in the count. */
function statsRangeStart(today, days) {
  const start = new Date(today + 'T12:00:00');
  start.setDate(start.getDate() - (days - 1));
  return localISO(start);
}

/** Limits Stats to historical summaries in the chosen window without changing the saved data. */
function statsHistoryDays(idx, today, range, customFrom, customTo) {
  const past = [...new Set(idx)].filter((day) => isPlannerDate(day) && day <= today).sort();
  if (range === 'all') return past;
  if (range === 'custom') {
    if (!isPlannerDate(customFrom) || !isPlannerDate(customTo)) return [];
    return past.filter((day) => day >= customFrom && day <= customTo);
  }
  const start = statsRangeStart(today, Number(range));
  return past.filter((day) => day >= start);
}

/** Metrics are based on saved task appearances; no-task days have no completion percentage. */
function statsTaskMetrics(days, nonworking = []) {
  const active = days.filter(d => d.total > 0);
  const totalTasks = active.reduce((sum,d)=>sum+d.total,0);
  const totalComp = active.reduce((sum,d)=>sum+d.comp,0);
  const totalCarried = active.reduce((sum,d)=>sum+[...d._comp,...d._undo].filter(t=>t.carried).length,0);
  let bestStreak=0, curStreak=0, prior=null;
  for (const d of active) {
    if (prior) {
      const next = new Date(prior+'T12:00:00');
      next.setDate(next.getDate()+1);
      while (localISO(next)<d.d) {
        const weekday=next.getDay();
        if (weekday!==0 && weekday!==6 && !nonworking.includes(localISO(next))) {curStreak=0;break;}
        next.setDate(next.getDate()+1);
      }
    }
    curStreak = d.comp * 100 >= 80 * d.total ? curStreak + 1 : 0;
    bestStreak=Math.max(bestStreak,curStreak);
    prior=d.d;
  }
  return { totalTasks,totalComp,totalCarried,bestStreak,curStreak,taskDays:active.length,
    avgPct:totalTasks?Math.round(totalComp*100/totalTasks):null,
    avgTasks:active.length?Math.round(totalTasks/active.length):null,
    carryRate:totalTasks?Math.round(totalCarried*100/totalTasks):null };
}

/** Gives the timer chart and totals one list of current timers and retired timers with recorded time. */
function statsTimerSeries(summaries, defs, today) {
  const builtins = [
    { id: 'training', key: 'training', label: 'Training', color: C.pu },
    { id: 'watching', key: 'watching', label: 'Watching', color: C.bl },
    { id: 'pull', key: 'pulling', label: 'Pull Calls', color: C.yl },
    { id: 'away', key: 'away', label: 'Away', color: C.rd },
  ];
  const isCurrent = (def) => !def.retiredDate || def.retiredDate > today;
  const saved = new Map();
  for (const totals of summaries) {
    for (const [id, record] of Object.entries(totals.custom || {})) {
      if (record?.ms > 0) saved.set(id, record);
    }
  }
  const custom = new Map(defs.filter((def) => !BUILTIN_TIMER_IDS[def.id] && (isCurrent(def) || saved.has(def.id)))
    .map((def) => [def.id, { key: 'c_' + def.id, label: def.label, color: timerDefColor(def) }]));
  for (const [id, record] of saved) {
    if (!custom.has(id)) custom.set(id, { key: 'c_' + id, label: record.label || id, color: record.color || C.mu });
  }
  return builtins.filter(({ id, key }) => {
    const def = defs.find((item) => item.id === id);
    return !def || isCurrent(def) || summaries.some((totals) => totals[key] > 0);
  }).map((timer) => ({ ...timer, label: timerDisplayLabel(defs, timer.id, timer.label),color:defs.find(d=>d.id===timer.id)?timerDefColor(defs.find(d=>d.id===timer.id)):timer.color }))
    .concat([...custom.values()]);
}

/**
 * StatsTab charts saved task completion and timer usage through the current local day.
 * @param {Object} sums - Daily summaries keyed by date.
 * @param {string[]} idx - Dates with a saved daily summary.
 * @param {string} today - Current local date, independent of the work day being viewed.
 * @param {boolean} isMobile - Mobile layout mode flag.
 */
function StatsTab({ sums, idx, today, referenceDate=today, isMobile, fontScale = 1, timerDefs = [], plannerState={} }) {
  const anchor=referenceDate<=today?referenceDate:today;
  const [range, setRange] = useState('7');
  const [soloTimer, setSoloTimer] = useState(null);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const fmtMin = (m) => {
    const h = Math.floor(m / 60);
    return h > 0 ? h + 'h ' + (m % 60) + 'm' : (m % 60) + 'm';
  };
  const completionIndex=React.useMemo(()=>plannerCompletionRows(plannerState),[plannerState]);
  const filtered = statsHistoryDays([...idx,...completionIndex.map(r=>r.date).filter(Boolean),...Object.keys(plannerState).filter(k=>/^workday-\d{4}-\d{2}-\d{2}$/.test(k)).map(k=>k.slice(8))], range==='all'||range==='custom'?today:anchor, range, customFrom, customTo);
  const getActiveTasks = (s) => {
    const deferredIds = new Set(Object.keys((s.snapshot || {}).deferred || {}).map(String));
    if (!deferredIds.size) return { comp: s.completed || [], undo: s.undone || [] };
    return {
      comp: (s.completed || []).filter((t) => !deferredIds.has(String(t.id))),
      undo: (s.undone || []).filter((t) => !deferredIds.has(String(t.id))),
    };
  };
  const fullDaysOff=filtered.filter(d=>plannerState['workday-'+d]&&workdayNonworking(plannerState,d)&&!(workdayReconcile(plannerState,timerDefs,d)?.net>0));
  const dayData = filtered.map((d) => {
    const s = sums[d] || {};
    const saved=getActiveTasks(s);
    const comp=completionIndex.filter(row=>row.date===d).map(row=>row.item);
    const undo=fullDaysOff.includes(d)?[]:saved.undo;
    // Saved summaries retain their original historical records; dated outcomes follow current native records.
    const total = comp.length + undo.length;
    const pct = total > 0 ? Math.round((comp.length / total) * 100) : null;
    const tt = s.timerTotals || (()=>{const raw=plannerState['timerLogs-'+d]||[],total=def=>raw.filter(r=>r.type===def.logType).reduce((n,r)=>n+(Number.isFinite(r.elapsedMs)?r.elapsedMs:(Number(r.duration)||0)*60000),0);const custom={};for(const def of timerDefs)if(!BUILTIN_TIMER_IDS[def.id])custom[def.id]={ms:total(def),label:def.label,color:timerDefColor(def)};return {training:total({logType:'Training'}),away:total({logType:'Away'}),watching:total({logType:'Watching'}),pulling:total({logType:'Pull Calls'}),custom};})();
    const cu = tt.custom || {};
    const customMin = {};
    Object.keys(cu).forEach((id) => {
      customMin['c_' + id] = Math.round((cu[id].ms || 0) / 60000);
    });
    const date = new Date(d + 'T12:00:00');
    return {
      d,
      pct,
      comp: comp.length,
      undo: undo.length,
      total,
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      dow: date.toLocaleDateString('en-US', { weekday: 'short' }),
      training: Math.round((tt.training || 0) / 60000),
      watching: Math.round((tt.watching || 0) / 60000),
      away: Math.round((tt.away || 0) / 60000),
      pulling: Math.round((tt.pulling || 0) / 60000),
      _comp: comp,
      _undo: undo,
      ...customMin,
    };
  });
  const taskMetrics=statsTaskMetrics(dayData,fullDaysOff);
  const timerSeries = statsTimerSeries(filtered.map((day) => sums[day]?.timerTotals || {}), timerDefs, today);
  const intervals=statsIntervalMetrics(dayData,plannerState,timerDefs,sums);
  const seriesWithRole=timerSeries.map(t=>({...t,role:t.key==='training'?'training':t.key==='pulling'?'pull':timerDefs.find(d=>'c_'+d.id===t.key)?.role}));
  const [exportStatus,setExportStatus]=useState('');
  const exportText=()=>buildStatsExport({days:dayData,series:seriesWithRole,intervals,taskMetrics,highDone:priComp.High,highTotal:priComp.High+priUndo.High,rangeLabel:range==='custom'?customFrom+' – '+customTo:range==='all'?'All saved days': 'Last '+range+' days through '+anchor});
  const copyStats=async()=>{const ok=await clipboardWriteOrSelect(exportText());setExportStatus(ok?'Copied. Paste into ChatGPT after reviewing timer labels.':'Manual copy available.');};
  const downloadStats=()=>{const url=URL.createObjectURL(new Blob([exportText()],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='DPS-Stats-'+today+'.md';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const visibleSoloTimer = timerSeries.some(({ key }) => key === soloTimer) ? soloTimer : null;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dowMap = {};
  dayData.forEach((d) => {
    if (d.pct == null) return;
    if (!dowMap[d.dow]) dowMap[d.dow] = [];
    dowMap[d.dow].push(d.pct);
  });
  const dowData = DAYS.map((dow) => ({
    dow,
    count: (dowMap[dow] || {}).length || 0,
    avg: (dowMap[dow] || {}).length
      ? Math.round(dowMap[dow].reduce((a, b) => a + b, 0) / dowMap[dow].length)
      : null,
  })).filter((d) => d.avg !== null);
  const priComp = { High: 0, Medium: 0, Low: 0, None: 0 },
    priUndo = { High: 0, Medium: 0, Low: 0, None: 0 };
  dayData.forEach((d) => {
    d._comp.forEach((t) => {
      const k = t.priority || 'None';
      priComp[k] = (priComp[k] || 0) + 1;
    });
    d._undo.forEach((t) => {
      const k = t.priority || 'None';
      priUndo[k] = (priUndo[k] || 0) + 1;
    });
  });
  const priData = ['High', 'Medium', 'Low', 'None']
    .map((p) => ({
      name: p,
      completed: priComp[p] || 0,
      undone: priUndo[p] || 0,
      color: p === 'High' ? C.rd : p === 'Medium' ? C.yl : p === 'Low' ? C.gr : C.mu,
    }))
    .filter((p) => p.completed + p.undone > 0);
  const tagMap = Object.create(null);
  dayData.forEach((d) => {
    [...d._comp, ...d._undo].forEach((t) => {
      const prefix = plannerTaskTag(t.text);
      if (prefix) {
        const tag = prefix.slice(0,-1).trim();
        tagMap[tag] = (tagMap[tag] || 0) + 1;
      }
    });
  });
  const tagData = Object.entries(tagMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, count]) => ({ tag, count }));
  const tick = { fontFamily: MO, fontSize: 9 * fontScale, fill: C.mu };
  const chartMargin = (right = 8, left = 0) => ({ top: 4 * fontScale, right: right * fontScale, left: left * fontScale, bottom: 0 });
  // Recharts compares browser pointer coordinates with unzoomed chart dimensions.
  // Cancel the parent zoom and size each chart in the same pixels as the pointer.
  const chartArea = (height, chart) => React.createElement('div', { style: { zoom: 1 / fontScale } },
    React.createElement(ResponsiveContainer, { width: '100%', height: Math.round(height * fontScale) }, chart));
  const ttCfg = {
    wrapperStyle: { pointerEvents: 'none' },
    contentStyle: { background: C.su, border: '1px solid ' + C.bo, fontFamily: MO, fontSize: 11 * fontScale },
    labelStyle: { color: C.tx },
    itemStyle: { color: C.tx },
  };
  const cols = isMobile ? '1fr' : '1fr 1fr';
  const SHead = ({ title }) =>
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          fontFamily: MO,
          fontSize: 10,
          color: C.or,
          letterSpacing: 2,
          marginBottom: 12,
          paddingBottom: 6,
          borderBottom: '1px solid ' + C.bo,
        },
      },
      title
    );
  return /*#__PURE__*/ React.createElement(
    'div',
    {className:'dps-stats-page'},
    /*#__PURE__*/ React.createElement(
      'div',
      {
        className:'dps-stats-toolbar',style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
          flexWrap: 'wrap',
          gap: 10,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'h2',
          { style: { fontFamily: MO, fontSize: 20, color: C.tx, margin: 0 } },
          'Statistics'
        ),React.createElement('div',{className:'dps-stats-range-label'},range==='custom'?((customFrom||'—')+' – '+(customTo||'—')):range==='all'?'All saved dates':statsRangeStart(anchor,Number(range))+' – '+anchor)
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              if (!showCustom && !customFrom && !customTo) {
                setCustomFrom(statsRangeStart(anchor, 7));
                setCustomTo(anchor);
              }
              setRange('custom');
              setShowCustom(function (p) {
                return !p;
              });
            },
            'aria-pressed': range === 'custom',
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '7px 12px',
              borderRadius: 20,
              cursor: 'pointer',
              border: 'none',
              background: range === 'custom' ? C.te : C.ca,
              color: range === 'custom' ? '#fff' : '#c3c8d9',
              transition: 'all .15s',
            },
          },
          'Custom'
        ),
        [
          ['7', '7d'],
          ['30', '30d'],
          ['90', '90d'],
          ['365','365d'],
          ['all', 'All'],
        ].map(function (pair) {
          var v = pair[0];
          var l = pair[1];
          return /*#__PURE__*/ React.createElement(
            'button',
            {
              key: v,
              'aria-pressed': range === v,
              onClick: function () {
                setRange(v);
                setShowCustom(false);
              },
              style: {
                fontFamily: MO,
                fontSize: 12,
                padding: '7px 12px',
                borderRadius: 20,
                cursor: 'pointer',
                border: 'none',
                background: range === v ? C.or : C.ca,
                color: range === v ? '#fff' : '#c3c8d9',
                transition: 'all .15s',
              },
            },
            l
          );
        })
      )
    ),
    showCustom &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          'FROM'
        ),
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          'aria-label': 'Stats from date',
          max: today,
          value: customFrom,
          onChange: function (e) {
            setCustomFrom(e.target.value);
          },
          style: {
            fontFamily: MO,
            fontSize: 12,
            background: C.ca,
            color: C.tx,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '4px 8px',
            colorScheme: 'dark',
          },
        }),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          'TO'
        ),
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          'aria-label': 'Stats through date',
          max: today,
          value: customTo,
          onChange: function (e) {
            setCustomTo(e.target.value);
          },
          style: {
            fontFamily: MO,
            fontSize: 12,
            background: C.ca,
            color: C.tx,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '4px 8px',
            colorScheme: 'dark',
          },
        })
      ),

    filtered.length>0&&React.createElement('div',{className:'dps-stats-export'},React.createElement('strong',null,'Export for ChatGPT'),React.createElement(Btn,{onClick:copyStats},'Copy for ChatGPT'),React.createElement(Btn,{onClick:downloadStats},'Download Markdown'),React.createElement('span',{className:'dps-stats-export-note'},'Selected range only; timer labels included. No task titles, trainee names or observation details. Nothing sent automatically.'),exportStatus&&React.createElement('span',{role:'status',className:'dps-stats-export-status'},exportStatus)),
    !filtered.length ? React.createElement('div', {
      style: { textAlign: 'center', padding: '32px 0', fontFamily: MO, color: C.mu, fontSize: 14 },
    }, 'No saved daily summaries in this range.') : React.createElement(React.Fragment, null,
    React.createElement(StatsOverview,{model:statsOverviewModel(intervals,taskMetrics,priComp.High,priComp.High+priUndo.High,filtered.length)}),
        React.createElement('section',{className:'dps-growth-card',style:{margin:'14px 0'}},React.createElement('h3',null,'Time accountability trends'),React.createElement('p',{style:{color:C.mu}},'Measured paid working time only. Baseline '+growthTarget(plannerState)+'%; not a performance grade.'),...[[7,'Last 7 calendar days'],[30,'Last 30 calendar days']].map(([n,label])=>{const rows=Array.from({length:n},(_,i)=>growthAccountability(plannerState,timerDefs,payPeriodAdd(anchor,-i),Date.now())).filter(m=>m.known);const net=rows.reduce((a,m)=>a+m.net,0),accounted=rows.reduce((a,m)=>a+m.work+m.away,0);return React.createElement('div',{key:n,style:{padding:6}},label+': '+(net>0?Math.round(100*accounted/net)+'% · '+rows.length+' measured days':'No measured paid time'));})),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'grid', gridTemplateColumns: cols, gap: 16, marginBottom: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
        /*#__PURE__*/ React.createElement(SHead, { title: 'COMPLETION TREND' }),
        chartArea(180,
          /*#__PURE__*/ React.createElement(
            LineChart,
            { data: dayData, margin: chartMargin() },
            /*#__PURE__*/ React.createElement(CartesianGrid, { strokeDasharray: '3 3', stroke: C.bo }),
            /*#__PURE__*/ React.createElement(XAxis, {
              dataKey: 'label',
              tick,
              padding: { left: 16 * fontScale, right: 16 * fontScale },
              interval: 'preserveStartEnd',
            }),
            /*#__PURE__*/ React.createElement(YAxis, {
              domain: [0, 100],
              tick,
              tickFormatter: function (v) {
                return v + '%';
              },
              width: Math.round(32 * fontScale),
            }),
            /*#__PURE__*/ React.createElement(
              Tooltip,
              _extends({}, ttCfg, {
                formatter: function (v) {
                  return [v + '%', 'Completion'];
                },
              })
            ),
            /*#__PURE__*/ React.createElement(Line, {
              type: 'monotone',
              dataKey: 'pct',
              stroke: C.or,
              strokeWidth: 2 * fontScale,
              dot: false,
              activeDot: { r: 4 * fontScale, fill: C.or },
            })
          ))
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
        /*#__PURE__*/ React.createElement(SHead, { title: 'BY DAY OF WEEK' }),
        chartArea(180,
          /*#__PURE__*/ React.createElement(
            BarChart,
            { data: dowData, margin: chartMargin() },
            /*#__PURE__*/ React.createElement(CartesianGrid, { strokeDasharray: '3 3', stroke: C.bo }),
            /*#__PURE__*/ React.createElement(XAxis, {
              dataKey: 'dow',
              tick,
            }),
            /*#__PURE__*/ React.createElement(YAxis, {
              domain: [0, 100],
              tick,
              tickFormatter: function (v) {
                return v + '%';
              },
              width: Math.round(32 * fontScale),
            }),
            /*#__PURE__*/ React.createElement(
              Tooltip,
              _extends({}, ttCfg, {
                formatter: function (v, _, p) {
                  return [v + '%', 'Avg (' + p.payload.count + ' days)'];
                },
              })
            ),
            /*#__PURE__*/ React.createElement(
              Bar,
              { dataKey: 'avg', radius: [3 * fontScale, 3 * fontScale, 0, 0] },
              dowData.map(function (d, i) {
                return /*#__PURE__*/ React.createElement(Cell, {
                  key: i,
                  fill: d.avg >= 75 ? C.gr : d.avg >= 50 ? C.yl : C.rd,
                });
              })
            )
          ))
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'grid', gridTemplateColumns: cols, gap: 16, marginBottom: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
        /*#__PURE__*/ React.createElement(SHead, { title: 'DAILY TIMER BREAKDOWN (CATEGORY MINUTES MAY OVERLAP)' }),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 } },
          timerSeries.map(function (t) {
              var active = visibleSoloTimer === null || visibleSoloTimer === t.key;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: t.key,
                  onClick: function () {
                    setSoloTimer(function (p) {
                      return p === t.key ? null : t.key;
                    });
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 10px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    border: '1px solid ' + (active ? t.color : C.bo),
                    background: active ? t.color + '22' : C.bg,
                    color: active ? t.color : C.mu,
                    transition: 'all .15s',
                  },
                },
                t.label
              );
            })
        ),
        chartArea(180,
          /*#__PURE__*/ React.createElement(
            BarChart,
            { data: dayData, margin: chartMargin() },
            /*#__PURE__*/ React.createElement(CartesianGrid, { strokeDasharray: '3 3', stroke: C.bo }),
            /*#__PURE__*/ React.createElement(XAxis, {
              dataKey: 'label',
              tick,
              interval: 'preserveStartEnd',
            }),
            /*#__PURE__*/ React.createElement(YAxis, {
              tick,
              width: Math.round(32 * fontScale),
            }),
            /*#__PURE__*/ React.createElement(
              Tooltip,
              _extends({}, ttCfg, {
                formatter: function (v, n) {
                  return [v + 'm', n.charAt(0).toUpperCase() + n.slice(1)];
                },
              })
            ),
            timerSeries.filter(({ key }) => !visibleSoloTimer || visibleSoloTimer === key)
              .map(({ key, color, label }) => React.createElement(Bar, {
                key, dataKey: key, stackId: 'a', fill: color, name: label,
                ...(key === 'away' && { radius: [3 * fontScale, 3 * fontScale, 0, 0] }),
              }))
          ))
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
        /*#__PURE__*/ React.createElement(SHead, { title: 'PRIORITY BREAKDOWN' }),
        chartArea(180,
          /*#__PURE__*/ React.createElement(
            BarChart,
            { data: priData, layout: 'vertical', margin: chartMargin(8, 10) },
            /*#__PURE__*/ React.createElement(CartesianGrid, { strokeDasharray: '3 3', stroke: C.bo }),
            /*#__PURE__*/ React.createElement(XAxis, {
              type: 'number',
              tick,
            }),
            /*#__PURE__*/ React.createElement(YAxis, {
              dataKey: 'name',
              type: 'category',
              tick,
              width: Math.round(48 * fontScale),
            }),
            /*#__PURE__*/ React.createElement(Tooltip, ttCfg),
            /*#__PURE__*/ React.createElement(Legend, { wrapperStyle: { fontFamily: MO, fontSize: 10 * fontScale } }),
            /*#__PURE__*/ React.createElement(
              Bar,
              { dataKey: 'completed', stackId: 'a', name: 'Completed' },
              priData.map((d, i) => /*#__PURE__*/ React.createElement(Cell, { key: i, fill: d.color }))
            ),
            /*#__PURE__*/ React.createElement(Bar, {
              dataKey: 'undone',
              stackId: 'a',
              fill: C.bo,
              name: 'Left Undone',
              radius: [0, 3 * fontScale, 3 * fontScale, 0],
            })
          ))
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'grid', gridTemplateColumns: cols, gap: 16, marginBottom: 16 } },
      tagData.length > 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
          /*#__PURE__*/ React.createElement(SHead, { title: 'TOP TASK LABELS' }),
          chartArea(200,
            /*#__PURE__*/ React.createElement(
              BarChart,
              { data: tagData, layout: 'vertical', margin: chartMargin(16, 8) },
              /*#__PURE__*/ React.createElement(CartesianGrid, { strokeDasharray: '3 3', stroke: C.bo }),
              /*#__PURE__*/ React.createElement(XAxis, {
                type: 'number',
                tick,
              }),
              /*#__PURE__*/ React.createElement(YAxis, {
                dataKey: 'tag',
                type: 'category',
                tick,
                width: Math.round(110 * fontScale),
              }),
              /*#__PURE__*/ React.createElement(
                Tooltip,
                _extends({}, ttCfg, { formatter: (v) => [v, 'Tasks'] })
              ),
              /*#__PURE__*/ React.createElement(Bar, { dataKey: 'count', fill: C.or, radius: [0, 3 * fontScale, 3 * fontScale, 0] })
            ))
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 8, padding: 16 } },
        /*#__PURE__*/ React.createElement(SHead, { title: 'TIMER TOTALS' }),
        timerSeries.map(({ key, label, color }) => {
          const total = dayData.reduce((sum, day) => sum + (day[key] || 0), 0);
          return { key, label: 'Total ' + label, color, val: fmtMin(total), avg: fmtMin(Math.round(total / filtered.length)) };
        })
          .map((x) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: x.key,
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 0',
                  borderBottom: '1px solid ' + C.bo,
                  flexWrap: 'wrap',
                  gap: 4,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx } },
                x.label
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { textAlign: 'right' } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: x.color } },
                  x.val
                ),
                filtered.length > 1 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                    '~',
                    x.avg,
                    '/day'
                  )
              )
            )
          )
      )
    ))
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
// ── Note merge helper (union-by-ID, highest updatedAt wins) ──────────────────
