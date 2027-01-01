// DPS regression checks. Run: node DPS-regression.mjs path/to/DPS.html [optional dps-fake-test-data.json]
// No real folder, network, browser, or user data are accessed. Uses production helper functions.
export async function runDpsRegression(source, fixture = null) {
  const results = [];
  const assert = (x, message) => { if (!x) throw new Error(message || 'Assertion failed'); };
  const equal = (a, b, message) => assert(JSON.stringify(a) === JSON.stringify(b),
    (message || 'Values differ') + ': ' + JSON.stringify(a) + ' vs ' + JSON.stringify(b));
  const test = async (name, fn) => {
    try { await fn(); results.push({ name, pass: true }); }
    catch (e) { results.push({ name, pass: false, error: e.message }); }
  };
  const extract = (name) => {
    const regular = source.indexOf('\nfunction ' + name + '(');
    const start = regular < 0 ? source.indexOf('\nasync function ' + name + '(') : regular;
    if (start < 0) throw new Error('Missing production helper ' + name);
    const end = source.indexOf('\n}', start) + 2;
    assert(end > start, 'Could not find function end: ' + name);
    return source.slice(start, end);
  };
  const constBlock = (a, b) => {
    const start = source.indexOf(a), end = source.indexOf(b, start);
    assert(start >= 0 && end > start, 'Missing production constants: ' + a);
    return source.slice(start, end);
  };
  const names = ['isRecord','isPlannerDate','isTaskId','validProjectObjectives','changeProjectObjective','assignMilestoneObjective','projectHierarchyGroups','objectiveProgress','moveProjectHierarchyItem','migrateProjectObjectives','migrateDepartmentProjectObjectives','checkSafeData','timerDraftClock','timerDraftValid','timerDraftReady','timerPendingDrafts','timerSourceDraft','timerDraftConflicts','timerResolveDraft','validatePlannerSession','validateStoredValue',
    'plannerTaskSources','plannerTaskLinkIndex','linkedPlannerTaskKeys','plannerIdentityKeys','plannerTaskIdentitySet','hasPlannerIdentity',
    'latestTaskDayBefore','unfinishedCarrySources','carryOpenPlannerTasks','resolveTaskDeferrals','repairMovedDeferrals',
    'plannerTaskGroupsForDate','restoreDeferredPlannerSubtask','undeferPlannerTaskToDate','todoGroupMemberView','removeCompletedCarryovers','plannerTimerIsRunning','clearExpiredPlannerTimers','plannerRunningTimerDay','plannerTimerElapsed','adjustPlannerTimer','timerWriteConfirmed','togglePlannerTimer'];
  const api = new Function(
    constBlock('const MAX_IMPORT_BYTES =', '/** Recognizes a non-array object') +
    constBlock('const localISO =', '/**\n * snapToWeekday') +
    "const plannerTaskKey = (date,id) => date+':'+String(id); let n=0; const nid=()=> 'test-copy-'+(++n); const isTaskPastDue=()=>false;" +
    names.map(extract).join('\n') + '\nreturn {' + names.join(',') + '};')();
  const t = '2026-12-18', p = '2026-12-17', pp = '2026-12-16';
  const task = (id, text, extra = {}) => ({ id, text, ...extra });
  const original = task('a','Follow up',{notes:'alpha',dueDate:t,webUrl:'https://example.com',priority:'High'});
  const state = (tasks, def, dest=[]) => ({['tasks-'+p]:tasks,['deferred-'+p]:def,['tasks-'+t]:dest});
  await test('Six embedded JavaScript blocks parse', () => {
    const scripts = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
    equal(scripts.length, 6); for (const block of scripts) new Function(block[1]);
  });
  await test('Same-title independent deferral arrives without overwriting destination', () => {
    const s=state([original],{a:t},[task('b','Follow up',{notes:'beta'})]);
    const n=api.resolveTaskDeferrals(s,t,t);
    equal(n['tasks-'+t].map(x=>x.notes),['beta','alpha']);
    equal(n['tasks-'+t][1].dueDate,t); equal(n['tasks-'+t][1].webUrl,original.webUrl);
    equal(n['tasks-'+t][1].priority,'High'); equal(n['deferred-'+p],{});
    equal(n['tasks-'+p][0].subtaskMovedTo,t); assert(api.resolveTaskDeferrals(n,t,t)===n,'Idempotence');
  });
  await test('Two independent same-title source tasks both arrive', () => {
    const s=state([original,task('b','Follow up',{notes:'beta'})],{a:t,b:t});
    const n=api.resolveTaskDeferrals(s,t,t); equal(n['tasks-'+t].length,2);
  });
  await test('Existing linked target copy settles stale explicit queue without duplication', () => {
    const n=api.resolveTaskDeferrals(state([original],{a:t},[task('b','Renamed',{deferSrcId:'a',deferSrcDate:p,notes:'edited'})]),t,t);
    equal(n['tasks-'+t].length,1); equal(n['tasks-'+t][0].notes,'edited'); equal(n['deferred-'+p],{});
  });
  const parent=task('g','Master',{taskGroupId:'G',isMainTask:true});
  const child=task('c','Child',{taskGroupId:'G',subtaskId:'C',subtaskMovedTo:t,notes:'retain',dueDate:t,priority:'High',webUrl:'https://example.com'});
  const sibling=task('d','Done',{taskGroupId:'G',subtaskId:'D',notes:'historical'});
  await test('Mixed master has separate active, deferred, and completed members', () => {
    const active=task('a','Active',{taskGroupId:'G',subtaskId:'A'});
    const future=task('b','Future',{taskGroupId:'G',subtaskId:'B'});
    const s={['tasks-'+t]:[parent,active,future,sibling],['done-'+t]:['d'],['deferred-'+t]:{b:'2026-12-30'}};
    const g=api.plannerTaskGroupsForDate(s,t,t)[0], map=new Map([['A',active]]);
    equal(g.members.map(m=>api.todoGroupMemberView(m,map)),['active','deferred','completed']);
    const other=api.plannerTaskGroupsForDate({...s,['tasks-2026-12-30']:[future]},'2026-12-30',t)[0];
    equal(other.members.map(m=>api.todoGroupMemberView(m,new Map([['B',future]]))),['deferred','active','completed']);
  });
  await test('Un-defer same-day source cancels queued destination, preserves fields and is idempotent', () => {
    const c={...child,subtaskMovedTo:'2026-12-30'}, s={['tasks-'+t]:[parent,c,sibling],['done-'+t]:['d'],['deferred-'+t]:{c:'2026-12-30'}};
    const n=api.undeferPlannerTaskToDate(s,t,t,'c');
    const {subtaskMovedTo,...expected}=c; equal(n['tasks-'+t][1],expected); equal(n['deferred-'+t],{});
    assert(n['tasks-'+t][2]===sibling); assert(n['done-'+t]===s['done-'+t]);
    assert(api.undeferPlannerTaskToDate(n,t,t,'c')===n);
    assert(api.resolveTaskDeferrals(n,'2026-12-30',t)===n);
  });
  await test('Un-defer materialized future copy restores original ID and survives reload repair', () => {
    const f='2026-12-30', c={...child,subtaskMovedTo:f};
    const target={...child,subtaskMovedTo:undefined,id:'cc',deferSrcDate:t,deferSrcId:'c',notes:'latest edit'};
    const s={['tasks-'+t]:[parent,c,sibling],['tasks-'+f]:[target],['done-'+t]:['d']};
    const n=api.undeferPlannerTaskToDate(s,t,f,'cc');
    equal(n['tasks-'+t][1].id,'c'); equal(n['tasks-'+t][1].notes,'latest edit');
    equal(n['tasks-'+f][0].subtaskMovedTo,t); assert(n['tasks-'+t][2]===sibling);
    assert(api.repairMovedDeferrals(n)===n); assert(api.undeferPlannerTaskToDate(n,t,f,'cc')===n);
    assert(api.undeferPlannerTaskToDate(n,t,t,'d')===n);
  });
  await test('Un-defer standalone from other day creates one linked copy, preserves previous row', () => {
    const s={['tasks-'+p]:[original],['deferred-'+p]:{a:'2026-12-30'}};
    const n=api.undeferPlannerTaskToDate(s,t,p,'a');
    equal(n['tasks-'+p][0],{...original,subtaskMovedTo:t});
    equal(n['tasks-'+t].length,1); equal(n['tasks-'+t][0].notes,original.notes); equal(n['deferred-'+p],{});
    assert(api.undeferPlannerTaskToDate(n,t,p,'a')===n); assert(api.repairMovedDeferrals(n)===n);
  });
  await test('To-Do sections use collapsed details and wire individual and group restore', () => {
    const c=source.slice(source.indexOf('function CollectTab('),source.indexOf('function CollectTab(')+65000);
    assert(c.includes("'details',\n                  { key: 'deferred-' + ds, 'aria-label': 'Deferred' }"));
    assert(c.includes("'details',{key:'completed-'+ds,'aria-label':'Completed'}"));
    assert(c.includes("group.members.filter(member => memberView(member) === view)"));
    assert(c.includes("onUndeferTask(day, item.id)")); assert(c.includes("onUndeferGroup(group.id)"));
  });
  await test('Explicit stale grouped queue automatically restores a missing target copy', () => {
    const s={['tasks-'+p]:[parent,child,sibling],['done-'+p]:['d'],['deferred-'+p]:{c:t}};
    const n=api.resolveTaskDeferrals(s,t,t);
    equal(n['tasks-'+t].length,1); const a=n['tasks-'+t][0];
    equal(a.subtaskId,'C'); equal(a.notes,'retain'); equal(a.dueDate,t); equal(a.webUrl,child.webUrl); equal(a.priority,'High');
    assert(!a.subtaskMovedTo); equal(n['done-'+p],['d']); equal(n['tasks-'+p][2],sibling);
    assert(api.resolveTaskDeferrals(n,t,t)===n);
  });
  await test('Marker-only orphan is visible but not silently reopened; explicit restore works once', () => {
    const s={['tasks-'+p]:[parent,child,sibling],['done-'+p]:['d']};
    assert(api.resolveTaskDeferrals(s,t,t)===s);
    equal(api.plannerTaskGroupsForDate(s,t,t).length,1);
    const n=api.restoreDeferredPlannerSubtask(s,t,'G','C',t);
    equal(n['tasks-'+t].length,1); equal(n['tasks-'+t][0].notes,'retain');
    assert(api.restoreDeferredPlannerSubtask(n,t,'G','C',t)===n);
    equal(n['done-'+p],['d']); equal(n['tasks-'+p][2],sibling);
  });
  await test('Same-day stale queue clears marker without changing ID', () => {
    const s={['tasks-'+t]:[parent,child],['deferred-'+t]:{c:t}};
    const n=api.resolveTaskDeferrals(s,t,t);
    equal(n['tasks-'+t].map(x=>x.id),['g','c']); assert(!n['tasks-'+t][1].subtaskMovedTo);
    equal(n['deferred-'+t],{});
  });
  await test('Completed grouped member is never reopened', () => {
    const s={['tasks-'+p]:[parent,child,sibling],['deferred-'+p]:{c:t},
      ['tasks-'+t]:[task('cc','Child',{taskGroupId:'G',subtaskId:'C',deferSrcId:'c',deferSrcDate:p})],['done-'+t]:['cc']};
    assert(api.resolveTaskDeferrals(s,t,t)===s);
    assert(api.restoreDeferredPlannerSubtask(s,t,'G','C',t)===s);
  });
  await test('Carry-forward keeps same-name independent work and existing edits', () => {
    const s={['tasks-'+p]:[original],['tasks-'+t]:[task('b','Follow up',{notes:'beta'})]};
    const n=api.carryOpenPlannerTasks(s,t);
    equal(n['tasks-'+t].map(x=>x.notes),['beta','alpha']);
    assert(api.carryOpenPlannerTasks(n,t)===n);
  });
  await test('Carry-forward recognizes linked ancestor, not title, and retains rejected/skipped records', () => {
    const s={['tasks-'+pp]:[original],['tasks-'+p]:[task('a2','Edited',{carrySrcId:'a',carrySrcDate:pp}),task('b','Reject')],
      ['tasks-'+t]:[task('a3','Further edit',{carrySrcId:'a',carrySrcDate:pp,notes:'local'})],
      ['rejectedCarries-'+t]:['b'],['skippedRoutines-'+t]:['r']};
    assert(api.carryOpenPlannerTasks(s,t)===s);
  });
  await test('Completed-descendant reconciliation preserves unrelated same-title tasks', () => {
    const s={['tasks-'+p]:[original],['done-'+p]:['a'],
      ['tasks-'+t]:[task('copy','Follow up',{carrySrcId:'a',carrySrcDate:p}),task('b','Follow up',{notes:'unrelated'})]};
    const n=api.removeCompletedCarryovers(s);
    equal(n['tasks-'+t].map(x=>x.id),['b']); equal(n['done-'+p],['a']);
  });
  const def={id:'training',key:'train',logType:'Training'}, start=+new Date(t+'T08:00:00');
  await test('Timer display advances without mutating persistent state; start/stop records duration', () => {
    const s=api.togglePlannerTimer({},t,def,start,'log').state, before=JSON.stringify(s);
    equal(api.plannerTimerElapsed(s,t,'train',start+10*60000),600000);
    equal(JSON.stringify(s),before);
    const stopped=api.togglePlannerTimer(s,t,def,start+10*60000,'log');
    equal(stopped.log.duration,10); equal(stopped.state['trainRun-'+t],false);
    equal(stopped.state['timerLogs-'+t].length,1);
  });
  await test('Work timers run independently; Away stops all and work stops Away',()=>{
    const other={id:'custom',key:'custom',logType:'Reading'},away={id:'away',key:'away',role:'away',logType:'Away'},defs=[def,other,away];
    let state=api.togglePlannerTimer({},t,def,start,'a',defs).state;
    state=api.togglePlannerTimer(state,t,other,start+600000,'b',defs).state;
    assert(api.plannerTimerIsRunning(state,t,def.key,start+600000));assert(api.plannerTimerIsRunning(state,t,other.key,start+600000));
    state=api.togglePlannerTimer(state,t,other,start+1200000,'c',defs).state;
    assert(api.plannerTimerIsRunning(state,t,def.key,start+1200000));equal(state['timerLogs-'+t][0].duration,10);
    state=api.togglePlannerTimer(state,t,other,start+1260000,'d',defs).state;
    state=api.togglePlannerTimer(state,t,away,start+1800000,'e',defs).state;
    assert(!state[def.key+'Run-'+t]&&!state[other.key+'Run-'+t]&&state['awayRun-'+t]);
    equal(state['timerLogs-'+t].map(r=>r.duration),[10,30,9]);
    state=api.togglePlannerTimer(state,t,def,start+1860000,'f',defs).state;
    assert(!state['awayRun-'+t]&&state[def.key+'Run-'+t]);equal(state['timerLogs-'+t].at(-1).duration,1);
  });
  await test('Timer definitions keep existing IDs and log types while renaming approved categories',()=>{
    const roleApi=new Function(constBlock('const TIMER_ROLES =','/** Checks both display names')+'\nreturn applyTimerRoles;')();
    const prior=[{id:'existing',key:'existing',label:'Queue Training',logType:'Queue Training',color:'#123456'},{id:'coaching',key:'coaching',label:'Call Audit/Coaching',logType:'Call Audit/Coaching'}];
    const result=roleApi(prior,t);
    equal(result[0].id,'existing');equal(result[0].logType,'Queue Training');equal(result[0].label,'Live Training');equal(result[0].color,'#123456');equal(result[1].label,'Performance Evaluation & Coaching');
    equal(roleApi(result,t),result);equal(result.length,10);
  });
  await test('Timer rename conflicts distinguish active, retired and historical names without reserving the current timer name',()=>{
    const nameError=new Function(extract('timerNameError')+'\nreturn timerNameError;')();
    const defs=[{id:'pull',label:'Pull Calls',logType:'Pull Calls',retiredDate:p},{id:'active',label:'Operations',logType:'Old Operations'},{id:'custom',label:'Pulling Calls from TS',logType:'Pulling Calls from TS'},{id:'future',label:'Future Retire',retiredDate:'2099-01-01'}];
    assert(nameError(defs,'pull calls','custom',t).includes('retired timer "Pull Calls"'));
    assert(nameError(defs,'Operations','custom',t).includes('active timer "Operations"'));
    assert(nameError(defs,'Old Operations','custom',t).includes('historical log name'));
    assert(nameError(defs,'Future Retire','custom',t).includes('active timer "Future Retire"'));
    equal(nameError(defs,'Pulling Calls','custom',t),'');
    equal(nameError(defs,'Pulling Calls from TS','custom',t),'');
  });
  await test('Timer description tooltip positions below or above and remains inside narrow and wide viewports',()=>{
    const place=new Function(extract('timerTooltipPosition')+'\nreturn timerTooltipPosition;')();
    equal(place({left:10,top:40,bottom:120,width:80},{width:250,height:100},1000,800),{left:8,top:128});
    equal(place({left:910,top:680,bottom:760,width:80},{width:250,height:100},1000,800),{left:742,top:572});
    equal(place({left:240,top:440,bottom:520,width:70},{width:304,height:240},320,560),{left:8,top:192});
    equal(place({left:10,top:10,bottom:90,width:80},{width:304,height:544},320,560),{left:8,top:8});
  });
  await test('Personalized timer aliases reconcile generated duplicates without changing originals',()=>{
    const roles=new Function(constBlock('const TIMER_ROLES =','/** Checks both display names')+'\nreturn {applyTimerRoles,timerAliasPairs};')();
    const prior=[
      {id:'away',key:'away',label:'Away',logType:'Away',color:'#F34444'},
      {id:'own-new',key:'own-new',label:'New-Hire Training',logType:'New-Hire Training'},
      {id:'own-live',key:'own-live',label:'Live Training',logType:'Queue Training'},
      {id:'own-development',key:'own-development',label:'Training Development',logType:'Training Development'},
      {id:'own-coaching',key:'own-coaching',label:'Perf. Eval&Coaching',barLabel:'Perf. Eval&Coaching',logType:'Call Audit/Coaching',color:'#FF7722',description:'My existing coaching.'},
      {id:'own-ts',key:'own-ts',label:'TS Support',logType:'TS Support'},
      {id:'own-meet',key:'own-meet',label:'Meetings',logType:'Meetings',color:'#888888'},
      {id:'own-prof',key:'own-prof',label:'Prof. Dev.',barLabel:'Prof. Dev.',logType:'Prof. Dev.',description:'Own learning.',color:'#00ddff'},
      {id:'own-admin',key:'own-admin',label:'Administration',logType:'Administration'},
      {id:'own-special',key:'own-special',label:'Special Projects',logType:'Special Projects'},
      {id:'role-coaching',key:'role-coaching',role:'coaching',label:'Performance Evaluation & Coaching',logType:'Performance Evaluation & Coaching',color:'#F97316'},
      {id:'role-professional',key:'role-professional',role:'professional',label:'Professional Development',logType:'Professional Development',color:'#06B6D4'}
    ];
    const defs=roles.applyTimerRoles(prior,t);
    equal(defs.length,10);
    for(const key of ['own-coaching','own-prof']){const original=prior.find(d=>d.id===key),mapped=defs.find(d=>d.id===key);for(const field of ['id','key','label','barLabel','logType','description','color'])equal(mapped[field],original[field]);}
    equal(roles.timerAliasPairs(defs).length,2);equal(roles.applyTimerRoles(JSON.parse(JSON.stringify(defs)),t),defs);
    const derived=roles.applyTimerRoles(prior.slice(0,10),t);equal(derived.length,10);equal(roles.timerAliasPairs(derived).length,2);
    const ambiguous=roles.applyTimerRoles([...prior,{id:'another',key:'another',label:'Eval/Coaching',logType:'Other coaching'}],t);assert(ambiguous.some(d=>d.id==='role-coaching'),'Do not guess between competing originals');
  });
  await test('Duplicate timer migration retains rows, active elapsed time, saved summaries, and snapshot data through reload',()=>{
    const roles=new Function(constBlock('const TIMER_ROLES =','/** Checks both display names')+'\nreturn {applyTimerRoles,reconcileTimerAliasState,reconcileTimerAliasSummaries};')();
    const defs=roles.applyTimerRoles([{id:'my-coaching',key:'my-coaching',label:'Perf. Eval & Coaching',logType:'Call Audit/Coaching',color:'#ff7722'},{id:'my-prof',key:'my-prof',label:'Prof. Dev.',logType:'Prof. Dev.'}],t);
    const original={id:'o',timerId:'my-coaching',type:'Call Audit/Coaching',duration:5,notes:'keep'};
    const duplicate={id:'d',timerId:'role-coaching',type:'Performance Evaluation & Coaching',duration:7,elapsedMs:420123,projectId:'p1',notes:'duplicate recorded time'};
    const source={['timerLogs-'+p]:[original,duplicate],['role-professionalRun-'+t]:true,['role-professionalStart-'+t]:start,['role-professionalAnchor-'+t]:start,['role-professionalMs-'+t]:6000,['role-professionalAssociation-'+t]:{projectId:'p2'},['my-profMs-'+t]:2000,['notes-'+p]:[{text:'stay'}]};
    const migrated=roles.reconcileTimerAliasState(source,defs,start+1000);
    equal(migrated['timerLogs-'+p][0],original);const row=migrated['timerLogs-'+p][1];
    equal(row.id,'d');equal(row.timerId,'my-coaching');equal(row.type,'Call Audit/Coaching');equal(row.elapsedMs,420123);equal(row.notes,duplicate.notes);equal(row.projectId,'p1');
    equal(migrated['my-profRun-'+t],true);equal(migrated['my-profStart-'+t],start);equal(migrated['my-profMs-'+t],8000);equal(migrated['my-profAssociation-'+t],{projectId:'p2'});assert(!Object.hasOwn(migrated,'role-professionalRun-'+t));equal(migrated['notes-'+p],source['notes-'+p]);
    const reloaded=JSON.parse(JSON.stringify(migrated));equal(roles.reconcileTimerAliasState(reloaded,defs,start+1000),reloaded);
    const sums={[p]:{dateKey:p,timerTotals:{custom:{'my-coaching':{label:'Perf',color:'#ff7722',ms:300000},'role-coaching':{label:'Eval/Coaching',color:'#f97316',ms:420123}}},snapshot:{timerValues:{'my-prof':2000,'role-professional':6000},timerLogs:[original,duplicate],notes:[{text:'stay'}]}}};
    const fixed=roles.reconcileTimerAliasSummaries(sums,defs);
    equal(fixed[p].timerTotals.custom['my-coaching'].ms,720123);assert(!fixed[p].timerTotals.custom['role-coaching']);equal(fixed[p].snapshot.timerValues,{'my-prof':8000});equal(fixed[p].snapshot.timerLogs[1].id,'d');equal(fixed[p].snapshot.timerLogs[1].timerId,'my-coaching');equal(fixed[p].snapshot.notes,sums[p].snapshot.notes);
    equal(roles.reconcileTimerAliasSummaries(JSON.parse(JSON.stringify(fixed)),defs),fixed);
    api.validatePlannerSession({version:2,sd:migrated,sums:fixed});
  });
  await test('Association survives switch and midnight; day/task totals retain original identity',()=>{
    const other={id:'other',key:'other',logType:'Other'},association={projectId:'p1',projectItemId:'i1'};
    const started=api.togglePlannerTimer({},t,def,start,'a',[def,other],association).state;
    const concurrent=api.togglePlannerTimer(started,t,other,start+10*60000,'b',[def,other]).state;
    const switched=api.togglePlannerTimer(concurrent,t,def,start+11*60000,'c',[def,other]).state;
    equal(switched['timerLogs-'+t][0].projectId,'p1');equal(switched['timerLogs-'+t][0].projectItemId,'i1');
    const after=+new Date('2026-12-19T00:01:00');const expired=api.clearExpiredPlannerTimers(started,after,[def]);
    equal(expired['timerLogs-'+t][0].projectId,'p1');assert(expired['timerLogs-'+t][0].needsReview);
  });
  await test('Three concurrent working timers count unique minutes once, including active sessions',()=>{
    const summary=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+extract('timerRangeSummary')+'\nreturn timerRangeSummary;')();
    const other={id:'other',key:'other',logType:'Other'},third={id:'third',key:'third',logType:'Third'},defs=[def,other,third];
    let state=api.togglePlannerTimer({},t,def,start,'a',defs).state;
    state=api.togglePlannerTimer(state,t,other,start+600000,'b',defs).state;
    state=api.togglePlannerTimer(state,t,third,start+1200000,'c',defs).state;
    const r=summary(state,defs,t,t,'08:00','17:00',start+1800000);
    equal(r.work,30);equal(r.overlap,20);equal(r.categories.reduce((n,x)=>n+x.minutes,0),60);
  });
  await test('Schedule uses separate lanes for overlapping bars with accurate per-session overlap',()=>{
    const lanes=new Function(extract('scheduleTimerLanes')+'\nreturn scheduleTimerLanes;')();
    const rows=[{id:'a',startTime:'08:00',duration:30},{id:'b',startTime:'08:10',duration:30},{id:'c',startTime:'08:20',duration:10},{id:'d',startTime:'08:40',duration:10}];
    const before=JSON.stringify(rows),r=lanes(rows);
    equal(r.map(x=>x.lane),[0,1,2,0]);equal(r.map(x=>x.overlap),[20,20,10,0]);equal(JSON.stringify(rows),before);
  });
  await test('Todo order pins then overdue and today before priority, with future due dates only breaking ties',()=>{
    const sort=new Function(extract('isPlannerDate')+extract('compareTodoTasks')+extract('comparePinnedTodoRows')+'\nreturn comparePinnedTodoRows;')();
    const date='2026-12-28',rows=[
      {item:{text:'1109',priority:'Low',dueDate:'2026-12-29'}},
      {item:{text:'High undated',priority:'High'}},
      {item:{text:'High dated',priority:'High',dueDate:'2026-12-30'}},
      {item:{text:'Medium',priority:'Medium'}},
      {item:{text:'Due today',priority:'Low',dueDate:date}},
      {item:{text:'Overdue',priority:'Low',dueDate:'2026-12-27'}},
      {pinned:true,item:{text:'Pinned',priority:'Low'}}
    ];
    equal(rows.sort((a,b)=>sort(a,b,date)).map(r=>r.item.text),['Pinned','Overdue','Due today','High dated','High undated','Medium','1109']);
  });
  await test('Training defaults are contextual and ignore stale custom defaults; exact manual links are retained on unlink',()=>{
    const defs=[{id:'special',role:'special',defaultTraining:true,logType:'Special Projects'},{id:'live',role:'live',logType:'Live Training'},{id:'hire',role:'newHire',logType:'New-Hire Training'}];
    const defaults=new Function(extract('trainingContextTimer')+'\nreturn trainingContextTimer;')();
    equal(defaults(defs,'department'),'live');equal(defaults(defs,'newHire'),'hire');
    const match=new Function(extract('matchingTrainingTimerRows')+'\nreturn matchingTrainingTimerRows;')();
    const row={id:'manual',type:'Live Training',startTime:'14:38',endTime:'16:19',duration:101,notes:'Keep',elapsedMs:6060000};
    const state={['timerLogs-'+t]:[row,{...row,id:'wrong',type:'Special Projects'},{...row,id:'linked',source:'dept'}]};
    equal(match(state,t,defs[1],'14:38','16:19',101),[row]);
    const links=new Function(extract('isTaskId')+extract('isPlannerDate')+extract('recordedTrainingTimer')+extract('linkRecordedTrainingTimer')+extract('removeLinkedTrainingTimerLog')+'\nreturn {linkRecordedTrainingTimer,removeLinkedTrainingTimerLog};')();
    const linked=links.linkRecordedTrainingTimer(state,t,'manual',defs[1]);equal(linked['timerLogs-'+t].length,3);assert(linked['timerLogs-'+t][0].trainingLinkOnly);
    equal(links.removeLinkedTrainingTimerLog(linked,'manual',t),state);
  });
  await test('Project completion stamps transitions without inventing legacy dates',()=>{
    const update=new Function(extract('projectCompletionUpdate')+'\nreturn projectCompletionUpdate;')();
    const at='2026-12-18T14:00:00.000Z',item=update({done:false},{done:true},at);
    equal(item.completedAt,at);equal(update(item,{notes:'updated'},'later').completedAt,at);
    const reopened=update(item,{done:false},'later');equal(reopened.completedAt,null);equal(reopened.completionHistory,[at]);
    equal(update({done:true},{notes:'legacy'},at).completedAt,undefined);
  });
  await test('Reports separate overlapping and unconfirmed duration from verified work',()=>{
    const summary=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+extract('timerRangeSummary')+'\nreturn timerRangeSummary;')();
    const data={['timerLogs-'+t]:[{type:'Training',startTime:'08:00',duration:60,projectId:'p1'},{type:'Away',startTime:'08:30',duration:30},{type:'Training',startTime:'16:00',duration:60,needsReview:true}]};
    const r=summary(data,[def],t,t,'08:00','17:00',+new Date('2026-12-19T12:00:00'));equal(r.away,30);equal(r.work,30);equal(r.unconfirmed,60);equal(r.overlap,30);equal(r.untracked,420);equal(r.projects[0].minutes,60);
  });
  await test('Sub-minute switches preserve precise elapsed time and timestamps',()=>{
    const other={id:'other',key:'other',logType:'Other'},begun=api.togglePlannerTimer({},t,def,start,'a',[def,other]).state;
    const concurrent=api.togglePlannerTimer(begun,t,other,start+6000,'b',[def,other]).state;
    const switched=api.togglePlannerTimer(concurrent,t,def,start+12000,'c',[def,other]).state;
    const row=switched['timerLogs-'+t][0];equal(row.elapsedMs,12000);equal(row.startedAt,start);equal(row.endedAt,start+12000);
  });
  await test('Flagged midnight logs survive timer reset alongside linked training logs',()=>{
    const reset=new Function(extract('timerRowsAfterReset')+'\nreturn timerRowsAfterReset;')();
    const rows=[{id:'a',type:'Training',needsReview:true},{id:'b',type:'Training',source:'dept'},{id:'c',type:'Training'}];
    equal(reset(rows,'Training').map(r=>r.id),['a','b']);
  });
  await test('Timer report renders the prior comparison with fictional records',()=>{
    const panel=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+extract('timerRangeSummary')+
      "const React={createElement:(...args)=>args};const useState=x=>[x,()=>{}];const C={tx:'#fff',mu:'#aaa',bo:'#333'};const Btn='button';const fmtMs=x=>String(x);" +extract('TimerReportPanel')+'\nreturn TimerReportPanel;')();
    const rendered=panel({state:{['timerLogs-'+t]:[{type:'Training',startTime:'08:00',duration:60}]},defs:[def],choices:[],start:t,end:t,onStart:()=>{},onEnd:()=>{},selectedDate:t});
    assert(JSON.stringify(rendered).includes('Prior comparable period'));
  });
  await test('Running timer +5 and -2 adjustments survive JSON reload and stop', () => {
    let s=api.togglePlannerTimer({},t,def,start,'log').state;
    s=api.adjustPlannerTimer(s,t,'train',5,start+3*60000);
    s=api.adjustPlannerTimer(s,t,'train',-2,start+7*60000);
    s=JSON.parse(JSON.stringify(s));
    equal(api.plannerTimerElapsed(s,t,'train',start+10*60000),13*60000);
    equal(api.togglePlannerTimer(s,t,def,start+10*60000,'log').log.duration,13);
  });
  await test('Pre-start adjustment retained and negative adjustment clamps at zero', () => {
    let s=api.adjustPlannerTimer({},t,'train',5,start);
    s=api.togglePlannerTimer(s,t,def,start,'log').state;
    equal(api.togglePlannerTimer(s,t,def,start+2*60000,'log').log.duration,7);
    s=api.adjustPlannerTimer(s,t,'train',-20,start+2*60000);
    equal(api.plannerTimerElapsed(s,t,'train',start+2*60000),0);
  });
  await test('Legacy timer checkpoint and date navigation preserve elapsed value', () => {
    const pastStart=+new Date(p+'T08:00:00');
    const s={['trainRun-'+p]:true,['trainStart-'+p]:pastStart,['trainMs-'+p]:8*60000};
    equal(api.plannerTimerElapsed(s,p,'train',pastStart+5*60000),8*60000);
    equal(api.plannerTimerElapsed(s,t,'train',pastStart+5*60000),0);
    equal(api.plannerTimerElapsed(s,p,'train',pastStart+10*60000),10*60000);
    equal(api.plannerTimerElapsed(s,p,'train',start),0);
  });
  await test('Custom timer uses same persisted checkpoint and logs under custom category', () => {
    const custom={id:'custom',key:'customKey',logType:'Reading'};
    let s=api.togglePlannerTimer({},t,custom,start,'log').state;
    s=api.adjustPlannerTimer(s,t,custom.key,2,start+60000);
    const n=api.togglePlannerTimer(s,t,custom,start+2*60000,'custom-log');
    equal(n.log.duration,4); equal(n.log.type,'Reading'); equal(n.log.timerId,'custom');
  });
  await test('Malformed planner/project/meeting inputs rejected; legacy block shape accepted', () => {
    for (const [k,v] of [['dps-projects',[{}]],['dps-meetings',[{}]],['dps-v2',{sd:{['tasks-'+t]:[{}]}}],
      ['dps-v2',{sd:{['deferred-'+t]:[]}}],['dps-v2',{sd:{['time-'+t]:42}}]]) {
      let failed=false; try { api.validateStoredValue(k,JSON.stringify(v)); } catch { failed=true; }
      assert(failed,k+' accepted malformed input');
    }
    const valid={sd:{['tasks-'+t]:[original],['time-'+t]:{'8:00 AM':'Legacy slot'},['deferred-'+t]:{a:'2026-12-19'}}};
    assert(api.validateStoredValue('dps-v2',JSON.stringify(valid)));
    assert(api.validateStoredValue('dps-meetings',JSON.stringify([{id:'deleted-routine',routineId:'r',routineDate:t,cancelled:true}])));
    assert(api.validateStoredValue('dps-projects',JSON.stringify([{id:'p',title:'Project',items:[{id:'i',type:'milestone',title:'M',steps:[{id:'s',text:'Step'}]}]}])));
  });
  if (fixture) await test('Published fictional planner and meeting fixture loads under stricter validation', () => {
    for (const key of ['dps-v2','dps-meetings']) assert(api.validateStoredValue(key,(fixture.data||fixture)[key]));
  });
  await test('Timer display tick is not a persisted state update; planner commit queues immediately', () => {
    assert(source.includes('setInterval(() => setTimerDisplayTick((tick) => tick + 1), 1000)'));
    assert(source.includes("React.useLayoutEffect(() => {\n    if (!storageReady || plannerPersistencePausedRef.current) return;"));
    assert(!source.includes('const autoSaveRef = useRef(null)'));
  });
  // Run the actual FolderIO closure with injected fake directory handles and deterministic timers.
  const startFolder = source.indexOf('const FolderIO = (function () {');
  const endFolder = source.indexOf('\n})();',startFolder)+6;
  assert(startFolder>=0 && endFolder>startFolder,'Missing FolderIO closure');
  const closure=source.slice(startFolder,endFolder).replace('return {\n    supported: supported,',
    "return {\n    testConnect: function (handle) { dirHandle=handle; active=true; st.state='ok'; },\n    supported: supported,");
  await test('Folder writer cannot starve under continuous edits; in-flight status and unload warning', async () => {
    let now=0, seq=0, mod=0, fail=false;
    const timers=new Map(), files=new Map(), events={};
    const mockSet=(fn,delay)=>{ const id=++seq; timers.set(id,{fn,at:now+delay}); return id; };
    const mockClear=id=>timers.delete(id);
    const advance=target=>{ for (;;) {
      const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(!next || next[1].at>target) break;
      now=next[1].at; timers.delete(next[0]); next[1].fn();
    } now=target; };
    const directory={ async getFileHandle(name,opts={}) {
      if(!files.has(name)&&!opts.create) throw Object.assign(new Error('missing'),{name:'NotFoundError'});
      return { async getFile() { const f=files.get(name); if(!f) throw Object.assign(new Error('missing'),{name:'NotFoundError'}); return {lastModified:f.mod, text:async()=>String(f.value), size:String(f.value).length}; },
        async createWritable(){ let value; return {async write(v){if(fail) throw new Error('simulated write failure');value=v;},
          async close(){files.set(name,{value,mod:++mod});},async abort(){}};} };
    }};
    const win={addEventListener:(name,fn)=>{events[name]=fn;}}, doc={addEventListener:(name,fn)=>{events[name]=fn;}};
    const folder=new Function('setTimeout','clearTimeout','window','document','folderFileFor',
       closure+'\nreturn FolderIO;')(mockSet,mockClear,win,doc,k=>k);
    folder.testConnect({getDirectoryHandle:async()=>directory});
    folder.set('dps-v2','first');
    let warned=false; events.beforeunload({preventDefault(){warned=true;}});assert(warned,'unload not guarded');
    advance(1000); folder.set('dps-v2','second'); advance(1100); folder.set('dps-projects','third');
    advance(1200); assert(folder.getStatus().saving,'continuous writes reset or failed to start first write');
    assert(await folder.flushNow()); equal(folder.getStatus().pending,0); assert(!folder.getStatus().saving);
    equal(JSON.parse(files.get('dps-v2.json').value).items['dps-v2'],'second');
    equal(JSON.parse(files.get('dps-projects.json').value).items['dps-projects'],'third');
    assert(folder.getStatus().lastSavedAt);
    fail=true;folder.set('dps-v2','retry me');assert(!(await folder.flushNow()));
    equal(folder.getStatus().state,'error');equal(folder.getStatus().pending,1);
    fail=false;assert(await folder.flushNow());equal(JSON.parse(files.get('dps-v2.json').value).items['dps-v2'],'retry me');
    files.get('dps-v2.json').mod=++mod;
    folder.set('dps-v2','conflicting edit');assert(!(await folder.flushNow()));
    equal(folder.getStatus().state,'conflict');equal(folder.getStatus().pending,1);
    equal(JSON.parse(files.get('dps-v2.json').value).items['dps-v2'],'retry me');
  });

  // Recovery tests execute the production FolderIO closure against an isolated filesystem,
  // simulated browser preferences and a shared Web Locks queue. No real folder is opened.
  const functionText = name => {
    const match = new RegExp('\\n(?:async )?function ' + name + '\\(').exec(source);
    if (!match) throw new Error('Missing production function ' + name);
    return source.slice(match.index, source.indexOf('\n}', match.index) + 2);
  };
  const storageDeclarations = source.slice(source.indexOf('const FOLDER_KEYS ='), source.indexOf('function baseKeys()'));
  const validators = source.slice(source.indexOf('function isRecord('), source.indexOf('function validatePlannerSession(')) + ['timerDraftClock','timerDraftValid','validatePlannerSession','validateStoredValue','validateBackupItems','readDpsJson'].map(functionText).join('\n');
  const dependencySource = storageDeclarations + '\n' + constBlock('const MAX_IMPORT_BYTES =', '/** Recognizes a non-array object') + '\n' + validators;
  const testFolderSource = closure.replace('return {\n    testConnect:', 'return {\n    testRecover: async function () { return recoverInterruptedRestore(await dataDirHandle(true)); },\n    testValidateManifest: validateAttachmentManifest,\n    testReadPackage: readAttachmentPackage,\n    testConnect:');
  const encode = str => Uint8Array.from(Array.from(unescape(encodeURIComponent(String(str))), c => c.charCodeAt(0)));
  const decode = bytes => { let s=''; for(let i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]); try{return decodeURIComponent(escape(s));}catch(e){return s;} };
  class MockBlob {
    constructor(parts=[], options={}) {
      const values=parts.map(p=>p instanceof MockBlob?p.bytes:p instanceof Uint8Array?p:p instanceof ArrayBuffer?new Uint8Array(p):encode(p));
      this.bytes=new Uint8Array(values.reduce((a,b)=>a+b.length,0));let n=0;
      for(const v of values){this.bytes.set(v,n);n+=v.length;}this.size=this.bytes.length;this.type=options.type||'';
    }
    async arrayBuffer(){return this.bytes.slice().buffer;}
    async text(){return decode(this.bytes);}
    slice(a,b){return new MockBlob([this.bytes.slice(a,b)]);}
  }
  class MockFileReader { readAsDataURL(){this.result='data:image/png;base64,fixture';Promise.resolve().then(()=>this.onload());} }
  const checksum = globalThis.crypto?.subtle ? globalThis.crypto : {subtle:{async digest(_, input) {
    // The isolated runner does not expose native crypto. This deterministic test double verifies
    // equality/corruption paths; real DPS uses the browser's native SHA-256.
    const bytes=input instanceof Uint8Array?input:new Uint8Array(input), out=new Uint8Array(32);
    for(let lane=0;lane<8;lane++){let v=(2166136261^lane)>>>0;for(const b of bytes)v=Math.imul(v^b,16777619)>>>0;
      for(let j=0;j<4;j++)out[4*lane+j]=(v>>>(j*8))&255;}return out.buffer;
  }}};
  const clock = { time: new Date(2026,11,18,12).getTime(), seq:0, timers:new Map() };
  const MockDate = class extends Date { constructor(...a) { super(...(a.length?a:[clock.time])); } static now(){return clock.time;} };
  function memoryFS(){
    const fs={seq:0, fixedMod:false, fail:null, calls:[], root:null};
    const fault=(stage,path)=>{fs.calls.push({stage,path});const error=fs.fail?.(stage,path);if(error)throw error;};
    const dir=(name,path='')=>{
      const node={name,kind:'directory',files:new Map(),dirs:new Map(),path};
      node.values=()=>[...node.files.keys()].map(name=>({name,kind:'file'})).concat([...node.dirs.values()])[Symbol.iterator]();
      node.getDirectoryHandle=async(name,opts={})=>{fault('directory',path+'/'+name);if(!node.dirs.has(name)){if(!opts.create)throw Object.assign(new Error('missing directory'),{name:'NotFoundError'});node.dirs.set(name,dir(name,path+'/'+name));}return node.dirs.get(name);};
      node.getFileHandle=async(name,opts={})=>{
        fault('handle',path+'/'+name);
        if(!node.files.has(name)){if(!opts.create)throw Object.assign(new Error('missing file'),{name:'NotFoundError'});node.files.set(name,{blob:new MockBlob(),mod:++fs.seq});}
        return {async getFile(){fault('read',path+'/'+name);const f=node.files.get(name);if(!f)throw Object.assign(new Error('missing file'),{name:'NotFoundError'});const blob=new MockBlob([f.blob],{type:f.blob.type});blob.lastModified=f.mod;blob.name=name;return blob;},
          async createWritable(){fault('open',path+'/'+name);let value;return {async write(v){fault('write',path+'/'+name);value=new MockBlob([v]);},async close(){fault('close',path+'/'+name);node.files.set(name,{blob:value,mod:fs.fixedMod?1:++fs.seq});},async abort(){}};}};
      };
      node.removeEntry=async name=>{fault('remove',path+'/'+name);if(!node.files.delete(name))throw Object.assign(new Error('missing'),{name:'NotFoundError'});};
      node.directSet=(name,value,mod)=>node.files.set(name,{blob:new MockBlob([value]),mod:mod??++fs.seq});
      return node;
    };
    fs.root=dir('fictional');
    return fs;
  }
  function sharedLocks(){
    let tail=Promise.resolve();
    return {request(name,options,fn){const out=tail.then(fn);tail=out.catch(()=>{});return out;}};
  }
  const prefs=initial=>{const data=new Map(Object.entries(initial||{}));return {data, fail:null,
    getItem:k=>data.get(k)??null,setItem(k,v){const failure=this.fail?.(k,v);if(failure)throw failure;data.set(k,String(v));},removeItem:k=>data.delete(k)};};
  function mockFolder(fs, settings=prefs(), lock=sharedLocks(), docs=[]){
    const nav={locks:lock}, flags={reloads:0,alerts:[]}, events={};
    const win={addEventListener:(n,f)=>events[n]=f,location:{reload:()=>flags.reloads++}};
    const document={visibilityState:'visible',addEventListener:(n,f)=>events[n]=f};
    const mockSet=(fn,delay)=>{const id=++clock.seq;clock.timers.set(id,{fn,at:clock.time+delay});return id;};
    const mockClear=id=>clock.timers.delete(id);
    const readDocs=async()=>docs;
    const restoredDocs=new Map();
    const restoreDocs=async files=>{let added=0,existing=0;for(const {entry,blob} of files){const key=entry.dayId+':'+entry.id+':'+entry.path;if(restoredDocs.has(key)){existing++;continue;}restoredDocs.set(key,blob);added++;}return {added,existing};};
    const folder=new Function('_baseStore','baseKeys','navigator','window','document','setTimeout','clearTimeout','Date','crypto','TextEncoder','Blob','FileReader','alert','readTrainDocsForBackup','restoreMissingTrainDocs',
      dependencySource+'\n'+testFolderSource+'\nreturn FolderIO;')(
      settings,()=>[...settings.data.keys()],nav,win,document,mockSet,mockClear,MockDate,checksum,class {encode(s){return encode(s);}},MockBlob,MockFileReader,x=>flags.alerts.push(x),readDocs,restoreDocs);
    return {folder,settings,flags,events,restoredDocs};
  }
  const planner = text => JSON.stringify({version:2,sd:{['tasks-'+t]:[{id:'a',text}]},sums:{},summaryIndex:[]});
  const projects = title=>JSON.stringify([{id:'p',title,items:[]}]);
  const oldPlanner=planner('Old task'), nextPlanner=planner('Restored task');
  const oldProjects=projects('Old project'), nextProjects=projects('Restored project');
  async function setRecords(folder, values) {for(const [key,value] of Object.entries(values))folder.set(key,value);assert(await folder.flushNow(),'setRecords flush failed');}
  async function readBundleFrom(fs,base){const d=await fs.root.getDirectoryHandle('data');const f=await(await d.getFileHandle(base+'.json')).getFile();return JSON.parse(await f.text()).items;}
  async function setup(initial={},settings=prefs(),fs=memoryFS(),locks=sharedLocks(),docs=[]){
    const mock=mockFolder(fs,settings,locks,docs);await mock.folder.activate(fs.root);
    if(Object.keys(initial).length)await setRecords(mock.folder,initial);
    return {...mock,fs,locks};
  }
  const journalExists=async fs=>(await fs.root.getDirectoryHandle('data')).files.has('dps-restore-journal.json');
  const backupNames=async fs=>[...(await fs.root.getDirectoryHandle('backups')).files.keys()];

  await test('Durable browser-only inventory, outline, templates and timers seed once; originals retained',async()=>{
    const settings=prefs({'dps-inventory':'[{"id":"i"}]','dps-inventory-locations':'["Storage"]','dps-inventory-identifiers':'[{"key":"serial"}]','dps-training-outline':'[{"id":"d"}]','dps-training-templates':'[{"id":"t"}]','dps-timer-defs':'[{"id":"timer"}]'});
    const a=await setup({},settings);for(const [key,raw] of settings.data){equal(a.folder.get(key),raw);equal((await readBundleFrom(a.fs,key))[key],raw);}
    await setRecords(a.folder,{'dps-inventory':'[{"id":"new"}]'});
    const b=mockFolder(a.fs,settings,a.locks);await b.folder.activate(a.fs.root);
    equal(b.folder.get('dps-inventory'),'[{"id":"new"}]');equal(settings.getItem('dps-inventory'),'[{"id":"i"}]');
  });
  await test('Explicit fresh folder records absence instead of silently importing legacy values',async()=>{
    const settings=prefs({'dps-inventory':'[{"id":"old"}]'}),fs=memoryFS(),a=mockFolder(fs,settings);
    await a.folder.activate(fs.root,false);equal(a.folder.get('dps-inventory'),null);
    const b=mockFolder(fs,settings);await b.folder.activate(fs.root);equal(b.folder.get('dps-inventory'),null);equal(settings.getItem('dps-inventory'),'[{"id":"old"}]');
  });
  await test('Merge keeps omitted collections; Replace removes them and cannot reseed an old browser copy',async()=>{
    const a=await setup({'dps-v2':oldPlanner,'dps-projects':oldProjects},prefs({'dps-inventory':'[{"id":"legacy"}]','dps-mode':'old'}));
    await a.folder.applySnapshot({'dps-v2':nextPlanner},'merge');equal(a.folder.get('dps-v2'),nextPlanner);equal(a.folder.get('dps-projects'),oldProjects);
    await a.folder.applySnapshot({'dps-v2':oldPlanner,'dps-mode':'new'},'replace');
    equal(a.folder.get('dps-v2'),oldPlanner);equal(a.folder.get('dps-projects'),null);equal(a.folder.get('dps-inventory'),null);equal(a.settings.getItem('dps-mode'),'new');
    equal(await readBundleFrom(a.fs,'dps-projects'),{});assert(!(await journalExists(a.fs)));
    const b=mockFolder(a.fs,a.settings,a.locks);await b.folder.activate(a.fs.root);equal(b.folder.get('dps-inventory'),null);
    assert((await backupNames(a.fs)).filter(n=>n.startsWith('dps-prerestore-')).length===2);
  });
  await test('Malformed restore rejected before checkpoint or data mutation',async()=>{
    const a=await setup({'dps-v2':oldPlanner});
    let failed=false;try{await a.folder.applySnapshot({'dps-projects':'[{}]'},'replace');}catch(e){failed=true;}
    assert(failed);equal(a.folder.get('dps-v2'),oldPlanner);assert(!(await journalExists(a.fs)));
  });
  await test('Second bundle write fails; journal rolls all records back and retains safety checkpoint',async()=>{
    const a=await setup({'dps-v2':oldPlanner,'dps-projects':oldProjects});let failedOnce=false;
    a.fs.fail=(stage,path)=>{if(stage==='write'&&path==='/data/dps-projects.json'&&!failedOnce){failedOnce=true;return new Error('simulated second write failure');}};
    let failed=false;try{await a.folder.applySnapshot({'dps-v2':nextPlanner,'dps-projects':nextProjects},'merge');}catch(e){failed=true;assert(e.message.includes('recovered'),e.message);}
    assert(failed&&failedOnce);equal(a.folder.get('dps-v2'),oldPlanner);equal((await readBundleFrom(a.fs,'dps-v2'))['dps-v2'],oldPlanner);
    equal((await readBundleFrom(a.fs,'dps-projects'))['dps-projects'],oldProjects);assert(!(await journalExists(a.fs)));
    assert((await backupNames(a.fs)).some(n=>n.startsWith('dps-prerestore-')));
  });
  await test('Permission revoked during restore; recovery journal persists and next activation rolls back',async()=>{
    const a=await setup({'dps-v2':oldPlanner,'dps-projects':oldProjects});let revoked=false;
    a.fs.fail=(stage,path)=>{if(stage==='write'&&path==='/data/dps-projects.json')revoked=true;if(revoked)return Object.assign(new Error('revoked'),{name:'NotAllowedError'});};
    let failed=false;try{await a.folder.applySnapshot({'dps-v2':nextPlanner,'dps-projects':nextProjects});}catch(e){failed=true;}assert(failed);equal(a.folder.getStatus().state,'recovery');
    a.fs.fail=null;assert(await journalExists(a.fs));equal((await readBundleFrom(a.fs,'dps-v2'))['dps-v2'],nextPlanner);
    const b=mockFolder(a.fs,a.settings,a.locks);await b.folder.activate(a.fs.root);equal(b.folder.get('dps-v2'),oldPlanner);equal(b.folder.get('dps-projects'),oldProjects);assert(!(await journalExists(a.fs)));
  });
  await test('Interrupted restore recovery refuses to overwrite unexpected newer external content',async()=>{
    const a=await setup({'dps-v2':oldPlanner,'dps-projects':oldProjects});let revoked=false;
    a.fs.fail=(stage,path)=>{if(stage==='write'&&path==='/data/dps-projects.json')revoked=true;if(revoked)return new Error('revoked');};
    try{await a.folder.applySnapshot({'dps-v2':nextPlanner,'dps-projects':nextProjects});}catch(e){}
    a.fs.fail=null;const dir=await a.fs.root.getDirectoryHandle('data'), external=planner('NEW external');
    dir.directSet('dps-v2.json',JSON.stringify({schema:1,file:'dps-v2',items:{'dps-v2':external}}));
    const b=mockFolder(a.fs,a.settings,a.locks);let failed=false;try{await b.folder.activate(a.fs.root);}catch(e){failed=true;assert(e.message.includes('outside this transaction'),e.message);}
    assert(failed);assert(await journalExists(a.fs));equal((await readBundleFrom(a.fs,'dps-v2'))['dps-v2'],external);
  });
  await test('Browser preference failure rolls back folder records and prior preferences',async()=>{
    const a=await setup({'dps-v2':oldPlanner},prefs({'dps-mode':'old','dps-training-subtab':'before'}));let thrown=false;
    a.settings.fail=(key,value)=>{if(key==='dps-training-subtab'&&value==='after'&&!thrown){thrown=true;return new Error('storage full');}};
    let failed=false;try{await a.folder.applySnapshot({'dps-v2':nextPlanner,'dps-mode':'new','dps-training-subtab':'after'});}catch(e){failed=true;}
    assert(failed&&thrown);equal(a.settings.getItem('dps-mode'),'old');equal(a.settings.getItem('dps-training-subtab'),'before');equal(a.folder.get('dps-v2'),oldPlanner);assert(!(await journalExists(a.fs)));
  });
  await test('Same-browser concurrent writers serialize and detect same-timestamp changes',async()=>{
    const fs=memoryFS();fs.fixedMod=true;const a=await setup({'dps-v2':oldPlanner},prefs(),fs);
    const b=mockFolder(fs,prefs(),a.locks);await b.folder.activate(fs.root);
    a.folder.set('dps-v2',nextPlanner);b.folder.set('dps-v2',planner('Other window'));
    const [left,right]=await Promise.all([a.folder.flushNow(),b.folder.flushNow()]);
    assert(left&&!right);equal(b.folder.getStatus().state,'conflict');equal((await readBundleFrom(fs,'dps-v2'))['dps-v2'],nextPlanner);equal(b.folder.getStatus().pending,1);
  });
  await test('Conflict reload preserves all pending work in a protected verified checkpoint',async()=>{
    const a=await setup({'dps-v2':oldPlanner,'dps-projects':oldProjects});const b=mockFolder(a.fs,prefs(),a.locks);await b.folder.activate(a.fs.root);
    await setRecords(a.folder,{'dps-v2':nextPlanner});
    b.folder.set('dps-v2',planner('pending local'));b.folder.set('dps-projects',nextProjects);
    assert(!(await b.folder.flushNow()));equal(b.folder.getStatus().pending,2);
    assert(await b.folder.resolveConflict('reload'));equal(b.flags.reloads,1);
    const name=(await backupNames(a.fs)).find(n=>n.startsWith('dps-prerestore-'));
    const backup=await b.folder.readBackup(name);equal(backup.data['dps-v2'],planner('pending local'));equal(backup.data['dps-projects'],nextProjects);
  });
  await test('Failed conflict recovery backup does not discard edits or reload',async()=>{
    const a=await setup({'dps-v2':oldPlanner});const b=mockFolder(a.fs,prefs(),a.locks);await b.folder.activate(a.fs.root);
    await setRecords(a.folder,{'dps-v2':nextPlanner});b.folder.set('dps-v2',planner('pending'));
    assert(!(await b.folder.flushNow()));a.fs.fail=(stage,path)=>stage==='write'&&path.startsWith('/backups/')?new Error('disk full'):null;
    assert(!(await b.folder.resolveConflict('reload')));equal(b.flags.reloads,0);equal(b.folder.getStatus().pending,1);equal(b.folder.get('dps-v2'),planner('pending'));
  });
  await test('Daily record backups repeat after date rollover; pruning protects manual and pre-restore checkpoints',async()=>{
    const a=await setup({'dps-v2':oldPlanner});
    clock.time=new Date(2026,11,18,12).getTime();
    const d=await a.fs.root.getDirectoryHandle('backups',{create:true});
    d.directSet('dps-backup-2026-10-01.json','old');d.directSet('dps-backup-2026-10-01-111111.json','manual');d.directSet('dps-prerestore-2026-10-01-111111.json','checkpoint');
    equal(await a.folder.autoDailyBackup(),'dps-backup-2026-12-18.json');
    equal(await a.folder.autoDailyBackup(),null);
    assert(!d.files.has('dps-backup-2026-10-01.json'));assert(d.files.has('dps-backup-2026-10-01-111111.json'));assert(d.files.has('dps-prerestore-2026-10-01-111111.json'));
    assert([...clock.timers.values()].some(timer=>timer.at===clock.time+60000),'daily timer not scheduled');
    clock.time+=24*3600000;equal(await a.folder.autoDailyBackup(),'dps-backup-2026-12-19.json');assert(a.folder.getStatus().lastBackupAt);equal(a.folder.getStatus().backupError,'');
  });
  await test('Daily backup failure is visible; corrupt previous daily file is not overwritten',async()=>{
    const a=await setup({'dps-v2':oldPlanner});const d=await a.fs.root.getDirectoryHandle('backups',{create:true});
    const now=new MockDate(),day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    const name='dps-backup-'+day+'.json';d.directSet(name,'corrupt');
    equal(await a.folder.autoDailyBackup(),null);assert(a.folder.getStatus().backupError);equal(await d.files.get(name).blob.text(),'corrupt');
  });
  await test('Complete backup verifies training and seating payloads; restore is additive and idempotent',async()=>{
    const docs=[{dayId:'day-1',files:[{id:'doc',name:'Lesson.pdf',path:'Lesson.pdf',ext:'pdf',blob:new MockBlob(['%PDF-1.7 fixture'])}],legacy:false},{dayId:'d_legacy_1',files:[{id:'old',name:'Old.pdf',path:'Old.pdf',ext:'pdf',blob:new MockBlob(['%PDF-1.7 legacy'])}],legacy:true}];
    const a=await setup({'dps-v2':oldPlanner},prefs({'dps-traindocs-migrated-v2':'flag'}),memoryFS(),sharedLocks(),docs);
    const data=await a.fs.root.getDirectoryHandle('data');data.directSet('seating-reference.pdf','%PDF-1.7 original');
    const result=await a.folder.writeCompleteBackup();equal(result.attachmentCount,3);
    const backup=await a.folder.readBackup(result.name);equal(backup.attachmentPackage.count,3);assert(!Object.hasOwn(backup.data,'dps-traindocs-migrated-v2'));
    const packageDir=await(await a.fs.root.getDirectoryHandle('backups')).getDirectoryHandle(result.packageName);
    const target=await setup({'dps-v2':nextPlanner});const targetData=await target.fs.root.getDirectoryHandle('data');
    targetData.directSet('seating-reference.pdf','%PDF-1.7 newer');
    const restored=await target.folder.restoreAttachmentPackage(packageDir);equal(restored,{added:1,existing:1,legacy:1});equal(await targetData.files.get('seating-reference.pdf').blob.text(),'%PDF-1.7 newer');
    const repeated=await target.folder.restoreAttachmentPackage(packageDir);equal(repeated,{added:0,existing:2,legacy:1});
    const blank=await setup();equal(await blank.folder.restoreAttachmentPackage(packageDir),{added:2,existing:0,legacy:1});
  });
  await test('Missing or corrupted attachment aborts prevalidation; manifest rejects unsafe or duplicate names',async()=>{
    const a=await setup({'dps-v2':oldPlanner},prefs(),memoryFS(),sharedLocks(),[{dayId:'day-1',files:[{id:'x',name:'Doc.pdf',path:'Doc.pdf',ext:'pdf',blob:new MockBlob(['%PDF-1.7 original'])}],legacy:false}]);
    const output=await a.folder.writeCompleteBackup();const dir=await(await a.fs.root.getDirectoryHandle('backups')).getDirectoryHandle(output.packageName);
    const manifest=JSON.parse(await dir.files.get('manifest.json').blob.text());
    let fails=0;
    for(const entry of [{...manifest.entries[0],stored:'../outside.bin'},{...manifest.entries[0],sha256:'bad'}]){try{a.folder.testValidateManifest({...manifest,entries:[entry]});}catch(e){fails++;}}
    try{a.folder.testValidateManifest({...manifest,entries:[manifest.entries[0],manifest.entries[0]]});}catch(e){fails++;}
    equal(fails,3);
    dir.directSet(manifest.entries[0].stored,'changed');
    const target=await setup();let failed=false;try{await target.folder.restoreAttachmentPackage(dir);}catch(e){failed=true;}
    assert(failed);equal(target.restoredDocs.size,0);
  });

  await test('Real fictional full-backup fixture validates and round-trips into a fresh mock folder',async()=>{
    if (!fixture) return;
    const a=await setup();
    const map=a.folder.normalizeBackup(fixture);assert(map);
    await a.folder.applySnapshot(map,'replace');
    for(const [key,raw] of Object.entries(map)) {
      if (['dps-inventory','dps-training-outline','dps-timer-defs','dps-projects','dps-meetings','dps-v2'].includes(key)) equal(a.folder.get(key),raw,key);
    }
    assert(!(await journalExists(a.fs)));
  });
  await test('New external collection is not silently left behind by Replace',async()=>{
    const a=await setup({'dps-v2':oldPlanner});const d=await a.fs.root.getDirectoryHandle('data');
    d.directSet('dps-projects.json',JSON.stringify({schema:1,file:'dps-projects',items:{'dps-projects':oldProjects}}));
    let failed=false;try{await a.folder.applySnapshot({'dps-v2':nextPlanner},'replace');}catch(e){failed=true;assert(e.message.includes('appeared'),e.message);}
    assert(failed);equal(a.folder.get('dps-v2'),oldPlanner);equal((await readBundleFrom(a.fs,'dps-projects'))['dps-projects'],oldProjects);
  });
  await test('PNG floor plan is carried through a complete attachment package and restored missing-only',async()=>{
    const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1]);
    const a=await setup({'dps-v2':oldPlanner});const data=await a.fs.root.getDirectoryHandle('data');
    data.directSet('floorplan.png',png);
    const result=await a.folder.writeCompleteBackup();equal(result.attachmentCount,1);
    const packageDir=await(await a.fs.root.getDirectoryHandle('backups')).getDirectoryHandle(result.packageName);
    const target=await setup();equal(await target.folder.restoreAttachmentPackage(packageDir),{added:1,existing:0,legacy:0});
    const got=(await target.fs.root.getDirectoryHandle('data')).files.get('floorplan.png').blob;
    equal([...got.bytes],[...png]);
  });
  await test('Training material restore uses one idempotent V2 transaction; existing and legacy docs stay untouched',async()=>{
    const original=new MockBlob(['original']), further=new MockBlob(['new document']);
    const hash=Array.from(new Uint8Array(await checksum.subtle.digest('SHA-256',await further.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
    const originalEntry={dayId:'d1',id:'same',name:'Original.pdf',path:'Original.pdf',ext:'pdf',size:original.size,blob:original};
    const records=new Map([['d1',{dayId:'d1',files:[originalEntry]}]]);
    let txCount=0, closed=0;
    const db={close(){closed++;},transaction(name,mode){
      equal(name,'v2');equal(mode,'readwrite');txCount++;const staged=new Map();const tx={objectStore:()=>({put:r=>staged.set(r.dayId,r)})};
      Promise.resolve().then(()=>{for(const [key,record] of staged)records.set(key,record);tx.oncomplete();});return tx;
    }};
    const restore=new Function('ensureTrainDocsMigrated','withTrainDocsLock','openTrainDocsDB','idbGetAll','TRAINDOCS_STORE_V2','crypto',
      functionText('restoreMissingTrainDocs')+'\nreturn restoreMissingTrainDocs;')(
      async()=>({ok:true}),fn=>fn(),async()=>db,async()=>[...records.values()],'v2',checksum);
    const items=[{entry:{...originalEntry,sha256:'different'},blob:further},{entry:{dayId:'d1',id:'new',name:'Added.pdf',path:'Added.pdf',ext:'pdf',size:further.size,sha256:hash},blob:further}];
    equal(await restore(items),{added:1,existing:1});equal(records.get('d1').files.length,2);
    equal(await records.get('d1').files[0].blob.text(),'original');
    equal(await restore(items),{added:0,existing:2});equal(txCount,1);equal(closed,2);
  });

  // Planning, recurrence, appointments, backlog, linked sends and history regression checks.
  const planningNames=['plannerTaskLocation','plannerCanFinishTask','finishLocatedTask','plannerOccurrenceIndex','routineOccurrenceRows','routineTimeSlots','planRoutineEntries','applyRoutineEntries',
    'routineMatchesDate','routineInterval','routineDefaultPriority','repairOneTimeTours','cleanOneTimeTour','removeOpenRoutineOccurrence','routineOccurrenceTouched','cleanPlannedRoutine',
    'planStandupMeeting','nextRoutineStandup','routineStandupHeld','syncStandupMeetings','appointmentTimeOverride','buildAppointmentEvents','selectAppointmentCountdown',
    'plannerOpenBacklog','setBacklogArchived','restorePlannerBacklogTask','plannerMasterHeaders','plannerMissingMasterLink','plannerHistoryCopyPlan','plannerHistoryRestorePlan','historyLinkReview','todoOriginReference','resolveTodoOrigin','isStandupType','restorePlannerHistory','plannerDaySnapshot','assignPlannerSubtasks','detachPlannerSubtask',
    'plannerTasksForDate','plannerCompletedDate','plannerCompletionRows','plannerDailyCompletions','setPlannerDone','setPlannerCompletedDate','formatDailyCompletionClipboard','scheduleBlockTaskOptions','scheduledTaskDate','crossDateScheduleTaskOptions','addLinkedTaskSchedule','meetingTodoImportOptions','importPlannerTaskToMeeting','linkPlannerMasterToMeeting','linkedMeetingMaster','projectLinkedMeetingTopic','updateLinkedMeetingMaster','renamePlannerTask','setLinkedPlannerTaskField','setPlannerTaskDueDate','setPlannerTaskWebUrl','removeCompletedCarryovers','plannerShiftCountdown','plannerTaskTag','plannerTaskLabel','plannerTaskLabelEntries','linkedPlannerSendExists','sendLinkedPlannerTask','sendMilestoneStepsToDate','formatTodoClipboardItem','buildTodoClipboard','formatMainTaskClipboard','compareTodoTasks','plannerTaskWebUrl'];
  const oneLineLabels=source.slice(source.indexOf('function tourDayLabel'),source.indexOf('/** Plans the selected date'));
  const planning = new Function('api','resolveMeetingAttendees','URL',
    'const {isRecord,isPlannerDate,isTaskId,plannerTaskLinkIndex,linkedPlannerTaskKeys,plannerIdentityKeys,hasPlannerIdentity,plannerTaskGroupsForDate,plannerTimerElapsed,todoGroupMemberView,plannerTaskSources}=api;'+
    "let n=0;const nid=()=> 'new-'+(++n);const plannerTaskKey=(day,id)=>day+':'+String(id);const STANDUP_TYPE='Stand-up';"+
    constBlock('const localISO =','/**\n * snapToWeekday')+constBlock('const slotToMin =','/**\n * initDay')+
    "const ALL_TIME_SLOTS=Array.from({length:96},(_,i)=>toSlot(String(Math.floor(i/4)).padStart(2,'0')+':'+String((i%4)*15).padStart(2,'0')));"+
    oneLineLabels+constBlock('const TODO_TASK_LABEL =','\nfunction plannerTaskTag')+planningNames.map(extract).join('\n')+'\nreturn {'+planningNames.join(',')+'};'
  )(api,()=>[],globalThis.URL||class {constructor(s){this.href=s;this.hostname='example.com';this.username='';this.password='';}});
  const fri=t, mon='2026-12-21', tue='2026-12-22', wed='2026-12-23';
  const routine={id:'routine-a',title:'Morning Sync',kind:'standup',frequency:'weekly',days:[1,2,3,4,5],startDate:'2026-01-01',indefinite:true,startTime:'08:15',endTime:'08:45',priority:'High'};
  await test('Every other week anchored to Monday-based start week, including DST and multiple weekdays',()=>{
    const r={...routine,startDate:'2026-10-27',frequency:'weekly',repeatEvery:2,days:[1,2,5]};
    assert(!planning.routineMatchesDate(r,'2026-10-26'));assert(planning.routineMatchesDate(r,'2026-10-27'));
    assert(planning.routineMatchesDate(r,'2026-10-30'));assert(!planning.routineMatchesDate(r,'2026-11-03'));
    assert(planning.routineMatchesDate(r,'2026-11-10'));assert(planning.routineMatchesDate(r,'2026-11-13'));
    assert(planning.routineMatchesDate({...r,repeatEvery:undefined},'2026-11-03'));
    assert(!planning.routineMatchesDate({...r,indefinite:false,endDate:'2026-11-09'},'2026-11-10'));
  });
  await test('Multi-month repeats handle end-of-month weekend rollover and nth weekdays',()=>{
    const r={...routine,startDate:'2026-08-01',frequency:'monthly',repeatEvery:2,monthlyType:'date',monthDay:31,skipWeekends:true};
    assert(planning.routineMatchesDate(r,'2026-08-31'));assert(!planning.routineMatchesDate(r,'2026-09-30'));
    assert(planning.routineMatchesDate(r,'2026-11-02'));assert(!planning.routineMatchesDate(r,'2026-11-30'));
    const nth={...r,monthlyType:'weekday',monthWeek:1,monthDow:0};
    assert(planning.routineMatchesDate(nth,'2026-08-02'));assert(!planning.routineMatchesDate(nth,'2026-09-06'));
  });
  await test('Biweekly stand-up generates one next draft without intervening off-week dates',()=>{
    const r={...routine,startDate:'2026-12-14',days:[1],repeatEvery:2,standupSince:'2026-12-14'};
    assert(!planning.routineMatchesDate(r,mon));assert(planning.routineMatchesDate(r,'2026-12-28'));
    const next=planning.nextRoutineStandup(r,{},[],[],fri);
    equal(next.routineDate,'2026-12-28');
    equal(planning.planRoutineEntries({},[r],mon,fri),[]);
  });
  await test('Shift countdown enlarges at 30 minutes and counts negative overtime',()=>{
    equal(planning.plannerShiftCountdown('17:00',989),{text:'00:31',urgent:false,overtime:false});
    equal(planning.plannerShiftCountdown('17:00',990),{text:'00:30',urgent:true,overtime:false});
    equal(planning.plannerShiftCountdown('17:00',1020),{text:'00:00',urgent:true,overtime:false});
    equal(planning.plannerShiftCountdown('17:00',1085),{text:'-01:05',urgent:true,overtime:true});
  });
  await test('Task tags include numeric, punctuation and long prefixes; URLs and times stay plain',()=>{
    for(const [title,tag] of [['1109: Call','1109:'],['TS Training / DA-VK: Prep','TS Training / DA-VK:'],['Many words in this label: Task','Many words in this label:'],['no tag',''],['https://example.com',''],['8:15 AM',''],[': No tag','']])equal(planning.plannerTaskTag(title),tag);
  });
  await test('Tagged tasks render sidebar counts and support batch selection without missing capture groups',()=>{
    const tasks=[
      {id:'a',text:'IT: Test connection'}, {id:'b',text:'IT : Review chart'},
      {id:'c',text:'1109: Follow up'}, {id:'d',text:'https://example.com'},
      {id:'e',text:'8:15 AM'}, {id:'f',text:'Plain task'}, {id:'g',text:'__proto__: Safe label'},
      {id:'h'}, null, {id:'i',text:'mailto:info@example.com'}
    ];
    const before=JSON.stringify(tasks);
    equal(planning.plannerTaskLabelEntries(tasks),[['IT',2],['1109',1],['__proto__',1]]);
    equal(tasks.filter(x=>planning.plannerTaskLabel(x?.text)==='IT').map(x=>x.id),['a','b']);
    equal(JSON.stringify(tasks),before);
    assert(source.includes('const tagEntries = plannerTaskLabelEntries(activeItems);'));
    assert(source.includes('plannerTaskLabel(item.text) === label'));
    assert(!source.includes('item.text.match(TODO_TASK_LABEL)?.[1]'));
  });
  await test('Block editor includes active master, not inactive siblings or completed groups',()=>{
    const active=task('a','Active',{taskGroupId:'G',subtaskId:'A'}),def=task('b','Deferred',{taskGroupId:'G',subtaskId:'B'});
    const s={['tasks-'+p]:[parent],['tasks-'+t]:[active,def,sibling,{...original,id:'standalone'}],['done-'+t]:['d'],['deferred-'+t]:{b:mon}};
    equal(planning.scheduleBlockTaskOptions(s,t,t).map(x=>x.id),['g','a','standalone']);
    const n={...s,['done-'+t]:['a','d'],['deferred-'+t]:{b:mon}};
    equal(planning.scheduleBlockTaskOptions(n,t,t).map(x=>x.id),['standalone']);
  });
  await test('Cross-date scheduling links current work and does not duplicate or replace existing blocks',()=>{
    const task={id:'task-x',text:'Fictional task',source:'dump'},other={text:'Other block'};
    const s={['tasks-'+t]:[task,{id:'finished',text:'Done'},{id:'archived',text:'Old',backlogArchived:true}],['done-'+t]:['finished'],['time-'+mon]:{'8:00 AM':[other]}};
    const options=planning.crossDateScheduleTaskOptions(s,mon,t);
    equal(options.map(x=>x.id),['task-x']);equal(options[0].scheduleSourceDate,t);
    const n=planning.addLinkedTaskSchedule(s,t,task.id,mon,'8:00 AM','8:30 AM',{timerDraftEnabled:true,timerDraftEventId:'fictional'},t);
    assert(n!==s);equal(n['tasks-'+t],s['tasks-'+t]);assert(!n['tasks-'+mon]);
    equal(n['time-'+mon]['8:00 AM'].map(x=>x.text),['Other block','Fictional task']);
    equal(n['time-'+mon]['8:15 AM'][0].itemId,task.id);
    assert(planning.addLinkedTaskSchedule(n,t,task.id,mon,'8:00 AM','8:30 AM',{},t)===n);
    assert(planning.addLinkedTaskSchedule(n,t,task.id,mon,'8:15 AM','8:45 AM',{},t)===n);
    const renamed=planning.renamePlannerTask(n,t,task.id,'Revised');
    equal(renamed['time-'+mon]['8:15 AM'][0].text,'Revised');
  });
  await test('Linked meeting master derives current members and edits canonical tasks in both directions',()=>{
    const s={['tasks-'+t]:[{id:'master',text:'Fictional Master',isMainTask:true,taskGroupId:'g'},{id:'member',text:'First',taskGroupId:'g',subtaskId:'a',notes:'Keep'}]};
    const opt=planning.meetingTodoImportOptions(s,t,t).find(o=>o.key==='group:g');
    const copy=planning.importPlannerTaskToMeeting({id:'meeting',topics:[]},opt);
    const linked=planning.linkPlannerMasterToMeeting(copy,opt),topic=linked.topics[0];
    equal(topic.actionItems,copy.topics[0].actionItems);
    assert(planning.linkPlannerMasterToMeeting(linked,opt)===linked);
    assert(planning.importPlannerTaskToMeeting(linked,opt)===linked);
    let n=planning.assignPlannerSubtasks(s,t,t,'master',[{newChild:{id:'added-todo',text:'Added from To-Do'},subtaskId:'b'}],'g');
    let view=planning.projectLinkedMeetingTopic(n,topic,t);equal(view.actionItems.map(a=>a.text),['First','Added from To-Do']);
    n=planning.updateLinkedMeetingMaster(n,topic,{actionItems:[...view.actionItems,{id:'added-meeting',text:'Added from meeting',done:false}]},t,t);
    view=planning.projectLinkedMeetingTopic(n,topic,t);equal(view.actionItems.length,3);
    n=planning.updateLinkedMeetingMaster(n,topic,{actionItems:view.actionItems.map(a=>a.id==='a'?{...a,text:'Revised',done:true}:a)},t,t);
    view=planning.projectLinkedMeetingTopic(n,topic,t);equal(view.actionItems[0].text,'Revised');assert(view.actionItems[0].done);
    equal(n['tasks-'+t].find(a=>a.id==='member').notes,'Keep');
    assert(n['done-'+t].includes('member'));
    equal(planning.projectLinkedMeetingTopic(JSON.parse(JSON.stringify(n)),JSON.parse(JSON.stringify(topic)),t),view);
  });
  await test('Meeting import preserves parent and child metadata and deduplicates single/group imports',()=>{
    const active=task('active','Active',{taskGroupId:'G',subtaskId:'A',notes:'keep',dueDate:t,priority:'High',webUrl:'https://example.com'});
    const future=task('future','Future',{taskGroupId:'G',subtaskId:'F',subtaskMovedTo:mon,notes:'future'});
    const s={['tasks-'+p]:[parent],['tasks-'+t]:[active,future,sibling,original],['done-'+t]:['d']};
    const saved=JSON.stringify(s),opts=planning.meetingTodoImportOptions(s,t,t);
    const master=opts.find(o=>o.key==='group:G'),single=opts.find(o=>o.key==='subtask:A');
    const m={id:'meeting',topics:[]};
    const one=planning.importPlannerTaskToMeeting(m,single);
    equal(one.topics[0].title,'Master');equal(one.topics[0].actionItems.length,1);
    const a=one.topics[0].actionItems[0];equal(a.notes,'keep');equal(a.dueDate,t);equal(a.priority,'High');equal(a.webUrl,new URL('https://example.com').href);
    const all=planning.importPlannerTaskToMeeting(one,master);equal(all.topics[0].actionItems.length,3);
    assert(all.topics[0].actionItems.find(x=>x.plannerSourceKey==='subtask:D').done);
    assert(planning.importPlannerTaskToMeeting(all,master)===all);
    assert(planning.importPlannerTaskToMeeting(all,single)===all);equal(JSON.stringify(s),saved);
  });
  await test('Shared detail controls and rapid entry are wired to project and meeting rows',()=>{
    assert(source.includes('function SharedTaskDetails'));
    assert(source.includes('onEditDetails: changes=>updateStep(s.id,changes)'));
    assert(source.includes('onEditDetails:changes=>updateActionItem(s.id,changes)'));
    assert(source.includes('onBlur:event=>{if(!event.currentTarget.contains(event.relatedTarget)){setAddingItem(false)'));
    assert(source.includes('blockTaskOptions: crossDateScheduleTaskOptions(sd, ds, TODAY)'));
    assert(source.includes('shiftCountdown.urgent ? cdValSize * 2 : cdValSize'));
    assert(source.includes('shiftCountdown.overtime ? C.rd : C.bl'));
  });
  await test('Monthly date 31 clamps in February, weekend rollover spans source month',()=>{
    const r={...routine,frequency:'monthly',monthlyType:'date',monthDay:31};
    assert(planning.routineMatchesDate(r,'2026-02-28'));assert(!planning.routineMatchesDate(r,'2026-02-27'));
    assert(planning.routineMatchesDate({...r,skipWeekends:true},'2026-11-02'));assert(!planning.routineMatchesDate({...r,skipWeekends:true},'2026-10-31'));
    assert(!planning.routineMatchesDate({...r,skipWeekends:true,indefinite:false,endDate:'2026-10-31'},'2026-11-02'));
  });
  await test('Routine missing block repaired without changing the edited task; repeat is a no-op',()=>{
    const plan=planning.planRoutineEntries({},[routine],mon,fri);equal(plan.length,1);
    const id=plan[0].entry.taskId, generated={...routine,generated:{[mon]:plan[0].entry}};
    const base={['tasks-'+mon]:[task(id,'Edited title',{notes:'keep',priority:'High',routineId:routine.id,routineDate:mon})]};
    const repairs=planning.planRoutineEntries(base,[generated],mon,fri);
    assert(!repairs[0].missingMain);const next=planning.applyRoutineEntries(base,repairs);
    equal(next['tasks-'+mon],base['tasks-'+mon]);equal(Object.keys(next['time-'+mon]).length,2);
    equal(planning.planRoutineEntries(next,[generated],mon,fri),[]);
  });
  await test('Routine block-only repair is stable; completed tombstone never creates a task',()=>{
    const plan=planning.planRoutineEntries({},[routine],mon,fri), entry=plan[0].entry;
    const full=planning.applyRoutineEntries({},plan), generated={...routine,generated:{[mon]:entry}};
    const missing={['time-'+mon]:full['time-'+mon]};
    const repair=planning.planRoutineEntries(missing,[generated],mon,fri);
    assert(repair[0].missingMain);equal(repair[0].blockSlots.length,0);
    equal(planning.applyRoutineEntries(missing,repair)['tasks-'+mon].length,1);
    equal(planning.planRoutineEntries({...missing,['done-'+mon]:[entry.taskId]},[generated],mon,fri),[]);
  });
  await test('Recurring archive removes untouched future occurrences but preserves completed, prior, and edited history',()=>{
    const dates=[p,fri,mon,tue,wed];let state={},generated={};
    for(const day of dates){const plan=planning.planRoutineEntries(state,[routine],day,fri);state=planning.applyRoutineEntries(state,plan);generated[day]=plan[0].entry;}
    state['done-'+mon]=[generated[mon].taskId];state['tasks-'+tue]=state['tasks-'+tue].map(x=>({...x,notes:'keep'}));
    state['time-'+wed]={'9:00 AM':[{itemId:generated[wed].taskId,text:'Meeting: Morning Sync'}]};
    const before=JSON.stringify(state['tasks-'+p]),g=planning.cleanPlannedRoutine({...routine,generated},fri,state,fn=>{state=fn(state)});
    equal(JSON.stringify(state['tasks-'+p]),before);equal(state['tasks-'+fri],[]);equal(state['tasks-'+mon].length,1);
    equal(state['tasks-'+tue][0].notes,'keep');assert(g[mon].retained&&g[tue].retained&&g[wed].retained);assert(!g[fri]);
  });
  await test('One-time tour repairs task/prep/grid once, preserving edited fields and prior history',()=>{
    const tour={id:'tour1',dealer:'Dealer',date:mon,time:'10:00',endTime:'10:30',dndEnabled:true,taskIds:['prep','tour']};
    const base={['tasks-'+mon]:[task('tour','Tour: Dealer @ 10:00 AM',{notes:'keep',priority:'High',dueDate:mon})]};
    const first=planning.repairOneTimeTours(base,[tour],fri);
    assert(first.state!==base);equal(first.state['tasks-'+mon],base['tasks-'+mon]);equal(Object.keys(first.state['time-'+mon]).length,2);
    const second=planning.repairOneTimeTours(first.state,first.tours,fri);assert(second.state===first.state);equal(second.tours,first.tours);
    assert(planning.cleanOneTimeTour(first.state,tour,fri)===first.state);
  });
  await test('Stand-up generation persists Friday and Monday only, removes excessive empty future drafts',()=>{
    const now=+new Date(fri+'T08:00:00');let meetings=planning.syncStandupMeetings([], [routine],{},[],[],fri,now);
    equal(meetings.map(m=>m.routineDate),[fri,mon]);
    const excess=planning.planStandupMeeting(routine,tue,{},[],[]);meetings=planning.syncStandupMeetings([...meetings,excess],[routine],{},[],[],fri,now);
    equal(meetings.map(m=>m.routineDate),[fri,mon]);assert(planning.syncStandupMeetings(meetings,[routine],{},[],[],fri,now)===meetings);
  });
  await test('Three-day expiry deletes just untouched drafts; held empty and edited records survive',()=>{
    const prior='2026-12-14',old=planning.planStandupMeeting(routine,prior,{},[],[]),later=+new Date(fri+'T12:00:00');
    const held={...old,id:'held',held:true,draft:false},edited={...old,id:'edited',notes:'keep'},doneId='routine-'+routine.id+'-'+prior;
    let result=planning.syncStandupMeetings([old,held,edited],[],{},[],[],fri,later);
    equal(result.map(x=>x.id),['held','edited']);
    result=planning.syncStandupMeetings([old],[],{['tasks-'+prior]:[task(doneId,'Morning',{routineId:routine.id,routineDate:prior})],['done-'+prior]:[doneId]},[],[],fri,later);
    equal(result.length,1);assert(result[0].held&&!result[0].draft);
  });
  await test('Meeting interval uses 11 AM correctly, merges adjacent slots, preserves overlap and next meeting',()=>{
    const keywords=[{match:'Meeting:',icon:'',label:'Meeting'}];
    const blocks={'11:00 AM':[{itemId:'a',text:'Meeting: 11:05am Alpha'}],'11:15 AM':[{itemId:'a',text:'Meeting: 11:05am Alpha'},{itemId:'b',text:'Meeting: Beta',eventStartMin:675,eventEndMin:710}],
      '11:30 AM':[{itemId:'b',text:'Meeting: Beta',eventStartMin:675,eventEndMin:710}],'12:00 PM':[{itemId:'c',text:'Meeting: Next'}]};
    const events=planning.buildAppointmentEvents(blocks,keywords);equal(events.length,3);equal(events[0].startMin,665);equal(events[0].endMin,690);
    const active=planning.selectAppointmentCountdown(events,680);assert(active.inMeeting);equal(active.overlap,2);equal(active.difference,10);equal(active.next.startMin,720);
    const upcoming=planning.selectAppointmentCountdown(events,715);assert(!upcoming.inMeeting);equal(upcoming.difference,5);
    equal(planning.selectAppointmentCountdown(events,800).main,null);
    equal(planning.appointmentTimeOverride('12:00 am Midnight',0),0);equal(planning.appointmentTimeOverride('1:30 pm Review',810),810);
  });
  await test('Backlog deduplicates linked copies, ignores completed and planned work, restores metadata once',()=>{
    const s={['tasks-'+pp]:[original,task('completed','Done'),task('queued','Future'),task('lonely','Old')],
      ['tasks-'+p]:[task('copy','Edited',{carrySrcDate:pp,carrySrcId:'a',notes:'newer',priority:'High',dueDate:t}),task('finished','Done',{carrySrcId:'completed',carrySrcDate:pp})],
      ['done-'+p]:['finished'],['deferred-'+pp]:{queued:mon}};
    const rows=planning.plannerOpenBacklog(s,t);equal(rows.map(r=>r.item.id).sort(),['copy','lonely']);
    const next=planning.restorePlannerBacklogTask(s,t,p,'copy');equal(next['tasks-'+t][0].notes,'newer');equal(next['tasks-'+t][0].dueDate,t);
    assert(planning.restorePlannerBacklogTask(next,t,p,'copy')===next);equal(next['done-'+p],['finished']);
    const archived=planning.setBacklogArchived(next,pp,'lonely',true);assert(planning.plannerOpenBacklog(archived,t).find(x=>x.item.id==='lonely').archived);
  });
  await test('History restore applies original-day tasks, deferrals, notes and timers without replacing selected-day data',()=>{
    const summary={dateKey:p,snapshot:{tasks:[original],done:[],deferred:{a:mon},notes:[{text:'note'}],timerValues:{focus:60000},timerLogs:[{duration:12}],timeBlocks:{},dismissed:[]}};
    const s={['tasks-'+t]:[task('today','Today')],['tasks-'+p]:[task('before','Before')]};
    const next=planning.restorePlannerHistory(s,summary,t,'restore');equal(next['tasks-'+t],s['tasks-'+t]);equal(next['tasks-'+p],[original]);
    equal(next['deferred-'+p],{a:mon});equal(next['notes-'+p],[{text:'note'}]);equal(next['focusMs-'+p],60000);equal(next['focusRun-'+p],false);equal(next['timerLogs-'+p],[{duration:12}]);
    equal(planning.plannerDaySnapshot(next,p).timerLogs,[{duration:12}]);
  });
  await test('M10 dated provenance never substitutes a same-title task or follows missing, cyclic or ambiguous links',()=>{
    const root=task('root','Sync: Fictional'),copy=task('copy',root.text,{carrySrcDate:p,carrySrcId:root.id});
    const state={['tasks-'+p]:[root],['tasks-'+t]:[copy,task('other',root.text)]};
    const locate=s=>planning.plannerTaskLocation(s,t,copy.id).original;
    equal(locate(state),{day:p,item:root});
    equal(locate({...state,['tasks-'+p]:[]}),null);
    equal(locate({...state,['tasks-'+p]:[root,{...root}]}),null);
    equal(locate({...state,['tasks-'+p]:[{...root,carrySrcDate:t,carrySrcId:copy.id}]}),null);
    const edited=planning.setPlannerTaskDueDate(state,p,root.id,mon);
    equal(edited['tasks-'+t].map(t=>[t.id,t.dueDate||null]),[['copy',mon],['other',null]]);
    equal(edited['tasks-'+p][0].dueDate,mon);
  });
  await test('M10 completing a cross-day child preserves prior history and finishes the master by progress only',()=>{
    const master=task('heading','Sync: Fictional',{isMainTask:true,taskGroupId:'G',dueDate:p});
    const child=task('child','Follow up',{taskGroupId:'G',subtaskId:'S',meetingId:'m1'});
    const prior=task('prior','Completed',{completedOn:p,completedAt:p+'T12:00:00.000Z'});
    const state={['tasks-'+p]:[master,prior],['done-'+p]:['prior'],['tasks-'+t]:[child]};
    const finish=(s,date,item)=>planning.finishLocatedTask(s,date,item,new Date(t+'T12:00:00'));
    assert(finish(state,p,master)===state);
    const deferred={...state,['deferred-'+t]:{child:mon}};
    assert(finish(deferred,t,child)===deferred);
    assert(finish(state,t,{...child})===state);
    const next=finish(state,t,child);
    equal(next['done-'+t],['child']);equal(next['done-'+p],['prior']);equal(next['tasks-'+p],[master,prior]);
    equal(next['tasks-'+t][0].meetingId,'m1');equal(next['tasks-'+t][0].completedOn,t);
    equal(api.plannerTaskGroupsForDate(next,p,t)[0].completed,1);
    assert(finish(next,t,next['tasks-'+t][0])===next);
    const live={id:'m1',title:'Review',topics:[{id:'topic-a',plannerSyncGroup:'G'}]};
    equal(planning.resolveTodoOrigin(master,[],{},[live]).topicId,'topic-a');
    equal(planning.resolveTodoOrigin(master,[],{},[live,{...live,id:'m2'}]),null);
    equal(planning.resolveTodoOrigin(master,[],{},[{...live,cancelled:true}]),null);
  });
  await test('Verified source links use actual IDs, support personal and department projects, meetings and standups, and reject stale or text-only references',()=>{
    const project={id:'p1',title:'Sample project',items:[{id:'m1',steps:[{id:'s1'}]}]};
    const meeting={id:'meet',type:'Stand-up',title:'Sample standup',routineId:'r1',routineDate:t,topics:[{actionItems:[{id:'a1'}]}]};
    const resolve=task=>planning.resolveTodoOrigin(task,[project],{bucket:[{...project,title:'Department project'}]},[meeting]);
    equal(resolve({projectId:'p1',projectItemId:'s1'}).type,'project');
    equal(resolve({projectId:'p1',projectMilestoneId:'m1'}).id,'p1');
    equal(resolve({projectId:'p1',projectBucketId:'bucket',projectItemId:'s1'}).type,'department');
    equal(resolve({meetingId:'meet',meetingActionId:'a1'}).label,'Standup');
    equal(resolve({routineId:'r1',routineDate:t,routineRole:'main'}).id,'meet');
    for(const row of [{text:'Sample project'},{projectId:'missing'},{projectId:'p1',projectItemId:'stale'},{meetingId:'meet',meetingActionId:'stale'},{routineId:'r1',routineDate:p,routineRole:'main'}])equal(resolve(row),null);
    const row=task('origin','Sample',{projectId:'p1',projectItemId:'s1',projectBucketId:'bucket'});
    const summary={dateKey:p,snapshot:{tasks:[row]}};
    const state={['tasks-'+p]:[row]};
    const carried=api.carryOpenPlannerTasks(state,t)['tasks-'+t][0];
    equal(resolve(carried).type,'department');
    const copied=planning.restorePlannerHistory(state,summary,t,'copy')['tasks-'+t][0];
    equal(resolve(copied).type,'department');assert(!copied.projectId&&!copied.projectBucketId);equal(state['tasks-'+p],[row]);
  });
  await test('Training session logging exposes new and edited time logs without deleting prior session fields',()=>{
    const fn=new Function('nid','trainingSessionKey',extract('changeTrainingSessionAttendees')+'\nreturn changeTrainingSessionAttendees;')(()=> 'new-session', (a,r,s)=>s.groupId||s.id);
    const record={id:'record',timeLogEnabled:false,timeSessions:[{id:'old',date:p,notes:'Keep'}]};
    const agent={id:'trainee',extTraining:[record,{id:'other',timeLogEnabled:false,timeSessions:[]}]};
    const [changed]=fn([agent],null,new Map([['trainee','record']]),new Set(['trainee']),{groupId:'new',date:t,start:'08:00',end:'09:00',duration:60});
    assert(changed.extTraining[0].timeLogEnabled);equal(changed.extTraining[0].timeSessions[0],record.timeSessions[0]);assert(changed.extTraining[1]===agent.extTraining[1]);
    const existing={key:'old',entries:[{agentId:'trainee'}]};
    const [edited]=fn([agent],existing,new Map([['trainee','record']]),new Set(['trainee']),{date:t,duration:30});
    assert(edited.extTraining[0].timeLogEnabled);equal(edited.extTraining[0].timeSessions[0].notes,'Keep');
    const [removed]=fn([agent],existing,new Map(),new Set(['trainee']),null);
    assert(!removed.extTraining[0].timeLogEnabled);equal(removed.extTraining[0].timeSessions,[]);
  });
  await test('Both selectors render in-window and save notifications dismiss only on success',()=>{
    assert(source.includes('React.createElement(MainTaskSelector, { options: targets'));
    assert(source.includes('React.createElement(MainTaskSelector, { options: parentOptions'));
    assert(extract('MainTaskSelector').includes("maxHeight:'min(440px,55vh)'"));
    assert(source.includes('if (!quickSaveSucceeded || quickSavePending || !quickSaveStatus) return;'));
    assert(source.includes("setTimeout(()=>setQuickSaveStatus(''),4000)"));
    assert(source.includes('setQuickSaveSucceeded(success)'));
  });
  await test('History copy creates an independent open task once; completed sibling and source day unchanged',()=>{
    const snapshot={tasks:[parent,{...child,subtaskMovedTo:undefined},sibling],done:['d']},summary={dateKey:p,snapshot};
    const s={['tasks-'+p]:snapshot.tasks,['done-'+p]:snapshot.done};
    const next=planning.restorePlannerHistory(s,summary,t,'copy');equal(next['tasks-'+t].length,2);equal(next['tasks-'+t][1].notes,'retain');
    assert(next['tasks-'+t][1].subtaskId!==child.subtaskId);equal(next['tasks-'+p],s['tasks-'+p]);equal(next['done-'+p],['d']);
    assert(planning.restorePlannerHistory(next,summary,t,'copy')===next);
  });
  await test('History copy preserves a carried sub-task whose master exists only on an earlier date',()=>{
    const active=task('current-child','Current child',{taskGroupId:'G',subtaskId:'C',carrySrcDate:pp,carrySrcId:'c',notes:'keep',priority:'High',dueDate:mon});
    const s={['tasks-'+pp]:[parent,{...child,subtaskMovedTo:undefined}],['tasks-'+p]:[active]};
    const snapshot=planning.plannerDaySnapshot(s,p),summary={dateKey:p,snapshot};
    equal(snapshot.tasks,[active]);
    const before=JSON.stringify(s),next=planning.restorePlannerHistory(s,summary,t,'copy');
    equal(JSON.stringify(s),before);equal(next['tasks-'+pp],s['tasks-'+pp]);equal(next['tasks-'+p],s['tasks-'+p]);
    const [heading,copied]=next['tasks-'+t];
    assert(heading.isMainTask&&heading.text===parent.text&&heading.taskGroupId!==parent.taskGroupId);
    equal(copied.taskGroupId,heading.taskGroupId);assert(copied.subtaskId!==active.subtaskId);
    equal([copied.notes,copied.priority,copied.dueDate],['keep','High',mon]);
    assert(planning.restorePlannerHistory(next,summary,t,'copy')===next);
  });
  await test('Missing historical master blocks copy instead of stripping group links; a same-title master with a different ID never matches',()=>{
    const orphan=task('o','Orphan',{taskGroupId:'missing',subtaskId:'O'});
    const s={['tasks-'+pp]:[parent],['tasks-'+p]:[orphan,original]};
    const summary={dateKey:p,snapshot:planning.plannerDaySnapshot(s,p)};
    equal([...planning.plannerHistoryCopyPlan(s,summary,t).missing],['missing']);
    assert(planning.restorePlannerHistory(s,summary,t,'copy')===s);
    const review=planning.historyLinkReview(s,summary,t,'copy');
    assert(review.affected.some(r=>r.saved&&r.id==='o')&&review.affected.some(r=>!r.saved&&r.id==='o'));
    assert(planning.restorePlannerHistory(s,summary,t,'copy',['wrong'])===s);
    const next=planning.restorePlannerHistory(s,summary,t,'copy',['missing']);
    equal(next['tasks-'+p],s['tasks-'+p]);equal(next['tasks-'+t].length,2);
    const copy=next['tasks-'+t].find(x=>x.text==='Orphan');assert(copy&&!copy.taskGroupId&&!copy.subtaskId);
    assert(planning.restorePlannerHistory(next,summary,t,'copy',['missing'])===next);
  });
  await test('Restoring a pre-group saved day retains the exact current master and member link for future copies',()=>{
    const beforeParent=task('g','Old master wording',{priority:'Medium'});
    const beforeChild=task('c','Old child wording',{notes:'old notes',priority:'High'});
    const currentChild=task('c','Edited child',{taskGroupId:'G',subtaskId:'C'});
    const forwarded=task('forward','Edited child',{taskGroupId:'G',subtaskId:'C',carrySrcDate:p,carrySrcId:'c',carried:true});
    const s={['tasks-'+p]:[parent,currentChild],['tasks-'+t]:[forwarded],['done-'+p]:[],['deferred-'+p]:{}};
    const summary={dateKey:p,snapshot:{tasks:[beforeParent,beforeChild],done:['g'],deferred:{g:mon},dismissed:['g']}};
    const plan=planning.plannerHistoryRestorePlan(s,summary);
    equal(plan.preservedParents,['g']);equal(plan.preservedMembers,1);equal(plan.conflicts,[]);
    const before=JSON.stringify(s),next=planning.restorePlannerHistory(s,summary,p,'restore');
    equal(JSON.stringify(s),before);assert(next['tasks-'+t]===s['tasks-'+t]);
    equal(next['tasks-'+p],[parent,{...beforeChild,taskGroupId:'G',subtaskId:'C'}]);
    equal(next['done-'+p],[]);equal(next['deferred-'+p],{});equal(next['dismissed-'+p],[]);
    const group=api.plannerTaskGroupsForDate(next,t,t)[0];equal(group.parent.text,parent.text);equal(group.members[0].item.id,'forward');
  });
  await test('Restore retains a required master absent from snapshot; existing orphan on another date does not block unrelated restore',()=>{
    const forwarded=task('forward','Child',{taskGroupId:'G',subtaskId:'C'});
    const orphan=task('orphan','Unrelated',{taskGroupId:'unrelated',subtaskId:'X'});
    const s={['tasks-'+p]:[parent],['tasks-'+t]:[forwarded,orphan]};
    const summary={dateKey:p,snapshot:{tasks:[original]}};
    const next=planning.restorePlannerHistory(s,summary,p,'restore');
    equal(next['tasks-'+p],[original,parent]);assert(next['tasks-'+t]===s['tasks-'+t]);
    equal(api.plannerTaskGroupsForDate(next,t,t)[0].parent,parent);
  });
  await test('Restore blocks conflicting IDs and saved children with no identifiable master without any task mutation',()=>{
    const s={['tasks-'+p]:[parent],['tasks-'+t]:[task('forward','Child',{taskGroupId:'G',subtaskId:'C'})]};
    const collision={dateKey:p,snapshot:{tasks:[task('g','Different grouping',{taskGroupId:'other',subtaskId:'O'})]}};
    assert(planning.plannerHistoryRestorePlan(s,collision).conflicts.length>0);
    assert(planning.restorePlannerHistory(s,collision,t,'restore')===s);
    const missing={dateKey:p,snapshot:{tasks:[task('z','Mystery',{taskGroupId:'unknown',subtaskId:'Z'})]}};
    assert(planning.restorePlannerHistory(s,missing,t,'restore')===s);
  });
  await test('Only orphaned subtasks receive missing-master status; explicit reassignment or detachment preserves task details',()=>{
    const orphan=task('o','Orphan',{taskGroupId:'missing',subtaskId:'O',notes:'retain',priority:'High',dueDate:mon});
    const current=task('current','Member',{taskGroupId:'G',subtaskId:'C'});
    const s={['tasks-'+p]:[parent,orphan],['tasks-'+t]:[current,{...orphan,id:'o2',carrySrcDate:p,carrySrcId:'o'}]};
    const visible=new Set(api.plannerTaskGroupsForDate(s,t,t).map(g=>g.id));
    assert(planning.plannerMissingMasterLink(s['tasks-'+t][1],visible));
    assert(!planning.plannerMissingMasterLink(current,visible));assert(!planning.plannerMissingMasterLink(original,visible));assert(!planning.plannerMissingMasterLink(parent,visible));
    const assigned=planning.assignPlannerSubtasks(s,t,p,'g',[{childId:'o2',subtaskId:'new'}],'unused');
    equal(assigned['tasks-'+t][1].taskGroupId,'G');equal(assigned['tasks-'+p][1].taskGroupId,'G');
    equal(assigned['tasks-'+t][1].notes,'retain');equal(assigned['tasks-'+t][1].dueDate,mon);
    const detached=planning.detachPlannerSubtask(s,t,'o2');
    assert(!detached['tasks-'+p][1].taskGroupId&&!detached['tasks-'+t][1].subtaskId);
    equal(detached['tasks-'+t][1].notes,'retain');
    assert(source.includes('Clear Missing Master Link'), 'Missing master recovery menu is wired');
    assert(source.includes('missingMaster: plannerMissingMasterLink(item, visibleGroupIds)'), 'Missing master detection is wired to To-Do rows');
    assert(extract('MissingMasterBadge').includes('Missing master'));
  });
  await test('Only today’s valid timer follows date navigation; previous-day and malformed flags are ignored',()=>{
    const ts=+new Date(t+'T09:00:00'),old=+new Date(p+'T09:00:00');
    const s={['focusRun-'+p]:true,['focusStart-'+p]:old,['focusRun-'+t]:true,['focusStart-'+t]:ts,focusRun_bad:true};
    equal(api.plannerRunningTimerDay(s,'focus',ts+1000),t);
    equal(api.plannerRunningTimerDay({...s,['focusRun-'+t]:false},'focus',ts+1000),null);
    equal(api.plannerRunningTimerDay(s,'other',ts+1000),null);
  });
  await test('Historical abandoned timers stop at midnight, preserving valid logs and unaffected timers',()=>{
    const oldDay='2026-06-19',old=+new Date(oldDay+'T14:00:00'),now=+new Date(t+'T14:00:00');
    const logs=[{id:'kept',type:'Watching',duration:25}],todayLogs=[{id:'today',duration:5}],notes=[{text:'keep'}];
    const s={['watchRun-'+oldDay]:true,['watchStart-'+oldDay]:old,['watchMs-'+oldDay]:9999999999,['timerLogs-'+oldDay]:logs,
      ['notes-'+oldDay]:notes,['timerLogs-'+t]:todayLogs,['trainRun-'+t]:true,['trainStart-'+t]:now-60000,['trainAnchor-'+t]:now-60000};
    equal(api.plannerTimerElapsed(s,oldDay,'watch',now),0);
    const n=api.clearExpiredPlannerTimers(s,now);equal(n['watchRun-'+oldDay],false);equal(n['watchMs-'+oldDay],0);
    equal(n['watchStart-'+oldDay],null);equal(n['watchAnchor-'+oldDay],null);
    assert(n['timerLogs-'+oldDay][0]===logs[0]&&n['timerLogs-'+t]===todayLogs&&n['notes-'+oldDay]===notes);equal(n['timerLogs-'+oldDay][1].duration,600);assert(n['timerLogs-'+oldDay][1].needsReview);equal(n['tasks-2026-06-22'][0].timerReview.date,oldDay);
    equal(api.plannerTimerElapsed(n,t,'train',now),60000);assert(api.clearExpiredPlannerTimers(n,now)===n);
    assert(s['watchRun-'+oldDay]===true,'Original untouched');
  });
  await test('Midnight cutoff retains one flagged session and starts fresh today',()=>{
    const before=+new Date(p+'T23:58:00'),after=+new Date(t+'T00:01:00');
    let s=api.togglePlannerTimer({},p,def,before,'late').state;
    equal(api.plannerTimerElapsed(s,p,def.key,before+60000),60000);
    equal(api.plannerTimerElapsed(s,p,def.key,after),0);
    const stopped=api.togglePlannerTimer(s,p,def,after,'expired');equal(stopped.log,null);assert(!stopped.state['trainRun-'+p]);equal(stopped.state['timerLogs-'+p][0].duration,2);assert(stopped.state['timerLogs-'+p][0].needsReview);equal(stopped.state['tasks-'+t][0].timerReview.id,stopped.state['timerLogs-'+p][0].id);
    const fresh=api.togglePlannerTimer(s,t,def,after,'new');equal(fresh.log,null);assert(!fresh.state['trainRun-'+p]);assert(fresh.state['trainRun-'+t]);
    equal(api.plannerTimerElapsed(fresh.state,t,def.key,after+60000),60000);
    equal(api.togglePlannerTimer(fresh.state,t,def,after+60000,'today-log').log.duration,1);
  });
  await test('Expired custom timer, mismatched date checkpoints and future running flags cannot inflate times',()=>{
    const now=+new Date(t+'T10:00:00'),old=+new Date(p+'T10:00:00');
    const s={['customRun-'+p]:true,['customStart-'+p]:old,['watchRun-'+t]:true,['watchStart-'+t]:old,['watchAnchor-'+t]:now-60000,
      ['awayRun-'+mon]:true,['awayStart-'+mon]:+new Date(mon+'T08:00:00'),['pullRun-'+t]:true,['pullStart-'+t]:null};
    const n=api.clearExpiredPlannerTimers(s,now);
    for(const field of ['customRun-'+p,'watchRun-'+t,'awayRun-'+mon,'pullRun-'+t])equal(n[field],false);
    equal(api.plannerTimerElapsed(s,t,'watch',now),0);
    const adjust=api.adjustPlannerTimer(s,t,'watch',1,now);
    equal(adjust['watchMs-'+t],60000);assert(!adjust['watchRun-'+t]);
  });
  await test('Hydration, restored sessions and local-day transitions all invoke expiry cleanup',()=>{
    assert(source.includes('clearExpiredPlannerTimers(repairMovedDeferrals(removeCompletedCarryovers({ ...initDay(TODAY), ...sv.sd })),Date.now(),loadTimerDefs())'));
    assert(source.includes('clearExpiredPlannerTimers(repairMovedDeferrals(removeCompletedCarryovers({ ...initDay(TODAY), ...data.sd })),Date.now(),loadTimerDefs())'));
    assert(source.includes('setSd(current=>clearExpiredWorkdays(clearExpiredPlannerTimers(current,Date.now(),timerDefs)));\n  },[storageReady,timerToday]);'));
  });
  await test('Linked project and meeting sends retain metadata and never duplicate destination or deferred target',()=>{
    const identity={projectId:'p1',projectItemId:'i1'},details={...original,webUrl:'https://example.com/'};
    const s=planning.sendLinkedPlannerTask({},t,identity,details,'Project: Task','project');const first=s['tasks-'+t][0];
    equal(first.notes,'alpha');equal(first.dueDate,t);equal(first.priority,'High');equal(first.webUrl,'https://example.com/');
    assert(planning.sendLinkedPlannerTask(s,t,identity,details,'Changed','project')===s);
    const queued={...s,['deferred-'+t]:{[first.id]:mon}};
    assert(planning.sendLinkedPlannerTask(queued,mon,identity,details,'Changed','project')===queued);
    const m=planning.sendLinkedPlannerTask(s,t,{meetingId:'m1',meetingActionId:'i1'},details,'Project: Task','meeting');
    equal(m['tasks-'+t].length,2);assert(planning.sendLinkedPlannerTask(m,t,{meetingId:'m1',meetingActionId:'i1'},details,'Project: Task','meeting')===m);
  });
  await test('Grouped project sends preserve step priority and notes; group and each step deduplicate',()=>{
    const project={id:'p1',title:'Project',priority:'Low'},milestone={id:'m1',title:'Milestone'},steps=[{id:'s1',text:'One',priority:'High',notes:'note',dueDate:mon}];
    const s=planning.sendMilestoneStepsToDate({},t,project,milestone,steps);equal(s['tasks-'+t].length,2);
    equal(s['tasks-'+t][1].priority,'High');equal(s['tasks-'+t][1].notes,'note');
    assert(planning.sendMilestoneStepsToDate(s,t,project,milestone,steps)===s);
  });
  const clipboardItems=[
    original,task('later','Deferred work'),task('done','Standalone complete',{completedOn:t,priority:'Low',notes:'done note'}),
    task('archived','Archived task',{backlogArchived:true}),task('c','Child',{taskGroupId:'G',subtaskId:'C'}),sibling
  ];
  const clipboardGroups=[
    {id:'G',parent,total:2,completed:1,members:[
      {item:{...child,webUrl:'https://example.com/'},day:p,deferredTo:mon,completed:false},
      {item:{...sibling,completedOn:pp},day:p,completed:true,completion:{day:p,item:{...sibling,completedOn:pp,priority:'High',notes:'historical note'}}}
    ]},
    {id:'OPEN',parent:task('g2','Only open'),total:1,completed:0,members:[{item:task('open2','Still open'),day:t,completed:false}]},
    {id:'DONE',parent:task('g3','Only complete'),total:1,completed:1,members:[{item:task('done2','Finished child'),day:p,completed:true,completion:{day:p,item:task('done2','Finished child')}}]},
    {id:'EMPTY',parent:task('g4','Empty heading'),total:0,completed:0,members:[]}
  ];
  const makeClipboard=format=>planning.buildTodoClipboard(t,format,clipboardGroups,clipboardItems,['done'],{later:mon},new Map());
  await test('Detailed clipboard retains notes, priority, due date, links, hierarchy and explicit completion dates',()=>{
    const out=makeClipboard('detailed');
    assert(out.includes('Master\n  - [ ] Child')&&out.includes('Deferred to '+mon)&&out.includes('Notes: retain')&&out.includes('URL: https://example.com/'));
    assert(out.includes('  - [x] Done [Completed - 12/16/2026]')&&out.includes('Notes: historical note')&&out.includes('Priority: High'));
    assert(out.includes('[x] Standalone complete [Completed - 12/18/2026]'));
    assert(out.indexOf('  - [ ] Child')<out.indexOf('  - [x] Done'));
    assert(out.includes('Due: '+t));
    equal(out.match(/Child/g).length,1,'No repeated grouped child');equal(out.match(/\[x\] Done/g).length,1,'No repeated grouped completion');
  });
  await test('Simple clipboard uses unfinished titles only, includes deferred tasks, drops completed groups and metadata',()=>{
    const out=makeClipboard('simple');
    assert(out.includes('Master\n  - Child')&&out.includes('Only open\n  - Still open')&&out.includes('Empty heading')&&out.includes('Follow up')&&out.includes('Deferred work'));
    for(const forbidden of ['Only complete','Finished child','Standalone complete','\n  - Done','Archived task','Priority:','Due:','Notes:','https://','[Completed','[x]','[ ]','To-Do —'])assert(!out.includes(forbidden),forbidden);
  });
  await test('Automatic timer log reviews stamp only resolved records on the matching source day',()=>{
    const finish=new Function('setPlannerDone','isPlannerDate',extract('finishMatchingReviews')+extract('completeTimerReviews')+';return completeTimerReviews')(planning.setPlannerDone,api.isPlannerDate);
    const key='tasks-'+t,base={[key]:[{id:'a',timerReview:{date:p,id:'same'}},{id:'b',timerReview:{date:t,id:'same'}}]};
    const now=new Date(t+'T15:12:00'),next=finish(base,p,new Set(['same']),now);
    equal(next['done-'+t],['a']);equal(next[key][0].completedAt,now.toISOString());equal(next[key][1],base[key][1]);
  });
  await test('Batch review completion preserves historical and unknown dates and stamps only new work',()=>{
    const finish=new Function('setPlannerDone','isPlannerDate',extract('finishMatchingReviews')+extract('completeReviewTasks')+';return completeReviewTasks')(planning.setPlannerDone,api.isPlannerDate);
    const ids=new Set(['review-workday-'+p,'review-workday-'+t]),[a,b]=ids;
    const prior=[{id:a,completedOn:p,completedAt:p+'T10:00:00Z'},{id:b}];
    const base={['tasks-'+p]:prior,['done-'+p]:[a,b],['tasks-'+t]:[{id:a},{id:b},{id:'keep'}]};
    const now=new Date(t+'T15:00:00'),next=finish(base,ids,now);
    equal(next['tasks-'+p],prior);equal(next['done-'+t],[a,b]);
    equal(next['tasks-'+t].map(x=>x.completedOn||null),[t,t,null]);
    assert(finish(next,ids,Date.now())===next);
  });
  await test('Daily completion uses local actual date, preserves native identity, supports correction/reopening and unknown legacy',()=>{
    const data={['tasks-'+p]:[task('legacy','Unknown'),task('old','Earlier')],['done-'+p]:['legacy'],['tasks-'+t]:[task('today','Today',{taskGroupId:'G',subtaskId:'S',notes:'keep'}),task('master','Master',{isMainTask:true,taskGroupId:'G'})]};
    const now=new Date(t+'T14:00:00');
    let updated=planning.setPlannerDone(data,p,['legacy','old'],new Date(t+'T08:00:00'));
    updated=planning.setPlannerDone(updated,t,['today'],now);
    equal(planning.plannerDailyCompletions(updated,t).map(r=>r.item.id).join(','),'today,old');
    equal(planning.plannerDailyCompletions(updated,p).length,0);
    equal(planning.plannerCompletionRows(updated).find(r=>r.item.id==='legacy').date,null);
    equal(planning.formatDailyCompletionClipboard(planning.plannerDailyCompletions(updated,t)),'Master / Today\nEarlier');
    updated=planning.setPlannerCompletedDate(updated,p,'old',p,t);
    equal(planning.plannerDailyCompletions(updated,p)[0].item.id,'old');
    updated=planning.setPlannerDone(updated,t,[],now);
    equal(planning.plannerDailyCompletions(updated,t).length,0);
    equal(updated['tasks-'+t][0].notes,'keep');assert(!updated['tasks-'+t][0].completedAt);
    equal(planning.plannerDailyCompletions(JSON.parse(JSON.stringify(updated)),p).length,1);
  });
  await test('Completion counting deduplicates carryovers and grouped members, not similar titles',()=>{
    const s={['tasks-'+p]:[task('a','Same',{completedOn:t}),task('b','Same',{completedOn:t})],['done-'+p]:['a','b'],['tasks-'+t]:[task('c','Same',{carrySrcDate:p,carrySrcId:'a',completedOn:t,completedAt:new Date(t+'T12:00:00').toISOString()})],['done-'+t]:['c']};
    const rows=planning.plannerDailyCompletions(s,t);equal(rows.length,2);equal(rows[0].item.id,'c');
  });
  await test('Completed clipboard contains only selected-date completed titles',()=>{
    const out=makeClipboard('completed');
    equal(out,'Standalone complete');
  });
  await test('Clipboard returns no content when simple or completed format has no matching tasks',()=>{
    equal(planning.buildTodoClipboard(t,'completed',[clipboardGroups[1],clipboardGroups[3]],[],[],{},new Map()),'');
    equal(planning.buildTodoClipboard(t,'simple',[clipboardGroups[2]],[],[],{},new Map()),'');
  });
  await test('Detailed group uses the latest active task details while retaining completed history and ordering',()=>{
    const newer={...child,text:'Updated child',notes:'Updated notes',subtaskMovedTo:undefined};
    const out=planning.buildTodoClipboard(t,'detailed',[clipboardGroups[0]],[],[],{},new Map([[child.subtaskId,newer]]));
    assert(out.includes('Updated child')&&out.includes('Updated notes')&&out.includes('Completed - 12/16/2026')&&!out.includes('Deferred to '));
  });
  await test('Per-master clipboard delegates to exactly the full-list formatting rules for that master only',()=>{
    const group=clipboardGroups[0];
    for(const format of ['detailed','simple','completed']){
      const out=planning.formatMainTaskClipboard(t,format,group,new Map(),{});
      let expected=planning.buildTodoClipboard(t,format,[group],[],[],{},new Map());
      if(format==='detailed')expected=expected.replace('To-Do — '+t+'\n\n','');
      equal(out,expected);
      assert(!out.includes('Standalone complete')&&!out.includes('Only open'));
    }
    equal(planning.formatMainTaskClipboard(t,'completed',clipboardGroups[1],new Map(),{}),'');
    equal(planning.formatMainTaskClipboard(t,'simple',clipboardGroups[2],new Map(),{}),'');
    assert(planning.formatMainTaskClipboard(t,'detailed',group,new Map(),{}).includes('[Completed - 12/16/2026]'));
  });
  await test('Per-master Copy list UI supplies the same three formats and retains manual fallback',()=>{
    const control=extract('MainTaskCopyControl');
    for(const format of ["['detailed','Detailed']","['simple','Simple']","['completed','Completed']"])assert(control.includes(format));
    assert(control.includes('formatMainTaskClipboard(date,format,group,activeSubtasks,deferred)'));
    assert(control.includes('setManual(content)'));
  });
  const coverageNames=['coverageHistoryValue','coverageStatusOn','onScheduleOn','coverageQueueOn','coverageRoleOn','coverageShiftOn','coverageRosterForDepartment','recordCoverageHistory','coverageMinute','coverageClock','coverageAgentDay','coverageInShift','coverageAt','coverageQueueStats','coverageBoundaryGaps','getShiftFor','getAbsenceRecords','getAbsenceRecord','makeAbsentSet','belongsToDepartment','homeDepartmentFor'];
  const cov=new Function('api',"const {isPlannerDate}=api;const TECH_SUPPORT_ID='tech-support';"+coverageNames.map(extract).join('\n')+'\nreturn {'+coverageNames.join(',')+'};')(api);
  const ca={id:'a',name:'Agent A',status:'active',startDate:'2026-01-01',shiftStart:'07:00',shiftEnd:'15:30',employmentType:'full',queues:{programming:{active:true,date:'2026-01-02'}}};
  const cb={...ca,id:'b',name:'Agent B',shiftStart:'10:30',shiftEnd:'19:00'};
  const cd='2026-12-18',q=[{id:'programming',label:'Programming'}];
  const abs=(...records)=>({[cd]:records});
  const row=(agent,records=[],omit={})=>cov.coverageAgentDay(agent,cd,[ca,cb],abs(...records),omit);
  await test('Coverage uses scheduled and present intervals for late, early, full and temporary shifts',()=>{
    const a=row(ca,[{agentId:'a',kind:'late',time:'10:00'},{agentId:'a',kind:'early',time:'14:00'}]);
    equal(cov.coverageAt(a,540),{scheduled:true,present:false,available:false,lunch:false,training:false});
    assert(cov.coverageAt(a,600).available);assert(!cov.coverageAt(a,840).present);
    const full=row(ca,[{agentId:'a',kind:'full'}]);assert(cov.coverageAt(full,600).scheduled&&!cov.coverageAt(full,600).present);
    const change=row(ca,[{agentId:'a',kind:'shift',shiftStart:'09:00',shiftEnd:'17:30'},{agentId:'a',kind:'late',time:'10:00'}]);
    assert(!cov.coverageAt(change,480).scheduled&&cov.coverageAt(change,600).present);
    const off=row({...ca,employmentType:'part',ptPattern:{}},[{agentId:'a',kind:'late',time:'08:00'}]);
    assert(!cov.coverageAt(off,600).scheduled&&!cov.coverageAt(off,600).present);
  });
  await test('Shift swaps exchange effective shifts and boundaries without false opener or closer warnings',()=>{
    const records=[{agentId:'a',kind:'swap',swapWithId:'b'},{agentId:'b',kind:'swap',swapWithId:'a'}];
    const a=row(ca,records),b=row(cb,records);
    equal([a.baseS,a.baseE,b.baseS,b.baseE],[630,1140,420,930]);
    equal(cov.coverageBoundaryGaps([a,b]),{missingOpeners:[],missingClosers:[]});
    const late=row(ca,[{agentId:'a',kind:'late',time:'08:00'}]);
    equal(cov.coverageBoundaryGaps([late]).missingOpeners.map(x=>x.id),['a']);
    const early=row(cb,[{agentId:'b',kind:'early',time:'18:00'}]);
    equal(cov.coverageBoundaryGaps([early]).missingClosers.map(x=>x.id),['b']);
  });
  await test('Lunch and logged training subtract from availability, not present or scheduled headcount',()=>{
    const trained={...ca,extTraining:[{timeSessions:[{date:cd,start:'10:00',end:'10:35'},{date:cd,start:'10:15',end:'10:45'}]}]};
    const a=row(trained),b=row(cb);
    assert(cov.coverageAt(a,615).training&&!cov.coverageAt(a,615).available);
    assert(cov.coverageAt(a,660).lunch&&!cov.coverageAt(a,660).available);
    assert(cov.coverageAt(a,690).available);
    assert(cov.coverageAt(row(ca,[],{a:true}),660).available);
    const stat=cov.coverageQueueStats([a,b],q,cd,660)[0];
    equal([stat.base,stat.present,stat.available,stat.min,stat.pct],[2,2,1,1,50]);
    equal(cov.coverageQueueStats([a,b],q,cd,660,{programming:2})[0].min,2);
  });
  await test('Queue and roster history respect effective qualification, departure, reactivation, role and shift dates',()=>{
    const prior={...ca,homeDepartmentId:'tech-support'};
    const updated={...prior,status:'inactive',scheduledInactiveDate:null,queues:{programming:{active:false,date:null}},shiftStart:'08:00',specializedRole:'supervisor'};
    const old={...prior,scheduledInactiveDate:'2026-12-22'};
    assert(!cov.onScheduleOn(old,'2026-12-22'));
    const [after]=cov.recordCoverageHistory([old],[updated],'2026-12-23');
    assert(cov.onScheduleOn(after,'2026-12-21'));assert(!cov.onScheduleOn(after,'2026-12-22'));
    assert(cov.coverageQueueOn(after,'programming','2026-12-21'));assert(!cov.coverageQueueOn(after,'programming','2026-12-23'));
    equal(cov.coverageShiftOn(after,'2026-12-21').start,'07:00');equal(cov.coverageShiftOn(after,'2026-12-23').start,'08:00');
    equal(cov.coverageRoleOn(after,'2026-12-21').specializedRole,'');equal(cov.coverageRoleOn(after,'2026-12-23').specializedRole,'supervisor');
    const [reactivated]=cov.recordCoverageHistory([after],[{...after,status:'active',specializedRole:''}],'2026-12-28');
    assert(!cov.onScheduleOn(reactivated,'2026-12-24'));assert(cov.onScheduleOn(reactivated,'2026-12-28'));
    assert(!cov.coverageQueueOn(prior,'programming','2026-01-01'));
    const [newQualification]=cov.recordCoverageHistory([updated],[{...updated,queues:{programming:{active:true,date:'2026-12-21'}}}],'2026-12-23');
    assert(!cov.coverageQueueOn(newQualification,'programming','2026-12-20'));assert(cov.coverageQueueOn(newQualification,'programming','2026-12-21'));
  });
  await test('Department scope and historical role do not count specialized agents or cross-department staff',()=>{
    const deps=[{id:'tech-support'},{id:'org-dev'}];
    const a={...ca,homeDepartmentId:'tech-support'},b={...cb,homeDepartmentId:'org-dev'};
    const [moved]=cov.recordCoverageHistory([a],[{...a,homeDepartmentId:'org-dev'}],'2026-12-21');
    equal(cov.coverageRosterForDepartment([moved,b],cd,'tech-support',deps).map(x=>x.id),['a']);
    equal(cov.coverageRosterForDepartment([moved,b],'2026-12-21','tech-support',deps),[]);
    equal(cov.coverageRosterForDepartment([{...a,specializedRole:'supervisor'}],cd,'tech-support',deps),[]);
  });
  await test('Coverage views share time-aware helpers, report estimates and avoid redundant lunch updates',()=>{
    const panel=extract('CoverageAlertPanel'),grid=extract('CoverageGrid');
    assert(panel.includes('coverageAgentDay')&&panel.includes('coverageQueueStats'));
    assert(grid.includes('coverageAgentDay')&&grid.includes('coverageAt(m,sl).available'));
    assert(grid.includes('onQueueUpdate(old=>JSON.stringify(old)===JSON.stringify(next)?old:next)'));
    assert(grid.includes('setAbsenceModal({agent:a,date:iso})'));
    assert(source.includes('rosterForDate:coverageRoster'));
  });
  await test('Render Coverage panel and grid with fictional populated roster and mixed absences',()=>{
    const React={createElement:(type,props,...children)=>({type,props,children}),useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:()=>{},useMemo:fn=>fn()};
    const mockStore={getItem:key=>key==='dps-absences'?JSON.stringify(abs({agentId:'a',kind:'late',time:'10:00'})):null};
    const C=new Proxy({},{get:()=> '#123456'});
    const fn=new Function('cov','React','store','C','QUEUES','localISO','isPlannerDate',
      'const {useState,useEffect}=React;const MO="monospace",TEAM_COLORS={},snapshotButtonStyle={};const teamHex=()=>null,nz=(v,d)=>v??d,nid=()=>"mock",fmtTime=t=>t;const AbsenceModal=()=>null;'+
      'const {'+coverageNames.join(',')+'}=cov;'+extract('CoverageAlertPanel')+'\n'+extract('CoverageGrid')+'\nreturn {panel:CoverageAlertPanel,grid:CoverageGrid};'
    )(cov,React,mockStore,C,q,()=>cd,api.isPlannerDate);
    assert(fn.panel({agents:[ca,cb],date:cd,nowMin:750}));
    assert(fn.grid({agents:[ca,cb],date:cd}));
  });
  const tr = new Function('loadOutline',extract('trainingOutlineFor')+'\n'+extract('trainingQuizScore')+'\n'+extract('trainingGraduationMissing')+'\n'+extract('mergeTrainingMaterialFiles')+'\nreturn {trainingOutlineFor,trainingQuizScore,trainingGraduationMissing,mergeTrainingMaterialFiles};')(()=>[{id:'d1',isFinalQuiz:true},{id:'d2'}]);
  const validRatings = keys => Object.fromEntries(keys.split(' ').map(k=>[k,{rating:'good'}]));
  const trained={days:{d1:{completed:true},d2:{completed:true}},trainingDaysComplete:true,finalQuizCorrect:0,finalQuizTotal:10,mockCallsComplete:true,buddyCallsComplete:true,trainingEval:{dmpValues:validRatings('honestyIntegrity innovationInitiative responsiveness kindness fun profit teamworkDmp generosity appearance'),tswp:validRatings('resolutionMindset phoneEtiquette attitude initiative documentingCalls responseToCoaching attendance teamworkTswp')}};
  await test('Graduation requires actual completed classroom days, phase confirmations, configured final quiz and all ratings',()=>{
    equal(tr.trainingGraduationMissing(trained),[]);
    assert(tr.trainingGraduationMissing({...trained,days:{d2:{completed:true}}}).some(x=>x.includes('classroom day')));
    assert(tr.trainingGraduationMissing({...trained,trainingDaysComplete:false}).some(x=>x.includes('mark classroom')));
    assert(tr.trainingGraduationMissing({...trained,finalQuizTotal:0}).some(x=>x.includes('quiz')));
    assert(tr.trainingGraduationMissing({...trained,trainingEval:{dmpValues:{},tswp:{}}}).some(x=>x.includes('17 remaining')));
    assert(tr.trainingGraduationMissing({...trained,mockCallsComplete:false}).some(x=>x.includes('mock')));
    assert(tr.trainingGraduationMissing({...trained,buddyCallsComplete:false}).some(x=>x.includes('buddy')));
    equal(tr.trainingGraduationMissing({...trained,finalQuizTotal:null},[{id:'d1'},{id:'d2'}]),[]);
  });
  await test('Quiz scores reject blank, invalid, negative and impossible scores without rejecting zero',()=>{
    equal(tr.trainingQuizScore(0,10),0); equal(tr.trainingQuizScore('8','10'),80);
    for(const pair of [[null,10],['',10],[11,10],[-1,10],[1,0],['5x',10],[1,Infinity]]) equal(tr.trainingQuizScore(...pair),null);
  });
  await test('A graduated outline snapshot remains stable across current curriculum changes',()=>{
    const prior=[{id:'old',day:1,title:'Prior curriculum'}];
    equal(tr.trainingOutlineFor({trainingOutlineSnapshot:prior},[{id:'new'}]),prior);
    equal(tr.trainingOutlineFor({},[{id:'new'}]),[{id:'new'}]);
    assert(source.includes("pinTrainingOutline(h, 'legacy-current-outline')"));
    assert(source.includes("trainingOutlineCaptureSource: hire.trainingOutlineCaptureSource || 'graduation'"));
  });
  const ver = new Function('loadOutline','localISO','store','validateStoredValue','defaultStepOrder',
    constBlock('const dayIdForPosition =','/**\n * loadOutline')+'\n'+
    extract('trainingOutlineFor')+'\n'+extract('pinTrainingOutline')+'\n'+extract('loadOutlineVersions')+'\n'+extract('addOutlineVersion')+'\n'+extract('planArchiveOutline')+'\n'+extract('archiveAndStartOutline')+'\n'+extract('reuseOutlineDay')+'\nreturn {trainingOutlineFor,pinTrainingOutline,loadOutlineVersions,addOutlineVersion,planArchiveOutline,archiveAndStartOutline,reuseOutlineDay};')(
      ()=>[{id:'d1',day:1,title:'Current'}],()=>t,{getItem:()=>null},api.validateStoredValue,()=>[]);
  const oldOutline=[{id:'old',day:0,dayNo:0,title:'Old day',customSteps:[{id:'q1',label:'Quiz',isQuiz:true}],stepOrder:['q1']}];
  const freshOutline=[{id:'new',day:1,title:'New day',customSteps:[],stepOrder:[]}];
  await test('Trainee outline pinning deep copies the assigned definition, retains old scores and is idempotent',()=>{
    const h={id:'fictional',status:'trainee',days:{old:{completed:true,quizCorrect:8,quizTotal:10}}};
    const pinned=ver.pinTrainingOutline(h,'training-start',oldOutline,t);
    equal(pinned.trainingOutlineCapturedAt,t);equal(pinned.trainingOutlineCaptureSource,'training-start');
    equal(pinned.days,h.days);assert(pinned.days===h.days);
    assert(pinned.trainingOutlineSnapshot!==oldOutline&&pinned.trainingOutlineSnapshot[0].customSteps!==oldOutline[0].customSteps);
    equal(ver.trainingOutlineFor(pinned,freshOutline),oldOutline);
    assert(ver.pinTrainingOutline(pinned,'training-start',freshOutline,t)===pinned);
    const start=new Function('sanitizeAgent','pinTrainingOutline','defaultStepOrder',extract('pinTrainingStarts')+'\nreturn pinTrainingStarts;')(x=>x,ver.pinTrainingOutline,d=>(d.customSteps||[]).map(s=>s.id));
    const pre={id:'pre',status:'prehire',days:{}};
    equal(start([pre],[pre],freshOutline,t),[pre]);
    const [activated]=start([pre],[{...pre,status:'trainee'}],freshOutline,t);
    equal(activated.trainingOutlineSnapshot,freshOutline);equal(activated.trainingOutlineCaptureSource,'training-start');
    const preWithWork={...pre,days:{old:{completed:false,quizCorrect:5,quizTotal:8,notes:'Preserve',customSteps:[{id:'prep',label:'Prehire task',complete:true}],stepOrder:['prep']}}};
    const [activatedWithWork]=start([preWithWork],[{...preWithWork,status:'trainee'}],oldOutline,t);
    equal(activatedWithWork.days.old.quizCorrect,5);equal(activatedWithWork.days.old.notes,'Preserve');
    equal(activatedWithWork.days.old.customSteps.map(s=>[s.id,s.complete]),[['prep',true],['q1',false]]);
    const [unchanged]=start([pinned],[{...pinned,name:'Updated'}],freshOutline,t);equal(unchanged.trainingOutlineSnapshot,oldOutline);
    const [restored]=start([pinned],[{id:'fictional',status:'trainee',days:h.days}],freshOutline,t);equal(restored.trainingOutlineSnapshot,oldOutline);
    assert(source.includes('pinTrainingStarts(current,next,undefined,today)'));
  });
  await test('Assignment edits are explicit and classroom completion only requires configured final quizzes',()=>{
    const editor=extract('TrainingOutline');
    assert(editor.includes("trainingOutlineCaptureSource:'explicit-outline-push'"));
    assert(editor.includes("pinned && (agent.status !== 'trainee' || agent.trainingDaysComplete || agent.trainingEval?.signedOff)"));
    assert(editor.includes('This explicitly changes the assigned outline for this trainee only.'));
    assert(source.includes('outlineDays.some(td=>td.finalQuiz) && trainingQuizScore(hire.finalQuizCorrect,hire.finalQuizTotal) === null'));
  });
  await test('Named curriculum versions and templates are immutable, validated, and reusable with unique stable day IDs',()=>{
    const v=ver.addOutlineVersion([],'Cohort A','version',oldOutline,t,'v1');
    const next=ver.addOutlineVersion(v,'Future template','template',freshOutline,t,'v2');
    equal(next.length,2);equal(v.length,1);assert(v[0].outline!==oldOutline);
    const before=JSON.stringify(v);const copy=ver.reuseOutlineDay(freshOutline,v[0],'old');
    equal(copy.map(d=>[d.id,d.day]),[['new',1],['old',2]]);equal(copy[1].customSteps,oldOutline[0].customSteps);
    copy[1].customSteps[0].label='Changed draft';equal(JSON.stringify(v),before);
    for(const attempt of [()=>ver.addOutlineVersion(v,'cohort a','version',freshOutline,t,'v3'),()=>ver.reuseOutlineDay(oldOutline,v[0],'old'),()=>api.validateStoredValue('dps-training-outline-versions',JSON.stringify([{...v[0],savedDate:'not-a-date'}]))]){
      let rejected=false;try{attempt()}catch(e){rejected=true}assert(rejected);
    }
    equal(JSON.parse(api.validateStoredValue('dps-training-outline-versions',JSON.stringify(next))),next);
  });
  await test('Archiving starts a single blank day with no inherited curriculum, quiz identities or material IDs',()=>{
    const prior=ver.addOutlineVersion([],'Prior template','template',freshOutline,t,'v1');
    const hire=ver.pinTrainingOutline({id:'fictional',status:'trainee',days:{old:{quizCorrect:8,quizTotal:10},historic:{}}},'training-start',oldOutline,t);
    const before=JSON.stringify(hire);
    const plan=ver.planArchiveOutline(prior,'Previous syllabus',oldOutline,t,'v2','fresh',[hire]);
    equal(plan.versions.length,2);equal(plan.versions[1].kind,'version');equal(plan.versions[1].outline,oldOutline);
    equal(plan.outline,[{id:'fresh',day:1,title:'New Day',showHwToggle:false,showQuizToggle:false,hasReviewQuiz:false,isReviewDay:false,isFinalQuiz:false,customSteps:[],stepOrder:[]}]);
    equal(JSON.stringify(hire),before);equal(ver.trainingOutlineFor(hire,plan.outline),oldOutline);
    for(const day of ['old','new','historic']) {
      let rejected=false;try{ver.planArchiveOutline(prior,'Another',oldOutline,t,'v3',day,[hire])}catch(e){rejected=true}assert(rejected,'Reused a historic day ID');
    }
    let duplicate=false;try{ver.planArchiveOutline(prior,'prior template',oldOutline,t,'v3','fresh',[hire])}catch(e){duplicate=true}assert(duplicate);
  });
  await test('Archive durable save precedes blank current outline; pinned grades and backup survive reload',async()=>{
    const hire=ver.pinTrainingOutline({id:'fictional',name:'Sample Trainee',status:'trainee',days:{old:{quizCorrect:8,quizTotal:10}}},'training-start',oldOutline,t);
    const prior=JSON.stringify(oldOutline),roster=JSON.stringify([hire]);
    const a=await setup({'dps-training-outline':prior,'dps-agents':roster});
    const storage={getItem:k=>a.folder.get(k),setItem:(k,v)=>a.folder.set(k,v),removeItem:k=>a.folder.remove(k)};
    let phase=0;
    const plan=await ver.archiveAndStartOutline(storage,async()=>{
      phase++; const ok=await a.folder.flushNow();
      if(phase===1){equal(a.folder.get('dps-training-outline'),prior);assert(JSON.parse((await readBundleFrom(a.fs,'dps-training-outline-versions'))['dps-training-outline-versions'])[0].name==='Old curriculum');}
      return ok;
    },oldOutline,'Old curriculum',t,'v1','fresh',[hire]);
    equal(phase,2);equal(a.folder.get('dps-agents'),roster);
    equal(JSON.parse((await readBundleFrom(a.fs,'dps-training-outline'))['dps-training-outline']),plan.outline);
    const backup=await a.folder.writeBackup('manual'),map=a.folder.normalizeBackup(await a.folder.readBackup(backup));
    const b=await setup();await b.folder.applySnapshot(map,'replace');
    const reloaded=mockFolder(b.fs,b.settings,b.locks);await reloaded.folder.activate(b.fs.root);
    equal(JSON.parse(reloaded.folder.get('dps-training-outline')),plan.outline);
    equal(JSON.parse(reloaded.folder.get('dps-training-outline-versions')),plan.versions);equal(reloaded.folder.get('dps-agents'),roster);
  });
  await test('Archive cancellation by storage failure, invalid roster or duplicate name cannot replace current outline',async()=>{
    const k='dps-training-outline',vk='dps-training-outline-versions',prior=JSON.stringify(oldOutline);
    for(const mode of ['first-flush','second-flush','unpinned','duplicate','stale']) {
      const roster=mode==='unpinned'?[{id:'unassigned',status:'trainee',days:{}}]:[];
      const data=new Map([[k,mode==='stale'?JSON.stringify(freshOutline):prior],['dps-agents',JSON.stringify(roster)]]);
      if(mode==='duplicate') data.set(vk,JSON.stringify(ver.addOutlineVersion([],'Archive','version',oldOutline,t,'existing')));
      let writes=0,flushes=0,failed=false,original=data.get(k);
      try {await ver.archiveAndStartOutline({getItem:id=>data.get(id)??null,setItem:(id,v)=>{if(id===k)writes++;data.set(id,v)},removeItem:id=>data.delete(id)},
        async()=>{flushes++;return !(mode==='first-flush'&&flushes===1)&&!(mode==='second-flush'&&flushes===2);},oldOutline,'Archive',t,'v1','fresh',roster);
      } catch(e) {failed=true;}
      assert(failed,mode);equal(data.get(k),original,mode);
      equal(writes,mode==='second-flush'?2:0,mode);
      if(mode==='second-flush')equal(JSON.parse(data.get(vk))[0].outline,oldOutline);
    }
  });
  await test('Saved outline versions and pinned trainee data round-trip through private folder backup and restore',async()=>{
    const version=ver.addOutlineVersion([],'Fictional curriculum','template',oldOutline,t,'saved');
    const hire=ver.pinTrainingOutline({id:'fictional',name:'Sample Trainee',status:'trainee',days:{old:{quizCorrect:8,quizTotal:10}}},'training-start',oldOutline,t);
    const raw=JSON.stringify(version),roster=JSON.stringify([hire]);
    const a=await setup({'dps-training-outline-versions':raw,'dps-agents':roster});
    equal((await readBundleFrom(a.fs,'dps-training-outline-versions'))['dps-training-outline-versions'],raw);
    const snap=await a.folder.writeBackup('manual');const backed=await a.folder.readBackup(snap);
    const map=a.folder.normalizeBackup(backed);const b=await setup();await b.folder.applySnapshot(map,'replace');
    equal(b.folder.get('dps-training-outline-versions'),raw);equal(b.folder.get('dps-agents'),roster);
    const reloaded=mockFolder(b.fs,b.settings,b.locks);await reloaded.folder.activate(b.fs.root);
    equal(reloaded.folder.get('dps-training-outline-versions'),raw);equal(reloaded.folder.get('dps-agents'),roster);
  });
  const quizNames=['trainingQuizScore','trainingQuizKey','trainingOutlineQuizzes','trainingQuizEntries','trainingQuizEntry','trainingQuizRecency','recentTrainingQuizBenchmark','trainingQuizHistoryCatalog','loadQuizBenchmarkLimit'];
  const quizAPI=new Function('isPlannerDate','store',quizNames.map(extract).join('\n')+'\nreturn {'+quizNames.join(',')+'};')(api.isPlannerDate,{getItem:()=>null});
  const day7={id:'d_07',day:7,title:'Fictional distinct lesson 7',showQuizToggle:true};
  const day8={id:'d_08',day:8,title:'Fictional distinct lesson 8',showQuizToggle:true};
  const peer=(n,a,b)=>({id:'peer'+n,startDate:'2026-11-'+String(n).padStart(2,'0'),trainingOutlineSnapshot:[day7,day8],days:{d_07:{quizCorrect:a,quizTotal:100},d_08:{quizCorrect:b,quizTotal:100}}});
  await test('Recent benchmarks use 10 or 6 distinct earlier scored trainees per quiz, never missing scores or later cohorts',()=>{
    const peers=Array.from({length:12},(_,i)=>peer(i+1,(i+1)*5,100-(i+1)*5));
    peers.push({...peer(13,null,95),days:{d_07:{quizCorrect:110,quizTotal:100}}},{...peer(14,100,100),startDate:'2026-12-30'},
      {...peer(15,100,100),startDate:'2026-12-21'},{...peer(16,100,100),startDate:'not-a-date'},peers[0]);
    const subject={id:'current',startDate:'2026-12-21'};
    equal(quizAPI.loadQuizBenchmarkLimit(),10);
    equal(quizAPI.recentTrainingQuizBenchmark(peers,subject,'day:d_07',10),{avg:38,count:10,size:10});
    equal(quizAPI.recentTrainingQuizBenchmark(peers,subject,'day:d_07',6),{avg:48,count:6,size:6});
    equal(quizAPI.recentTrainingQuizBenchmark(peers,subject,'day:d_08',6),{avg:53,count:6,size:6});
    equal(quizAPI.recentTrainingQuizBenchmark(peers,subject,'step:does-not-exist',10),{avg:null,count:0,size:10});
    equal(quizAPI.recentTrainingQuizBenchmark(peers,{id:'unknown'},'day:d_07',10),{avg:null,count:0,size:10});
    for(const val of ['6','10'])equal(api.validateStoredValue('dps-quiz-benchmark-limit',val),val);
    let rejected=false;try{api.validateStoredValue('dps-quiz-benchmark-limit','100')}catch(e){rejected=true}assert(rejected);
  });
  await test('Merged Day 7 and Day 8 custom quiz steps retain independent histories without moving old scores',()=>{
    const merged={id:'d_merged',day:7,title:'Combined lesson',showQuizToggle:false,customSteps:[
      {id:'q7',label:'Former day 7 quiz',isQuiz:true,quizHistoryKey:'day:d_07'},
      {id:'q8',label:'Former day 8 quiz',isQuiz:true,quizHistoryKey:'day:d_08'}]};
    const current={id:'sample',startDate:'2026-12-21',trainingOutlineSnapshot:[merged],days:{d_merged:{customSteps:[
      {...merged.customSteps[0],quizCorrect:85,quizTotal:100},{...merged.customSteps[1],quizCorrect:65,quizTotal:100}]}}};
    const history=[peer(1,40,100),peer(2,60,80),{id:'legacy',startDate:'2026-11-03',days:{d_07:{quizCorrect:50,quizTotal:100},d_08:{quizCorrect:90,quizTotal:100}}}];
    const before=JSON.stringify([history,current]);
    const keys=quizAPI.trainingOutlineQuizzes([merged]);equal(keys.map(q=>q.key),['day:d_07','day:d_08']);
    equal(quizAPI.trainingQuizEntry(current,'day:d_07').pct,85);equal(quizAPI.trainingQuizEntry(current,'day:d_08').pct,65);
    equal(quizAPI.recentTrainingQuizBenchmark(history,current,keys[0].key,10).avg,50);
    equal(quizAPI.recentTrainingQuizBenchmark(history,current,keys[1].key,10).avg,90);
    equal(quizAPI.trainingQuizHistoryCatalog(history,[],[merged]).map(k=>k.key).sort(),['day:d_07','day:d_08']);
    const moved={...current,days:{...current.days,d_07:{quizCorrect:30,quizTotal:100}}};
    equal(quizAPI.trainingQuizEntry(moved,'day:d_07').pct,85,'Assigned score supersedes old orphan attempt for same trainee');
    const ambiguous={...moved,trainingOutlineSnapshot:[],days:{...moved.days,d_merged:{customSteps:[{...merged.customSteps[0],quizCorrect:85,quizTotal:100}]}}};
    equal(quizAPI.trainingQuizEntry(ambiguous,'day:d_07'),null,'Do not fabricate which duplicated score to use');
    equal(JSON.stringify([history,current]),before);
  });
  await test('Quiz editor blocks duplicated identities and all comparison paths use recent per-quiz benchmarks',()=>{
    assert(extract('TrainingOutline').includes('Two quizzes would share a history'));
    assert(extract('TrainingOutline').includes('Quiz history links'));
    assert(extract('QuizScoresPanel').includes('recentTrainingQuizBenchmark(agents,r.agent,key,limit)'));
    assert(source.includes('peerBenchmark(trainingQuizKey(quizDayDef(n))).avg'));
    assert(source.includes('peerBenchmark(quizKeyForStep(td.id,cs.id)).avg'));
    assert(source.includes("peerBenchmark('final').avg"));
  });
  const mock = new Function(extract('parseMockCallEmail') + '\n' +
    constBlock('const mockCallsDoneCount =', '/**\n * phaseLabel') +
    constBlock('const TICKET_SWITCH_DATE =', 'const PD =') +
    '\nreturn {parseMockCallEmail,mockCallIsGraded,mockCallsDoneCount,mockCallsGraded,mockResolutionStats,mockResolutionRateText,mockResolvedLabel,ticketName};')();
  const parseMock = lines => mock.parseMockCallEmail(lines.join('\n'));
  await test('Mock email import does not fabricate grades, resolution, or duration',()=>{
    const c=parseMock(['Date\t12/21/2026','Mock Call #\t28','HubSpot Case#\t12345678901','Did they resolve the call?\t']);
    equal([c.overallPerformance,c.wintouchQuality,c.resolved,c.duration],[null,null,null,null]);
    assert(!mock.mockCallIsGraded({...c,status:'logged'}));
    equal(mock.mockCallsDoneCount({mockCalls:[c,{status:'pending',overallPerformance:'good'}]}),0);
    for(const answer of ['- Unknown','- Not observed','- Good luck with training','- Not good']) {
      const x=parseMock(['Date\t12/21/2026','Did they resolve the call?\tNot observed',answer]);
      equal([x.overallPerformance,x.resolved],[null,null]);
    }
  });
  await test('Mock email parser accepts explicit ratings and both ticket wordings without changing historical labels',()=>{
    for(const [date,system,expected] of [['12/01/2026','Wintouch','Wintouch'],['12/02/2026','HubSpot','HubSpot']]) {
      for(const [label,grade] of [['Great Work','great'],['Good Work','good'],['Needs Work','needs-work']]) {
        const c=parseMock(['Date\t'+date,'Did they log a '+system+' Ticket?\tYes',system+' Case#\t12345678901','\t- '+label,'Did they resolve the call?\tNo','- '+label,'How long was the call?\t5-10 minutes']);
        equal([c.wintouchQuality,c.overallPerformance,c.resolved,c.duration,c.loggedWintouch,c.wintouchCaseNum],[grade,grade,false,'5-10','Yes','12345678901']);
        equal(mock.ticketName(c),expected); assert(mock.mockCallIsGraded({...c,status:'logged'}));
      }
    }
    const x=parseMock(['Date\t12/21/2026','Did they resolve the call?\tYes','What went well on the call?','- Great Work']);
    equal(x.overallPerformance,null); equal(x.resolved,true);
    const y=parseMock(['Date\t12/21/2026','Did they resolve the call?\tYes','How long was the call?\t5-10 minutes','- Good Work']);
    equal(y.overallPerformance,null);
  });
  await test('A graded but unobserved mock resolution is not a success or a failure in reports',()=>{
    const calls=[{overallPerformance:'great',resolved:true},{overallPerformance:'good',resolved:false},
      {overallPerformance:'good',resolved:null},{overallPerformance:null,resolved:true},{status:'pending',overallPerformance:'great',resolved:true}];
    const before=JSON.stringify(calls);
    equal(mock.mockCallsDoneCount({mockCalls:calls}),3);
    equal(mock.mockResolutionStats(calls),{resolved:1,observed:2,unobserved:1,pct:50});
    equal(mock.mockResolutionRateText(mock.mockResolutionStats(calls)),'50% (2 observed; 1 unrecorded)');
    equal(mock.mockResolutionRateText(mock.mockResolutionStats([calls[2]])),'not recorded');
    equal(mock.mockResolvedLabel(calls[2]),'Not recorded');equal(JSON.stringify(calls),before);
    assert(source.includes('mockResolutionRateText(mockResolutionStats(gradedCalls))'));
    assert(source.includes('mockResolutionRateText(resolution)'));
    assert(!source.includes("qualLabel(c.wintouchQuality || 'good')"));
  });
  await test('New manual mock calls are ungraded and auto-import only fills a pending slot, not a logged record',()=>{
    const callActions=constBlock('  const openCall = (call) => {','  }; // Buddy calls');
    for(const field of ['duration','resolved','wintouchQuality','overallPerformance']) assert(callActions.includes(field+': null'));
    assert(callActions.includes('overallPerformance: p.overallPerformance,'));
    assert(callActions.includes("c.status === 'pending' && String(c.scenarioNum) === String(p.scenarioNum)"));
    assert(!callActions.includes("p.overallPerformance || 'good'"));
  });
  const bank=new Function('let id=0;const nid=()=>"fixture-"+(++id);'+
    constBlock('const PERSONA_LIBRARY =','const loadPathways =')+
    constBlock('const MOCKBANK_FIELD_MAP =','/** Loads recurring task routines')+
    '\nreturn {parseMockCallBankText,STANDARD_PATHWAYS,routeForPathway,mergeStandardPathways};')();
  const scenario=(num,difficulty='Advanced',ticket='HubSpot')=>`## Mock Call #${num} - Fictional scenario ${num}\n**Difficulty:** ${difficulty}\n**Training Source Day(s):** 1\n**Panel / Product:** Fictional panel\n**Caller Persona:** P1\n### Opening Statement\n> Test opener\n### Fault Setup\nTest fault\n### Expected Solution / Acceptable Outcome\nTest solution\n### Evaluation Intent\nTest evaluation\n### ${ticket} Expectation\nTest notes\n### Technical Verification Status\nVerified\n`;
  await test('Markdown bank imports #28 as practice and #29/#30 as final write-offs, including legacy labels',()=>{
    const parsed=bank.parseMockCallBankText(scenario(28,'Write-Off','WinTouch')+scenario(29,'Write-Off')+scenario(30));
    equal(parsed.errors,[]);equal(parsed.scenarios.map(s=>[s.num,s.isWriteOff]),[[28,false],[29,true],[30,true]]);
    assert(parsed.warnings.some(w=>w.includes('Call #28')&&w.includes('Imported as practice')));
    equal(parsed.scenarios[0].winTouchExpectation,'Test notes');equal(parsed.scenarios[1].winTouchExpectation,'Test notes');
    equal(bank.parseMockCallBankText(scenario(28)).scenarios[0].isWriteOff,false);
    assert(bank.parseMockCallBankText(scenario(28)+scenario(28)).errors.some(e=>e.includes('Duplicate scenario number')));
  });
  await test('All nine standard pathways end #29 → #30, omit optional #28, and keep existing variant IDs',()=>{
    const routes=bank.STANDARD_PATHWAYS;equal(routes.length,9);
    equal([...new Set(routes.map(bank.routeForPathway))].sort(),['Route A','Route B','Route C','Route D','Route E','Route F','Route G','Route H','Route I']);
    for(const pw of routes){equal(pw.callIds.slice(-2),[29,30]);assert(!pw.callIds.includes(28));}
    const old=[{id:'keep',level:'Typical',variant:'B',callIds:[28,29,30],active:true}];
    const next=bank.mergeStandardPathways(old);equal(next.find(p=>p.id==='keep').callIds,routes.find(p=>p.level==='Typical'&&p.variant==='B').callIds);equal(old[0].callIds,[28,29,30]);
    const routeText='# Approved Pathway Variants\n'+routes.map(p=>'- **'+p.level+' '+p.variant+':** '+p.callIds.join(' → ')).join('\n');
    const parsed=bank.parseMockCallBankText(routeText);equal(parsed.errors,[]);equal(parsed.warnings,[]);equal(parsed.pathways.map(p=>p.callIds),routes.map(p=>p.callIds));
    assert(source.includes('cid === 29 || cid === 30 || (cid !== 28'));
  });
  await test('Training material merge preserves unselected attachments and updates matching full paths idempotently',()=>{
    const old=[{id:'keep',path:'Day 1/notes.pdf',size:1},{id:'update',path:'Day 1/quiz.docx',size:1}];
    const incoming=[{id:'new',path:'Day 1/quiz.docx',size:2},{id:'other',path:'Day 2/quiz.docx',size:3}];
    const merged=tr.mergeTrainingMaterialFiles(old,incoming);
    equal(merged.map(f=>[f.id,f.size]),[['keep',1],['update',2],['other',3]]);
    equal(tr.mergeTrainingMaterialFiles(merged,incoming),merged);equal(old[1].size,1);
  });
  await test('Training folder scan distinguishes same file names across days and refuses ambiguous outline numbers',async()=>{
    const start=source.indexOf('async function scanTrainingFolder('),end=source.indexOf('\n}',start)+2;
    const scan=new Function('loadOutline',source.slice(start,end)+'\nreturn scanTrainingFolder;')(()=>[{day:1},{day:2},{day:3},{day:3}]);
    const dir=children=>({kind:'directory',async *entries(){yield*children;}});
    const leaf={kind:'file'};
    const result=await scan(dir([['Day 1',dir([['quiz.pdf',leaf]])],['Day 2',dir([['quiz.pdf',leaf]])],['Day 3',dir([['quiz.pdf',leaf]])]]));
    equal(result.matched[1][0].path,'Day 1/quiz.pdf');equal(result.matched[2][0].path,'Day 2/quiz.pdf');
    assert(!result.matched[3]);assert(result.unmatched[0].includes('ambiguous'));
  });
  const stats = new Function('localISO',extract('statsTaskMetrics')+'\nreturn statsTaskMetrics;')(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));
  const statDay=(date,comp,total,carry=0)=>({d:date,comp,total,_comp:Array.from({length:comp},(_,i)=>({carried:i<carry})),_undo:Array.from({length:total-comp},(_,i)=>({carried:comp+i<carry}))});
  await test('Stats weighted completion does not count taskless days and carry rate is explicitly task appearances',()=>{
    const r=stats([statDay('2026-12-17',1,1,1),statDay('2026-12-18',0,0),statDay('2026-12-21',1,9,2)]);
    equal([r.avgPct,r.taskDays,r.totalComp,r.totalTasks,r.avgTasks,r.totalCarried,r.carryRate],[20,2,2,10,5,3,30]);
    equal(stats([statDay('2026-12-18',0,0)]).avgPct,null);
  });
  await test('Stats streaks allow empty weekends, reset on missing weekdays, and use exact 80% threshold',()=>{
    const r=stats([statDay('2026-12-18',4,5),statDay('2026-12-21',5,5),statDay('2026-12-23',5,5),statDay('2026-12-24',79,99)]);
    equal([r.bestStreak,r.curStreak],[2,0]);
  });
  await test('Snapshot shows a future deadline separately from the linked appointment, without duplicate same-day entries',()=>{
    const apply=new Function('isPlannerDate',extract('snapshotLinkedSchedule')+'\nreturn snapshotLinkedSchedule;')(api.isPlannerDate);
    const results=[],add=(date,entry)=>results.push([date,entry.kind]);
    const entry={date:'2026-12-21',kind:'Scheduled'};
    apply({item:{text:'task',dueDate:'2026-12-23'},scheduled:'2026-12-21'},entry,add);
    equal(results,[['2026-12-23','Due']]);equal(entry.kind,'Scheduled');
    results.length=0;apply({item:{text:'task',dueDate:'2026-12-21'},scheduled:'2026-12-21'},entry,add);
    equal(results,[]);equal(entry.kind,'Scheduled · Due');
    results.length=0;apply({item:{text:'task',dueDate:'2026-12-23'},scheduled:'2026-12-23',returnDate:'2026-12-23'},entry,add);
    equal(results,[['2026-12-23','Deferred · Due']]);
  });
  await test('Snapshot memoization follows selected date and shared current-day notifications remain available across tabs; Stats uses shared tag parsing',()=>{
    assert(source.includes('[storageReady,sd,agents,routines,ds]'));
    assert(source.includes('ds===TODAY?snapshotData:buildPlannerSnapshot(sd,agents,routines,loadOutline(),TODAY)'));
    assert(extract('StatsTab').includes('plannerTaskTag(t.text)'));
  });
  await test('Timer picker filters completed, archived and held projects/items but retains historical references and labels',()=>{
    const choices=new Function('isTaskId',extract('timerProjectChoices')+'\nreturn timerProjectChoices;')(api.isTaskId);
    const projects=[{id:'active',title:'Active',status:'active',items:[{id:'a',text:'Open'},{id:'b',text:'Complete',done:true},{id:'m',title:'Milestone',steps:[{id:'s',text:'Open step'},{id:'d',text:'Done step',done:true}]}]},{id:'old',title:'Old',status:'complete',items:[{id:'o',text:'Old task'}]},{id:'hold',title:'Held',status:'on-hold'},{id:'archive',title:'Archived',archived:true}];
    const rows=choices(projects,{dept:[{id:'dept',title:'Department project',status:'active'}]});
    equal(rows.filter(x=>!x.historical).map(x=>x.ref.projectItemId||x.ref.projectId),['active','a','m','s','dept']);
    assert(rows.some(x=>x.ref.projectItemId==='o'&&x.historical&&x.label==='Old / Old task'));
    equal(rows.find(x=>x.ref.projectItemId==='s').ref,{projectId:'active',projectItemId:'s',projectMilestoneId:'m'});
    assert(!source.includes("Starting lunch restores the planned lunch allowance"));
  });
  await test('Growth target defaults to 75 and preserves valid configured targets and unrelated records in backup validation',()=>{
    const target=new Function(extract('growthTarget')+'\nreturn growthTarget;')();
    equal([target({}),target({accountabilityTarget:85}),target({accountabilityTarget:101})],[75,85,75]);
    const sd={accountabilityTarget:75,['tasks-'+t]:[task('a','Wait',{waitingOn:{person:'Fictional reviewer',expected:t,followup:t},notes:'preserved'})]};
    api.validatePlannerSession({version:2,sd});equal(JSON.parse(JSON.stringify(sd)),sd);
    let rejected=false;try{api.validatePlannerSession({version:2,sd:{accountabilityTarget:101}})}catch(e){rejected=true;}assert(rejected);
  });
  await test('Snapshot schedule totals use unique paid minutes and reserve the planned lunch; overlaps are counted once',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayRecord','workdayScheduledLunch','growthScheduleMetrics'];
    const f=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+"const slotArr=x=>Array.isArray(x)?x:[x];const slotToMin=x=>{const [h,m]=x.split(':').map(Number);return 60*h+m};"+names.map(extract).join('\n')+'\nreturn {growthScheduleMetrics,workdayRecord,workdayAt};')();
    const day='2026-12-28',now=f.workdayAt(day,'08:00'),events=[{start:480,end:600},{start:540,end:660}];
    const normal=f.growthScheduleMetrics({},day,events,now);
    equal([normal.scheduled,normal.available,normal.conflicts],[180,300,1]);
    const record=f.workdayRecord({},day);record.plan.lunch=0;
    const skip=f.growthScheduleMetrics({['workday-'+day]:record},day,events,now);
    equal([skip.scheduled,skip.available,skip.conflicts],[180,360,1]);
  });
  await test('Waiting dependencies deduplicate linked task copies, exclude completed work and retain source IDs',()=>{
    const helpers=['growthWaiting','growthProjectItems','growthWaitingRows','todoOriginReference'];
    const rows=new Function('api',`const {isTaskId,isPlannerDate,plannerTaskLinkIndex,linkedPlannerTaskKeys,plannerTaskGroupsForDate}=api;const plannerTaskKey=(day,id)=>day+':'+String(id); `+helpers.map(extract).join('\n')+'\nreturn growthWaitingRows;')(api);
    const waitingOn={person:'Reviewer',followup:t,expected:t};
    const state={['tasks-'+p]:[task('a','Waiting',{waitingOn}),task('b','Complete',{waitingOn})],['done-'+p]:['b'],['tasks-'+t]:[task('c','Waiting copy',{waitingOn,carrySrcId:'a',carrySrcDate:p})]};
    const projects=[{id:'p',status:'active',title:'Project',items:[{id:'x',text:'Dependency',waitingOn},{id:'y',text:'Done',done:true,waitingOn}]}];
    const found=rows(state,projects,t);equal(found.length,2);assert(found.some(r=>r.record==='c'&&r.tab==='todo'));assert(found.some(r=>r.record==='p'&&r.tab==='projects'));assert(found.every(r=>r.followup===t));
    equal(state['tasks-'+p][0].waitingOn,waitingOn);
  });
  await test('v35.14.1 future deferral mutes waiting notifications and reactivates on arrival without changing history',()=>{
    const helpers=['growthWaiting','growthProjectItems','growthWaitingRows','todoOriginReference'];
    const rows=new Function('api',`const {isTaskId,isPlannerDate,plannerTaskLinkIndex,linkedPlannerTaskKeys,plannerTaskGroupsForDate}=api;const plannerTaskKey=(day,id)=>day+':'+String(id); `+helpers.map(extract).join('\n')+'\nreturn growthWaitingRows;')(api);
    const notices=new Function('isPlannerDate',`const payPeriodUpcoming=()=>({review:{status:'approved'}}),payPeriodAdd=()=>'',timerPendingDrafts=()=>[],timerDraftReady=()=>false;`+extract('growthNotifications')+'\nreturn growthNotifications;')(api.isPlannerDate);
    const old='2026-12-30',day='2026-12-31',today='2027-01-01',target='2027-01-05';
    const waitingOn={person:'Fictional supervisor',expected:day,followup:day,history:[{at:'2026-12-30T12:00:00Z',action:'start',person:'Fictional supervisor',expected:day,followup:day}]};
    const group={taskGroupId:'grp-fictional',subtaskId:'sub-fictional'};
    const state={['tasks-'+old]:[task('original','Fictional waiting',{...group,waitingOn})],['tasks-'+day]:[task('master','Fictional master',{taskGroupId:group.taskGroupId,isMainTask:true}),task('copy','Fictional waiting',{...group,waitingOn,carrySrcDate:old,carrySrcId:'original'}),task('separate','Separate',{waitingOn})],['deferred-'+day]:{copy:target}};
    const frozen=JSON.stringify(state),before=rows(state,[],today);
    assert(before.some(r=>r.record==='copy'&&r.deferredUntil===target));equal(before.filter(r=>r.text==='Fictional waiting').length,1);
    const alerts=notices(state,{pastDue:[]},before,today,0);
    equal(alerts.filter(r=>r.record==='copy'),[]);equal(alerts.filter(r=>r.record==='separate').length,2);
    const arrival=rows(state,[],target);assert(arrival.some(r=>r.record==='copy'&&!r.deferredUntil));
    equal(notices(state,{pastDue:[]},arrival,target,0).filter(r=>r.record==='copy').length,2);equal(JSON.stringify(state),frozen);
  });
  await test('v35.14.1 materialized future linked deferral, resolution and completion do not revive stale waits',()=>{
    const helpers=['growthWaiting','growthProjectItems','growthWaitingRows','todoOriginReference'];
    const rows=new Function('api',`const {isTaskId,isPlannerDate,plannerTaskLinkIndex,linkedPlannerTaskKeys,plannerTaskGroupsForDate}=api;const plannerTaskKey=(day,id)=>day+':'+String(id); `+helpers.map(extract).join('\n')+'\nreturn growthWaitingRows;')(api);
    const old='2026-12-31',today='2027-01-01',target='2027-01-05',waitingOn={person:'Reviewer',expected:old,followup:old};
    const source=task('s','Waiting',{waitingOn,subtaskMovedTo:target}),copy=task('c','Waiting',{waitingOn,deferSrcDate:old,deferSrcId:'s'});
    const state={['tasks-'+old]:[source],['tasks-'+target]:[copy]};
    equal(rows(state,[],today).map(r=>[r.record,r.deferredUntil]),[['c',target]]);
    equal(rows(state,[],target).map(r=>[r.record,r.deferredUntil??null]),[['c',null]]);
    equal(rows({...state,['tasks-'+target]:[{...copy,waitingOn:{...waitingOn,resolvedAt:'2027-01-05T12:00:00Z'}}]},[],target),[]);
    equal(rows({...state,['done-'+target]:['c']},[],target),[]);
    equal(rows({...state,['tasks-'+target]:[]},[],target),[]); // moved-only history never resurrects
    const linked={['tasks-'+old]:[task('s','Waiting',{waitingOn})],['tasks-'+target]:[{...copy,waitingOn:null}]};
    equal(rows(linked,[],target),[]); // newer resolved/cleared copy is authoritative
  });
  await test('v35.14.1 deferred rows expose waiting editor and compact timecard preserves fourteen day computation',()=>{
    assert(source.includes('!batch && !completed && moved && React.createElement(GrowthWaitingControl'));
    assert(source.includes('!batch && !completedSubtaskIds.has(item.subtaskId) && React.createElement(GrowthWaitingControl'));
    assert(source.includes("row.tab==='todo'&&!row.deferredUntil&&row.followup"));
    assert(source.includes("className:'dps-timecard-weeks'")&&source.includes("rows.slice(w*7,w*7+7).map"));
    assert(source.includes('dps-timecard-shell')&&source.includes('dps-notification-row button { min-width:0;'));
  });
  await test('Waiting follow-up history survives reschedule and resolution without creating tasks',()=>{
    const api2=new Function('isPlannerDate',extract('growthWaiting')+'\n'+extract('growthWaitingEvent')+'\nreturn {growthWaiting,growthWaitingEvent};')(api.isPlannerDate);
    let value=api2.growthWaitingEvent(null,{person:'Fictional reviewer',expected:t,followup:t},'start','2026-12-18T10:00:00Z');
    value=api2.growthWaitingEvent(value,{...value,followup:mon},'followup','2026-12-18T11:00:00Z','Checked in');
    equal(value.history.length,2);equal(value.history[1].note,'Checked in');equal(api2.growthWaiting(value).followup,mon);
    value=api2.growthWaitingEvent(value,value,'resolve','2026-12-18T12:00:00Z');equal(value.history.length,3);equal(api2.growthWaiting(JSON.parse(JSON.stringify(value))),null);
  });
  await test('Named deletion confirmation preserves cancellation and states scope',()=>{
    let prompt='';
    const confirm=new Function('window',extract('confirmPlannerDeletion')+'\nreturn confirmPlannerDeletion;')({confirm:message=>{prompt=message;return false;}});
    assert(confirm('milestone','Test project','Includes steps')===false);
    assert(prompt.includes('Test project')&&prompt.includes('Includes steps')&&prompt.includes('saved content'));
    assert(source.includes("if (!confirmPlannerDeletion('milestone',item.title")&&source.includes("if (onAudit) onAudit('deleted milestone'"));
  });
  await test('Archived department and personal cards share the same status color and Stats is not purple',()=>{
    assert(!source.includes('color: STATUS_COLOR[p.status],'));
    assert(source.includes("borderLeft: '3px solid ' + projectStatusColor(p)"));
    assert(source.includes("stats: { label: 'Stats', icon: '📊', step: null, color: C.bl }"));
  });
  await test('Priority explanation can identify multiple qualifying conditions',()=>{
    const reason=new Function(extract('snapshotPriorityReason')+'\nreturn snapshotPriorityReason;')();
    equal(reason({pinned:true,priority:'High',badge:'Past Due'}),'Pinned · Past Due · High priority');
    equal(reason({priority:'Medium',badge:'Due today'}),'Due today');
  });
  await test('Exact timer duplicates protect linked records and preserve notes and associations',()=>{
    const api=new Function(extract('timerDuplicatePairs')+extract('resolveTimerDuplicate')+'\nreturn {timerDuplicatePairs,resolveTimerDuplicate};')();
    const a={id:'manual',type:'Live',startTime:'14:38',endTime:'16:19',duration:101,notes:'fictional manual',projectId:'p'};
    const b={id:'linked',type:'Special',startTime:'14:38',endTime:'16:19',duration:101,source:'dept',notes:'fictional linked',trainingLinkOnly:true};
    const rows=[a,b],pair=api.timerDuplicatePairs(rows)[0];assert(pair);
    const merged=api.resolveTimerDuplicate(rows,pair.signature,'merge').rows;
    equal(merged.length,1);equal(merged[0].id,'linked');assert(merged[0].trainingLinkOnly);equal(merged[0].projectId,'p');equal(merged[0].notes,'fictional linked\n\nfictional manual');equal(rows.length,2);
    const dismissed=api.resolveTimerDuplicate(rows,pair.signature,'keep-both').rows;equal(dismissed.length,2);equal(api.timerDuplicatePairs(dismissed),[]);
    assert(api.timerDuplicatePairs(dismissed.map(r=>({...r,startTime:'14:39'}))).length===1);
    equal(api.timerDuplicatePairs([a,{...b,source:undefined}]),[]);
    const two=[{...a,source:'dept'},b];assert(api.resolveTimerDuplicate(two,api.timerDuplicatePairs(two)[0].signature,'merge').error);
    const conflicts=[a,{...b,projectId:'different'}];assert(api.resolveTimerDuplicate(conflicts,api.timerDuplicatePairs(conflicts)[0].signature,'merge').error);
  });
  await test('Concurrent working time excludes same-category duplicates and Away',()=>{
    const summarize=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+extract('timerRangeSummary')+'\nreturn timerRangeSummary;')();
    const result=summarize({['timerLogs-'+t]:[{type:'A',startTime:'08:00',duration:60},{type:'A',startTime:'08:00',duration:60},{type:'B',startTime:'08:15',duration:30},{type:'Away',startTime:'08:20',duration:10}]},[],t,t);
    equal(result.work,50);equal(result.concurrent,20);equal(result.away,10);
  });
  await test('Observation history includes inactive roster entries and replies with search filters',()=>{
    const history=new Function(extract('observationHistory')+'\nreturn observationHistory;')();
    const agents=[{id:'a',name:'Fictional A',status:'inactive',notes:[{id:'1',date:'2026-12-17',tag:'positive',body:'older'},{id:'2',date:'2026-12-18',tag:'coaching',body:'newer',parentId:'1'}]}];
    equal(history(agents,'','','','','').map(x=>x.note.id),['2','1']);
    equal(history(agents,'a','2026-12-18','','coaching','newer').map(x=>x.note.id),['2']);
  });
  await test('EOD variants are readable, omit zero timers, and export only aggregate statistics',()=>{
    const build=new Function('const fmtMs=x=>String(x/60000)+"m";'+extract('buildEodReport')+extract('buildStatsExport')+'\nreturn {buildEodReport,buildStatsExport};')();
    const input={date:t,platform:'email',completed:[{text:'Fictional private task',priority:'High'}],undone:[{text:'Other fictional task',priority:'Low'}],deferredCount:2,timers:[['Live',60000,'live'],['Unused',0,'unused']],metrics:{work:1,away:0}};
    const plain=build.buildEodReport({...input,style:'plain'}),structured=build.buildEodReport({...input,style:'structured'}),minimal=build.buildEodReport({...input,style:'minimal'});
    assert(plain.includes('Fictional private task')&&structured.includes('High')&&!minimal.includes('Fictional private task'));assert(!plain.includes('Unused'));assert(minimal.length<plain.length);
    const report=build.buildStatsExport({days:[{d:t,comp:1,total:2,_comp:input.completed,_undo:input.undone}],series:[],intervals:{covered:0,daily:{}},taskMetrics:{totalComp:1,totalTasks:2,totalCarried:1},highDone:1,highTotal:1,rangeLabel:'Selected'});
    assert(report.includes('Unavailable')&&report.includes('1/2')&&!report.includes('Fictional private task')&&!report.includes('Other fictional task'));
  });
  await test('Workday Clock starts on first work activity, stops all timers for lunch, and leaves them stopped',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayTime','workdayRecord','workdayStatus','workdayValidate','workdayIntervals','workdayScheduledLunch','workdayReconcile','workdayNonworking','workdayNextWorking','clearExpiredWorkdays','workdayLunchOverride','workdayAction','workdayToggleActivity','workdayGuidedStart','workdayCorrectionConflicts','workdayGuidedSave','completeReviewTasks','finishMatchingReviews','setPlannerDone','plannerTasksForDate','plannerTimerIsRunning','clearExpiredPlannerTimers','plannerTimerElapsed','timerWriteConfirmed','togglePlannerTimer'];
    const clock=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+"const slotArr=x=>Array.isArray(x)?x:[x];const slotToMin=x=>{const [h,m]=x.split(':').map(Number);return 60*h+m};"+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    const day='2026-12-28',at=time=>clock.workdayAt(day,time),a={id:'a',key:'a',logType:'A',role:'live'},b={id:'b',key:'b',logType:'B',role:'development'},defs=[a,b];
    let st=clock.workdayToggleActivity({},day,a,at('08:00'),'a',defs).state;
    equal(clock.workdayStatus(st['workday-'+day]),'working');
    st=clock.workdayToggleActivity(st,day,b,at('09:00'),'b',defs).state;
    st=clock.workdayAction(st,day,'lunch-start',at('12:00'),defs,'l');
    assert(!st['aRun-'+day]&&!st['bRun-'+day]);equal(clock.workdayStatus(st['workday-'+day]),'lunch');
    equal(clock.workdayToggleActivity(st,day,a,at('12:15'),'blocked',defs).state,st);
    const guided=clock.workdayGuidedStart(st,day,a,at('12:15'),'guided',defs,{projectId:'fictional'},'lunch');
    assert(!guided.error);equal(clock.workdayStatus(guided.state['workday-'+day]),'working');equal(guided.state['aStart-'+day],at('12:15'));equal(guided.state['workday-'+day].punches.at(-1).at,at('12:15'));
    equal(guided.state['aAssociation-'+day],{projectId:'fictional'});equal(clock.workdayGuidedStart(guided.state,day,a,at('12:15'),'repeat',defs,null,'lunch').state,guided.state);
    equal(clock.workdayGuidedStart(st,day,{...a,retiredDate:day},at('12:15'),'retired',[],null,'lunch').state,st);
    const unchangedRunning={...guided.state['workday-'+day],plan:{...guided.state['workday-'+day].plan,end:'17:30'}};
    const reviewId='review-workday-'+day,reviewKey='tasks-'+day;
    const pending={...guided.state,[reviewKey]:[{id:reviewId,text:'Review'}]};
    const reviewed=clock.workdayGuidedSave(pending,day,unchangedRunning,at('12:30'),defs,JSON.stringify(pending['workday-'+day]),[]);
    equal(reviewed.state[reviewKey][0].completedAt,new Date(at('12:30')).toISOString());
    const safe=clock.workdayGuidedSave(guided.state,day,unchangedRunning,at('12:30'),defs,JSON.stringify(guided.state['workday-'+day]),[]);
    assert(!safe.error);assert(safe.state['aRun-'+day]);equal(safe.state['aStart-'+day],at('12:15'));equal(safe.state['aAssociation-'+day],{projectId:'fictional'});
    const base=JSON.stringify(guided.state['workday-'+day]),candidate={...guided.state['workday-'+day],punches:[...guided.state['workday-'+day].punches,{type:'out',at:at('12:30')}]};
    equal(clock.workdayGuidedSave(guided.state,day,candidate,at('12:30'),defs,base,[]).state,guided.state);
    equal(clock.workdayGuidedSave(guided.state,day,candidate,at('12:30'),defs,'stale',['a']).state,guided.state);
    equal(clock.workdayGuidedSave(guided.state,day,{...candidate,punches:[{type:'out',at:at('12:30')}]},at('12:30'),defs,base,['a']).state,guided.state);
    const corrected=clock.workdayGuidedSave(guided.state,day,candidate,at('12:30'),defs,base,['a'],'correction');
    assert(!corrected.error);assert(!corrected.state['aRun-'+day]);equal(clock.workdayStatus(corrected.state['workday-'+day]),'off');equal(corrected.state['timerLogs-'+day].length,guided.state['timerLogs-'+day].length+1);
    equal(clock.workdayGuidedSave(corrected.state,day,candidate,at('12:30'),defs,base,['a']).state,corrected.state);
    st=clock.workdayAction(st,day,'lunch-end',at('13:00'),defs,'e');assert(!st['aRun-'+day]&&!st['bRun-'+day]);
    st=clock.workdayToggleActivity(st,day,a,at('14:00'),'c',defs).state;
    st=clock.workdayAction(st,day,'out',at('17:00'),defs,'o');
    let r=clock.workdayReconcile(st,defs,day,at('17:00'));equal([r.net,r.lunch,r.work,r.untracked,r.concurrent],[480,60,420,60,180]);
    equal(clock.workdayValidate(st['workday-'+day],day,at('17:00')),'');
    st=clock.workdayAction(st,day,'in',at('18:00'),defs,'split');st=clock.workdayAction(st,day,'out',at('19:00'),defs,'split-end');
    const away={id:'away',key:'away',role:'away',logType:'Away'};
    equal(clock.workdayToggleActivity(st,day,away,at('19:01'),'off-away',[...defs,away]).state,st);
    let working=clock.workdayAction(st,day,'in',at('19:02'),defs,'in');
    working=clock.workdayToggleActivity(working,day,away,at('19:03'),'away',[...defs,away]).state;
    working=clock.workdayAction(working,day,'out',at('19:04'),[...defs,away],'out');
    assert(!working['awayRun-'+day]);equal(working['timerLogs-'+day].at(-1).endedAt,at('19:04'));
    r=clock.workdayReconcile(st,defs,day,at('19:00'));equal([r.net,r.overtime,r.untracked],[540,60,120]);
  });
  await test('Workday reconciliation excludes recorded lunch and avoids duplicate counting; confirmed full-day PTO is usage only',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayRecord','workdayStatus','workdayIntervals','workdayScheduledLunch','workdayReconcile','workdayNonworking','plannerTimerIsRunning','plannerTimerElapsed'];
    const c=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+"const slotArr=x=>Array.isArray(x)?x:[x];const slotToMin=x=>{const [h,m]=x.split(':').map(Number);return 60*h+m};"+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    const day='2026-12-28',at=t=>c.workdayAt(day,t),key='workday-'+day;
    let record=c.workdayRecord({},day);
    record={...record,punches:[{type:'in',at:at('08:00')},{type:'lunch-start',at:at('12:15')},{type:'lunch-end',at:at('13:15')},{type:'out',at:at('17:00')}]};
    const st={[key]:record,['timerLogs-'+day]:[{type:'Work',startTime:'08:00',duration:240},{type:'Work',startTime:'08:00',duration:240},{type:'Away',startTime:'12:15',duration:60}]};
    const r=c.workdayReconcile(st,[],day,at('17:00'));equal([r.net,r.work,r.away,r.lunch,r.untracked],[480,240,0,60,240]);
    equal(Object.values(r.categoryMinutes).reduce((a,b)=>a+b,0),r.net);
    const pto={...c.workdayRecord({},day),leave:[{kind:'pto',label:'PTO',start:'08:00',end:'17:00',confirmed:true,id:'pto'}]};
    const leave=c.workdayReconcile({[key]:pto},[],day,at('17:00'));equal([leave.expected,leave.net,leave.leaveTotals.pto],[0,0,480]);assert(c.workdayNonworking({[key]:pto},day));
    assert(c.workdayReconcile({},[],day,at('17:00'))===null);
  });
  await test('Clock hard-stops at midnight and schedules one review on the next working day',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayRecord','workdayStatus','workdayNonworking','workdayNextWorking','clearExpiredWorkdays'];
    const c=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    const day='2026-12-25',key='workday-'+day,at=t=>c.workdayAt(day,t);
    const record={...c.workdayRecord({},day),punches:[{type:'in',at:at('23:00')}]};
    const next=c.clearExpiredWorkdays({[key]:record},at('24:00')+1000);assert(next[key].needsReview);equal(next[key].punches.at(-1),{type:'out',at:at('24:00')});assert(next['tasks-2026-12-28'].some(t=>t.id==='review-workday-'+day));equal(c.clearExpiredWorkdays(next,at('24:00')+1000),next);
  });
  await test('Task streaks skip configured leave days without counting them as productive days',()=>{
    const calculate=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('statsTaskMetrics')+'\nreturn statsTaskMetrics;')();
    const days=[{d:'2026-12-21',total:1,comp:1,_comp:[{}],_undo:[]},{d:'2026-12-23',total:1,comp:1,_comp:[{}],_undo:[]}];
    equal(calculate(days,['2026-12-22']).bestStreak,2);
    equal(calculate(days).bestStreak,1);
  });
  await test('Workday backup validation preserves records and rejects overlapping leave or invalid punch sequence',()=>{
    const day='2026-12-28',record={version:1,plan:{start:'08:00',end:'17:00',lunch:60,working:true},punches:[{type:'in',at:100},{type:'out',at:200}],leave:[]};
    const value={version:2,sd:{['workday-'+day]:record},sums:{},summaryIndex:[]};
    equal(api.validatePlannerSession(value),value);
    for(const bad of [{...record,punches:[{type:'out',at:100}]},{...record,leave:[{id:'a',kind:'pto',label:'PTO',start:'08:00',end:'11:00',confirmed:false},{id:'b',kind:'sick',label:'Sick',start:'10:00',end:'12:00',confirmed:false}]}]){
      let rejected=false;try{api.validatePlannerSession({...value,sd:{['workday-'+day]:bad}});}catch{rejected=true;}assert(rejected);
    }
  });
  await test('Bulk historical entry is atomic, preserves exact punches, and guards split shifts and leave',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayTime','workdayRecord','workdayValidate','workdayQuickFields','workdayQuickRecord','workdayLunchOverride','workdayCanonicalRecord','workdayBatchDates','workdayBatchRows','workdayBatchConflict','workdayBatchResolve','workdayBatchPlan','workdayBatchPaste'];
    const c=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    const day='2026-12-17',other='2026-12-18',now=c.workdayAt('2026-12-28','17:00'),at=t=>c.workdayAt(day,t),key='workday-'+day;
    const original={...c.workdayRecord({},day),punches:[{type:'in',at:at('08:00')+12000,source:'original'},{type:'out',at:at('17:00')+30000}],extra:'preserve'};
    const st={[key]:original};let rows=c.workdayBatchRows(st,[day,other]);
    rows[0]={...rows[0],selected:true,fields:['08:00','12:00','13:00','17:00']};
    rows[1]={...rows[1],selected:true,fields:['08:00','12:00','','17:00']};
    let p=c.workdayBatchPlan(st,rows,now);equal(p.errors.length,1);equal(p.replacements,[day]);
    equal(p.records[day].punches[0],original.punches[0]);equal(p.records[day].punches.at(-1),original.punches[1]);equal(p.records[day].extra,'preserve');equal(st[key],original);
    rows[1].fields[2]='13:00';p=c.workdayBatchPlan(st,rows,now);equal(p.errors,[]);equal(Object.keys(p.records),[day,other]);
    const split={...original,punches:[...original.punches,{type:'in',at:at('18:00')},{type:'out',at:at('19:00')}]};
    assert(c.workdayBatchRows({[key]:split},[day])[0].locked);
    const leave={...c.workdayRecord({},other),leave:[{id:'x',kind:'pto',label:'PTO',start:'08:00',end:'17:00',confirmed:true}]};
    assert(c.workdayBatchRows({['workday-'+other]:leave},[other])[0].locked);
    const stale=c.workdayBatchPlan({[key]:split},rows,now);assert(stale.errors.length);
    const changed={...original,punches:[{type:'in',at:at('09:00')},{type:'out',at:at('17:00')}]},latest={[key]:changed};
    const conflict=c.workdayBatchConflict(latest,rows[0]);assert(conflict.canKeep);
    assert(c.workdayBatchResolve(latest,rows[0],'stale','keep')===rows[0]);
    const keep=c.workdayBatchResolve(latest,rows[0],conflict.current.base,'keep');equal(keep.fields,rows[0].fields);assert(keep.selected);
    assert(!c.workdayBatchPlan(latest,[keep,rows[1]],now).errors.length);
    const refresh=c.workdayBatchResolve(latest,rows[0],conflict.current.base,'refresh');assert(!refresh.selected);equal(refresh.fields[0],'09:00');
    const locked=c.workdayBatchConflict({[key]:split},rows[0]);assert(!locked.canKeep);
    assert(c.workdayBatchResolve({[key]:split},rows[0],locked.current.base,'keep')===rows[0]);
    const paste=c.workdayBatchPaste('Date\tIn\tLunch out\tLunch in\tOut\n12/18/2026\t8:00 AM\t12:00 PM\t1:00 PM\t5:00 PM',rows);equal(paste.errors,[]);equal(paste.rows[1].fields,['08:00','12:00','13:00','17:00']);
    assert(c.workdayBatchPaste('1999-01-01\t08:00\t12:00\t13:00\t17:00',rows).errors.length);
    equal(c.workdayBatchDates(day,other,'2026-12-28'),[day,other]);equal(c.workdayBatchDates(day,'2026-12-28','2026-12-28'),[]);
    let leaveRows=c.workdayBatchRows({},[other]);leaveRows[0]={...leaveRows[0],selected:true,kind:'pto'};p=c.workdayBatchPlan({},leaveRows,now);equal(p.errors,[]);assert(p.records[other].leave[0].confirmed);
    rows[0].kind='holiday';assert(c.workdayBatchPlan(st,rows,now).errors.length);
  });
  await test('Flexible workday time entry canonicalizes safely and preserves unchanged exact punches',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayTime','workdayRecord','workdayValidate','workdayQuickFields','workdayQuickRecord','workdayLunchOverride','workdayCanonicalRecord','workdayBatchRows','workdayBatchPlan','workdayBatchPaste'];
    const c=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    equal(['8:01am','8:01 AM','8:01','12:00 am','12:00PM','5:04pm','17:04','24:00','24:01','13:02 PM','8:60','foo'].map(c.workdayNormalizeTime),['08:01','08:01','08:01','00:00','12:00','17:04','17:04','24:00',null,null,null,null]);
    const date='2026-12-17',now=c.workdayAt('2026-12-28','17:00'),r={...c.workdayRecord({},date),punches:[{type:'in',at:c.workdayAt(date,'08:01')+12000,source:'original'},{type:'out',at:c.workdayAt(date,'17:04')+30000}]};
    const next=c.workdayQuickRecord(r,date,['8:01am','12:00pm','1:00pm','5:04pm']);equal(next.punches[0],r.punches[0]);equal(next.punches.at(-1),r.punches[1]);equal(c.workdayValidate(next,date,now),'');
    const rows=c.workdayBatchRows({},[date]);rows[0]={...rows[0],selected:true,fields:['8:01am','12:00pm','1:00pm','5:04pm']};assert(!c.workdayBatchPlan({},rows,now).errors.length);rows[0].fields[1]='bad';assert(c.workdayBatchPlan({},rows,now).errors.length);
  });
  await test('Biweekly pay period dates, overrides, review totals and deduplicated approval reminders',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayTime','workdayRecord','workdayStatus','workdayIntervals','workdayScheduledLunch','workdayReconcile','workdayNonworking','workdayNextWorking','plannerTimerIsRunning','plannerTimerElapsed','payPeriodAdd','payPeriodStart','payPeriodInfo','payPeriodSummary','workdayValidate','workdayOutsideDetails','workdayOutsideSignature','payPeriodStatusError','workdayTrimOutside','completeReviewTasks','finishMatchingReviews','setPlannerDone','plannerTasksForDate','payPeriodReminderTasks','payPeriodUpcoming'];
    const c=new Function(constBlock('const localISO =','/**\n * snapToWeekday')+extract('isPlannerDate')+"const slotArr=x=>Array.isArray(x)?x:[x];const slotToMin=x=>{const [h,m]=x.split(':').map(Number);return 60*h+m};"+names.map(extract).join('\n')+'\nreturn {'+names.join(',')+'};')();
    const now=c.workdayAt('2026-12-31','10:00'),p=c.payPeriodInfo({},'2026-12-28',now);
    equal([p.start,p.end,p.approval,p.time,p.due,p.deadlineTime,p.payday],['2026-12-20','2027-01-02','2027-01-01','17:00','2027-01-04','09:00','2027-01-08']);equal(c.payPeriodStart('2026-12-19'),'2026-12-06');equal(c.payPeriodStart('2027-01-03'),'2027-01-03');
    const date='2026-12-21',r={...c.workdayRecord({},date),punches:[{type:'in',at:c.workdayAt(date,'08:00')},{type:'lunch-start',at:c.workdayAt(date,'12:00')},{type:'lunch-end',at:c.workdayAt(date,'13:00')},{type:'out',at:c.workdayAt(date,'17:00')}]},st={['workday-'+date]:r};
    const summary=c.payPeriodSummary(st,[],date,now);equal(summary.rows.length,14);equal(summary.total.net,480);equal(summary.weeks[0].net,480);equal(summary.weeks[1].net,0);assert(summary.rows.some(row=>row.issues.includes('Missing punches')));
    assert(c.payPeriodStatusError(summary).includes('Missing punches'));
    // Synthetic fully recorded period including exact sub-minute discrepancies.
    const all={};for(let i=0;i<14;i++){const d=c.payPeriodAdd(p.start,i),r=c.workdayRecord({},d);all['workday-'+d]={...r,plan:{...r.plan,working:false}};}
    const day='2026-12-30',key='workday-'+day,logKey='timerLogs-'+day,at=t=>c.workdayAt(day,t);
    all[key]={...c.workdayRecord({},day),punches:[{type:'in',at:at('08:00')},{type:'out',at:at('17:00')}]};
    const row={id:'exact',type:'Away',timerId:'away',startedAt:at('16:55'),endedAt:at('17:00')+41000,elapsedMs:341000,startTime:'16:55',endTime:'17:00',duration:6};
    all[logKey]=[row];
    const checked=c.payPeriodSummary(all,[],day,now),review=checked.rows.find(r=>r.date===day);
    equal(review.details[0].ms,41000);assert(review.details[0].away);assert(c.payPeriodStatusError(checked).includes('acknowledge'));
    const ack={...all,['payperiod-'+p.start]:{status:'pending',timerAcknowledgments:{[day]:{signature:review.signature,at:now}}}};
    const ackSummary=c.payPeriodSummary(ack,[],day,now);equal(c.payPeriodStatusError(ackSummary),'');assert(ackSummary.rows.find(r=>r.date===day).acknowledged);equal(ack[logKey],[row]);equal(ack[key],all[key]);
    equal(api.validatePlannerSession({version:2,sd:ack,sums:{}}).sd,ack);
    const changed={...ack,[key]:{...all[key],punches:[all[key].punches[0],{type:'out',at:at('17:00')+1000}]}};
    assert(c.payPeriodStatusError(c.payPeriodSummary(changed,[],day,now)).includes('acknowledge'));
    const trimmed=c.workdayTrimOutside(all,[],day,row.id,JSON.stringify(review.details[0]),now);
    assert(!trimmed.error);equal(trimmed.state[logKey][0].elapsedMs,300000);equal(trimmed.state[logKey][0].punchTrimHistory[0].elapsedMs,341000);equal(trimmed.state[key],all[key]);equal(c.payPeriodSummary(trimmed.state,[],day,now).rows.find(r=>r.date===day).m.outside,0);
    assert(c.workdayTrimOutside(changed,[],day,row.id,JSON.stringify(review.details[0]),now).error);
    const linked={...all,[logKey]:[{...row,source:'dept'}]};assert(!c.workdayOutsideDetails(linked,[],day,now)[0].trim);
    const legacy={...all,[logKey]:[{id:'old',type:'Away',startTime:'16:55',duration:6}]};assert(!c.workdayOutsideDetails(legacy,[],day,now)[0].trim);
    const outsideOnly={...all,[logKey]:[{...row,startedAt:at('17:01'),endedAt:at('17:02'),elapsedMs:60000}]};assert(!c.workdayOutsideDetails(outsideOnly,[],day,now)[0].trim);
    const open={...ack,[key]:{...all[key],punches:[all[key].punches[0]]}};assert(c.payPeriodStatusError(c.payPeriodSummary(open,[],day,now)).includes('Open shift'));
    const generated=c.payPeriodReminderTasks(st,now),id='review-timecard-2026-12-20',task=generated['tasks-2026-12-31'].find(t=>t.id===id);assert(task);equal(c.payPeriodReminderTasks(generated,now),generated);
    const approved=c.payPeriodReminderTasks({...generated,'payperiod-2026-12-20':{status:'approved',statusAt:now}},now);assert(approved['done-2026-12-31'].includes(id));equal(approved['workday-'+date],r);
    equal(approved['tasks-2026-12-31'].find(t=>t.id===id).completedAt,new Date(now).toISOString());
    equal(c.payPeriodReminderTasks(approved,now+1000),approved);
    const exception={'payperiod-2026-12-20':{status:'submitted',targetDate:'2026-12-31',targetTime:'16:30',deadlineDate:'2027-01-04',deadlineTime:'09:00',payday:'2027-01-07'}};
    equal(c.payPeriodInfo(exception,date,now).payday,'2027-01-07');equal(c.payPeriodInfo(exception,date,c.workdayAt('2027-01-04','10:00')).display,'Overdue');equal(c.payPeriodInfo(exception,date,now).status,'submitted');
    const sess={version:2,sd:{...st,...exception},sums:{},summaryIndex:[]};equal(api.validatePlannerSession(sess),sess);
    let rejected=false;try{api.validatePlannerSession({...sess,sd:{'payperiod-2026-12-21':{status:'approved'}}});}catch{rejected=true;}assert(rejected);
  });
  await test('Stats overview keeps actual, legacy and mixed scopes distinct without changing aggregates',()=>{
    const model=new Function(extract('statsOverviewModel')+'\nreturn statsOverviewModel;')();
    const t={taskDays:2,totalComp:9,totalTasks:12,totalCarried:3,avgPct:75,avgTasks:6,bestStreak:1,curStreak:0,carryRate:25};
    const ints={covered:3,clockDays:2,estimatedDays:1,expected:960,net:961,lunch:125,overtime:7,clockTracked:601,clockUntracked:300,clockAway:60,work:811,away:90,concurrent:39,untracked:480,leaveTotals:{holiday:480}};
    const before=JSON.stringify(ints),x=model(ints,t,5,7,5);
    equal([x.recordedDays,x.taskDays,x.clockDays,x.estimatedDays,x.coveredDays,x.missingDays],[5,2,2,1,3,2]);
    equal([x.net,x.expected,x.clockUntracked,x.legacyUntracked,x.combinedUntracked,x.unique,x.concurrent,x.highPct],[961,960,300,180,480,811,39,71]);
    equal(x.leave,[['holiday',480]]);equal(x.task,t);equal(JSON.stringify(ints),before);
    const old=model({...ints,clockDays:0,clockUntracked:0,estimatedDays:3},t,0,0,5);equal([old.net,old.expected,old.clockUntracked,old.legacyUntracked,old.highPct],[null,null,null,480,null]);
    const empty=model({covered:0,clockDays:0,estimatedDays:0,leaveTotals:{}},{...t,taskDays:0,avgPct:null},0,0,1);equal([empty.unique,empty.combinedUntracked,empty.legacyUntracked,empty.net,empty.missingDays],[null,null,null,null,1]);
    const actual=model({...ints,clockDays:3,estimatedDays:0,untracked:300},t,5,7,3);equal([actual.clockUntracked,actual.legacyUntracked,actual.combinedUntracked],[300,null,300]);
  });
  await test('Per-day no-lunch override restores original allowance and preserves punches, records, settings and actual lunch',()=>{
    const names=['workdaySettings','workdayNormalizeTime','workdayMinute','workdayAt','workdayRecord','workdayStatus','workdayValidate','workdayIntervals','workdayScheduledLunch','workdayReconcile','workdayLunchOverride','workdayCanonicalRecord','plannerTimerIsRunning','plannerTimerElapsed'];
    const c=new Function("const localISO=d=>d.toISOString().slice(0,10);const slotArr=x=>Array.isArray(x)?x:[x];const slotToMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};"+names.map(extract).join('\n')+';return {'+names.join(',')+'};')();
    const date='2026-12-28',key='workday-'+date,at=t=>c.workdayAt(date,t),now=at('17:00'),state={workdaySettings:{start:'08:00',end:'17:00',lunch:60,days:[1,2,3,4,5],classes:[]}};
    const original={...c.workdayRecord(state,date),punches:[{type:'in',at:at('08:00'),source:'original'},{type:'out',at:at('17:00')}],extra:'keep'};
    const skipped=c.workdayLunchOverride(original,true);
    equal(skipped.plan.lunch,0);equal(skipped.lunchBeforeSkip,60);equal(skipped.punches,original.punches);equal(skipped.extra,'keep');equal(original.plan.lunch,60);equal(c.workdayValidate(skipped,date,now),'');
    const st={...state,[key]:skipped};
    equal(c.workdayReconcile(st,[],date,now).expected,540);equal(c.workdayReconcile(st,[],date,now).net,540);
    equal(c.workdayRecord(st,'2026-12-29').plan.lunch,60);equal(c.workdayLunchOverride(skipped,false),original);
    assert(c.workdayLunchOverride(skipped,true)===skipped);
    const actual={...original,punches:[original.punches[0],{type:'lunch-start',at:at('12:00')},{type:'lunch-end',at:at('13:00')},original.punches[1]]};
    assert(c.workdayLunchOverride(actual,true)===actual);equal(c.workdayCanonicalRecord({...skipped,punches:actual.punches}),actual);
    const altered=c.workdayCanonicalRecord({...skipped,plan:{...skipped.plan,lunch:30}});equal(altered.plan.lunch,30);assert(altered.lunchBeforeSkip===undefined);
    const shortened=c.workdayLunchOverride({...skipped,plan:{...skipped.plan,end:'08:30'}},false);equal(shortened.plan.lunch,30);
    const saved={version:2,sd:st,sums:{},summaryIndex:[]};equal(api.validatePlannerSession(saved).sd[key],skipped);
    let rejected=false;try{api.validatePlannerSession({...saved,sd:{[key]:{...skipped,lunchBeforeSkip:-2}}})}catch(e){rejected=true;}assert(rejected);
  });
  await test('Timer header rows keep order and place the extra timer on the bottom',()=>{
    const rows=new Function(extract('timerHeaderRows')+';return timerHeaderRows')();
    for(const n of [0,1,2,9,10,11,13,20]){const defs=Array.from({length:n},(_,i)=>({id:i})),before=JSON.stringify(defs),split=rows(defs);equal(split.map(r=>r.length),[Math.floor(n/2),Math.ceil(n/2)]);equal(split.flat(),defs);equal(JSON.stringify(defs),before);}
  });
  await test('Timer drafts are separate, durable, idempotent, and validated through private backup',()=>{
    const row={id:'draft:source',sourceKey:'schedule:source',sourceKind:'schedule',date:t,type:'Meeting',timerId:'meeting',startTime:'08:00',endTime:'08:30',duration:30,notes:'Fictional'};
    const now=new Date(t+'T09:00:00').getTime(),s=api.timerSourceDraft({},row);
    assert(!s['timerLogs-'+t]);assert(api.timerSourceDraft(s,row)===s);
    equal(api.validatePlannerSession({version:2,sd:JSON.parse(JSON.stringify(s))}).sd,s);
    assert(api.timerResolveDraft(s,row.id,'approve',new Date(t+'T08:15:00').getTime()).error);
    const approved=api.timerResolveDraft(s,row.id,'approve',now).state;
    equal(approved['timerLogs-'+t].length,1);equal(api.timerPendingDrafts(approved,t),[]);assert(api.timerSourceDraft(approved,row)===approved);
    const discarded=api.timerResolveDraft(s,row.id,'discard',now).state;assert(!discarded['timerLogs-'+t]);assert(api.timerSourceDraft(discarded,row)===discarded);
    const overlap=api.timerWriteConfirmed(s,t,{id:'existing',type:'Meeting',startTime:'08:00',endTime:'08:30',duration:30});
    assert(api.timerResolveDraft(overlap,row.id,'approve',now).error);
    const linked=api.timerResolveDraft(overlap,row.id,'approve',now,false,'existing').state;
    equal(linked['timerLogs-'+t].length,1);equal(api.timerPendingDrafts(linked),[]);
    assert(api.timerWriteConfirmed(overlap,t,overlap['timerLogs-'+t][0])===overlap);
  });
  await test('Schedule and routine draft sources deduplicate slots, respect opt-in and skip, and preserve historical edits',()=>{
    const fns=['isTaskId','isPlannerDate','timerDraftClock','timerDraftTime','timerDraftValid','timerPendingDrafts','timerSourceDraft','timerDraftDefaultDef','routineInterval','routineMatchesDate','timerDraftScheduleAssociation','scheduledTaskDate','syncTimerDraftSources'];
    const sync=new Function("const localISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const slotToMin=s=>Number(s.slice(0,2))*60+Number(s.slice(3));const slotArr=s=>Array.isArray(s)?s:[s];"+fns.map(extract).join('\n')+';return syncTimerDraftSources')();
    const def={id:'meeting',logType:'Meeting',label:'Meetings'};
    const event={text:'Fictional appointment',timerDraftEnabled:true,timerDraftEventId:'evt',timerDraftCategory:'meeting'};
    const base={['time-'+t]:{'08:00':[event],'08:15':[event]}};
    const routine={id:'routine',title:'Fictional routine',timeBlock:true,days:[4,5],startDate:pp,timerDraftSince:p,timerDraftEnabled:true,timerDraftCategory:'meeting',startTime:'09:00',endTime:'09:15',indefinite:true};
    const s=sync(base,[routine],t,[def]);equal(api.timerPendingDrafts(s).length,3);assert(sync(s,[routine],t,[def])===s);
    equal(api.timerPendingDrafts(s,t).find(r=>r.sourceKind==='schedule').duration,30);
    const skipped=sync({...s,['skippedRoutines-'+t]:['routine']},[routine],t,[def]);assert(!api.timerPendingDrafts(skipped,t).some(r=>r.sourceKind==='routine'));
    const changed=sync(s,[{...routine,startTime:'10:00',endTime:'10:15'}],t,[def]);equal(api.timerPendingDrafts(changed,p)[0].startTime,'09:00');
    const removed=sync({...s,['time-'+t]:{}},[routine],t,[def]);assert(!api.timerPendingDrafts(removed,t).some(r=>r.sourceKind==='schedule'));
  });
  await test('Large history: unrelated note and timer commits bypass source reconciliation, with source changes still detected',()=>{
    const helpers=['isTaskId','isPlannerDate','timerDraftClock','timerDraftTime','timerDraftValid','timerDraftDefaultDef','routineInterval','routineMatchesDate','timerDraftScheduleAssociation','scheduledTaskDate','timerDraftSourceInputsChanged','syncTimerDraftSources'];
    const x=new Function("const localISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const slotToMin=s=>Number(s.slice(0,2))*60+Number(s.slice(3));const slotArr=s=>Array.isArray(s)?s.filter(Boolean):s?[s]:[];"+helpers.map(extract).join('\n')+';return {timerDraftSourceInputsChanged,syncTimerDraftSources}')();
    const {timerDraftSourceInputsChanged:changed,syncTimerDraftSources:sync}=x;
    const def={id:'meeting',logType:'Meeting',label:'Meetings'};
    const base={};
    const days=[];
    for(let i=0;i<730;i++){
      const d=new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10);days.push(d);
      const items={};for(let j=0;j<32;j++){
        const slot=String(8+Math.floor(j/4)).padStart(2,'0')+':'+String((j%4)*15).padStart(2,'0');
        items[slot]=[{itemId:'task-'+i,text:'Synthetic block',timerDraftEnabled:j<4,timerDraftEventId:'event-'+i,timerDraftCategory:'meeting'}];
      }
      base['time-'+d]=items;base['tasks-'+d]=[{id:'task-'+i,text:'Synthetic task',notes:'Original'}];base['timerLogs-'+d]=[];
    }
    const day=days.at(-1),taskKey='tasks-'+day,blockKey='time-'+day;
    const source='draft:schedule:'+day+':event-729';
    const s=sync(base,[],day,[def]);
    equal(Object.keys(s.timerDrafts).length,730);assert(sync(s,[],day,[def])===s);
    const note={...s,[taskKey]:[{...s[taskKey][0],notes:'Changed note'}]};
    assert(!changed(s,note));assert(!changed(note,{...note,['timerLogs-'+day]:[{id:'fictional-timer'}]}));
    const linked={...note,[taskKey]:[{...note[taskKey][0],projectId:'project-one',projectItemId:'item-one'}]};
    assert(changed(note,linked));const reconciled=sync(linked,[],day,[def]);equal(reconciled.timerDrafts[source].projectId,'project-one');
    const deleted={...reconciled};delete deleted[taskKey];assert(changed(reconciled,deleted));assert(!sync(deleted,[],day,[def]).timerDrafts[source].projectId);
    const removed={...s,[blockKey]:{}};assert(changed(s,removed));assert(!sync(removed,[],day,[def]).timerDrafts[source]);
    const skip={...s,['skippedRoutines-'+day]:['test']};assert(changed(s,skip));
    const outcomes={...s,timerDraftOutcomes:{['schedule:'+day+':event-729']:'discarded'},timerDrafts:{...s.timerDrafts}};delete outcomes.timerDrafts[source];
    assert(changed(s,outcomes));assert(!sync(outcomes,[],day,[def]).timerDrafts[source]);
    const edited={...s,timerDrafts:{...s.timerDrafts,[source]:{...s.timerDrafts[source],edited:true,notes:'User edit'}}};
    assert(changed(s,edited));assert(sync(edited,[],day,[def])===edited);
    // The original map is untouched by a bulk source cleanup.
    const none={...s};for(const d of days)delete none['time-'+d];
    const clean=sync(none,[],day,[def]);equal(Object.keys(clean.timerDrafts).length,0);equal(Object.keys(s.timerDrafts).length,730);
  });
  await test('Standalone To-Do links are filtered by active and completed state without duplicating project tasks',()=>{
    const helpers=['isPlannerDate','isTaskId','timerProjectChoices','timerAssociationIsCurrent'];const c=new Function(helpers.map(extract).join('\n')+';return {timerProjectChoices,timerAssociationIsCurrent}')();
    const s={['tasks-'+t]:[{id:'a',text:'Open'},{id:'b',text:'Done'},{id:'p',text:'Project task',projectId:'project'}],['done-'+t]:['b']};
    const choices=c.timerProjectChoices([],{},s,t);equal(choices.length,2);assert(!choices[0].historical);assert(choices[1].historical);
    assert(c.timerAssociationIsCurrent(choices[0].ref,[],{},s));assert(!c.timerAssociationIsCurrent(choices[1].ref,[],{},s));
  });
  await test('Training timer drafts preserve group identity, approval, discard, removal and measured linkage',()=>{
    const fns=['isTaskId','isPlannerDate','timerDraftClock','timerDraftValid','timerDraftReady','timerDraftConflicts','timerWriteConfirmed','timerResolveDraft','removeLinkedTrainingTimerLog','saveLinkedTrainingTimerLog','saveLinkedTrainingTimerDraft'];
    const x=new Function(fns.map(extract).join('\n')+';return {saveLinkedTrainingTimerDraft,saveLinkedTrainingTimerLog,timerResolveDraft,removeLinkedTrainingTimerLog}')();
    const def={id:'training',logType:'Training'},save=(s,id='training-one',day=t)=>x.saveLinkedTrainingTimerDraft(s,id,'08:00','08:30',30,day,def,'Fictional training','group-one');
    const pending=save({});equal(pending.timerDrafts['training-one'].trainingGroupId,'group-one');assert(!pending['timerLogs-'+t]);
    const moved=save(pending,'training-one',p);equal(Object.keys(moved.timerDrafts).length,1);equal(moved.timerDrafts['training-one'].date,p);
    const now=new Date(t+'T09:00:00').getTime();
    const approved=x.timerResolveDraft(pending,'training-one','approve',now).state;
    equal(approved['timerLogs-'+t][0].source,'dept');equal(approved['timerLogs-'+t][0].trainingGroupId,'group-one');assert(!approved.timerDrafts['training-one']);
    assert(save(approved)===approved);
    const discard=x.timerResolveDraft(pending,'training-one','discard',now).state;assert(save(discard)===discard);
    assert(!x.removeLinkedTrainingTimerLog(pending,'training-one',t).timerDrafts['training-one']);
    const confirmed=x.saveLinkedTrainingTimerLog(pending,'training-one','08:00','08:30',30,t,def);equal(confirmed['timerLogs-'+t].length,1);assert(!confirmed.timerDrafts['training-one']);equal(confirmed.timerDraftOutcomes['training:training-one'],'approved');
    const overlap={...pending,['timerLogs-'+t]:[{id:'measured',type:'Training',startTime:'08:00',endTime:'08:30',duration:30}]};assert(x.timerResolveDraft(overlap,'training-one','approve',now,false,'measured').error);
    api.validatePlannerSession({version:2,sd:JSON.parse(JSON.stringify(pending))});
  });
  await test('Recorded editing preserves measured metadata and linked training ownership',()=>{
    const fn=new Function(extract('timerEditedRecord')+';return timerEditedRecord')();
    const row={id:'measured',type:'Training',timerId:'training',startTime:'08:00',endTime:'08:30',duration:30,elapsedMs:1800100,startedAt:1,endedAt:1800101,projectId:'old'};
    const notes=fn(row,{...row,notes:'Edited',projectId:null,todoTaskId:'task',todoTaskDate:t});equal(notes.elapsedMs,row.elapsedMs);assert(!notes.projectId);equal(notes.todoTaskId,'task');
    const changed=fn(row,{...row,endTime:'08:45',duration:45});assert(changed.elapsedMs===undefined);equal(changed.duration,45);
    const protectedRow=fn({...row,source:'dept'},{...row,endTime:'09:00',duration:60,type:'Other',notes:'Note'});equal(protectedRow.duration,30);equal(protectedRow.type,'Training');equal(protectedRow.notes,'Note');
  });
  await test('Recent links derive from recorded use and exclude historical choices',()=>{
    const recent=new Function(extract('timerRecentAssociations')+';return timerRecentAssociations')();
    const choices=[{ref:{projectId:'open'}},{ref:{projectId:'old'},historical:true},{ref:{projectId:'new'}}];
    const s={['timerLogs-'+t]:[{projectId:'old',startTime:'09:00'},{projectId:'new',startTime:'08:00'}],['timerLogs-'+p]:[{projectId:'open',startTime:'08:00'}]};
    const x=recent(s,choices,t);equal(x.map(c=>c.recentRank),[2,undefined,1]);
  });
  await test('Running timer uses a white outline independent of timer text contrast',()=>{
    assert(source.includes("border:running?'3px solid #ffffff'"));
  });
  await test('Guided timer conflict comparison detects changed records without relying on order',()=>{
    const f=new Function(extract('timerConflictSignature')+extract('timerExactConflict')+';return {timerConflictSignature,timerExactConflict}')();
    const a={id:'a',type:'Meetings',startTime:'08:00',endTime:'08:30',duration:30},b={...a,id:'b',notes:'Fictional'};
    equal(f.timerConflictSignature([a,b]),f.timerConflictSignature([b,a]));assert(f.timerConflictSignature([a,b])!==f.timerConflictSignature([a,{...b,notes:'Changed'}]));assert(f.timerExactConflict(a,b));assert(!f.timerExactConflict(a,{...b,duration:31}));
  });

  await test('Timecard workflow separates view, edit, review and leave, retaining native save guards',()=>{
    const pay=source.slice(source.indexOf('function PayPeriodModal('),source.indexOf('function WorkdayClockHeader('));
    assert(pay.includes("['View','Edit','Review & approve','PTO / holidays']"));
    assert(pay.includes("workflow==='Review & approve'&&")&&pay.includes("payPeriodStatusError({rows})"));
    assert(pay.includes("onEdit(leaveDate,'Leave')")&&pay.includes("onEdit(r.date,'Daily')"));
    assert(source.includes("initialTab:workdayLogInitialTab")&&source.includes("workdayValidate(candidate,date,now)"));
  });
  // Capture Inbox: exercise exact production helpers from the assembled classic script.
  const dcpCode=source.slice(source.indexOf('// DCP_CORE_BEGIN'),source.indexOf('// DCP_CORE_END'));
  const termsCode=source.slice(source.indexOf('// TERMINOLOGY_CORE_BEGIN'),source.indexOf('// TERMINOLOGY_CORE_END'));
  const dcpNames=['termsEmpty','termsLibrary','termsValidate','termsMutate','termsMatches','termsImportPlan','termsCaptureReview','termsApplyCapture','termsReference','termsProposal','dcpProjectImportOutcome','dcpProjectImportMembership','dcpProjectImportFromLedger','dcpProjectImportReview','dcpProjectImportGraph','dcpProjectImportRoot','dcpProjectImportPlan','dcpHierarchyReview','dcpHierarchyOutcome','dcpHierarchyTargetExists','dcpHierarchyProposal','dcpHierarchyDestinations','dcpDependencyIssue','dcpTaskChanges','dcpApplyTaskChange','dcpCalendarTasks','dcpEventChanges','dcpApplyEventChange','dcpParse','dcpStrictJson','dcpImport','dcpManual','dcpLedger','dcpApplyTask','dcpTaskFields','dcpTaskMatches','dcpCanonical','dcpResolveTask','dcpDismiss','dcpReceipt','dcpValidateLedger','dcpTarget','dcpGroupedCreateReview','dcpApplyGroupedCreate','dcpCalendarReview','dcpApplyCalendarCreate','validatePlannerSession'];
  const dcp=new Function('assignPlannerSubtasks','crossDateScheduleTaskOptions','planning',['const {setPlannerDone,renamePlannerTask,setLinkedPlannerTaskField,scheduledTaskDate}=planning;',extract('isRecord'),extract('isPlannerDate'),extract('isTaskId'),extract('checkSafeData'),extract('validatePlannerSession'),extract('timerDraftClock'),extract('timerDraftValid'),constBlock('const initDay =','/**\n * flash'),constBlock('const slotToMin =','/**\n * initDay'),constBlock('const BEFORE8_SLOTS =','const SCHEDULE_GRID_END ='),extract('projectCompletionUpdate'),dcpCode,termsCode,'return {'+dcpNames.join(',')+'};'].join('\n'))(planning.assignPlannerSubtasks,planning.crossDateScheduleTaskOptions,planning);
  const stamp='2026-12-30T18:30:00.000Z',day='2026-12-31';
  const capture=(id,type='task',action='create',payload={title:'Fictional capture outline',date:day,priority:'medium'},extra={})=>({capture_id:id,type,action,payload,...extra});
  const packet=(id,captures)=>({protocol:'DCP',version:'1.0',source:'Fictional assistant',package_id:id,created_at:stamp,captures});
  const c1=capture('cap-synthetic-001'),c2=capture('cap-synthetic-002','calendar_event','create',{title:'Fictional event',date:day,start_time:'09:00',end_time:'09:30',duration_minutes:30,timer_requested:true});
  const one=packet('pkg-synthetic-001',[c1,c2]),parse=async p=>dcp.dcpParse(JSON.stringify(p));
  const importOne=async(s={},p=one)=>dcp.dcpImport(s,await parse(p),stamp);
  const rejects=async fn=>{let threw=false;try{await fn();}catch(e){threw=true;}assert(threw,'Expected rejection');};
  const termFields={term:'Digital tutor',definition:'Fictional learning aid',category:'Training',aliases:['DT','Tutor aid']};
  const termId='term-test-001',makeTerms=()=>dcp.termsMutate(dcp.termsEmpty(),{id:termId,action:'create',fields:termFields},stamp);
  await test('Terminology legacy snapshot remains valid and new library validates',async()=>{
    dcp.validatePlannerSession({sd:{}});const l=makeTerms();dcp.validatePlannerSession({sd:{terminologyLibrary:l}});
    equal(dcp.dcpCanonical(dcp.termsReference(l)),dcp.dcpCanonical([termFields]));equal(dcp.termsMatches(l,'Use a DT. Tutor aid works.').length,1);equal(dcp.termsMatches(l,'ADTE').length,0);
  });
  await test('Terminology collision and stale review are rejected without mutation',async()=>{
    const l=makeTerms(),before=JSON.stringify(l);
    await rejects(()=>dcp.termsMutate(l,{id:'term-test-002',action:'create',fields:{...termFields,term:'dt',aliases:[]}},stamp));
    await rejects(()=>dcp.termsMutate(l,{id:termId,action:'update',fields:termFields,expected:'stale'},stamp));equal(JSON.stringify(l),before);
  });
  await test('Terminology deletion flags only; separate manual approval archives and recovery retains history',async()=>{
    let l=makeTerms();const apply=(action,source='Manual library')=>dcp.termsMutate(l,{id:termId,action,source,expected:dcp.dcpCanonical(l.entries[0])},stamp);
    await rejects(()=>apply('approve_delete'));l=apply('request_delete','Capture test');equal(l.entries[0].status,'active');
    await rejects(()=>apply('approve_delete','Capture test'));l=apply('approve_delete');equal(l.entries[0].status,'archived');equal(dcp.termsReference(l),[]);l=apply('restore');equal(l.entries[0].status,'active');equal(l.entries[0].history.length,4);
  });
  await test('Terminology JSON merge is idempotent and never overwrites conflicting IDs',async()=>{
    const l=makeTerms();equal(dcp.termsImportPlan(l,JSON.stringify(l)),l);equal(dcp.termsImportPlan(dcp.termsEmpty(),JSON.stringify(l)),l);
    const changed=dcp.termsMutate(l,{id:termId,action:'update',fields:{...termFields,definition:'Changed'},expected:dcp.dcpCanonical(l.entries[0])},stamp);
    await rejects(()=>dcp.termsImportPlan(l,JSON.stringify(changed)));
  });
  await test('DCP terminology create, modify and deletion request remain review-only and atomic',async()=>{
    const rows=[capture('cap-term-create','terminology','create',termFields),capture('cap-term-update','terminology','update',{term_hint:'DT',definition:'New definition'}),capture('cap-term-delete','deletion_request','propose',{target_kind:'terminology',target_hint:'Digital tutor',notes:'Review removal'})];
    let st=await importOne({},packet('pkg-terms-001',rows));assert(!st.terminologyLibrary);
    for(const row of rows){const r=st.captureInbox.captures[row.capture_id];equal(r.status,'pending_review');const review=dcp.termsCaptureReview(st,r);st=dcp.termsApplyCapture(st,r.id,review.signature,null,stamp);dcp.validatePlannerSession({sd:st});equal(dcp.dcpTarget(st,st.captureInbox.captures[r.id]).kind,'terminology');}
    equal(st.terminologyLibrary.entries[0].definition,'New definition');equal(st.terminologyLibrary.entries[0].status,'active');assert(st.terminologyLibrary.entries[0].deletionRequest);
  });
  await test('DCP terminology prohibits automatic delete and dependencies; manual capture needs explicit term',async()=>{
    const rows=[capture('cap-term-invalid','terminology','delete',{term_hint:'DT'}),capture('cap-term-depends','terminology','create',termFields,{depends_on:['cap-term-invalid']})];
    const st=await importOne({},packet('pkg-terms-002',rows));assert(rows.every(r=>st.captureInbox.captures[r.capture_id].status==='rejected'));
    const m=dcp.dcpManual({},'local-term-test','Fictional meaning','terminology',stamp);await rejects(()=>dcp.termsCaptureReview(m,m.captureInbox.captures['local-term-test']));
    const review=dcp.termsCaptureReview(m,m.captureInbox.captures['local-term-test'],termFields);const next=dcp.termsApplyCapture(m,'local-term-test',review.signature,termFields,stamp);dcp.validatePlannerSession({sd:next});equal(next.terminologyLibrary.entries[0].term,termFields.term);
    await rejects(()=>dcp.termsApplyCapture(next,'local-term-test',review.signature,termFields,stamp));
  });
  await test('Existing project capture exact rename preserves contents and recovers receipt after rename',async()=>{
    const project={id:'project-001',title:'Practice',status:'active',description:'Existing',items:[{id:'task-001',type:'task',text:'First',done:false}],objectives:[]};
    const q=capture('cap-existing-project','project','update',{project_hint:'Practice',project_kind:'personal',title:'Practice renamed',notes:'Revised'});
    const st=await importOne({},packet('pkg-existing-test',[q])),row=st.captureInbox.captures[q.capture_id],review=dcp.dcpHierarchyReview(st,row,[project],{});
    assert(review);equal(review.next.title,'Practice renamed');equal(review.next.description,'Revised');equal(review.next.items,project.items);equal(project.title,'Practice');
    const recover=dcp.dcpHierarchyReview(st,row,[review.next],{});assert(recover);equal(recover.next,review.next);
    const next=dcp.dcpHierarchyOutcome(st,row.id,review.target,stamp);dcp.dcpValidateLedger(next.captureInbox);
    equal(dcp.dcpHierarchyReview(st,row,[project,{...project,id:'project-002'}],{}),null);
    equal(dcp.dcpHierarchyReview(st,row,[project,{...project,id:'project-003',title:'Practice renamed'}],{}),null);
  });
  await test('Existing milestone/task completion resolves exact hierarchy and synchronizes native progress',async()=>{
    const project={id:'project-001',title:'Practice',status:'active',objectives:[{id:'goal-001',title:'Goal'}],items:[{id:'stage-001',type:'milestone',title:'Stage',objectiveId:'goal-001',status:'in-progress',steps:[{id:'step-001',text:'First',done:false,subtasks:[{id:'child-001',text:'Child',done:false}]}]}]};
    const common={project_hint:'Practice',project_kind:'personal',objective_hint:'Goal',milestone_hint:'Stage'};
    const rows=[capture('cap-existing-child','task','complete_in_project',{...common,parent_hint:'First',task_hint:'Child'}),capture('cap-existing-step','task','complete_in_project',{...common,task_hint:'First'}),capture('cap-existing-finish','project','complete',{project_hint:'Practice',project_kind:'personal'})];
    let st=await importOne({},packet('pkg-existing-progress',rows)),pr=project;
    equal(dcp.dcpHierarchyReview(st,st.captureInbox.captures[rows[1].capture_id],[pr],{}),null);
    equal(dcp.dcpHierarchyReview(st,st.captureInbox.captures[rows[2].capture_id],[pr],{}),null);
    for(const q of rows){const review=dcp.dcpHierarchyReview(st,st.captureInbox.captures[q.capture_id],[pr],{});assert(review);pr=review.next;st=dcp.dcpHierarchyOutcome(st,q.capture_id,review.target,stamp);dcp.dcpValidateLedger(st.captureInbox);}
    equal(pr.items[0].status,'done');equal(pr.items[0].steps[0].done,true);equal(pr.status,'complete');assert(!project.items[0].steps[0].done);
  });
  await test('Existing project update rejects wrong objective and duplicate sibling titles',async()=>{
    const pr={id:'project-001',title:'Practice',status:'active',objectives:[{id:'goal-001',title:'Goal'}],items:[{id:'stage-001',type:'milestone',title:'Stage',objectiveId:'goal-001',steps:[{id:'step-001',text:'First'},{id:'step-002',text:'Second'}]}]};
    const q=capture('cap-existing-duplicate','task','update_in_project',{project_hint:'Practice',project_kind:'personal',milestone_hint:'Stage',objective_hint:'Goal',task_hint:'First',title:'Second'});
    const st=await importOne({},packet('pkg-existing-collision',[q]));equal(dcp.dcpHierarchyReview(st,st.captureInbox.captures[q.capture_id],[pr],{}),null);
  });
  // v35.14.0 Checkpoint 1: opt-in project-package protocol only.
  const projectGroup='grp-checkpoint1-project',rootId='cap-cp1-project',objectiveId='cap-cp1-objective',milestoneId='cap-cp1-milestone',stepId='cap-cp1-step',subtaskId='cap-cp1-subtask';
  const projectRows=(kind='personal')=>{
    const common={project_hint:'Fictional project',project_kind:kind},group={group_id:projectGroup};
    const child=(id,type,action,payload,parent)=>capture(id,type,action,{...common,...payload},{...group,depends_on:[parent]});
    return [
      capture(rootId,'project','create',{title:'Fictional project',project_kind:kind,notes:'Project notes',import_mode:'hierarchy'},group),
      child(objectiveId,'objective','create',{title:'Fictional objective',notes:'Objective notes'},rootId),
      child(milestoneId,'milestone','create',{title:'Fictional milestone',objective_hint:'Fictional objective'},objectiveId),
      child(stepId,'task','create_in_project',{title:'Fictional task',milestone_hint:'Fictional milestone',objective_hint:'Fictional objective'},milestoneId),
      child(subtaskId,'task','create_in_project',{title:'Fictional subtask',parent_hint:'Fictional task',milestone_hint:'Fictional milestone',objective_hint:'Fictional objective'},stepId)
    ];
  };
  const cp1Packet=rows=>packet('pkg-cp1-project',rows);
  const rejectCP1=async (rows,code)=>{
    let message='';try{await parse(cp1Packet(rows));}catch(error){message=error.message;}
    assert(message.includes(code), 'Expected '+code+', received '+message);
  };
  await test('Project import contract models five levels with stable capture parents even when rows are unordered',async()=>{
    const rows=projectRows().reverse(),input=JSON.stringify(rows);
    const parsed=await parse(cp1Packet(rows)),plan=parsed.projectImport;
    equal(plan,{ok:true,packageId:'pkg-cp1-project',groupId:projectGroup,rootId,projectKind:'personal',nodes:plan.nodes});
    equal(plan.nodes.map(n=>[n.id,n.parentId,n.kind,n.depth]),[[rootId,null,'project',0],[objectiveId,rootId,'objective',1],[milestoneId,objectiveId,'milestone',2],[stepId,milestoneId,'step',3],[subtaskId,stepId,'subtask',4]]);
    equal(plan.nodes[4].objectiveId,objectiveId);equal(plan.nodes[4].milestoneId,milestoneId);equal(plan.nodes[4].taskId,stepId);
    equal(plan.nodes[0].notes,'Project notes');equal(plan.nodes[1].notes,'Objective notes');equal(plan.nodes[2].notes,null);
    for(const node of plan.nodes)assert(/^[a-f0-9]{64}$/.test(node.fingerprint));
    equal(dcp.dcpProjectImportPlan(parsed),plan);equal(JSON.stringify(rows),input);
  });
  await test('Project import supports department destination left for local selection and optional objectives',async()=>{
    const rows=projectRows('department'),[root,,milestone,step,subtask]=rows;
    milestone.depends_on=[rootId];
    for(const row of [milestone,step,subtask])delete row.payload.objective_hint;
    const task=capture('cap-cp1-standalone','task','create_in_project',{title:'Standalone',project_hint:'Fictional project',project_kind:'department'},{group_id:projectGroup,depends_on:[rootId]});
    const plan=(await parse(cp1Packet([root,milestone,step,subtask,task]))).projectImport;
    equal(plan.projectKind,'department');assert(!Object.hasOwn(plan,'bucket'));
    equal(plan.nodes.map(n=>[n.kind,n.parentId,n.objectiveId]),[['project',null,null],['milestone',rootId,null],['step',milestoneId,null],['subtask',stepId,null],['task',rootId,null]]);
  });
  await test('Project import accepts an empty new project with no fabricated native identity',async()=>{
    const plan=(await parse(cp1Packet([projectRows()[0]]))).projectImport;
    equal(plan.nodes.length,1);equal(plan.nodes[0].id,rootId);assert(!Object.hasOwn(plan.nodes[0],'nativeId'));
  });
  await test('Project import rejects invalid mode, missing root kind or group, corrections and root dependencies',async()=>{
    for(const change of [
      r=>r.payload.import_mode='unknown',r=>r.payload.import_mode=null,r=>delete r.payload.project_kind,
      r=>delete r.group_id,r=>r.corrects_capture_id='cap-other-root',r=>r.depends_on=['cap-other-root']
    ]){const rows=projectRows();change(rows[0]);await rejectCP1(rows,'PROJECT_IMPORT_INVALID_ROW');}
  });
  await test('Project import rejects mixed packages, multiple roots and different groups without partial intake',async()=>{
    let rows=projectRows();rows.push(c1);await rejectCP1(rows,'PROJECT_IMPORT_GROUP');
    rows=projectRows();rows.push({...rows[0],capture_id:'cap-cp1-second-root',payload:{...rows[0].payload,title:'Another'}});await rejectCP1(rows,'PROJECT_IMPORT_ROOT_COUNT');
    rows=projectRows();rows[1].group_id='grp-other-project';await rejectCP1(rows,'PROJECT_IMPORT_GROUP');
    rows=projectRows();rows[1].payload.unknown='Do not retain';await rejectCP1(rows,'PROJECT_IMPORT_INVALID_ROW');
  });
  await test('Project import rejects missing, multiple, cross-project and cyclic dependencies',async()=>{
    let rows=projectRows();delete rows[1].depends_on;await rejectCP1(rows,'PROJECT_IMPORT_PARENT_COUNT');
    rows=projectRows();rows[1].depends_on=['cap-absent-parent'];await rejectCP1(rows,'PROJECT_IMPORT_MISSING_PARENT');
    rows=projectRows();rows[2].depends_on=[rootId,objectiveId];await rejectCP1(rows,'PROJECT_IMPORT_PARENT_COUNT');
    rows=projectRows();rows[3].payload.project_hint='Different';await rejectCP1(rows,'PROJECT_IMPORT_PROJECT_HINT');
    rows=projectRows();rows[1].depends_on=[milestoneId];await rejectCP1(rows,'PROJECT_IMPORT_INVALID_ROW');
  });
  await test('Project import rejects contradictory objective, milestone and parent task hints and unsupported parent kind',async()=>{
    let rows=projectRows();rows[2].payload.objective_hint='Different';await rejectCP1(rows,'PROJECT_IMPORT_OBJECTIVE_HINT');
    rows=projectRows();rows[3].payload.milestone_hint='Different';await rejectCP1(rows,'PROJECT_IMPORT_MILESTONE_HINT');
    rows=projectRows();rows[4].payload.parent_hint='Different';await rejectCP1(rows,'PROJECT_IMPORT_TASK_HINT');
    rows=projectRows();rows[3].depends_on=[objectiveId];await rejectCP1(rows,'PROJECT_IMPORT_PARENT_KIND');
    rows=projectRows();rows[4].depends_on=[rootId];await rejectCP1(rows,'PROJECT_IMPORT_PARENT_KIND');
  });
  await test('Project import rejects duplicate sibling titles and project-wide milestone title ambiguity',async()=>{
    let rows=projectRows();rows.push({...rows[1],capture_id:'cap-cp1-duplicate',payload:{...rows[1].payload,title:' fictional  objective '}});await rejectCP1(rows,'PROJECT_IMPORT_DUPLICATE_TITLE');
    rows=projectRows();const second={...rows[2],capture_id:'cap-cp1-second-milestone',depends_on:[rootId],payload:{...rows[2].payload}};delete second.payload.objective_hint;rows.push(second);await rejectCP1(rows,'PROJECT_IMPORT_DUPLICATE_TITLE');
  });
  await test('Project import intake is pending only, replay safe and cannot create native work in checkpoint 1',async()=>{
    const rows=projectRows(),parsed=await parse(cp1Packet(rows)),state=dcp.dcpImport({},parsed,stamp);
    for(const row of rows){
      const saved=state.captureInbox.captures[row.capture_id];
      equal(saved.status,'pending_review');
      assert(!saved.target);
      assert(!dcp.dcpHierarchyReview(state,saved,[{id:'existing',title:'Fictional project',objectives:[],items:[]}],{}));
    }
    assert(dcp.dcpImport(state,parsed,stamp)===state);
    dcp.dcpValidateLedger(state.captureInbox);
    equal(dcp.dcpReceipt(state,parsed.id).captures.map(c=>c.status),rows.map(()=> 'pending_review'));
  });
  await test('Project import preserves the existing 100-capture package limit and sibling order',async()=>{
    const root=projectRows()[0],children=Array.from({length:99},(_,i)=>capture('cap-cp1-item-'+i.toString().padStart(3,'0'),'task','create_in_project',{title:'Fictional task '+i,project_hint:'Fictional project',project_kind:'personal'},{group_id:projectGroup,depends_on:[rootId]}));
    const plan=(await parse(cp1Packet([...children,root]))).projectImport;
    equal(plan.nodes.map(n=>n.id),[rootId,...children.map(c=>c.capture_id)]);
    await rejectCP1([root,...children,{...children[0],capture_id:'cap-cp1-extra',payload:{...children[0].payload,title:'Extra'}}],'1–100 captures required');
  });
  await test('CP2 constructs an active native personal project without mutating stores',async()=>{
    const plan=(await parse(cp1Packet(projectRows()))).projectImport,personal=[],dept={};
    const r=dcp.dcpProjectImportRoot(plan,personal,dept,null,[],stamp);
    assert(r.ok);equal(r.project,{id:'dcp-project-'+rootId,title:'Fictional project',description:'Project notes',status:'active',created:stamp,dateCreated:stamp.slice(0,10),objectives:[],items:[]});equal(personal,[]);equal(dept,{});
    assert(!dcp.dcpProjectImportRoot(plan,[r.project],dept,null,[],stamp).ok);
  });
  await test('CP2 department import requires a real local bucket and rejects archived duplicate titles',async()=>{
    const plan=(await parse(cp1Packet(projectRows('department')))).projectImport,dept={a:[],b:[]};
    assert(!dcp.dcpProjectImportRoot(plan,[],dept,null,['a','b'],stamp).ok);
    assert(!dcp.dcpProjectImportRoot(plan,[],dept,'a',[],stamp).ok);
    assert(dcp.dcpProjectImportRoot(plan,[],dept,'a',['a','b'],stamp).ok);
    dept.b.push({id:'other',title:' fictional  PROJECT ',status:'archived'});
    assert(!dcp.dcpProjectImportRoot(plan,[],dept,'a',['a','b'],stamp).ok);
  });
  await test('CP3 builds native five-level records with exact local targets and stable IDs',async()=>{
    const plan=(await parse(cp1Packet(projectRows()))).projectImport;
    const root=dcp.dcpProjectImportRoot(plan,[],{},null,[],stamp);
    const graph=dcp.dcpProjectImportGraph(plan,root),ms=graph.items[0];
    equal(graph.objectives[0].id,'dcp-project-'+objectiveId);equal(ms.objectiveId,graph.objectives[0].id);
    equal(ms.steps[0].subtasks[0].text,'Fictional subtask');equal(ms.steps[0].subtasks[0].done,false);
    equal(Object.keys(graph.dcpHierarchyApplied),plan.nodes.map(n=>n.id));
    for(const marker of Object.values(graph.dcpHierarchyApplied))assert(dcp.dcpHierarchyTargetExists(marker.target,[graph],{}));
    equal(root.project.items,[]);equal(dcp.dcpProjectImportGraph(plan,root),graph);
  });
  await test('CP3 builds root milestones without objectives and standalone project tasks',async()=>{
    const [root,,ms,step,sub]=projectRows('department');ms.depends_on=[rootId];for(const r of [ms,step,sub])delete r.payload.objective_hint;
    const task=capture('cap-cp3-loose','task','create_in_project',{title:'Loose task',project_kind:'department',project_hint:root.payload.title},{group_id:projectGroup,depends_on:[rootId]});
    const plan=(await parse(cp1Packet([root,ms,step,sub,task]))).projectImport;
    const graph=dcp.dcpProjectImportGraph(plan,dcp.dcpProjectImportRoot(plan,[],{a:[]},'a',['a'],stamp));
    equal(graph.objectives,[]);equal(graph.items[0].objectiveId,null);equal(graph.items[1].type,'task');
    for(const marker of Object.values(graph.dcpHierarchyApplied))assert(dcp.dcpHierarchyTargetExists(marker.target,[],{a:[graph]}));
  });
  await test('CP4 preserves explicit historical dates and completion without inventing timestamps',async()=>{
    const rows=projectRows();Object.assign(rows[0].payload,{created_date:'2025-01-01'});Object.assign(rows[2].payload,{created_date:'2025-01-02',due_date:'2025-02-01',completed:true,completed_date:'2025-01-31'});Object.assign(rows[3].payload,{completed:true,completed_at:'2025-01-30T12:30:00Z'});Object.assign(rows[4].payload,{completed:true});
    const plan=(await parse(cp1Packet(rows))).projectImport,graph=dcp.dcpProjectImportGraph(plan,dcp.dcpProjectImportRoot(plan,[],{},null,[],stamp)),m=graph.items[0];
    equal(graph.dateCreated,'2025-01-01');equal(graph.created,stamp);equal(m.dateCreated,'2025-01-02');equal(m.dueDate,'2025-02-01');equal(m.status,'done');equal(m.completeDate,'2025-01-31');assert(!m.completedAt);
    equal(m.steps[0].completedAt,'2025-01-30T12:30:00Z');assert(m.steps[0].subtasks[0].done);assert(!m.steps[0].subtasks[0].completedAt&&!m.steps[0].subtasks[0].completeDate);
  });
  await test('CP4 rejects contradictory dates and historical metadata outside dedicated packages',async()=>{
    const rows=projectRows();rows[3].payload.completed_date='2025-01-30';await rejectCP1(rows,'PROJECT_IMPORT_HISTORY');
    rows[3].payload.completed=true;rows[3].payload.completed_at='2025-01-29T12:00:00Z';await rejectCP1(rows,'PROJECT_IMPORT_HISTORY');
    delete rows[3].payload.completed_at;rows[3].payload.created_date='2025-02-01';await rejectCP1(rows,'PROJECT_IMPORT_HISTORY');
    const ordinary={...rows[3],depends_on:[],group_id:undefined};const parsed=await parse(packet('pkg-cp4-legacy',[ordinary]));equal(parsed.rows[0].code,'INVALID_ROW');
  });
  await test('CP5 reconstructs reviewed hierarchy from saved ledger and blocks individual adapter bypass',async()=>{
    const parsed=await parse(cp1Packet(projectRows())),state=dcp.dcpImport({},parsed,stamp);
    equal(dcp.dcpProjectImportFromLedger(state,rootId),parsed.projectImport);
    const review=dcp.dcpProjectImportReview(state,rootId,[],{},null,[]);assert(review.ok);equal(review.project.items[0].steps[0].subtasks.length,1);
    assert(dcp.dcpProjectImportMembership(state,stepId).rootId===rootId);
    assert(!dcp.dcpHierarchyReview(state,state.captureInbox.captures[objectiveId],[{id:'existing',title:'Fictional project',objectives:[],items:[]}],{}));
    const dismissed=dcp.dcpDismiss(state,stepId,stamp);assert(!dcp.dcpProjectImportReview(dismissed,rootId,[],{},null,[]).ok);
  });
  await test('CP6 one outcome acknowledges every native target atomically and receipts remain minimal',async()=>{
    const state=dcp.dcpImport({},await parse(cp1Packet(projectRows())),stamp),review=dcp.dcpProjectImportReview(state,rootId,[],{},null,[]);
    const next=dcp.dcpProjectImportOutcome(state,review,stamp);dcp.dcpValidateLedger(next.captureInbox);
    for(const row of Object.values(next.captureInbox.captures)){equal(row.status,'applied');assert(dcp.dcpHierarchyTargetExists(row.target,[review.project],{}));}
    assert(Object.values(state.captureInbox.captures).every(r=>r.status==='pending_review'));
    const receipt=dcp.dcpReceipt(next,'pkg-cp1-project');equal(receipt.captures.length,5);assert(receipt.captures.every(r=>r.status==='applied'&&Object.keys(r).length===2));
    assert(!dcp.dcpProjectImportReview(next,rootId,[review.project],{},null,[]).ok);
  });
  await test('CP7 recovers the exact saved graph after project-first failure and rejects edited or partial markers',async()=>{
    const state=dcp.dcpImport({},await parse(cp1Packet(projectRows())),stamp),review=dcp.dcpProjectImportReview(state,rootId,[],{},null,[]);
    const retry=dcp.dcpProjectImportReview(state,rootId,[review.project],{},null,[]);assert(retry.ok&&retry.recover);equal(retry.project,review.project);assert(retry.signature!==review.signature);
    const modified=structuredClone(review.project);modified.items[0].steps[0].text='Changed';assert(!dcp.dcpProjectImportReview(state,rootId,[modified],{},null,[]).ok);
    const partial=structuredClone(review.project);delete partial.dcpHierarchyApplied[stepId];assert(!dcp.dcpProjectImportReview(state,rootId,[partial],{},null,[]).ok);
    assert(!dcp.dcpProjectImportReview(state,rootId,[],{a:[review.project]},null,[]).ok);
    const next=dcp.dcpProjectImportOutcome(state,retry,stamp);dcp.dcpValidateLedger(next.captureInbox);assert(dcp.dcpImport(next,await parse(cp1Packet(projectRows())),stamp)===next);
  });
  await test('CP7 rejects competing capture IDs and stale dismissed rows without creating a project',async()=>{
    const state=dcp.dcpImport({},await parse(cp1Packet(projectRows())),stamp),rows=projectRows();rows[3].payload.title='Changed task';rows[4].payload.parent_hint='Changed task';
    const conflict=dcp.dcpImport(state,await parse(packet('pkg-cp7-conflict',rows)),stamp);
    assert(!dcp.dcpProjectImportReview(conflict,rootId,[],{},null,[]).ok);
    const review=dcp.dcpProjectImportReview(state,rootId,[],{},null,[]);let threw=false;try{dcp.dcpProjectImportOutcome(dcp.dcpDismiss(state,stepId,stamp),review,stamp);}catch(e){threw=true;}assert(threw);
  });
  await test('Legacy DCP project/create and advisory group ID remain backward compatible',async()=>{
    const legacy=capture('cap-legacy-project','project','create',{title:'Fictional legacy'},{group_id:projectGroup});
    const parsed=await parse(packet('pkg-legacy-project',[legacy,c1]));
    assert(!Object.hasOwn(parsed,'projectImport'));equal(parsed.rows.map(r=>r.code),[null,null]);
    const state=dcp.dcpImport({},parsed,stamp);
    equal(state.captureInbox.captures[legacy.capture_id].status,'pending_review');equal(state.captureInbox.captures[c1.capture_id].status,'pending_ready');
    dcp.dcpValidateLedger(state.captureInbox);
  });
  await test('DCP hierarchy proposals import pending and preserve legacy ledger validation',async()=>{
    const base={project_hint:'Practice',project_kind:'personal'};
    const rows=[capture('cap-hierarchy-01','objective','create',{...base,title:'Goal'}),capture('cap-hierarchy-02','milestone','assign',{...base,milestone_hint:'Stage',objective_hint:'Goal'}),capture('cap-hierarchy-03','task','create_in_project',{...base,title:'Step',milestone_hint:'Stage',parent_hint:'Task'})];
    const s=await importOne({},packet('pkg-hierarchy-01',rows));
    for(const r of rows)equal(s.captureInbox.captures[r.capture_id].status,'pending_review');
    dcp.dcpValidateLedger(s.captureInbox);
    equal(dcp.dcpApplyTask(s,rows[2].capture_id,stamp),s);
  });
  await test('DCP reviewed project create, dependency, recovery and ledger receipt',async()=>{
    const base={project_hint:'Practice',project_kind:'personal'},a=capture('cap-native-001','objective','create',{...base,title:'Goal'}),b=capture('cap-native-002','milestone','create',{...base,title:'Stage',objective_hint:'Goal'},{depends_on:[a.capture_id]});
    let s=await importOne({},packet('pkg-native-001',[a,b])),projects=[{id:'p',title:'Practice',objectives:[],items:[]}];
    const review=id=>dcp.dcpHierarchyReview(s,s.captureInbox.captures[id],projects,{});
    assert(!review(b.capture_id));const r=review(a.capture_id);assert(r);projects=[r.next];assert(review(a.capture_id).next===projects[0]);
    s=dcp.dcpHierarchyOutcome(s,a.capture_id,r.target,stamp);dcp.dcpValidateLedger(s.captureInbox);assert(!review(a.capture_id));
    const m=review(b.capture_id);assert(m);equal(m.next.items[0].objectiveId,r.target.id);projects=[m.next];s=dcp.dcpHierarchyOutcome(s,b.capture_id,m.target,stamp);dcp.dcpValidateLedger(s.captureInbox);assert(dcp.dcpHierarchyTargetExists(m.target,projects,{}));equal(dcp.dcpReceipt(s,'pkg-native-001').captures.map(x=>x.status),['applied','applied']);
  });
  await test('DCP department update, assignment and milestone step preserve other records',async()=>{
    const base={project_hint:'Practice',project_kind:'department'},a=capture('cap-native-005','objective','update',{...base,objective_hint:'Goal',title:'Renamed'}),b=capture('cap-native-006','milestone','assign',{...base,milestone_hint:'Stage',objective_hint:'Renamed'}),c=capture('cap-native-007','task','create_in_project',{...base,title:'Step',milestone_hint:'Stage',objective_hint:'Renamed'});
    let s=await importOne({},packet('pkg-native-003',[a,b,c])),project={id:'p',title:'Practice',objectives:[{id:'o',title:'Goal'}],items:[{id:'m',type:'milestone',title:'Stage',steps:[],objectiveId:null},{id:'t',type:'task',text:'Keep',done:true}]};
    for(const q of [a,b,c]){const r=dcp.dcpHierarchyReview(s,s.captureInbox.captures[q.capture_id],[],{bucket:[project]});assert(r);project=r.next;s=dcp.dcpHierarchyOutcome(s,q.capture_id,r.target,stamp);dcp.dcpValidateLedger(s.captureInbox);}
    equal(project.objectives[0].title,'Renamed');equal(project.items[0].objectiveId,'o');equal(project.items[0].steps[0].text,'Step');equal(project.items[1].done,true);
  });
  await test('DCP project adapter blocks duplicate and unsupported nested step',async()=>{
    const base={project_hint:'Practice',project_kind:'personal'},a=capture('cap-native-003','objective','create',{...base,title:'Goal'}),b=capture('cap-native-004','task','create_in_project',{...base,title:'Child',milestone_hint:'Stage',parent_hint:'Parent'});
    const s=await importOne({},packet('pkg-native-002',[a,b])),projects=[{id:'p',title:'Practice',objectives:[{id:'o',title:'Goal'}],items:[]}];
    for(const q of [a,b])assert(!dcp.dcpHierarchyReview(s,s.captureInbox.captures[q.capture_id],projects,{}));
  });
  await test('DCP nested subtask persists under exact parent and recovers receipt',async()=>{
    const q=capture('cap-nested-001','task','create_in_project',{project_hint:'Practice',project_kind:'personal',title:'Child',milestone_hint:'Stage',parent_hint:'Parent'});
    let s=await importOne({},packet('pkg-nested-001',[q]));
    const p={id:'p',title:'Practice',items:[{id:'m',type:'milestone',title:'Stage',steps:[{id:'t',text:'Parent',done:false}]}]};
    const review=projects=>dcp.dcpHierarchyReview(s,s.captureInbox.captures[q.capture_id],projects,{});
    const r=review([p]);assert(r);equal(r.target.recordKind,'subtask');equal(r.next.items[0].steps[0].subtasks[0].text,'Child');assert(!p.items[0].steps[0].subtasks);assert(review([r.next]).next===r.next);
    s=dcp.dcpHierarchyOutcome(s,q.capture_id,r.target,stamp);dcp.dcpValidateLedger(s.captureInbox);assert(dcp.dcpHierarchyTargetExists(r.target,[r.next],{}));
  });
  await test('DCP nested subtask rejects ambiguous, completed and duplicate parents or children',async()=>{
    const q=capture('cap-nested-002','task','create_in_project',{project_hint:'Practice',project_kind:'department',title:'Child',milestone_hint:'Stage',parent_hint:'Parent'});
    const s=await importOne({},packet('pkg-nested-002',[q]));
    const review=steps=>dcp.dcpHierarchyReview(s,s.captureInbox.captures[q.capture_id],[],{bucket:[{id:'p',title:'Practice',items:[{id:'m',type:'milestone',title:'Stage',steps}]}]});
    const parent={id:'t',text:'Parent'};assert(review([parent]));assert(!review([parent,{...parent,id:'u'}]));assert(!review([{...parent,done:true}]));assert(!review([{...parent,subtasks:[{id:'c',text:'Child'}]}]));
  });
  await test('DCP hierarchy rejects missing and contradictory destinations',async()=>{
    const base={project_hint:'Practice',project_kind:'personal'};
    const rows=[capture('cap-hierarchy-04','objective','create',{title:'Goal'}),capture('cap-hierarchy-05','milestone','assign',{...base,milestone_hint:'Stage',objective_hint:'Goal',unassign:true}),capture('cap-hierarchy-06','task','create_in_project',{...base,title:'Step',objective_hint:'Goal'})];
    const parsed=await parse(packet('pkg-hierarchy-02',rows));
    for(const r of parsed.rows)equal(r.code,'INVALID_ROW');
  });
  await test('DCP hierarchy destination matching is scoped and exposes ambiguity',()=>{
    const q=capture('cap-hierarchy-07','objective','create',{project_hint:'Practice',project_kind:'department',title:'Goal'});
    const a={id:'a',title:'Practice'},b={id:'b',title:'Practice'};
    equal(dcp.dcpHierarchyDestinations(q,[a],{one:[a],two:[b],metadata:42}),[{id:'a',bucket:'one',title:'Practice'},{id:'b',bucket:'two',title:'Practice'}]);
    equal(dcp.dcpHierarchyDestinations(q,[a],{}),[]);
  });
  await test('DCP validates and previews mixed supported types, no effect until explicitly applied',async()=>{
    const fence=String.fromCharCode(96).repeat(3),p=await dcp.dcpParse(fence+'json'+String.fromCharCode(10)+JSON.stringify(one)+String.fromCharCode(10)+fence);equal(p.rows.map(r=>r.code),[null,null]);
    const s=dcp.dcpImport({},p,stamp);assert(!s['tasks-'+day]);equal(s.captureInbox.captures[c1.capture_id].status,'pending_ready');equal(s.captureInbox.captures[c2.capture_id].code,'ADAPTER_PENDING');
  });
  await test('DCP package replay and repackage preserve stable capture identity',async()=>{
    const s=await importOne(),p=await parse(one);assert(dcp.dcpImport(s,p,stamp)===s);
    const r=await importOne(s,packet('pkg-synthetic-002',[c1]));equal(Object.keys(r.captureInbox.captures).length,2);equal(Object.keys(r.captureInbox.packages).length,2);
  });
  await test('DCP same package ID with changed body rejects atomically',async()=>{
    const s=await importOne();await rejects(()=>importOne(s,{...one,captures:[{...c1,payload:{...c1.payload,title:'Different'}}]}));equal(s.captureInbox.captures[c1.capture_id].proposal,c1);
  });
  await test('DCP same capture ID changed body yields conflict receipt without replacing original',async()=>{
    const s=await importOne(),r=await importOne(s,packet('pkg-synthetic-003',[{...c1,payload:{...c1.payload,title:'Different'}}]));
    equal(r.captureInbox.captures[c1.capture_id].proposal,c1);equal(dcp.dcpReceipt(r,'pkg-synthetic-003').captures[0].status,'conflict');
  });
  await test('DCP standalone task and ledger apply together and persist through JSON round trip',async()=>{
    const s=await importOne(),r=dcp.dcpApplyTask(s,c1.capture_id,stamp),item=r['tasks-'+day][0];equal(item.text,c1.payload.title);equal(item.priority,'Medium');equal(item.source,'capture');equal(item.dcpCaptureId,c1.capture_id);
    equal(r.captureInbox.captures[c1.capture_id].status,'applied');equal(r.captureInbox.captures[c1.capture_id].target.id,item.id);
    const restored=JSON.parse(JSON.stringify({version:2,sd:r,sums:{},summaryIndex:[]}));dcp.validatePlannerSession(restored);assert(dcp.dcpApplyTask(restored.sd,c1.capture_id,stamp)===restored.sd);equal(restored.sd['tasks-'+day].length,1);
    const repeat=await importOne(restored.sd);assert(repeat===restored.sd);
  });
  await test('DCP same-title task is review-only; explicit link preserves native record',async()=>{
    const old={id:'native-one',text:c1.payload.title,notes:'keep native notes',priority:'High'};
    const s=await importOne({['tasks-'+day]:[old]}),review=dcp.dcpApplyTask(s,c1.capture_id,stamp);equal(review.captureInbox.captures[c1.capture_id].code,'POSSIBLE_DUPLICATE');equal(review['tasks-'+day],[old]);
    const matches=dcp.dcpTaskMatches(review,review.captureInbox.captures[c1.capture_id],dcp.dcpTaskFields(review.captureInbox.captures[c1.capture_id])),signature=dcp.dcpCanonical(matches.map(m=>[m.day,m.id,m.text,m.provenance]));
    const linked=dcp.dcpApplyTask(review,c1.capture_id,stamp,{kind:'link',signature,date:day,id:old.id});equal(linked['tasks-'+day],[old]);equal(linked.captureInbox.captures[c1.capture_id].status,'linked_existing');
    const separate=dcp.dcpApplyTask(review,c1.capture_id,stamp,{kind:'separate',signature});equal(separate['tasks-'+day].length,2);
    const stale=dcp.dcpApplyTask({...review,['tasks-'+day]:[{...old,text:'Changed title'}]},c1.capture_id,stamp,{kind:'separate',signature});equal(stale['tasks-'+day].length,1);equal(stale.captureInbox.captures[c1.capture_id].code,'STALE_TARGET');
  });
  await test('DCP existing native provenance after older-ledger restore prevents duplicate even after rename',async()=>{
    const s=await importOne(),r=dcp.dcpApplyTask(s,c1.capture_id,stamp),item={...r['tasks-'+day][0],text:'Native renamed'};
    const restored=await importOne({['tasks-'+day]:[item]});const review=dcp.dcpApplyTask(restored,c1.capture_id,stamp);equal(review['tasks-'+day].length,1);
    const matches=dcp.dcpTaskMatches(review,review.captureInbox.captures[c1.capture_id],dcp.dcpTaskFields(review.captureInbox.captures[c1.capture_id]));assert(matches[0].provenance);
    const prohibited=dcp.dcpApplyTask(review,c1.capture_id,stamp,{kind:'separate',signature:dcp.dcpCanonical(matches.map(m=>[m.day,m.id,m.text,m.provenance]))});equal(prohibited['tasks-'+day].length,1);
  });
  await test('DCP incomplete proposal can be resolved locally without changing immutable original',async()=>{
    const missing=capture('cap-synthetic-missing','task','create',{title:'Missing date',date:null});const s=await importOne({},packet('pkg-synthetic-missing',[missing]));
    equal(s.captureInbox.captures[missing.capture_id].code,'MISSING_FIELD');
    const r=dcp.dcpResolveTask(s,missing.capture_id,{title:'Resolved title',date:day,due_date:'2027-01-04',priority:'low',notes:'Fictional note'},stamp);
    equal(r.captureInbox.captures[missing.capture_id].proposal,missing);const applied=dcp.dcpApplyTask(r,missing.capture_id,stamp);equal(applied['tasks-'+day][0].dueDate,'2027-01-04');equal(applied['tasks-'+day][0].notes,'Fictional note');
  });
  await test('DCP linked or correction proposals never create standalone task',async()=>{
    const rows=[capture('cap-synthetic-dependent','task','create',{title:'Dependent',date:day},{depends_on:[c1.capture_id]}),capture('cap-synthetic-correct','task','create',{title:'Correction',date:day},{corrects_capture_id:c1.capture_id}),capture('cap-synthetic-parent','task','create',{title:'Child',date:day,parent_hint:'Master'})];
    const s=await importOne({},packet('pkg-synthetic-hints',rows));for(const row of rows){equal(s.captureInbox.captures[row.capture_id].status,'pending_review');equal(dcp.dcpTaskFields(s.captureInbox.captures[row.capture_id]),null);assert(!dcp.dcpApplyTask(s,row.capture_id,stamp)['tasks-'+day]);}
  });
  await test('DCP grouped task adapter requires local review, immutable master dependency and stable native IDs',async()=>{
    const master=capture('cap-master-synthetic','master_task','create',{title:'Fictional master',date:day});
    const child=capture('cap-child-synthetic','task','create',{title:'Fictional child',date:day,notes:'preserve'},{depends_on:[master.capture_id]});
    let state=await importOne({},packet('pkg-grouped-synthetic',[master,child]));
    equal(dcp.dcpGroupedCreateReview(state,state.captureInbox.captures[child.capture_id]),null);
    const review=dcp.dcpGroupedCreateReview(state,state.captureInbox.captures[master.capture_id]);
    assert(dcp.dcpApplyGroupedCreate(state,master.capture_id,stamp,{kind:'create',signature:'wrong'})===state);
    state=dcp.dcpApplyGroupedCreate(state,master.capture_id,stamp,{kind:'create',signature:review.signature});
    equal(state['tasks-'+day].length,1);assert(state['tasks-'+day][0].isMainTask);
    const follow=dcp.dcpGroupedCreateReview(state,state.captureInbox.captures[child.capture_id]);
    const parent=follow.parents[0];equal(parent.id,'dcp-task-'+master.capture_id);
    const decision={kind:'create',signature:follow.signature,parentDate:parent.date,parentId:parent.id};
    state=dcp.dcpApplyGroupedCreate(state,child.capture_id,stamp,decision);
    equal(state['tasks-'+day].length,2);equal(state['tasks-'+day][1].taskGroupId,state['tasks-'+day][0].taskGroupId);equal(state['tasks-'+day][1].notes,'preserve');
    assert(dcp.dcpApplyGroupedCreate(state,child.capture_id,stamp,decision)===state);
    dcp.dcpValidateLedger(JSON.parse(JSON.stringify(state.captureInbox)));
  });
  await test('DCP competing bodies in one package never select a winner or suppress independent work',async()=>{
    const child=capture('cap-conflict-child','task','complete',{task_hint:c1.payload.title,date:day},{depends_on:[c1.capture_id]});
    const sibling=capture('cap-safe-sibling');
    const pkg=packet('pkg-conflict-local',[c1,{...c1,payload:{title:'Other',date:day}},child,sibling]);
    const s=await importOne({},pkg);
    const rows=s.captureInbox.captures;
    equal(rows[c1.capture_id].proposal,null);
    equal(rows[child.capture_id].status,'pending_review');
    equal(dcp.dcpReceipt(s,pkg.package_id).captures.map(r=>r.status),['conflict','conflict','pending_review','pending_ready']);
    equal(dcp.dcpApplyTask(s,sibling.capture_id,stamp)['tasks-'+day].length,1);
    dcp.dcpValidateLedger(s.captureInbox);
  });
  await test('DCP conflict vetoes a stale master selection and dependent event, leaving independent work actionable',async()=>{
    const master=capture('cap-master-conflict','master_task','create',{title:'Original',date:day});
    const child=capture('cap-dependent-child','task','create',{title:'Child',date:day},{depends_on:[master.capture_id]});
    const event=capture('cap-dependent-event','calendar_event','create',{title:'Event',date:day,start_time:'09:00',duration_minutes:30},{depends_on:[master.capture_id]});
    let s=await importOne({},packet('pkg-conflict-start',[master,child]));
    const review=dcp.dcpGroupedCreateReview(s,s.captureInbox.captures[master.capture_id]);
    s=dcp.dcpApplyGroupedCreate(s,master.capture_id,stamp,{kind:'create',signature:review.signature});
    const prior=dcp.dcpGroupedCreateReview(s,s.captureInbox.captures[child.capture_id]);
    const conflict=packet('pkg-conflict-later',[{...master,payload:{date:day,title:'Different'}},event,c1]);
    s=await importOne(s,conflict);
    const restored=JSON.parse(JSON.stringify(s));
    const rows=restored.captureInbox.captures;
    equal(rows[master.capture_id].proposal,master);
    equal(dcp.dcpCalendarReview(restored,rows[event.capture_id],day),null);
    equal(dcp.dcpGroupedCreateReview(restored,rows[child.capture_id]),null);
    assert(dcp.dcpApplyGroupedCreate(restored,child.capture_id,stamp,{kind:'create',signature:prior.signature,parentDate:day,parentId:prior.parents[0].id})===restored);
    equal(dcp.dcpReceipt(restored,conflict.package_id).captures[1].code,'ID_CONTENT_CONFLICT');
    equal(dcp.dcpApplyTask(restored,c1.capture_id,stamp)['tasks-'+day].length,2);
    assert(await importOne(restored,conflict)===restored);
  });
  await test('DCP cross-package cycles, self references and incompatible destinations stay pending',async()=>{
    const change=(id,dep)=>capture(id,'task','update',{date:day,task_hint:c1.payload.title,title:'Revised'},{depends_on:[dep]});
    const a=change('cap-cycle-a','cap-cycle-b'),b=change('cap-cycle-b','cap-cycle-a'),self=change('cap-cycle-self','cap-cycle-self');
    const bad=capture('cap-wrong-kind','calendar_event','update',{event_hint:'Example',date:day,title:'New'},{depends_on:[c1.capture_id]});
    let s=await importOne({},packet('pkg-cycle-start',[a,c1]));
    s=dcp.dcpApplyTask(s,c1.capture_id,stamp);
    const good=change('cap-valid-edit',c1.capture_id);
    s=await importOne(s,packet('pkg-cycle-close',[b,self,bad,good]));
    const rows=s.captureInbox.captures;
    for(const q of [a,b,self]){
      equal(rows[q.capture_id].status,'pending_review');
      equal(dcp.dcpTaskChanges(s,rows[q.capture_id]),[]);
      equal(dcp.dcpDependencyIssue(s.captureInbox,q),'DEPENDENCY_CYCLE');
    }
    equal(dcp.dcpDependencyIssue(s.captureInbox,bad),'DEPENDENCY_PENDING');
    equal(dcp.dcpEventChanges(s,rows[bad.capture_id]),[]);
    equal(dcp.dcpTaskChanges(s,rows[good.capture_id]).length,1);
    dcp.dcpValidateLedger(s.captureInbox);
  });
  await test('DCP exact task review rechecks identity, applies native fields and completes once',async()=>{
    const change=capture('cap-change-task','task','update',{task_hint:'Example',date:day,title:'Edited',priority:'high',due_date:day,notes:'Synthetic'});
    const done=capture('cap-finish-task','task','complete',{task_hint:'Edited',date:day},{depends_on:[change.capture_id]});
    const key='tasks-'+day,original={[key]:[{text:'Example',id:12},{text:'Example',id:13}]};
    let s=await importOne(original,packet('pkg-task-change',[change,done]));
    const options=(s,c)=>dcp.dcpTaskChanges(s,s.captureInbox.captures[c.capture_id]);
    equal(options(s,done),[]);equal(options(s,change).length,2);
    const sig=options(s,change)[1].signature;
    const stale={...s,[key]:[...original[key].slice(0,1),{text:'Example',id:13,notes:'Changed'}]};
    assert(dcp.dcpApplyTaskChange(stale,change.capture_id,stamp,sig)===stale);
    s=dcp.dcpApplyTaskChange(s,change.capture_id,stamp,sig);
    equal(s[key],[original[key][0],{text:'Edited',id:13,priority:'High',dueDate:day,notes:'Synthetic'}]);
    const confirm=options(s,done)[0].signature;
    s=dcp.dcpApplyTaskChange(s,done.capture_id,stamp,confirm);
    equal(s['done-'+day],[13]);equal(s[key][1].completedAt,stamp);
    assert(dcp.dcpApplyTaskChange(s,done.capture_id,stamp,confirm)===s);
    dcp.dcpValidateLedger(JSON.parse(JSON.stringify(s.captureInbox)));
  });
  await test('DCP calendar requires explicit exact task, rejects stale choices and preserves event identity on move',async()=>{
    const create=capture('cap-linked-event','calendar_event','create',{title:'Planning',task_hint:'Example',date:day,start_time:'10:00',duration_minutes:30});
    const dest='2027-01-01';
    const move=capture('cap-update-event','calendar_event','update',{date:day,event_hint:'Example',target_date:dest,start_time:'11:00',end_time:'11:30'},{depends_on:[create.capture_id]});
    let s=await importOne({['tasks-'+day]:[{text:'Example',id:12},{text:'Example',id:13}]},packet('pkg-linked-event',[create,move]));
    const row=s.captureInbox.captures[create.capture_id],tasks=dcp.dcpCalendarTasks(s,row,day);
    equal(tasks.length,2);equal(dcp.dcpCalendarReview(s,row,day),null);
    const early={...row,proposal:{...create,payload:{...create.payload,start_time:'02:00'}}};
    equal(dcp.dcpCalendarReview(s,early,day,tasks[0]),null);
    const task=tasks[1],review=dcp.dcpCalendarReview(s,row,day,task);
    const decision={kind:'create',task,signature:review.signature};
    assert(dcp.dcpApplyCalendarCreate(s,row.id,stamp,day,{...decision,task:tasks[0]})===s);
    s=dcp.dcpApplyCalendarCreate(s,row.id,stamp,day,decision);
    const changes=s=>dcp.dcpEventChanges(s,s.captureInbox.captures[move.capture_id]);
    const choice=changes(s)[0],key='time-'+day,to='time-'+dest;
    const blocked={...s,[to]:{[choice.slots[0]]:[{text:'Example'}]}};
    equal(changes(blocked),[]);
    const edited={...s,[key]:{...s[key],[review.slots[0]]:[{...choice.item,timerDraftEnabled:true}]}};
    equal(changes(edited),[]);
    const overlap={...s,[to]:{[choice.slots[0]]:[{text:'Unrelated'}]}};
    const apply=(state,sig,ok)=>dcp.dcpApplyEventChange(state,move.capture_id,stamp,sig,ok);
    assert(apply(overlap,choice.signature,true)===overlap);
    const sig=changes(overlap)[0].signature;
    assert(apply(overlap,sig,false)===overlap);
    s=apply(overlap,sig,true);
    equal(s[key],{});equal(s[to][choice.slots[0]].length,2);
    equal(s[to][choice.slots[1]][0].itemId,task.id);
    equal(dcp.dcpTarget(s,s.captureInbox.captures[row.id]),{kind:'calendar_event',date:dest,id:review.eventId});
    assert(apply(s,sig,true)===s);
    dcp.dcpValidateLedger(JSON.parse(JSON.stringify(s.captureInbox)));
  });
  await test('DCP calendar exact slots and overlap review are atomic and idempotent',async()=>{
    const event=capture('cap-calendar-synthetic','calendar_event','create',{title:'Fictional event',date:day,start_time:'09:00',end_time:'09:30',duration_minutes:30});
    const nonSlot=capture('cap-calendar-offgrid','calendar_event','create',{title:'Off grid',date:day,start_time:'09:01',end_time:'09:30'});
    let state=await importOne({},packet('pkg-calendar-synthetic',[event,nonSlot]));
    let review=dcp.dcpCalendarReview(state,state.captureInbox.captures[event.capture_id],day);equal(review.slots.length,2);
    state={...state,['time-'+day]:{[review.slots[0]]:[{text:'Other event'}]}};
    assert(dcp.dcpApplyCalendarCreate(state,event.capture_id,stamp,day,{kind:'create',signature:review.signature})===state);
    review=dcp.dcpCalendarReview(state,state.captureInbox.captures[event.capture_id],day);
    assert(dcp.dcpApplyCalendarCreate(state,event.capture_id,stamp,day,{kind:'create',signature:review.signature})===state);
    const decision={kind:'create',signature:review.signature,overlap:true};
    state=dcp.dcpApplyCalendarCreate(state,event.capture_id,stamp,day,decision);
    equal(state['time-'+day][review.slots[0]].length,2);equal(state['time-'+day][review.slots[1]].length,1);
    assert(dcp.dcpApplyCalendarCreate(state,event.capture_id,stamp,day,decision)===state);
    equal(dcp.dcpTarget(state,state.captureInbox.captures[event.capture_id]).kind,'calendar_event');dcp.dcpValidateLedger(JSON.parse(JSON.stringify(state.captureInbox)));
    equal(dcp.dcpCalendarReview(state,state.captureInbox.captures[nonSlot.capture_id],day),null);
  });
  await test('DCP mixed invalid rows retain metadata only; valid sibling remains actionable',async()=>{
    const bad=capture('cap-synthetic-bad','settings','update',{private:'Fictional rejected text'}),wrong=capture('cap-synthetic-wrong','task','create',{title:'Fictional rejected field',execute:'do not execute'});
    const s=await importOne({},packet('pkg-synthetic-bad',[c1,bad,wrong,{bad:'Fictional rejected raw'}]));equal(s.captureInbox.captures[bad.capture_id].status,'rejected');equal(s.captureInbox.captures[wrong.capture_id].proposal,null);
    assert(!JSON.stringify(s).includes('Fictional rejected'));equal(s.captureInbox.captures[c1.capture_id].status,'pending_ready');dcp.validatePlannerSession({sd:s});
  });
  await test('DCP strict JSON rejects duplicate keys, dangerous prototype keys, oversized, malformed, nonfinite or deep input',async()=>{
    for(const raw of ['{"x":1,"x":2}','{"x":{"__proto__":false}}','{"x":{"\\u0063onstructor":false}}','{"x":1e999}','{"x":','['.repeat(15)+'0'+']'.repeat(15),'x'.repeat(262145)])await rejects(()=>dcp.dcpStrictJson(raw));
    await rejects(()=>parse({...one,version:'9.0'}));await rejects(()=>parse({...one,captures:[c1,c1]}));
    await rejects(()=>parse({...one,captures:Array.from({length:101},(_,i)=>capture('cap-synthetic-'+i.toString().padStart(3,'0')))}));
  });
  await test('DCP invalid time/date, duration mismatch and dependency cycle diagnostics',async()=>{
    const rows=[capture('cap-synthetic-invalid-date','task','create',{title:'Bad date',date:'2026-02-30'}),capture('cap-synthetic-interval','timer_session','create',{date:day,start_time:'10:00',end_time:'09:30',duration_minutes:30,timer_hint:'Meetings'}),capture('cap-synthetic-cycle1','task','create',{title:'A',date:day},{depends_on:['cap-synthetic-cycle2']}),capture('cap-synthetic-cycle2','task','create',{title:'B',date:day},{depends_on:['cap-synthetic-cycle1']})];
    const p=await parse(packet('pkg-synthetic-cycle',rows));equal(p.rows.map(r=>r.code),['INVALID_ROW','INVALID_ROW','DEPENDENCY_CYCLE','DEPENDENCY_CYCLE']);
  });
  await test('DCP manual capture idempotent, reversible dismissal and local task creation',()=>{
    const id='local-fictional-001';const s=dcp.dcpManual({},id,'Fictional manual idea','task',stamp,day);assert(dcp.dcpManual(s,id,'Fictional manual idea','task',stamp,day)===s);
    const dismissed=dcp.dcpDismiss(s,id,stamp);equal(dismissed.captureInbox.captures[id].status,'dismissed');const restored=dcp.dcpDismiss(dismissed,id,stamp,true);equal(restored.captureInbox.captures[id].status,'pending_local');
    const applied=dcp.dcpApplyTask(restored,id,stamp);equal(applied['tasks-'+day].length,1);assert(dcp.dcpDismiss(applied,id,stamp)===applied);dcp.validatePlannerSession({sd:applied});
  });
  await test('DCP receipt excludes payload, data paths and native target identity',async()=>{
    const s=dcp.dcpApplyTask(await importOne(),c1.capture_id,stamp);const r=dcp.dcpReceipt(s,one.package_id);equal(Object.keys(r),['protocol','version','package_id','received_at','captures']);equal(r.captures[0],{capture_id:c1.capture_id,status:'applied'});assert(!JSON.stringify(r).includes(c1.payload.title));assert(!JSON.stringify(r).includes('dcp-task-'));
  });
  await test('DCP ledger validates old snapshots and rejects corrupted references and invalid status/target',async()=>{
    dcp.validatePlannerSession({sd:{['tasks-'+day]:[]}});const s=await importOne();dcp.validatePlannerSession({sd:s});
    const broken=JSON.parse(JSON.stringify(s));delete broken.captureInbox.captures[c1.capture_id];await rejects(()=>dcp.validatePlannerSession({sd:broken}));
    const altered=JSON.parse(JSON.stringify(s));altered.captureInbox.captures[c1.capture_id].status='applied';await rejects(()=>dcp.validatePlannerSession({sd:altered}));
    const extra={...s,captureInbox:{...s.captureInbox,unknown:'unexpected'}};await rejects(()=>dcp.validatePlannerSession({sd:extra}));
  });
  await test('DCP day history restore leaves global intake ledger untouched',async()=>{
    const s=await importOne();assert(s.captureInbox);const historySrc=source.slice(source.indexOf('function restorePlannerHistory('),source.indexOf('function plannerDaySnapshot('));assert(historySrc.includes('const next={...state,')&&historySrc.includes('{...state,')&&!historySrc.includes('captureInbox'));
    assert(source.includes("if(inbox||terms)store.setItem")&&source.includes("{captureInbox:inbox}")&&source.includes("{terminologyLibrary:terms}"));
  });

  await test('Objective metadata accepts legacy, empty and linked projects', () => {
    const milestone = {id:'m',type:'milestone',title:'Milestone'};
    assert(api.validProjectObjectives({items:[milestone]}));
    assert(api.validProjectObjectives({objectives:[],items:[{...milestone,objectiveId:null}]}));
    assert(api.validProjectObjectives({objectives:[{id:'o',title:'Objective'}],items:[{...milestone,objectiveId:'o'}]}));
  });
  await test('Objective metadata rejects duplicate IDs, malformed records and invalid links', () => {
    const o={id:'o',title:'Objective'}, m={id:'m',type:'milestone',objectiveId:'o'};
    for (const project of [{objectives:[o,o],items:[]},{objectives:[{...o,title:''}],items:[]},
      {objectives:null,items:[]},{objectives:[],items:[m]},
      {objectives:[o],items:[{...m,type:'task'}]}]) assert(!api.validProjectObjectives(project));
  });
  await test('Objective migration preserves legacy project data and does not mutate input', () => {
    const legacy=[{id:7,title:'Legacy',archived:true,items:[{id:8,type:'milestone',title:'M',steps:[{id:9,text:'Step',done:true}]},{id:10,type:'task',text:'Task',done:true}]}];
    const before=JSON.stringify(legacy), migrated=api.migrateProjectObjectives(legacy);
    equal(JSON.stringify(legacy),before);
    equal(migrated,[{...legacy[0],objectives:[],items:[{...legacy[0].items[0],objectiveId:null},legacy[0].items[1]]}]);
    assert(api.validProjectObjectives(migrated[0]));
    equal(api.migrateProjectObjectives(migrated),migrated);
  });
  await test('Objective migration preserves existing assignments and unknown department buckets', () => {
    const linked={id:'p',title:'P',objectives:[{id:'o',title:'O'}],items:[{id:'m',type:'milestone',title:'M',objectiveId:'o'}]};
    const buckets={custom:[linked],empty:[],legacy:[{id:'old',items:[]}],metadata:'keep'};
    const result=api.migrateDepartmentProjectObjectives(buckets);
    equal(result,{...buckets,legacy:[{id:'old',items:[],objectives:[]}]});
    equal(api.migrateDepartmentProjectObjectives(result),result);
    equal(api.migrateProjectObjectives([{...linked,objectives:null}])[0].objectives,null);
  });
  await test('Personal and department project load/save paths apply migration', () => {
    const records=new Map();
    const store={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
    const helpers=new Function('store','migrateProjectObjectives','migrateDepartmentProjectObjectives',source.slice(source.indexOf('const loadProjects ='),source.indexOf('const loadDeptLog ='))+';return {loadProjects,saveProjects,loadDeptProjects,saveDeptProjects};')(store,api.migrateProjectObjectives,api.migrateDepartmentProjectObjectives);
    const legacy=[{id:'p',title:'P',items:[{id:'m',type:'milestone',title:'M'}]}];
    records.set('dps-projects',JSON.stringify(legacy));records.set('dps-dept-projects',JSON.stringify({custom:legacy}));
    const personal=helpers.loadProjects(), dept=helpers.loadDeptProjects();
    equal(records.get('dps-projects'),JSON.stringify(legacy));equal(records.get('dps-dept-projects'),JSON.stringify({custom:legacy}));
    helpers.saveProjects(personal);helpers.saveDeptProjects(dept);
    equal(JSON.parse(records.get('dps-projects')),personal);equal(JSON.parse(records.get('dps-dept-projects')),dept);
    equal(personal[0].items[0].objectiveId,null);equal(dept.custom[0].objectives,[]);
  });
  await test('Objective CRUD preserves project content and validates edits', () => {
    const p={id:'p',items:[{id:'m',type:'milestone',objectiveId:null}],objectives:[]};
    const created=api.changeProjectObjective(p,'create','o','  Goal  ',' Details ');
    equal(created.objectives,[{id:'o',title:'Goal',description:'Details'}]);
    equal(p.objectives,[]);assert(created.items===p.items);
    assert(api.changeProjectObjective(created,'create','o','Duplicate','')===created);
    assert(api.changeProjectObjective(created,'edit','o',' ','')===created);
    const edited=api.changeProjectObjective(created,'edit','o','Revised','');
    equal(edited.objectives,[{id:'o',title:'Revised',description:''}]);assert(api.validProjectObjectives(edited));
  });
  await test('Objective deletion unassigns linked milestones without deleting work', () => {
    const p={objectives:[{id:1,title:'Goal'},{id:2,title:'Other'}],items:[{id:'m',type:'milestone',objectiveId:'1',steps:[{id:'s',done:true}]},{id:'n',type:'milestone',objectiveId:2},{id:'t',type:'task',done:true}]};
    const next=api.changeProjectObjective(p,'delete',1);
    equal(next.objectives,[p.objectives[1]]);equal(next.items,[{...p.items[0],objectiveId:null},p.items[1],p.items[2]]);
    equal(p.items[0].objectiveId,'1');assert(api.validProjectObjectives(next));
    assert(api.changeProjectObjective(next,'delete',1)===next);
  });
  await test('Objective editor is wired into both project views', () => {
    equal(source.split('React.createElement(ProjectObjectivesControl, {key: String(selected.id), project: selected, onChange: changes => updateProject(selected.id, changes)})').length-1,2);
  });
  await test('Milestone assignment, reassignment and removal preserve work and order', () => {
    const m={id:'m',type:'milestone',objectiveId:null,done:true,completedAt:'2026-12-31',steps:[{id:'s',done:true}]};
    const t={id:'t',type:'task',done:false};
    const p={objectives:[{id:1,title:'One'},{id:'2',title:'Two'}],items:[m,t]};
    const a=api.assignMilestoneObjective(p,'m','1');
    equal(a.items,[{...m,objectiveId:1},t]); assert(a.items[0].steps===m.steps); assert(a.items[1]===t);
    const b=api.assignMilestoneObjective(a,'m','2'); equal(b.items[0].objectiveId,'2');
    assert(api.assignMilestoneObjective(b,'m','2')===b);
    const c=api.assignMilestoneObjective(b,'m',null); equal(c,p); assert(api.validProjectObjectives(c)); equal(m.objectiveId,null);
  });
  await test('Milestone assignment rejects unknown objectives, tasks and invalid projects', () => {
    const p={objectives:[{id:'o',title:'One'}],items:[{id:'m',type:'milestone'},{id:'t',type:'task'}]};
    for(const [id,o] of [['m','foreign'],['t','o'],['missing','o'],['m',undefined]]) assert(api.assignMilestoneObjective(p,id,o)===p);
    const invalid={...p,objectives:null}; assert(api.assignMilestoneObjective(invalid,'m',null)===invalid);
  });
  await test('Both project views wire milestone assignment to shared control and persistence', () => {
    equal(source.split('assignMilestoneObjective(selected, item.id, objectiveId)').length-1,2);
    equal(source.split('if (next !== selected) updateItems(selected.id, next.items)').length-1,2);
    assert(source.includes("'aria-label': 'Objective for ' + milestone.title"));
  });
  await test('Hierarchy groups every item once, preserving order and empty objectives', () => {
    const p={objectives:[{id:1,title:'One'},{id:2,title:'Empty'}],items:[{id:'a',type:'milestone',objectiveId:'1'},{id:'t',type:'task'},{id:'b',type:'milestone',objectiveId:1},{id:'c',type:'milestone'}]};
    const groups=api.projectHierarchyGroups(p);
    equal(groups.map(g=>g.items.map(i=>i.id)),[['a','b'],[],['t','c']]);
    assert(groups[0].items[0]===p.items[0]);
    equal(api.projectHierarchyGroups({items:p.items})[0].items,p.items);
  });
  await test('Sibling reorder preserves unrelated positions and data', () => {
    const items=[{id:'a'},{id:'x'},{id:'b'}];
    equal(api.moveProjectHierarchyItem({},items[0],items[2],items),[items[2],items[1],items[0]]);
    assert(api.moveProjectHierarchyItem({},items[0],undefined,items)===items);
    equal(items.map(i=>i.id),['a','x','b']);
  });
  await test('Both project views use shared nested hierarchy renderer', () => {
    equal(source.split('renderProjectHierarchy(selected, groupItems =>').length-1,2);
  });
  await test('Objective progress counts completed assigned milestones once, including legacy done flags', () => {
    const items=[{type:'milestone',status:'done',done:true},{type:'milestone',done:true},{type:'milestone',status:'in-progress',steps:[{done:true},{done:false}]},{type:'task',done:true}];
    equal(api.objectiveProgress(items),{total:3,done:2,pct:67});
    equal(api.objectiveProgress([]),{total:0,done:0,pct:0});
    equal(api.objectiveProgress(items.slice(0,2)),{total:2,done:2,pct:100});
  });
  await test('Objective progress follows assignment and completion changes without mutating records', () => {
    const p={objectives:[{id:'a',title:'A'},{id:'b',title:'B'}],items:[{id:'m',type:'milestone',objectiveId:'a',done:true},{id:'n',type:'milestone',objectiveId:'a',done:false},{id:'x',type:'milestone',done:true}]};
    const progress=p=>api.projectHierarchyGroups(p).slice(0,2).map(g=>api.objectiveProgress(g.items));
    equal(progress(p),[{total:2,done:1,pct:50},{total:0,done:0,pct:0}]);
    equal(progress(api.assignMilestoneObjective(p,'m','b')),[{total:1,done:0,pct:0},{total:1,done:1,pct:100}]);
    equal(progress({...p,items:p.items.map(i=>i.id==='n'?{...i,done:true}:i)})[0],{total:2,done:2,pct:100});
    equal(p.items[1].done,false);
  });
  await test('Shared hierarchy displays objective progress only for objective groups', () => {
    assert(extract('renderProjectHierarchy').includes('group.objective ? renderObjectiveProgress(group.items) : null'));
    equal(source.split('renderProjectHierarchy(selected, groupItems =>').length-1,2);
  });
  return results;
}

