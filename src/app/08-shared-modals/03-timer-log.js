
// Exact displayed intervals only; concurrent distinct manual activities are not presumed duplicates.
function timerDuplicatePairs(rows) {
 const out=[];
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];
  if(a.id==null||b.id==null||a.id===b.id||!a.startTime||!a.endTime||!(Number(a.duration)>0)||a.startTime!==b.startTime||a.endTime!==b.endTime||Number(a.duration)!==Number(b.duration))continue;
  if(a.type!==b.type&&a.source!=='dept'&&b.source!=='dept')continue;
  const signature=JSON.stringify([a,b].map(r=>[String(r.id),r.type,r.startTime,r.endTime,Number(r.duration),r.source||'']).sort((x,y)=>x[0].localeCompare(y[0])));
  if([a,b].some(r=>Array.isArray(r.reviewedDuplicates)&&r.reviewedDuplicates.includes(signature)))continue;
  out.push({a,b,signature});
 }
 return out;
}
function resolveTimerDuplicate(rows,signature,action) {
 const pair=timerDuplicatePairs(rows).find(p=>p.signature===signature);
 if(!pair)return {error:'This pair has changed. Review it again.'};
 const {a,b}=pair;
 if(action==='keep-both')return {rows:rows.map(r=>r===a?{...r,reviewedDuplicates:[...new Set([...(r.reviewedDuplicates||[]),signature])]}:r)};
 const keep=a.source==='dept'?a:b.source==='dept'?b:a,drop=keep===a?b:a;
 if(action!=='merge'||drop.source==='dept'||keep.needsReview||drop.needsReview)return {error:'Protected records cannot be merged. Keep both or review the source records.'};
 const keys=['projectId','projectBucketId','projectItemId','projectMilestoneId'];
 if(keep.projectId&&drop.projectId&&keys.some(k=>(keep[k]??null)!==(drop[k]??null)))return {error:'Project/task associations differ. Review both associations before merging.'};
 const notes=[keep.notes,drop.notes].filter(n=>typeof n==='string'&&n.trim());
 const merged={...keep,notes:[...new Set(notes)].join('\n\n')};
 if(!keep.projectId&&drop.projectId)for(const k of keys)if(drop[k]!=null)merged[k]=drop[k];
 return {rows:rows.filter(r=>r!==drop).map(r=>r===keep?merged:r)};
}
function timerRowsAfterReset(rows, logType) {
  return rows.filter((row) => row.type !== logType || row.source === 'dept' || row.needsReview);
}

/** Finds an unlinked row produced by stopping the built-in Training timer. */
function recordedTrainingTimer(state, date, id) {
  if (!isPlannerDate(date) || !isTaskId(id)) return null;
  return (state['timerLogs-' + date] || []).find((row) =>
    row.id === id && row.timerId === 'training' && row.type === 'Training' && !row.source && row.duration > 0
  ) || null;
}

/** Converts the existing timer row into a linked session without adding a new row. */
function linkRecordedTrainingTimer(state, date, id, timerDef) {
  const entry = timerDef ? (state['timerLogs-'+date]||[]).find(row=>row.id===id&&row.type===timerDef.logType&&!row.source) : recordedTrainingTimer(state, date, id);
  if (!entry) return state;
  const key = 'timerLogs-' + date;
  return { ...state, [key]: state[key].map((row) => row === entry ? { ...row, source: 'dept', trainingLinkOnly:true } : row) };
}

/** Removes a session’s row from its saved day and cleans up any older copies with the same ID. */
function removeLinkedTrainingTimerLog(state, id, savedDate) {
  if (!isTaskId(id)) return state;
  const keys = new Set(['timerLogs-' + savedDate, ...Object.keys(state).filter((key) => key.startsWith('timerLogs-'))]);
  let next = state;
  for (const key of keys) {
    const rows = state[key];
    if (!Array.isArray(rows)) continue;
    let changed=false;
    const remaining = rows.flatMap(row=>{if(row.source!=='dept'||String(row.id)!==String(id))return [row];changed=true;if(!row.trainingLinkOnly)return [];const {source,trainingLinkOnly,...manual}=row;return [manual];});
    if (!changed) continue;
    if (next === state) next = { ...state };
    next[key] = remaining;
  }
  return next;
}

/** Places a linked entry on its session date after clearing its previous placement. */
function saveLinkedTrainingTimerLog(state, id, startTime, endTime, duration, savedDate, timerDef) {
  if (!isTaskId(id) || !isPlannerDate(savedDate) || !Number.isFinite(duration) || duration <= 0) return state;
  const prior=Object.entries(state).filter(([key,rows])=>key.startsWith('timerLogs-')&&Array.isArray(rows)).flatMap(([,rows])=>rows).find(row=>row.id===id&&row.source==='dept');
  const next = removeLinkedTrainingTimerLog(state, id, savedDate);
  const key = 'timerLogs-' + savedDate;
  const preserved={...prior};if(prior&&(prior.startTime!==startTime||prior.endTime!==endTime||prior.duration!==duration)){delete preserved.elapsedMs;delete preserved.startedAt;delete preserved.endedAt;}
  const entry = { ...preserved,id, type: timerDef?.logType||prior?.type||'Training', startTime, endTime, duration, source: 'dept', ...(timerDef?{timerId:timerDef.id}:{}) };
  const minutes = (row) => {
    const [hours, mins] = (row.startTime || '').split(':').map(Number);
    return hours * 60 + (mins || 0);
  };
  return { ...next, [key]: [...(next[key] || []), entry].sort((a, b) => minutes(a) - minutes(b)) };
}

