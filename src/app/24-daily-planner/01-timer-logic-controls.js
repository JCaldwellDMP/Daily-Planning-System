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
        const targetDay=localISO(target), taskKey='tasks-'+targetDay, taskId='review-'+id;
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
