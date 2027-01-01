// Called by capture-inbox-smoke after its synthetic native task and event round trip.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

export async function rehearse(browser,url,post){
 const old=process.env.DPS_PRODUCTION_HTML?readFileSync(process.env.DPS_PRODUCTION_HTML):
   execFileSync('git',['show','d85f874928617c96aeccdb0aebedfffb9fe98cf3:DPS.html'],{maxBuffer:8000000});
 assert.equal(createHash('sha256').update(old).digest('hex'),'9042ab131119834b41171efdd1201b0953771b79d1a6e86d5894cc32bd48f1c6');
 const legacy={'tasks-2025-01-01':[{id:'legacy1',text:'Synthetic unknown date'}],'done-2025-01-01':['legacy1']};
 async function stage(name,production,backup,added,reject){
   const page=await browser.newPage();
   try{
     if(production)await page.route(url,r=>r.fulfill({body:old,contentType:'text/html'}));
     await page.goto(url);
     return await page.evaluate(async({name,backup,added,reject})=>{
       const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle(name,{create:true});
       await FolderIO.activate(dir,false);
       if(backup)await FolderIO.applySnapshot(FolderIO.normalizeBackup(backup),'replace');
       const read=()=>JSON.parse(FolderIO.get('dps-v2'));
       if(added){
         const state=backup?read():{version:2,sd:{}};
         FolderIO.set('dps-v2',JSON.stringify({...state,sd:{...state.sd,...added}}));
         if(!await FolderIO.flushNow())throw Error('Synthetic flush failed');
       }
       let rejection='';
       if(reject)try{FolderIO.normalizeBackup(reject);}catch(e){rejection=e.message;}
       const out=await FolderIO.writeCompleteBackup();
       return {saved:read().sd,backup:await FolderIO.readBackup(out.name),rejection};
     },{name,backup,added,reject});
   }finally{await page.close();}
 }
 const pre=await stage('before',true,null,legacy);
 assert.deepEqual(pre.saved,legacy);
 const upgraded=await stage('upgraded',false,pre.backup,post);
 assert.deepEqual(upgraded.saved,{...legacy,...post});
 const rollback=await stage('rollback',true,pre.backup,null,upgraded.backup);
 assert.match(rollback.rejection,/capture|ledger|target/i);
 assert.deepEqual(rollback.saved,legacy);
 const recovered=await stage('recovery',false,upgraded.backup);
 assert.deepEqual(recovered.saved,upgraded.saved);
 console.log('PASS production upgrade, calendar rejection, paired rollback and forward recovery');
 await projectAcceptance(browser,url);
}

