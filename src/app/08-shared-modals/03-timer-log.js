/** Drafts are isolated from official timer logs. A source outcome is durable across refreshes. */
function timerDraftClock(value) {
 if(typeof value!=='string'||! /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(value))return NaN;
 return Number(value.slice(0,2))*60+Number(value.slice(3));
}
function timerDraftTime(minute) {
 return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
}
function timerDraftValid(row) {
 return !!row&&isTaskId(row.id)&&isPlannerDate(row.date)&&typeof row.type==='string'&&!!row.type&&
 Number.isFinite(timerDraftClock(row.startTime))&&timerDraftClock(row.endTime)>timerDraftClock(row.startTime)&&
 row.duration===timerDraftClock(row.endTime)-timerDraftClock(row.startTime)&&typeof row.sourceKey==='string'&&!!row.sourceKey;
}
function timerDraftReady(row,now=Date.now()) {
 const end=timerDraftClock(row.endTime),t=new Date(row.date+'T00:00:00');t.setHours(Math.floor(end/60),end%60,0,0);
 return Number.isFinite(t.getTime())&&t.getTime()<=now;
}
function timerPendingDrafts(state,date) {
 return Object.values(state.timerDrafts||{}).filter(row=>!date||row.date===date).sort((a,b)=>a.date.localeCompare(b.date)||a.startTime.localeCompare(b.startTime));
}
function timerSourceDraft(state,row) {
 if(!timerDraftValid(row)||state.timerDraftOutcomes?.[row.sourceKey])return state;
 const old=state.timerDrafts?.[row.id];
 if(old&&(old.edited||JSON.stringify(old)===JSON.stringify(row)))return state;
 return {...state,timerDrafts:{...state.timerDrafts,[row.id]:row}};
}
function timerWriteConfirmed(state,date,row,sort=false) {
 const key='timerLogs-'+date,rows=state[key]||[];
 if(rows.some(r=>r.id===row.id))return state;
 const added=[...rows,row];if(sort)added.sort((a,b)=>String(a.startTime).localeCompare(String(b.startTime)));return {...state,[key]:added};
}
function timerDraftConflicts(state,row) {
 const start=timerDraftClock(row.startTime),end=timerDraftClock(row.endTime);
 return (state['timerLogs-'+row.date]||[]).filter(r=>r.id!==row.id&&
 (r.type===row.type||r.type==='Away'||row.type==='Away'||r.source==='dept')&&
 timerDraftClock(r.startTime)<end&&timerDraftClock(r.startTime)+Number(r.duration)>start);
}
function timerConflictSignature(rows) {
 return JSON.stringify(rows.map(r=>[String(r.id),r.type,r.startTime,r.endTime,r.duration,r.source||'',r.notes||'']).sort((a,b)=>a[0].localeCompare(b[0])));
}
function timerExactConflict(row,r) {return r.type===row.type&&r.startTime===row.startTime&&r.endTime===row.endTime&&r.duration===row.duration;}
function timerResolveDraft(state,id,action,now=Date.now(),allowOverlap=false,existingId=null) {
 const row=state.timerDrafts?.[id];if(!row)return {state,error:'Draft no longer exists.'};
 if(action!=='approve'&&action!=='discard')return {state,error:'Unknown draft action.'};
 if(action==='approve'&&(!timerDraftValid(row)||!timerDraftReady(row,now)))return {state,error:'A completed, valid interval is required.'};
 if(action==='approve'&&existingId&&row.source==='dept')return {state,error:'Link the existing measured timer in the training session editor to preserve attendee references.'};
 if(action==='approve'&&existingId&&!timerDraftConflicts(state,row).some(r=>r.id===existingId&&r.type===row.type&&r.startTime===row.startTime&&r.endTime===row.endTime&&r.duration===row.duration))return {state,error:'The existing session has changed.'};
 if(action==='approve'&&timerDraftConflicts(state,row).length&&!allowOverlap&&!existingId)return {state,error:'Possible duplicate or overlapping session. Review existing recorded time first.'};
 let next=state;
 if(action==='approve'&&!existingId){
  const {date,sourceKey,sourceKind,edited,...record}=row;
  next=timerWriteConfirmed(state,date,{...record,draftSourceKey:sourceKey});
 }
 const drafts={...next.timerDrafts};delete drafts[id];
 return {state:{...next,timerDrafts:drafts,timerDraftOutcomes:{...next.timerDraftOutcomes,[row.sourceKey]:action==='approve'?'approved':'discarded'}}};
}
function timerDraftDefaultDef(defs=loadTimerDefs()) {
 return defs.find(d=>/meeting/i.test(d.label||d.logType)&&!d.retiredDate)||defs.find(d=>d.role!=='away'&&!d.retiredDate);
}
// Only inputs relevant to automatic schedule and routine draft generation can invalidate it.
function timerDraftScheduleAssociation(tasks,itemId,date) {
 const task=(tasks||[]).find(t=>String(t.id)===String(itemId));
 return task?.projectId?Object.fromEntries(['projectId','projectBucketId','projectItemId','projectMilestoneId'].filter(k=>task[k]!=null).map(k=>[k,task[k]])):task?{todoTaskId:task.id,todoTaskDate:date}:{};
}
function timerDraftSourceInputsChanged(previous,state) {
 if(previous===state)return false;
 if(!previous||previous.timerDrafts!==state.timerDrafts||previous.timerDraftOutcomes!==state.timerDraftOutcomes)return true;
 const relevant=key=>key.startsWith('time-')||key.startsWith('skippedRoutines-');
 for(const key of Object.keys(previous))if(relevant(key)&&previous[key]!==state[key])return true;
 for(const key of Object.keys(state))if(relevant(key)&&previous[key]!==state[key])return true;
 // Compare only association fields on modified source rows. A notes-only edit does not
 // scan any historical time blocks. If a link changed, check its actual schedule usage.
 const changedIds=new Set();
 for(const key of new Set([...Object.keys(previous),...Object.keys(state)])){
  if(!key.startsWith('tasks-')||previous[key]===state[key])continue;
  const date=key.slice(6),before=previous[key]||[],after=state[key]||[];
  const ids=new Set([...before,...after].map(t=>t.id));
  for(const id of ids)if(JSON.stringify(timerDraftScheduleAssociation(before,id,date))!==JSON.stringify(timerDraftScheduleAssociation(after,id,date)))changedIds.add(String(id));
 }
 if(changedIds.size)for(const [key,blocks] of Object.entries(state)){
  if(!key.startsWith('time-')||!blocks)continue;
  for(const items of Object.values(blocks))for(const item of slotArr(items))if(item?.timerDraftEnabled&&item.timerDraftEventId&&!item.routineId&&changedIds.has(String(item.itemId)))return true;
 }
 return false;
}
function syncTimerDraftSources(state,routines,today,defs) {
 const seen=new Set();let drafts=state.timerDrafts;
 // Copy the pending map only once, and only if a source actually changes it.
 const writable=()=>{if(drafts===state.timerDrafts)drafts={...drafts};return drafts;};
 const make=(kind,key,date,start,end,title,category,association={})=>{
  const def=defs.find(d=>d.id===category)||timerDraftDefaultDef(defs);
  if(!def)return;
  const sourceKey=kind+':'+key,id='draft:'+sourceKey;
  const row={id,sourceKey,sourceKind:kind,date,type:def.logType,timerId:def.id,startTime:timerDraftTime(start),endTime:timerDraftTime(end),duration:end-start,notes:title||'',...association};
  if(!timerDraftValid(row))return;
  seen.add(id);const old=drafts?.[id];
  if(state.timerDraftOutcomes?.[sourceKey]||old?.edited||(kind==='routine'&&date<today&&old)|| (old&&JSON.stringify(old)===JSON.stringify(row)))return;
  writable()[id]=row;
 };
 for(const [key,blocks] of Object.entries(state)){
  if(!key.startsWith('time-')||!isPlannerDate(key.slice(5))||!blocks||typeof blocks!=='object')continue;
  const date=key.slice(5),events=new Map();
  for(const [slot,items] of Object.entries(blocks)){
   const start=slotToMin(slot);if(!Number.isFinite(start))continue;
   for(const item of slotArr(items)){
    if(!item?.timerDraftEnabled||!item.timerDraftEventId||item.routineId)continue;
    const id=item.timerDraftEventId,prev=events.get(id);
    events.set(id,{item,start:Math.min(prev?.start??start,start),end:Math.max(prev?.end??start+15,start+15)});
   }
  }
  for(const [id,event] of events){
   const sourceDate=scheduledTaskDate(state,date,event.item.itemId)||date;
   const ref=timerDraftScheduleAssociation(state['tasks-'+sourceDate],event.item.itemId,sourceDate);
   make('schedule',date+':'+id,date,event.start,event.end,event.item.text,event.item.timerDraftCategory,ref);
  }
 }
 for(const routine of routines||[]){
  if(!routine.timerDraftEnabled||!isPlannerDate(routine.timerDraftSince)||routine.archived||!(routine.timeBlock||routine.kind==='tour'||routine.kind==='standup'))continue;
  const begin=new Date(routine.timerDraftSince+'T12:00:00'),limit=new Date(today+'T12:00:00');
  if(!Number.isFinite(begin.getTime()))continue;
  // Bound catch-up work to the last year; never backfill before opt-in.
  begin.setTime(Math.max(begin.getTime(),limit.getTime()-366*86400000));
  for(let d=begin;localISO(d)<=today;d.setDate(d.getDate()+1)){
   const date=localISO(d);
   if(!routineMatchesDate(routine,date)||(state['skippedRoutines-'+date]||[]).includes(routine.id))continue;
   make('routine',date+':'+routine.id,date,timerDraftClock(routine.startTime),timerDraftClock(routine.endTime),routine.title,routine.timerDraftCategory);
  }
 }
 for(const row of Object.values(drafts||{})){
  if(row.edited||seen.has(row.id)||!['schedule','routine'].includes(row.sourceKind))continue;
  if(row.sourceKind==='schedule'||row.date>=today||(state['skippedRoutines-'+row.date]||[]).some(id=>row.sourceKey==='routine:'+row.date+':'+id)){
   delete writable()[row.id];
  }
 }
 return drafts===state.timerDrafts?state:{...state,timerDrafts:drafts};
}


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
 const keys=['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'];
 if((keep.projectId||keep.todoTaskId)&&(drop.projectId||drop.todoTaskId)&&keys.some(k=>(keep[k]??null)!==(drop[k]??null)))return {error:'Project/task associations differ. Review both associations before merging.'};
 const notes=[keep.notes,drop.notes].filter(n=>typeof n==='string'&&n.trim());
 const merged={...keep,notes:[...new Set(notes)].join('\n\n')};
 if(!keep.projectId&&!keep.todoTaskId&&(drop.projectId||drop.todoTaskId))for(const k of keys)if(drop[k]!=null)merged[k]=drop[k];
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
  const pending=state.timerDrafts?.[id];
  if(pending?.source==='dept'){const drafts={...state.timerDrafts};delete drafts[id];next={...state,timerDrafts:drafts};}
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
  const pending=state.timerDrafts?.[id];
  const prior=Object.entries(state).filter(([key,rows])=>key.startsWith('timerLogs-')&&Array.isArray(rows)).flatMap(([,rows])=>rows).find(row=>row.id===id&&row.source==='dept')||pending;
  const next = removeLinkedTrainingTimerLog(state, id, savedDate);
  const key = 'timerLogs-' + savedDate;
  const {date,sourceKey,sourceKind,edited,...preserved}={...prior};if(prior&&(prior.startTime!==startTime||prior.endTime!==endTime||prior.duration!==duration)){delete preserved.elapsedMs;delete preserved.startedAt;delete preserved.endedAt;}
  const entry = { ...preserved,id, type: timerDef?.logType||prior?.type||'Training', startTime, endTime, duration, source: 'dept', ...(timerDef?{timerId:timerDef.id}:{}) };
  const minutes = (row) => {
    const [hours, mins] = (row.startTime || '').split(':').map(Number);
    return hours * 60 + (mins || 0);
  };
  const saved=timerWriteConfirmed(next,savedDate,entry,true);
  return pending?{...saved,timerDraftOutcomes:{...saved.timerDraftOutcomes,[pending.sourceKey]:'approved'}}:saved;
}
/** Link one pending DPS timer to a training group without changing attendee history. */
function saveLinkedTrainingTimerDraft(state,id,startTime,endTime,duration,date,def,topic,groupId) {
 const sourceKey='training:'+String(id),prior=state.timerDrafts?.[id];
 if(state.timerDraftOutcomes?.[sourceKey]||Object.entries(state).some(([key,rows])=>key.startsWith('timerLogs-')&&Array.isArray(rows)&&rows.some(r=>r.id===id)))return state;
 const row={...prior,id,source:'dept',sourceKind:'training',sourceKey,date,type:def?.logType||prior?.type||'Training',timerId:def?.id||prior?.timerId,trainingGroupId:groupId,startTime,endTime,duration,notes:prior?.notes??topic??''};
 return timerDraftValid(row)?{...state,timerDrafts:{...state.timerDrafts,[id]:row}}:state;
}

