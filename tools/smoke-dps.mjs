// Isolated Chromium smoke test; never uses the user's actual data.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const url='http://127.0.0.1:8765/';
const version=readFileSync('DPS.html','utf8').match(/const DPS_VERSION = '([^']+)'/)[1];
const browser=await chromium.launch({headless:true});
const options={viewport:{width:1920,height:1080},timezoneId:'America/Chicago'};
async function session(file){
  const context=await browser.newContext(options);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  async function seen(text){await page.getByText(text,{exact:false}).first().waitFor({state:'visible',timeout:10000});}
  function clean(){assert.equal(errors.length,0,errors.join('\n'));}
  try{
    const t=performance.now();
    await page.goto(url+file);
    await page.getByRole('button',{name:'Explore with sample data'}).click({timeout:20000});
    await seen('Daily Planning System');
    await seen('Confirm morning coverage');
    clean();
    return {context,page,seen,clean,errors,elapsed:Math.round(performance.now()-t)};
  }catch(e){console.log(errors);await context.close();throw e;}
}
let s;
try{
  s=await session('DPS.html');
  const {page,seen,clean}=s;
  await seen(version);
  console.log('PASS sample startup and populated Snapshot: '+version);
  async function nav(label){
    const button=page.getByRole('navigation',{name:'DPS views'}).getByRole('button',{name:label,exact:false});
    await button.click();
    await button.and(page.locator('[aria-current="page"]')).waitFor({state:'visible',timeout:10000});
    clean();
    console.log('PASS navigation: '+label);
  }
  await nav('To-Do');await seen('Confirm morning coverage');
  const entry=page.getByPlaceholder('Type a task… press Enter to add');
  for (const title of ['Fictional IT: Check test connection','Fictional IT: Review test chart','https://example.com','8:15 AM']) {
    await entry.fill(title); await entry.press('Enter'); await seen(title); clean();
  }
  const labels=page.getByRole('region',{name:'Task Labels'});
  await labels.getByText('Fictional IT:',{exact:true}).waitFor({state:'visible'});
  await page.getByRole('button',{name:'Batch Defer',exact:true}).click();
  await page.getByRole('combobox',{name:'Select tasks by label'}).selectOption('Fictional IT');
  await page.getByRole('button',{name:'Defer 2 selected',exact:true}).waitFor({state:'visible'});
  await page.getByRole('button',{name:'Cancel',exact:true}).first().click();
  await nav('Schedule');await seen('Confirm morning coverage');
  await nav('To-Do');await seen('Fictional IT: Check test connection');clean();
  console.log('PASS tagged task sidebar and batch selection; Schedule and To-Do remain usable');
  await page.getByRole('button',{name:'Batch Group',exact:true}).click();
  await page.getByRole('combobox',{name:'Main task',exact:true}).selectOption({label:'Fictional IT: Check test connection'});
  await page.getByRole('checkbox',{name:'Select Fictional IT: Review test chart for batch grouping',exact:true}).check();
  await page.getByRole('button',{name:'Group 1 selected',exact:true}).click();
  await page.getByRole('button',{name:'Delete main task Fictional IT: Check test connection',exact:true}).waitFor({state:'visible'});
  assert.equal(await page.getByText('Missing master',{exact:true}).count(),0,'A valid grouped or ordinary standalone task was labeled orphaned');
  clean();
  console.log('PASS grouped and standalone tasks are distinguished in To-Do');
  await nav('Training');
  await page.getByRole('button',{name:'👥 New Hire Training',exact:true}).click();
  await page.getByText('Sample Trainee',{exact:true}).first().click();
  await page.getByRole('button',{name:/Days \d+\/\d+/}).first().waitFor({state:'visible',timeout:10000});
  const daysButton=()=>page.getByRole('button',{name:/Days \d+\/\d+/}).first();
  await daysButton().click();
  const assigned=page.getByText(/^Assigned outline · /).first();
  await assigned.waitFor({state:'visible'});
  const originalAssigned=await assigned.textContent();
  await page.getByRole('combobox',{name:'Quiz benchmark size'}).selectOption('6');
  await page.getByRole('button',{name:/Quiz Score History/}).click();
  assert.equal(await page.getByRole('combobox',{name:'Quiz history benchmark size'}).inputValue(),'6');
  await page.getByRole('combobox',{name:'Quiz history benchmark size'}).selectOption('10');
  await page.getByRole('button',{name:'✕',exact:true}).last().click();
  assert.equal(await page.getByRole('combobox',{name:'Quiz benchmark size'}).inputValue(),'10');
  console.log('PASS browser quiz history and 6/10 benchmark preference');
  const mockButton=()=>page.getByRole('button',{name:/^📞 Calls \d+\/\d+/}).first();
  await mockButton().click();
  const beforeMock=await mockButton().textContent();
  await page.getByRole('button',{name:/^📥 Import$/}).click();
  await page.getByPlaceholder('Paste email text here…').fill('Date\t12/21/2026\nMock Call #\t28\nCall Title\tUnobserved fictional mock\nHubSpot Case#\t12345678901');
  await page.getByRole('button',{name:/Parse & Import/}).click();
  await seen('Unobserved fictional mock');
  assert.equal(await mockButton().textContent(),beforeMock,'An ungraded import must not increment progress');
  await page.getByRole('button',{name:/^📥 Import$/}).click();
  await page.getByPlaceholder('Paste email text here…').fill('Date\t12/21/2026\nMock Call #\t29\nCall Title\tGraded fictional mock\nDid they resolve the call?\tYes\n- Good Work');
  await page.getByRole('button',{name:/Parse & Import/}).click();
  await seen('Graded fictional mock');
  const beforeCount=Number(beforeMock.match(/Calls (\d+)\//)[1]);
  assert.equal(Number((await mockButton().textContent()).match(/Calls (\d+)\//)[1]),beforeCount+1);
  console.log('PASS browser mock import: ungraded stays ungraded, explicit grade counts');
  for(const label of [/^📞 Calls \d+\/\d+/,/^🤝 Buddy \d+\/\d+/,/^📊 Eval$/u,/^📌 Notes$/u]){
    await page.getByRole('button',{name:label}).click();
    await page.waitForTimeout(300);clean();
    console.log('PASS trainee detail: '+label);
  }
  await page.getByRole('button',{name:'📋 Outline',exact:true}).click();
  await page.getByRole('textbox',{name:'Saved outline name'}).fill('Fictional historical outline');
  await page.getByRole('button',{name:'Save copy',exact:true}).click();
  await seen('Saved immutable version.');
  await page.getByRole('button',{name:'+ Add Day',exact:true}).click();
  await seen('New Day');
  const originalQuiz=page.getByRole('combobox',{name:'Quiz history for Regular quiz'});
  await originalQuiz.waitFor({state:'visible'});
  const naturalHistory=(await originalQuiz.getByRole('option',{name:/Independent history/}).textContent()).match(/\((day:[^)]+)\)/)[1];
  await originalQuiz.selectOption('day:d_01');
  await seen('That history is already assigned to another quiz');
  await page.getByRole('textbox',{name:'Saved outline name'}).fill('Fictional relocated quiz');
  await page.getByRole('button',{name:'Save copy',exact:true}).click();
  await seen('Saved immutable version.');
  await page.getByRole('button',{name:'👥 New Hire Training',exact:true}).click();
  await page.getByText('Sample Trainee',{exact:true}).first().click();
  await daysButton().click();
  assert.equal(await assigned.textContent(),originalAssigned,'Current draft edits must not alter the assigned outline');
  await page.getByRole('button',{name:'📋 Outline',exact:true}).click();
  const savedSelect=page.getByRole('combobox',{name:'Saved outline',exact:true});
  const savedId=await savedSelect.getByRole('option').filter({hasText:'Fictional historical outline'}).getAttribute('value');
  await savedSelect.selectOption(savedId);
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Load as current',exact:true}).click();
  await seen('Loaded as an editable current outline.');
  assert.equal(await page.getByText('New Day',{exact:true}).count(),0);
  await page.getByRole('button',{name:'+ Add Day',exact:true}).click();
  const movedQuiz=page.getByRole('combobox',{name:'Quiz history for Regular quiz'});
  await movedQuiz.selectOption(naturalHistory);
  await seen('Quiz history linked for future assignments');
  assert.equal(await movedQuiz.inputValue(),naturalHistory);
  console.log('PASS browser history link reuses an archived quiz without allowing duplicate active identities');
  await page.getByRole('textbox',{name:'Saved outline name'}).fill('Fictional archive before rebuild');
  page.once('dialog',d=>d.dismiss());
  await page.getByRole('button',{name:'Archive & Start New',exact:true}).click();
  assert.equal(await page.getByRole('combobox',{name:'Quiz history for Regular quiz'}).count(),1,'Cancelled archive changed the outline');
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Archive & Start New',exact:true}).click();
  await seen('Archived current outline. Started a blank Day 1.');
  assert.equal(await page.locator('fieldset [draggable=true]').count(),1);
  assert.equal(await page.getByRole('combobox',{name:'Quiz history for Regular quiz'}).count(),0,'Blank day inherited a quiz');
  assert.equal(await page.getByText('New Day',{exact:true}).count(),1);
  await page.getByPlaceholder('New checkbox label…').fill('Fictional first checklist step');
  await page.getByRole('button',{name:'+ Add Step',exact:true}).click();
  await page.locator('input[value="Fictional first checklist step"]').waitFor({state:'visible'});
  await page.getByRole('button',{name:'👥 New Hire Training',exact:true}).click();
  await page.getByText('Sample Trainee',{exact:true}).first().click();
  await daysButton().click();
  assert.equal(await assigned.textContent(),originalAssigned,'Archiving must not repin existing trainees');
  await page.getByRole('button',{name:'📋 Outline',exact:true}).click();
  await page.getByText('New Day',{exact:true}).click();
  await page.locator('input[value="Fictional first checklist step"]').waitFor({state:'visible'});
  const archiveId=await savedSelect.getByRole('option').filter({hasText:'Fictional archive before rebuild'}).getAttribute('value');
  assert.ok(archiveId,'Archive copy did not survive leaving the Outline tab');
  await savedSelect.selectOption(archiveId);
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Load as current',exact:true}).click();
  await seen('Loaded as an editable current outline.');
  assert.equal(await page.locator('input[value="Fictional first checklist step"]').count(),0);
  console.log('PASS archive cancellation, blank outline, custom step, pinned trainee, persistence and restore');
  clean();console.log('PASS browser saved versions and trainee pinning');
  await nav('Department');
  await nav('Projects');await seen('Prepare a coaching guide');
  await nav('Standup & Meetings');
  await nav('Stats');
  await nav('Snapshot');await seen('Confirm morning coverage');
  clean();
  console.log('PASS Chromium smoke; no page/console errors');
  await s.context.close();s=null;
  if(existsSync('DPS-baseline.html')){
    const times={baseline:[],candidate:[]};
    for(let i=0;i<3;i++){
      for(const [key,file] of (i%2===0?[['baseline','DPS-baseline.html'],['candidate','DPS.html']]:[['candidate','DPS.html'],['baseline','DPS-baseline.html']])){
        const sample=await session(file);times[key].push(sample.elapsed);await sample.context.close();
      }
    }
    const median=a=>[...a].sort((x,y)=>x-y)[1];
    console.log('Sample startup baseline ms: '+times.baseline.join(', ')+'; median '+median(times.baseline));
    console.log('Sample startup candidate ms: '+times.candidate.join(', ')+'; median '+median(times.candidate));
  }
}catch(e){if(s){console.log((await s.page.locator('body').innerText()).slice(0,5000));console.log(s.errors);}throw e;}
finally{await browser.close();}