export async function editorChecks(browser,url){
 const p=await browser.newPage();
 p.setDefaultTimeout(4000);
 const errors=[],warnings=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',d=>{warnings.push(d.message());return d.dismiss();});
 try{
   await p.goto(url);
   await p.evaluate(()=>{
     const div=document.body.appendChild(document.createElement('div'));
     window.testRoot=ReactDOM.createRoot(div);
     // Adjacent editors can share selectors. Commit the new root before Playwright fills it.
     window.mount=(type,props)=>ReactDOM.flushSync(()=>{
       testRoot.render(React.createElement(type,{onClose:()=>testRoot.render(null),...props}));
     });
     mount(HistoryModal,{idx:[],sums:{}});
   });
   const click=name=>p.getByRole('button',{name,exact:typeof name==='string'}).click();
   for(const denied of [false,true]){
     await p.evaluate(denied=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:denied?{writeText:async()=>{throw Error('denied');}}:undefined}),denied);
     await click(/Copy All/);
     const manual=p.getByLabel('Text to copy');
     assert.deepEqual(JSON.parse(await manual.inputValue()),{summaries:{},idx:[]});
     assert.ok(await manual.evaluate(e=>e.selectionEnd===e.value.length&&e.selectionStart===0));
     assert.equal(await p.getByText(/All history copied/).count(),0);
     await click('Close');
   }
   await p.evaluate(()=>mount(TimerSessionEditor,{date:'2026-01-01',defs:[],choices:[],onSubmit:()=>false}));
   const notes=p.locator('.dps-timer-session-editor textarea');
   await notes.fill('Synthetic');
   await click('Save draft');await click('Cancel');
   assert.equal(await notes.inputValue(),'Synthetic');
   await notes.fill('');await click('Cancel');await notes.waitFor({state:'hidden'});
   assert.equal(warnings.length,1);
   await p.evaluate(()=>mount(GrowthWaitingControl,{task:{text:'Synthetic'},onUpdate:()=>false}));
   await click('Waiting on.');
   const who=p.getByLabel('Responsible person');
   await who.fill('Synthetic');await click('Save waiting status');await click('Cancel');
   assert.equal(await who.inputValue(),'Synthetic');
   await p.evaluate(()=>mount(BlockEditor,{slot:ALL_TIME_SLOTS[0],timeBlocks:{},allTasks:[],headerRef:{current:document.createElement('div')},onSave:()=>false}));
   const custom=p.getByPlaceholder(/Type custom/);
   await custom.fill('Synthetic');await click('Close block editor');
   assert.equal(await custom.inputValue(),'Synthetic');
   await custom.press('Enter');await click('Save');
   assert.ok(await custom.isVisible());
   assert.equal(warnings.length,3);
   for(const [name,selector] of [
     ['TimerLogNoteModal','textarea'],['RestoreModal','textarea'],['TourModal','input[placeholder="e.g. Atronic"]'],
     ['RoutineEditModal','input[aria-label="Routine title"]'],['BlockDefaultsEditorModal','input[placeholder="New default label..."]'],
     ['KeywordEditorModal','input[placeholder="meeting:"]']
   ]){
     await p.evaluate(name=>mount(window[name],{current:name==='KeywordEditorModal'?[{match:'tag',label:'Label',icon:'!'}]:[],meetingTeams:[],meetingRoster:[]}),name);
     const input=p.locator(selector).first();
     await input.fill('Synthetic draft');
     const before=warnings.length;
     await click('Cancel');
     assert.equal(warnings.length,before+1,name);
     assert.equal(await input.inputValue(),'Synthetic draft');
   }
   await p.evaluate(()=>mount(ObservationHistoryPanel,{agents:[{id:'agent',name:'Synthetic',notes:[{id:'note',date:'2026-01-01',tag:'positive',body:'Before'}]}],onUpdateAgent:()=>false}));
   await click('Edit observation');
   const observation=p.getByLabel('Edit observation details');
   await observation.fill('After');await click('Save observation');await click('Close');
   assert.equal(await observation.inputValue(),'After');
   assert.deepEqual(errors,[]);
   console.log('PASS denied and missing clipboard, timer, waiting and schedule draft guards');
 }finally{if(errors.length)console.error(errors);await p.close();}
}

