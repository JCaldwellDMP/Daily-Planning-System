// Focused isolated UI verification using the bundled Playwright module; no private data.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.DPS_PLAYWRIGHT_MODULE||'playwright');
const html=readFileSync('DPS.html');
const server=process.env.DPS_EXISTING_SERVER?null:createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);});
if(server)await new Promise((res,rej)=>server.listen(8765,'127.0.0.1',res).on('error',rej));
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.DPS_BROWSER_PATH&&{executablePath:process.env.DPS_BROWSER_PATH})});
 const page=await browser.newPage({viewport:{width:1920,height:1080},timezoneId:'America/Chicago'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('http://127.0.0.1:8765/DPS.html');
 await page.getByRole('button',{name:'What is DPS?',exact:true}).click({timeout:15000});
 await page.getByText('Growth Through Intention',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Explore with sample data'}).click();
 await page.locator('.dps-growth-snapshot').waitFor({timeout:15000});
 assert.deepEqual(errors,[]);
 console.log('PASS launch philosophy, sample startup and Snapshot');
 const nav=page.locator('.dps-daily-nav');
 await page.locator('.dps-growth-brand').click();
 await page.getByText('External Calibration',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.getByRole('button',{name:'Planner date navigator'}).click();
 await page.getByRole('button',{name:'Previous working day'}).click();
 await page.waitForTimeout(200);
 await nav.getByRole('button',{name:'To-Do',exact:false}).first().click();
 await page.goBack();
 await page.locator('.dps-growth-snapshot').waitFor();
 await page.goForward();
 await page.waitForTimeout(200);
 await nav.getByRole('button',{name:'Snapshot',exact:false}).first().click();
 await page.locator('.dps-growth-snapshot').waitFor();
 console.log('PASS floating date and Back/Forward tabs');
 await page.getByRole('button',{name:'Planner date navigator'}).click();
 await page.getByRole('button',{name:'Return to Today'}).click();
 await page.getByRole('button',{name:'Timer Log',exact:true}).first().click();
 await page.getByRole('button',{name:'Link active or next timer',exact:true}).click();
 await page.getByRole('searchbox',{name:'Search current project or task'}).fill('no matches abc123');
 await page.getByText('No matching current project or task.').waitFor();
 await page.locator('.dps-timer-project-picker').getByRole('button',{name:'Close',exact:true}).click();
 await page.locator('.dps-timer-project-picker').waitFor({state:'hidden'});
 console.log('PASS current-project picker search');
 assert.deepEqual(errors,[]);
 // Isolated sample with the original heading on a different day than its work.
 const audit=await browser.newPage({timezoneId:'America/Chicago'});
 audit.setDefaultTimeout(8000);
 audit.on('pageerror',e=>errors.push(e.message));
 await audit.clock.install({time:new Date('2026-12-30T16:15:00Z')});
 await audit.addInitScript(()=>{
   const put=Map.prototype.set;
   Map.prototype.set=function(key,value){
     if(key==='dps-v2'&&typeof value==='string'){
       if(!window.__taskSample){
         const data=JSON.parse(value),sd=data.sd;
         sd['tasks-2026-12-28']=[{id:'heading-a',text:'Sync: Fictional meeting',isMainTask:true,taskGroupId:'team-a',priority:'High',dueDate:'2026-12-27',meetingId:'unknown-meeting'}];
         sd['tasks-2026-12-30'].push({id:'work-a',text:'Fictional follow up',taskGroupId:'team-a',subtaskId:'work-1',priority:'High'});
         value=JSON.stringify(data);
       }
       window.__taskSample=value;
     }
     return put.call(this,key,value);
   };
 });
 await audit.goto('http://127.0.0.1:8765/DPS.html');
 await audit.getByRole('button',{name:'Explore with sample data'}).click();
 const todo=()=>audit.locator('.dps-daily-nav').getByRole('button',{name:/To-Do/}).first().click();
 const past=()=>audit.getByTitle('Show only past-due tasks',{exact:true}).click();
 const saved=()=>audit.evaluate(()=>JSON.parse(window.__taskSample).sd);
 await todo();await past();
 await audit.getByText(/Source unavailable or ambiguous/).first().waitFor();
 await audit.getByRole('button',{name:'Review day history'}).first().click();
 await audit.getByText('DAY HISTORY',{exact:true}).waitFor();
 await audit.getByRole('button',{name:'✕',exact:true}).last().click();
 await audit.getByText('DAY HISTORY',{exact:true}).waitFor({state:'hidden'});
 await audit.getByRole('button',{name:/Find original · Sync: Fictional meeting/}).click();
 await audit.locator('details[open] [data-todo-task-id="heading-a"]:focus').waitFor();
 const edit=async date=>{
   await audit.getByRole('button',{name:'Edit due date for Sync: Fictional meeting',exact:true}).click();
   const field=audit.getByLabel('Due date for Sync: Fictional meeting',{exact:true});
   await field.fill(date);await field.press('Enter');
 };
 await edit('2027-01-04');
 const master=sd=>sd['tasks-2026-12-28'].filter(t=>t.id==='heading-a');
 assert.equal(master(await saved()).length,1);assert.equal(master(await saved())[0].dueDate,'2027-01-04');
 await edit('2026-12-27');await past();
 await audit.getByRole('button',{name:/Complete task · Fictional follow up/}).click();
 await audit.getByRole('button',{name:/Find original · Sync: Fictional meeting/}).waitFor({state:'detached'});
 const result=await saved();
 assert.equal(result['done-2026-12-30'].filter(id=>id==='work-a').length,1);
 assert.ok(result['tasks-2026-12-30'].find(t=>t.id==='work-a').completedAt);
 assert.equal(master(result)[0].meetingId,'unknown-meeting');
 assert.ok(!(result['done-2026-12-28']||[]).includes('heading-a'));
 assert.deepEqual(errors,[]);
 console.log('PASS M10 cross-date master focus, broken source, deadline edit and original subtask completion');
 // v35.14.1: reproduce the deferred waiting task with fictional data.
 const waitPage=await browser.newPage({viewport:{width:1366,height:768},timezoneId:'America/Chicago'});
 waitPage.on('pageerror',e=>errors.push(e.message));
 await waitPage.clock.install({time:new Date('2027-01-01T15:00:00Z')});
 const longTitle='Fictional waiting follow-up with a deliberately long description to verify the notification wraps without horizontal clipping '+ 'VeryLongUnbrokenFictionalReference'.repeat(5);
 await waitPage.addInitScript(title=>{
   const put=Map.prototype.set;
   Map.prototype.set=function(key,value){
     if(key==='dps-v2'&&typeof value==='string'){
       if(!window.__waitingSample){
         const data=JSON.parse(value),sd=data.sd,day='2027-01-01',tasks=sd['tasks-'+day]||[];
         const waitingOn={person:'Fictional supervisor',expected:'2026-12-31',followup:'2026-12-31',history:[{at:'2026-12-30T12:00:00Z',action:'start',person:'Fictional supervisor',expected:'2026-12-31',followup:'2026-12-31'}]};
         sd['tasks-'+day]=[...tasks,{id:'wait-master',text:'Fictional deferred master',isMainTask:true,taskGroupId:'wait-group'},{id:'wait-child',text:'Fictional deferred child',taskGroupId:'wait-group',subtaskId:'wait-child-id',waitingOn},{id:'wait-loose',text:title,waitingOn}];
         sd['deferred-'+day]={...sd['deferred-'+day],'wait-child':'2027-01-05','wait-loose':'2027-01-05'};
         value=JSON.stringify(data);
       }
       window.__waitingSample=value;
     }
     return put.call(this,key,value);
   };
 },longTitle);
 await waitPage.goto('http://127.0.0.1:8765/DPS.html');
 await waitPage.getByRole('button',{name:'Explore with sample data'}).click();
 const waitingSnapshot=waitPage.getByRole('region',{name:'Waiting on Others',exact:true});
 await waitingSnapshot.getByText(/Deferred until 2027-01-05/).first().waitFor();
 assert.equal(await waitPage.getByRole('region',{name:'Action Center'}).getByText(/Waiting past expected completion: Fictional/).count(),0);
 await waitPage.locator('.dps-daily-nav').getByRole('button',{name:/To-Do/}).first().click();
 assert.equal(await waitPage.getByRole('region',{name:'Waiting follow-ups due'}).count(),0);
 const deferred=waitPage.locator('details[aria-label="Deferred"]');
 await deferred.locator('summary').click();
 const child=deferred.locator('[data-todo-task-id="wait-child"]'),loose=deferred.locator('[data-todo-task-id="wait-loose"]');
 await child.getByRole('button',{name:'Waiting: Fictional supervisor'}).click();
 await waitPage.getByLabel('Follow-up note').fill('Fictional waiting status edited while deferred');
 await waitPage.getByRole('button',{name:'Log follow-up',exact:true}).click();
 const savedWaiting=()=>waitPage.evaluate(()=>JSON.parse(window.__waitingSample).sd);
 const edited=(await savedWaiting())['tasks-2027-01-01'].find(t=>t.id==='wait-child');
 assert.equal(edited.waitingOn.expected,'2026-12-31');assert.equal(edited.waitingOn.history.length,2);assert.equal((await savedWaiting())['deferred-2027-01-01']['wait-child'],'2027-01-05');
 await loose.getByRole('button',{name:'Waiting: Fictional supervisor'}).waitFor();
 await loose.getByRole('button',{name:'Un-defer',exact:true}).click();
 const bell=waitPage.locator('.dps-notification-bell');
 await bell.locator('.dps-layout-trigger').click();
 await bell.getByRole('button',{name:/Waiting past expected completion: Fictional waiting follow-up/}).waitFor();
 const widths=await bell.locator('.dps-layout-disclosure-panel').evaluate(el=>({content:el.scrollWidth,width:el.clientWidth}));
 assert.ok(widths.content<=widths.width+1,JSON.stringify(widths));
 assert.equal(await bell.getByRole('button',{name:/Waiting past expected completion: Fictional deferred child/}).count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS v35.14.1 deferred grouped and standalone waits stay silent, editable history, un-defer reactivation and notification wrap');
 // v35.14.2: isolated real UI acceptance with exact, fictional timer discrepancies.
 const hot=await browser.newPage({viewport:{width:1366,height:768},timezoneId:'America/Chicago'});
 hot.setDefaultTimeout(10000);hot.on('pageerror',e=>errors.push(e.message));
 await hot.clock.install({time:new Date('2027-01-01T23:30:00Z')});
 await hot.addInitScript(()=>{
  const put=Map.prototype.set;
  Map.prototype.set=function(key,value){
   if(key==='dps-v2'&&typeof value==='string'){
    if(!window.__hotfixSample){
     const data=JSON.parse(value),sd=data.sd,at=(d,t)=>+new Date(d+'T'+t+':00');
     for(let i=0;i<14;i++){
      const d=new Date(2026,11,20+i,12),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const working=d.getDay()>0&&d.getDay()<6, punches=working&&date<'2027-01-01'?[{type:'in',at:at(date,'08:00')},{type:'out',at:at(date,'17:00')}]:[];
      sd['workday-'+date]={version:1,plan:{start:'08:00',end:'17:00',lunch:0,working},punches,leave:[],needsReview:false};
      sd['timerLogs-'+date]=[];
     }
     const date='2026-12-31',a=at(date,'16:55');
     sd['timerLogs-'+date]=[{id:'synthetic-exact-away',type:'Away',timerId:'away',startTime:'16:55',endTime:'17:04',startedAt:a,endedAt:at(date,'17:04')+51000,elapsedMs:591000,duration:10}];
     delete sd['payperiod-2026-12-20'];value=JSON.stringify(data);
    }
    window.__hotfixSample=value;
   }
   return put.call(this,key,value);
  };
 });
 await hot.goto('http://127.0.0.1:8765/DPS.html');
 await hot.getByRole('button',{name:'Explore with sample data'}).click();
 const savedHot=()=>hot.evaluate(()=>JSON.parse(window.__hotfixSample).sd);
 const dateNav=hot.getByRole('button',{name:'Planner date navigator'});
 await dateNav.click();await hot.getByLabel('Select planner date').fill('2026-12-31');
 assert.equal(await dateNav.getAttribute('aria-expanded'),'true');
 await hot.getByRole('button',{name:'Previous working day'}).click();
 assert.equal(await dateNav.getAttribute('aria-expanded'),'true');
 await hot.getByLabel('Select planner date').fill('2026-12-31');
 await hot.getByRole('button',{name:'Workday Log',exact:true}).click();
 assert.equal(await hot.getByLabel('Workday date').inputValue(),'2026-12-31');
 await hot.getByRole('button',{name:'Close workday log',exact:true}).click();
 assert.match(await hot.getByLabel('Selected day punches').innerText(),/In 08:00.*Out 17:00/);
 await hot.getByRole('button',{name:'Timecard',exact:true}).first().click();
 const tc=hot.locator('.dps-payperiod-modal'),target=tc.locator('tbody tr').filter({hasText:'2026-12-31'});
 await tc.getByRole('tab',{name:'Review & approve',exact:true}).click();
 await tc.getByRole('button',{name:'Mark submitted'}).click();
 await tc.getByText(/Review and acknowledge timer discrepancies first/).waitFor();
 const before=await savedHot();
 await target.getByRole('button',{name:'Review timer',exact:true}).click();
 await hot.getByText(/Away \(Away \/ non-work\)/).waitFor();
 await hot.getByText(/Outside: 4m 51s/).waitFor();
 await hot.getByRole('button',{name:'Acknowledge discrepancy'}).click();
 await target.getByText(/acknowledged/).waitFor();
 await tc.getByRole('button',{name:'Mark submitted'}).click();
 await tc.getByText('Submitted',{exact:true}).waitFor();
 await tc.getByRole('button',{name:'Mark approved'}).click();
 await tc.getByText('Approved',{exact:true}).waitFor();
 await hot.waitForFunction(()=>JSON.parse(window.__hotfixSample).sd['payperiod-2026-12-20']?.status==='approved');
 const after=await savedHot();
 assert.equal(after['payperiod-2026-12-20'].status,'approved');
 assert.deepEqual(after['workday-2026-12-31'],before['workday-2026-12-31']);
 assert.deepEqual(after['timerLogs-2026-12-31'],before['timerLogs-2026-12-31']);
 await tc.getByRole('button',{name:'Close timecard'}).click();
 assert.deepEqual(errors,[]);
 console.log('PASS v35.14.2 sticky historical date, selected punches, exact Away discrepancy acknowledgment, submitted/approved and unchanged records');
 // Guided reset uses actual planner controls, with no real data.
 const guided=await browser.newPage({viewport:{width:1366,height:768},timezoneId:'America/Chicago'});
 guided.setDefaultTimeout(10000);guided.on('pageerror',e=>errors.push(e.message));
 await guided.clock.install({time:new Date('2027-01-01T16:00:00Z')});
 await guided.goto('http://127.0.0.1:8765/DPS.html');
 await guided.getByRole('button',{name:'Explore with sample data'}).click();
 await guided.getByRole('button',{name:'Start Meetings',exact:true}).click();
 await guided.getByRole('button',{name:'Stop Meetings',exact:true}).waitFor();
 await guided.getByRole('button',{name:'Planner date navigator'}).click();
 await guided.getByLabel('Select planner date').fill('2027-01-02');
 await guided.getByLabel('Select planner date').waitFor();
 assert.equal(await guided.getByLabel('Select planner date').inputValue(),'2027-01-02');
 await guided.getByRole('button',{name:'Timer Log',exact:true}).first().click();
 await guided.getByRole('button',{name:'Reset Meetings',exact:true}).click();
 const reset=guided.getByRole('dialog',{name:'Timer running on another date'});
 await reset.waitFor();
 await reset.getByRole('button',{name:'Cancel'}).click();
 await guided.getByRole('button',{name:'Reset Meetings',exact:true}).click();
 await reset.getByRole('button',{name:'Open running date'}).click();
 await reset.waitFor({state:'hidden'});
 await guided.getByRole('button',{name:'Stop Meetings',exact:true}).waitFor();
 console.log('PASS cross-date reset cancel and navigate preserve the running timer');
 // Mount the real batch editor with a controlled fictional concurrent update.
 await guided.evaluate(()=>{
  const container=document.createElement('div');container.id='fictional-test-harness';
  Object.assign(container.style,{position:'fixed',inset:'0',background:'#171b23',zIndex:20000,padding:'20px',overflow:'auto'});
  document.body.append(container);
  const root=ReactDOM.createRoot(container);
  const now=+new Date('2027-01-01T10:00:00'),day='2026-12-30';
  let state={};
  const render=()=>root.render(React.createElement(WorkdayBatchEditor,{state,date:day,now,onSave:(records,bases)=>{window.__batchSaved={records,bases};return true;},onDirty:()=>{},onOpenDate:()=>{}}));
  window.__fictionalBatchChange=()=>{state={['workday-'+day]:{...workdayRecord({},day),punches:[{type:'in',at:workdayAt(day,'09:00')},{type:'out',at:workdayAt(day,'17:00')}]}};render();};
  window.__fictionalBatchClose=()=>{root.unmount();container.remove();};render();
 });
 const harness=guided.locator('#fictional-test-harness');
 await harness.getByLabel('Batch start date').fill('2026-12-30');
 await harness.getByLabel('Batch end date').fill('2026-12-31');
 await harness.getByRole('button',{name:'Load dates'}).click();
 await harness.getByRole('button',{name:'Select workdays'}).click();
 await harness.getByRole('button',{name:'Apply standard hours'}).click();
 await harness.getByLabel('Clock in 2026-12-31').fill('08:30');
 await guided.evaluate(()=>window.__fictionalBatchChange());
 await harness.getByRole('button',{name:'Review conflict'}).click();
 const conflict=guided.getByRole('dialog',{name:'Review batch conflict · 2026-12-30'});
 await conflict.getByText(/Current: 09:00/).waitFor();
 await conflict.getByRole('button',{name:'Cancel'}).click();
 await harness.getByRole('button',{name:'Review conflict'}).click();
 await conflict.getByRole('button',{name:'Keep proposed values for review'}).click();
 assert.equal(await harness.getByLabel('Clock in 2026-12-31').inputValue(),'08:30');
 guided.once('dialog',async d=>{assert.match(d.message(),/Replace existing punches/);await d.accept();});
 await harness.getByRole('button',{name:'Save all changes'}).click();
 await harness.getByText('Saved 2 workdays.',{exact:true}).waitFor();
 assert.equal(await guided.evaluate(()=>Object.keys(window.__batchSaved.records).length),2);
 await guided.evaluate(()=>window.__fictionalBatchClose());
 console.log('PASS stale batch review preserves unrelated edits; explicit replacement revalidated');
 // Exercise denied clipboard permissions, with synthetic text only.
 await guided.evaluate(async()=>{Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw new Error('fictional denial');}});await clipboardWriteOrSelect('Fictional clipboard text');});
 const manual=guided.getByRole('dialog',{name:'Copy text manually'});
 await manual.waitFor();assert.equal(await manual.getByLabel('Text to copy').inputValue(),'Fictional clipboard text');
 await manual.getByRole('button',{name:'Close'}).click();
 assert.deepEqual(errors,[]);
 console.log('PASS rejected clipboard write exposes selectable fictional text');
} finally {await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}
