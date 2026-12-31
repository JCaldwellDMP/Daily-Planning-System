// Isolated large-history browser regression. Only sample-mode data, no real folder or data.
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.DPS_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,...(process.env.DPS_BROWSER_PATH&&{executablePath:process.env.DPS_BROWSER_PATH})});
try {
 const page=await browser.newPage({viewport:{width:1920,height:1080},timezoneId:'America/Chicago'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.clock.install({time:new Date('2026-12-30T16:15:00Z')});
 await page.addInitScript(()=>{
   const put=Map.prototype.set;let seeded=false;
   Map.prototype.set=function(key,value){
     if(key==='dps-v2'&&typeof value==='string'){
       if(!seeded){
         const data=JSON.parse(value),sd=data.sd;
         const today=Object.keys(sd).find(k=>k.startsWith('tasks-')).slice(6);
         const slot=s=>{const h=8+Math.floor(s/4),m=String(s%4*15).padStart(2,'0');return (h%12||12)+':'+m+' '+(h>=12?'PM':'AM');};
         for(let i=1;i<=365;i++){
           const date=new Date(today+'T12:00:00');date.setDate(date.getDate()-i);
           const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
           const id='synthetic-task-'+i,blocks={};
           for(let j=0;j<32;j++)blocks[slot(j)]=[{itemId:id,text:'Synthetic historical event',timerDraftEnabled:j<4,timerDraftEventId:'synthetic-event-'+i,timerDraftCategory:'meeting'}];
           sd['time-'+day]=blocks;sd['tasks-'+day]=[{id,text:'Synthetic historical event',source:'manual',priority:'Medium'}];sd['done-'+day]=[id];
         }
         const first=sd['time-'+today]['9:00 AM'][0];Object.assign(first,{timerDraftEnabled:true,timerDraftEventId:'synthetic-current-event',timerDraftCategory:'meeting'});
         value=JSON.stringify(data);seeded=true;window.__stabilityToday=today;
       }
       window.__stabilitySample=value;
     }
     return put.call(this,key,value);
   };
 });
 await page.goto('http://127.0.0.1:8765/DPS.html');
 await page.getByRole('button',{name:'Explore with sample data'}).click({timeout:20000});
 await page.locator('.dps-growth-snapshot').waitFor({timeout:20000});
 await page.waitForFunction(()=>Object.keys(JSON.parse(window.__stabilitySample||'{}').sd?.timerDrafts||{}).length===366,{},{timeout:20000});
 await page.locator('.dps-daily-nav').getByRole('button',{name:'To-Do',exact:false}).first().click();
 await page.getByRole('button',{name:/^Start Admin(?:istration)?$/}).click();
 await page.getByRole('button',{name:'Start Special Projects',exact:true}).click();
 await page.getByRole('button',{name:/^Stop Admin(?:istration)?$/}).waitFor();
 await page.getByRole('button',{name:'Stop Special Projects',exact:true}).waitFor();
 await page.locator('button[title="Notes"]').first().click();
 const note=page.getByPlaceholder('Task notes...').first();
 await note.fill('Synthetic note typed while two timers run');
 await page.getByRole('button',{name:'Capture Inbox',exact:true}).click();
 await page.getByRole('dialog',{name:'Capture Inbox'}).waitFor();
 await page.getByRole('button',{name:'Close Capture Inbox'}).click();
 await page.getByRole('dialog',{name:'Capture Inbox'}).waitFor({state:'hidden'});
 await page.clock.setSystemTime(new Date('2026-12-30T16:17:00Z'));
 await page.getByRole('button',{name:/^Stop Admin(?:istration)?$/}).click({timeout:10000});
 await page.getByRole('button',{name:/^Start Admin(?:istration)?$/}).waitFor({timeout:10000});
 await page.getByRole('button',{name:'Stop Special Projects',exact:true}).click({timeout:10000});
 await page.getByRole('button',{name:'Start Special Projects',exact:true}).waitFor({timeout:10000});
 await page.waitForFunction(()=>{
   const sd=JSON.parse(window.__stabilitySample).sd,today=window.__stabilityToday;
   return sd['tasks-'+today].some(t=>t.notes==='Synthetic note typed while two timers run')&&(sd['timerLogs-'+today]||[]).length===2;
 },{},{timeout:10000});
 const state=await page.evaluate(()=>JSON.parse(window.__stabilitySample).sd);
 const today=await page.evaluate(()=>window.__stabilityToday);
 assert.equal(Object.keys(state.timerDrafts).length,366);
 assert.equal(new Set(state['timerLogs-'+today].map(row=>row.id)).size,2);
 assert.ok(state['timerLogs-'+today].every(row=>row.duration>0));
 assert.deepEqual(errors,[]);
 console.log('PASS 365 historical days, 11,680 slots, 366 pending drafts; note blur saves during concurrent timer stop, exactly two recorded sessions, no draft duplication or browser errors');
}finally{await browser.close();}
