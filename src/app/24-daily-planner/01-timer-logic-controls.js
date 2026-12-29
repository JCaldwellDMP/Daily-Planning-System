// ── Section 31: Daily Planner Root ──

/** Persist a checkpoint plus a wall-clock anchor, instead of accumulating a saved second counter.
 * Older running timers had no anchor; retain the greater of their stored elapsed and wall time.
 */
function plannerTimerIsRunning(state,day,key,now=Date.now()) {
  if(state[key+'Run-'+day]!==true||day!==localISO(new Date(now)))return false;
  const start=state[key+'Start-'+day],anchor=state[key+'Anchor-'+day];
  const valid=value=>Number.isFinite(value)&&value<=now&&localISO(new Date(value))===day;
  // Legacy sessions may have only a start or an anchor, but neither may point to a different day.
  return (valid(start)||valid(anchor))&&(start==null||valid(start))&&(anchor==null||valid(anchor));
}
function clearExpiredPlannerTimers(state,now=Date.now(),defs=[]) {
  let next=state;
  for(const [storageKey,running] of Object.entries(state)){
    const match=/^(.+)Run-(\d{4}-\d{2}-\d{2})$/.exec(storageKey);
    if(running!==true||!match)continue;
    const [,key,day]=match;
    if(plannerTimerIsRunning(state,day,key,now))continue;
    if(next===state)next={...state};
    const started=state[key+'Start-'+day], anchored=state[key+'Anchor-'+day];
    const start=Number.isFinite(started)&&localISO(new Date(started))===day?started:Number.isFinite(anchored)&&localISO(new Date(anchored))===day?anchored:null;
    const today=localISO(new Date(now));
    if(day<today && start!==null) {
      const midnight=new Date(start); midnight.setHours(24,0,0,0);
      const end=+midnight, elapsed=end-start;
      const legacy={away:{id:'away',logType:'Away'},train:{id:'training',logType:'Training'},watch:{id:'watching',logType:'Watching'},pull:{id:'pull',logType:'Pull Calls'}};
      const def=defs.find(d=>d.key===key)||state[key+'Definition-'+day]||legacy[key]||{id:key,logType:key};
      const id='midnight-'+key+'-'+day, logKey='timerLogs-'+day;
      const existing=next[logKey]||[];
      if(elapsed>0 && !existing.some(row=>row.id===id)){
        const dt=new Date(start), fmt=String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0');
        next[logKey]=[...existing,{id,timerId:def.id,type:def.logType,startTime:fmt,endTime:'00:00',duration:Math.round(elapsed/60000),elapsedMs:elapsed,startedAt:start,endedAt:end,needsReview:true,autoStoppedAt:end,...(state[key+'Association-'+day]||{})}];
        const target=new Date(end);while(target.getDay()===0||target.getDay()===6)target.setDate(target.getDate()+1);
        const targetDay=typeof workdayNextWorking==='function'?workdayNextWorking(next,localISO(target)):localISO(target), taskKey='tasks-'+targetDay, taskId='review-'+id;
        const tasks=next[taskKey]||[];
        if(!tasks.some(task=>task.id===taskId))next[taskKey]=[...tasks,{id:taskId,text:'Review unfinished '+(def.label||def.logType)+' timer',source:'timer-review',priority:'High',timerReview:{date:day,id}}];
      }
    }
    next[storageKey]=false;next[key+'Ms-'+day]=0;
    next[key+'Start-'+day]=null;next[key+'Anchor-'+day]=null;
  }
  return next;
}
function plannerTimerElapsed(state, day, key, now) {
  const stored=Number(state[key+'Ms-'+day]);
  const base=Number.isFinite(stored)?Math.max(0,stored):0;
  if(state[key+'Run-'+day]!==true)return base;
  if(!plannerTimerIsRunning(state,day,key,now))return 0;
  const anchor=state[key+'Anchor-'+day];
  if(Number.isFinite(anchor))return base+Math.max(0,now-anchor);
  const start=state[key+'Start-'+day];
  return Math.max(base,Number.isFinite(start)?now-start:0);
}
function plannerRunningTimerDay(state,key,now=Date.now()) {
  const today=localISO(new Date(now));
  return plannerTimerIsRunning(state,today,key,now)?today:null;
}
function adjustPlannerTimer(state, day, key, delta, now) {
  if(!Number.isFinite(delta))return state;
  const fresh=clearExpiredPlannerTimers(state,now);
  if(day!==localISO(new Date(now)))return fresh;
  const running=plannerTimerIsRunning(fresh,day,key,now);
  return {...fresh,[key+'Ms-'+day]:Math.max(0,plannerTimerElapsed(fresh,day,key,now)+delta*60000),
    ...(running?{[key+'Anchor-'+day]:now}:{})};
}
function togglePlannerTimer(state, day, def, now, id, defs = [def], association = null) {
  state=clearExpiredPlannerTimers(state,now,defs);
  if(day!==localISO(new Date(now)))return {state,log:null};
  const key = def.key;
  if (!plannerTimerIsRunning(state,day,key,now)) {
    // Work timers are independent; Away alone is exclusive.
    for (const other of defs) {
      if (other.key !== key && (def.role==='away'||def.id==='away'||def.key==='away'||other.role==='away'||other.id==='away'||other.key==='away') && plannerTimerIsRunning(state,day,other.key,now)) {
        state=togglePlannerTimer(state,day,other,now,id+'-'+other.id,[]).state;
      }
    }
    return { state: { ...state, [key + 'Run-' + day]: true, [key + 'Start-' + day]: now,
      [key + 'Anchor-' + day]: now, [key+'Association-'+day]: association, [key+'Definition-'+day]: {id:def.id,logType:def.logType,label:def.label}, [key + 'Ms-' + day]: plannerTimerElapsed(state, day, key, now) }, log: null };
  }
  const elapsed = plannerTimerElapsed(state, day, key, now);
  const duration = Math.round(elapsed / 60000);
  const savedStart = state[key + 'Start-' + day];
  const start = Number.isFinite(savedStart) ? savedStart : now - elapsed;
  const fmt = (ts) => {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  const log = elapsed > 0 ? { id, type: def.logType, timerId: def.id,
    startTime: fmt(start), endTime: fmt(now), duration,elapsedMs:elapsed,startedAt:start,endedAt:now, ...(state[key+'Association-'+day]||{}) } : null;
  const logKey = 'timerLogs-' + day;
  return { state: { ...state, [key + 'Ms-' + day]: 0, [key + 'Run-' + day]: false,
    [key + 'Start-' + day]: null, [key + 'Anchor-' + day]: null, [key+'Association-'+day]:null,
    [logKey]: log ? [...(state[logKey] || []), log] : state[logKey] || [] }, log };
}

// Owns daily task and schedule state, timers, summaries, and shared agent data. It also connects
// Settings actions to the storage and restore functions.

/**
 * TimerCtrl — individual timer control widget (Away / Training / Watchlist / Pull).
 * Displays elapsed milliseconds, start/stop toggle, and ±15s adjustment buttons.
 * @param {string} type - Timer type label (e.g. "Away", "Training").
 * @param {number} ms - Current elapsed milliseconds.
 * @param {boolean} running - True if this timer is currently ticking.
 * @param {string} color - Accent color for the timer display.
 * @param {Function} timerToggle - Start/stop toggle callback.
 * @param {Function} timerAdj - Adjust timer by ±ms callback.
 * @param {Function} flash - Flash a DOM element (passed from parent scope).
 * @param {boolean} isCompact - Compact layout mode flag.
 * @param {Function} fmtMs - Millisecond formatter (passed from parent scope).
 */
function timerTooltipPosition(anchor, tooltip, viewportWidth, viewportHeight) {
  const margin=8,gap=8;
  const clamp=(value,limit)=>Math.max(margin,Math.min(value,limit));
  const left=clamp(anchor.left+(anchor.width-tooltip.width)/2,viewportWidth-tooltip.width-margin);
  const below=anchor.bottom+gap,above=anchor.top-gap-tooltip.height;
  const preferBelow=below+tooltip.height<=viewportHeight-margin||above<margin;
  const top=clamp(preferBelow?below:above,viewportHeight-tooltip.height-margin);
  return {left,top};
}
function TimerCtrl({type,label,fullName,description,ms,currentMs,running,color,timerToggle,flash,isCompact,fmtMs,runningDay,totalDate}) {
  const anchorRef=React.useRef(null), tooltipRef=React.useRef(null), delayRef=React.useRef(null);
  const [showTooltip,setShowTooltip]=React.useState(false);
  const tooltipId=React.useId();
  const cancelTooltip=()=>{clearTimeout(delayRef.current);delayRef.current=null;setShowTooltip(false);};
  const scheduleTooltip=()=>{clearTimeout(delayRef.current);delayRef.current=setTimeout(()=>{delayRef.current=null;setShowTooltip(true);},400);};
  React.useEffect(()=>()=>clearTimeout(delayRef.current),[]);
  React.useLayoutEffect(()=>{
    if(!showTooltip)return;
    const place=()=>{
      const anchor=anchorRef.current,tip=tooltipRef.current;
      if(!anchor||!tip)return;
      const rect=anchor.getBoundingClientRect();
      if(!rect.width||!rect.height){cancelTooltip();return;}
      const viewportWidth=document.documentElement.clientWidth,viewportHeight=document.documentElement.clientHeight;
      if(rect.bottom<0||rect.top>viewportHeight||rect.right<0||rect.left>viewportWidth){cancelTooltip();return;}
      const point=timerTooltipPosition(rect,tip.getBoundingClientRect(),viewportWidth,viewportHeight);
      tip.style.left=point.left+'px';tip.style.top=point.top+'px';tip.style.visibility='visible';
    };
    place();
    window.addEventListener('resize',place);
    window.addEventListener('scroll',place,true);
    return ()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
  },[showTooltip,fullName,label,description]);
  const rgb = /^#[0-9a-f]{6}$/i.test(color) ? parseInt(color.slice(1),16) : 0x444444;
  const light = (299*((rgb>>16)&255)+587*((rgb>>8)&255)+114*(rgb&255))/1000 > 150;
  const ink=light?'#121212':'#ffffff';
  const h=React.createElement, size=isCompact?76:94;
  const titleText=label||fullName||type,longest=Math.max(...titleText.split(/\s+/).map(word=>word.length));
  const labelSize=Math.min(isCompact?10:11,Math.max(7,(size-12)/Math.max(1,longest)/0.66));
  return h(React.Fragment,null,h('button',{
    ref:anchorRef,
    type:'button', onClick:e=>{cancelTooltip();flash(e);timerToggle(type);}, 'aria-label':(running?'Stop ':'Start ')+(fullName||label||type),
    'aria-pressed':running,'aria-describedby':showTooltip?tooltipId:undefined,
    onMouseEnter:scheduleTooltip,onMouseLeave:cancelTooltip,
    onFocus:e=>{if(e.currentTarget.matches(':focus-visible'))scheduleTooltip();},onBlur:cancelTooltip,
    onKeyDown:e=>{if(e.key==='Escape'&&(showTooltip||delayRef.current!==null)){e.stopPropagation();cancelTooltip();}},
    style:{width:size,height:size,flex:'0 0 auto',padding:4,background:color,color:ink,border:running?'3px solid '+ink:'1px solid '+color,
      borderRadius:7,display:'flex',flexDirection:'column',justifyContent:'space-between',alignItems:'center',fontFamily:MO,cursor:'pointer',overflow:'hidden',boxSizing:'border-box'}
  },h('span',{style:{fontSize:labelSize,fontWeight:700,overflowWrap:'normal',wordBreak:'normal',lineHeight:1.1,textAlign:'center',maxHeight:'2.4em',overflow:'hidden'}},(running?'▶ ':'')+titleText),
    h('span',{style:{display:'flex',flexDirection:'column',alignItems:'center',fontSize:9,lineHeight:1.1}},'Current',h('b',{style:{fontSize:isCompact?10:12}},fmtMs(currentMs||0))),
    h('span',{style:{display:'flex',flexDirection:'column',alignItems:'center',fontSize:9,lineHeight:1.1}},'Total',h('b',{style:{fontSize:isCompact?10:12}},fmtMs(ms||0)))),
    showTooltip&&ReactDOM.createPortal(h('div',{ref:tooltipRef,id:tooltipId,role:'tooltip',
      style:{position:'fixed',left:0,top:0,visibility:'hidden',zIndex:10000,pointerEvents:'none',
        width:'max-content',maxWidth:'min(320px, calc(100vw - 16px))',maxHeight:'calc(100vh - 16px)',overflow:'auto',
        background:C.su,color:C.tx,border:'1px solid '+color,borderRadius:7,padding:'10px 12px',
        boxShadow:'0 8px 24px #0008',fontFamily:MO,fontSize:12,lineHeight:1.4,overflowWrap:'anywhere'}},
      h('div',{style:{fontWeight:700,marginBottom:4}},fullName||label||type),
      h('div',{style:{whiteSpace:'pre-wrap'}},typeof description==='string'&&description.trim()?description:'No description saved.')
    ),document.body));
}
/** Tests a calendar day against a routine’s active dates and weekly or monthly recurrence. */


/* Workday clock: separate from activity timers and payroll. All punches are local timestamps. */
function workdaySettings(state) {
 const s=state.workdaySettings||{};
 return {start:s.start||'08:00',end:s.end||'17:00',lunch:Number.isInteger(s.lunch)?s.lunch:60,days:Array.isArray(s.days)?s.days:[1,2,3,4,5],classes:Array.isArray(s.classes)?s.classes:[]};
}
function workdayMinute(text) {
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(text))&&text!=='24:00')return null;
 const [h,m]=text.split(':').map(Number);return h*60+m;
}
function workdayAt(date,time) {
 const m=workdayMinute(time);if(m===null)return NaN;
 const d=new Date(date+'T00:00:00');d.setMinutes(m);return +d;
}
function workdayTime(date,ts) {
 const d=new Date(ts);if(localISO(d)!==date)return '24:00';
 return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
}
function workdayRecord(state,date) {
 const existing=state['workday-'+date];if(existing)return existing;
 const s=workdaySettings(state),weekday=new Date(date+'T12:00:00').getDay();
 return {version:1,plan:{start:s.start,end:s.end,lunch:s.lunch,working:s.days.includes(weekday)},punches:[],leave:[],needsReview:false};
}
function workdayStatus(record) {
 const last=record.punches.at(-1)?.type;
 return last==='in'||last==='lunch-end'?'working':last==='lunch-start'?'lunch':'off';
}
function workdayValidate(record,date,now=Date.now()) {
 const lo=workdayAt(date,'00:00'),hi=workdayAt(date,'24:00');
 const plan=record.plan||{},start=workdayMinute(plan.start),end=workdayMinute(plan.end);
 if(start===null||end===null||end<=start||!Number.isInteger(plan.lunch)||plan.lunch<0||plan.lunch>end-start||typeof plan.working!=='boolean')return 'Invalid planned shift or lunch duration.';
 let status='off',last=lo;
 for(const p of record.punches){
  if(!Number.isFinite(p.at)||p.at<last||p.at<lo||p.at>hi||p.at>now||p.at===hi&&p.type!=='out'&&p.type!=='lunch-end')return 'Punch times must be chronological, within the selected day, and not in the future.';
  if(p.type==='in'&&status==='off')status='working';
  else if(p.type==='lunch-start'&&status==='working')status='lunch';
  else if(p.type==='lunch-end'&&status==='lunch')status='working';
  else if(p.type==='out'&&status==='working')status='off';
  else return 'Invalid punch sequence: use Clock In, Start Lunch, End Lunch, Clock Out.';
  last=p.at;
 }
 if(date<localISO(new Date(now))&&status!=='off')return 'Past days require a clock-out; use 24:00 for midnight.';
 const seen=new Set();
 for(const entry of record.leave){
  const a=workdayMinute(entry.start),b=workdayMinute(entry.end);
  if(!entry.id||seen.has(entry.id)||!entry.label?.trim()||a===null||b===null||a>=b||typeof entry.confirmed!=='boolean'||!['pto','sick','holiday','day-off','other','unpaid-personal','paid-personal'].includes(entry.kind))return 'Invalid leave entry.';
  if(entry.confirmed&&workdayAt(date,entry.end)>now)return 'Future leave may be planned, not confirmed.';
  seen.add(entry.id);
 }
 for(let i=0;i<record.leave.length;i++)for(let j=i+1;j<record.leave.length;j++){
  const a=record.leave[i],b=record.leave[j];
  if(workdayMinute(a.start)<workdayMinute(b.end)&&workdayMinute(b.start)<workdayMinute(a.end))return 'Leave entries overlap. Adjust the times before saving.';
 }
 return '';
}
function workdayIntervals(record,date,now=Date.now()) {
 const hi=Math.min(now,workdayAt(date,'24:00')),work=[],lunch=[],attendance=[];
 let start=null,meal=null;
 for(const p of record.punches){
  if(p.type==='in'){start=p.at;meal=null;}
  else if(p.type==='lunch-start'&&start!==null){if(p.at>start)work.push([start,p.at]);meal=p.at;start=null;}
  else if(p.type==='lunch-end'&&meal!==null){if(p.at>meal)lunch.push([meal,p.at]);meal=null;start=p.at;}
  else if(p.type==='out'&&start!==null){if(p.at>start)work.push([start,p.at]);start=null;}
 }
 if(start!==null&&hi>start)work.push([start,hi]);
 if(meal!==null&&hi>meal)lunch.push([meal,hi]);
 attendance.push(...work,...lunch);
 return {work,lunch,attendance};
}
function workdayReconcile(state,defs,date,now=Date.now()) {
 const record=state['workday-'+date];if(!record)return null;
 const {work,lunch,attendance}=workdayIntervals(record,date,now),plan=record.plan;
 const leave=record.leave.map(l=>({...l,a:workdayAt(date,l.start),b:workdayAt(date,l.end)}));
 const plannedA=workdayAt(date,plan.start),plannedB=workdayAt(date,plan.end);
 const rows=[];
 for(const row of state['timerLogs-'+date]||[]){
  const a=Number.isFinite(row.startedAt)&&localISO(new Date(row.startedAt))===date?row.startedAt:workdayAt(date,row.startTime);
  const duration=Number.isFinite(row.elapsedMs)?row.elapsedMs:Number(row.duration)*60000;
  if(Number.isFinite(a)&&duration>0)rows.push({a,b:Math.min(workdayAt(date,'24:00'),a+duration),away:row.type==='Away'||defs.some(d=>d.logType===row.type&&d.role==='away'),review:!!row.needsReview,kind:row.timerId||row.type});
 }
 for(const def of defs){if(plannerTimerIsRunning(state,date,def.key,now)){const a=state[def.key+'Start-'+date]??state[def.key+'Anchor-'+date];rows.push({a,b:Math.min(now,a+plannerTimerElapsed(state,date,def.key,now)),away:def.role==='away'||def.id==='away',review:false,kind:def.id});}}
 const hit=(list,a,b)=>list.some(([x,y])=>x<b&&y>a);
 const boundaries=[...new Set([plannedA,plannedB,...attendance.flat(),...leave.flatMap(l=>[l.a,l.b]),...rows.flatMap(r=>[r.a,r.b])])].filter(Number.isFinite).sort((a,b)=>a-b);
 const r={clocked:true,net:0,elapsed:0,lunch:0,work:0,away:0,untracked:0,unconfirmed:0,concurrent:0,outside:0,leaveConflict:0,overtime:0,plannedLeave:0,expected:0,leaveTotals:Object.create(null),timeline:[],needsReview:!!record.needsReview,open:workdayStatus(record)!=='off'};
 let scheduled=0,scheduledLeave=0;
 const plannedLunch=workdayScheduledLunch(state,date),plannedMeal=plannedLunch?[workdayAt(date,plannedLunch[0]),workdayAt(date,plannedLunch[1])]:null;
 for(let i=1;i<boundaries.length;i++){
  const a=boundaries[i-1],b=boundaries[i],min=(b-a)/60000;if(min<=0)continue;
  const inPlan=plan.working&&a>=plannedA&&b<=plannedB;
  const abs=leave.find(l=>l.a<b&&l.b>a),confirmedAbs=abs?.confirmed&&abs.kind!=='paid-personal',meal=hit(lunch,a,b),inWork=hit(work,a,b),logged=rows.filter(x=>x.a<b&&x.b>a);
  if(inPlan){scheduled+=min;if(abs&&abs.kind!=='paid-personal')scheduledLeave+=min;}
  if(abs?.confirmed){const k=abs.kind==='other'?'Other: '+abs.label:abs.kind;r.leaveTotals[k]=(r.leaveTotals[k]||0)+min;}
  if(inWork||meal)r.elapsed+=min;
  if(meal)r.lunch+=min;
  if((confirmedAbs&&(inWork||logged.some(x=>!x.away)))||(meal&&logged.some(x=>!x.away&&!x.review)))r.leaveConflict+=min;
  const paidPersonal=abs?.confirmed&&abs.kind==='paid-personal';
  const actual=inWork&&!confirmedAbs;
  const active=logged.filter(x=>!x.review),away=active.some(x=>x.away)||paidPersonal,working=active.filter(x=>!x.away);
  let type='';if(actual){
   r.net+=min;
   if(!inPlan)r.overtime+=min;
   if(away){r.away+=min;type='away';}
   else if(working.length){r.work+=min;type='work';if(new Set(working.map(x=>x.kind)).size>1)r.concurrent+=min;}
   else if(logged.some(x=>x.review)){r.unconfirmed+=min;type='review';}
   else {r.untracked+=min;type='untracked';}
  }else if(meal){type='lunch';}
  else if(confirmedAbs){type='leave';}
  else if(logged.length){r.outside+=min;type='outside';}
  if(type){const prior=r.timeline.at(-1);if(prior?.type===type&&prior.end===a)prior.end=b;else r.timeline.push({type,start:a,end:b});}
 }
 r.plannedLeave=scheduledLeave;
 // Default lunch is a planned allowance, not a fabricated punch. Full-day leave consumes the shift, not the lunch allowance.
 const overlapLunch=plannedMeal?leave.filter(l=>l.kind!=='paid-personal').reduce((n,l)=>n+Math.max(0,Math.min(l.b,plannedMeal[1],plannedB)-Math.max(l.a,plannedMeal[0],plannedA))/60000,0):0;
 r.expected=Math.max(0,scheduled-scheduledLeave-Math.min(Math.max(0,plan.lunch-overlapLunch),Math.max(0,scheduled-scheduledLeave)));
 for(const l of leave)if(l.confirmed&&l.kind!=='paid-personal'){const k=l.kind==='other'?'Other: '+l.label:l.kind;const deduction=l.a<=plannedA&&l.b>=plannedB?plan.lunch:plannedMeal?Math.max(0,Math.min(l.b,plannedMeal[1])-Math.max(l.a,plannedMeal[0]))/60000:0;r.leaveTotals[k]=Math.max(0,r.leaveTotals[k]-deduction);}
 r.actualKnown=record.punches.length>0||(!r.expected&&record.leave.some(l=>l.confirmed));
 return r;
}
function workdayNonworking(state,date) {
 const r=workdayRecord(state,date),p=r.plan;
 if(!p.working)return true;
 const a=workdayMinute(p.start),b=workdayMinute(p.end);
 const covered=r.leave.filter(l=>l.kind!=='paid-personal').reduce((n,l)=>n+Math.max(0,Math.min(b,workdayMinute(l.end))-Math.max(a,workdayMinute(l.start))),0);
 return covered>=Math.max(1,b-a);
}
function workdayNextWorking(state,date) {
 const d=new Date(date+'T12:00:00');for(let i=0;i<366;i++){if(!workdayNonworking(state,localISO(d)))return localISO(d);d.setDate(d.getDate()+1);}return date;
}
function clearExpiredWorkdays(state,now=Date.now()) {
 const today=localISO(new Date(now));let next=state;
 for(const [key,record] of Object.entries(state)){
  if(!key.startsWith('workday-')||!record?.punches?.length)continue;
  const date=key.slice(8),status=workdayStatus(record);if(!isPlannerDate(date)||date>=today||status==='off')continue;
  const end=workdayAt(date,'24:00'),punches=[...record.punches,...(status==='lunch'?[{type:'lunch-end',at:end}]:[]),{type:'out',at:end}];
  next={...next,[key]:{...record,punches,needsReview:true,autoStoppedAt:end}};
  const target=workdayNextWorking(next,today),taskKey='tasks-'+target,id='review-workday-'+date,tasks=next[taskKey]||[];
  if(!tasks.some(t=>t.id===id))next[taskKey]=[...tasks,{id,text:'Review unfinished Workday Clock for '+date,priority:'High',source:'workday-review',timerReview:{date,id}}];
 }
 return next;
}
function workdayAction(state,date,action,now,defs,id) {
 state=clearExpiredWorkdays(clearExpiredPlannerTimers(state,now,defs),now);
 if(date!==localISO(new Date(now)))return state;
 const record=workdayRecord(state,date),status=workdayStatus(record);
 if(!((action==='in'&&status==='off')||(action==='out'&&status!=='off')||(action==='lunch-start'&&status==='working')||(action==='lunch-end'&&status==='lunch')))return state;
 const punches=[...record.punches,...(action==='out'&&status==='lunch'?[{type:'lunch-end',at:now}]:[]),{type:action,at:now}];
 if(action==='out'||action==='lunch-start')for(const def of defs)if(plannerTimerIsRunning(state,date,def.key,now))state=togglePlannerTimer(state,date,def,now,id+'-'+def.id,[]).state;
 return {...state,['workday-'+date]:{...record,punches}};
}
function workdayToggleActivity(state,date,def,now,id,defs,association) {
 const running=plannerTimerIsRunning(state,date,def.key,now),status=workdayStatus(workdayRecord(state,date));
 if(!running&&status==='lunch')return {state,log:null};
 if(!running&&status==='off'&&def.role!=='away'&&def.id!=='away')state=workdayAction(state,date,'in',now,defs,id+'-clock');
 return togglePlannerTimer(state,date,def,now,id,defs,association);
}
function workdayDueTasks(state,date) {
 const ids=new Set();
 for(const [k,tasks] of Object.entries(state))if(k.startsWith('tasks-')&&Array.isArray(tasks)){
  const d=k.slice(6),done=new Set((state['done-'+d]||[]).map(String));
  for(const t of tasks)if(t.dueDate===date&&!done.has(String(t.id))&&!t.subtaskMovedTo)ids.add(String(t.carrySrcId||t.id));
 }
 return ids.size;
}
function workdayScheduledLunch(state,date) {
 const slots=Object.entries(state['time-'+date]||{}).filter(([,items])=>slotArr(items).some(i=>String(typeof i==='string'?i:i?.text||'').trim().toLowerCase().startsWith('lunch'))).map(([slot])=>slotToMin(slot)).filter(Number.isFinite).sort((a,b)=>a-b);
 if(!slots.length)return null;
 let end=slots[0]+15;for(const s of slots.slice(1)){if(s!==end)break;end+=15;}
 const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');return [fmt(slots[0]),fmt(end)];
}