// Checkpoint 8C: representative synthetic project backup from the exact v35.12.0
// production revision, upgraded through real private-folder storage and UI.
// Never reads a user's data folder; each stage uses a fresh browser context.
export async function projectAcceptance(browser,url){
 const baseline=execFileSync('git',['show','e4da6eb655ae048af4d3b522f62dc3293b185659:DPS.html'],{maxBuffer:8000000});
 assert.equal(createHash('sha256').update(baseline).digest('hex'),'127f8ddf3f5655e76bdb8538ea3e2049301f6180ed2af8714ae44dee2da6d0a3');
 const timestamp='2026-12-15T15:30:00.000Z', day='2026-12-15';
 const makeProject=(id,title)=>({id,title,status:'active',created:timestamp,dateCreated:day,description:'Fictional migration description',
   items:[
     {id:id+'-closed',type:'milestone',title:'Fictional completed milestone',status:'done',done:true,dateCreated:day,completedAt:timestamp,notes:'Fictional completed notes',steps:[{id:id+'-oldstep',text:'Fictional completed task',done:true,notes:'Preserve notes',completedAt:timestamp}]},
     {id:id+'-open',type:'milestone',title:'Fictional open milestone',status:'not-started',done:false,dateCreated:day,dueDate:'2027-01-20',steps:[{id:id+'-step',text:'Fictional outstanding task',done:false,notes:'Preserve open notes'}]},
     {id:id+'-task',type:'task',text:'Fictional standalone task',done:false,notes:'Keep standalone',dateCreated:day}
   ]});
 const personal=[makeProject('uat-personal','Fictional legacy personal project'),{...makeProject('uat-archived','Fictional archived project'),status:'archived'}];
 const department={wikiEditor:[makeProject('uat-department','Fictional legacy department project')],customBucket:[makeProject('uat-custom','Fictional custom department project')]};
 const planner={sd:{['tasks-'+day]:[{id:'uat-historical-task',text:'Fictional historical task',notes:'Preserve planner history'}],['done-'+day]:['uat-historical-task']},sums:{},summaryIndex:[]};
 const meetings=[{id:'uat-meeting',type:'Standup',timestamp,topics:[{id:'uat-topic',title:'Fictional meeting',notes:'Preserve meeting notes',resolved:false,actionItems:[]}]}];
 const fixture={'dps-projects':personal,'dps-dept-projects':department,'dps-v2':planner,'dps-meetings':meetings};
 const migrate=list=>list.map(p=>({...p,objectives:[],items:p.items.map(i=>i.type==='milestone'?{...i,objectiveId:null}:i)}));
 async function newStage(name,old,backup,seed,interactive=false){
   const context=await browser.newContext({viewport:{width:1920,height:1080},timezoneId:'America/Chicago'});
   const p=await context.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   p.on('dialog',d=>d.accept());
   await p.addInitScript(name=>{window.showDirectoryPicker=async()=>{const root=await navigator.storage.getDirectory();return root.getDirectoryHandle(name,{create:true});};},name);
   try{
     if(old)await p.route(url,r=>r.fulfill({body:baseline,contentType:'text/html'}));
     await p.goto(url);
     const initial=await p.evaluate(async({name,backup,seed})=>{
       const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle(name,{create:true});
       await FolderIO.activate(dir,false);
       if(backup)await FolderIO.applySnapshot(FolderIO.normalizeBackup(backup),'replace');
       if(seed){
         for(const [key,value] of Object.entries(seed))FolderIO.set(key,JSON.stringify(value));
         if(!await FolderIO.flushNow())throw Error('Synthetic legacy flush failed');
       }
       const out=await FolderIO.writeCompleteBackup();
       return await FolderIO.readBackup(out.name);
     },{name,backup,seed});
     if(interactive){
       await p.reload();
       const header=p.locator('.dps-planner-header'),reconnect=p.getByRole('button',{name:/^Reconnect /}),choose=p.getByRole('button',{name:'Choose a data folder',exact:true});
       await header.or(reconnect).or(choose).first().waitFor({timeout:20000});
       if(await reconnect.isVisible())await reconnect.click();else if(await choose.isVisible())await choose.click();
       await header.waitFor({timeout:20000});
     }
     return {context,p,initial,errors};
   }catch(e){await context.close();throw e;}
 }
 const readBackup=async p=>p.evaluate(async()=>{
   const out=await FolderIO.writeCompleteBackup();return FolderIO.readBackup(out.name);
 });
 const parsed=(snapshot,key)=>JSON.parse(snapshot.data[key]);
 const old=await newStage('uat-legacy-source',true,null,fixture);
 let pre;
 try{
   pre=old.initial;
   assert.equal(pre.attachmentPackage.count,0);
   for(const [key,value] of Object.entries(fixture))assert.deepEqual(parsed(pre,key),value);
   assert.deepEqual(old.errors,[]);
 }finally{await old.context.close();}
 console.log('PASS 8C exact v35.12.0 creates verified fictional legacy backup');
 const candidate=await newStage('uat-upgrade-copy',false,pre,null,true);
 let post;
 try{
   const {p,errors}=candidate;
   const migrated=await readBackup(p);
   assert.deepEqual(parsed(migrated,'dps-projects'),migrate(personal));
   const dept=parsed(migrated,'dps-dept-projects');
   for(const [key,value] of Object.entries(department))assert.deepEqual(dept[key],migrate(value));
   assert.deepEqual(parsed(migrated,'dps-meetings'),meetings);
   assert.deepEqual(parsed(migrated,'dps-v2').sd['tasks-'+day],planner.sd['tasks-'+day]);
   assert.deepEqual(parsed(migrated,'dps-v2').sd['done-'+day],planner.sd['done-'+day]);
   console.log('PASS 8C actual candidate startup persists migration for active, archived and custom department projects and keeps history/meetings');
   await p.getByRole('navigation',{name:'DPS views'}).getByRole('button',{name:'Projects',exact:false}).click();
   await p.getByText(personal[0].title,{exact:true}).first().click();
   await p.getByRole('button',{name:'+ Objective',exact:true}).click();
   await p.getByLabel('Objective title',{exact:true}).fill('Fictional acceptance objective');
   await p.getByRole('button',{name:'Save objective',exact:true}).click();
   const group=p.getByRole('region',{name:'Objective: Fictional acceptance objective',exact:true});
   for(const phrase of ['Fictional completed milestone','Fictional open milestone'])
     await p.getByLabel('Objective for '+phrase,{exact:true}).selectOption({label:'Fictional acceptance objective'});
   const progress=group.getByRole('progressbar',{name:'Objective milestone completion'});
   assert.equal(await progress.getAttribute('aria-valuenow'),'50');
   await group.getByText('Fictional open milestone',{exact:true}).waitFor();
   for(const [width,height] of [[1920,1080],[1366,768]]){
     await p.setViewportSize({width,height});
     assert.ok(await group.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>0;}),'Objective group horizontal bounds');
   }
   post=await readBackup(p);
   const updated=parsed(post,'dps-projects');
   assert.equal(updated[0].objectives.length,1);
   const id=updated[0].objectives[0].id;
   assert.deepEqual(updated[0].items,[...personal[0].items.slice(0,2).map(i=>({...i,objectiveId:id})),personal[0].items[2]]);
   assert.deepEqual(updated[1],migrate([personal[1]])[0]);
   await p.reload();
   const header=p.locator('.dps-planner-header'),reconnect=p.getByRole('button',{name:/^Reconnect /}),choose=p.getByRole('button',{name:'Choose a data folder',exact:true});
   await header.or(reconnect).or(choose).first().waitFor({timeout:20000});
   if(await reconnect.isVisible())await reconnect.click();else if(await choose.isVisible())await choose.click();
   await header.waitFor({timeout:20000});
   await p.getByRole('navigation',{name:'DPS views'}).getByRole('button',{name:'Projects',exact:false}).click();
   await p.getByText(personal[0].title,{exact:true}).first().click();
   await group.waitFor();
   assert.equal(await progress.getAttribute('aria-valuenow'),'50');
   assert.deepEqual(parsed(await readBackup(p),'dps-projects'),updated);
   assert.deepEqual(errors,[]);
   console.log('PASS 8C migrated legacy project objective assignment, 50% progress, two viewport widths and reload persistence');
 }finally{await candidate.context.close();}
 const restored=await newStage('uat-forward-recovery',false,post);
 try{
   for(const key of ['dps-projects','dps-dept-projects','dps-meetings'])assert.deepEqual(parsed(restored.initial,key),parsed(post,key));
   assert.deepEqual(restored.errors,[]);
 }finally{await restored.context.close();}
 const rollback=await newStage('uat-paired-rollback',true,pre);
 try{
   for(const [key,value] of Object.entries(fixture))assert.deepEqual(parsed(rollback.initial,key),value);
   assert.deepEqual(rollback.errors,[]);
 }finally{await rollback.context.close();}
 console.log('PASS 8C forward recovery and paired v35.12.0 rollback on separate fictional folders');
}

