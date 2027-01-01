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
        next[logKey]=timerWriteConfirmed(next,day,{id,timerId:def.id,type:def.logType,startTime:fmt,endTime:'00:00',duration:Math.round(elapsed/60000),elapsedMs:elapsed,startedAt:start,endedAt:end,needsReview:true,autoStoppedAt:end,...(state[key+'Association-'+day]||{})})[logKey];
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
    [logKey]: log ? timerWriteConfirmed(state,day,log)[logKey] : state[logKey] || [] }, log };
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
function timerHeaderRows(defs) {
  const split=Math.floor(defs.length/2);
  return [defs.slice(0,split),defs.slice(split)];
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
  const h=React.createElement, size=isCompact?76:94,height=isCompact?76:78;
  const titleText=label||fullName||type,longest=Math.max(...titleText.split(/\s+/).map(word=>word.length));
  const labelSize=Math.min(isCompact?10:11,Math.max(7,(size-12)/Math.max(1,longest)/0.66));
  return h(React.Fragment,null,h('button',{
    ref:anchorRef,
    type:'button', onClick:e=>{cancelTooltip();flash(e);timerToggle(type);}, 'aria-label':(running?'Stop ':'Start ')+(fullName||label||type),
    'aria-pressed':running,'aria-describedby':showTooltip?tooltipId:undefined,
    onMouseEnter:scheduleTooltip,onMouseLeave:cancelTooltip,
    onFocus:e=>{if(e.currentTarget.matches(':focus-visible'))scheduleTooltip();},onBlur:cancelTooltip,
    onKeyDown:e=>{if(e.key==='Escape'&&(showTooltip||delayRef.current!==null)){e.stopPropagation();cancelTooltip();}},
    style:{width:size,height,flex:'0 0 auto',padding:'2px 4px',background:color,color:ink,border:running?'3px solid #ffffff':'1px solid '+color,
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
function workdayNormalizeTime(value) {
 const v=String(value??'').trim();if(!v)return '';
 const m=v.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);if(!m)return null;
 let h=Number(m[1]),min=Number(m[2]);if(min>59)return null;
 if(m[3]){if(h<1||h>12)return null;h=h%12+(m[3].toUpperCase()==='PM'?12:0);}
 if(h>24||h===24&&min!==0)return null;
 return String(h).padStart(2,'0')+':'+m[2];
}
function workdayMinute(text) {
 const t=workdayNormalizeTime(text);if(!t)return null;
 const [h,m]=t.split(':').map(Number);return h*60+m;
}
/** Per-day override only; actual punches and leave remain untouched. */
function workdayLunchOverride(record,skip) {
 const previous=record.lunchBeforeSkip;
 if(skip){
  if(!record.plan.working||record.plan.lunch<=0||previous!==undefined||record.punches.some(p=>p.type==='lunch-start'||p.type==='lunch-end'))return record;
  return {...record,lunchBeforeSkip:record.plan.lunch,plan:{...record.plan,lunch:0}};
 }
 if(!Number.isInteger(previous)||previous<=0)return record;
 const {lunchBeforeSkip,...rest}=record;
 const span=workdayMinute(record.plan.end)-workdayMinute(record.plan.start);
 return {...rest,plan:{...record.plan,lunch:record.plan.lunch>0?record.plan.lunch:Math.max(0,Math.min(previous,span))}};
}
function workdayCanonicalRecord(record) {
 const plan={...record.plan,start:workdayNormalizeTime(record.plan.start),end:workdayNormalizeTime(record.plan.end)};
 const leave=record.leave.map(x=>({...x,start:workdayNormalizeTime(x.start),end:workdayNormalizeTime(x.end)}));
 const normalized={...record,plan,leave};
 return normalized.lunchBeforeSkip!==undefined&&(plan.lunch>0||normalized.punches.some(p=>p.type==='lunch-start'||p.type==='lunch-end'))?workdayLunchOverride(normalized,false):normalized;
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
 if(record.lunchBeforeSkip!==undefined&&(!Number.isInteger(record.lunchBeforeSkip)||record.lunchBeforeSkip<=0||record.lunchBeforeSkip>1440||plan.lunch!==0||record.punches.some(p=>p.type==='lunch-start'||p.type==='lunch-end')))return 'Invalid skipped lunch allowance.';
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
 const r={clocked:true,net:0,elapsed:0,lunch:0,work:0,away:0,untracked:0,unconfirmed:0,concurrent:0,outside:0,leaveConflict:0,overtime:0,plannedLeave:0,expected:0,leaveTotals:Object.create(null),categoryMinutes:Object.create(null),timeline:[],needsReview:!!record.needsReview,open:workdayStatus(record)!=='off'};
 let scheduled=0,scheduledLeave=0;
 const plannedLunch=plan.lunch>0?workdayScheduledLunch(state,date):null,plannedMeal=plannedLunch?[workdayAt(date,plannedLunch[0]),workdayAt(date,plannedLunch[1])]:null;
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
   const category=type==='work'?(new Set(working.map(x=>x.kind)).size>1?'concurrent':working[0].kind):type;
   r.categoryMinutes[category]=(r.categoryMinutes[category]||0)+min;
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
// Review details are read-only unless the user explicitly confirms a safe trim.
function workdayOutsideDetails(state,defs,date,now=Date.now()) {
 const record=workdayRecord(state,date),{work,lunch}=workdayIntervals(record,date,now);
 const excluded=[...work,...lunch,...record.leave.filter(l=>l.confirmed&&l.kind!=='paid-personal').map(l=>[workdayAt(date,l.start),workdayAt(date,l.end)])];
 const rows=(state['timerLogs-'+date]||[]).map(row=>({row,running:false}));
 for(const def of defs)if(plannerTimerIsRunning(state,date,def.key,now))rows.push({row:{id:'running-'+def.id,type:def.logType,timerId:def.id,startedAt:state[def.key+'Start-'+date]??state[def.key+'Anchor-'+date],elapsedMs:plannerTimerElapsed(state,date,def.key,now)},running:true});
 return rows.flatMap(({row,running})=>{
  const preciseStart=Number.isFinite(row.startedAt)&&localISO(new Date(row.startedAt))===date,exact=preciseStart&&Number.isFinite(row.elapsedMs);
  const a=preciseStart?row.startedAt:workdayAt(date,row.startTime),duration=Number.isFinite(row.elapsedMs)?row.elapsedMs:Number(row.duration)*60000,b=Math.min(workdayAt(date,'24:00'),running?now:Infinity,a+duration);
  if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return [];
  const cuts=[...new Set([a,b,...excluded.flat().filter(t=>t>a&&t<b)])].sort((x,y)=>x-y);
  const outside=cuts.slice(1).flatMap((end,i)=>excluded.some(([x,y])=>x<end&&y>cuts[i])?[]:[[cuts[i],end]]);
  if(!outside.length)return [];
  const intersections=work.map(([x,y])=>[Math.max(a,x),Math.min(b,y)]).filter(([x,y])=>y>x);
  const trim=exact&&!running&&Number.isFinite(row.endedAt)&&row.endedAt===a+duration&&b===row.endedAt&&!row.needsReview&&row.source!=='dept'&&!row.draftSourceKey&&!row.trainingSessionId&&!row.trainingGroupId&&!row.trainingRef&&row.timerId!=='training'&&row.type!=='Training'&&intersections.length===1&&intersections[0][1]-intersections[0][0]<duration&&outside.reduce((n,[x,y])=>n+y-x,0)===duration-(intersections[0][1]-intersections[0][0])?intersections[0]:null;
  return [{id:row.id,label:row.type,away:row.type==='Away'||defs.some(d=>d.logType===row.type&&d.role==='away'),a,b,exact,wallEnd:Number.isFinite(row.endedAt)?row.endedAt:null,running,outside,ms:outside.reduce((n,[x,y])=>n+y-x,0),trim,original:row}];
 });
}
function workdayOutsideSignature(record,details) {
 return JSON.stringify([record.punches.map(p=>[p.type,p.at]),details.map(d=>[d.id,d.label,d.away,d.a,d.b,d.outside]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))]);
}
function workdayTrimOutside(state,defs,date,id,expected,now) {
 const detail=workdayOutsideDetails(state,defs,date,now).find(d=>d.id===id);
 if(!detail?.trim||JSON.stringify(detail)!==expected)return {state,error:'Timer or punches changed. Reopen the discrepancy before trimming.'};
 const [a,b]=detail.trim,old=detail.original,key='timerLogs-'+date;
 if((state[key]||[]).filter(r=>r.id===id).length!==1)return {state,error:'Timer identity is ambiguous.'};
 const next={...old,startedAt:a,endedAt:b,startTime:workdayTime(date,a),endTime:workdayTime(date,b),elapsedMs:b-a,duration:Math.round((b-a)/60000),punchTrimHistory:[...(Array.isArray(old.punchTrimHistory)?old.punchTrimHistory:[]),{at:now,startedAt:old.startedAt,endedAt:old.endedAt,elapsedMs:old.elapsedMs,duration:old.duration,startTime:old.startTime,endTime:old.endTime}]};
 return {state:{...state,[key]:state[key].map(r=>r.id===id?next:r)}};
}
function workdayExactTime(date,ts) {
 const d=new Date(ts);return workdayTime(date,ts)+':'+String(d.getSeconds()).padStart(2,'0')+(d.getMilliseconds()?'.'+String(d.getMilliseconds()).padStart(3,'0'):'');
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
 if(action==='lunch-start'&&record.lunchBeforeSkip!==undefined)return state;
 if(!((action==='in'&&status==='off')||(action==='out'&&status!=='off')||(action==='lunch-start'&&status==='working')||(action==='lunch-end'&&status==='lunch')))return state;
 const punches=[...record.punches,...(action==='out'&&status==='lunch'?[{type:'lunch-end',at:now}]:[]),{type:action,at:now}];
 if(action==='out'||action==='lunch-start')for(const def of defs)if(plannerTimerIsRunning(state,date,def.key,now))state=togglePlannerTimer(state,date,def,now,id+'-'+def.id,[]).state;
 const next={...record,punches};
 return {...state,['workday-'+date]:action==='lunch-start'?workdayLunchOverride(next,false):next};
}
function workdayToggleActivity(state,date,def,now,id,defs,association) {
 const running=plannerTimerIsRunning(state,date,def.key,now),status=workdayStatus(workdayRecord(state,date));
 if(!running&&(status==='lunch'||status==='off'&&(def.role==='away'||def.id==='away')))return {state,log:null};
 if(!running&&status==='off'&&def.role!=='away'&&def.id!=='away')state=workdayAction(state,date,'in',now,defs,id+'-clock');
 return togglePlannerTimer(state,date,def,now,id,defs,association);
}
// Guided actions are atomic: no punch or timer changes if the original intent is stale.
function workdayGuidedStart(state,date,def,now,id,defs,association,expectedStatus) {
 const bad=message=>({state,log:null,error:message});
 if(date!==localISO(new Date(now))||!defs.some(d=>d.id===def.id&&d.key===def.key&&!d.retiredDate))return bad('The date or timer has changed.');
 if(plannerTimerIsRunning(state,date,def.key,now)||workdayStatus(workdayRecord(state,date))!==expectedStatus)return bad('The clock or timer has changed. Try again.');
 const next=expectedStatus==='lunch'?workdayAction(state,date,'lunch-end',now,defs,id+'-lunch'):state;
 const started=workdayToggleActivity(next,date,def,now,id,defs,association);
 return plannerTimerIsRunning(started.state,date,def.key,now)?started:bad('The timer could not start; lunch was not changed.');
}
// A correction may keep active activity when the proposed record still covers its entire running interval.
function workdayCorrectionConflicts(state,date,record,now,defs){
 if(date!==localISO(new Date(now)))return [];
 const {work}=workdayIntervals(record,date,now),status=workdayStatus(record);
 return defs.filter(d=>{
  if(!plannerTimerIsRunning(state,date,d.key,now))return false;
  const start=state[d.key+'Start-'+date];
  if(status!=='working'||!Number.isFinite(start)||!work.some(([a,b])=>a<=start&&b>=now))return true;
  return d.role!=='away'&&record.leave.some(l=>l.confirmed&&l.kind!=='paid-personal'&&workdayAt(date,l.start)<now&&workdayAt(date,l.end)>start);
 });
}
// Preserve saved reminder copies and mark only newly completed IDs.
function completeReviewTasks(state,ids,now,includeCopies=false){
 return finishMatchingReviews(state,now,task=>ids.has(task.id)||
   includeCopies&&(ids.has(task.carrySrcId)||ids.has(task.timerReview?.id)));
}
function completeTimerReviews(state,date,resolved,now){
 return finishMatchingReviews(state,now,task=>task.timerReview?.date===date&&resolved.has(task.timerReview.id));
}
function finishMatchingReviews(state,now,matches){
 let next=state;
 for(const [key,rows] of Object.entries(state)){
   if(!key.startsWith('tasks-')||!Array.isArray(rows)||!isPlannerDate(key.slice(6)))continue;
   const day=key.slice(6),done=state['done-'+day]||[],seen=new Set(done.map(String)),values=[...done];
   for(const task of rows){
     if(task.isMainTask||seen.has(String(task.id)))continue;
     if(matches(task)){
       values.push(task.id);seen.add(String(task.id));
     }
   }
   if(values.length!==done.length)next=setPlannerDone(next,day,values,new Date(now),false);
 }
 return next;
}
function workdayGuidedSave(state,date,record,now,defs,base,stopIds=[],id='workday-correction') {
 const error=workdayValidate(record,date,now);
 if(error)return {state,error};
 if(JSON.stringify(workdayRecord(state,date))!==base)return {state,error:'This workday changed since it was opened. Reopen it before saving.'};
 const active=workdayCorrectionConflicts(state,date,record,now,defs);
 if(JSON.stringify(active.map(d=>d.id).sort())!==JSON.stringify([...stopIds].sort()))return {state,error:'Active timers changed. Review the current list and confirm again.'};
 let next=state;
 for(const def of active)next=togglePlannerTimer(next,date,def,now,id+'-'+def.id,[]).state;
 next={...next,['workday-'+date]:record};
 next=completeReviewTasks(next,new Set(['review-workday-'+date]),now);
 return {state:next};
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
  if(workdayNormalizeTime(fields[i])==='')return [];
  const prior=record.punches.find(p=>p.type===type),at=prior&&workdayTime(date,prior.at)===workdayNormalizeTime(fields[i])?prior.at:workdayAt(date,fields[i]);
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
function workdayBatchConflict(state,row) {
 const current=workdayBatchRows(state,[row.date])[0];
 return row.selected&&row.base!==current.base?{current,proposed:row,canKeep:!current.locked&&!(row.kind!=='work'&&current.existing)}:null;
}
function workdayBatchResolve(state,row,expectedBase,choice) {
 const conflict=workdayBatchConflict(state,row);
 if(!conflict||conflict.current.base!==expectedBase)return row;
 if(choice==='refresh')return conflict.current;
 if(choice==='keep'&&conflict.canKeep)return {...conflict.current,selected:true,kind:row.kind,fields:[...row.fields]};
 return row;
}
function workdayBatchPlan(state,rows,now=Date.now()) {
 const records={},errors=[],replacements=[],bases={},seen=new Set();
 for(const row of rows.filter(r=>r.selected)){
  const {date,fields,kind}=row,r=workdayRecord(state,date);let next;
  const fail=msg=>errors.push(date+': '+msg);
  if(!isPlannerDate(date)||date>=localISO(new Date(now))||seen.has(date)){fail('Choose a unique past date.');continue;}seen.add(date);
  if(row.base!==JSON.stringify(r)){fail('Record changed. Review this date to refresh or keep proposed values.');continue;}
  if(!workdayQuickFields(r,date)||r.leave.length){fail('Existing split shift or leave: edit in Daily or Leave.');continue;}
  if(kind==='work'){
   if(fields.some(v=>workdayNormalizeTime(v)===null)){fail('Correct highlighted time fields.');continue;}
   if(!fields[0]||!fields[3]||!!fields[1]!==!!fields[2]){fail('Enter clock in and out, and both lunch times or neither.');continue;}
   next=workdayCanonicalRecord(workdayQuickRecord(r,date,fields));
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
 const time=workdayNormalizeTime;
 for(const line of text.trim().split(/\r?\n/)){
  if(!line.trim())continue;const c=line.split('\t');if(/^date$/i.test(c[0].trim()))continue;
  let date=c[0].trim();const md=date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(md)date=md[3]+'-'+md[1].padStart(2,'0')+'-'+md[2].padStart(2,'0');
  const row=byDate.get(date),fields=c.slice(1,5).map(time);
  if(!row||row.locked||c.length!==5||fields.some(x=>x===null)||updates.has(date)){errors.push('Invalid, duplicate, locked, or out-of-range row: '+date);continue;}
  updates.set(date,{...row,selected:true,kind:'work',fields});
 }
 return {errors,rows:errors.length?rows:rows.map(r=>updates.get(r.date)||r)};
}

function payPeriodAdd(date,days) {
 const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return localISO(d);
}
function payPeriodStart(date) {
 const day=Date.parse(date+'T00:00:00Z'),anchor=Date.parse('2026-12-20T00:00:00Z');
 return new Date(anchor+Math.floor((day-anchor)/1209600000)*1209600000).toISOString().slice(0,10);
}
function payPeriodInfo(state,date,now=Date.now()) {
 const start=payPeriodStart(date),end=payPeriodAdd(start,13),target=payPeriodAdd(start,12),saved=state['payperiod-'+start]||{},approval=saved.targetDate||target;
 const due=saved.deadlineDate||payPeriodAdd(start,15),payday=saved.payday||payPeriodAdd(start,19);
 const time=saved.targetTime||workdayRecord(state,approval).plan.end,deadlineTime=saved.deadlineTime||'09:00';
 const status=saved.status||'pending',today=localISO(new Date(now));
 let reminder=payPeriodAdd(approval,-1);for(let i=0;i<14&&workdayNonworking(state,reminder);i++)reminder=payPeriodAdd(reminder,-1);
 const display=status==='approved'?'Approved':now>workdayAt(due,deadlineTime)?'Overdue':now>workdayAt(approval,time)?'Past target':status==='submitted'?'Submitted':'Pending';
 return {start,end,approval,time,due,deadlineTime,payday,reminder,status,display,today,saved};
}
function payPeriodSummary(state,defs,start,now=Date.now()) {
 const p=payPeriodInfo(state,start,now),rows=[];
 for(let i=0;i<14;i++){
  const date=payPeriodAdd(p.start,i),record=workdayRecord(state,date),existing=!!state['workday-'+date],m=workdayReconcile({...state,['workday-'+date]:record},defs,date,now);
  const first=record.punches.find(x=>x.type==='in'),last=[...record.punches].reverse().find(x=>x.type==='out'),future=date>p.today,plannedOff=workdayNonworking(state,date);
  const issues=[];if(!future&&date<p.today&&!m.actualKnown&&!plannedOff)issues.push('Missing punches');
  if(!future&&m.open&&date<p.today)issues.push('Open shift');
  if(m.needsReview)issues.push('Midnight review');if(m.outside>0)issues.push('Timer outside punches');if(m.leaveConflict>0)issues.push('Leave / lunch conflict');if(m.unconfirmed>0)issues.push('Unconfirmed timer');
  if(record.leave.some(x=>!x.confirmed)&&date<p.today)issues.push('Confirm leave');
  const blocking=issues.filter(x=>x==='Missing punches'||x==='Open shift'||x==='Confirm leave'||x==='Midnight review');
  if(!future&&m.open&&!blocking.includes('Open shift'))blocking.push('Open shift');
  const validation=!future&&workdayValidate(record,date,now);if(validation&&!blocking.includes('Open shift'))blocking.push(validation);
  const details=m.outside>0?workdayOutsideDetails(state,defs,date,now):[],signature=details.length?workdayOutsideSignature(record,details):null;
  const acknowledged=!!signature&&p.saved.timerAcknowledgments?.[date]?.signature===signature&&!details.some(d=>d.running);
  rows.push({blocking,details,signature,acknowledged,date,record,existing,first:first?workdayTime(date,first.at):'',last:last?workdayTime(date,last.at):'',future,plannedOff,m,issues});
 }
 const total=(list)=>list.reduce((acc,r)=>{for(const k of ['net','expected','lunch','untracked','overtime','away','outside','leaveConflict'])acc[k]+=r.m[k];for(const [k,v] of Object.entries(r.m.leaveTotals))acc.leave[k]=(acc.leave[k]||0)+v;acc.issues+=r.issues.length;return acc;},{net:0,expected:0,lunch:0,untracked:0,overtime:0,away:0,outside:0,leaveConflict:0,leave:{},issues:0});
 return {p,rows,total:total(rows),weeks:[total(rows.slice(0,7)),total(rows.slice(7))]};
}
function payPeriodStatusError(summary) {
 const hard=summary.rows.filter(r=>r.blocking.length);
 if(hard.length)return 'Correct incomplete or invalid punches / leave first: '+hard.map(r=>r.date+' ('+r.blocking.join(', ')+')').join('; ');
 const unreviewed=summary.rows.filter(r=>r.m.outside>0&&!r.acknowledged);
 if(unreviewed.length)return 'Review and acknowledge timer discrepancies first: '+unreviewed.map(r=>r.date).join(', ');
 return '';
}
function payPeriodReminderTasks(state,now=Date.now()) {
 const today=localISO(new Date(now)),current=payPeriodStart(today);let next=state;
 const periods=new Set([current,payPeriodAdd(current,-14),...Object.keys(state).filter(k=>/^payperiod-\d{4}-\d{2}-\d{2}$/.test(k)).map(k=>k.slice(10))]);
 for(const start of periods){
  const p=payPeriodInfo(next,start,now),id='review-timecard-'+p.start;
  const existing=Object.entries(next).filter(([k,rows])=>k.startsWith('tasks-')&&Array.isArray(rows)&&rows.some(t=>String(t.id)===id||String(t.carrySrcId)===id||t.timerReview?.id===id));
  if(p.status==='approved'){
   if(existing.length)next=completeReviewTasks(next,new Set([id]),now,true);
   continue;
  }
  // Never manufacture tasks for every historical period. Only the active review window or an explicitly tracked period.
  if(today<p.reminder||start>current||start<'2026-12-20'&&!p.saved.status||start<payPeriodAdd(current,-14)&&!p.saved.status&&!existing.length)continue;
  const active=existing.some(([k,rows])=>rows.some(t=>(String(t.id)===id||String(t.carrySrcId)===id||t.timerReview?.id===id)&&!(next['done-'+k.slice(6)]||[]).includes(t.id)&&!t.subtaskMovedTo));
  if(active){
   const text='Timecard approval: '+p.start+' – '+p.end+' (target '+p.approval+' '+p.time+'; final '+p.due+' '+p.deadlineTime+')';
   for(const [key,rows] of existing){let changed=false;const updated=rows.map(t=>{if((String(t.id)===id||String(t.carrySrcId)===id||t.timerReview?.id===id)&&(t.text!==text||t.dueDate!==p.approval)){changed=true;return {...t,text,dueDate:p.approval,timerReview:{date:p.start,id}};}return t;});if(changed)next={...next,[key]:updated};}continue;
  }
  const day=workdayNextWorking(next,today),key='tasks-'+day,rows=next[key]||[];
  // A manually completed reminder must not create another duplicate; the status of the card remains visible.
  if(existing.length)continue;
  next={...next,[key]:[...rows,{id,text:'Timecard approval: '+p.start+' – '+p.end+' (target '+p.approval+' '+p.time+'; final '+p.due+' '+p.deadlineTime+')',priority:'High',dueDate:p.approval,source:'timecard-review',timerReview:{date:p.start,id}}]};
 }
 return next;
}
function payPeriodUpcoming(state,date,now) {
 const p=payPeriodInfo(state,date,now),prior=payPeriodInfo(state,payPeriodAdd(p.start,-14),now);
 const candidates=[prior,p,payPeriodInfo(state,payPeriodAdd(p.start,14),now)];
 const payday=candidates.map(x=>x.payday).filter(d=>d>=date).sort()[0]||p.payday;
 const target=candidates.filter(x=>x.status!=='approved'&&x.approval>=date).sort((a,b)=>a.approval.localeCompare(b.approval))[0]||p;
 const review=prior.start>='2026-12-20'&&prior.status!=='approved'&&date>=prior.reminder?prior:target;
 return {review,payday};
}
function PayPeriodLink({state,date,now,onOpen,compact=false}) {
 const h=React.createElement,u=payPeriodUpcoming(state,date,now),p=u.review;
 return h('div',{className:'dps-payperiod-link',style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',fontSize:compact?11:13,padding:compact?0:'8px 12px',marginBottom:compact?0:10,background:compact?'transparent':C.ca,borderRadius:6}},
 h('button',{style:{...snapshotButtonStyle,color:C.te},onClick:()=>onOpen(payPeriodStart(date))},'Timecard'),p.start!==payPeriodStart(date)&&h('button',{style:{...snapshotButtonStyle,color:C.yl},onClick:()=>onOpen(p.start)},'Review due period'),
 h('span',{style:{color:p.display==='Overdue'?C.rd:C.yl}},'Approval '+p.approval.slice(5)+' '+p.time+' · '+p.display),
 h('span',{style:{color:C.gr}},'Payday '+u.payday.slice(5)));
}
function PayPeriodModal({state,defs,start,now,onPeriod,onSave,onEdit,onClose,onTrim}) {
 const h=React.createElement,{p,rows,total,weeks}=payPeriodSummary(state,defs,start,now),[editing,setEditing]=useState(false),[override,setOverride]=useState(()=>({targetDate:p.approval,targetTime:p.time,deadlineDate:p.due,deadlineTime:p.deadlineTime,payday:p.payday})),[message,setMessage]=useState(''),[reviewDate,setReviewDate]=useState(null),[workflow,setWorkflow]=useState('View'),[leaveDate,setLeaveDate]=useState(start);
 const fmt=m=>fmtMs(Math.round(m*60000)),field={background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:7,fontFamily:MO};
 const card=(label,val,color)=>h('div',{key:label,className:'dps-timecard-metric',style:{background:C.ca,border:'1px solid '+C.bo}},h('div',{style:{color:C.mu}},label),h('strong',{style:{color}},val));
 const compactBtn=(props,...children)=>h(Btn,{...props,style:{...props.style,padding:'3px 8px'}},...children);
 const setStatus=status=>{const error=status==='pending'?'':payPeriodStatusError({rows});if(error){setMessage(error);return;}const other=rows.flatMap(r=>r.issues.filter(i=>i!=='Timer outside punches'));if(status!=='pending'&&other.length&&!window.confirm('There are '+other.length+' other timecard warnings. Continue with this personal status?'))return;const result=onSave(p.start,{...p.saved,status,statusAt:now},{statusChange:true});setMessage(result===true?'Timecard status saved.':String(result||'Timecard changed. Review again.'));};
 const review=rows.find(r=>r.date===reviewDate);
 const acknowledge=()=>{if(!review?.signature||review.details.some(d=>d.running))return;const result=onSave(p.start,{...p.saved,status:p.status,timerAcknowledgments:{...p.saved.timerAcknowledgments,[review.date]:{signature:review.signature,at:now}}},{ackDate:review.date,signature:review.signature});setMessage(result===true?'Discrepancy acknowledged; punches and timer history unchanged.':String(result||'Review changed.'));if(result===true)setReviewDate(null);};
 const copy=()=>{const lines=['Date\tClock in\tLunch minutes\tClock out\tNet minutes\tExpected minutes\tUntracked minutes\tOvertime minutes\tLeave\tReview',...rows.map(r=>[r.date,r.first,r.m.actualKnown?Math.round(r.m.lunch):'',r.last,r.m.actualKnown?Math.round(r.m.net):'',Math.round(r.m.expected),r.m.actualKnown?Math.round(r.m.untracked):'',Math.round(r.m.overtime),Object.entries(r.m.leaveTotals).map(([k,v])=>k+': '+Math.round(v)+'m').join('; '),r.issues.map(i=>i==='Timer outside punches'&&r.acknowledged?i+' (acknowledged)':i).join('; ')].join('\t'))];clipboardWriteOrSelect(lines.join('\n')).then(ok=>setMessage(ok?'Timecard copied.':'Manual copy available.'));};
 const saveOverride=()=>{const targetTime=workdayNormalizeTime(override.targetTime),deadlineTime=workdayNormalizeTime(override.deadlineTime);if(!isPlannerDate(override.targetDate)||!isPlannerDate(override.deadlineDate)||!isPlannerDate(override.payday)||!targetTime||!deadlineTime||workdayAt(override.targetDate,targetTime)>workdayAt(override.deadlineDate,deadlineTime)||override.targetDate<payPeriodAdd(p.start,-7)||override.deadlineDate>payPeriodAdd(p.end,21)||override.payday<p.start||override.payday>payPeriodAdd(p.end,21)){setMessage('Enter valid exception dates and times; final deadline must follow approval target.');return;}onSave(p.start,{...p.saved,...override,targetTime,deadlineTime,status:p.status});setEditing(false);setMessage('Pay period exceptions saved.');};
 const switchWorkflow=mode=>{if(editing&&!window.confirm('Discard unsaved deadline exceptions?'))return;setEditing(false);setWorkflow(mode);setMessage('');};
 const nav=d=>{if(editing&&!window.confirm('Discard unsaved deadline exceptions?'))return;onPeriod(d);};
 return h(Modal,{onClose:()=>{if(!editing||window.confirm('Discard unsaved deadline exceptions?'))onClose();},width:1680,contentClassName:'dps-timecard-shell'},h('div',{className:'dps-payperiod-modal'},
 h('div',{className:'dps-timecard-header'},h('h2',null,'Timecard'),compactBtn({onClick:()=>nav(payPeriodAdd(p.start,-14))},'‹ Previous period'),compactBtn({onClick:()=>nav(payPeriodStart(p.today))},'Current period'),compactBtn({onClick:()=>nav(payPeriodAdd(p.start,14))},'Next period ›'),compactBtn({onClick:()=>{if(!editing||window.confirm('Discard unsaved deadline exceptions?'))onClose();}},'Close timecard')),
 h('div',{className:'dps-timecard-period'},h('strong',null,p.start+' – '+p.end),h('strong',{style:{color:p.status==='approved'?C.gr:C.yl}},p.display),p.status==='submitted'&&p.display!=='Submitted'&&h('span',{style:{color:C.te}},'Submitted'),h('span',{style:{color:C.mu}},'Personal reconciliation only; official payroll is separate.')),
 h('div',{role:'tablist','aria-label':'Timecard workflow',className:'dps-timecard-actions'},...['View','Edit','Review & approve','PTO / holidays'].map(mode=>h('button',{key:mode,role:'tab','aria-selected':workflow===mode,className:'dps-capture-tab'+(workflow===mode?' active':''),onClick:()=>switchWorkflow(mode)},mode))),
 h('div',{className:'dps-timecard-metrics'},card('Clocked net',fmt(total.net),C.gr),card('Expected net',fmt(total.expected),C.bl),card('Confirmed PTO',fmt(total.leave.pto||0),C.pu),card('Confirmed holiday',fmt(total.leave.holiday||0),C.pu),card('Review issues',String(total.issues),total.issues?C.yl:C.gr)),
 h('div',{className:'dps-timecard-actions'},workflow==='View'&&compactBtn({onClick:copy},'Copy timecard'),workflow==='Edit'&&compactBtn({onClick:()=>{if(editing&&!window.confirm('Discard unsaved deadline exceptions?'))return;if(editing)setOverride({targetDate:p.approval,targetTime:p.time,deadlineDate:p.due,deadlineTime:p.deadlineTime,payday:p.payday});setEditing(v=>!v);}},'Edit deadline exceptions'),workflow==='Review & approve'&&h(React.Fragment,null,compactBtn({onClick:()=>setStatus('pending')},'Mark pending'),compactBtn({onClick:()=>setStatus('submitted')},'Mark submitted'),compactBtn({onClick:()=>setStatus('approved')},'Mark approved'),compactBtn({onClick:copy},'Copy timecard')),h('span',{role:'status',style:{color:C.te}},message)),
 workflow==='Review & approve'&&h('div',{className:'dps-timecard-period'},h('span',null,'Approval '+p.approval+' '+p.time),h('span',null,'Final deadline '+p.due+' '+p.deadlineTime),h('span',null,'Payday '+p.payday),h('span',null,'Untracked '+fmt(total.untracked)),h('span',null,'Outside shift '+fmt(total.overtime))),
 workflow==='Review & approve'&&workdayNonworking(state,p.approval)&&h('div',{className:'dps-timecard-warning',style:{color:C.yl}},'Approval target is a nonworking day. Adjust in Edit if needed.'),
 workflow==='PTO / holidays'&&h('section',{className:'dps-timecard-leave'},h('h3',null,'Leave in this pay period'),h('div',{className:'dps-timecard-actions'},h('label',null,'Date ',h('select',{style:field,value:leaveDate,onChange:e=>setLeaveDate(e.target.value),'aria-label':'Leave date'},rows.map(r=>h('option',{key:r.date,value:r.date},r.date)))),compactBtn({onClick:()=>onEdit(leaveDate,'Leave')},'Add or edit leave')),!rows.some(r=>r.record.leave.length)&&h('p',null,'No recorded leave in this period.'),...rows.filter(r=>r.record.leave.length).map(r=>h('div',{key:r.date,className:'dps-timecard-actions',style:{padding:5,borderBottom:'1px solid '+C.bo}},h('strong',null,r.date),h('span',{style:{flex:1}},r.record.leave.map(l=>l.label+' '+l.start+'–'+l.end+(l.confirmed?' (confirmed)':' (planned)')).join(' · ')),compactBtn({onClick:()=>onEdit(r.date,'Leave')},'Edit leave')))),
 editing&&h('section',{style:{background:C.ca,padding:10,marginBottom:10,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}},...['targetDate','deadlineDate','payday'].map(k=>h('label',{key:k},({targetDate:'Approval date',deadlineDate:'Final deadline date',payday:'Payday'})[k],h('input',{type:'date',style:field,value:override[k],onChange:e=>setOverride({...override,[k]:e.target.value}),'aria-label':k}))),...['targetTime','deadlineTime'].map(k=>h('label',{key:k},k==='targetTime'?'Approval time':'Final deadline time',h('input',{...workdayInputProps(override[k],v=>setOverride({...override,[k]:v}),field),'aria-label':k}))),compactBtn({onClick:saveOverride},'Save exceptions')),
 workflow!=='PTO / holidays'&&h('div',{className:'dps-timecard-weeks'},...[0,1].map(w=>h('section',{key:w,className:'dps-timecard-week'},h('div',{className:'dps-timecard-week-heading'},h('h3',null,'Week '+(w+1)),h('strong',{style:{color:C.gr}},fmt(weeks[w].net)+' clocked · '+fmt(weeks[w].expected)+' expected')),h('div',{className:'dps-timecard-table-wrap'},h('table',{className:'dps-timecard-table'},h('thead',null,h('tr',null,['Date','Clock in','Lunch','Clock out','Net','Expected','Untracked','Leave / review',''].map(k=>h('th',{key:k,style:{textAlign:'left',background:C.ca}},k)))),h('tbody',null,rows.slice(w*7,w*7+7).map(r=>h('tr',{key:r.date,style:{borderBottom:'1px solid '+C.bo,background:r.issues.length?'#33262c':undefined}},...[r.date+' '+new Date(r.date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}),r.first||'—',r.m.actualKnown?fmt(r.m.lunch):'—',r.last||'—',r.m.actualKnown?fmt(r.m.net):'—',fmt(r.m.expected),r.m.actualKnown?fmt(r.m.untracked):'—',r.record.leave.map(l=>l.label+(l.confirmed?'':' (planned)')).concat(r.issues.map(i=>i==='Timer outside punches'&&r.acknowledged?i+' (acknowledged)':i),r.plannedOff&&!r.record.leave.length?['Off']:[],r.future?['Future']:[]).join(' · ')||'—'].map((v,j)=>h('td',{key:j,style:{color:j===4?C.gr:j===7&&r.issues.length?C.yl:C.tx}},v)),h('td',null,workflow==='Review & approve'&&r.m.outside>0&&h('button',{style:{...snapshotButtonStyle,padding:'3px 8px'},onClick:()=>setReviewDate(r.date),title:'Review timer discrepancy '+r.date},r.acknowledged?'Reviewed':'Review timer'),workflow==='Edit'&&compactBtn({onClick:()=>{if(editing&&!window.confirm('Discard unsaved deadline exceptions?'))return;setEditing(false);setOverride({targetDate:p.approval,targetTime:p.time,deadlineDate:p.due,deadlineTime:p.deadlineTime,payday:p.payday});onEdit(r.date,'Daily');}},'Edit day')))))))))),
 h('p',{className:'dps-timecard-note',style:{color:C.mu}},'Clocked time and leave are separate. Outside planned shift is not a payroll overtime calculation. Missing actual punches remain unknown.'),review&&h(GuidedResolution,{title:'Timer discrepancies · '+review.date,detail:'Outside punches: '+fmt(review.m.outside)+'. Acknowledgment preserves the warning and makes no changes to punches or timer history. Away is not working activity.',onClose:()=>setReviewDate(null)},
 ...review.details.map(d=>h('div',{key:d.id,style:{width:'100%',borderBottom:'1px solid '+C.bo,padding:'6px 0'}},h('strong',null,d.label+(d.away?' (Away / non-work)':' (work activity)')),h('div',null,'Reconciled interval: '+workdayExactTime(review.date,d.a)+' – '+workdayExactTime(review.date,d.b)+(d.exact?'':' (estimated from minute-level record)')),d.wallEnd!==null&&d.wallEnd!==d.b&&h('div',{style:{color:C.mu}},'Recorded stop: '+workdayExactTime(review.date,d.wallEnd)+' (elapsed time differs; trim unavailable)'),h('div',{style:{color:C.yl}},'Outside: '+fmtMs(d.ms)+' · '+d.outside.map(([a,b])=>workdayExactTime(review.date,a)+'–'+workdayExactTime(review.date,b)).join(', ')),d.trim&&compactBtn({onClick:()=>{if(!window.confirm('Trim only the time outside punches? Original timer interval will be retained in correction history. No punches will change.'))return;const result=onTrim(review.date,d.id,JSON.stringify(d));setMessage(result===true?'Timer trimmed; original interval retained.':String(result));if(result===true)setReviewDate(null);}},'Trim to punches'))),
 h(Btn,{disabled:!review.signature||review.details.some(d=>d.running),onClick:acknowledge},review.acknowledged?'Acknowledge again':'Acknowledge discrepancy'),h(Btn,{onClick:()=>setReviewDate(null)},'Close review')))); 
}

function WorkdayClockHeader({state,date,viewDate=date,defs,now,onAction,onOpen,onTimecard,onLunchOverride}) {
 const h=React.createElement,r=workdayRecord(state,date),status=workdayStatus(r);
 const viewed=workdayRecord(state,viewDate),viewMetrics=workdayReconcile(state,defs,viewDate,now),first=viewed.punches.find(p=>p.type==='in'),last=[...viewed.punches].reverse().find(p=>p.type==='out');
 const skipped=r.lunchBeforeSkip!==undefined,hasLunch=r.punches.some(p=>p.type==='lunch-start'||p.type==='lunch-end'),u=payPeriodUpcoming(state,date,now),review=u.review;
 return h('div',{className:'dps-clock-inner','aria-label':'Workday Clock'},
 h('div',{className:'dps-clock-status'},
 h('strong',{style:{fontSize:12,letterSpacing:1}},'WORKDAY CLOCK'),
 h('strong',{style:{color:status==='working'?C.gr:status==='lunch'?C.yl:C.mu,fontSize:12}},status==='working'?'● Clocked in':status==='lunch'?'Lunch':'Clocked out'),
 viewDate!==date&&h('span',{style:{color:C.mu,fontSize:11}},'Live · today'),
 skipped&&h('span',{style:{color:C.te,fontSize:11},role:'status'},'Lunch skipped today')),
 h('div',{className:'dps-clock-buttons'},
 status==='off'?h('button',{style:snapshotButtonStyle,onClick:()=>onAction('in')},'Clock In'):h(React.Fragment,null,h('button',{style:{...snapshotButtonStyle,opacity:skipped?0.5:1},disabled:skipped&&status!=='lunch',title:skipped?'Restore Lunch to begin an unpaid lunch':undefined,onClick:()=>onAction(status==='lunch'?'lunch-end':'lunch-start')},status==='lunch'?'End Lunch':skipped?'Lunch Exempt':'Start Lunch'),h('button',{style:{...snapshotButtonStyle,color:C.rd},onClick:()=>onAction('out')},'Clock Out')),
 (skipped||(!hasLunch&&r.plan.lunch>0&&!workdayNonworking(state,date)))&&h('button',{style:{...snapshotButtonStyle,color:C.te,borderColor:C.te+'88'},onClick:()=>onLunchOverride(!skipped),title:skipped?'Restore the original planned lunch for today':'Set only today’s planned lunch allowance to zero'},skipped?'Restore Lunch':'No Lunch Today'),
 h('button',{style:snapshotButtonStyle,onClick:onOpen},'Workday Log'),
 h('button',{style:{...snapshotButtonStyle,color:C.te},onClick:()=>onTimecard(payPeriodStart(viewDate))},'Timecard'),
 review.start!==payPeriodStart(viewDate)&&h('button',{style:{...snapshotButtonStyle,color:C.yl},onClick:()=>onTimecard(review.start)},'Review due period')),
 h('div',{className:'dps-clock-punches','aria-label':'Selected day punches'},fmtShortDate(viewDate)+' · In '+(first?workdayTime(viewDate,first.at):'—')+' · Out '+(last?workdayTime(viewDate,last.at):'—')+' · Net '+(viewMetrics?.actualKnown?fmtMs(viewMetrics.net*60000):'—')),
 h('div',{className:'dps-clock-dates'},h('span',{style:{color:review.display==='Overdue'?C.rd:C.yl}},'Approval '+review.approval.slice(5)+' '+review.time+' · '+review.display),h('span',{style:{color:C.gr}},'Payday '+u.payday.slice(5))));
}

function workdayInputProps(value,onChange,style) {
 const bad=workdayNormalizeTime(value)===null;
 const normalize=()=>{const t=workdayNormalizeTime(value);if(t!==null&&t!==value)onChange(t);};
 return {type:'text',value:value??'',placeholder:'8:00 AM',style:{...style,...(bad?{borderColor:C.rd,outline:'1px solid '+C.rd}:{})},'aria-invalid':bad,onChange:e=>onChange(e.target.value),onBlur:normalize,onKeyDown:e=>{if(e.key==='Enter'){e.preventDefault();normalize();e.currentTarget.blur();}}};
}
function WorkdayBatchEditor({state,date,now,onSave,onDirty,onOpenDate}) {
 const h=React.createElement,today=localISO(new Date(now)),yesterday=new Date(today+'T12:00:00');yesterday.setDate(yesterday.getDate()-1);
 const last=localISO(yesterday),first=new Date(last+'T12:00:00');first.setDate(first.getDate()-6);
 const [start,setStart]=useState(localISO(first)),[end,setEnd]=useState(last),[rows,setRows]=useState(()=>workdayBatchRows(state,workdayBatchDates(localISO(first),last,today))),[paste,setPaste]=useState(''),[message,setMessage]=useState(''),[changed,setChanged]=useState(false),[conflictDate,setConflictDate]=useState(null);
 const field={background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:4,padding:6,fontFamily:MO,width:'100%',boxSizing:'border-box'};
 const update=next=>{setRows(next);setChanged(true);onDirty(true);setMessage('');};
 const load=()=>{const dates=workdayBatchDates(start,end,today);if(!dates.length){setMessage('Choose up to 62 consecutive past days.');return;}if(changed&&!window.confirm('Discard unsaved batch edits?'))return;setRows(workdayBatchRows(state,dates));setChanged(false);onDirty(false);setMessage('');};
 const patch=(d,attrs)=>update(rows.map(r=>r.date===d?{...r,...attrs}:r));
 const standard=()=>update(rows.map(r=>{if(!r.selected||r.locked||r.kind!=='work')return r;const p=r.plan,a=workdayMinute(p.start),b=workdayMinute(p.end),scheduled=workdayScheduledLunch(state,r.date),mid=Math.floor((a+b-p.lunch)/2),fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');const meal=p.lunch?(scheduled&&workdayMinute(scheduled[0])>=a&&workdayMinute(scheduled[1])<=b&&workdayMinute(scheduled[1])-workdayMinute(scheduled[0])===p.lunch?scheduled:[fmt(mid),fmt(mid+p.lunch)]):['',''];return {...r,fields:[p.start,...meal,p.end]};}));
 const preview=workdayBatchPlan(state,rows,now);const conflictRow=rows.find(r=>r.date===conflictDate),conflict=conflictRow&&workdayBatchConflict(state,conflictRow);const selectedNet=rows.filter(r=>r.selected&&r.kind==='work').reduce((sum,r)=>{const [a,b,c,d]=r.fields.map(workdayMinute);return sum+(a!==null&&d!==null&&d>a&&((!r.fields[1]&&!r.fields[2])||(b!==null&&c!==null&&a<b&&b<c&&c<d))?d-a-(b===null?0:c-b):0);},0);
 const save=()=>{if(preview.errors.length){setMessage(preview.errors.join(' • '));return;}const count=Object.keys(preview.records).length;if(!count){setMessage('No changed selected dates.');return;}if(preview.replacements.length&&!window.confirm('Replace existing punches on '+preview.replacements.join(', ')+'? Other records will be preserved.'))return;if(!onSave(preview.records,preview.bases)){setMessage('Records changed or could not be validated. Review highlighted dates; other proposed edits are retained.');return;}setRows(rows.map(r=>preview.records[r.date]?{...r,selected:false,base:JSON.stringify(preview.records[r.date]),existing:!!preview.records[r.date].punches.length,locked:!!preview.records[r.date].leave.length,plan:preview.records[r.date].plan}:r));setChanged(false);onDirty(false);setMessage('Saved '+count+' workday'+(count===1?'':'s')+'.');};
 const net=r=>{if(r.kind!=='work')return '—';const [a,b,c,d]=r.fields.map(workdayMinute);return a!==null&&d!==null&&d>a&&((b===null&&c===null&&!r.fields[1]&&!r.fields[2])||(b!==null&&c!==null&&a<b&&b<c&&c<d))?fmtMs((d-a-(b===null?0:c-b))*60000):'—';};
 return h('section',{className:'dps-workday-batch'},
 h('div',{style:{display:'flex',gap:8,alignItems:'end',flexWrap:'wrap',marginBottom:10}},h('label',null,'From',h('input',{style:field,type:'date',value:start,max:last,'aria-label':'Batch start date',onChange:e=>setStart(e.target.value)})),h('label',null,'Through',h('input',{style:field,type:'date',value:end,max:last,'aria-label':'Batch end date',onChange:e=>setEnd(e.target.value)})),h(Btn,{onClick:load},'Load dates'),h(Btn,{onClick:()=>update(rows.map(r=>({...r,selected:!r.locked&&r.plan.working})))},'Select workdays'),h(Btn,{onClick:()=>update(rows.map(r=>({...r,selected:false})))},'Clear selection'),h(Btn,{onClick:standard},'Apply standard hours')),
 h('p',{style:{color:C.mu,fontSize:12,margin:'6px 0'}},'Select dates to save. Standard hours use each day’s plan and its scheduled lunch, or a centered lunch if none is scheduled. Verify actual times before saving.'),
 h('div',{style:{overflow:'auto',maxHeight:'42vh'}},h('table',{style:{width:'100%',borderCollapse:'collapse',fontSize:12,minWidth:760}},h('thead',null,h('tr',null,['Save','Date','Classification','Clock in','Lunch out','Lunch in','Clock out','Net','Status'].map(x=>h('th',{key:x,style:{position:'sticky',top:0,background:C.su,zIndex:1,textAlign:'left',padding:6,color:C.tx}},x)))),h('tbody',null,rows.map((r,i)=>h('tr',{key:r.date,style:{borderTop:'1px solid '+C.bo,background:preview.errors.some(e=>e.startsWith(r.date+':'))?'#382329':undefined},title:preview.errors.find(e=>e.startsWith(r.date+':'))||''},h('td',{style:{padding:4}},h('input',{type:'checkbox','aria-label':'Select '+r.date,checked:r.selected,disabled:r.locked,onChange:e=>patch(r.date,{selected:e.target.checked})})),h('td',{style:{whiteSpace:'nowrap'}},r.date),h('td',{style:{padding:4}},h('select',{style:field,value:r.kind,disabled:r.locked,'aria-label':'Classification '+r.date,onChange:e=>patch(r.date,{kind:e.target.value,selected:true})},[['work','Work'],['pto','PTO'],['holiday','Holiday'],['sick','Sick'],['day-off','Nonworking']].map(([k,l])=>h('option',{key:k,value:k},l)))),...r.fields.map((v,j)=>h('td',{key:j,style:{padding:3}},h('input',{style:{...field,minWidth:64},...workdayInputProps(v,value=>patch(r.date,{selected:true,fields:r.fields.map((x,k)=>j===k?value:x)}),{...field,minWidth:72}),'aria-label':['Clock in','Lunch out','Lunch in','Clock out'][j]+' '+r.date,disabled:r.locked||r.kind!=='work'}))),h('td',{style:{whiteSpace:'nowrap',color:C.gr}},net(r)),h('td',{style:{padding:4,whiteSpace:'nowrap'}},workdayBatchConflict(state,r)?h(Btn,{onClick:()=>setConflictDate(r.date)},'Review conflict'):r.locked?h(Btn,{onClick:()=>onOpenDate(r.date)},'Review day'):h(React.Fragment,null,h('span',{style:{color:preview.errors.some(e=>e.startsWith(r.date+':'))?C.rd:r.existing?C.yl:C.mu}},preview.errors.some(e=>e.startsWith(r.date+':'))?'Review':r.existing?'Existing':r.plan.working?'New':'Nonworking'),i>0&&h(Btn,{onClick:()=>patch(r.date,{fields:[...rows[i-1].fields],kind:'work',selected:true}),disabled:rows[i-1].locked||rows[i-1].kind!=='work'},'Copy previous')))))))),
 h('details',{style:{marginTop:10,border:'1px solid '+C.bo,padding:8,borderRadius:6}},h('summary',{style:{cursor:'pointer',color:C.te}},'Paste from Excel (date + four times)'),h('p',{style:{fontSize:12,color:C.mu}},'Tab-separated columns: date, clock in, lunch out, lunch in, clock out. Use YYYY-MM-DD or M/D/YYYY, with HH:MM or AM/PM times. Empty lunch cells are allowed.'),h('textarea',{value:paste,onChange:e=>setPaste(e.target.value),style:{...field,minHeight:70},'aria-label':'Paste workday rows',placeholder:'2026-12-18\t08:00\t12:00\t13:00\t17:00'}),h(Btn,{onClick:()=>{const result=workdayBatchPaste(paste,rows);if(result.errors.length)setMessage(result.errors.join(' • '));else{update(result.rows);setPaste('');}}},'Apply pasted rows')),
 h('div',{style:{color:C.gr,fontSize:14,marginTop:10}},'Selected valid work rows: '+fmtMs(selectedNet*60000)+' net'),h('div',{style:{marginTop:6,color:preview.errors.length?C.yl:C.mu,fontSize:12}},preview.errors.length?preview.errors.length+' selected date(s) need correction. See highlighted rows.':Object.keys(preview.records).length+' changed date(s) ready to save'+(preview.replacements.length?' · '+preview.replacements.length+' existing punch record(s) require confirmation':'')),
 h('div',{style:{position:'sticky',bottom:0,background:C.su,padding:'10px 0',display:'flex',gap:10,alignItems:'center'}},h(Btn,{onClick:save,disabled:!!preview.errors.length||!Object.keys(preview.records).length},'Save all changes'),h('span',{role:'status',style:{color:message.startsWith('Saved')?C.gr:C.yl}},message),changed&&h('span',{style:{color:C.mu}},'Unsaved batch edits')),
 conflictDate&&h(GuidedResolution,{title:'Review batch conflict · '+conflictDate,detail:conflict?'The saved record changed after loading. Choose how to resolve only this row. Other proposed edits are retained; no data is written until Save all changes.':'The conflict is no longer current. Close and review the batch.',onClose:()=>setConflictDate(null)},
 conflict&&h('div',{style:{width:'100%'}},h('p',null,'Current: '+(conflict.current.locked?'Split shift or leave — use the day editor':conflict.current.fields.join(' / ')||'No punches')),h('p',null,'Proposed: '+conflict.proposed.kind+' · '+conflict.proposed.fields.join(' / '))),
 conflict&&h(Btn,{onClick:()=>{update(rows.map(r=>r.date===conflictDate?workdayBatchResolve(state,r,conflict.current.base,'refresh'):r));setConflictDate(null);}},'Use current record'),
 conflict?.canKeep&&h(OBtn,{onClick:()=>{update(rows.map(r=>r.date===conflictDate?workdayBatchResolve(state,r,conflict.current.base,'keep'):r));setConflictDate(null);}},'Keep proposed values for review'),
 h(Btn,{onClick:()=>setConflictDate(null)},'Cancel')));
}
function WorkdayLogModal({state,defs,date,onDate,onSave,onSaveBatch,onSettings,onClose,now,fromTimecard=false,initialTab='Daily'}) {
 const h=React.createElement,record=workdayRecord(state,date),[draft,setDraft]=useState(()=>JSON.parse(JSON.stringify(record))),[settings,setSettings]=useState(()=>workdaySettings(state)),[err,setErr]=useState(''),[newKind,setNewKind]=useState('pto'),[label,setLabel]=useState(''),[newStart,setNewStart]=useState(record.plan.start),[newEnd,setNewEnd]=useState(record.plan.end),[newConfirmed,setNewConfirmed]=useState(false),[newPunch,setNewPunch]=useState('in'),[newTime,setNewTime]=useState('08:00'),[custom,setCustom]=useState('');
 const [tab,setTab]=useState(initialTab),[advanced,setAdvanced]=useState(false),[dirty,setDirty]=useState(false),[batchDirty,setBatchDirty]=useState(false),[quickInput,setQuickInput]=useState(null),[confirmStop,setConfirmStop]=useState(false),[navigation,setNavigation]=useState(null);const base=useRef(JSON.stringify(record));const settingsDirty=JSON.stringify(settings)!==JSON.stringify(workdaySettings(state));
 const edit=next=>{setQuickInput(null);setDraft(next);setDirty(true);setErr('');setConfirmStop(false);};
 const navigate=intent=>{if(dirty||batchDirty||settingsDirty)setNavigation(intent);else intent.run();};
 const changeDate=d=>{if(isPlannerDate(d))navigate({run:()=>onDate(d)});};
 const close=()=>navigate({run:onClose});
 const kinds=[['pto','PTO / Vacation'],['sick','Sick Leave'],['holiday','Holiday'],['day-off','Scheduled Day Off'],['unpaid-personal','Unpaid Personal'],['paid-personal','Paid Personal'],['other','Other Leave']];
 const events=[['in','Clock In'],['lunch-start','Start Lunch'],['lunch-end','End Lunch'],['out','Clock Out']];
 const field={background:C.ca,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:6,fontFamily:MO,maxWidth:'100%'};
 const fmt=m=>fmtMs(Math.round(m*60000));
 const proposed=quickInput?workdayQuickRecord(draft,date,quickInput):draft;
 const active=proposed?workdayCorrectionConflicts(state,date,proposed,now,defs):[];
 const save=(stopIds=[],after=null)=>{const rawCandidate=quickInput?workdayQuickRecord(draft,date,quickInput):draft;const candidate=rawCandidate&&workdayCanonicalRecord(rawCandidate);const result=!candidate?'Invalid punch sequence.':workdayValidate(candidate,date,now)||((quickInput&&candidate.punches.some((p,i)=>i&&p.at<=candidate.punches[i-1].at))?'Punch times must increase.':'');if(result){setErr(result);return false;}if(quickInput&&draft.punches.length&&!candidate.punches.length&&!window.confirm('Remove all punches on '+date+'?'))return false;if(active.length&&!stopIds.length){setConfirmStop(true);setErr('Review the active timers before saving.');return false;}const value={...candidate,needsReview:false};const saved=onSave(date,value,{base:base.current,stopIds});if(saved!==true){setErr(typeof saved==='string'?saved:'The workday changed. Review and retry.');return false;}base.current=JSON.stringify(value);setDraft(value);setQuickInput(null);setDirty(false);setConfirmStop(false);setErr('Saved');if(after)after();else if(fromTimecard)onClose();return true;};
 const quickCandidate=quickInput&&workdayCanonicalRecord(workdayQuickRecord(draft,date,quickInput));const metricDraft=workdayCanonicalRecord(quickCandidate&&!workdayValidate(quickCandidate,date,now)?quickCandidate:draft);const m=workdayReconcile({...state,['workday-'+date]:metricDraft},defs,date,now);
 const scheduled=draft.plan.lunch>0?workdayScheduledLunch(state,date):null;
 const canConfirm=scheduled&&workdayAt(date,scheduled[1])<=now;
 const confirmLunch=()=>{if(!canConfirm)return;if(quickInput){setErr('Save clock punches before confirming scheduled lunch.');return;}const start=workdayAt(date,scheduled[0]),end=workdayAt(date,scheduled[1]);const punches=[...draft.punches,{type:'lunch-start',at:start},{type:'lunch-end',at:end}].sort((a,b)=>a.at-b.at);const next={...draft,punches};const error=workdayValidate(next,date,now);if(error){setErr('Add or correct clock-in/out punches first. '+error);return;}edit(next);};

 const quick=quickInput||workdayQuickFields(draft,date);
 const switchTab=t=>{if(t===tab)return;const go=()=>{setTab(t);setErr('');};if(quickInput||t==='Batch Entry'&&dirty||tab==='Batch Entry'&&batchDirty||tab==='Settings'&&settingsDirty)navigate({run:go,tab:t});else go();};
 const sectionStyle={background:C.ca,padding:12,borderRadius:6,marginBottom:10};
 return h(Modal,{onClose:close,width:1200},h('div',{className:'dps-workday-modal',style:{padding:16,maxHeight:'82vh',overflowY:'auto',fontFamily:MO}},
 h('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}},h('h2',{style:{margin:0,flex:1,fontSize:20}},fromTimecard?'Edit timecard day - '+date:'Workday Log'),!fromTimecard&&tab!=='Batch Entry'&&h(React.Fragment,null,h(Btn,{onClick:()=>changeDate(payPeriodAdd(date,-1))},'‹ Previous day'),h('input',{type:'date',style:field,value:date,onChange:e=>changeDate(e.target.value),'aria-label':'Workday date'}),h(Btn,{onClick:()=>changeDate(payPeriodAdd(date,1))},'Next day ›')),h(Btn,{onClick:close},fromTimecard?'Return to timecard':'Close workday log')),
 h('div',{style:{display:'flex',gap:6,margin:'12px 0',flexWrap:'wrap'},role:'tablist','aria-label':'Workday views'},(fromTimecard?['Daily','Leave']:['Daily','Batch Entry','Leave','Settings']).map(t=>h('button',{key:t,role:'tab','aria-selected':t===tab,onClick:()=>switchTab(t),style:{...field,cursor:'pointer',borderColor:t===tab?C.te:C.bo,color:t===tab?C.te:C.tx,padding:'8px 16px'}},t))),
 h('p',{style:{fontSize:11,color:C.mu,margin:'6px 0 12px'}},'Personal planning only — not the official company time clock.'),
 tab==='Daily'&&h(React.Fragment,null,
 h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:8,marginBottom:12}},[['Net clocked',m.net,C.gr],['Expected',m.expected,C.bl],['Untracked',m.untracked,C.yl],['Lunch',m.lunch,C.mu]].map(([l,v,c])=>h('div',{key:l,style:{...sectionStyle,margin:0}},h('div',{style:{color:C.mu,fontSize:12}},l),h('strong',{style:{fontSize:22,color:c}},m.actualKnown||l==='Expected'?fmt(v):'—')))),
  (m.outside>0||m.leaveConflict>0||draft.needsReview||m.open&&date!==localISO(new Date(now)))&&h('p',{role:'alert',style:{color:C.yl}},'Review: '+(draft.needsReview?'midnight clock-out needs confirmation. ':'')+(m.outside?(!draft.punches.length?'Add actual clock punches to reconcile '+fmt(m.outside)+' of recorded activity. ':'Timer time outside actual punches: '+fmt(m.outside)+'. '):'')+(m.leaveConflict?'Work/leave or lunch conflict: '+fmt(m.leaveConflict)+'.':'') ),

 h('section',{style:sectionStyle},h('h3',{style:{margin:'0 0 8px'}},'Clock punches'),quick?h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(135px,1fr))',gap:8}},quick.map((value,j)=>h('label',{key:j,style:{display:'grid',gap:5,color:C.mu}},['Clock in','Lunch out','Lunch in','Clock out'][j],h('input',{...workdayInputProps(value,v=>{const fields=[...quick];fields[j]=v;setQuickInput(fields);setDirty(true);setErr('');},{...field,width:'100%',boxSizing:'border-box',fontSize:18}),'aria-label':['Clock in','Lunch out','Lunch in','Clock out'][j]})))):h('p',{style:{color:C.yl}},'Multiple shifts or advanced punches. Edit using Advanced details below.'),
  draft.lunchBeforeSkip!==undefined&&h('p',{style:{color:C.te,marginTop:8}},'Lunch skipped for this date only. Planned lunch allowance: 0 minutes.'),
  scheduled&&h('div',{style:{marginTop:8,color:C.mu}},'Scheduled lunch '+scheduled.join('–')+' (not actual until confirmed) ',h(Btn,{disabled:!canConfirm,onClick:confirmLunch},'Confirm scheduled lunch')),

 h('p',{style:{color:C.mu,fontSize:11}},'Enter 8:01 AM, 8:01 or 17:04. Times normalize on Enter or leaving the field.')),
 h(Btn,{onClick:()=>{if(quickInput){setErr('Save quick punch edits before opening advanced details.');return;}setAdvanced(x=>!x);}},advanced?'Hide advanced details':'Advanced details'),
 (advanced||!quick)&&h('section',{style:{marginTop:10}},
  h('section',{style:{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center',padding:'8px 0'}},h('strong',null,'Planned shift'),h('label',null,h('input',{type:'checkbox',checked:draft.plan.working,onChange:e=>edit({...draft,plan:{...draft.plan,working:e.target.checked}})}),'Working day'),h('label',null,'Start ',h('input',{...workdayInputProps(draft.plan.start,v=>edit({...draft,plan:{...draft.plan,start:v}}),field),'aria-label':'Planned shift start'})),h('label',null,'End ',h('input',{...workdayInputProps(draft.plan.end,v=>edit({...draft,plan:{...draft.plan,end:v}}),field),'aria-label':'Planned shift end'})),h('label',null,'Lunch min ',h('input',{type:'number',min:0,max:480,style:{...field,width:75},value:draft.plan.lunch,onChange:e=>edit({...draft,plan:{...draft.plan,lunch:Number(e.target.value)}}),'aria-label':'Planned lunch minutes'}))),

 h('div',{style:{display:'flex',gap:12,flexWrap:'wrap',fontSize:12,color:C.mu}},'Tracked work: '+fmt(m.work),'Away: '+fmt(m.away),'Overtime: '+fmt(m.overtime)),
  h('h3',{style:{marginBottom:4}},'Time reconciliation'),
 h('div',{style:{position:'relative',height:18,background:C.bo,borderRadius:4}},m.timeline.map((t,i)=>{const base=workdayAt(date,'00:00'),span=workdayAt(date,'24:00')-base;return h('div',{key:i,title:t.type+' '+workdayTime(date,t.start)+'–'+workdayTime(date,t.end),style:{position:'absolute',top:0,bottom:0,left:(t.start-base)/span*100+'%',width:(t.end-t.start)/span*100+'%',background:({work:C.gr,away:C.rd,untracked:C.yl,lunch:'#7c879b',leave:C.pu,review:C.or,outside:'#f97316'})[t.type]}})})),
 h('div',{style:{display:'flex',gap:12,flexWrap:'wrap',fontSize:11,margin:'5px 0'}},Object.entries({Work:C.gr,Away:C.rd,Untracked:C.yl,Lunch:'#7c879b',Leave:C.pu,Review:C.or,'Outside punches':'#f97316'}).map(([k,c])=>h('span',{key:k,style:{color:c}},'■ '+k))),
 h('h3',null,'Punch history'),
 draft.punches.map((p,i)=>h('div',{key:i,style:{display:'flex',gap:6,alignItems:'center',marginBottom:4}},h('select',{style:field,value:p.type,onChange:e=>edit({...draft,punches:draft.punches.map((x,j)=>i===j?{...x,type:e.target.value}:x)}),'aria-label':'Punch type '+(i+1)},events.map(([k,l])=>h('option',{key:k,value:k},l))),h('input',{style:field,value:workdayTime(date,p.at),onChange:e=>{const v=workdayAt(date,e.target.value);if(Number.isFinite(v))edit({...draft,punches:draft.punches.map((x,j)=>i===j?{...x,at:v}:x)});},type:workdayTime(date,p.at)==='24:00'?'text':'time','aria-label':'Punch time '+(i+1)}),h('span',{style:{color:C.mu,fontSize:10}},p.at===draft.autoStoppedAt?'Midnight auto-stop':''),h(Btn,{onClick:()=>edit({...draft,punches:draft.punches.filter((_,j)=>j!==i)})},'Remove punch'))),
 h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},h('select',{style:field,value:newPunch,onChange:e=>setNewPunch(e.target.value),'aria-label':'New punch type'},events.map(([k,l])=>h('option',{key:k,value:k},l))),h('input',{...workdayInputProps(newTime,setNewTime,field),'aria-label':'New punch time'}),h(Btn,{onClick:()=>{const at=workdayAt(date,newTime);if(!Number.isFinite(at)){setErr('Enter a valid time (HH:MM or 24:00).');return;}edit({...draft,punches:[...draft.punches,{type:newPunch,at}].sort((a,b)=>a.at-b.at)});}},'Add punch')))),
 tab==='Batch Entry'&&h(WorkdayBatchEditor,{state,date,now,onSave:(records,bases)=>{const ok=onSaveBatch(records,bases);if(ok&&records[date]){setDraft(JSON.parse(JSON.stringify(records[date])));base.current=JSON.stringify(records[date]);}return ok;},onDirty:setBatchDirty,onOpenDate:d=>{if(batchDirty&&!window.confirm('Discard unsaved batch edits?'))return;setBatchDirty(false);if(d===date)setTab('Daily');else onDate(d);}}),
 tab==='Leave'&&h('section',{style:sectionStyle},
  h('h3',{style:{marginTop:0}},'Existing leave records'),!draft.leave.length&&h('p',{style:{color:C.mu}},'No leave recorded for this date.'),
 (draft.leave.length||!draft.plan.working)&&h('p',{style:{color:C.yl,fontSize:11}},workdayDueTasks(state,date)+' open tasks due on this leave / nonworking date. Review due dates in To-Do.'),
 draft.leave.map(l=>h('div',{key:l.id,style:{display:'flex',gap:8,alignItems:'center',marginBottom:5,flexWrap:'wrap'}},h('select',{style:field,value:l.kind,onChange:e=>{const kind=e.target.value;edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,kind,label:kinds.find(([k])=>k===kind)?.[1]||x.label}:x)});},'aria-label':'Edit leave classification '+l.id},kinds.map(([k,n])=>h('option',{key:k,value:k},n))),h('input',{style:field,value:l.label,onChange:e=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,label:e.target.value}:x)}),'aria-label':'Edit leave label '+l.id}),h('input',{...workdayInputProps(l.start,v=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,start:v}:x)}),field),'aria-label':'Edit '+l.label+' start'}),h('input',{...workdayInputProps(l.end,v=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,end:v}:x)}),field),'aria-label':'Edit '+l.label+' end'}),h('label',null,h('input',{type:'checkbox',checked:l.confirmed,onChange:e=>edit({...draft,leave:draft.leave.map(x=>x.id===l.id?{...x,confirmed:e.target.checked}:x)})}),'Actual / confirmed'),h(Btn,{onClick:()=>{if(confirm('Remove this leave record? Save to apply the change.'))edit({...draft,leave:draft.leave.filter(x=>x.id!==l.id)});}},'Remove leave'))),
 h('h3',{style:{borderTop:'1px solid '+C.bo,paddingTop:12}},'Add leave'),h('div',{style:{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}},
 h('select',{style:field,value:newKind,onChange:e=>setNewKind(e.target.value),'aria-label':'Leave classification'},kinds.map(([k,l])=>h('option',{key:k,value:k},l)),settings.classes.map(k=>h('option',{key:'custom:'+k,value:'custom:'+k},k))),
 newKind==='other'&&h('input',{style:field,value:label,onChange:e=>setLabel(e.target.value),placeholder:'Leave label'}),
 h('input',{...workdayInputProps(newStart,setNewStart,field),'aria-label':'Leave start'}),h('input',{...workdayInputProps(newEnd,setNewEnd,field),'aria-label':'Leave end'}),
 h(Btn,{onClick:()=>{setNewStart(draft.plan.start);setNewEnd(draft.plan.end);}},'Full day'),h(Btn,{onClick:()=>{const a=workdayMinute(draft.plan.start),b=workdayMinute(draft.plan.end);if(a===null||b===null)return;const m=Math.round((a+b)/2);setNewStart(String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'));setNewEnd(draft.plan.end);}},'Half day (PM)'),h('span',{style:{color:C.gr}},workdayMinute(newStart)!==null&&workdayMinute(newEnd)>workdayMinute(newStart)?fmt(Math.max(0,workdayMinute(newEnd)-workdayMinute(newStart)-(newStart===draft.plan.start&&newEnd===draft.plan.end?draft.plan.lunch:0)))+' preview':''),
 h('label',null,h('input',{type:'checkbox',checked:newConfirmed,onChange:e=>setNewConfirmed(e.target.checked)}),'Actual / confirmed'),
 h(Btn,{onClick:()=>{const kind=newKind.startsWith('custom:')?'other':newKind,name=newKind.startsWith('custom:')?newKind.slice(7):newKind==='other'?label.trim():kinds.find(x=>x[0]===newKind)?.[1];if(!name){setErr('Enter a leave label.');return;}if(workdayMinute(newStart)===null||workdayMinute(newEnd)===null||workdayMinute(newStart)>=workdayMinute(newEnd)){setErr('Enter valid leave start and end times.');return;}edit({...draft,leave:[...draft.leave,{id:nid(),kind,label:name,start:workdayNormalizeTime(newStart),end:workdayNormalizeTime(newEnd),confirmed:newConfirmed}]});}},'Add leave')),
 h('p',{style:{color:C.mu,fontSize:11}},'Planned leave adjusts expected hours; confirmed leave contributes to usage. No PTO balance is calculated. Work timers do not run during lunch.')),
 tab==='Settings'&&h('section',{style:sectionStyle},h('h3',{style:{marginTop:0}},'Default schedule'),
  h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}},h('label',null,'Start ',h('input',{...workdayInputProps(settings.start,v=>setSettings({...settings,start:v}),field),'aria-label':'Default work start'})),h('label',null,'End ',h('input',{...workdayInputProps(settings.end,v=>setSettings({...settings,end:v}),field),'aria-label':'Default work end'})),h('label',null,'Lunch minutes ',h('input',{type:'number',min:0,max:480,style:{...field,width:75},value:settings.lunch,onChange:e=>setSettings({...settings,lunch:Number(e.target.value)}),'aria-label':'Default lunch minutes'}))),
 h('h3',null,'Working days'),h('div',{style:{display:'flex',gap:8,flexWrap:'wrap',margin:'8px 0'}},['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>h('button',{key:d,'aria-pressed':settings.days.includes(i),style:{...field,background:settings.days.includes(i)?'#153b38':C.su,color:settings.days.includes(i)?C.te:C.mu,padding:'8px 14px'},onClick:()=>setSettings({...settings,days:settings.days.includes(i)?settings.days.filter(x=>x!==i):[...settings.days,i]})},d))),
 h('p',{style:{color:C.gr}},'Standard net: '+fmt(Math.max(0,(workdayMinute(settings.end)||0)-(workdayMinute(settings.start)||0)-settings.lunch))+' daily · '+fmt(Math.max(0,(workdayMinute(settings.end)||0)-(workdayMinute(settings.start)||0)-settings.lunch)*settings.days.length)+' weekly'),h('h3',null,'Custom leave classifications'),h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},h('input',{style:{...field,width:260},placeholder:'Custom leave classification',value:custom,onChange:e=>setCustom(e.target.value)}),h(Btn,{onClick:()=>{if(custom.trim()&&!settings.classes.includes(custom.trim()))setSettings({...settings,classes:[...settings.classes,custom.trim()]});setCustom('');}},'Add classification'),h('span',null,settings.classes.join(' · '))),
 h(Btn,{onClick:()=>{const a=workdayMinute(settings.start),b=workdayMinute(settings.end);if(a===null||b===null||b<=a||!Number.isInteger(settings.lunch)||settings.lunch<0||settings.lunch>b-a){setErr('Invalid default schedule');return;}if(b===1440){setErr('Default shift end must be before midnight.');return;}const canonical={...settings,start:workdayNormalizeTime(settings.start),end:workdayNormalizeTime(settings.end)};setSettings(canonical);onSettings(canonical);setErr('Default settings saved. Existing workday plans are unchanged.');}},'Save defaults')),
 tab!=='Batch Entry'&&h('div',{style:{position:'sticky',bottom:0,background:C.su,padding:'10px 0',display:'flex',gap:8,alignItems:'center'}},(tab==='Daily'||tab==='Leave')&&h('button',{onClick:()=>save(),style:{...field,background:C.te,color:'#102120',fontWeight:'bold',padding:'9px 18px'}},fromTimecard?'Save & return to timecard':'Save workday'),h('span',{role:'status',style:{color:err==='Saved'?C.gr:C.yl}},err),(dirty||settingsDirty)&&h('span',{style:{color:C.yl}},'Unsaved changes')),confirmStop&&h(GuidedResolution,{title:'Resolve conflicting timers and save?',detail:'The corrected punches or leave conflict with these active timers. Only these timers will stop; their recorded time and associations are preserved.',onClose:()=>setConfirmStop(false)},h('p',null,active.map(d=>d.label).join(', ')||'No timers are currently active.'),h(OBtn,{onClick:()=>{if(save(active.map(d=>d.id),navigation?.run))setNavigation(null);}},'Stop timers & save'),h(Btn,{onClick:()=>setConfirmStop(false)},'Keep editing')),navigation&&!confirmStop&&h(GuidedResolution,{title:'Unsaved workday edits',detail:'Save or discard your changes before continuing.',onClose:()=>setNavigation(null)},dirty&&!batchDirty&&!settingsDirty&&h(OBtn,{onClick:()=>{if(save([],navigation.run))setNavigation(null);}},'Save & continue'),h(Btn,{onClick:()=>{const intent=navigation;setNavigation(null);setDraft(JSON.parse(JSON.stringify(record)));base.current=JSON.stringify(record);setQuickInput(null);setDirty(false);setBatchDirty(false);setSettings(workdaySettings(state));intent.run();}},'Discard & continue'),h(Btn,{onClick:()=>setNavigation(null)},'Stay here'))));
}
