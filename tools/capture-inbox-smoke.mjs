import {rehearse,editorChecks,projectImportAcceptance} from './release-hardening.mjs';
// Fictional, isolated Chromium tests: sample session and real origin-private file handles.
// Only the isolated browser context's origin-private storage is used, never a user folder.
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.DPS_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.DPS_BROWSER_PATH&&{executablePath:process.env.DPS_BROWSER_PATH})});
const url='http://127.0.0.1:8765/DPS.html';
const day='2026-12-30',stamp='2026-12-30T16:30:00-06:00';
const task=(id,title,date=day)=>({capture_id:id,type:'task',action:'create',payload:{title,date,priority:'medium'}});
const event={capture_id:'cap-smoke-event1',type:'calendar_event',action:'create',payload:{title:'Fictional pending event',date:day,start_time:'10:00',end_time:'10:30',duration_minutes:30,timer_requested:true}};
const make=(id,captures)=>({protocol:'DCP',version:'1.0',source:'Fictional browser test',package_id:id,created_at:stamp,captures});
const base=make('pkg-smoke-base1',[task('cap-smoke-task1','Fictional capture task'),event,task('cap-smoke-missing1','Fictional needs date',null)]);
const newProject=(kind,suffix)=>{
 const prefix='cap-newproj-'+suffix,group='grp-newproj-'+suffix,title='Fictional batch '+suffix,common={project_kind:kind,project_hint:title};
 const row=(id,type,action,payload,parent)=>({capture_id:prefix+'-'+id,type,action,payload,group_id:group,...(parent?{depends_on:[prefix+'-'+parent]}:{})});
 return make('pkg-newproj-'+suffix,[
   row('root','project','create',{title,project_kind:kind,import_mode:'hierarchy',notes:'Fictional project notes',created_date:'2025-01-01'}),
   row('goal','objective','create',{...common,title:'Fictional batch goal'},'root'),
   row('stage','milestone','create',{...common,title:'Fictional batch stage',objective_hint:'Fictional batch goal',due_date:'2025-02-01'},'goal'),
   row('task','task','create_in_project',{...common,title:'Fictional batch task',objective_hint:'Fictional batch goal',milestone_hint:'Fictional batch stage',completed:true,completed_date:'2025-01-15'},'stage'),
   row('child','task','create_in_project',{...common,title:'Fictional batch child',objective_hint:'Fictional batch goal',milestone_hint:'Fictional batch stage',parent_hint:'Fictional batch task',completed:true},'task')
 ]);
};
async function setup(sample){
 const context=await browser.newContext({viewport:{width:1366,height:768},timezoneId:'America/Chicago'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 page.on('dialog',d=>page.keepDraft?d.dismiss():d.accept());
 if(!sample)await page.addInitScript(()=>{
   window.showDirectoryPicker=async()=>{const root=await navigator.storage.getDirectory();return root.getDirectoryHandle('fictional-dps-review',{create:true});};
 });
 await page.goto(url);
 if(sample)await page.getByRole('button',{name:'Explore with sample data'}).click({timeout:20000});
 else{try{await page.getByRole('button',{name:'Choose a data folder',exact:true}).click({timeout:20000});await page.getByRole('button',{name:'Start fresh (empty)',exact:true}).click({timeout:20000});}catch(e){console.log('Isolated folder setup diagnostics:',JSON.stringify(errors),(await page.locator('body').innerText()).slice(-1800));await context.close();throw e;}}
 await page.locator('.dps-planner-header').waitFor({timeout:20000});
 const open=async()=>{await page.getByRole('button',{name:'Capture Inbox',exact:true}).click();await page.getByRole('dialog',{name:'Capture Inbox'}).waitFor();};
 const dialog=()=>page.getByRole('dialog',{name:'Capture Inbox'});
 const tab=async name=>dialog().getByRole('button',{name,exact:true}).click();
 const close=async()=>dialog().getByRole('button',{name:'Close Capture Inbox'}).click();
 const row=title=>dialog().locator('.dps-capture-row').filter({has:page.getByRole('button',{name:new RegExp('^'+title)})});
 const expand=async title=>row(title).locator('.dps-capture-row-toggle').click();
 const importPacket=async(p,expect='Package received')=>{
   await tab('Import');await dialog().getByLabel('DCP package',{exact:true}).fill(JSON.stringify(p));
   await dialog().getByRole('button',{name:'Preview package',exact:true}).click();await dialog().getByRole('button',{name:'Import package',exact:true}).click();
   await dialog().getByText(expect,{exact:false}).waitFor({timeout:20000});
 };
 return {context,page,errors,open,dialog,tab,close,row,expand,importPacket};
}
let session;
try {
 session=await setup(true);
 let {page,errors,open,dialog,tab,close,row,expand,importPacket}=session;
 await open();page.keepDraft=true;
 for(const [view,label] of [['Import','DCP package'],['Quick Capture','Capture text']]){
   await tab(view);const input=dialog().getByLabel(label,{exact:true});
   await input.fill('Synthetic draft');await close();assert.equal(await input.inputValue(),'Synthetic draft');await input.fill('');
 }
 page.keepDraft=false;await close();
 await open();await importPacket(base);
 await row('Fictional capture task').getByText('Ready',{exact:true}).waitFor();
 await row('Fictional pending event').getByText('Needs review',{exact:true}).waitFor();
 await expand('Fictional capture task');await row('Fictional capture task').getByRole('button',{name:'Create task',exact:true}).click();
 await dialog().getByText('Review updated',{exact:false}).waitFor();
 await tab('History');await row('Fictional capture task').getByText('Task created',{exact:true}).waitFor();
 await dialog().getByText('Sample sessions do not produce durable receipts.').waitFor();
 await expand('Fictional capture task');await row('Fictional capture task').getByRole('button',{name:'Open To-Do task'}).click();
 await page.getByRole('dialog',{name:'Capture Inbox'}).waitFor({state:'hidden'});
 await page.getByText('Fictional capture task',{exact:true}).first().waitFor();
 await open();await expand('Fictional needs date');await row('Fictional needs date').getByRole('button',{name:'Edit task details'}).click();
 await row('Fictional needs date').getByLabel('Plan date',{exact:true}).fill(day);
 page.keepDraft=true;
 await expand('Fictional needs date');await tab('History');await close();
 assert.equal(await dialog().getByLabel('Plan date',{exact:true}).inputValue(),day);
 page.keepDraft=false;
 await row('Fictional needs date').getByRole('button',{name:'Save task details'}).click();
 await row('Fictional needs date').getByText('Ready',{exact:true}).waitFor();
 await row('Fictional needs date').getByRole('button',{name:'Create task',exact:true}).click();
 await dialog().getByText('Review updated',{exact:false}).waitFor();
 await expand('Fictional pending event');await row('Fictional pending event').getByRole('button',{name:'Dismiss',exact:true}).click();
 await dialog().getByText('Capture dismissed',{exact:false}).waitFor();await tab('History');await expand('Fictional pending event');
 await row('Fictional pending event').getByRole('button',{name:'Restore to Inbox'}).click();
 await dialog().getByText('Capture restored',{exact:false}).waitFor();
 await importPacket(make('pkg-smoke-batch1',[task('cap-smoke-batch1','Fictional batch unique'),task('cap-smoke-batch2','Fictional capture task')]));
 await dialog().getByRole('button',{name:'Select ready (up to 25)',exact:true}).click();
 await dialog().getByRole('button',{name:'Create selected tasks (2)',exact:true}).click();
 await dialog().getByText('Selected captures reviewed',{exact:false}).waitFor();
 await row('Fictional capture task').getByText('Needs review',{exact:true}).waitFor();
 await dialog().getByLabel('Search captures',{exact:true}).fill('Fictional pending event');
 await row('Fictional pending event').getByText('Needs review',{exact:true}).waitFor();
 assert.equal(await dialog().locator('.dps-capture-row').count(),1);await dialog().getByLabel('Search captures',{exact:true}).fill('');
 await tab('History');await row('Fictional batch unique').getByText('Task created',{exact:true}).waitFor();
 const changed='Fictional revised task';
 await importPacket(make('pkg-smoke-edits',[
   {capture_id:'cap-smoke-edit1',type:'task',action:'update',payload:{date:day,task_hint:'Fictional batch unique',title:changed}},
   {capture_id:'cap-smoke-book1',type:'calendar_event',action:'create',payload:{date:day,title:'Fictional schedule',task_hint:changed,start_time:'19:00',duration_minutes:30}},
   {capture_id:'cap-smoke-move1',type:'calendar_event',action:'update',payload:{date:day,event_hint:changed,start_time:'19:30',end_time:'20:00'}},
   {capture_id:'cap-smoke-done1',type:'task',action:'complete',payload:{date:day,task_hint:changed}}
 ]));
 for(const [id,action] of [['edit1','Update task'],['book1','Create calendar event'],['move1','Update calendar event'],['done1','Confirm task completion']]){
   const search=dialog().getByLabel('Search captures',{exact:true});
   await search.fill('cap-smoke-'+id);
   const entry=dialog().locator('.dps-capture-row');
   await entry.locator('.dps-capture-row-toggle').click();
   await entry.getByRole('button',{name:action,exact:true}).click({timeout:8000});
   await entry.waitFor({state:'detached',timeout:8000});
   await search.fill('');
 }
 await tab('History');
 for(const result of ['Task updated','Calendar event created','Calendar event updated','Task completed'])await dialog().getByText(result,{exact:true}).waitFor();
 console.log('PASS reviewed native task update, exact linked event, reschedule and completion');
 await importPacket(make('pkg-ambiguous-names',[task('cap-ambiguity-one','Fictional capture task'),task('cap-ambiguity-two','Fictional capture task')]));
 const filterId=dialog().getByLabel('Search captures',{exact:true});
 await filterId.fill('cap-ambiguity-one');await expand('Fictional capture task');
 await dialog().getByRole('button',{name:'Keep separate task'}).click();
 await dialog().getByText(/Review updated/).waitFor();
 await filterId.fill('cap-ambiguity-two');await expand('Fictional capture task');
 for(const id of ['cap-smoke-task1','cap-ambiguity-one'])
   await dialog().getByRole('button',{name:new RegExp('^Use existing task.*ID dcp-task-'+id)}).waitFor();
 await filterId.fill('');
 await tab('Quick Capture');const quickInput=dialog().getByPlaceholder('What do you want to remember?');await quickInput.fill('Fictional local note');
 assert.equal(await quickInput.inputValue(),'Fictional local note');await quickInput.press('Control+Enter');
 await dialog().waitFor({state:'hidden'});
 await open();await row('Fictional local note').getByText('Local capture',{exact:true}).waitFor();
 await tab('Quick Capture');await dialog().getByLabel('Quick Capture shortcut (opt-in)').selectOption('Alt+Shift+I');
 await dialog().getByText('Shortcut preference saved',{exact:false}).waitFor();await close();
 await page.keyboard.press('Alt+Shift+i');await dialog().getByLabel('Capture text',{exact:true}).waitFor();await close();
 await open();await tab('Import');await dialog().getByLabel('DCP package',{exact:true}).fill('{"protocol":"DCP","protocol":"OTHER"}');
 await dialog().getByRole('button',{name:'Preview package'}).click();await dialog().getByRole('alert').waitFor();assert.match(await dialog().getByRole('alert').innerText(),/Invalid JSON/);
 await dialog().getByRole('button',{name:'Clear',exact:true}).click();
 await page.setViewportSize({width:600,height:820});assert.ok(await dialog().evaluate(el=>el.getBoundingClientRect().width<=innerWidth));await close();
 assert.deepEqual(errors,[]);
 console.log('PASS sample Capture Inbox preview, native task creation, missing date edit, dismiss/restore, quick-save/shortcut, invalid JSON, narrow modal and sample receipt boundary');

 // Run reviewed hierarchy captures against both sample project types (no real data).
 await page.setViewportSize({width:1366,height:768});
 await open();
 const hierarchyCapture=(id,type,action,payload)=>({capture_id:id,type,action,payload});
 for(const [kind,project] of [['personal','Prepare a coaching guide'],['department','Refresh the onboarding checklist']]){
   const prefix='cap-hierarchy-'+kind, dest={project_kind:kind,project_hint:project};
   const goal='Fictional '+kind+' objective', stage='Fictional '+kind+' milestone', parent='Fictional '+kind+' task', child='Fictional '+kind+' subtask';
   const hierarchy=make('pkg-hierarchy-'+kind,[
     hierarchyCapture(prefix+'-goal','objective','create',{...dest,title:goal}),
     hierarchyCapture(prefix+'-stage','milestone','create',{...dest,title:stage,objective_hint:goal}),
     hierarchyCapture(prefix+'-task','task','create_in_project',{...dest,title:parent,objective_hint:goal,milestone_hint:stage}),
     hierarchyCapture(prefix+'-child','task','create_in_project',{...dest,title:child,objective_hint:goal,milestone_hint:stage,parent_hint:parent})
   ]);
   await importPacket(hierarchy);
   for(const suffix of ['goal','stage','task','child']){
     const search=dialog().getByLabel('Search captures',{exact:true});
     await search.fill(prefix+'-'+suffix);
     const entry=dialog().locator('.dps-capture-row');
     await entry.locator('.dps-capture-row-toggle').click();
     await entry.getByText('Exact project match: '+project,{exact:true}).waitFor();
     await entry.getByRole('button',{name:'Confirm project change',exact:true}).click();
     await dialog().getByText('Project operation saved.',{exact:false}).waitFor();
     await search.fill('');
   }
   await tab('History');
   const search=dialog().getByLabel('Search captures',{exact:true});
   await search.fill(prefix);
   assert.equal(await dialog().getByText('Project change applied',{exact:true}).count(),4);
   await search.fill('');
   await importPacket(hierarchy);
   await tab('History');
   await search.fill(prefix);
   assert.equal(await dialog().getByText('Project change applied',{exact:true}).count(),4);
   await search.fill('');
   const result=await page.evaluate(({kind,project})=>{
     const projects=kind==='personal'?loadProjects():Object.values(loadDeptProjects()).flat();
     return projects.find(p=>p.title===project);
   },{kind,project});
   assert.equal(result.objectives.filter(o=>o.title===goal).length,1);
   const objective=result.objectives.find(o=>o.title===goal);
   const milestone=result.items.find(m=>m.title===stage);
   assert.equal(milestone.objectiveId,objective.id);
   assert.equal(milestone.steps.length,1);
   assert.equal(milestone.steps[0].text,parent);
   assert.equal(milestone.steps[0].subtasks.length,1);
   assert.equal(milestone.steps[0].subtasks[0].text,child);
   console.log('PASS reviewed '+kind+' objective / milestone / task / subtask and replay');
 }
 for(const kind of ['personal','department']){
   const pack=newProject(kind,kind),title=pack.captures[0].payload.title,search=dialog().getByLabel('Search captures');
   await importPacket(pack);
   await search.fill(pack.captures[4].capture_id);await dialog().locator('.dps-capture-row-toggle').click();
   await dialog().getByText(/Review and confirm the entire project from its root/).waitFor();
   assert.equal(await dialog().getByRole('button',{name:'Confirm project change'}).count(),0);
   await search.fill(pack.captures[0].capture_id);await dialog().locator('.dps-capture-row-toggle').click();
   await dialog().locator('[aria-label="Full project hierarchy"]').getByText('Subtask: Fictional batch child',{exact:true}).waitFor();
   if(kind==='department'){
     assert.equal(await dialog().getByRole('button',{name:'Confirm entire project'}).count(),0);
     const bucket=await page.evaluate(()=>ADDITIONAL_ROLES.find(r=>Array.isArray(loadDeptProjects()[r.id])).id);
     await dialog().getByLabel('Department project bucket').selectOption(bucket);
   }
   await dialog().getByRole('button',{name:'Confirm entire project',exact:true}).click();
   await dialog().getByText(/Entire project saved/).waitFor();
   await search.fill('');await tab('History');await search.fill('cap-newproj-'+kind);
   assert.equal(await dialog().getByText('Project change applied',{exact:true}).count(),5);
   await search.fill('');await importPacket(pack);
   const candidates=await page.evaluate(({kind,title})=>(kind==='personal'?loadProjects():Object.values(loadDeptProjects()).flat()).filter(p=>p.title===title),{kind,title});
   assert.equal(candidates.length,1);const project=candidates[0],task=project.items[0].steps[0];
   assert.equal(project.dateCreated,'2025-01-01');assert.equal(task.completeDate,'2025-01-15');assert.equal(task.subtasks[0].done,true);assert.equal(task.subtasks[0].completedAt,undefined);
   console.log('PASS v35.14.0 sample full '+kind+' hierarchy, preview, single confirmation, history and replay');
 }
 const existingTitle='Fictional batch personal',existingName=await page.evaluate(()=>loadProjects().find(p=>p.title.startsWith('Fictional batch '))?.title);
 assert.ok(existingName);
 const existingPkg=make('pkg-existing-browser',[{capture_id:'cap-existing-browser-rename',type:'project',action:'update',payload:{project_hint:existingName,project_kind:'personal',title:'Fictional renamed existing project',notes:'Revised in Capture'}}]);
 await importPacket(existingPkg);await expand('Fictional renamed existing project');
 await dialog().getByText(/Before: .*Fictional batch/).waitFor();
 await dialog().getByRole('button',{name:'Confirm project change'}).click();
 await dialog().getByText('Project operation saved.',{exact:false}).waitFor();
 const renamed=await page.evaluate(()=>loadProjects().filter(p=>p.title==='Fictional renamed existing project'));
 assert.equal(renamed.length,1);assert.equal(renamed[0].description,'Revised in Capture');assert.ok(renamed[0].items.length);
 await importPacket(existingPkg);await tab('History');await row('Fictional renamed existing project').getByText('Project change applied').waitFor();
 console.log('PASS existing project exact rename, before/after and same-package replay');
 await close();
 await session.context.close();session=null;
 session=await setup(false);
 ({page,errors,open,dialog,tab,close,row,expand,importPacket}=session);
 const persisted=()=>page.evaluate(async()=>{const root=await navigator.storage.getDirectory(),folder=await root.getDirectoryHandle('fictional-dps-review'),data=await folder.getDirectoryHandle('data'),f=await data.getFileHandle('dps-v2.json');return JSON.parse(JSON.parse(await(await f.getFile()).text()).items['dps-v2']).sd;});
 await open();await tab('Terminology Library');
 await dialog().getByRole('button',{name:'Add term',exact:true}).click();
 await dialog().getByLabel('Term',{exact:true}).fill('Fictional learning aid');
 await dialog().getByLabel('Definition',{exact:true}).fill('Original definition');
 await dialog().getByLabel('Aliases (one per line)',{exact:true}).fill('FLA');
 await dialog().getByRole('button',{name:'Save term',exact:true}).click();
 await dialog().getByText('Terminology saved.',{exact:true}).waitFor();
 assert.equal((await persisted()).terminologyLibrary.entries[0].definition,'Original definition');
 await importPacket(make('pkg-smoke-terms',[{capture_id:'cap-smoke-term-update',type:'terminology',action:'update',payload:{term_hint:'FLA',definition:'Updated definition'}},{capture_id:'cap-smoke-term-delete',type:'terminology',action:'request_delete',payload:{term_hint:'Fictional learning aid'}}]));
 await expand('FLA');await row('FLA').getByRole('button',{name:'Confirm terminology change'}).click();
 await dialog().getByText('Terminology saved.',{exact:true}).waitFor();
 await expand('Fictional learning aid');await row('Fictional learning aid').getByRole('button',{name:'Flag for deletion'}).click();
 await dialog().getByText('Deletion flagged. Approval is separate.',{exact:true}).waitFor();
 let term=(await persisted()).terminologyLibrary.entries[0];assert.equal(term.status,'active');assert.ok(term.deletionRequest);assert.equal(term.definition,'Updated definition');
 await tab('Terminology Library');await dialog().getByRole('button',{name:'Approve archive'}).click();
 await dialog().getByText('Terminology saved.',{exact:true}).waitFor();assert.equal((await persisted()).terminologyLibrary.entries[0].status,'archived');
 await dialog().getByLabel('Terminology status').selectOption('archived');await dialog().getByRole('button',{name:'Restore term'}).click();
 await dialog().getByText('Terminology saved.',{exact:true}).waitFor();assert.equal((await persisted()).terminologyLibrary.entries[0].status,'active');
 console.log('PASS terminology manual creation, reviewed DCP update, deletion flag, manual archive and recovery persisted');
 await importPacket(base);
 let saved=await persisted();assert.equal(saved.captureInbox.captures['cap-smoke-task1'].status,'pending_ready');
 await expand('Fictional capture task');await row('Fictional capture task').getByRole('button',{name:'Create task',exact:true}).click();
 await dialog().getByText('Review updated',{exact:false}).waitFor({timeout:20000});saved=await persisted();assert.equal(saved.captureInbox.captures['cap-smoke-task1'].status,'applied');assert.equal(saved['tasks-'+day].filter(t=>t.text==='Fictional capture task').length,1);
 console.log('PASS actual origin-private folder contains task and capture ledger in one bundle');
 await tab('History');const packageSelect=dialog().locator('.dps-capture-receipt select');await packageSelect.selectOption(base.package_id);assert.equal(await packageSelect.inputValue(),base.package_id);await dialog().getByRole('button',{name:'Prepare saved receipt'}).click();
 const receipt=JSON.parse(await dialog().locator('.dps-capture-receipt textarea[readonly]').inputValue({timeout:20000}));
 assert.equal(receipt.captures[0].status,'applied');assert.ok(!JSON.stringify(receipt).includes('Fictional capture task'));console.log('PASS durable minimal receipt');
 await close();await page.reload();const header=page.locator('.dps-planner-header'),reconnect=page.getByRole('button',{name:/^Reconnect /}),choose=page.getByRole('button',{name:'Choose a data folder',exact:true});await header.or(reconnect).or(choose).first().waitFor({timeout:20000});if(await reconnect.isVisible())await reconnect.click();else if(await choose.isVisible())await choose.click();await header.waitFor({timeout:20000});await open();await importPacket(base);
 await tab('History');await row('Fictional capture task').getByText('Task created',{exact:true}).waitFor();saved=await persisted();assert.equal(saved['tasks-'+day].filter(t=>t.text==='Fictional capture task').length,1);
 const dupe=make('pkg-smoke-dupe1',[task('cap-smoke-dupe1','Fictional capture task')]);await importPacket(dupe);await expand('Fictional capture task');
 await row('Fictional capture task').getByText('Possible duplicate',{exact:true}).waitFor();await row('Fictional capture task').getByRole('button',{name:/^Use existing task.*ID dcp-task-cap-smoke-task1/}).click();
 await dialog().getByText('Review updated',{exact:false}).waitFor();saved=await persisted();assert.equal(saved.captureInbox.captures['cap-smoke-dupe1'].status,'linked_existing');console.log('PASS reload replay and explicit existing-task match');assert.equal(saved['tasks-'+day].filter(t=>t.text==='Fictional capture task').length,1);
 const failed=make('pkg-smoke-failed1',[task('cap-smoke-failed1','Fictional retry task')]);
 await tab('Import');await dialog().getByLabel('DCP package',{exact:true}).fill(JSON.stringify(failed));await dialog().getByRole('button',{name:'Preview package'}).click();
 const failWrites=()=>page.evaluate(()=>{window.__originalCaptureWritable=FileSystemFileHandle.prototype.createWritable;FileSystemFileHandle.prototype.createWritable=function(...args){if(this.name==='dps-v2.json')return Promise.reject(new Error('Fictional write failure'));return window.__originalCaptureWritable.apply(this,args);};});
 const restoreWrites=()=>page.evaluate(()=>{FileSystemFileHandle.prototype.createWritable=window.__originalCaptureWritable;});
 await failWrites();
 await dialog().getByRole('button',{name:'Import package'}).click();await dialog().getByRole('alert').waitFor({timeout:20000});assert.match(await dialog().getByRole('alert').innerText(),/Fictional write failure/);
 assert.equal(await dialog().getByLabel('DCP package',{exact:true}).inputValue(),JSON.stringify(failed));
 saved=await persisted();assert.ok(!saved.captureInbox.captures['cap-smoke-failed1']);
 await restoreWrites();await dialog().getByRole('button',{name:'Import package'}).click();
 await dialog().getByText('Package received',{exact:false}).waitFor({timeout:20000});saved=await persisted();assert.ok(saved.captureInbox.captures['cap-smoke-failed1']);assert.equal(Object.keys(saved.captureInbox.captures).filter(k=>k==='cap-smoke-failed1').length,1);console.log('PASS simulated failed write and idempotent retry');
 const nativeId=saved.captureInbox.captures['cap-smoke-task1'].target.id;
 const title='Fictional revised native task',dest='2026-12-31';
 const edits=make('pkg-native-retry',[
   {capture_id:'cap-native-edit',type:'task',action:'update',payload:{date:day,task_hint:'Fictional capture task',title}},
   {capture_id:'cap-native-book',type:'calendar_event',action:'create',payload:{date:day,title:'Fictional booking',task_hint:title,start_time:'14:00',duration_minutes:30}},
   {capture_id:'cap-native-move',type:'calendar_event',action:'update',payload:{date:day,event_hint:title,target_date:dest,start_time:'15:00',end_time:'15:30'}},
   {capture_id:'cap-native-done',type:'task',action:'complete',payload:{date:day,task_hint:title}},
   {capture_id:'cap-native-history',type:'calendar_event',action:'update',payload:{date:day,event_hint:'Fictional historical event',title:'Changed'}}
 ]);
 await importPacket(edits);
 await expand('Changed');
 await dialog().getByText(/Historical blocks without a stable capture event ID/).waitFor();
 const snapshot=sd=>Object.fromEntries(Object.entries(sd).filter(([k])=>/^(tasks-|time-|done-|captureInbox$)/.test(k)));
 const eventId='dcp-event-cap-native-book';
 for(const [op,action] of [['edit','Update task'],['book','Create calendar event'],['move','Update calendar event'],['done','Confirm task completion']]){
   const id='cap-native-'+op,before=await persisted();
   const search=dialog().getByLabel('Search captures',{exact:true});
   await search.fill(id);
   const entry=dialog().locator('.dps-capture-row');
   await entry.locator('.dps-capture-row-toggle').click();
   assert.match(before.captureInbox.captures[id].status,/^pending/);
   await failWrites();
   await entry.getByRole('button',{name:action,exact:true}).click({timeout:8000});
   await dialog().getByRole('alert').filter({hasText:'Fictional write failure'}).waitFor({timeout:15000});
   assert.deepEqual(snapshot(await persisted()),snapshot(before),'partial write during '+op);
   await restoreWrites();
   await dialog().getByRole('button',{name:'Retry saving current data'}).click();
   await dialog().getByText(/Current data saved/).waitFor({timeout:15000});
   saved=await persisted();
   const outcome=saved.captureInbox.captures[id],items=saved['tasks-'+day].filter(t=>t.id===nativeId);
   assert.equal(outcome.status,'applied');assert.equal(items.length,1);assert.equal(items[0].text,title);
   assert.deepEqual(outcome.target,['edit','done'].includes(op)?{date:day,id:nativeId}:{kind:'calendar_event',date:op==='book'?day:dest,id:eventId});
   const slots=Object.entries(saved).filter(([k])=>k.startsWith('time-')).flatMap(([k,blocks])=>Object.entries(blocks).flatMap(([slot,entries])=>[entries].flat().filter(b=>b?.dcpEventId===eventId).map(b=>[k,slot,b.itemId])));
   const date=op==='book'?day:dest,hour=op==='book'?2:3;
   assert.deepEqual(slots.sort(),op==='edit'?[]:['00','15'].map(min=>['time-'+date,hour+':'+min+' PM',nativeId]));
   assert.deepEqual(saved['done-'+day]||[],[...(before['done-'+day]||[]),...(op==='done'?[nativeId]:[])]);
   if(op==='done')assert.ok(items[0].completedAt&&items[0].completedOn);
   await search.fill('');await importPacket(edits);
   assert.deepEqual(snapshot(await persisted()),snapshot(saved),'replay changed '+op);
   console.log('PASS atomic failed write, retry and replay: '+op);
 }

 // Durable project-first / ledger-second failure recovery using the isolated native folder.
 await close();
 await page.getByRole('navigation',{name:'DPS views'}).getByRole('button',{name:'Projects',exact:false}).click();
 await page.getByRole('button',{name:'＋ New',exact:true}).click();
 const projectInput=page.getByPlaceholder('Project title (required)');
 await projectInput.fill('Fictional durable hierarchy');await projectInput.press('Enter');
 await page.getByText('No objectives (optional).',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>FolderIO.flushNow()),true);
 const durableProject=()=>page.evaluate(async()=>{
   const root=await navigator.storage.getDirectory(),folder=await root.getDirectoryHandle('fictional-dps-review'),data=await folder.getDirectoryHandle('data'),f=await data.getFileHandle('dps-projects.json');
   return JSON.parse(JSON.parse(await(await f.getFile()).text()).items['dps-projects']).find(p=>p.title==='Fictional durable hierarchy');
 });
 const durable=make('pkg-hierarchy-durable',[
   {capture_id:'cap-hierarchy-durable-goal',type:'objective',action:'create',payload:{project_kind:'personal',project_hint:'Fictional durable hierarchy',title:'Fictional durable objective'}}
 ]);
 await open();await importPacket(durable);
 const hierarchySearch=dialog().getByLabel('Search captures',{exact:true});
 await hierarchySearch.fill('cap-hierarchy-durable-goal');
 const hierarchyRow=dialog().locator('.dps-capture-row');
 await hierarchyRow.locator('.dps-capture-row-toggle').click();
 // First fail the project bundle itself: the durable capture must remain pending.
 await page.evaluate(()=>{window.__originalCaptureWritable=FileSystemFileHandle.prototype.createWritable;FileSystemFileHandle.prototype.createWritable=function(...args){if(this.name==='dps-projects.json')return Promise.reject(new Error('Fictional write failure'));return window.__originalCaptureWritable.apply(this,args);};});
 await hierarchyRow.getByRole('button',{name:'Confirm project change',exact:true}).click();
 await dialog().getByRole('alert').filter({hasText:'Fictional write failure'}).waitFor({timeout:15000});
 assert.equal((await durableProject()).objectives.length,0);
 assert.match((await persisted()).captureInbox.captures['cap-hierarchy-durable-goal'].status,/^pending/);
 await restoreWrites();
 await dialog().getByRole('button',{name:'Retry saving current data'}).click();
 await dialog().getByText(/Current data saved/).waitFor({timeout:15000});
 assert.equal((await durableProject()).objectives.length,1);
 // Next, fail the capture ledger while the already durable project marker is present.
 await failWrites();
 await hierarchyRow.getByRole('button',{name:'Confirm project change',exact:true}).click();
 await dialog().getByRole('alert').filter({hasText:'Fictional write failure'}).waitFor({timeout:15000});
 assert.equal((await durableProject()).objectives.length,1);
 assert.match((await persisted()).captureInbox.captures['cap-hierarchy-durable-goal'].status,/^pending/);
 await restoreWrites();
 await dialog().getByRole('button',{name:'Retry saving current data'}).click();
 await dialog().getByText(/Current data saved/).waitFor({timeout:15000});
 saved=await persisted();
 assert.equal(saved.captureInbox.captures['cap-hierarchy-durable-goal'].status,'applied');
 await tab('History');await hierarchySearch.fill('');
 await dialog().locator('.dps-capture-receipt select').selectOption(durable.package_id);
 await dialog().getByRole('button',{name:'Prepare saved receipt'}).click();
 const hierarchyReceipt=JSON.parse(await dialog().locator('.dps-capture-receipt textarea[readonly]').inputValue({timeout:20000}));
 assert.equal(hierarchyReceipt.captures[0].status,'applied');
 await importPacket(durable);
 assert.equal((await durableProject()).objectives.length,1);
 console.log('PASS durable hierarchy project-write failure, ledger-write failure, retry, receipt and replay');
 const batch=newProject('personal','durable'),batchId=batch.captures[0].capture_id;
 await importPacket(batch);await hierarchySearch.fill(batchId);await hierarchyRow.locator('.dps-capture-row-toggle').click();
 const readBatch=()=>page.evaluate(async()=>{
   const root=await navigator.storage.getDirectory(),folder=await root.getDirectoryHandle('fictional-dps-review'),data=await folder.getDirectoryHandle('data'),f=await data.getFileHandle('dps-projects.json');
   return JSON.parse(JSON.parse(await(await f.getFile()).text()).items['dps-projects']).filter(p=>p.title==='Fictional batch durable');
 });
 await page.evaluate(()=>{window.__originalCaptureWritable=FileSystemFileHandle.prototype.createWritable;FileSystemFileHandle.prototype.createWritable=function(...args){if(this.name==='dps-projects.json')return Promise.reject(new Error('Fictional write failure'));return window.__originalCaptureWritable.apply(this,args);};});
 await hierarchyRow.getByRole('button',{name:'Confirm entire project',exact:true}).click();
 await dialog().getByRole('alert').filter({hasText:'Fictional write failure'}).waitFor({timeout:15000});
 assert.equal((await readBatch()).length,0);
 const firstFailure=await persisted();assert.ok(batch.captures.every(c=>/^pending/.test(firstFailure.captureInbox.captures[c.capture_id].status)));
 await restoreWrites();await dialog().getByRole('button',{name:'Retry saving current data'}).click();await dialog().getByText(/Current data saved/).waitFor();
 assert.equal((await readBatch()).length,1);
 await failWrites();await hierarchyRow.getByRole('button',{name:'Recover entire project receipt'}).click();
 await dialog().getByRole('alert').filter({hasText:'Fictional write failure'}).waitFor({timeout:15000});
 const pendingBatch=await persisted();assert.ok(batch.captures.every(c=>/^pending/.test(pendingBatch.captureInbox.captures[c.capture_id].status)));
 await restoreWrites();await dialog().getByRole('button',{name:'Retry saving current data'}).click();await dialog().getByText(/Current data saved/).waitFor();
 saved=await persisted();assert.ok(batch.captures.every(c=>saved.captureInbox.captures[c.capture_id].status==='applied'));
 await tab('History');await hierarchySearch.fill('');await dialog().locator('.dps-capture-receipt select').selectOption(batch.package_id);await dialog().getByRole('button',{name:'Prepare saved receipt'}).click();
 const batchReceipt=JSON.parse(await dialog().locator('.dps-capture-receipt textarea[readonly]').inputValue({timeout:20000}));assert.equal(batchReceipt.captures.length,5);assert.ok(batchReceipt.captures.every(c=>c.status==='applied'));assert.ok(!JSON.stringify(batchReceipt).includes('Fictional'));
 await importPacket(batch);assert.equal((await readBatch()).length,1);
 console.log('PASS v35.14.0 isolated durable entire project, injected project and ledger failures, retry and minimal receipt');
 await close();
 const roundTrip=await page.evaluate(async()=>{
   const before=await FolderIO.writeCompleteBackup(),snapshot=await FolderIO.readBackup(before.name),map=FolderIO.normalizeBackup(snapshot);
   const root=await navigator.storage.getDirectory(),dest=await root.getDirectoryHandle('fictional-dps-restore',{create:true});
   await FolderIO.activate(dest,false);await FolderIO.applySnapshot(map,'replace');
   const d=await dest.getDirectoryHandle('data'),f=await d.getFileHandle('dps-v2.json'),sd=JSON.parse(JSON.parse(await(await f.getFile()).text()).items['dps-v2']).sd;
   return {ledger:sd.captureInbox,taskCount:sd['tasks-2026-12-30'].filter(t=>t.id==='dcp-task-cap-smoke-task1'&&t.text==='Fictional revised native task').length,attachmentCount:before.attachmentCount};
 });
 assert.deepEqual(roundTrip.ledger,saved.captureInbox);assert.equal(roundTrip.taskCount,1);assert.equal(roundTrip.attachmentCount,0);
 assert.deepEqual(errors.filter(e=>!e.includes('Fictional write failure')),[]);
 console.log('PASS origin-private folder durable task+ledger, receipt, reload replay, existing task link, injected write failure, idempotent retry and isolated complete backup record restore; no private user data');
 await editorChecks(browser,url);
 await rehearse(browser,url,saved);
 await projectImportAcceptance(browser,url);
}catch(error){if(session)console.log('Capture test diagnostics:',JSON.stringify(session.errors), (await session.page.locator('body').innerText().catch(()=>'' )).slice(-2500));throw error;}finally{if(session)await session.context.close();await browser.close();}