// v35.14.0 acceptance: exact previous production version -> reviewed import ->
// complete backup restore -> paired rollback. No private user folder is touched.
export async function projectImportAcceptance(browser,url){
 const baseline=execFileSync('git',['show','5cb23163d1aae45e7c80ad8d3c5909a9fab17c8e:DPS.html'],{maxBuffer:8000000});
 assert.equal(createHash('sha256').update(baseline).digest('hex'),'95a3a7945b21656d2a184def614de1816b6437d6e7c765bc0e2daf8488eca713');
 const stamp='2026-12-25T12:00:00Z',day='2026-12-25';
 const personal=[{id:'uat-v3513-project',title:'Fictional existing v35.13 project',status:'active',created:stamp,dateCreated:day,description:'Existing notes',objectives:[{id:'uat-v3513-objective',title:'Existing objective',description:'Keep this'}],items:[{id:'uat-v3513-milestone',type:'milestone',title:'Existing milestone',objectiveId:'uat-v3513-objective',status:'not-started',dateCreated:day,dueDate:'2027-02-01',steps:[{id:'uat-v3513-task',text:'Existing task',done:false,subtasks:[{id:'uat-v3513-subtask',text:'Existing subtask',done:true,completeDate:day}]}]}]}];
 const dept={wikiEditor:[],customBucket:[{...personal[0],id:'uat-custom-v3513',title:'Existing custom bucket project'}]};
 const title='Fictional acceptance imported project',group='grp-uat-v3514-package',root='cap-uat-v3514-root',ms='cap-uat-v3514-ms',task='cap-uat-v3514-task';
 const packet={protocol:'DCP',version:'1.0',source:'Fictional acceptance',package_id:'pkg-uat-v3514-package',created_at:stamp,captures:[
  {capture_id:root,type:'project',action:'create',group_id:group,payload:{title,project_kind:'department',import_mode:'hierarchy',notes:'Imported notes'}},
  {capture_id:ms,type:'milestone',action:'create',group_id:group,depends_on:[root],payload:{project_kind:'department',project_hint:title,title:'Acceptance milestone',due_date:'2027-01-19'}},
  {capture_id:task,type:'task',action:'create_in_project',group_id:group,depends_on:[ms],payload:{project_kind:'department',project_hint:title,milestone_hint:'Acceptance milestone',title:'Acceptance finished task',completed:true,completed_date:day}}
 ]};
 const parse=(b,k)=>JSON.parse(b.data[k]);
 async function backup(p){return p.evaluate(async()=>{const b=await FolderIO.writeCompleteBackup();return FolderIO.readBackup(b.name);});}
 async function stage(name,old,snapshot,seed=false,interactive=false){
   const ctx=await browser.newContext({viewport:{width:1366,height:768},timezoneId:'America/Chicago'}),p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   try{
    await p.addInitScript(name=>{window.showDirectoryPicker=async()=>{const root=await navigator.storage.getDirectory();return root.getDirectoryHandle(name,{create:true});};},name);
    if(old)await p.route(url,r=>r.fulfill({body:baseline,contentType:'text/html'}));
    await p.goto(url);
    await p.evaluate(async({name,snapshot,seed,personal,dept,stamp,day})=>{
      const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle(name,{create:true});
      await FolderIO.activate(dir,false);
      if(snapshot)await FolderIO.applySnapshot(FolderIO.normalizeBackup(snapshot),'replace');
      if(seed){
        const sd=dcpManual({['tasks-'+day]:[{id:'uat-legacy-task',text:'Legacy planner task'}]},'local-uat-v3513-capture','Fictional legacy capture','unclassified',stamp,null);
        for(const [k,v] of Object.entries({'dps-projects':personal,'dps-dept-projects':dept,'dps-v2':{version:2,sd,sums:{},summaryIndex:[]}}))FolderIO.set(k,JSON.stringify(v));
        if(!await FolderIO.flushNow())throw Error('Unable to seed fictional v35.13 backup');
      }
    },{name,snapshot,seed,personal,dept,stamp,day});
    if(interactive){await p.reload();const header=p.locator('.dps-planner-header'),reconnect=p.getByRole('button',{name:/^Reconnect /}),choose=p.getByRole('button',{name:'Choose a data folder',exact:true});await header.or(reconnect).or(choose).first().waitFor({timeout:20000});if(await reconnect.isVisible())await reconnect.click();else if(await choose.isVisible())await choose.click();await header.waitFor({timeout:20000});}
    return {ctx,p,errors};
   }catch(e){await ctx.close();throw e;}
 }
 const previous=await stage('uat-v3514-baseline',true,null,true);
 let pre,post;
 try{pre=await backup(previous.p);assert.deepEqual(parse(pre,'dps-projects'),personal);assert.deepEqual(parse(pre,'dps-dept-projects'),dept);assert.deepEqual(previous.errors,[]);}finally{await previous.ctx.close();}
 console.log('PASS 8C exact v35.13.0 fictional backup with objective, milestone, nested tasks and existing capture');
 const next=await stage('uat-v3514-upgrade',false,pre,false,true);
 try{
   const {p}=next,dialog=p.getByRole('dialog',{name:'Capture Inbox'});
   await p.getByRole('button',{name:'Capture Inbox',exact:true}).click();
   await dialog.getByRole('button',{name:'Import',exact:true}).click();
   await dialog.getByLabel('DCP package').fill(JSON.stringify(packet));
   await dialog.getByRole('button',{name:'Preview package',exact:true}).click();
   await dialog.locator('[aria-label="Full project hierarchy"]').getByText('Task: Acceptance finished task',{exact:true}).waitFor();
   await dialog.getByRole('button',{name:'Import package',exact:true}).click();
   await dialog.getByText(/Package received/).waitFor();
   await dialog.getByLabel('Search captures').fill(root);await dialog.locator('.dps-capture-row-toggle').click();
   await dialog.getByLabel('Department project bucket').selectOption('wikiEditor');
   await dialog.getByRole('button',{name:'Confirm entire project',exact:true}).click();await dialog.getByText(/Entire project saved/).waitFor();
   post=await backup(p);
   assert.deepEqual(parse(post,'dps-projects'),personal);
   const updated=parse(post,'dps-dept-projects');
   assert.deepEqual(updated.customBucket,dept.customBucket);
   assert.equal(updated.wikiEditor.length,1);const imported=updated.wikiEditor[0];
   assert.equal(imported.title,title);assert.equal(imported.objectives.length,0);assert.equal(imported.items[0].objectiveId,null);assert.equal(imported.items[0].steps[0].completeDate,day);
   const before= parse(pre,'dps-v2').sd,after=parse(post,'dps-v2').sd;
   assert.deepEqual(after['tasks-'+day],before['tasks-'+day]);assert.deepEqual(after.captureInbox.captures['local-uat-v3513-capture'],before.captureInbox.captures['local-uat-v3513-capture']);
   assert.ok(packet.captures.every(c=>after.captureInbox.captures[c.capture_id].status==='applied'));assert.deepEqual(next.errors,[]);
 }finally{await next.ctx.close();}
 console.log('PASS 8C v35.13.0 upgrade plus no-objective department import preserves native and ledger history');
 const forward=await stage('uat-v3514-forward',false,post);
 try{const actual=await backup(forward.p);for(const k of ['dps-projects','dps-dept-projects','dps-v2'])assert.deepEqual(parse(actual,k),parse(post,k));assert.deepEqual(forward.errors,[]);}finally{await forward.ctx.close();}
 const rollback=await stage('uat-v3514-rollback',true,pre);
 try{const actual=await backup(rollback.p);for(const k of ['dps-projects','dps-dept-projects','dps-v2'])assert.deepEqual(parse(actual,k),parse(pre,k));assert.deepEqual(rollback.errors,[]);}finally{await rollback.ctx.close();}
 console.log('PASS 8C complete v35.14.0 forward backup restore and paired v35.13.0 rollback (fictional folders only)');
}