import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const htmlPath = process.argv[2] ?? fileURLToPath(new URL('./DPS.html', import.meta.url));
  const fixturePath = process.argv[3] ?? fileURLToPath(new URL('./dps-fake-test-data.json', import.meta.url));
  const source = readFileSync(htmlPath, 'utf8');
  const fixture = existsSync(fixturePath) ? JSON.parse(readFileSync(fixturePath, 'utf8')) : null;
  const results = await runDpsRegression(source, fixture);
  const scripts = [...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  const meta = source.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/i)?.[0] ?? '';
  const declared = [...meta.matchAll(/sha256-([^']+)/g)].map(match => match[1]);
  const calculated = scripts.map(match => createHash('sha256').update(match[1].replace(/\r\n?/g, '\n')).digest('base64'));
  const matches = declared.length === scripts.length && calculated.every((hash, i) => hash === declared[i]);
  results.push({ name: 'All six CSP script hashes match', pass: matches });
  for (const result of results) console.log((result.pass ? 'PASS' : 'FAIL') + '  ' + result.name + (result.error ? ': ' + result.error : ''));
  console.log(results.filter(x => x.pass).length + '/' + results.length + ' passed');
  if (!fixture) console.warn('Fictional import fixture unavailable: fixture check skipped.');
  if (results.some(x => !x.pass)) process.exitCode = 1;
}