function workdayQuickFields(record,date) {
 const types=record.punches.map(p=>p.type).join(',');
 if(!['','in','in,out','in,lunch-start','in,lunch-start,lunch-end','in,lunch-start,lunch-end,out'].includes(types))return null;
 return ['in','lunch-start','lunch-end','out'].map(type=>{const p=record.punches.find(x=>x.type===type);return p?workdayTime(date,p.at):'';});
}
function workdayQuickRecord(record,date,fields) {
 if(!workdayQuickFields(record,date))return null;
 const punches=['in','lunch-start','lunch-end','out'].flatMap((type,i)=>{
  if(!fields[i])return [];
  const prior=record.punches.find(p=>p.type===type),at=prior&&workdayTime(date,prior.at)===fields[i]?prior.at:workdayAt(date,fields[i]);
  return [{...prior,type,at}];
 });
 return {...record,punches};
}
function workdayBatchDates(start,end,today) {
 if(!isPlannerDate(start)||!isPlannerDate(end)||start>end||end>=today)return [];
 const dates=[],d=new Date(start+'T12:00:00');
 while(localISO(d)<=end&&dates.length<63){dates.push(localISO(d));d.setDate(d.getDate()+1);}
 return dates.length<=62?dates:[];
}
function workdayBatchRows(state,dates) {
 return dates.map(date=>{const r=workdayRecord(state,date),fields=workdayQuickFields(r,date);
  return {date,fields:fields||['','','',''],kind:'work',selected:false,locked:!fields||!!r.leave.length,base:JSON.stringify(r),existing:!!r.punches.length,plan:r.plan};
 });
}
function workdayBatchPlan(state,rows,now=Date.now()) {
 const records={},errors=[],replacements=[],bases={},seen=new Set();
 for(const row of rows.filter(r=>r.selected)){
  const {date,fields,kind}=row,r=workdayRecord(state,date);let next;
  const fail=msg=>errors.push(date+': '+msg);
  if(!isPlannerDate(date)||date>=localISO(new Date(now))||seen.has(date)){fail('Choose a unique past date.');continue;}seen.add(date);
  if(row.base!==JSON.stringify(r)){fail('Record changed. Reload the date range.');continue;}
  if(!workdayQuickFields(r,date)||r.leave.length){fail('Existing split shift or leave: edit in Daily or Leave.');continue;}
  if(kind==='work'){
   if(!fields[0]||!fields[3]||!!fields[1]!==!!fields[2]){fail('Enter clock in and out, and both lunch times or neither.');continue;}
   next=workdayQuickRecord(r,date,fields);
   if(JSON.stringify(next.punches)===JSON.stringify(r.punches)&&!r.needsReview)continue;
   if(r.punches.length)replacements.push(date);
  }else{
   if(!['pto','holiday','day-off','sick'].includes(kind)){fail('Unknown classification.');continue;}
   if(r.punches.length){fail('Existing punches cannot be replaced with leave in Batch Entry.');continue;}
   if(kind==='day-off'){if(!r.plan.working)continue;next={...r,plan:{...r.plan,working:false}};}
   else next={...r,leave:[{id:'batch-leave-'+date,kind,label:({pto:'PTO / Vacation',holiday:'Holiday',sick:'Sick Leave'})[kind],start:r.plan.start,end:r.plan.end,confirmed:true}]};
  }
  const error=workdayValidate(next,date,now);if(error){fail(error);continue;}
  if(next.punches.some((p,i)=>i&&p.at<=next.punches[i-1].at)){fail('Punch times must increase.');continue;}
  records[date]={...next,needsReview:false};bases[date]=row.base;
 }
 return {records,errors,replacements,bases};
}
function workdayBatchPaste(text,rows) {
 const byDate=new Map(rows.map(r=>[r.date,r])),updates=new Map(),errors=[];
 const time=v=>{v=v.trim();if(!v)return '';const m=v.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);if(!m)return null;let h=+m[1];if(m[3]){if(h<1||h>12)return null;h=h%12+(m[3].toUpperCase()==='PM'?12:0);}const t=String(h).padStart(2,'0')+':'+m[2];return workdayMinute(t)===null?null:t;};
 for(const line of text.trim().split(/\r?\n/)){
  if(!line.trim())continue;const c=line.split('\t');if(/^date$/i.test(c[0].trim()))continue;
  let date=c[0].trim();const md=date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(md)date=md[3]+'-'+md[1].padStart(2,'0')+'-'+md[2].padStart(2,'0');
  const row=byDate.get(date),fields=c.slice(1,5).map(time);
  if(!row||row.locked||c.length!==5||fields.some(x=>x===null)||updates.has(date)){errors.push('Invalid, duplicate, locked, or out-of-range row: '+date);continue;}
  updates.set(date,{...row,selected:true,kind:'work',fields});
 }
 return {errors,rows:errors.length?rows:rows.map(r=>updates.get(r.date)||r)};
}

