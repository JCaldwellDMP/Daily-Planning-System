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
    const start = source.indexOf('\nfunction ' + name + '(');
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
  const names = ['isRecord','isPlannerDate','isTaskId','checkSafeData','validatePlannerSession','validateStoredValue',
    'plannerTaskSources','plannerTaskLinkIndex','linkedPlannerTaskKeys','plannerIdentityKeys','plannerTaskIdentitySet','hasPlannerIdentity',
    'latestTaskDayBefore','unfinishedCarrySources','carryOpenPlannerTasks','resolveTaskDeferrals','repairMovedDeferrals',
    'plannerTaskGroupsForDate','restoreDeferredPlannerSubtask','removeCompletedCarryovers','plannerTimerElapsed','adjustPlannerTimer','togglePlannerTimer'];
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
  const def={id:'training',key:'train',logType:'Training'}, start=Date.UTC(2026,11,18,14,0);
  await test('Timer display advances without mutating persistent state; start/stop records duration', () => {
    const s=api.togglePlannerTimer({},t,def,start,'log').state, before=JSON.stringify(s);
    equal(api.plannerTimerElapsed(s,t,'train',start+10*60000),600000);
    equal(JSON.stringify(s),before);
    const stopped=api.togglePlannerTimer(s,t,def,start+10*60000,'log');
    equal(stopped.log.duration,10); equal(stopped.state['trainRun-'+t],false);
    equal(stopped.state['timerLogs-'+t].length,1);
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
    const s={['trainRun-'+p]:true,['trainStart-'+p]:start,['trainMs-'+p]:8*60000};
    equal(api.plannerTimerElapsed(s,p,'train',start+5*60000),8*60000);
    equal(api.plannerTimerElapsed(s,t,'train',start+5*60000),0);
    equal(api.plannerTimerElapsed(s,p,'train',start+10*60000),10*60000);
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
      return { async getFile() { const f=files.get(name); if(!f) throw Object.assign(new Error('missing'),{name:'NotFoundError'}); return {lastModified:f.mod}; },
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