function timerProjectChoices(projects, buckets) {
 const out=[];
 const add=(project,bucket)=>{
   if(!isTaskId(project.id))return;
   const base={projectId:project.id,...(bucket?{projectBucketId:bucket}:{})};
   const title=project.title||project.name||'Project';
   const inactive=project.archived===true||['complete','completed','done','archived','on-hold'].includes(project.status);
   out.push({label:title,ref:base,historical:inactive,level:0,project:title});
   for(const item of project.items||[]){
     if(!isTaskId(item.id))continue;
     const ref={...base,projectItemId:item.id};
     const name=item.text||item.title||item.name||'Task';
     const completed=inactive||item.done===true||['done','complete','completed','archived'].includes(item.status)||item.archived===true;
     out.push({label:title+' / '+name,ref,historical:completed,level:1,project:title});
     for(const step of item.steps||[])if(isTaskId(step.id))out.push({label:title+' / '+name+' / '+(step.text||step.title||'Step'),ref:{...base,projectItemId:step.id,projectMilestoneId:item.id},historical:completed||step.done===true||['done','complete','completed','archived'].includes(step.status)||step.archived===true,level:2,project:title});
   }
 };
 (projects||[]).forEach(p=>add(p,null));Object.entries(buckets||{}).forEach(([bucket,ps])=>{if(Array.isArray(ps))ps.forEach(p=>add(p,bucket));});
 return out;
}
function timerAssociationIsCurrent(ref,projects,buckets) {
 if(!ref?.projectId)return true;
 const keys=['projectId','projectBucketId','projectItemId','projectMilestoneId'];
 return timerProjectChoices(projects,buckets).some(c=>!c.historical&&keys.every(k=>(c.ref[k]??null)===(ref[k]??null)));
}
function timerRangeSummary(state, defs, start, end, workStart='08:00', workEnd='17:00', now=Date.now()) {
 const t2m=t=>{const [h,m]=String(t||'').split(':').map(Number);return Number.isFinite(h)&&Number.isFinite(m)?h*60+m:null;};
 const categories=new Map(),projects=new Map();
 let work=0,away=0,unconfirmed=0,untracked=0,overlap=0,concurrent=0;
 if(!isPlannerDate(start)||!isPlannerDate(end)||start>end)return {categories:[],projects:[],projectTotals:[],work,away,unconfirmed,untracked,overlap,concurrent};
 const stop=new Date(end+'T12:00:00'),day=new Date(start+'T12:00:00');
 const union=intervals=>{let total=0,last=-Infinity;for(const [a,b] of intervals.sort((x,y)=>x[0]-y[0])){total+=Math.max(0,b-Math.max(a,last));last=Math.max(last,b);}return total;};
 for(let guard=0;day<=stop&&guard<3660;guard++,day.setDate(day.getDate()+1)){
  const date=localISO(day),rows=[...(state['timerLogs-'+date]||[])],intervals=[],confirmed=[],awayIntervals=[],activities=[];
  for(const d of defs){if(!d.key||state[d.key+'Run-'+date]!==true||date!==localISO(new Date(now)))continue;const start=state[d.key+'Start-'+date]??state[d.key+'Anchor-'+date],anchor=state[d.key+'Anchor-'+date];if(!Number.isFinite(start)||start>now||localISO(new Date(start))!==date||(anchor!=null&&(!Number.isFinite(anchor)||anchor>now||localISO(new Date(anchor))!==date)))continue;const elapsed=Number.isFinite(anchor)?Math.max(0,Number(state[d.key+'Ms-'+date])||0)+now-anchor:Math.max(Number(state[d.key+'Ms-'+date])||0,now-start);const dt=new Date(start);rows.push({type:d.logType,timerId:d.id,startTime:String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0'),startedAt:start,elapsedMs:elapsed,...(state[d.key+'Association-'+date]||{})});}
  for(const row of rows){
    const duration=Number.isFinite(row.elapsedMs)&&row.elapsedMs>=0?row.elapsedMs/60000:Number(row.duration);if(!Number.isFinite(duration)||duration<=0)continue;
    const d=defs.find(d=>d.logType===row.type),key=d?.id||row.type,label=d?.label||row.type;
    const category=categories.get(key)||{label,minutes:0,unconfirmed:0};categories.set(key,category);
    let a=t2m(row.startTime);if(a!==null&&Number.isFinite(row.startedAt)){const dt=new Date(row.startedAt);if(localISO(dt)===date&&Math.floor(a)===dt.getHours()*60+dt.getMinutes())a+=(dt.getSeconds()+dt.getMilliseconds()/1000)/60;}const b=a===null?null:Math.min(1440,a+duration);
    if(a!==null&&b>a)intervals.push([a,b]);
    if(row.needsReview){category.unconfirmed+=duration;unconfirmed+=duration;continue;}
    category.minutes+=duration;
    if(a!==null&&b>a){const isAway=d?.role==='away'||row.type==='Away';(isAway?awayIntervals:confirmed).push([a,b]);if(!isAway)activities.push([a,b,key]);}
    if(row.projectId){const ref={projectId:row.projectId,projectBucketId:row.projectBucketId,projectItemId:row.projectItemId,projectMilestoneId:row.projectMilestoneId},id=JSON.stringify(ref);const prior=projects.get(id)||{ref,minutes:0};prior.minutes+=duration;projects.set(id,prior);}
  }
  const events=intervals.flatMap(([a,b])=>[[a,1],[b,-1]]).sort((a,b)=>a[0]-b[0]);let active=0,last=0;for(const [t,delta] of events){if(active>=2)overlap+=t-last;active+=delta;last=t;}
  const boundaries=[...new Set([...activities,...awayIntervals].flatMap(([a,b])=>[a,b]))].sort((a,b)=>a-b);for(let i=1;i<boundaries.length;i++){const a=boundaries[i-1],b=boundaries[i];if(!awayIntervals.some(([x,y])=>x<b&&y>a)&&new Set(activities.filter(([x,y])=>x<b&&y>a).map(r=>r[2])).size>=2)concurrent+=b-a;}
  const awayMinutes=union(awayIntervals),confirmedUnion=union([...confirmed,...awayIntervals]);away+=awayMinutes;work+=Math.max(0,confirmedUnion-awayMinutes);
  let from=t2m(workStart),to=t2m(workEnd);
  const today=localISO(new Date(now));if(date===today)to=Math.min(to,new Date(now).getHours()*60+new Date(now).getMinutes());
  if(date<=today&&day.getDay()!==0&&day.getDay()!==6&&from!==null&&to!==null&&to>from)untracked+=Math.max(0,to-from-union(intervals.map(([a,b])=>[Math.max(from,a),Math.min(to,b)]).filter(([a,b])=>b>a)));
 }
 const projectTotals=new Map();
 for(const p of projects.values()){const ref={projectId:p.ref.projectId,projectBucketId:p.ref.projectBucketId},key=JSON.stringify(ref),prior=projectTotals.get(key)||{ref,minutes:0};prior.minutes+=p.minutes;projectTotals.set(key,prior);}
 return {categories:[...categories.values()].sort((a,b)=>b.minutes-a.minutes),projects:[...projects.values()].sort((a,b)=>b.minutes-a.minutes),projectTotals:[...projectTotals.values()].sort((a,b)=>b.minutes-a.minutes),work,away,unconfirmed,untracked,overlap,concurrent};
}
function TimerReportPanel({state,defs,choices,start,end,onStart,onEnd,selectedDate}) {
 const h=React.createElement,[workStart,setWorkStart]=useState('08:00'),[workEnd,setWorkEnd]=useState('17:00');
 const r=timerRangeSummary(state,defs,start,end,workStart,workEnd),sum=r.categories.reduce((n,c)=>n+c.minutes,0);
 const clocks=typeof workdayReconcile==='function'?Object.keys(state).filter(k=>k.startsWith('workday-')&&k.slice(8)>=start&&k.slice(8)<=end).map(k=>workdayReconcile(state,defs,k.slice(8))).filter(x=>x?.actualKnown):[];
 const clockTotals=clocks.reduce((a,x)=>({net:a.net+x.net,work:a.work+x.work,untracked:a.untracked+x.untracked,lunch:a.lunch+x.lunch}),{net:0,work:0,untracked:0,lunch:0});
 const prevEnd=new Date(start+'T12:00:00'),prevStart=new Date(prevEnd);
 const rangeDays=Math.round((new Date(end+'T12:00:00')-prevEnd)/86400000)+1;
 prevEnd.setDate(prevEnd.getDate()-1);prevStart.setDate(prevStart.getDate()-Math.max(1,rangeDays));
 const previous=timerRangeSummary(state,defs,localISO(prevStart),localISO(prevEnd),workStart,workEnd);
 const hm=n=>fmtMs(Math.round(n*60000)),choiceLabel=ref=>choices.find(c=>['projectId','projectBucketId','projectItemId','projectMilestoneId'].every(k=>(c.ref[k]??null)===(ref[k]??null)))?.label||'Historical project/task '+ref.projectId;
 const lines=['Timer report '+start+' – '+end,'Working: '+hm(r.work),'Away: '+hm(r.away),'Unconfirmed: '+hm(r.unconfirmed),'Estimated untracked (window): '+hm(r.untracked),'Concurrent activity time: '+hm(r.concurrent),...r.categories.map(c=>c.label+': '+hm(c.minutes)+(c.unconfirmed?' (review '+hm(c.unconfirmed)+')':'')),...r.projects.map(p=>choiceLabel(p.ref)+': '+hm(p.minutes))];
 const setRange=type=>{let a=new Date(selectedDate+'T12:00:00'),b=new Date(a);if(type==='week'){a.setDate(a.getDate()-(a.getDay()+6)%7);b=new Date(a);b.setDate(b.getDate()+6);}if(type==='month'){a.setDate(1);b=new Date(a);b.setMonth(b.getMonth()+1);b.setDate(0);}onStart(localISO(a));onEnd(localISO(b));};
 return h('section',{style:{padding:18,overflowY:'auto',color:C.tx}},h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},['day','week','month'].map(t=>h(Btn,{key:t,onClick:()=>setRange(t)},t)),h('input',{type:'date',value:start,onChange:e=>onStart(e.target.value),'aria-label':'Report start'}),h('input',{type:'date',value:end,onChange:e=>onEnd(e.target.value),'aria-label':'Report end'})),
  h('div',{style:{marginTop:8}},'Working window (weekdays) ',h('input',{type:'time',value:workStart,onChange:e=>setWorkStart(e.target.value),'aria-label':'Working window start'}),' – ',h('input',{type:'time',value:workEnd,onChange:e=>setWorkEnd(e.target.value),'aria-label':'Working window end'})),
  h('p',{style:{color:C.mu,fontSize:11}},'Confirmed working and away time use the union of logged and active intervals. Unconfirmed and concurrent working activities are shown separately. Category totals can exceed working time when activities overlap.'),
  h('p',null,lines.slice(1,6).join(' · ')),clocks.length>0&&h('p',null,'Actual Workday Clock ('+clocks.length+' days): '+hm(clockTotals.net)+' net · '+hm(clockTotals.work)+' tracked · '+hm(clockTotals.untracked)+' untracked · '+hm(clockTotals.lunch)+' lunch'),
  h('p',{style:{color:C.mu,fontSize:11}},'Prior comparable period: '+hm(previous.work)+' working · change '+(r.work>=previous.work?'+':'−')+hm(Math.abs(r.work-previous.work))),
  h('h4',null,'By timer'),r.categories.map((c,i)=>h('div',{key:i,style:{display:'flex',justifyContent:'space-between',borderBottom:'1px solid '+C.bo,padding:'4px 0'}},h('span',null,c.label),h('span',null,hm(c.minutes)+' · '+(sum?Math.round(100*c.minutes/sum):0)+'%'+(c.unconfirmed?' · review '+hm(c.unconfirmed):'')))),
  h('h4',{style:{marginTop:12}},'Project totals'),r.projectTotals.map((p,i)=>h('div',{key:i},choiceLabel(p.ref)+' · '+hm(p.minutes))),h('h4',{style:{marginTop:12}},'Project/task allocation'),r.projects.map((p,i)=>h('div',{key:i},choiceLabel(p.ref)+' · '+hm(p.minutes))),h(Btn,{onClick:()=>navigator.clipboard.writeText([...lines,...(clocks.length?['Actual Workday Clock net: '+hm(clockTotals.net),'Actual tracked: '+hm(clockTotals.work),'Actual untracked: '+hm(clockTotals.untracked),'Actual lunch: '+hm(clockTotals.lunch)]:[])].join('\n'))},'Copy summary'));
}
function TimerProjectPicker({choices,value,onChange,label}) {
 const h=React.createElement,[open,setOpen]=useState(false),[query,setQuery]=useState(''),[project,setProject]=useState('');
 const keys=['projectId','projectBucketId','projectItemId','projectMilestoneId'];
 const identity=ref=>JSON.stringify(keys.map(k=>ref?.[k]??null));
 const current=value?.projectId?identity(value):'';
 const selected=choices.find(c=>identity(c.ref)===current);
 const active=choices.filter(c=>!c.historical);
 const groupKey=c=>JSON.stringify([c.ref.projectBucketId??null,c.ref.projectId]);
 const matches=active.filter(c=>(!project||groupKey(c)===project)&&query.toLowerCase().split(/\s+/).every(q=>c.label.toLowerCase().includes(q)));
 const select=ref=>{onChange(ref);setOpen(false);};
 return h(React.Fragment,null,
  h('button',{type:'button','aria-label':label,title:selected?.label||'Choose current project/task',style:{...snapshotButtonStyle,width:'100%',minWidth:0,textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere'},onClick:()=>{setQuery('');setProject('');setOpen(true);}},current?(selected?.label||'Historical project/task')+(selected?.historical||!selected?' (historical)':''):'No project/task',' ▾'),
  open&&h(Modal,{width:760,onClose:()=>setOpen(false)},h('section',{className:'dps-timer-project-picker',style:{padding:18,display:'grid',gap:10}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},h('h3',{style:{margin:0}},'Link current project or task'),h('button',{type:'button',style:snapshotButtonStyle,onClick:()=>setOpen(false)},'Close')),
    h('small',{style:{color:C.mu}},'Only active projects and unfinished items are offered. Historical links are preserved unless you explicitly change them.'),
    h('input',{autoFocus:true,type:'search',value:query,onChange:e=>setQuery(e.target.value),placeholder:'Search projects, milestones and tasks…','aria-label':'Search current project or task',style:{...snapshotButtonStyle,cursor:'text',width:'100%'}}),
    h('select',{value:project,onChange:e=>setProject(e.target.value),'aria-label':'Filter by project',style:{...snapshotButtonStyle,width:'100%'}},h('option',{value:''},'All active projects'),...active.filter(c=>c.level===0).map(c=>h('option',{key:groupKey(c),value:groupKey(c)},c.label))),
    h('button',{type:'button',style:snapshotButtonStyle,onClick:()=>select(null)},'No project/task (clear link)'),
    h('span',{style:{color:C.mu}},matches.length+' current choices'),
    h('div',{style:{maxHeight:'45vh',overflowY:'auto',display:'grid',gap:4}},...matches.map(c=>h('button',{type:'button',key:identity(c.ref),style:{...snapshotButtonStyle,padding:'8px 10px',textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere',marginLeft:12*(c.level||0),color:identity(c.ref)===current?C.te:C.tx},'aria-pressed':identity(c.ref)===current,onClick:()=>select(c.ref)},c.label)),!matches.length&&h('p',{style:{color:C.mu}},'No matching current project or task.')))));
}
/**
 * TimerLogModal — timer log editor for categorizing tracked time blocks.
 * Displays Away, Training, Watchlist, and Pull timer totals with log entries.
 * @param {Object[]} logs - Array of timer log entries for the day.
 * @param {Function} onSave - Persist updated logs.
 * @param {Function} onReset - Clear the selected timer’s live and manual entries.
 */
function TimerLogModal({
  logs,
  onSave,
  onClose,
  timerDefs = [],
  visibleDefs = [],
  timerMsMap = {},
  todayStr,
  logDate,
  reviewTarget,
  projectChoices=[],
  associationTargets=[],
  nextAssociation,
  onChangeAssociation,
  reportState={},
  onSaveDefs,
  onReset,
}) {
  const t2m = (t) => {
    const [h, m] = (t || '00:00').split(':').map(Number);
    return h * 60 + (m || 0);
  };
  const m2t = (m) => {
    const mm = ((m % 1440) + 1440) % 1440;
    return String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
  };
  const calcEnd = (start, dur) => m2t(t2m(start) + (parseInt(dur) || 0));
  const calcDur = (start, end) => {
    const d = t2m(end) - t2m(start);
    return d < 0 ? d + 1440 : d;
  };
  const initRow = (r) => ({
    ...r,
    endTime: r.endTime || calcEnd(r.startTime, r.duration),
    notes: r.notes || '',
  });
  const parseT = (t) => {
    if (!t) return 0;
    const m12 = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (m12) {
      let h = parseInt(m12[1]),
        mn = parseInt(m12[2]);
      const ap = m12[3].toUpperCase();
      if (ap === 'PM' && h !== 12) h += 12;
      if (ap === 'AM' && h === 12) h = 0;
      return h * 60 + mn;
    }
    const m24 = t.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
      return parseInt(m24[1]) * 60 + parseInt(m24[2]);
    }
    return 0;
  };
  const sortRows = (rs) => [...rs].sort((a, b) => parseT(a.startTime) - parseT(b.startTime));
  const [rows, setRows] = useState(() => sortRows(logs.map(initRow)));
  const initialLogIds=useRef(new Set(logs.map(r=>r.id)));
  const [saved, setSaved] = useState(true);
  const reviewRef=useRef(null);
  useEffect(()=>{if(reviewTarget)reviewRef.current?.scrollIntoView({block:'center'});},[reviewTarget]);
  const [noteEditIdx, setNoteEditIdx] = useState(null);
  const [showReport,setShowReport]=useState(false);
  const [reportStart,setReportStart]=useState(logDate);
  const [reportEnd,setReportEnd]=useState(logDate);
  const rowTotal = (d) =>
    rows.filter((r) => r.type === d.logType).reduce((s, r) => s + (Number.isFinite(r.elapsedMs)&&r.elapsedMs>=0?r.elapsedMs/60000:(parseInt(r.duration)||0)), 0) * 60000;
  const [showSettings, setShowSettings] = useState(false);
  const [showTotals,setShowTotals]=useState(true);
  const [showDuplicates,setShowDuplicates]=useState(true);
  const duplicates=timerDuplicatePairs(rows);
  const reviewDuplicate=(pair,action)=>{const result=resolveTimerDuplicate(rows,pair.signature,action);if(result.error){alert(result.error);return;}if(action==='merge'&&!window.confirm('Merge these exact timer entries? The linked training record (if present) and combined notes are retained. Save Changes to apply.'))return;setRows(result.rows);setSaved(false);};
  const combined=timerRangeSummary({...reportState,['timerLogs-'+logDate]:rows},timerDefs,logDate,logDate);
  const [associationTimerId,setAssociationTimerId]=useState(()=>associationTargets[0]?.id||'next');
  const associationId=associationTargets.some(d=>d.id===associationTimerId)?associationTimerId:'next';
  const currentAssociation=associationId==='next'?nextAssociation:associationTargets.find(d=>d.id===associationId)?.ref;
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(C.te);
  const [newShorthand, setNewShorthand] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [setErr, setSetErr] = useState('');
  const [rename, setRename] = useState(null);
  const isRetired = (d) => !!d.retiredDate && d.retiredDate <= todayStr;
  const activeDefs = timerDefs.filter((d) => !isRetired(d));
  const retiredDefs = timerDefs.filter(isRetired);
  const moveDef = (id, dir) => {
    const act = timerDefs.map((d, i) => [d, i]).filter(([d]) => !isRetired(d));
    const pos = act.findIndex(([d]) => d.id === id),
      to = pos + dir;
    if (pos < 0 || to < 0 || to >= act.length) return;
    const n = [...timerDefs];
    const x = act[pos][1],
      y = act[to][1];
    const t = n[x];
    n[x] = n[y];
    n[y] = t;
    onSaveDefs(n);
  };
  const retireDef = (d) => {
    if (
      !window.confirm(
        'Retire "' +
          d.label +
          '"?\n\nIt leaves the timer bar starting today. Every past day, log and total stays exactly as it is.'
      )
    )
      return;
    onSaveDefs(timerDefs.map((x) => (x.id === d.id ? { ...x, retiredDate: todayStr } : x)));
  };
  const addDef = () => {
    const name = newName.trim();
    const error = timerNameError(timerDefs, name);
    if (error) {
      setSetErr(error);
      return;
    }
    const id = 't' + Date.now().toString(36);
    onSaveDefs([
      ...timerDefs,
      {
        id: id,
        key: id,
        label: name,
        barLabel: newShorthand.trim(),
        description: newDescription.trim(),
        logType: name,
        color: newColor,
        addedDate: todayStr,
        retiredDate: null,
      },
    ]);
    setNewName('');
    setNewShorthand('');
    setNewDescription('');
    setSetErr('');
  };
  const saveTimerName = (event, def) => {
    event.preventDefault();
    const name = rename.value.trim();
    const error = timerNameError(timerDefs, name, def.id);
    if (error) {
      setRename({ ...rename, error });
      return;
    }
    // Logs, counters, and linked department sessions still reference the original timer identity.
    onSaveDefs(timerDefs.map((timer) => timer.id === def.id ? { ...timer, label: name, barLabel: rename.shorthand.trim(), color: rename.color, description: rename.description.trim() } : timer));
    setRename(null);
  };
  const upField = (i, k, v) => {
    setRows((p) => {
      let n = [...p];
      const row = { ...n[i], [k]: v };
      if (['startTime','endTime','duration'].includes(k)){delete row.elapsedMs;delete row.startedAt;delete row.endedAt;}
      if (k === 'type') row.timerId = timerDefs.find(d=>d.logType===v)?.id || undefined;
      if (k === 'startTime') row.endTime = calcEnd(v, row.duration);
      if (k === 'endTime') row.duration = calcDur(row.startTime, v);
      if (k === 'duration') row.endTime = calcEnd(row.startTime, v);
      n[i] = row;
      return k === 'startTime' ? sortRows(n) : n;
    });
    setSaved(false);
  };
  const splitRow = (i) => {
    const row=rows[i];if(row.source==='dept'||row.needsReview||row.duration<2)return;
    const first=Math.floor(row.duration/2);const base={...row};delete base.elapsedMs;delete base.startedAt;delete base.endedAt;const second={...base,id:nid(),startTime:calcEnd(row.startTime,first),duration:row.duration-first};
    second.endTime=calcEnd(second.startTime,second.duration);setRows(p=>sortRows([...p.slice(0,i),{...base,duration:first,endTime:second.startTime},second,...p.slice(i+1)]));setSaved(false);
  };
  const updateAssociation=(i,ref)=>{setRows(p=>p.map((row,j)=>{if(i!==j)return row;const next={...row};for(const k of ['projectId','projectBucketId','projectItemId','projectMilestoneId'])delete next[k];return {...next,...ref};}));setSaved(false);};
  const add = () => {
    setRows((p) =>
      sortRows([
        ...p,
        initRow({
          id: nid(),
          type: (visibleDefs[0] && visibleDefs[0].logType) || 'Away',
          startTime: '08:00',
          duration: 30,
        }),
      ])
    );
    setSaved(false);
  };
  const del = (i) => {
    if(rows[i]?.needsReview){alert('Resolve this flagged session before deleting it.');return;}
    setRows((p) => p.filter((_, j) => j !== i));
    setSaved(false);
  };
  const save = () => {
    const intervals=rows.map(r=>[t2m(r.startTime),t2m(r.startTime)+Math.max(0,Number.isFinite(r.elapsedMs)?r.elapsedMs/60000:Number(r.duration)||0),r.type==='Away'||timerDefs.some(d=>d.logType===r.type&&d.role==='away')]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
    if(intervals.some(([a,,away],i)=>i>0&&intervals.slice(0,i).some(([,b,priorAway])=>a<b&&away!==priorAway))&&!window.confirm('Away overlaps working time. Save these records anyway?'))return;
    onSave(rows,Array.from(initialLogIds.current));
    initialLogIds.current=new Set(rows.map(r=>r.id));
    setSaved(true);
  };
  const defByLogType = new Map(timerDefs.map((def) => [def.logType, def]));
  const labelForLogType = (type) => defByLogType.get(type)?.label || type;
  const tc = (t) => {
    const d = defByLogType.get(t);
    return d ? timerDefColor(d) : C.mu;
  };
  const inp = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '5px 7px',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };
  const h = React.createElement;
  const editTimerButton = (def) => h('button', {
    type: 'button',
    onClick: () => setRename({ id: def.id, value: def.label, shorthand: def.barLabel === def.label ? '' : (def.barLabel || ''), color: timerDefColor(def), description: def.description || '', error: '' }),
    style: { ...inp, width: 'auto', fontSize: 10, padding: '3px 8px', cursor: 'pointer' },
    'aria-label': 'Rename ' + def.label,
  }, 'Edit');
  const nameEditor = (def) => rename?.id === def.id && h('form', {
    onSubmit: (event) => saveTimerName(event, def),
    style: { flex: '1 0 100%', minWidth: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  },
    h('input', {
      'aria-label': 'New name for ' + def.label,
      'aria-invalid': Boolean(rename.error),
      value: rename.value, autoFocus: true,
      onFocus: (event) => event.target.select(),
      onChange: (event) => setRename((previous) => ({ ...previous, value: event.target.value, error: '' })),
      onKeyDown: (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          setRename(null);
        }
      },
      style: { ...inp, width: 'auto', flex: '1 1 140px', minWidth: 0 },
    }),
    h('input', { 'aria-label': 'Timer shorthand', placeholder: 'Optional shorthand', value: rename.shorthand, onChange: e => setRename({...rename,shorthand:e.target.value}), style: {...inp,flex:'1 1 120px',width:'auto'} }),
    h('input', { 'aria-label': 'Timer color', type:'color', value: rename.color, onChange:e=>setRename({...rename,color:e.target.value}), style:{width:40,height:30} }),
    h('textarea', { 'aria-label': 'Timer description', placeholder:'Timer description', value:rename.description, onChange:e=>setRename({...rename,description:e.target.value}), style:{...inp,flexBasis:'100%'} }),
    h('button', { type: 'submit', style: { ...inp, width: 'auto', cursor: 'pointer', color: C.te } }, 'Save'),
    h('button', {
      type: 'button', onClick: () => setRename(null), style: { ...inp, width: 'auto', cursor: 'pointer' },
    }, 'Cancel'),
    rename.error && h('div', { role: 'alert', style: { flexBasis: '100%', color: C.rd, fontSize: 11 } }, rename.error));
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, width:'min(1400px, 95vw)', height:'min(92vh, 900px)', maxH:'95vh', flex:true,contentClassName:'dps-timer-log-modal' },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '12px 14px',
          borderBottom: '1px solid ' + C.bo,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        null,
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.or, fontFamily: MO, fontSize: 11, letterSpacing: 2, marginBottom: 2 } },
          '\u23F1 TIMER LOG'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { color: C.tx, fontFamily: MO, fontSize: 15, fontWeight: 'bold' } },
          'Session History \u2014 ' + (logDate === todayStr ? 'Today' : fmtShortDate(logDate))
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 6 } },
        /*#__PURE__*/ React.createElement(
          Btn,
          { onClick: () => { setRename(null); setShowReport(false); setShowSettings((v) => !v); }, style: { padding: '4px 10px' } },
          showSettings ? '← Log' : '⚙ Timers'
        ),
        h(Btn,{onClick:()=>{setShowSettings(false);setShowReport(v=>!v);}},showReport?'← Log':'Reports'),
        /*#__PURE__*/ React.createElement(
          'button',
          { onClick: onClose, 'aria-label':'Close timer log', style: { ...inp,width:'auto',padding:'4px 10px',cursor:'pointer' } },
          '\u2715'
        )
      )
    ),
    showReport ? h(TimerReportPanel,{state:reportState,defs:timerDefs,choices:projectChoices,start:reportStart,end:reportEnd,onStart:setReportStart,onEnd:setReportEnd,selectedDate:logDate}) : showSettings
      ? /*#__PURE__*/ React.createElement(
          'div',
          { style: { overflowY: 'auto', flex: 1, padding: '16px 20px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, marginBottom: 8 } },
            'ACTIVE TIMERS \u2014 top to bottom is left to right on the timer bar'
          ),
          h('div',{style:{marginBottom:8,color:C.mu,fontSize:11}},'Training defaults: Department → '+(timerDefs.find(d=>d.id===trainingContextTimer(timerDefs,'department'))?.label||'Do not add')+' · New Hire → '+(timerDefs.find(d=>d.id===trainingContextTimer(timerDefs,'newHire'))?.label||'Do not add')+'. Choose another timer in the session form when needed.'),
          activeDefs.map((d, i) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: d.id,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 6,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                },
              },
              /*#__PURE__*/ React.createElement('span', {
                style: {
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: timerDefColor(d),
                  flexShrink: 0,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, flex: 1 } },
                d.label
              ),
              editTimerButton(d),
              h('button',{type:'button',style:{...inp,width:'auto'},title:'Copy timer description',onClick:()=>navigator.clipboard.writeText(d.description||'')},'Copy description'),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => moveDef(d.id, -1),
                  disabled: i === 0,
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '2px 8px',
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: i === 0 ? 'default' : 'pointer',
                    opacity: i === 0 ? 0.4 : 1,
                  },
                },
                '\u25B2'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => moveDef(d.id, 1),
                  disabled: i === activeDefs.length - 1,
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '2px 8px',
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: i === activeDefs.length - 1 ? 'default' : 'pointer',
                    opacity: i === activeDefs.length - 1 ? 0.4 : 1,
                  },
                },
                '\u25BC'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => retireDef(d),
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '3px 10px',
                    background: '#2a1515',
                    border: '1px solid ' + C.rd + '44',
                    borderRadius: 4,
                    color: C.rd,
                    cursor: 'pointer',
                  },
                },
                'Retire'
              ),
              nameEditor(d)
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1, margin: '18px 0 8px' },
            },
            'ADD A TIMER'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement('input', {
              value: newName,
              onChange: (e) => {
                setNewName(e.target.value);
                setSetErr('');
              },
              onKeyDown: (e) => {
                submitRapidEntry(e,addDef);
              },
              placeholder: 'Timer name',
              style: {
                fontFamily: MO,
                fontSize: 12,
                background: C.ca,
                color: C.tx,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '6px 8px',
                outline: 'none',
                flex: '1 1 160px',
              },
            }),
            /*#__PURE__*/ React.createElement('input', {
              type: 'color',
              'aria-label': 'Custom timer color',
              value: newColor,
              onChange: (e) => setNewColor(e.target.value),
              style: {
                width: 40,
                height: 30,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                background: C.ca,
                padding: 0,
                cursor: 'pointer',
              },
            }),
            h('input', { 'aria-label':'New timer shorthand', placeholder:'Optional shorthand', value:newShorthand,onChange:e=>setNewShorthand(e.target.value),style:{...inp,flex:'1 1 120px',width:'auto'} }),
            h('textarea',{ 'aria-label':'New timer description',placeholder:'Timer description',value:newDescription,onChange:e=>setNewDescription(e.target.value),style:inp }),
            /*#__PURE__*/ React.createElement(OBtn, { onClick: addDef }, '+ Add')
          ),
          h('div', {
            role: 'group', 'aria-label': 'Preset timer colors',
            style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 },
          }, TIMER_COLOR_PRESETS.map(([label, color]) => h('button', {
            key: label, type: 'button', title: label, 'aria-label': label, 'aria-pressed': newColor === color,
            onClick: () => setNewColor(color),
            style: {
              width: 24, height: 24, background: color, cursor: 'pointer', borderRadius: 5,
              border: `2px solid ${newColor === color ? C.tx : C.bo}`,
              color: C.bg, fontFamily: MO, fontWeight: 'bold',
            },
          }, newColor === color ? '\u2713' : null))),
          setErr &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginTop: 6 } },
              setErr
            ),
          retiredDefs.length > 0 &&
            /*#__PURE__*/ React.createElement(
              React.Fragment,
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    color: C.mu,
                    letterSpacing: 1,
                    margin: '18px 0 8px',
                  },
                },
                'RETIRED \u2014 history is kept on every day they existed'
              ),
              retiredDefs.map((d) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: d.id,
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      marginBottom: 6,
                      opacity: 0.7,
                      border: '1px dashed ' + C.bo,
                      borderRadius: 6,
                      padding: '6px 10px',
                    },
                  },
                  /*#__PURE__*/ React.createElement('span', {
                    style: {
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: timerDefColor(d),
                      flexShrink: 0,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 12, color: C.tx, flex: 1 } },
                    d.label
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                    'retired ',
                    d.retiredDate
                  ),
                  editTimerButton(d),
                  nameEditor(d)
                )
              )
            )
        )
      : /*#__PURE__*/ React.createElement(
          React.Fragment,
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '10px 14px 0', flexShrink: 0 } },
            onChangeAssociation&&h('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:8}},h('label',{style:{color:C.mu,fontSize:11}},'Link timer ',h('select',{style:{...inp,width:'auto'},value:associationId,onChange:e=>setAssociationTimerId(e.target.value),'aria-label':'Timer to link'},h('option',{value:'next'},'Next timer'),associationTargets.map(d=>h('option',{key:d.id,value:d.id},d.label)))),h('div',{style:{flex:1,minWidth:180}},h(TimerProjectPicker,{choices:projectChoices,value:currentAssociation,onChange:ref=>onChangeAssociation(ref,associationId),label:'Link active or next timer'}))),
            h('div',{style:{display:'flex',gap:15,flexWrap:'wrap',fontSize:12,marginBottom:6},'aria-label':'Daily combined timer totals'},h('span',null,'Working: '+fmtMs(Math.round(combined.work*60000))),h('span',null,'Away: '+fmtMs(Math.round(combined.away*60000))),h('span',null,'Concurrent activity time: '+fmtMs(Math.round(combined.concurrent*60000)))),
            h('button',{type:'button',onClick:()=>setShowTotals(v=>!v),'aria-expanded':showTotals,style:{...inp,width:'auto',padding:'3px 7px',marginBottom:5,cursor:'pointer'}},showTotals?'Hide totals':'Show totals'),
            showTotals&&React.createElement(
              'div',
              {className:'dps-timer-log-totals'},
              visibleDefs
                .map((d) => ({
                  label: d.barLabel || d.label,
                  ms: (timerMsMap[d.id] || 0) + rowTotal(d),
                  color: timerDefColor(d),
                  type: d.id,
                  logType: d.logType,
                  name: d.label,
                }))
                .map((x) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: x.type,title:x.name,
                      style: {
                        background: C.ca,
                        border: '1px solid ' + x.color + '44',
                        borderRadius: 8,
                        padding: '5px 7px',
                        display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',alignItems:'center',columnGap:5,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: {fontFamily:MO,fontSize:13,fontWeight:'bold',color:x.color,gridColumn:1,gridRow:2} },
                      fmtMs(x.ms)
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: C.tx,
                          gridColumn:1,gridRow:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',
                        },
                      },
                      x.label
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          if (
                            window.confirm(
                              'Reset the ' + x.name + ' timer and clear its live and manual entries for this date? ' +
                              'Linked training and flagged review sessions will stay.'
                            )
                          ) {
                            setRows((current) => timerRowsAfterReset(current, x.logType));
                            onReset(x.type);
                          }
                        },
                        title:'Reset '+x.name,'aria-label':'Reset '+x.name,
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          gridColumn:2,gridRow:'1 / 3',padding:'3px 5px',
                          background: 'transparent',
                          border: '1px solid ' + C.bo,
                          borderRadius: 4,
                          color: C.mu,
                          cursor: 'pointer',
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.color = C.rd;
                          e.currentTarget.style.borderColor = C.rd + '66';
                          e.currentTarget.style.background = '#2a1515';
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.color = C.mu;
                          e.currentTarget.style.borderColor = C.bo;
                          e.currentTarget.style.background = 'transparent';
                        },
                      },
                      '\u21BA'
                    )
                  )
                )
            )
          ),
          React.createElement('div',{className:'dps-timer-log-scroll'},
            duplicates.length>0&&h('section',{style:{padding:8,background:C.ca,border:'1px solid '+C.yl,borderRadius:6,marginBottom:8}},h('button',{style:snapshotButtonStyle,onClick:()=>setShowDuplicates(v=>!v),'aria-expanded':showDuplicates},'Resolve duplicates ('+duplicates.length+')'),showDuplicates&&duplicates.map(pair=>h('div',{key:pair.signature,style:{padding:6,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}},h('span',null,[pair.a,pair.b].map(r=>labelForLogType(r.type)+(r.source==='dept'?' (linked training)':' (manual)')).join(' / ')+' · '+pair.a.startTime+'–'+pair.a.endTime),(!(pair.a.source==='dept'&&pair.b.source==='dept')&&!pair.a.needsReview&&!pair.b.needsReview)&&h(Btn,{onClick:()=>reviewDuplicate(pair,'merge')},pair.a.source==='dept'||pair.b.source==='dept'?'Keep linked & merge':'Merge entries'),h(Btn,{onClick:()=>reviewDuplicate(pair,'keep-both')},'Keep both')))),
            React.createElement('div',{className:'dps-timer-log-row dps-timer-log-heading'},
              ['TIMER','START','END','DUR (MIN)','STATUS','','','PROJECT / TASK'].map((label,i)=>React.createElement('div',{key:i},label))),
            rows.map((r, i) =>
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: r.id,
                  ref:r.id===reviewTarget?reviewRef:undefined,
                  className:'dps-timer-log-row','data-session-id':r.id,
                  style: {
                    opacity: r.source === 'dept' ? 0.75 : 1,
                    outline:r.id===reviewTarget?'2px solid '+C.yl:undefined,
                  },
                },
                r.source === 'dept'
                  ? /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '4px 6px',
                          borderRadius: 5,
                          border: '1px solid ' + C.pu + '66',
                          color: C.pu,
                          background: C.pu + '11',
                        },
                      },
                      '\uD83D\uDD17 ' + labelForLogType(r.type)
                    )
                  : /*#__PURE__*/ React.createElement(
                      'select',
                      {
                        value: r.type,
                        onChange: (e) => upField(i, 'type', e.target.value),
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          background: C.ca,
                          color: tc(r.type),
                          border: '1px solid ' + tc(r.type),
                          borderRadius: 5,
                          padding: '5px 6px',
                          outline: 'none',
                        },
                      },
                      [
                        ...visibleDefs.map((d) => d.logType),
                        ...(visibleDefs.some((d) => d.logType === r.type) ? [] : [r.type]),
                      ].map((t) => /*#__PURE__*/ React.createElement('option', { key: t, value: t }, labelForLogType(t)))
                    ),
                /*#__PURE__*/ React.createElement(TimePicker, {
                  value: r.startTime || '',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'startTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement(TimePicker, {
                  value: r.endTime || '',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'endTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'number',
                  value: r.duration,
                  min: 0,
                  onChange:
                    r.source === 'dept'
                      ? undefined
                      : (e) => upField(i, 'duration', parseInt(e.target.value) || 0),
                  readOnly: r.source === 'dept',
                  style: { ...inp, opacity: r.source === 'dept' ? 0.6 : 1 },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  r.source === 'dept' ? 'Dept. Log' : r.needsReview ? h('button',{type:'button',onClick:()=>upField(i,'needsReview',false),title:'Confirm corrected session, then Save Changes',style:{...inp,color:C.yl,padding:2,fontSize:10}},'Needs Review · Confirm') : 'Completed'
                ),
                r.source === 'dept' && !r.notes
                  ? /*#__PURE__*/ React.createElement('span', null)
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          setNoteEditIdx(i);
                        },
                        title: r.notes ? 'Edit notes' : 'Add notes',
                        style: {
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 13,
                          padding: '2px',
                          opacity: r.notes ? 1 : 0.4,
                          color: r.notes ? C.yl : C.mu,
                        },
                      },
                      '\uD83D\uDCDD'
                    ),
                r.source === 'dept'
                  ? /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, textAlign: 'center' } },
                      '\u2014'
                    )
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          flash(e);
                          del(i);
                        },
                        style: {
                          background: '#2a1515',
                          border: '1px solid ' + C.rd + '44',
                          borderRadius: 5,
                          color: C.rd,
                          cursor: 'pointer',
                          padding: '5px 6px',
                          fontFamily: MO,
                          fontSize: 11,
                        },
                      },
                      '\u2715'
                    ),
                h('div',{className:'dps-timer-log-association'},
                  h(TimerProjectPicker,{choices:projectChoices,value:r,onChange:ref=>updateAssociation(i,ref),label:'Project/task for session '+(i+1)}),
                  r.source!=='dept'&&h(Btn,{onClick:()=>splitRow(i),disabled:r.needsReview||r.duration<2},'Split'),
                  h(Btn,{onClick:()=>navigator.clipboard.writeText('- '+labelForLogType(r.type)+'\n- '+(defByLogType.get(r.type)?.description||''))},'Copy'))
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                flexWrap:'wrap',gap:6,
                borderTop: '1px solid ' + C.bo,
                flexShrink: 0,
              },
            },
            /*#__PURE__*/ React.createElement(Btn, { onClick: add }, '+ Add Session'),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 10, alignItems: 'center' } },
              saved &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 12, color: C.gr } },
                  '\u2713 Saved'
                ),
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: save, disabled: saved },
                '\uD83D\uDCBE Save Changes'
              ),
              /*#__PURE__*/ React.createElement(Btn, { onClick: onClose }, 'Close')
            )
          )
        ),
    noteEditIdx !== null &&
      rows[noteEditIdx] &&
      /*#__PURE__*/ React.createElement(TimerLogNoteModal, {
        value: rows[noteEditIdx].notes || '',
        onClose: () => setNoteEditIdx(null),
        onSave: (v) => {
          upField(noteEditIdx, 'notes', v);
          setNoteEditIdx(null);
        },
      })
  );
}