function timerProjectChoices(projects, buckets, state={}, day=null) {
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
 if(day&&isPlannerDate(day))for(const task of state['tasks-'+day]||[]){
   if(!isTaskId(task.id)||task.projectId)continue;
   const historical=(state['done-'+day]||[]).some(id=>String(id)===String(task.id))||!!task.completedOn||!!task.subtaskMovedTo||!!task.backlogArchived||!!state['deferred-'+day]?.[task.id];
   out.push({label:'To-Do / '+(task.text||'Task'),ref:{todoTaskId:task.id,todoTaskDate:day},historical,level:0,kind:'todo'});
 }
 return out;
}
function timerAssociationIsCurrent(ref,projects,buckets,state={}) {
 if(ref?.todoTaskId)return timerProjectChoices(projects,buckets,state,ref.todoTaskDate).some(c=>!c.historical&&c.ref.todoTaskId===ref.todoTaskId);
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
    if(row.projectId||row.todoTaskId){const ref={projectId:row.projectId,projectBucketId:row.projectBucketId,projectItemId:row.projectItemId,projectMilestoneId:row.projectMilestoneId,...(row.todoTaskId?{todoTaskId:row.todoTaskId,todoTaskDate:row.todoTaskDate}:{})},id=JSON.stringify(ref);const prior=projects.get(id)||{ref,minutes:0};prior.minutes+=duration;projects.set(id,prior);}
  }
  const events=intervals.flatMap(([a,b])=>[[a,1],[b,-1]]).sort((a,b)=>a[0]-b[0]);let active=0,last=0;for(const [t,delta] of events){if(active>=2)overlap+=t-last;active+=delta;last=t;}
  const boundaries=[...new Set([...activities,...awayIntervals].flatMap(([a,b])=>[a,b]))].sort((a,b)=>a-b);for(let i=1;i<boundaries.length;i++){const a=boundaries[i-1],b=boundaries[i];if(!awayIntervals.some(([x,y])=>x<b&&y>a)&&new Set(activities.filter(([x,y])=>x<b&&y>a).map(r=>r[2])).size>=2)concurrent+=b-a;}
  const awayMinutes=union(awayIntervals),confirmedUnion=union([...confirmed,...awayIntervals]);away+=awayMinutes;work+=Math.max(0,confirmedUnion-awayMinutes);
  let from=t2m(workStart),to=t2m(workEnd);
  const today=localISO(new Date(now));if(date===today)to=Math.min(to,new Date(now).getHours()*60+new Date(now).getMinutes());
  if(date<=today&&day.getDay()!==0&&day.getDay()!==6&&from!==null&&to!==null&&to>from)untracked+=Math.max(0,to-from-union(intervals.map(([a,b])=>[Math.max(from,a),Math.min(to,b)]).filter(([a,b])=>b>a)));
 }
 const projectTotals=new Map();
 for(const p of projects.values()){if(!p.ref.projectId)continue;const ref={projectId:p.ref.projectId,projectBucketId:p.ref.projectBucketId},key=JSON.stringify(ref),prior=projectTotals.get(key)||{ref,minutes:0};prior.minutes+=p.minutes;projectTotals.set(key,prior);}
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
 const hm=n=>fmtMs(Math.round(n*60000)),choiceLabel=ref=>choices.find(c=>['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'].every(k=>(c.ref[k]??null)===(ref[k]??null)))?.label||'Historical project/task '+(ref.projectId||ref.todoTaskId);
 const lines=['Timer report '+start+' – '+end,'Working: '+hm(r.work),'Away: '+hm(r.away),'Unconfirmed: '+hm(r.unconfirmed),'Estimated untracked (window): '+hm(r.untracked),'Concurrent activity time: '+hm(r.concurrent),...r.categories.map(c=>c.label+': '+hm(c.minutes)+(c.unconfirmed?' (review '+hm(c.unconfirmed)+')':'')),...r.projects.map(p=>choiceLabel(p.ref)+': '+hm(p.minutes))];
 const setRange=type=>{let a=new Date(selectedDate+'T12:00:00'),b=new Date(a);if(type==='week'){a.setDate(a.getDate()-(a.getDay()+6)%7);b=new Date(a);b.setDate(b.getDate()+6);}if(type==='month'){a.setDate(1);b=new Date(a);b.setMonth(b.getMonth()+1);b.setDate(0);}onStart(localISO(a));onEnd(localISO(b));};
 return h('section',{style:{padding:18,overflowY:'auto',color:C.tx}},h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},['day','week','month'].map(t=>h(Btn,{key:t,onClick:()=>setRange(t)},t)),h('input',{type:'date',value:start,onChange:e=>onStart(e.target.value),'aria-label':'Report start'}),h('input',{type:'date',value:end,onChange:e=>onEnd(e.target.value),'aria-label':'Report end'})),
  h('div',{style:{marginTop:8}},'Working window (weekdays) ',h('input',{type:'time',value:workStart,onChange:e=>setWorkStart(e.target.value),'aria-label':'Working window start'}),' – ',h('input',{type:'time',value:workEnd,onChange:e=>setWorkEnd(e.target.value),'aria-label':'Working window end'})),
  h('p',{style:{color:C.mu,fontSize:11}},'Confirmed working and away time use the union of logged and active intervals. Unconfirmed and concurrent working activities are shown separately. Category totals can exceed working time when activities overlap.'),
  h('p',null,lines.slice(1,6).join(' · ')),clocks.length>0&&h('p',null,'Actual Workday Clock ('+clocks.length+' days): '+hm(clockTotals.net)+' net · '+hm(clockTotals.work)+' tracked · '+hm(clockTotals.untracked)+' untracked · '+hm(clockTotals.lunch)+' lunch'),
  h('p',{style:{color:C.mu,fontSize:11}},'Prior comparable period: '+hm(previous.work)+' working · change '+(r.work>=previous.work?'+':'−')+hm(Math.abs(r.work-previous.work))),
  h('h4',null,'By timer'),r.categories.map((c,i)=>h('div',{key:i,style:{display:'flex',justifyContent:'space-between',borderBottom:'1px solid '+C.bo,padding:'4px 0'}},h('span',null,c.label),h('span',null,hm(c.minutes)+' · '+(sum?Math.round(100*c.minutes/sum):0)+'%'+(c.unconfirmed?' · review '+hm(c.unconfirmed):'')))),
  h('h4',{style:{marginTop:12}},'Project totals'),r.projectTotals.map((p,i)=>h('div',{key:i},choiceLabel(p.ref)+' · '+hm(p.minutes))),h('h4',{style:{marginTop:12}},'Project/task allocation'),r.projects.map((p,i)=>h('div',{key:i},choiceLabel(p.ref)+' · '+hm(p.minutes))),h(Btn,{onClick:()=>clipboardWriteOrSelect([...lines,...(clocks.length?['Actual Workday Clock net: '+hm(clockTotals.net),'Actual tracked: '+hm(clockTotals.work),'Actual untracked: '+hm(clockTotals.untracked),'Actual lunch: '+hm(clockTotals.lunch)]:[])].join('\n'))},'Copy summary'));
}
function timerRecentAssociations(state,choices,day) {
 const identity=ref=>JSON.stringify(['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'].map(k=>ref?.[k]??null));
 const active=new Map(choices.filter(c=>!c.historical).map(c=>[identity(c.ref),c]));
 const recent=new Map();
 for(const [key,rows] of Object.entries(state).filter(([k,v])=>k.startsWith('timerLogs-')&&k.slice(10)<=day&&Array.isArray(v)).sort((a,b)=>b[0].localeCompare(a[0]))){
   for(const row of [...rows].sort((a,b)=>String(b.startTime).localeCompare(String(a.startTime)))){
     const id=identity(row);
     if(active.has(id)&&!recent.has(id))recent.set(id,recent.size+1);
     if(recent.size>=6)return choices.map(c=>({...c,recentRank:recent.get(identity(c.ref))}));
   }
 }
 return choices.map(c=>({...c,recentRank:recent.get(identity(c.ref))}));
}
function TimerProjectPicker({choices,value,onChange,label,allowHistorical=true}) {
 const h=React.createElement,[open,setOpen]=useState(false),[query,setQuery]=useState(''),[project,setProject]=useState(''),[expanded,setExpanded]=useState({}),[historical,setHistorical]=useState(false),[scope,setScope]=useState('all');
 const keys=['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'];
 const identity=ref=>JSON.stringify(keys.map(k=>ref?.[k]??null));
 const current=value?.projectId||value?.todoTaskId?identity(value):'';
 const selected=choices.find(c=>identity(c.ref)===current);
 const active=choices.filter(c=>!c.historical);
 const groupKey=c=>JSON.stringify([c.ref.projectBucketId??null,c.ref.projectId,c.ref.todoTaskId]);
 const matches=(historical?choices:active).filter(c=>(scope==='all'||scope==='todo'&&c.kind==='todo'||scope==='projects'&&c.kind!=='todo')&&(!project||groupKey(c)===project)&&query.toLowerCase().split(/\s+/).every(q=>c.label.toLowerCase().includes(q)));
 const select=ref=>{onChange(ref);setOpen(false);};
 const isVisible=c=>query.trim()||project||c.level===0||(expanded[groupKey(c)]&&(c.level===1||expanded[groupKey(c)+':'+String(c.ref.projectMilestoneId)]));
 const toggle=key=>setExpanded(p=>({...p,[key]:!p[key]}));
 return h(React.Fragment,null,
  h('button',{type:'button','aria-label':label,title:selected?.label||'Choose current project/task',style:{...snapshotButtonStyle,width:'100%',minWidth:0,textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere'},onClick:()=>{setQuery('');setProject('');setExpanded({});setHistorical(false);setScope('all');setOpen(true);}},current?(selected?.label||'Historical project/task')+(selected?.historical||!selected?' (historical)':''):'No project/task',' ▾'),
  open&&h(Modal,{width:760,onClose:()=>setOpen(false)},h('section',{className:'dps-timer-project-picker',style:{padding:18,display:'grid',gap:10}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},h('h3',{style:{margin:0}},'Link current project or task'),h('button',{type:'button',style:snapshotButtonStyle,onClick:()=>setOpen(false)},'Close')),
    h('small',{style:{color:C.mu}},'Only active projects and unfinished items are offered. Historical links are preserved unless you explicitly change them.'),
    h('input',{autoFocus:true,type:'search',value:query,onChange:e=>setQuery(e.target.value),placeholder:'Search projects, milestones and tasks…','aria-label':'Search current project or task',style:{...snapshotButtonStyle,cursor:'text',width:'100%'}}),
    h('select',{'aria-label':'Association type',value:scope,onChange:e=>{setScope(e.target.value);setProject('');}},h('option',{value:'all'},'All'),h('option',{value:'projects'},'Projects and project tasks'),h('option',{value:'todo'},'To-Do tasks')),
    h('select',{value:project,onChange:e=>setProject(e.target.value),'aria-label':'Filter by project',style:{...snapshotButtonStyle,width:'100%'}},h('option',{value:''},'All active projects'),...active.filter(c=>c.level===0&&c.kind!=='todo').map(c=>h('option',{key:groupKey(c),value:groupKey(c)},c.label))),
    h('button',{type:'button',style:snapshotButtonStyle,onClick:()=>select(null)},'No project/task (clear link)'),
    allowHistorical&&h('label',null,h('input',{type:'checkbox',checked:historical,onChange:e=>setHistorical(e.target.checked)}),' Include historical choices for corrections'),
    !query.trim()&&!project&&scope==='all'&&active.some(c=>c.recentRank)&&h('section',{style:{display:'grid',gap:4}},h('strong',null,'Recently used'),...active.filter(c=>c.recentRank).sort((a,b)=>a.recentRank-b.recentRank).map(c=>h('button',{key:identity(c.ref),type:'button',style:{...snapshotButtonStyle,textAlign:'left'},onClick:()=>select(c.ref)},c.label))),
    h('span',{style:{color:C.mu}},matches.length+' matching choices'),
    h('div',{style:{maxHeight:'45vh',overflowY:'auto',display:'grid',gap:4}},...matches.filter(isVisible).map(c=>h('div',{key:identity(c.ref),style:{display:'flex',gap:4,marginLeft:12*(c.level||0)}},!query.trim()&&!project&&c.level<2&&c.kind!=='todo'&&h('button',{type:'button',style:snapshotButtonStyle,'aria-label':'Expand '+c.label,'aria-expanded':!!expanded[c.level===0?groupKey(c):groupKey(c)+':'+String(c.ref.projectItemId)],onClick:()=>toggle(c.level===0?groupKey(c):groupKey(c)+':'+String(c.ref.projectItemId))},expanded[c.level===0?groupKey(c):groupKey(c)+':'+String(c.ref.projectItemId)]?'−':'+'),h('button',{type:'button',style:{...snapshotButtonStyle,padding:'8px 10px',textAlign:'left',whiteSpace:'normal',overflowWrap:'anywhere',marginLeft:12*(c.level||0),color:identity(c.ref)===current?C.te:C.tx},'aria-pressed':identity(c.ref)===current,onClick:()=>select(c.ref)},c.label+(c.historical?' (historical)':'')))),!matches.length&&h('p',{style:{color:C.mu}},'No matching current project or task.')))));
}
/**
 * TimerLogModal — timer log editor for categorizing tracked time blocks.
 * Displays Away, Training, Watchlist, and Pull timer totals with log entries.
 * @param {Object[]} logs - Array of timer log entries for the day.
 * @param {Function} onSave - Persist updated logs.
 * @param {Function} onReset - Clear the selected timer’s live and manual entries.
 */
function timerEditedRecord(original,edited) {
 const next={...original,notes:edited.notes||''};
 for(const k of ['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate']){
   if(edited[k]!=null)next[k]=edited[k];else delete next[k];
 }
 if(original.source==='dept')return next;
 const end=edited.endTime==='24:00'&&original.endTime==='00:00'&&original.startTime===edited.startTime?'00:00':edited.endTime;
 if(original.startTime!==edited.startTime||original.endTime!==end||original.duration!==edited.duration){
   delete next.elapsedMs;delete next.startedAt;delete next.endedAt;
   next.startTime=edited.startTime;next.endTime=end;next.duration=edited.duration;
 }
 if(edited.type!==original.type){next.type=edited.type;next.timerId=edited.timerId;}
 return next;
}
function GuidedResolution({title,detail,onClose,children}) {
 const h=React.createElement,ref=useRef(null);
 useEffect(()=>{const buttons=[...(ref.current?.querySelectorAll('button:not(:disabled)')||[])];const safe=buttons.find(b=>/^(Cancel|Stay here|Keep editing)$/.test(b.textContent.trim()));(safe||buttons.at(-1))?.focus();},[]);
 return h(Modal,{width:620,onClose},h('section',{ref,className:'dps-guided-resolution',role:'dialog','aria-label':title,onKeyDown:e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}},style:{padding:20,display:'grid',gap:12,color:C.tx}},h('h3',{style:{margin:0}},title),h('p',{style:{color:C.mu,lineHeight:1.5}},detail),h('div',{style:{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}},children)));
}
function TimerStartResolution({intent,def,choices,current,onStart,onClose}) {
 const h=React.createElement,[ref,setRef]=useState(intent.stale?null:intent.association),[error,setError]=useState('');
 const valid=current(ref),lunch=intent.status==='lunch';
 return h(GuidedResolution,{title:lunch?'End lunch and start '+def.label+'?':'Choose a current project or task',detail:lunch?'End your lunch now and start the requested timer at the same time.':'The previously selected link is no longer current. Choose another or start without a link.',onClose},
 h('div',{style:{width:'100%'}},h(TimerProjectPicker,{choices:choices.filter(c=>!c.historical),value:ref,label:'Choose replacement project or task',allowHistorical:false,onChange:setRef})),
 !valid&&h('p',{role:'alert',style:{color:C.yl}},'Choose a current task or clear the link.'),
 error&&h('p',{role:'alert',style:{color:C.yl}},error),
 h(OBtn,{disabled:!valid,onClick:()=>{const result=onStart(ref);if(result!==true)setError(result);}},(lunch?'End lunch & start ':'Start ')+def.label+(intent.stale&&!ref?' without link':'')),
 h(Btn,{onClick:onClose},'Cancel'));
}
function TimerSessionEditor({row,date,defs,choices,onClose,onSubmit,recorded=false}) {
 const locked=row?.source==='dept';
 const h=React.createElement, defaultDef=timerDraftDefaultDef(defs),[entry,setEntry]=useState(()=>row?{...row,date:row.date||date,timerId:row.timerId||defs.find(d=>d.logType===row.type)?.id,endTime:row.endTime==='00:00'&&timerDraftClock(row.startTime)+row.duration===1440?'24:00':row.endTime}:{id:'draft:manual:'+String(nid()),sourceKind:'manual',date,type:defaultDef?.logType||'',timerId:defaultDef?.id||'',startTime:'',endTime:'',notes:''}),[error,setError]=useState('');
 const cancel=useEditorClose(entry,'timer session',onClose);
 const set=(key,value)=>setEntry(p=>({...p,[key]:value}));
 const duration=timerDraftClock(entry.endTime)-timerDraftClock(entry.startTime);
 const submit=mode=>{
   const unchanged=recorded&&entry.startTime===row.startTime&&(entry.endTime===row.endTime||entry.endTime==='24:00'&&row.endTime==='00:00')&&entry.type===row.type;
   const value={...entry,sourceKey:entry.sourceKey||entry.id,duration:locked||unchanged?row.duration:duration,edited:true};
   if(recorded){
     if(!locked&&!unchanged&&(!timerDraftValid(value)||!timerDraftReady(value)||!defs.some(d=>d.id===value.timerId&&!d.retiredDate))){setError('Choose an active timer and a completed same-day interval.');return;}
     const result=onSubmit(value,'edit-recorded');if(result===true)onClose();else if(typeof result==='string')setError(result);return;
   }
   if(!timerDraftValid(value)||!defs.some(d=>d.id===value.timerId&&!d.retiredDate)){setError('Choose an active timer and enter a valid start and end on the same date.');return;}
   if(mode==='approve'&&!timerDraftReady(value)){setError('Future sessions must remain drafts until they have ended.');return;}
   const result=onSubmit(value,mode);if(result===true)onClose();else if(typeof result==='string')setError(result);
 };
 const field=(label,node)=>h('label',{className:'dps-session-field'},h('span',null,label),React.cloneElement(node,{'aria-label':label}));
 return h(Modal,{width:660,onClose:cancel},h('section',{className:'dps-timer-session-editor'},
  h('h3',{style:{margin:0}},recorded?'Edit recorded session':row?'Edit timer draft':'Add timer session'),
  locked&&h('small',{style:{color:C.mu}},'Training session timing and category are managed in the training editor. Notes and project links can be changed here.'),
  field('Date',h('input',{type:'date',value:entry.date,disabled:recorded||locked||!!row&&row.sourceKind!=='manual',onChange:e=>set('date',e.target.value)})),
  h('fieldset',{className:'dps-session-timers',disabled:locked},h('legend',null,'Timer'),h('div',{className:'dps-session-timer-grid'},defs.filter(d=>!d.retiredDate||d.id===entry.timerId).map(d=>h('button',{key:d.id,type:'button',className:'dps-session-timer-option','aria-pressed':d.id===entry.timerId,style:{'--timer-accent':timerDefColor(d)},onClick:()=>setEntry(p=>({...p,timerId:d.id,type:d.logType}))},h('span',{className:'dps-session-timer-swatch','aria-hidden':true}),h('span',null,d.label+(d.retiredDate?' (retired)':'')))))),
  h('div',{className:'dps-session-time-grid'},field('Start',h('input',{type:'time',disabled:locked,value:entry.startTime,onChange:e=>set('startTime',e.target.value)})),field('End',h('input',{type:'time',disabled:locked,value:entry.endTime==='24:00'?'00:00':entry.endTime,onChange:e=>set('endTime',e.target.value)})),field('Minutes',h('input',{type:'number',disabled:locked,min:1,max:1440,value:locked?row.duration:Number.isFinite(duration)&&duration>0?duration:'',onChange:e=>{const start=timerDraftClock(entry.startTime),end=start+Number(e.target.value);if(Number.isFinite(start)&&end<=1440&&end>start)set('endTime',timerDraftTime(end));}}))),
  field('Notes',h('textarea',{rows:3,placeholder:'Optional session notes',value:entry.notes||'',onChange:e=>set('notes',e.target.value)})),
  h('div',{className:'dps-session-field'},h('span',null,'Project / task'),h(TimerProjectPicker,{choices,value:entry,label:'Session project or task',onChange:ref=>setEntry(p=>{const next={...p};for(const k of ['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'])delete next[k];return {...next,...ref};})})),
  error&&h('p',{role:'alert',className:'dps-session-error'},error),
  h('div',{className:'dps-session-actions'},h(Btn,{onClick:cancel},'Cancel'),recorded?h(OBtn,{onClick:()=>submit('edit-recorded')},'Save changes'):h(Btn,{onClick:()=>submit('draft')},'Save draft'),!row&&h(OBtn,{onClick:()=>submit('approve')},'Save recorded session'))));
}

