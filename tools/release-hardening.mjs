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
