// Snapshot is a read-only projection of the existing planner, project and clock records.
function growthTarget(state) {
  const value=state.accountabilityTarget;
  return Number.isInteger(value)&&value>=0&&value<=100?value:75;
}
// Keep view history separate from the persisted planner and from timer state.
function useGrowthNavigation(ready,route,onRestore,blocked) {
  const current=useRef(null),restore=useRef(null),callback=useRef(onRestore),blockedRef=useRef(blocked),scroll=useRef(new Map()),sequence=useRef(0);
  callback.current=onRestore;blockedRef.current=blocked;
  const key=JSON.stringify(route);
  useLayoutEffect(()=>{
    if(!ready)return;
    const getScroll=()=>document.querySelector('.dps-page-scroll');
    if(!current.current){
      const state={...route,dpsInternal:true,index:0};
      try{history.replaceState(state,'');current.current={key,state};}catch(e){}
      return;
    }
    if(restore.current){
      current.current={key,state:restore.current};
      const position=scroll.current.get(restore.current.index)||0;
      restore.current=null;
      requestAnimationFrame(()=>{const el=getScroll();if(el)el.scrollTop=position;});
      return;
    }
    if(key===current.current.key)return;
    const state={...route,dpsInternal:true,index:current.current.state.index+1};
    try{history.pushState(state,'');current.current={key,state};sequence.current++;}catch(e){}
  },[ready,key]);
  useEffect(()=>{
    if(!ready)return;
    const remember=e=>{if(current.current&&e.target?.classList?.contains('dps-page-scroll'))scroll.current.set(current.current.state.index,e.target.scrollTop);};
    const pop=e=>{
      const target=e.state;
      if(!target?.dpsInternal||!isPlannerDate(target.ds)||!current.current)return;
      if(blockedRef.current||dirtyEditors.size){
        const delta=current.current.state.index-target.index;
        if(delta)history.go(delta);
        return;
      }
      if(document.activeElement?.closest?.('.dps-page-scroll')&&document.activeElement.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]')&&!window.confirm('Leave the current editor? Unsaved changes may not be retained.')){
        const delta=current.current.state.index-target.index;if(delta)history.go(delta);return;
      }
      const {dpsInternal,index,...targetRoute}=target;
      if(JSON.stringify(targetRoute)===current.current.key)return;
      restore.current=target;callback.current(target);
    };
    document.addEventListener('scroll',remember,true);window.addEventListener('popstate',pop);
    return()=>{document.removeEventListener('scroll',remember,true);window.removeEventListener('popstate',pop);};
  },[ready]);
}
function growthWaiting(value) {
  return value&&typeof value==='object'&&typeof value.person==='string'&&value.person.trim()&&!value.resolvedAt
    ? {person:value.person.trim(),expected:isPlannerDate(value.expected)?value.expected:'',followup:isPlannerDate(value.followup)?value.followup:'',...(Array.isArray(value.history)?{history:value.history}:{})}:null;
}
function growthProjectItems(projects,buckets,date) {
  const out=[];
  for(const [bucket,list] of [[null,projects||[]],...Object.entries(buckets||{})]){
    if(!Array.isArray(list))continue;
    for(const project of list){
      if(project.archived||['complete','completed','done','archived','on-hold'].includes(project.status))continue;
      for(const item of project.items||[]){
        if(item.done||item.status==='done')continue;
        for(const entry of [item,...(item.steps||[])]){
          if(entry.done||entry.status==='done')continue;
          out.push({item:entry,id:'project:'+String(bucket||'')+':'+project.id+':'+entry.id,text:entry.text||entry.title||'Project item',tab:bucket?'dept-projects':'projects',date,record:project.id,bucket,source:project.title||'Project',ref:{projectId:project.id,projectBucketId:bucket,projectItemId:entry.id}});
        }
      }
    }
  }
  return out;
}
function growthWaitingRows(state,projects,date,buckets={}) {
  const result=[],seen=new Set();
  const lists=Object.entries(state).filter(([k,v])=>k.startsWith('tasks-')&&isPlannerDate(k.slice(6))&&Array.isArray(v));
  const linked=plannerTaskLinkIndex(lists);
  const memberKey=item=>item.taskGroupId&&item.subtaskId?'member:'+JSON.stringify([item.taskGroupId,item.subtaskId]):null;
  const identities=(day,item)=>{const ids=linkedPlannerTaskKeys(linked,day,item.id),member=memberKey(item);if(member)ids.add(member);return ids;};
  const completed=new Set();
  for(const [key,items] of lists){
    const day=key.slice(6),done=new Set((state['done-'+day]||[]).map(String));
    for(const id of done)completed.add(plannerTaskKey(day,id));
    for(const item of items)if(done.has(String(item.id))){const member=memberKey(item);if(member)completed.add(member);}
  }
  // Use the latest live occurrence, not an earlier waiting copy. A previously
  // materialized future deferral has a dated source link and is muted until arrival.
  for(const [key,items] of lists.sort((a,b)=>b[0].localeCompare(a[0]))) {
    const day=key.slice(6);
    for(const item of items) {
      if(!isTaskId(item.id))continue;
      const target=state['deferred-'+day]?.[item.id],queued=isPlannerDate(target)?target:null;
      if(day>date&&!isPlannerDate(item.deferSrcDate))continue;
      if(item.subtaskMovedTo&&!queued)continue;
      const copies=identities(day,item);
      if([...copies].some(copy=>seen.has(copy)))continue;
      for(const copy of copies)seen.add(copy);
      if(item.backlogArchived||[...copies].some(copy=>completed.has(copy)))continue;
      const waiting=growthWaiting(item.waitingOn),id=plannerTaskKey(day,item.id);
      if(!waiting)continue;
      if(item.isMainTask&&plannerTaskGroupsForDate(state,day,date).some(g=>g.id===item.taskGroupId&&g.total>0&&g.completed===g.total))continue;
      const deferredUntil=[queued,day>date?day:null].filter(d=>d&&d>date).sort().at(-1)||null;
      result.push({...waiting,item,id:'task:'+id,text:item.text,tab:'todo',date:day,record:item.id,source:'To-Do',ref:todoOriginReference(item),...(deferredUntil?{deferredUntil}:{})});
    }
  }
  const refKey=r=>r?.projectId&&r?.projectItemId?JSON.stringify([r.projectId,r.projectBucketId??null,r.projectItemId]):null;
  const projectRows=growthProjectItems(projects,buckets,date).flatMap(row=>{const waiting=growthWaiting(row.item.waitingOn);return waiting?[{...row,...waiting}]:[];});
  const projectKeys=new Set(projectRows.map(r=>refKey(r.ref)));
  return [...result.filter(r=>!projectKeys.has(refKey(r.ref))),...projectRows].sort((a,b)=>(a.followup||'9999').localeCompare(b.followup||'9999')||a.text.localeCompare(b.text));
}
function GrowthPriorityOrder({task,onUpdate,allowPin=false}) {
  const h=React.createElement;
  return h(React.Fragment,null,
    allowPin&&h('button',{type:'button',style:{...snapshotButtonStyle,color:task.pinned?C.yl:C.mu},onClick:()=>onUpdate({pinned:!task.pinned})},task.pinned?'Pinned':'Pin priority'),
    task.pinned&&h('label',{title:'Lower numbers appear first in Snapshot',style:{fontSize:10,color:C.mu}},'Order ',h('input',{type:'number',min:1,max:999,placeholder:'—','aria-label':'Snapshot priority order',value:task.snapshotOrder||'',style:{...snapshotButtonStyle,width:55,cursor:'text'},onChange:e=>{const n=Number(e.target.value);onUpdate({snapshotOrder:n>=1&&n<=999?n:null});}})));
}
function growthScheduleMetrics(state,date,events,now) {
  const r=workdayRecord(state,date),plan=r.plan;
  const start=workdayMinute(plan.start),end=workdayMinute(plan.end);
  const meal=plan.lunch>0?workdayScheduledLunch(state,date):null;
  const exclusions=r.leave.filter(l=>l.kind!=='paid-personal').map(l=>[workdayMinute(l.start),workdayMinute(l.end)]);
  if(meal){const mealStart=workdayMinute(meal[0]);exclusions.push([mealStart,Math.min(end,mealStart+plan.lunch)]);}
  const paid=m=>plan.working&&m>=start&&m<end&&!exclusions.some(([a,b])=>m>=a&&m<b);
  let scheduled=0,available=0,conflicts=0,remaining=0,remainingFree=0,inConflict=false;
  const actualDate=localISO(new Date(now)),cutoff=date===actualDate?new Date(now).getHours()*60+new Date(now).getMinutes():date<actualDate?1440:0;
  for(let m=0;m<1440;m++){
    const count=events.filter(e=>e.start<=m&&e.end>m).length;
    if(count>1&&!inConflict)conflicts++;
    inConflict=count>1;
    if(!paid(m))continue;
    if(count)scheduled++;else available++;
    if(m>=cutoff){remaining++;if(!count)remainingFree++;}
  }
  // Without a placed lunch block reserve the allowance from free time first; do not invent a time slot.
  const allowance=!meal?Math.min(plan.lunch,scheduled+available):0;
  const freeDeduction=Math.min(available,allowance);
  const remainingAllowance=!meal&&!r.punches.some(p=>p.type==='lunch-end')?Math.min(allowance,remaining):0;
  return {scheduled:scheduled-(allowance-freeDeduction),available:available-freeDeduction,conflicts,remaining:remaining-remainingAllowance,remainingFree:Math.max(0,remainingFree-remainingAllowance)};
}
function growthAccountability(state,defs,date,now) {
  const existing=state['workday-'+date];
  const record=existing||workdayRecord(state,date);
  const m=workdayReconcile({...state,['workday-'+date]:record},defs,date,now);
  const known=!!existing&&m.actualKnown&&m.net>0;
  return {...m,known,percent:known?Math.min(100,Math.round((m.work+m.away)*100/m.net)):null,target:growthTarget(state)};
}
function growthNotifications(state, snapshot, waiting, today, now,projectItems=[]) {
  const rows=[];
  const add=(id,severity,text,detail,tab,date,record)=>rows.push({id,severity,text,detail,tab,date,record});
  const due=payPeriodUpcoming(state,today,now).review;
  if(due.status==='pending'&&due.start>='2026-12-20'&&today>=due.reminder){
    add('timecard:'+due.start,due.display==='Overdue'?'critical':due.display==='Past target'?'action':'upcoming','Timecard '+(due.display==='Overdue'?'deadline overdue':due.display==='Past target'?'approval target passed':'approval approaching'),due.approval+' '+due.time+' · final '+due.due,'timecard',due.start);
  }
  if(snapshot.pastDue.length)add('overdue:'+today,'action',snapshot.pastDue.length+' overdue task'+(snapshot.pastDue.length===1?'':'s'),'Review task deadlines','todo',today,null);
  for(const row of waiting){
    if(isPlannerDate(row.deferredUntil)&&row.deferredUntil>today)continue;
    if(row.followup&&row.followup<=today)rows.push({...row,id:'followup:'+row.id,severity:'action',persistent:true,text:'Follow up: '+row.text,detail:row.person+' - '+row.followup});
    if(row.expected&&row.expected<today)rows.push({...row,id:'waiting-overdue:'+row.id,severity:'action',persistent:true,text:'Waiting past expected completion: '+row.text,detail:row.person+' - '+row.expected});
  }
  for(const row of projectItems)if(isPlannerDate(row.item.dueDate)&&row.item.dueDate<=payPeriodAdd(today,3))rows.push({...row,id:'deadline:'+row.id,severity:row.item.dueDate<today?'action':'upcoming',text:'Project deadline: '+row.text,detail:row.source+' · '+row.item.dueDate});
  for(const [key,record] of Object.entries(state)) {
    if(key.startsWith('workday-')&&isPlannerDate(key.slice(8))&&key.slice(8)<today&&record?.punches?.length&&(record.needsReview||workdayStatus(record)!=='off'))
      add('clock:'+key,'critical','Missing clock-out entry',key.slice(8),'workday',key.slice(8));
    if(key.startsWith('timerLogs-')&&isPlannerDate(key.slice(10))&&Array.isArray(record))
      for(const row of record)if(row.needsReview)add('timer:'+key+':'+row.id,'action','Timer entry needs review',row.type+' · '+key.slice(10),'timer',key.slice(10),row.id);
  }
  const ready=timerPendingDrafts(state).filter(row=>timerDraftReady(row,now));
  if(ready.length)add('timer-drafts:'+ready[0].date,'action',ready.length+' timer draft'+(ready.length===1?'':'s')+' ready to review','Review without adding time automatically','timer',ready[0].date,ready[0].id);
  const rank={critical:0,action:1,upcoming:2};
  return rows.sort((a,b)=>rank[a.severity]-rank[b.severity]||a.id.localeCompare(b.id));
}
function growthWaitingEvent(value,draft,action,now=new Date().toISOString(),note=''){
  const current=growthWaiting(value),history=Array.isArray(value?.history)?value.history:[];
  const entry={at:now,action,person:draft.person,expected:draft.expected,followup:draft.followup,...(note.trim()?{note:note.trim()}: {})};
  return action==='resolve'?{...value,history:[...history,entry],resolvedAt:now}: {person:draft.person.trim(),expected:draft.expected||'',followup:draft.followup||'',history:[...history,entry]};
}
function GrowthWaitingControl({task,onUpdate}) {
  const h=React.createElement,waiting=growthWaiting(task.waitingOn),[open,setOpen]=useState(false),[draft,setDraft]=useState(null),[note,setNote]=useState('');
  const field={...snapshotButtonStyle,color:C.tx,cursor:'text'};
  const history=Array.isArray(task.waitingOn?.history)?task.waitingOn.history:[];
  const dirty=open&&(note||['person','expected','followup'].some(k=>(draft[k]||'')!==(waiting?.[k]||'')));
  const allow=useDraftGuard(dirty,'Waiting on Others');
  const cancel=()=>{if(allow())setOpen(false);};
  const submit=action=>{if(onUpdate(growthWaitingEvent(task.waitingOn,draft,action,new Date().toISOString(),note))!==false)setOpen(false);};
  return h(React.Fragment,null,h('button',{type:'button',style:{...snapshotButtonStyle,color:waiting?C.te:C.mu},onClick:e=>{e.stopPropagation();setDraft(waiting||{person:'',expected:'',followup:''});setNote('');setOpen(true);}},waiting?'Waiting: '+waiting.person:'Waiting on.'),
    open&&h(Modal,{onClose:cancel,width:480},h('div',{style:{padding:18,display:'grid',gap:10}},
      h('strong',null,'Waiting on Others'),h('span',{style:{color:C.mu}},task.text||task.title),
      ...[['person','Responsible person','text'],['expected','Expected completion','date'],['followup','Next follow-up','date']].map(([key,label,type])=>h('label',{key,style:{display:'grid',gap:4}},label,h('input',{type,value:draft[key],style:field,onChange:e=>setDraft({...draft,[key]:e.target.value})}))),
      h('label',null,'Follow-up note',h('textarea',{value:note,rows:3,style:{...field,width:'100%'},onChange:e=>setNote(e.target.value)})),
      h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},h('button',{style:snapshotButtonStyle,disabled:!draft.person.trim(),onClick:()=>submit(waiting?'reschedule':'start')},waiting?'Save / reschedule':'Save waiting status'),waiting&&h('button',{style:snapshotButtonStyle,disabled:!draft.person.trim(),onClick:()=>submit('followup')},'Log follow-up'),waiting&&h('button',{style:snapshotButtonStyle,onClick:()=>submit('resolve')},'Resolve waiting'),h('button',{style:snapshotButtonStyle,onClick:cancel},'Cancel')),
      history.length>0&&h('details',null,h('summary',null,'Follow-up history ('+history.length+')'),...history.slice().reverse().map((r,i)=>h('p',{key:i,style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}},r.at+' - '+r.action+(r.followup?' - Next '+r.followup:'')+(r.note?'\n'+r.note:'')))))));
}
function GrowthDateNavigator({date,today,dateInput,onInput,onSelect,onShift,routeKey}) {
  const h=React.createElement,[pinned,setPinned]=useState(false),[hover,setHover]=useState(false),root=useRef(null),trigger=useRef(null);
  const close=()=>{setPinned(false);setHover(false);};
  useEffect(close,[routeKey]);
  useEffect(()=>{const outside=e=>{if(!root.current?.contains(e.target))close();};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[]);
  const open=pinned||hover;
  return h('div',{ref:root,className:'dps-floating-date',onMouseEnter:e=>{if(e.nativeEvent.pointerType!=='touch')setHover(true);},onMouseLeave:()=>setHover(false),onKeyDown:e=>{if(e.key==='Escape'){close();trigger.current?.focus();e.stopPropagation();}}},
    h('button',{ref:trigger,type:'button',style:{...snapshotButtonStyle,color:date===today?C.bl:C.yl},'aria-label':'Planner date navigator','aria-expanded':open,onClick:()=>{if(pinned)close();else setPinned(true);}},'▦',date!==today?' '+fmtShortDate(date):''),
    open&&h('div',{className:'dps-floating-date-panel',role:'group','aria-label':'Planner date'},
      h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}},h('button',{style:snapshotButtonStyle,'aria-label':'Previous working day',onClick:()=>{setPinned(true);onShift(-1);}},'‹'),h('strong',null,fmtDate(date)),h('button',{style:snapshotButtonStyle,'aria-label':'Next working day',onClick:()=>{setPinned(true);onShift(1);}},'›')),
      h('input',{type:'date','aria-label':'Select planner date',value:date,onChange:e=>{if(e.target.value){setPinned(true);onSelect(e.target.value);}},style:{...snapshotButtonStyle,width:'100%',colorScheme:'dark'}}),
      h('input',{'aria-label':'Enter planner date',value:dateInput,onChange:e=>{setPinned(true);onInput(e.target.value);},style:{...snapshotButtonStyle,width:'100%',cursor:'text'}}),
      h('button',{style:snapshotButtonStyle,onClick:()=>{setPinned(true);onSelect(today);}},'Return to Today')));
}
function GrowthNotificationBell({rows,onOpen,onSnooze}) {
  const h=React.createElement,first=rows[0],color=first?.severity==='critical'?C.rd:first?.severity==='action'?C.yl:C.bl;
  return h(DailyLayoutDisclosure,{label:h('span',{style:{display:'flex',gap:5,alignItems:'center',color}},h('svg',{viewBox:'0 0 24 24',width:18,height:18,fill:'none',stroke:'currentColor',strokeWidth:1.8,'aria-label':'Notifications'},h('path',{d:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 20h4'})),rows.length>0&&h('strong',null,rows.length)),className:'dps-notification-bell'},
    h('strong',null,'Notifications'),rows.length===0&&h('span',{style:{color:C.mu}},'All caught up'),
    ...rows.map(row=>h('div',{key:row.id,className:'dps-notification-row'},
      h('button',{style:snapshotButtonStyle,onClick:()=>onOpen(row)},row.text),
      h('span',{style:{color:C.mu,fontSize:11}},row.detail),
      row.severity!=='critical'&&!row.persistent&&h('button',{style:snapshotButtonStyle,onClick:()=>onSnooze(row.id)},'Snooze until tomorrow'))));
}
function GrowthPhilosophy({onClose}) {
  const h=React.createElement,nodes=[['Observe',180,25,C.bl],['Reflect',300,105,'#818cf8'],['Identify',255,215,C.pu],['Improve',105,215,C.te],['Evaluate',60,105,C.gr]];
  return h(Modal,{onClose,width:790},h('article',{className:'dps-growth-philosophy',style:{padding:20,display:'grid',gap:12}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},h('h2',{style:{margin:0}},'Growth Through Intention'),h('button',{style:snapshotButtonStyle,onClick:onClose},'Close')),
    h('p',null,'DPS exists to support intentional, self-directed personal and professional growth through awareness, reflection, accountability and continuous improvement. It provides evidence to inform decisions, not judgments about performance. It encourages ownership of development while welcoming external feedback as an opportunity to uncover blind spots and accelerate growth.'),
    h('svg',{viewBox:'0 0 360 246',role:'img','aria-label':'Personal growth cycle: Observe, Reflect, Identify, Improve, Evaluate, informed by feedback',style:{width:'100%',maxHeight:240}},
      h('defs',null,h('marker',{id:'growth-arrow',markerWidth:7,markerHeight:7,refX:6,refY:3.5,orient:'auto'},h('path',{d:'M0 0 L7 3.5 L0 7Z',fill:C.mu}))),
      h('circle',{cx:180,cy:126,r:64,fill:C.ca,stroke:C.bo,strokeDasharray:'4 5'}),
      ...['M226 25 Q300 34 300 84','M312 127 Q320 183 278 193','M209 215 L151 215','M80 194 Q39 171 52 128','M60 84 Q65 29 130 25'].map(d=>h('path',{key:d,d,stroke:C.mu,strokeWidth:1.5,fill:'none',markerEnd:'url(#growth-arrow)'})),
      ...nodes.map(([label,x,y,color])=>h('g',{key:label},h('rect',{x:x-44,y:y-17,width:88,height:34,rx:8,fill:C.ca,stroke:color}),h('text',{x,y:y+4,fill:color,textAnchor:'middle',fontSize:12,fontWeight:700},label))),
      h('text',{x:180,y:120,fill:C.tx,textAnchor:'middle',fontSize:15,fontWeight:700},'Personal Growth'),h('text',{x:180,y:140,fill:C.mu,textAnchor:'middle',fontSize:10},'Informed by feedback')),
    h('div',{className:'dps-growth-pillars'},...[
      ['Self-Awareness','Understand your actions, habits, priorities and patterns.'],
      ['Self-Reflection','Evaluate experiences and identify opportunities to improve.'],
      ['Self-Directed Development','Take ownership of growth through intentional goals and actions.'],
      ['External Calibration','Welcome feedback to uncover blind spots, challenge assumptions and accelerate growth.']
    ].map(([title,detail])=>h('section',{key:title},h('strong',{style:{color:C.bl}},title),h('p',null,detail)))),
    h('em',{style:{textAlign:'center',color:C.mu}},'Progress over perfection. Awareness over judgment. Ownership over dependency.')));
}
function GrowthSnapshot({data,state,defs,now,waiting,notifications,projectItems=[],onOpen,onDigest}) {
  const h=React.createElement,date=data.today,today=localISO(new Date(now)),tomorrow=payPeriodAdd(date,1),[expanded,setExpanded]=useState(false);
  const metric=growthAccountability(state,defs,date,now),schedule=data.schedule||[],next=data.tomorrowSchedule||snapshotSchedule(state['time-'+tomorrow]),metrics=growthScheduleMetrics(state,date,schedule,now),tomorrowMetrics=growthScheduleMetrics(state,tomorrow,next,now);
  const current=now&&date===today?new Date(now).getHours()*60+new Date(now).getMinutes():date<today?1440:-1;
  const key=r=>r?.projectId&&r?.projectItemId?JSON.stringify([r.projectId,r.projectBucketId??null,r.projectItemId]):null;
  const taskPriorities=data.priorityTasks.filter(r=>!growthWaiting(r.item.waitingOn)||r.pinned).map(r=>({text:r.item.text,detail:['To-Do',r.parent,r.item.dueDate&&'Due '+r.item.dueDate].filter(Boolean).join(' · '),badge:r.pinned?'Pinned':r.status||r.item.priority,tab:'todo',date:r.day,record:r.item.id,item:r.item,ref:todoOriginReference(r.item)}));
  const linked=new Set(taskPriorities.map(r=>key(r.ref)).filter(Boolean));
  const projectPriorities=projectItems.filter(r=>!linked.has(key(r.ref))&&(!growthWaiting(r.item.waitingOn)||r.item.pinned)&&(r.item.pinned||r.item.dueDate===date||r.item.priority==='High')).map(r=>({...r,detail:[r.source,r.item.dueDate&&'Due '+r.item.dueDate].filter(Boolean).join(' · '),badge:r.item.pinned?'Pinned':r.item.priority||'Due today'}));
  const priorities=[...taskPriorities,...projectPriorities].sort((a,b)=>Number(!!b.item.pinned)-Number(!!a.item.pinned)||(a.item.snapshotOrder||9999)-(b.item.snapshotOrder||9999)||((priOrder[a.item.priority]??3)-(priOrder[b.item.priority]??3)));
  const done=new Set((state['done-'+date]||[]).map(String));
  const completed=plannerDailyCompletions(state,date).map(({item:t,day})=>({text:t.text,detail:'Completed',tab:'todo',date:day,record:t.id,completed:true}));
  const renderRow=(row,i)=>h('button',{key:row.id||i,type:'button',className:'dps-growth-row',onClick:()=>onOpen(row),title:row.text,style:{opacity:row.completed?0.65:1}},
    h('span',{style:{minWidth:0,flex:1}},h('strong',{style:{textDecoration:row.completed?'line-through':undefined}},row.text),row.detail&&h('small',null,row.detail)),
    row.badge&&h('small',{style:{color:row.badge==='Critical'?C.rd:row.badge==='Past Due'||row.badge==='Action'?C.yl:C.bl}},row.badge),h('span',{style:{color:C.mu}},'›'));
  const card=(title,link,rows,extra,empty,footer)=>h('section',{className:'dps-growth-card','aria-label':title},h('header',null,h('h3',null,title),link&&h('button',{style:snapshotButtonStyle,onClick:()=>onOpen(link)},link.label)),extra,rows?.length?rows.map(renderRow):empty&&h('p',{style:{color:C.mu}},empty),footer);
  const scheduleRows=(events,d)=>events.map((e,i)=>({text:e.text,detail:snapshotTime(e.start)+' – '+snapshotTime(e.end),badge:d===date&&e.start<=current&&e.end>current?'Now':d===date&&e.start>current&&!events.slice(0,i).some(p=>p.start>current)?'Next':null,completed:d===date&&e.end<=current,tab:'schedule',date:d,record:'slot:'+e.start}));
  const min=m=>fmtMs(Math.max(0,Math.round(m*60000)));
  const progress=metric.expected>0?Math.min(100,metric.net*100/metric.expected):0;
  const dist=Object.entries(metric.categoryMinutes||{}).filter(([,v])=>v>0).map(([key,v])=>{const def=defs.find(d=>d.id===key||d.logType===key);return {key,v,name:def?.label||({away:'Away',untracked:'Untracked',review:'Needs review',concurrent:'Concurrent activities'})[key]||key,color:def?timerDefColor(def):key==='untracked'?C.mu:key==='concurrent'?C.pu:C.te};});
  return h('div',{className:'dps-growth-snapshot'},
    h('header',{className:'dps-growth-heading'},h('div',null,h('h2',null,'Snapshot'),h('span',{style:{color:C.mu}},fmtDate(date))),h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},h('button',{style:snapshotButtonStyle,onClick:()=>onOpen({tab:'overview',date})},'Training overview'),h('button',{style:snapshotButtonStyle,onClick:onDigest},'Today’s Digest'))),
    notifications.length>0&&h('section',{className:'dps-growth-card dps-growth-action','aria-label':'Action Center'},h('header',null,h('h3',null,'Action Center'),h('small',null,notifications.length+' outstanding'+(date!==today?' · current day':''))),h('div',{className:'dps-growth-alert-grid'},...notifications.map((r,i)=>renderRow({...r,badge:r.severity==='critical'?'Critical':r.severity==='action'?'Action':'Upcoming'},i)))),
    h('div',{className:'dps-growth-grid'},
      card('Today’s Priorities',{tab:'todo',date,label:'To-Do'},priorities.slice(0,expanded?undefined:5),h(React.Fragment,null,h('div',{className:'dps-growth-meter'},h('div',{style:{width:(completed.length+priorities.length?100*completed.length/(completed.length+priorities.length):0)+'%',background:C.gr}})),h('small',null,completed.length+' of '+(completed.length+priorities.length)+' complete'),priorities.length>5&&h('button',{style:snapshotButtonStyle,onClick:()=>setExpanded(!expanded)},expanded?'Show fewer':'Show all '+priorities.length),completed.length>0&&h('details',null,h('summary',null,'Completed ('+completed.length+')'),...completed.map(renderRow))),'No priorities due or pinned.'),
      card('Today’s Schedule',{tab:'schedule',date,label:'Schedule'},scheduleRows(schedule,date),h('div',{className:'dps-growth-metrics'},h('span',null,'Scheduled ',h('strong',null,min(metrics.scheduled))),h('span',null,'Available ',h('strong',null,min(metrics.available))),h('span',null,'Conflicts ',h('strong',null,metrics.conflicts)),date===today&&h('span',null,'Remaining free ',h('strong',null,min(metrics.remainingFree)))),'No scheduled events.',h('details',null,h('summary',null,'Tomorrow · '+next.length+' events · '+min(tomorrowMetrics.scheduled)+' scheduled'),...scheduleRows(next,tomorrow).map(renderRow),!next.length&&h('p',{style:{color:C.mu}},'No scheduled events.'))),
      card('Daily Progress',{tab:'stats',date,label:'Statistics'},null,h('div',{className:'dps-growth-progress'},
        h('div',{className:'dps-growth-metrics'},h('span',null,'Paid elapsed ',h('strong',null,metric.known?min(metric.net):'—')),h('span',null,'Expected ',h('strong',null,min(metric.expected))),h('span',null,'Accounted ',h('strong',{style:{color:metric.known&&metric.percent>=metric.target?C.gr:C.mu}},metric.known?metric.percent+'%':'—')),h('span',null,'Untracked ',h('strong',null,metric.known?min(metric.untracked):'—'))),
        h('small',null,'Workday progress'),h('div',{className:'dps-growth-meter'},h('div',{style:{width:progress+'%',background:C.bl}})),
        h('small',null,'Time accountability · '+metric.target+'% baseline'),h('div',{className:'dps-growth-meter'},metric.known&&h('div',{style:{width:metric.percent+'%',background:metric.percent>=metric.target?C.gr:C.yl}}),h('i',{style:{left:metric.target+'%'}})),
        !metric.known&&h('p',{style:{color:C.mu}},'No actual paid time recorded for this date.'),
        metric.known&&h('div',{className:'dps-growth-meter'},...dist.map(d=>h('div',{key:d.key,style:{width:(100*d.v/metric.net)+'%',background:d.color}}))),
        ...dist.map(d=>h('div',{key:d.key,className:'dps-growth-legend'},h('span',{style:{background:d.color}}),d.name,h('strong',null,min(d.v)))),
        h('small',null,'Concurrent timer overlap: '+min(metric.concurrent)),h('button',{style:snapshotButtonStyle,onClick:()=>onOpen({tab:'timer',date})},'Timer Log'))),
      waiting.length>0&&card('Waiting on Others',null,waiting.map(r=>({...r,detail:[r.person,r.expected&&'Expected '+r.expected,r.followup&&'Follow up '+r.followup,r.deferredUntil&&'Deferred until '+r.deferredUntil].filter(Boolean).join(' · ')})),null,null)));
}