function TimerLogModal({
  logs,
  onDraftAction,
  onSessionSubmit,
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
  const [sessionEditor,setSessionEditor]=useState(null);
  const [resolution,setResolution]=useState(null),[resolutionError,setResolutionError]=useState('');
  const [sessionFilter,setSessionFilter]=useState('all');
  const [newSessionId,setNewSessionId]=useState(null);
  useEffect(()=>{if(newSessionId)document.querySelector('[data-session-id="'+CSS.escape(String(newSessionId))+'"]')?.scrollIntoView({block:'center'});},[newSessionId,logs,reportState.timerDrafts]);
  const pending=timerPendingDrafts(reportState,logDate);
  const finishSession=(row,mode,options={})=>{
    const result=mode==='approve-existing-draft'?onDraftAction(row,'approve',options):onSessionSubmit(row,mode,{...options,original:sessionEditor?.row});
    if(result!==true)return result||'The session could not be saved.';
    if(mode==='edit-recorded')setRows(p=>sortRows(p.map(r=>r.id===row.id?timerEditedRecord(r,row):r)));
    setNewSessionId(options.existingId||row.id);setSessionFilter('all');return true;
  };
  const requestSession=(row,mode)=>{
    const existing=mode==='edit-recorded'?(reportState['timerLogs-'+logDate]||[]).find(r=>r.id===row.id):null;
    const edited=existing?timerEditedRecord(existing,row):row;
    const timingChanged=existing&&(edited.startTime!==existing.startTime||edited.endTime!==existing.endTime||edited.type!==existing.type||edited.duration!==existing.duration);
    const conflict=mode==='approve'||mode==='approve-existing-draft'||timingChanged?timerDraftConflicts(reportState,{...edited,date:row.date||logDate}):[];
    if(conflict.length){setResolution({row,mode,conflict,signature:timerConflictSignature(conflict)});setResolutionError('');return false;}
    const result=finishSession(row,mode);
    if(mode==='approve-existing-draft'&&result!==true){setResolution({row,mode,conflict:[],signature:'[]'});setResolutionError(result);}
    return result;
  };
  const confirmResolution=options=>{
    const result=finishSession(resolution.row,resolution.mode,{...options,signature:resolution.signature});
    if(result===true){setResolution(null);setSessionEditor(null);}else setResolutionError(result);
  };
  const reuseAllowed=resolution&&resolution.mode!=='edit-recorded'&&resolution.row.source!=='dept';
  const trainingConflict=resolution&&resolution.row.source==='dept'&&resolution.conflict.some(r=>timerExactConflict(resolution.row,r));
  const pickerChoices=timerRecentAssociations(reportState,projectChoices,logDate);
  useEffect(()=>{const additions=logs.filter(row=>!initialLogIds.current.has(row.id));if(additions.length){for(const row of additions)initialLogIds.current.add(row.id);setRows(p=>sortRows([...p,...additions.filter(row=>!p.some(r=>r.id===row.id)).map(initRow)]));}},[logs]);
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
  const renameBase=useRef(null),colorBase=useRef(newColor);
  const renameDirty=rename&&['value','color','description','shorthand'].some(k=>rename[k]!==renameBase.current[k]);
  const leaveRename=()=>!renameDirty||confirm('Discard unsaved timer name and settings?');
  const settingsDirty=renameDirty||newName||newShorthand||newDescription||newColor!==colorBase.current;
  const allowClose=useDraftGuard(settingsDirty||!saved&&JSON.stringify(rows)!==JSON.stringify(sortRows(logs.map(initRow))),'timer log');
  const closeLog=()=>{if(allowClose())onClose();};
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
    if(onSaveDefs([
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
    ])===false)return;
    colorBase.current=newColor;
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
    if(onSaveDefs(timerDefs.map((timer) => timer.id === def.id ? { ...timer, label: name, barLabel: rename.shorthand.trim(), color: rename.color, description: rename.description.trim() } : timer))===false)return;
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
  const updateAssociation=(i,ref)=>{setRows(p=>p.map((row,j)=>{if(i!==j)return row;const next={...row};for(const k of ['projectId','projectBucketId','projectItemId','projectMilestoneId','todoTaskId','todoTaskDate'])delete next[k];return {...next,...ref};}));setSaved(false);};
  const add = () => setSessionEditor({});
  const del = (i) => {
    if(rows[i]?.needsReview){alert('Resolve this flagged session before deleting it.');return;}
    setRows((p) => p.filter((_, j) => j !== i));
    setSaved(false);
  };
  const save = () => {
    const intervals=rows.map(r=>[t2m(r.startTime),t2m(r.startTime)+Math.max(0,Number.isFinite(r.elapsedMs)?r.elapsedMs/60000:Number(r.duration)||0),r.type==='Away'||timerDefs.some(d=>d.logType===r.type&&d.role==='away')]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
    if(intervals.some(([a,,away],i)=>i>0&&intervals.slice(0,i).some(([,b,priorAway])=>a<b&&away!==priorAway))&&!window.confirm('Away overlaps working time. Save these records anyway?'))return;
    if(onSave(rows,Array.from(initialLogIds.current))===false)return;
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
    onClick: () => {if(!leaveRename())return;renameBase.current={ id: def.id, value: def.label, shorthand: def.barLabel === def.label ? '' : (def.barLabel || ''), color: timerDefColor(def), description: def.description || '', error: '' };setRename(renameBase.current);},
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
          if(leaveRename())setRename(null);
        }
      },
      style: { ...inp, width: 'auto', flex: '1 1 140px', minWidth: 0 },
    }),
    h('input', { 'aria-label': 'Timer shorthand', placeholder: 'Optional shorthand', value: rename.shorthand, onChange: e => setRename({...rename,shorthand:e.target.value}), style: {...inp,flex:'1 1 120px',width:'auto'} }),
    h('input', { 'aria-label': 'Timer color', type:'color', value: rename.color, onChange:e=>setRename({...rename,color:e.target.value}), style:{width:40,height:30} }),
    h('textarea', { 'aria-label': 'Timer description', placeholder:'Timer description', value:rename.description, onChange:e=>setRename({...rename,description:e.target.value}), style:{...inp,flexBasis:'100%'} }),
    h('button', { type: 'submit', style: { ...inp, width: 'auto', cursor: 'pointer', color: C.te } }, 'Save'),
    h('button', {
      type: 'button', onClick: () => {if(leaveRename())setRename(null);}, style: { ...inp, width: 'auto', cursor: 'pointer' },
    }, 'Cancel'),
    rename.error && h('div', { role: 'alert', style: { flexBasis: '100%', color: C.rd, fontSize: 11 } }, rename.error));
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: closeLog, width:'min(1400px, 95vw)', height:'min(92vh, 900px)', maxH:'95vh', flex:true,contentClassName:'dps-timer-log-modal' },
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
          { onClick: () => { setShowReport(false); setShowSettings((v) => !v); }, style: { padding: '4px 10px' } },
          showSettings ? '← Log' : '⚙ Timers'
        ),
        h(Btn,{onClick:()=>{setShowSettings(false);setShowReport(v=>!v);}},showReport?'← Log':'Reports'),
        /*#__PURE__*/ React.createElement(
          'button',
          { onClick: closeLog, 'aria-label':'Close timer log', style: { ...inp,width:'auto',padding:'4px 10px',cursor:'pointer' } },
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
              h('button',{type:'button',style:{...inp,width:'auto'},title:'Copy timer description',onClick:()=>clipboardWriteOrSelect(d.description||'')},'Copy description'),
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
            onChangeAssociation&&h('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:8}},h('label',{style:{color:C.mu,fontSize:11}},'Link timer ',h('select',{style:{...inp,width:'auto'},value:associationId,onChange:e=>setAssociationTimerId(e.target.value),'aria-label':'Timer to link'},h('option',{value:'next'},'Next timer'),associationTargets.map(d=>h('option',{key:d.id,value:d.id},d.label)))),h('div',{style:{flex:1,minWidth:180}},h(TimerProjectPicker,{choices:pickerChoices,value:currentAssociation,onChange:ref=>onChangeAssociation(ref,associationId),label:'Link active or next timer'}))),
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
            h('div',{className:'dps-session-filter'},h('strong',null,'Sessions'),h('select',{'aria-label':'Session filter',value:sessionFilter,onChange:e=>setSessionFilter(e.target.value)},h('option',{value:'all'},'All'),h('option',{value:'drafts'},'Drafts ('+pending.length+')'),h('option',{value:'recorded'},'Recorded')),h('small',{style:{color:C.mu}},'Drafts are excluded from tracked time until approved.')),
            sessionFilter!=='recorded'&&pending.map(row=>h('div',{key:row.id,'data-session-id':row.id,style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',border:'1px solid '+C.yl,borderRadius:5,padding:8,marginBottom:5,outline:row.id===newSessionId||row.id===reviewTarget?'2px solid '+C.yl:undefined}},h('strong',null,'Draft'),h('span',null,labelForLogType(row.type)+' '+row.startTime+'–'+row.endTime+' ('+row.duration+' min)'),h('span',{style:{flex:1}},row.notes),h(Btn,{onClick:()=>setSessionEditor({row})},'Edit'),h('button',{type:'button',title:'Approve draft','aria-label':'Approve draft',style:{...snapshotButtonStyle,color:C.gr},onClick:()=>{if(!timerDraftReady(row)||!timerDefs.some(d=>d.id===row.timerId&&!d.retiredDate)){setSessionEditor({row});return;}requestSession(row,'approve-existing-draft');}},'✓'),h('button',{type:'button',title:'Discard draft','aria-label':'Discard draft',style:{...snapshotButtonStyle,color:C.rd},onClick:()=>{if(window.confirm('Discard this draft? It will not be recreated automatically.'))onDraftAction(row,'discard');}},'✕'))),
            sessionEditor&&h(TimerSessionEditor,{row:sessionEditor.row,recorded:!!sessionEditor.recorded,date:logDate,defs:timerDefs,choices:pickerChoices,onClose:()=>setSessionEditor(null),onSubmit:requestSession}),
            resolution&&h(GuidedResolution,{title:'Review overlapping timer sessions',detail:'Compare the proposed session with existing recorded time. Using an existing session preserves its original notes and link; only keep both for distinct activities.',onClose:()=>setResolution(null)},
              h('div',{style:{width:'100%',background:C.ca,padding:10,borderRadius:6}},h('strong',null,'Proposed: '+labelForLogType(resolution.row.type)+' '+resolution.row.startTime+'–'+resolution.row.endTime+' ('+resolution.row.duration+' min)'),h('p',null,resolution.row.notes||'')),
              ...resolution.conflict.map(r=>h('div',{key:r.id,style:{width:'100%',background:C.ca,padding:10,borderRadius:6}},h('strong',null,'Recorded: '+labelForLogType(r.type)+' '+r.startTime+'–'+r.endTime+' ('+r.duration+' min)'),h('p',null,r.notes||''),reuseAllowed&&timerExactConflict(resolution.row,r)&&h(Btn,{onClick:()=>confirmResolution({existingId:r.id})},'Use existing recorded session'))),
              trainingConflict&&h('p',{style:{color:C.yl}},'This draft belongs to a training session. Link existing measured time in the training session editor to preserve attendee references.'),
              resolutionError&&h('p',{role:'alert',style:{color:C.yl}},resolutionError),
              !trainingConflict&&resolution.conflict.length>0&&h(OBtn,{onClick:()=>confirmResolution({allowOverlap:true})},'Keep distinct sessions'),
              h(Btn,{onClick:()=>{if(resolution.mode==='approve-existing-draft')setSessionEditor({row:resolution.row});setResolution(null);}},'Edit proposed session'),
              h(Btn,{onClick:()=>setResolution(null)},'Cancel')),

            sessionFilter!=='drafts'&&React.createElement('div',{className:'dps-timer-log-row dps-timer-log-heading'},
              ['TIMER','START','END','MIN','STATUS','','','PROJECT / TASK'].map((label,i)=>React.createElement('div',{key:i},label))),
            sessionFilter!=='drafts'&&rows.map((r, i) =>
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: r.id,
                  ref:r.id===reviewTarget?reviewRef:undefined,
                  className:'dps-timer-log-row','data-session-id':r.id,
                  style: {
                    opacity: r.source === 'dept' ? 0.75 : 1,
                    outline:r.id===reviewTarget||r.id===newSessionId?'2px solid '+C.yl:undefined,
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
                  ariaLabel:'Session start time',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'startTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement(TimePicker, {
                  value: r.endTime || '',
                  ariaLabel:'Session end time',
                  onChange: r.source === 'dept' ? undefined : (v) => upField(i, 'endTime', v),
                  disabled: r.source === 'dept',
                }),
                /*#__PURE__*/ React.createElement('input', {
                  type: 'number',
                  'aria-label':'Session duration in minutes',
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
                        'aria-label':r.notes?'Edit notes':'Add notes',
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
                        title:'Delete session','aria-label':'Delete session',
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
                  h(TimerProjectPicker,{choices:pickerChoices,value:r,onChange:ref=>updateAssociation(i,ref),label:'Project/task for session '+(i+1)}),
                  !r.needsReview&&h('button',{type:'button',className:'dps-log-action',title:'Edit session','aria-label':'Edit session',onClick:()=>setSessionEditor({row:r,recorded:true})},'\u270E'),
                  r.source!=='dept'&&h('button',{type:'button',className:'dps-log-action',title:'Split session','aria-label':'Split session',onClick:()=>splitRow(i),disabled:r.needsReview||r.duration<2},'\u2702'),
                  h('button',{type:'button',className:'dps-log-action',title:'Copy session description','aria-label':'Copy session description',onClick:()=>clipboardWriteOrSelect('- '+labelForLogType(r.type)+'\n- '+(defByLogType.get(r.type)?.description||''))},'\u2398'))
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
              /*#__PURE__*/ React.createElement(Btn, { onClick: closeLog }, 'Close')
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