function WorkdayClockHeader({state,date,defs,now,onAction,onOpen}) {
 const h=React.createElement,r=workdayRecord(state,date),status=workdayStatus(r),m=workdayReconcile(state,defs,date,now);
 return h('div',{style:{marginTop:5,display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'},'aria-label':'Workday Clock'},
 h('strong',{style:{color:status==='working'?C.gr:status==='lunch'?C.yl:C.mu,fontSize:11}},status==='working'?'Clocked in':status==='lunch'?'Lunch':'Clocked out'),
 m?.actualKnown&&h('span',{style:{color:C.gr,fontSize:11}},fmtMs(m.net*60000)+' net'),
 status==='off'?h('button',{style:snapshotButtonStyle,onClick:()=>onAction('in')},'Clock In'):h(React.Fragment,null,h('button',{style:snapshotButtonStyle,onClick:()=>onAction(status==='lunch'?'lunch-end':'lunch-start')},status==='lunch'?'End Lunch':'Start Lunch'),h('button',{style:{...snapshotButtonStyle,color:C.rd},onClick:()=>onAction('out')},'Clock Out')),
 h('button',{style:snapshotButtonStyle,onClick:onOpen},'Workday Log'));
}

function WorkdayBatchEditor({state,date,now,onSave,onDirty,onOpenDate}) {
 const h=React.createElement,today=localISO(new Date(now)),yesterday=new Date(today+'T12:00:00');yesterday.setDate(yesterday.getDate()-1);
 const last=localISO(yesterday),first=new Date(last+'T12:00:00');first.setDate(first.getDate()-6);
 const [start,setStart]=useState(localISO(first)),[end,setEnd]=useState(last),[rows,setRows]=useState(()=>workdayBatchRows(state,workdayBatchDates(localISO(first),last,today))),[paste,setPaste]=useState(''),[message,setMessage]=useState(''),[changed,setChanged]=useState(false);
 const field={background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:4,padding:6,fontFamily:MO,width:'100%',boxSizing:'border-box'};
 const update=next=>{setRows(next);setChanged(true);onDirty(true);setMessage('');};
 const load=()=>{const dates=workdayBatchDates(start,end,today);if(!dates.length){setMessage('Choose up to 62 consecutive past days.');return;}if(changed&&!window.confirm('Discard unsaved batch edits?'))return;setRows(workdayBatchRows(state,dates));setChanged(false);onDirty(false);setMessage('');};
 const patch=(d,attrs)=>update(rows.map(r=>r.date===d?{...r,...attrs}:r));
 const standard=()=>update(rows.map(r=>{if(!r.selected||r.locked||r.kind!=='work')return r;const p=r.plan,a=workdayMinute(p.start),b=workdayMinute(p.end),scheduled=workdayScheduledLunch(state,r.date),mid=Math.floor((a+b-p.lunch)/2),fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');const meal=p.lunch?(scheduled&&workdayMinute(scheduled[0])>=a&&workdayMinute(scheduled[1])<=b&&workdayMinute(scheduled[1])-workdayMinute(scheduled[0])===p.lunch?scheduled:[fmt(mid),fmt(mid+p.lunch)]):['',''];return {...r,fields:[p.start,...meal,p.end]};}));
 const preview=workdayBatchPlan(state,rows,now);
 const save=()=>{if(preview.errors.length){setMessage(preview.errors.join(' • '));return;}const count=Object.keys(preview.records).length;if(!count){setMessage('No changed selected dates.');return;}if(preview.replacements.length&&!window.confirm('Replace existing punches on '+preview.replacements.join(', ')+'? Other records will be preserved.'))return;if(!onSave(preview.records,preview.bases)){setMessage('Records changed or could not be validated. Reload the range and try again.');return;}setRows(rows.map(r=>preview.records[r.date]?{...r,selected:false,base:JSON.stringify(preview.records[r.date]),existing:!!preview.records[r.date].punches.length,locked:!!preview.records[r.date].leave.length,plan:preview.records[r.date].plan}:r));setChanged(false);onDirty(false);setMessage('Saved '+count+' workday'+(count===1?'':'s')+'.');};
 const net=r=>{if(r.kind!=='work')return '—';const [a,b,c,d]=r.fields.map(workdayMinute);return a!==null&&d!==null&&d>a&&((b===null&&c===null)||(b!==null&&c!==null&&a<b&&b<c&&c<d))?fmtMs((d-a-(b===null?0:c-b))*60000):'—';};
 return h('section',{className:'dps-workday-batch'},
 h('div',{style:{display:'flex',gap:8,alignItems:'end',flexWrap:'wrap',marginBottom:10}},h('label',null,'From',h('input',{style:field,type:'date',value:start,max:last,'aria-label':'Batch start date',onChange:e=>setStart(e.target.value)})),h('label',null,'Through',h('input',{style:field,type:'date',value:end,max:last,'aria-label':'Batch end date',onChange:e=>setEnd(e.target.value)})),h(Btn,{onClick:load},'Load dates'),h(Btn,{onClick:()=>update(rows.map(r=>({...r,selected:!r.locked&&r.plan.working})))},'Select workdays'),h(Btn,{onClick:()=>update(rows.map(r=>({...r,selected:false})))},'Clear selection'),h(Btn,{onClick:standard},'Apply standard hours')),
 h('p',{style:{color:C.mu,fontSize:12,margin:'6px 0'}},'Select dates to save. Standard hours use each day’s plan and its scheduled lunch, or a centered lunch if none is scheduled. Verify actual times before saving.'),
 h('div',{style:{overflowX:'auto'}},h('table',{style:{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:760}},h('thead',null,h('tr',null,['Save','Date','Classification','Clock in','Lunch out','Lunch in','Clock out','Net','Status'].map(x=>h('th',{key:x,style:{textAlign:'left',padding:5,color:C.mu}},x)))),h('tbody',null,rows.map((r,i)=>h('tr',{key:r.date,style:{borderTop:'1px solid '+C.bo}},h('td',{style:{padding:4}},h('input',{type:'checkbox','aria-label':'Select '+r.date,checked:r.selected,disabled:r.locked,onChange:e=>patch(r.date,{selected:e.target.checked})})),h('td',{style:{whiteSpace:'nowrap'}},r.date),h('td',{style:{padding:4}},h('select',{style:field,value:r.kind,disabled:r.locked,'aria-label':'Classification '+r.date,onChange:e=>patch(r.date,{kind:e.target.value,selected:true})},[['work','Work'],['pto','PTO'],['holiday','Holiday'],['sick','Sick'],['day-off','Nonworking']].map(([k,l])=>h('option',{key:k,value:k},l)))),...r.fields.map((v,j)=>h('td',{key:j,style:{padding:3}},h('input',{style:{...field,minWidth:64},type:'text',value:v,placeholder:'HH:MM','aria-label':['Clock in','Lunch out','Lunch in','Clock out'][j]+' '+r.date,disabled:r.locked||r.kind!=='work',onChange:e=>patch(r.date,{selected:true,fields:r.fields.map((x,k)=>j===k?e.target.value:x)})}))),h('td',{style:{whiteSpace:'nowrap',color:C.gr}},net(r)),h('td',{style:{padding:4,whiteSpace:'nowrap'}},r.locked?h(Btn,{onClick:()=>onOpenDate(r.date)},'Review day'):h(React.Fragment,null,h('span',{style:{color:r.existing?C.yl:C.mu}},r.existing?'Existing':r.plan.working?'New':'Nonworking'),i>0&&h(Btn,{onClick:()=>patch(r.date,{fields:[...rows[i-1].fields],kind:'work',selected:true}),disabled:rows[i-1].locked||rows[i-1].kind!=='work'},'Copy previous')))))))),
 h('details',{style:{marginTop:10}},h('summary',{style:{cursor:'pointer',color:C.te}},'Paste from Excel (date + four times)'),h('p',{style:{fontSize:12,color:C.mu}},'Tab-separated columns: date, clock in, lunch out, lunch in, clock out. Use YYYY-MM-DD or M/D/YYYY, with HH:MM or AM/PM times. Empty lunch cells are allowed.'),h('textarea',{value:paste,onChange:e=>setPaste(e.target.value),style:{...field,minHeight:70},'aria-label':'Paste workday rows',placeholder:'2026-12-18\t08:00\t12:00\t13:00\t17:00'}),h(Btn,{onClick:()=>{const result=workdayBatchPaste(paste,rows);if(result.errors.length)setMessage(result.errors.join(' • '));else{update(result.rows);setPaste('');}}},'Apply pasted rows')),
 h('div',{style:{marginTop:10,color:preview.errors.length?C.yl:C.mu,fontSize:12}},preview.errors.length?preview.errors.join(' • '):Object.keys(preview.records).length+' changed date(s) ready to save'+(preview.replacements.length?' · '+preview.replacements.length+' existing punch record(s) require confirmation':'')),
 h('div',{style:{position:'sticky',bottom:0,background:C.su,padding:'10px 0',display:'flex',gap:10,alignItems:'center'}},h(Btn,{onClick:save,disabled:!!preview.errors.length||!Object.keys(preview.records).length},'Save all changes'),h('span',{role:'status',style:{color:message.startsWith('Saved')?C.gr:C.yl}},message),changed&&h('span',{style:{color:C.mu}},'Unsaved batch edits')));
}
function WorkdayLogModal({state,defs,date,onDate,onSave,onSaveBatch,onSettings,onClose,now}) {
 const h=React.createElement,record=workdayRecord(state,date),[draft,setDraft]=useState(()=>JSON.parse(JSON.stringify(record))),[settings,setSettings]=useState(()=>workdaySettings(state)),[err,setErr]=useState(''),[newKind,setNewKind]=useState('pto'),[label,setLabel]=useState(''),[newStart,setNewStart]=useState(record.plan.start),[newEnd,setNewEnd]=useState(record.plan.end),[newConfirmed,setNewConfirmed]=useState(false),[newPunch,setNewPunch]=useState('in'),[newTime,setNewTime]=useState('08:00'),[custom,setCustom]=useState('');
 const [tab,setTab]=useState('Daily'),[advanced,setAdvanced]=useState(false),[dirty,setDirty]=useState(false),[batchDirty,setBatchDirty]=useState(false),[quickInput,setQuickInput]=useState(null);
 const edit=next=>{setQuickInput(null);setDraft(next);setDirty(true);setErr('');};
 const changeDate=d=>{if(!isPlannerDate(d))return;if((dirty||batchDirty)&&!window.confirm('Discard unsaved workday edits?'))return;onDate(d);};
 const close=()=>{if((!dirty&&!batchDirty)||window.confirm('Discard unsaved workday edits?'))onClose();};
 const kinds=[['pto','PTO / Vacation'],['sick','Sick Leave'],['holiday','Holiday'],['day-off','Scheduled Day Off'],['unpaid-personal','Unpaid Personal'],['paid-personal','Paid Personal'],['other','Other Leave']];
 const events=[['in','Clock In'],['lunch-start','Start Lunch'],['lunch-end','End Lunch'],['out','Clock Out']];
 const field={background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:6,fontFamily:MO,maxWidth:'100%'};
 const fmt=m=>fmtMs(Math.round(m*60000));
 const save=()=>{const candidate=quickInput?workdayQuickRecord(draft,date,quickInput):draft;const result=!candidate?'Invalid punch sequence.':workdayValidate(candidate,date,now)||((quickInput&&candidate.punches.some((p,i)=>i&&p.at<=candidate.punches[i-1].at))?'Punch times must increase.':'');if(result){setErr(result);return;}if(quickInput&&draft.punches.length&&!candidate.punches.length&&!window.confirm('Remove all punches on '+date+'?'))return;if(!onSave(date,{...candidate,needsReview:false})){setErr('Stop active activity timers before editing today’s punches.');return;}setDraft({...candidate,needsReview:false});setQuickInput(null);setDirty(false);setErr('Saved');};
 const quickCandidate=quickInput&&workdayQuickRecord(draft,date,quickInput);const metricDraft=quickCandidate&&!workdayValidate(quickCandidate,date,now)?quickCandidate:draft;const m=workdayReconcile({...state,['workday-'+date]:metricDraft},defs,date,now);
 const scheduled=workdayScheduledLunch(state,date);
 const canConfirm=scheduled&&workdayAt(date,scheduled[1])<=now;
 const confirmLunch=()=>{if(!canConfirm)return;if(quickInput){setErr('Save clock punches before confirming scheduled lunch.');return;}const start=workdayAt(date,scheduled[0]),end=workdayAt(date,scheduled[1]);const punches=[...draft.punches,{type:'lunch-start',at:start},{type:'lunch-end',at:end}].sort((a,b)=>a.at-b.at);const next={...draft,punches};const error=workdayValidate(next,date,now);if(error){setErr('Add or correct clock-in/out punches first. '+error);return;}edit(next);};

 const quick=quickInput||workdayQuickFields(draft,date);
 const switchTab=t=>{if(t===tab)return;if(quickInput){setErr('Save quick punch edits before switching tabs.');return;}if(t==='Batch Entry'&&dirty){setErr('Save or discard daily edits before batch entry.');return;}if(tab==='Batch Entry'&&batchDirty){if(!window.confirm('Discard unsaved batch edits?'))return;setBatchDirty(false);}setTab(t);setErr('');};
 const sectionStyle={background:C.ca,padding:12,borderRadius:6,marginBottom:10};
 return h(Modal,{onClose:close,width:1200},h('div',{className:'dps-workday-modal',style:{padding:16,maxHeight:'82vh',overflowY:'auto',fontFamily:MO}},
 h('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}},h('h2',{style:{margin:0,flex:1,fontSize:20}},'Workday Log'),tab!=='Batch Entry'&&h('input',{type:'date',style:field,value:date,onChange:e=>changeDate(e.target.value),'aria-label':'Workday date'}),h(Btn,{onClick:close},'Close workday log')),
 h('div',{style:{display:'flex',gap:6,margin:'12px 0',flexWrap:'wrap'},role:'tablist','aria-label':'Workday views'},['Daily','Batch Entry','Leave','Settings'].map(t=>h('button',{key:t,role:'tab','aria-selected':t===tab,onClick:()=>switchTab(t),style:{...field,cursor:'pointer',borderColor:t===tab?C.te:C.bo,color:t===tab?C.te:C.tx,padding:'8px 16px'}},t))),
 h('p',{style:{fontSize:11,color:C.mu,margin:'6px 0 12px'}},'Personal planning only — not the official company time clock.'),
 tab==='Daily'&&h(React.Fragment,null,
 h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:8,marginBottom:12}},[['Net clocked',m.net,C.gr],['Expected',m.expected,C.bl],['Untracked',m.untracked,C.yl],['Lunch',m.lunch,C.mu]].map(([l,v,c])=>h('div',{key:l,style:{...sectionStyle,margin:0}},h('div',{style:{color:C.mu,fontSize:12}},l),h('strong',{style:{fontSize:22,color:c}},m.actualKnown||l==='Expected'?fmt(v):'—')))),
  (m.outside>0||m.leaveConflict>0||draft.needsReview||m.open&&date!==localISO(new Date(now)))&&h('p',{role:'alert',style:{color:C.yl}},'Review: '+(draft.needsReview?'midnight clock-out needs confirmation. ':'')+(m.outside?'Timer time outside actual punches: '+fmt(m.outside)+'. ':'')+(m.leaveConflict?'Work/leave or lunch conflict: '+fmt(m.leaveConflict)+'.':'') ),

 h('section',{style:sectionStyle},h('h3',{style:{margin:'0 0 8px'}},'Clock punches'),quick?h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:8}},quick.map((value,j)=>h('label',{key:j,style:{display:'grid',gap:5,color:C.mu}},['Clock in','Lunch out','Lunch in','Clock out'][j],h('input',{type:'text',value,placeholder:'HH:MM',style:{...field,width:'100%',boxSizing:'border-box',fontSize:16},'aria-label':['Clock in','Lunch out','Lunch in','Clock out'][j],onChange:e=>{const fields=[...quick];fields[j]=e.target.value;setQuickInput(fields);setDirty(true);setErr('');}})))):h('p',{style:{color:C.yl}},'Multiple shifts or advanced punches. Edit using Advanced details below.'),
  scheduled&&h('div',{style:{marginTop:8,color:C.mu}},'Scheduled lunch '+scheduled.join('–')+' (not actual until confirmed) ',h(Btn,{disabled:!canConfirm,onClick:confirmLunch},'Confirm scheduled lunch')),

 h('p',{style:{color:C.mu,fontSize:11}},'Use 24-hour times (HH:MM or 24:00 for midnight).')),
 h(Btn,{onClick:()=>{if(quickInput){setErr('Save quick punch edits before opening advanced details.');return;}setAdvanced(x=>!x);}},advanced?'Hide advanced details':'Advanced details'),
 (advanced||!quick)&&h('section',{style:{marginTop:10}},
  h('section',{style:{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center',padding:'8px 0'}},h('strong',null,'Planned shift'),h('label',null,h('input',{type:'checkbox',checked:draft.plan.working,onChange:e=>edit({...draft,plan:{...draft.plan,working:e.target.checked}})}),'Working day'),h('label',null,'Start ',h('input',{type:'time',style:field,value:draft.plan.start,onChange:e=>edit({...draft,plan:{...draft.plan,start:e.target.value}}),'aria-label':'Planned shift start'})),h('label',null,'End ',h('input',{type:'time',style:field,value:draft.plan.end,onChange:e=>edit({...draft,plan:{...draft.plan,end:e.target.value}}),'aria-label':'Planned shift end'})),h('label',null,'Lunch min ',h('input',{type:'number',min:0,max:480,style:{...field,width:75},value:draft.plan.lunch,onChange:e=>edit({...draft,plan:{...draft.plan,lunch:Number(e.target.value)}}),'aria-label':'Planned lunch minutes'}))),

 h('div',{style:{display:'flex',gap:12,flexWrap:'wrap',fontSize:12,color:C.mu}},'Tracked work: '+fmt(m.work),'Away: '+fmt(m.away),'Overtime: '+fmt(m.overtime)),
  h('h3',{style:{marginBottom:4}},'Time reconciliation'),
 h('div',{style:{position:'relative',height:18,background:C.bo,borderRadius:4}},m.timeline.map((t,i)=>{const base=workdayAt(date,'00:00'),span=workdayAt(date,'24:00')-base;return h('div',{key:i,title:t.type+' '+workdayTime(date,t.start)+'–'+workdayTime(date,t.end),style:{position:'absolute',top:0,bottom:0,left:(t.start-base)/span*100+'%',width:(t.end-t.start)/span*100+'%',background:({work:C.gr,away:C.rd,untracked:C.yl,lunch:'#7c879b',leave:C.pu,review:C.or,outside:'#f97316'})[t.type]}})})),
 h('div',{style:{display:'flex',gap:12,flexWrap:'wrap',fontSize:11,margin:'5px 0'}},Object.entries({Work:C.gr,Away:C.rd,Untracked:C.yl,Lunch:'#7c879b',Leave:C.pu,Review:C.or,'Outside punches':'#f97316'}).map(([k,c])=>h('span',{key:k,style:{color:c}},'■ '+k))),
 h('h3',null,'Punch history'),
 draft.punches.map((p,i)=>h('div',{key:i,style:{display:'flex',gap:6,alignItems:'center',marginBottom:4}},h('select',{style:field,value:p.type,onChange:e=>edit({...draft,punches:draft.punches.map((x,j)=>i===j?{...x,type:e.target.value}:x)}),'aria-label':'Punch type '+(i+1)},events.map(([k,l])=>h('option',{key:k,value:k},l))),h('input',{style:field,value:workdayTime(date,p.at),onChange:e=>{const v=workdayAt(date,e.target.value);if(Number.isFinite(v))edit({...draft,punches:draft.punches.map((x,j)=>i===j?{...x,at:v}:x)});},type:workdayTime(date,p.at)==='24:00'?'text':'time','aria-label':'Punch time '+(i+1)}),h('span',{style:{color:C.mu,fontSize:10}},p.at===draft.autoStoppedAt?'Midnight auto-stop':''),h(Btn,{onClick:()=>edit({...draft,punches:draft.punches.filter((_,j)=>j!==i)})},'Remove punch'))),
 h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},h('select',{style:field,value:newPunch,onChange:e=>setNewPunch(e.target.value),'aria-label':'New punch type'},events.map(([k,l])=>h('option',{key:k,value:k},l))),h('input',{style:field,value:newTime,onChange:e=>setNewTime(e.target.value),placeholder:'HH:MM or 24:00','aria-label':'New punch time'}),h(Btn,{onClick:()=>{const at=workdayAt(date,newTime);if(!Number.isFinite(at)){setErr('Enter a valid time (HH:MM or 24:00).');return;}edit({...draft,punches:[...draft.punches,{type:newPunch,at}].sort((a,b)=>a.at-b.at)});}},'Add punch')))),
 tab==='Batch Entry'&&h(WorkdayBatchEditor,{state,date,now,onSave:(records,bases)=>{const ok=onSaveBatch(records,bases);if(ok&&records[date])setDraft(JSON.parse(JSON.stringify(records[date])));return ok;},onDirty:setBatchDirty,onOpenDate:d=>{if(batchDirty&&!window.confirm('Discard unsaved batch edits?'))return;setBatchDirty(false);if(d===date)setTab('Daily');else onDate(d);}}),
 tab==='Leave'&&h('section',{style:sectionStyle},
  h('h3',null,'Leave and nonworking time'),
 (draft.leave.length||!draft.plan.working)&&h('p',{style:{color:C.yl,fontSize:11}},workdayDueTasks(state,date)+' open tasks due on this leave / nonworking date. Review due dates in To-Do.'),
 draft.leave.map(l=>h('div',{key:l.id,style:{display:'flex',gap:8,alignItems:'center',marginBottom:5,flexWrap:'wrap'}},h('strong',null,l.label),h('input',{type:'time',style:field,value:l.start,onChange:e=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,start:e.target.value}:x)}),'aria-label':'Edit '+l.label+' start'}),h('input',{type:'time',style:field,value:l.end,onChange:e=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,end:e.target.value}:x)}),'aria-label':'Edit '+l.label+' end'}),h('label',null,h('input',{type:'checkbox',checked:l.confirmed,onChange:e=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,confirmed:e.target.checked}:x)})}),'Actual / confirmed'),h(Btn,{onClick:()=>edit({...draft,leave:draft.leave.filter(x=>x.id!==l.id)})},'Remove leave'))),
 h('div',{style:{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}},
 h('select',{style:field,value:newKind,onChange:e=>setNewKind(e.target.value),'aria-label':'Leave classification'},kinds.map(([k,l])=>h('option',{key:k,value:k},l)),settings.classes.map(k=>h('option',{key:'custom:'+k,value:'custom:'+k},k))),
 newKind==='other'&&h('input',{style:field,value:label,onChange:e=>setLabel(e.target.value),placeholder:'Leave label'}),
 h('input',{type:'time',style:field,value:newStart,onChange:e=>setNewStart(e.target.value),'aria-label':'Leave start'}),h('input',{type:'time',style:field,value:newEnd,onChange:e=>setNewEnd(e.target.value),'aria-label':'Leave end'}),
 h(Btn,{onClick:()=>{setNewStart(draft.plan.start);setNewEnd(draft.plan.end);}},'Full day'),
 h('label',null,h('input',{type:'checkbox',checked:newConfirmed,onChange:e=>setNewConfirmed(e.target.checked)}),'Actual / confirmed'),
 h(Btn,{onClick:()=>{const kind=newKind.startsWith('custom:')?'other':newKind,name=newKind.startsWith('custom:')?newKind.slice(7):newKind==='other'?label.trim():kinds.find(x=>x[0]===newKind)?.[1];if(!name){setErr('Enter a leave label.');return;}edit({...draft,leave:[...draft.leave,{id:nid(),kind,label:name,start:newStart,end:newEnd,confirmed:newConfirmed}]});}},'Add leave')),
 h('p',{style:{color:C.mu,fontSize:11}},'Planned leave adjusts expected hours; confirmed leave contributes to usage. No PTO balance is calculated. Work timers do not run during lunch.')),
 tab==='Settings'&&h('section',{style:sectionStyle},h('h3',{style:{marginTop:0}},'Default schedule'),
  h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}},h('label',null,'Start ',h('input',{type:'time',style:field,value:settings.start,onChange:e=>setSettings({...settings,start:e.target.value}),'aria-label':'Default work start'})),h('label',null,'End ',h('input',{type:'time',style:field,value:settings.end,onChange:e=>setSettings({...settings,end:e.target.value}),'aria-label':'Default work end'})),h('label',null,'Lunch minutes ',h('input',{type:'number',min:0,max:480,style:{...field,width:75},value:settings.lunch,onChange:e=>setSettings({...settings,lunch:Number(e.target.value)}),'aria-label':'Default lunch minutes'}))),
 h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',margin:'8px 0'}},['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>h('label',{key:d},h('input',{type:'checkbox',checked:settings.days.includes(i),onChange:e=>setSettings({...settings,days:e.target.checked?[...settings.days,i]:settings.days.filter(x=>x!==i)})}),d))),
 h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},h('input',{style:field,placeholder:'Custom leave classification',value:custom,onChange:e=>setCustom(e.target.value)}),h(Btn,{onClick:()=>{if(custom.trim()&&!settings.classes.includes(custom.trim()))setSettings({...settings,classes:[...settings.classes,custom.trim()]});setCustom('');}},'Add classification'),h('span',null,settings.classes.join(' · '))),
 h(Btn,{onClick:()=>{const a=workdayMinute(settings.start),b=workdayMinute(settings.end);if(a===null||b===null||b<=a||!Number.isInteger(settings.lunch)||settings.lunch<0||settings.lunch>b-a){setErr('Invalid default schedule');return;}onSettings(settings);setErr('Default settings saved. Existing workday plans are unchanged.');}},'Save defaults')),
 tab!=='Batch Entry'&&h('div',{style:{position:'sticky',bottom:0,background:C.su,padding:'10px 0',display:'flex',gap:8,alignItems:'center'}},(tab==='Daily'||tab==='Leave')&&h(Btn,{onClick:save},'Save workday'),h('span',{role:'status',style:{color:err==='Saved'?C.gr:C.yl}},err),dirty&&h('span',{style:{color:C.mu}},'Unsaved changes'))));
}
