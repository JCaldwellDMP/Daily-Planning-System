// Capture Inbox Phase 4B: local intake and reviewed native task and calendar adapters.
// DCP_CORE_BEGIN
function dcpSchemas() {
  return {
    'task/create':'title date due_date priority notes project_hint parent_hint',
    'task/update':'task_hint date title due_date priority notes project_hint',
    'task/complete':'task_hint date notes',
    'master_task/create':'title date due_date notes',
    'calendar_event/create':'title date start_time end_time duration_minutes task_hint notes timer_requested timer_hint',
    'calendar_event/update':'event_hint date target_date start_time end_time duration_minutes title notes timer_requested timer_hint',
    'project/create':'title project_kind notes import_mode created_date',
    'objective/create':'project_hint project_kind title notes',
    'objective/update':'project_hint project_kind objective_hint title notes',
    'milestone/create':'project_hint project_kind objective_hint title notes created_date due_date completed completed_date completed_at',
    'milestone/assign':'project_hint project_kind milestone_hint objective_hint unassign',
    'milestone/update':'project_hint project_kind objective_hint milestone_hint title notes due_date',
    'milestone/complete':'project_hint project_kind objective_hint milestone_hint',
    'task/update_in_project':'project_hint project_kind objective_hint milestone_hint parent_hint task_hint title notes',
    'task/complete_in_project':'project_hint project_kind objective_hint milestone_hint parent_hint task_hint',
    'task/create_in_project':'project_hint project_kind objective_hint milestone_hint parent_hint title notes created_date due_date completed completed_date completed_at',
    'project/update':'project_hint project_kind title notes',
    'project/complete':'project_hint project_kind notes',
    'timer_session/create':'date start_time end_time duration_minutes timer_hint title notes project_hint task_hint related_event_capture_id',
    'workday_correction/propose':'date clock_in lunch_start lunch_end clock_out no_lunch notes',
    'meeting_note/create':'meeting_hint topic_hint date body',
    'training_session/propose':'title date start_time end_time duration_minutes training_hint notes',
    'reflection/create':'title date body reflection_kind',
    'routine/propose':'title routine_hint date start_time end_time notes timer_requested timer_hint',
    'terminology/create':'term definition category aliases',
    'terminology/update':'term_hint term definition category aliases',
    'terminology/request_delete':'term_hint notes',
    'deletion_request/propose':'target_kind target_hint date notes'
  };
}
function dcpId(x) {
  return typeof x==='string'&&/^[A-Za-z0-9_:-]{8,128}$/.test(x)&&!Object.hasOwn(Object.prototype,x)&&x!=='prototype';
}
function dcpStamp(x) {
  return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(x)&&isPlannerDate(x.slice(0,10))&&Number.isFinite(Date.parse(x));
}
function dcpKeys(x,allowed,required=[]) {
  return isRecord(x)&&Object.keys(x).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(x,k));
}
function dcpText(x,max) {
  return typeof x==='string'&&x.length<=max&&x.trim().length>0&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x);
}
function dcpTime(x,allowMidnight=false) {
  return typeof x==='string'&&(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x)||allowMidnight&&x==='24:00');
}
function dcpMinute(x) {
  return Number(x.slice(0,2))*60+Number(x.slice(3));
}
// A bounded scanner rejects duplicate and prototype keys before JSON.parse can discard them.
function dcpStrictJson(raw) {
  if(typeof raw!=='string'||raw.length>262144||new TextEncoder().encode(raw).length>262144)throw new Error('Package exceeds the 256 KiB limit.');
  const text=raw.trim().replace(/^\uFEFF/,'').replace(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i,'$1').trim();
  let pos=0,nodes=0;
  const ws=()=>{while(pos<text.length&&/[ \t\r\n]/.test(text[pos]))pos++;};
  const fail=()=>{throw new Error('Invalid JSON, duplicate key, unsafe key, or excessive nesting.');};
  const str=()=>{const start=pos++;while(pos<text.length){const c=text[pos++];if(c==='"'){let value;try{value=JSON.parse(text.slice(start,pos));}catch(e){fail();}if(value.length>4000)fail();return value;}if(c==='\\')pos++;}fail();};
  const value=depth=>{
    if(depth>12||++nodes>30000)fail();ws();const c=text[pos];
    if(c==='"'){str();return;}
    if(c==='{'){pos++;ws();const keys=new Set();if(text[pos]==='}'){pos++;return;}for(;;){ws();if(text[pos]!=='"')fail();const k=str();if(keys.has(k)||['__proto__','prototype','constructor'].includes(k))fail();keys.add(k);ws();if(text[pos++]!==':')fail();value(depth+1);ws();const sep=text[pos++];if(sep==='}')return;if(sep!==',')fail();}}
    if(c==='['){pos++;ws();if(text[pos]===']'){pos++;return;}for(;;){value(depth+1);ws();const sep=text[pos++];if(sep===']')return;if(sep!==',')fail();}}
    const match=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(pos));
    if(!match||/^-?\d/.test(match[0])&&!Number.isFinite(Number(match[0])))fail();pos+=match[0].length;
  };
  value(0);ws();if(pos!==text.length)fail();
  try{return JSON.parse(text);}catch(e){fail();}
}
function dcpCanonical(x) {
  if(Array.isArray(x))return '['+x.map(dcpCanonical).join(',')+']';
  if(isRecord(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+dcpCanonical(x[k])).join(',')+'}';
  return JSON.stringify(x);
}
async function dcpDigest(x) {
  if(!globalThis.crypto?.subtle)throw new Error('Secure package hashing is unavailable. Open DPS in its normal secure browser.');
  const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(dcpCanonical(x)));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
function dcpField(key,v) {
  if(['term','term_hint'].includes(key))return dcpText(v,120);
  if(key==='definition')return dcpText(v,2000);
  if(key==='category')return typeof v==='string'&&v.length<=80;
  if(key==='aliases')return Array.isArray(v)&&v.length<=20&&v.every(a=>dcpText(a,120));
  if(v===null)return true;
  if(['date','due_date','target_date','created_date','completed_date'].includes(key))return isPlannerDate(v);
  if(['start_time','clock_in','lunch_start','lunch_end','clock_out','end_time'].includes(key))return dcpTime(v,['end_time','clock_out'].includes(key));
  if(key==='duration_minutes')return Number.isInteger(v)&&v>=1&&v<=1440;
  if(['timer_requested','no_lunch','unassign','completed'].includes(key))return typeof v==='boolean';
  if(key==='completed_at')return dcpStamp(v);
  if(key==='priority')return ['low','medium','high'].includes(v);
  if(key==='project_kind')return ['personal','department'].includes(v);
  if(key==='import_mode')return v==='hierarchy';
  if(key==='reflection_kind')return ['observation','reflection','improvement','feedback'].includes(v);
  if(key==='target_kind')return ['task','project','calendar_event','meeting','routine','timer_session','terminology'].includes(v);
  if(key==='related_event_capture_id')return dcpId(v);
  return dcpText(v,['notes','body'].includes(key)?4000:240);
}
// Hierarchy proposals use explicit review and project-first persistence.
function dcpHierarchyProposal(q){
 return !!q&&(['objective','milestone'].includes(q.type)||q.type==='task'&&['create_in_project','update_in_project','complete_in_project'].includes(q.action)||q.type==='project'&&['update','complete'].includes(q.action));
}
function dcpHierarchyDestinations(q,personal,department){
 if(!dcpHierarchyProposal(q))return [];
 const p=q.payload;
 const lists=p.project_kind==='personal'?[[null,personal]]:Object.entries(department||{});
 return lists.flatMap(([bucket,projects])=>Array.isArray(projects)?projects.filter(project=>project&&!project.archived&&dcpExact(project.title,p.project_hint)).map(project=>({id:project.id,bucket,title:project.title})):[]);
}
// An already saved capture marker is stronger than a title that may have been renamed.
function dcpProjectMutation(q){return !!q&&(q.type==='project'&&['update','complete'].includes(q.action)||q.type==='milestone'&&['update','complete'].includes(q.action)||q.type==='task'&&['update_in_project','complete_in_project'].includes(q.action));}
function dcpExistingProjectReview(project,q,objective,milestone,parent,now){
 const p=q.payload,complete=['complete','complete_in_project'].includes(q.action),done=x=>!!(x.done||x.status==='done'),childrenDone=x=>(x.subtasks||[]).every(done),stepsDone=x=>(x.steps||[]).every(y=>done(y)&&childrenDone(y));
 const unique=(list,field,hint)=>{const a=list.filter(x=>dcpExact(x[field],hint));return a.length===1?a[0]:null;};
 const patch=(e,field,list)=>{if(p.title&&list.some(x=>x!==e&&dcpExact(x[field],p.title)))return null;return {...e,...(p.title?{[field]:p.title.trim()}:{}),...(Object.hasOwn(p,'notes')?{notes:p.notes??''}:{}),...(Object.hasOwn(p,'due_date')?{dueDate:p.due_date}: {})};};
 const describe=(e,field)=>JSON.stringify({title:e[field],notes:e.notes??e.description??'',done:done(e),status:e.status??null,due_date:e.dueDate??null});
 if(q.type==='project'){
   if(complete&&(project.items.some(x=>!done(x)||!childrenDone(x)||!stepsDone(x))))return null;
   const next={...project,...(p.title?{title:p.title.trim()}:{}),...(Object.hasOwn(p,'notes')?{description:p.notes??''}:{}),...(complete?{status:'complete'}:{})};
   return {next,id:project.id,recordKind:'project',before:describe(project,'title'),after:describe(next,'title')};
 }
 if(milestone&&(milestone.objectiveId??null)!==(objective?.id??null))return null;
 if(q.type==='milestone'){
   if(!milestone||complete&&!stepsDone(milestone))return null;
   let updated=patch(milestone,'title',project.items.filter(x=>x.type==='milestone'));if(!updated)return null;
   if(complete)updated=projectCompletionUpdate(milestone,{done:true,status:'done'},now);
   return {next:{...project,items:project.items.map(x=>x===milestone?updated:x)},id:milestone.id,recordKind:'milestone',before:describe(milestone,'title'),after:describe(updated,'title')};
 }
 const list=parent?parent.subtasks||[]:milestone?milestone.steps||[]:project.items.filter(x=>x.type==='task'),item=unique(list,'text',p.task_hint);
 if(!item||complete&&!childrenDone(item))return null;
 let updated=patch(item,'text',list);if(!updated)return null;
 if(complete)updated=projectCompletionUpdate(item,{done:true},now);
 let items;
 if(parent)items=project.items.map(x=>x===milestone?{...x,steps:x.steps.map(y=>y===parent?{...y,subtasks:(y.subtasks||[]).map(z=>z===item?updated:z)}:y)}:x);
 else if(milestone){const steps=milestone.steps.map(x=>x===item?updated:x);let m={...milestone,steps};if(complete&&steps.length&&steps.every(x=>done(x)&&childrenDone(x))&&!done(milestone))m=projectCompletionUpdate(milestone,{steps,done:true,status:'done'},now);items=project.items.map(x=>x===milestone?m:x);}
 else items=project.items.map(x=>x===item?updated:x);
 return {next:{...project,items},id:item.id,recordKind:parent?'subtask':milestone?'step':'task',before:describe(item,'text'),after:describe(updated,'text')};
}
// Pure reviewed adapter. Nested subtasks require an exact milestone task destination.
function dcpHierarchyReview(state,row,personal,department){
 const q=row?.proposal,p=q?.payload;
 if(!dcpHierarchyProposal(q)||!dcpPending(row)||q.corrects_capture_id||dcpProjectImportMembership(state,row.id))return null;
 const ledger=dcpLedger(state);
 const candidates=(p.project_kind==='personal'?[[null,personal]]:Object.entries(department||{})).flatMap(([bucket,list])=>Array.isArray(list)?list.filter(x=>x?.dcpHierarchyApplied?.[row.id]).map(x=>({id:x.id,bucket,title:x.title})):[]);
 if(candidates.length>1)return null;
 const matches=candidates.length?candidates:dcpHierarchyDestinations(q,personal,department);
 if(matches.length!==1)return null;
 const dest=matches[0],list=dest.bucket===null?personal:department[dest.bucket];
 const project=list.find(x=>x.id===dest.id);
 if(!project||project.status==='archived'||!Array.isArray(project.items)||!Array.isArray(project.objectives||[]))return null;
 const unique=(items,hint,field)=>{const found=items.filter(x=>dcpExact(x[field],hint));return found.length===1?found[0]:null;};
 const objectives=project.objectives||[],milestones=project.items.filter(x=>x.type==='milestone');
 const objective=p.objective_hint?unique(objectives,p.objective_hint,'title'):null;
 const milestone=p.milestone_hint?unique(milestones,p.milestone_hint,'title'):null;
 
 const parent=p.parent_hint?unique(milestone?.steps||[],p.parent_hint,'text'):null;
 const id='dcp-project-'+row.id,kind=q.type==='task'?(parent?'subtask':milestone?'step':'task'):q.type;
 const target={kind:'project_hierarchy',projectKind:p.project_kind,projectId:project.id,bucket:dest.bucket,id,recordKind:kind};
 const markers=project.dcpHierarchyApplied||{};
 const prior=markers[row.id]?.fingerprint===row.fingerprint?markers[row.id].target:null;
 if(markers[row.id]&&!prior)return null;
 if(Object.values(ledger.packages).some(pkg=>pkg.entries.some(e=>e.id===row.id&&e.code==='ID_CONTENT_CONFLICT')))return null;
 if(prior){if(!dcpHierarchyTargetExists(prior,personal,department))return null;return {dest,project,next:project,target:prior,signature:dcpCanonical([project,q]),before:'Previously saved project operation',after:'Recover capture receipt'};}
 if(p.objective_hint&&!objective||p.milestone_hint&&!milestone||p.parent_hint&&!parent)return null;
 if(dcpProjectMutation(q)&&(q.group_id||q.depends_on?.length||project.archived||project.status==='complete'&&q.type!=='project'))return null;
 if(q.depends_on?.length){
   if(q.depends_on.length!==1)return null;
   const dep=ledger.captures[q.depends_on[0]],t=dep?.target;
   if(Object.values(ledger.packages).some(pkg=>pkg.entries.some(e=>e.id===q.depends_on[0]&&e.code==='ID_CONTENT_CONFLICT')))return null;
   if(!dep||!['applied','linked_existing'].includes(dep.status)||t?.kind!=='project_hierarchy'||t.projectKind!==p.project_kind||t.projectId!==project.id||t.bucket!==dest.bucket)return null;
   if(!(t.recordKind==='objective'&&objective?.id===t.id||t.recordKind==='milestone'&&milestone?.id===t.id||t.recordKind==='step'&&parent?.id===t.id))return null;
 }
 let next,before='New record',after=p.title||p.objective_hint||'Unassigned';
 const duplicate=(items,field)=>items.some(x=>x.id===id||dcpExact(x[field],p.title));
 if(dcpProjectMutation(q)){
   if(q.type==='project'&&p.title&&(p.project_kind==='personal'?[personal]:Object.values(department)).some(a=>Array.isArray(a)&&a.some(x=>x!==project&&dcpExact(x.title,p.title))))return null;
   const mutation=dcpExistingProjectReview(project,q,objective,milestone,parent,new Date().toISOString());
   if(!mutation)return null;
   next=mutation.next;target.id=mutation.id;target.recordKind=mutation.recordKind;before=[project.title,objective?.title,milestone?.title,parent?.text].filter(Boolean).join(' → ')+' | '+mutation.before;after=mutation.after;
 }else if(q.type==='objective'&&q.action==='create'){
   if(duplicate(objectives,'title'))return null;
   next={...project,objectives:[...objectives,{id,title:p.title.trim(),description:p.notes||''}]};
 }else if(q.type==='objective'){
   if(p.title&&objectives.some(x=>x!==objective&&dcpExact(x.title,p.title)))return null;
   target.id=objective.id;before=objective.title+' | '+(objective.description||'');after=(p.title||objective.title)+' | '+(p.notes??objective.description??'');
   next={...project,objectives:objectives.map(x=>x===objective?{...x,title:p.title?.trim()||x.title,description:p.notes??x.description??''}:x)};
 }else if(q.type==='milestone'&&q.action==='create'){
   if(duplicate(milestones,'title'))return null;
   next={...project,items:[...project.items,{id,type:'milestone',title:p.title.trim(),objectiveId:objective?.id??null,dateCreated:row.receivedAt.slice(0,10),dueDate:null,status:'not-started',steps:[],notes:p.notes||''}]};
 }else if(q.type==='milestone'){
   target.id=milestone.id;before=objectives.find(x=>x.id===milestone.objectiveId)?.title||'Unassigned';
   next={...project,items:project.items.map(x=>x===milestone?{...x,objectiveId:objective?.id??null}:x)};
 }else if(parent){
   if((milestone.objectiveId??null)!==(objective?.id??null)||milestone.done||milestone.status==='done'||parent.done||duplicate(parent.subtasks||[],'text'))return null;
   before=milestone.title+' / '+parent.text;
   next={...project,items:project.items.map(x=>x===milestone?{...x,steps:x.steps.map(y=>y===parent?{...y,subtasks:[...(y.subtasks||[]),{id,text:p.title.trim(),done:false,notes:p.notes||''}]}:y)}:x)};
 }else if(milestone){
   if((milestone.objectiveId??null)!==(objective?.id??null)||milestone.done||milestone.status==='done'||duplicate(milestone.steps||[],'text'))return null;
   next={...project,items:project.items.map(x=>x===milestone?{...x,steps:[...(x.steps||[]),{id,text:p.title.trim(),done:false,notes:p.notes||''}]}:x)};
 }else{
   if(duplicate(project.items.filter(x=>x.type==='task'),'text'))return null;
   next={...project,items:[...project.items,{id,type:'task',text:p.title.trim(),done:false,dateCreated:row.receivedAt.slice(0,10),notes:p.notes||''}]};
 }
 next={...next,dcpHierarchyApplied:{...markers,[row.id]:{fingerprint:row.fingerprint,target}}};
 return {dest,project,next,target,signature:dcpCanonical([project,q]),before,after};
}
function dcpHierarchyTargetExists(t,personal,department){
 const list=t.projectKind==='personal'?personal:department?.[t.bucket];
 const project=Array.isArray(list)&&list.find(x=>x.id===t.projectId);
 if(!project)return false;
 if(t.recordKind==='project')return t.id===project.id;
 if(t.recordKind==='objective')return (project.objectives||[]).some(x=>x.id===t.id);
 if(t.recordKind==='subtask')return project.items.some(x=>(x.steps||[]).some(y=>(y.subtasks||[]).some(z=>z.id===t.id)));
 if(t.recordKind==='step')return project.items.some(x=>(x.steps||[]).some(y=>y.id===t.id));
 return project.items.some(x=>x.id===t.id&&x.type===t.recordKind);
}
function dcpHierarchyOutcome(state,id,target,now){
 const row=dcpLedger(state).captures[id];
 if(!row||!dcpPending(row)||!dcpHierarchyProposal(row.proposal))return state;
 return dcpUpdateRow(state,row,{status:'applied',code:null,target},now);
}

function dcpRowCode(row) {
  if(!dcpKeys(row,['capture_id','type','action','payload','group_id','depends_on','corrects_capture_id'],['capture_id','type','action','payload'])||!dcpId(row.capture_id)||typeof row.type!=='string'||typeof row.action!=='string')return 'INVALID_ROW';
  const key=row.type+'/'+row.action,schemas=dcpSchemas();
  if(!Object.hasOwn(schemas,key))return 'UNSUPPORTED_OPERATION';
  if(row.group_id!=null&&!dcpId(row.group_id)||row.corrects_capture_id!=null&&(!dcpId(row.corrects_capture_id)||row.corrects_capture_id===row.capture_id))return 'INVALID_ROW';
  if(row.depends_on!==undefined&&(!Array.isArray(row.depends_on)||row.depends_on.length>10||new Set(row.depends_on).size!==row.depends_on.length||row.depends_on.some(id=>!dcpId(id))))return 'INVALID_ROW';
  const p=row.payload;
  if(!dcpKeys(p,schemas[key].split(' '))||!Object.entries(p).every(([k,v])=>dcpField(k,v)))return 'INVALID_ROW';
  if(p.start_time&&p.end_time&&(dcpMinute(p.end_time)<=dcpMinute(p.start_time)||p.duration_minutes!=null&&p.duration_minutes!==dcpMinute(p.end_time)-dcpMinute(p.start_time)))return 'INVALID_ROW';
  if(termsProposal({proposal:row})){
    if(row.group_id||row.corrects_capture_id||row.depends_on?.length)return 'INVALID_ROW';
    if(key==='terminology/create'&&(!p.term||!p.definition)||key==='terminology/update'&&(!p.term_hint||!['term','definition','category','aliases'].some(k=>Object.hasOwn(p,k)))||key==='terminology/request_delete'&&!p.term_hint)return 'INVALID_ROW';
  }
  if(dcpHierarchyProposal(row)){
    if(!p.project_hint||!p.project_kind)return 'INVALID_ROW';
    if(dcpProjectMutation(row)){
      if(row.group_id||row.corrects_capture_id||row.depends_on?.length)return 'INVALID_ROW';
      if(row.type==='milestone'&&!p.milestone_hint||row.type==='task'&&(!p.task_hint||p.parent_hint&&!p.milestone_hint||p.objective_hint&&!p.milestone_hint))return 'INVALID_ROW';
      if(['update','update_in_project'].includes(row.action)&&!['title','notes','due_date'].some(k=>Object.hasOwn(p,k)))return 'INVALID_ROW';
    }
    if(row.action==='create'||row.action==='create_in_project'){if(!p.title)return 'INVALID_ROW';}
    if(row.type==='objective'&&row.action==='update'&&(!p.objective_hint||!p.title&&!p.notes))return 'INVALID_ROW';
    if(row.action==='assign'&&(!p.milestone_hint|| (p.unassign===true ? !!p.objective_hint : !p.objective_hint)))return 'INVALID_ROW';
    if(row.action==='create_in_project'&&(p.objective_hint&&!p.milestone_hint||p.parent_hint&&!p.milestone_hint))return 'INVALID_ROW';
  }
  if(key==='project/create'&&Object.hasOwn(p,'import_mode')&&(p.import_mode!=='hierarchy'||!p.project_kind||!dcpId(row.group_id)||row.depends_on?.length||row.corrects_capture_id))return 'INVALID_ROW';
  const required={'task/create':'title','task/update':'task_hint','task/complete':'task_hint','master_task/create':'title','calendar_event/create':'title','calendar_event/update':'event_hint','project/create':'title','project/update':'project_hint','project/complete':'project_hint','meeting_note/create':'body','training_session/propose':'title','reflection/create':'body','routine/propose':'title','deletion_request/propose':'target_hint'}[key];
  if(required&&!p[required]||!Object.values(p).some(v=>v!==null))return 'INVALID_ROW';
  return null;
}
// v35.14.0 CP1: an opt-in, dedicated new-project package has one declared root
// and one immediate parent per child. This is a pure preview structure, not an
// application adapter. Legacy group_id remains advisory and never authorizes writes.
function dcpProjectImportPlan(packet) {
  const fail=(code,id=null)=>({ok:false,code,id});
  if(!Array.isArray(packet?.rows)||!packet.rows.length||packet.rows.length>100)return fail('PROJECT_IMPORT_INVALID_PACKAGE');
  const rows=packet.rows;
  for(const row of rows){
    if(!row||row.code||!row.proposal||dcpRowCode(row.proposal)||row.id!==row.proposal.capture_id)
      return fail('PROJECT_IMPORT_INVALID_ROW',row?.id??null);
  }
  const roots=rows.filter(r=>r.proposal.type==='project'&&r.proposal.action==='create'&&r.proposal.payload.import_mode==='hierarchy');
  if(roots.length!==1)return fail('PROJECT_IMPORT_ROOT_COUNT');
  const root=roots[0],q=root.proposal,p=q.payload,group=q.group_id;
  const index=new Map(rows.map(r=>[r.id,r]));
  if(index.size!==rows.length)return fail('PROJECT_IMPORT_DUPLICATE_ID');
  const nodes=new Map(),children=new Map(),visiting=new Set();
  const titleKey=s=>String(s).trim().replace(/\s+/g,' ').toLowerCase();
  const build=id=>{
    if(nodes.has(id))return nodes.get(id);
    if(visiting.has(id))throw fail('PROJECT_IMPORT_CYCLE',id);
    const row=index.get(id);
    if(!row)throw fail('PROJECT_IMPORT_MISSING_PARENT',id);
    const c=row.proposal,v=c.payload;
    if(c.group_id!==group||c.corrects_capture_id)throw fail('PROJECT_IMPORT_GROUP',id);
    visiting.add(id);
    let kind,depth,parent=null,objective=null,milestone=null,task=null;
    if(id===root.id){kind='project';depth=0;}
    else{
      if(!Array.isArray(c.depends_on)||c.depends_on.length!==1)throw fail('PROJECT_IMPORT_PARENT_COUNT',id);
      if(!dcpExact(v.project_hint,p.title)||v.project_kind!==p.project_kind)throw fail('PROJECT_IMPORT_PROJECT_HINT',id);
      parent=build(c.depends_on[0]);
      depth=parent.depth+1;
      if(c.type==='objective'&&c.action==='create'&&parent.kind==='project'){
        kind='objective';
      }else if(c.type==='milestone'&&c.action==='create'&&['project','objective'].includes(parent.kind)){
        kind='milestone';
        objective=parent.kind==='objective'?parent.id:null;
        if(objective?!v.objective_hint||!dcpExact(v.objective_hint,parent.title):v.objective_hint)throw fail('PROJECT_IMPORT_OBJECTIVE_HINT',id);
      }else if(c.type==='task'&&c.action==='create_in_project'&&parent.kind==='project'&&!v.milestone_hint&&!v.objective_hint&&!v.parent_hint){
        kind='task';
      }else if(c.type==='task'&&c.action==='create_in_project'&&parent.kind==='milestone'&&!v.parent_hint){
        kind='step';milestone=parent.id;objective=parent.objectiveId;
        if(!v.milestone_hint||!dcpExact(v.milestone_hint,parent.title))throw fail('PROJECT_IMPORT_MILESTONE_HINT',id);
        if(objective?!v.objective_hint||!dcpExact(v.objective_hint,nodes.get(objective).title):v.objective_hint)throw fail('PROJECT_IMPORT_OBJECTIVE_HINT',id);
      }else if(c.type==='task'&&c.action==='create_in_project'&&parent.kind==='step'){
        kind='subtask';milestone=parent.milestoneId;objective=parent.objectiveId;task=parent.id;
        if(!v.parent_hint||!dcpExact(v.parent_hint,parent.title))throw fail('PROJECT_IMPORT_TASK_HINT',id);
        if(!v.milestone_hint||!dcpExact(v.milestone_hint,nodes.get(milestone).title))throw fail('PROJECT_IMPORT_MILESTONE_HINT',id);
        if(objective?!v.objective_hint||!dcpExact(v.objective_hint,nodes.get(objective).title):v.objective_hint)throw fail('PROJECT_IMPORT_OBJECTIVE_HINT',id);
      }else throw fail('PROJECT_IMPORT_PARENT_KIND',id);
    }
    if((v.completed_date||v.completed_at)&&v.completed!==true||v.completed_at&&v.completed_date&&v.completed_at.slice(0,10)!==v.completed_date||v.created_date&&(v.completed_date||v.completed_at?.slice(0,10))&&(v.completed_date||v.completed_at.slice(0,10))<v.created_date)throw fail('PROJECT_IMPORT_HISTORY',id);
    const history=Object.fromEntries(['created_date','due_date','completed','completed_date','completed_at'].filter(k=>v[k]!=null).map(k=>[k,v[k]]));
    const node={...history,id,parentId:parent?.id??null,kind,depth,title:v.title.trim(),notes:v.notes??null,objectiveId:objective,milestoneId:milestone,taskId:task,fingerprint:row.fingerprint};
    nodes.set(id,node);visiting.delete(id);return node;
  };
  try{for(const row of rows)build(row.id);}catch(error){if(error?.ok===false)return error;throw error;}
  const names=new Set();
  for(const row of rows){
    const node=nodes.get(row.id);
    if(node.kind==='project')continue;
    // Existing native adapters require milestone names to be unique project-wide.
    // Other record types are unique within their immediate native parent.
    const key=JSON.stringify([node.kind,node.kind==='milestone'?root.id:node.parentId,titleKey(node.title)]);
    if(names.has(key))return fail('PROJECT_IMPORT_DUPLICATE_TITLE',node.id);
    names.add(key);
    const list=children.get(node.parentId)||[];list.push(node);children.set(node.parentId,list);
  }
  const ordered=[];
  const append=node=>{ordered.push(node);for(const child of children.get(node.id)||[])append(child);};
  append(nodes.get(root.id));
  if(ordered.length!==rows.length)return fail('PROJECT_IMPORT_DISCONNECTED');
  return {ok:true,packageId:packet.id,groupId:group,rootId:root.id,projectKind:p.project_kind,nodes:ordered};
}

// Dedicated package review never infers a department destination.
function dcpProjectImportRoot(plan,personal,department,bucket,allowed,now){
 const fail=code=>({ok:false,code});
 if(!plan?.ok||!dcpStamp(now))return fail('Invalid project plan');
 if(plan.projectKind==='personal'?bucket!==null:!allowed.includes(bucket)||!Array.isArray(department?.[bucket]))return fail('Choose a valid local department bucket');
 const root=plan.nodes[0],id='dcp-project-'+root.id;
 const lists=plan.projectKind==='personal'?[personal]:Object.values(department);
 if(lists.some(list=>Array.isArray(list)&&list.some(p=>p.id===id||dcpExact(p.title,root.title))))return fail('Existing project title or identity; no duplicate created');
 return {ok:true,project:{id,title:root.title,description:root.notes||'',status:'active',created:now,dateCreated:root.created_date||now.slice(0,10),objectives:[],items:[]},bucket};
}

function dcpProjectImportGraph(plan,root){
 if(!plan?.ok||!root?.ok)return null;
 const project={...root.project,objectives:[],items:[],dcpHierarchyApplied:{}},records=new Map([[plan.rootId,project]]);
 for(const node of plan.nodes){
   const id='dcp-project-'+node.id,parent=records.get(node.parentId);
   let record;
   if(node.kind==='project')record=project;
   else if(node.kind==='objective'){record={id,title:node.title,description:node.notes||''};project.objectives.push(record);}
   else if(node.kind==='milestone'){record={id,type:'milestone',title:node.title,objectiveId:node.objectiveId?'dcp-project-'+node.objectiveId:null,dateCreated:project.created.slice(0,10),dueDate:null,status:'not-started',steps:[],notes:node.notes||''};project.items.push(record);}
   else if(node.kind==='task'){record={id,type:'task',text:node.title,done:false,dateCreated:project.created.slice(0,10),notes:node.notes||''};project.items.push(record);}
   else if(node.kind==='step'){record={id,text:node.title,done:false,notes:node.notes||'',subtasks:[]};parent.steps.push(record);}
   else if(node.kind==='subtask'){record={id,text:node.title,done:false,notes:node.notes||''};parent.subtasks.push(record);}
   else return null;
   if(['milestone','task','step','subtask'].includes(node.kind)){
     if(node.created_date)record.dateCreated=node.created_date;else if(node.completed===true||node.completed_date||node.completed_at)delete record.dateCreated;
     if(node.due_date)record.dueDate=node.due_date;
     if(node.completed===true){if(node.kind==='milestone')record.status='done';else record.done=true;}
     if(node.completed_at)record.completedAt=node.completed_at;
     else if(node.completed_date)record.completeDate=node.completed_date;
   }
   records.set(node.id,record);
   project.dcpHierarchyApplied[node.id]={fingerprint:node.fingerprint,target:{kind:'project_hierarchy',projectKind:plan.projectKind,projectId:project.id,bucket:root.bucket,id,recordKind:node.kind}};
 }
 return project;
}

function dcpProjectImportMembership(state,id){
 const l=dcpLedger(state);
 for(const pkg of Object.values(l.packages)){
   if(!pkg.entries.some(e=>e.id===id))continue;
   const root=pkg.entries.map(e=>l.captures[e.id]).find(r=>r?.proposal?.type==='project'&&r.proposal.action==='create'&&r.proposal.payload.import_mode==='hierarchy');
   if(root)return {rootId:root.id,packageId:pkg.id};
 }
 return null;
}
function dcpProjectImportFromLedger(state,rootId){
 const l=dcpLedger(state),root=l.captures[rootId],pkg=l.packages[root?.packageId];
 if(!pkg)return {ok:false,code:'Project package not found'};
 const plan=dcpProjectImportPlan({id:pkg.id,rows:pkg.entries.map(e=>{const r=l.captures[e.id];return {id:e.id,fingerprint:r?.fingerprint,proposal:r?.proposal,code:e.code};})});
 if(!plan.ok||plan.rootId!==rootId)return {ok:false,code:'Invalid or conflicting project package'};
 return plan;
}
function dcpProjectImportReview(state,rootId,personal,department,bucket,allowed){
 const fail=code=>({ok:false,code}),l=dcpLedger(state),plan=dcpProjectImportFromLedger(state,rootId);
 if(!plan.ok)return plan;
 for(const n of plan.nodes){
   const r=l.captures[n.id];
   if(!r||!dcpPending(r)||r.packageId!==plan.packageId)return fail('All package captures must be pending together. Restore dismissed rows; previously used IDs cannot be applied again.');
   if(Object.values(l.packages).some(pkg=>pkg.entries.some(e=>e.id===n.id&&e.code==='ID_CONTENT_CONFLICT')))return fail('Conflicting capture ID; request a corrected package.');
 }
 const id='dcp-project-'+rootId;
 const destinations=[[null,personal],...Object.entries(department||{})];
 const existing=destinations.flatMap(([b,list])=>Array.isArray(list)?list.filter(p=>p.id===id).map(project=>({bucket:b,project})):[]);
 const signature=dcpCanonical([plan,bucket,personal,department]);
 if(existing.length){
   if(existing.length!==1||existing[0].bucket!==bucket||plan.projectKind==='personal'&&bucket!==null||plan.projectKind==='department'&&(!allowed.includes(bucket)||bucket===null))return fail('Existing project identity belongs to another destination; no changes made.');
   const prior=existing[0].project;
   // Recover only the exact graph installed by this package, never overwrite native edits.
   const remainingPersonal=personal.filter(p=>p.id!==id),remainingDepartment=Object.fromEntries(Object.entries(department).map(([b,list])=>[b,Array.isArray(list)?list.filter(p=>p.id!==id):list]));
   const draft=dcpProjectImportRoot(plan,remainingPersonal,remainingDepartment,bucket,allowed,l.captures[rootId].receivedAt);
   const expected=draft.ok&&dcpProjectImportGraph(plan,draft);
   if(!expected||dcpCanonical(prior)!==dcpCanonical(expected))return fail('Saved project differs from this package. Review native project; no duplicate or overwrite.');
   return {ok:true,plan,project:prior,bucket,signature,recover:true};
 }
 const draft=dcpProjectImportRoot(plan,personal,department,bucket,allowed,l.captures[rootId].receivedAt);
 if(!draft.ok)return draft;
 const project=dcpProjectImportGraph(plan,draft);
 return {ok:true,plan,project,bucket,signature,recover:false};
}

function dcpProjectImportOutcome(state,review,now){
 if(!review?.ok)throw new Error('No valid reviewed project.');
 const l=dcpLedger(state),captures={...l.captures};
 for(const n of review.plan.nodes){
   const row=captures[n.id],marker=review.project.dcpHierarchyApplied[n.id];
   if(!row||!dcpPending(row)||row.fingerprint!==n.fingerprint||!marker||marker.fingerprint!==row.fingerprint)throw new Error('Project capture changed; review again.');
   captures[n.id]={...row,status:'applied',code:null,target:marker.target,updatedAt:now};
 }
 return {...state,captureInbox:{...l,captures}};
}

async function dcpParse(raw) {
  const root=dcpStrictJson(raw);
  if(!dcpKeys(root,['protocol','version','source','package_id','created_at','captures'],['protocol','version','source','package_id','created_at','captures'])||root.protocol!=='DCP'||root.version!=='1.0'||!dcpText(root.source,64)||!dcpId(root.package_id)||root.created_at!==null&&!dcpStamp(root.created_at)||!Array.isArray(root.captures)||!root.captures.length||root.captures.length>100)throw new Error('Unsupported or invalid DCP 1.0 package (1–100 captures required).');
  // Quarantine competing bodies without choosing the first one or dropping siblings.
  const bodies=new Map(),conflicts=new Set(),duplicates=new Set();
  for(const row of root.captures){
    const id=row?.capture_id;
    if(!dcpId(id))continue;
    const body=dcpCanonical(row);
    if(bodies.has(id)){
      if(bodies.get(id)!==body)conflicts.add(id);else duplicates.add(id);
    }else bodies.set(id,body);
  }
  for(const id of duplicates)if(!conflicts.has(id))throw new Error('A capture ID occurs more than once in this package.');
  const valid=new Map(root.captures.filter(r=>!dcpRowCode(r)&&!conflicts.has(r.capture_id)).map(r=>[r.capture_id,r]));
  const cyclic=new Set(),visiting=new Set(),visited=new Set();
  const walk=id=>{if(visiting.has(id)){for(const v of visiting)cyclic.add(v);return;}if(visited.has(id)||!valid.has(id))return;visiting.add(id);for(const dep of valid.get(id).depends_on||[])walk(dep);visiting.delete(id);visited.add(id);};
  for(const id of valid.keys())walk(id);
  const rows=await Promise.all(root.captures.map(async row=>{
    const id=dcpId(row?.capture_id)?row.capture_id:null,code=conflicts.has(id)?'ID_CONTENT_CONFLICT':dcpRowCode(row)||(cyclic.has(id)?'DEPENDENCY_CYCLE':null);
    return {id,fingerprint:await dcpDigest(row),code,proposal:code&&code!=='DEPENDENCY_CYCLE'?null:row};
  }));
  const dedicated=root.captures.some(c=>c?.type==='project'&&c.action==='create'&&isRecord(c.payload)&&Object.hasOwn(c.payload,'import_mode'));
  if(!dedicated)for(const r of rows){const q=r.proposal;if(q&&(dcpHierarchyProposal(q)||q.type==='project'&&q.action==='create')&&['created_date','due_date','completed','completed_date','completed_at'].some(k=>Object.hasOwn(q.payload,k))){r.code='INVALID_ROW';r.proposal=null;}}
  const packet={id:root.package_id,source:root.source,createdAt:root.created_at,fingerprint:await dcpDigest(root),rows};
  // Explicit new-project mode never falls back to partial legacy intake. A bad
  // opt-in package is rejected as a whole; ordinary DCP packages are unchanged.
  if(root.captures.some(c=>c?.type==='project'&&c.action==='create'&&isRecord(c.payload)&&Object.hasOwn(c.payload,'import_mode'))){
    const plan=dcpProjectImportPlan(packet);
    if(!plan.ok)throw new Error('Invalid hierarchical project package ('+plan.code+'). No captures imported.');
    packet.projectImport=plan;
  }
  return packet;
}
function dcpEmpty() {
  return {schemaVersion:1,packages:{},captures:{},shortcut:null};
}
function dcpLedger(state) {
  return state.captureInbox||dcpEmpty();
}
function dcpPending(row) {
  return ['pending_ready','pending_review','pending_local'].includes(row.status);
}
function dcpStatus(proposal) {
  if(proposal.type!=='task'||proposal.action!=='create')return ['pending_review','ADAPTER_PENDING'];
  const p=proposal.payload;
  if(proposal.corrects_capture_id||proposal.depends_on?.length||p.parent_hint||p.project_hint)return ['pending_review','LOCAL_DESTINATION'];
  return p.date?['pending_ready',null]:['pending_review','MISSING_FIELD'];
}
function dcpBound(ledger) {
  return Object.keys(ledger.captures).length<=5000&&Object.keys(ledger.packages).length<=2000&&new TextEncoder().encode(JSON.stringify(ledger)).length<=8*1024*1024;
}
function dcpImport(state,packet,now) {
  const old=dcpLedger(state),existing=old.packages[packet.id];
  if(existing){if(existing.fingerprint!==packet.fingerprint)throw new Error('This package ID already exists with different content. Request a new package ID; no records changed.');return state;}
  const captures={...old.captures},entries=[];
  for(const row of packet.rows){
    const prior=row.id?captures[row.id]:null;
    if(row.code==='ID_CONTENT_CONFLICT'&&prior){entries.push({id:row.id,code:row.code});continue;}
    if(prior){entries.push({id:row.id,code:prior.fingerprint===row.fingerprint?null:'ID_CONTENT_CONFLICT'});continue;}
    if(!row.id){entries.push({id:null,code:row.code||'INVALID_ROW'});continue;}
    const [status,code]=row.code==='DEPENDENCY_CYCLE'?['pending_review',row.code]:row.code?['rejected',row.code]:dcpStatus(row.proposal);
    captures[row.id]={id:row.id,fingerprint:row.fingerprint,source:packet.source,packageId:packet.id,proposal:row.proposal,status,code,receivedAt:now,updatedAt:now};
    entries.push({id:row.id,code:code==='ID_CONTENT_CONFLICT'?code:null});
  }
  const ledger={...old,captures,packages:{...old.packages,[packet.id]:{id:packet.id,fingerprint:packet.fingerprint,source:packet.source,createdAt:packet.createdAt,receivedAt:now,entries}}};
  if(!dcpBound(ledger))throw new Error('Capture Inbox storage limit reached. No records imported.');
  return {...state,captureInbox:ledger};
}
function dcpManual(state,id,text,kind,now,date=null) {
  if(!dcpId(id)||!dcpText(text,4000)||!['unclassified','task','calendar_event','reflection','timer_session','meeting_note','terminology','other'].includes(kind)||date!==null&&!isPlannerDate(date))throw new Error('Enter a valid local capture.');
  const old=dcpLedger(state);if(old.captures[id])return state;
  const row={id,fingerprint:null,source:'Local Quick Capture',packageId:null,proposal:null,manual:{text:text.trim(),kind,date},status:'pending_local',code:null,receivedAt:now,updatedAt:now};
  const ledger={...old,captures:{...old.captures,[id]:row}};
  if(!dcpBound(ledger))throw new Error('Capture Inbox storage limit reached.');
  return {...state,captureInbox:ledger};
}
function dcpTaskProposal(row) {
  if(row.manual)return row.manual.kind==='task'?{title:row.manual.text.slice(0,240),date:row.manual.date,notes:row.manual.text.length>240?row.manual.text:null}:null;
  if(!row.proposal||row.proposal.type!=='task'||row.proposal.action!=='create'||row.proposal.corrects_capture_id||row.proposal.depends_on?.length||row.proposal.payload.parent_hint||row.proposal.payload.project_hint)return null;
  return row.proposal.payload;
}
function dcpTaskFields(row) {
  const p=dcpTaskProposal(row);
  if(!p)return null;
  return row.resolved||{title:p.title,date:p.date||null,due_date:p.due_date||null,priority:p.priority||null,notes:p.notes||null};
}
function dcpFieldsValid(p) {
  return dcpKeys(p,['title','date','due_date','priority','notes'],['title','date','due_date','priority','notes'])&&dcpText(p.title,240)&&isPlannerDate(p.date)&&Object.entries(p).every(([k,v])=>dcpField(k,v));
}
function dcpTaskMatches(state,row,fields) {
  const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
  const result=[];
  for(const [key,tasks] of Object.entries(state)){
    if(!key.startsWith('tasks-')||!isPlannerDate(key.slice(6))||!Array.isArray(tasks))continue;
    const day=key.slice(6);
    for(const task of tasks){
      if(task.dcpCaptureId===row.id||String(task.id)==='dcp-task-'+row.id)result.push({day,id:task.id,text:task.text,provenance:true});
      else if(day===fields.date&&!task.subtaskMovedTo&&norm(task.text)===norm(fields.title))result.push({day,id:task.id,text:task.text,provenance:false});
    }
  }
  return result;
}
function dcpTarget(state,row) {
  if(!row.target||row.target.kind==='project_hierarchy')return null;
  if(row.target.kind==='terminology')return termsLibrary(state).entries.some(e=>e.id===row.target.id)?row.target:null;
  if(row.target.kind==='calendar_event'){
    for(const [key,blocks] of Object.entries(state))if(key.startsWith('time-')&&isPlannerDate(key.slice(5))&&blocks&&typeof blocks==='object'&&Object.values(blocks).some(entries=>slotArr(entries).some(block=>block?.dcpEventId===row.target.id)))return {...row.target,date:key.slice(5)};
    return null;
  }
  const direct=(state['tasks-'+row.target.date]||[]).find(t=>String(t.id)===String(row.target.id)&&!t.subtaskMovedTo);
  if(direct)return row.target;
  for(const [k,tasks] of Object.entries(state)){
    if(!k.startsWith('tasks-')||!Array.isArray(tasks))continue;
    const task=tasks.find(t=>!t.subtaskMovedTo&&(String(t.id)===String(row.target.id)||t.dcpCaptureId===row.id));
    if(task)return {date:k.slice(6),id:task.id};
  }
  return null;
}
function dcpUpdateRow(state,row,changes,now) {
  const old=dcpLedger(state),ledger={...old,captures:{...old.captures,[row.id]:{...row,...changes,updatedAt:now}}};
  if(!dcpBound(ledger))throw new Error('Capture Inbox storage limit reached.');
  return {...state,captureInbox:ledger};
}
function dcpResolveTask(state,id,fields,now) {
  const row=dcpLedger(state).captures[id];if(!row||!dcpPending(row)||!dcpTaskProposal(row)||!dcpFieldsValid(fields))throw new Error('Choose a valid title and plan date.');
  const normalized={...fields,title:fields.title.trim()};
  return dcpUpdateRow(state,row,{resolved:normalized,status:'pending_ready',code:null},now);
}
function dcpApplyTask(state,id,now,decision=null) {
  const row=dcpLedger(state).captures[id];if(!row||!dcpPending(row)||dcpHierarchyProposal(row.proposal))return state;
  const p=dcpTaskFields(row);if(!p||!dcpFieldsValid(p))return dcpUpdateRow(state,row,{status:'pending_review',code:'MISSING_FIELD'},now);
  const matches=dcpTaskMatches(state,row,p),signature=dcpCanonical(matches.map(m=>[m.day,m.id,m.text,m.provenance]));
  if(matches.length){
    if(!decision||decision.signature!==signature)return dcpUpdateRow(state,row,{status:'pending_review',code:'POSSIBLE_DUPLICATE'},now);
    if(decision.kind==='link'){
      const target=matches.find(m=>m.day===decision.date&&String(m.id)===String(decision.id));
      if(!target)return dcpUpdateRow(state,row,{status:'pending_review',code:'POSSIBLE_DUPLICATE'},now);
      return dcpUpdateRow(state,row,{status:'linked_existing',code:null,target:{date:target.day,id:target.id}},now);
    }
    if(decision.kind!=='separate'||matches.some(m=>m.provenance))return dcpUpdateRow(state,row,{status:'pending_review',code:'POSSIBLE_DUPLICATE'},now);
  }else if(decision)return dcpUpdateRow(state,row,{status:'pending_review',code:'STALE_TARGET'},now);
  const item={id:'dcp-task-'+row.id,text:p.title.trim(),priority:p.priority?p.priority[0].toUpperCase()+p.priority.slice(1):null,source:'capture',dcpCaptureId:row.id};
  if(p.due_date)item.dueDate=p.due_date;if(p.notes)item.notes=p.notes;
  const next=openPlannerDay(state,p.date),key='tasks-'+p.date;
  return dcpUpdateRow({...next,[key]:[...(next[key]||[]),item]},row,{status:'applied',code:null,target:{date:p.date,id:item.id}},now);
}
// Phase 4B: explicit master/subtask native creation. Never promote a title match automatically.
function dcpGroupedCreateReview(state,row){
 const q=row?.proposal,p=q?.payload;
 if(!q||!dcpPending(row)||q.action!=='create'||q.corrects_capture_id||!p||!isPlannerDate(p.date)||p.project_hint)return null;
 const master=q.type==='master_task',child=q.type==='task'&&(q.depends_on?.length||p.parent_hint);
 if(!master&&!child||master&&q.depends_on?.length)return null;
 const norm=v=>String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
 const matches=dcpTaskMatches(state,row,p),provenance=matches.filter(r=>r.provenance);
 let parents=[];
 if(child){
   const deps=q.depends_on||[];
   if(deps.length){
     // Only a single resolved master identity is sufficient. All other dependencies remain pending.
     if(deps.length!==1)return null;
     const dep=dcpLedger(state).captures[deps[0]],target=dep&&dcpTarget(state,dep);
     if(!target||target.kind||!dcpAllowsTarget(state,q,target.date,target.id))return null;
     const item=(state['tasks-'+target.date]||[]).find(t=>String(t.id)===String(target.id));
     if(!item?.isMainTask||!item.taskGroupId||item.backlogArchived)return null;
     parents=[{date:target.date,id:item.id,text:item.text,group:item.taskGroupId}];
     if(p.parent_hint&&norm(p.parent_hint)!==norm(item.text))return null;
   }else if(p.parent_hint){
     const groups=new Set();
     for(const [key,items] of Object.entries(state).sort(([a],[b])=>a.localeCompare(b)))if(key.startsWith('tasks-')&&isPlannerDate(key.slice(6))&&Array.isArray(items))for(const item of items){
       if(item.isMainTask&&item.taskGroupId&&!item.backlogArchived&&norm(item.text)===norm(p.parent_hint)&&!groups.has(item.taskGroupId)){groups.add(item.taskGroupId);parents.push({date:key.slice(6),id:item.id,text:item.text,group:item.taskGroupId});}
     }
   }
   if(!parents.length)return null;
 }
 return {master,parents,matches,provenance,signature:dcpCanonical({parents,matches})};
}
function dcpApplyGroupedCreate(state,id,now,decision){
 const row=dcpLedger(state).captures[id],review=dcpGroupedCreateReview(state,row);
 if(!review||!decision||review.signature!==decision.signature)return state;
 const p=row.proposal.payload,master=review.master,parent=review.parents.find(r=>r.date===decision.parentDate&&String(r.id)===String(decision.parentId));
 if(!master&&!parent)return state;
 const candidates=review.matches.filter(m=>{const t=(state['tasks-'+m.day]||[]).find(t=>String(t.id)===String(m.id));return master?t?.isMainTask&&t.taskGroupId:!t?.isMainTask&&t?.taskGroupId===parent.group&&t?.subtaskId;});
 if(decision.kind==='link'){
   const match=candidates.find(m=>m.day===decision.date&&String(m.id)===String(decision.id));
   return match?dcpUpdateRow(state,row,{status:'linked_existing',code:null,target:{date:match.day,id:match.id}},now):state;
 }
 if(decision.kind!=='create'||review.provenance.length||review.matches.length&&!decision.separate)return state;
 const item={id:'dcp-task-'+id,text:p.title.trim(),priority:p.priority?p.priority[0].toUpperCase()+p.priority.slice(1):null,source:'capture',dcpCaptureId:id};
 if(p.due_date)item.dueDate=p.due_date;if(p.notes)item.notes=p.notes;
 const next=openPlannerDay(state,p.date),key='tasks-'+p.date;
 const created=master?{...next,[key]:[...(next[key]||[]),{...item,isMainTask:true,taskGroupId:'dcp-group-'+id}]}:assignPlannerSubtasks(next,p.date,parent.date,parent.id,[{newChild:item,subtaskId:'dcp-subtask-'+id}],parent.group);
 if(!(created[key]||[]).some(t=>t.id===item.id&&t.dcpCaptureId===id))return state;
 return dcpUpdateRow(created,row,{status:'applied',code:null,target:{date:p.date,id:item.id}},now);
}
function dcpExact(a,b){
 return String(a).trim().replace(/\s+/g,' ').toLowerCase()===String(b).trim().replace(/\s+/g,' ').toLowerCase();
}
// A dependency narrows an exact match. It can never supply a different destination.
// Inspect the combined ledger without recursion. A conflicting ID is unsafe
// as a reference even when the original outcome remains valid in History.
function dcpDependencyIssue(ledger,q){
 if(!q?.depends_on?.length)return null;
 const seen=new Set(),conflicts=new Set();
 for(const pkg of Object.values(ledger.packages))for(const entry of pkg.entries)
   if(entry.code==='ID_CONTENT_CONFLICT')conflicts.add(entry.id);
 let issue=null;
 while(q?.depends_on?.length){
   if(seen.has(q.capture_id))return 'DEPENDENCY_CYCLE';
   seen.add(q.capture_id);
   if(q.depends_on.length!==1)return 'DEPENDENCY_PENDING';
   const id=q.depends_on[0],dep=ledger.captures[id];
   if(conflicts.has(id))return 'ID_CONTENT_CONFLICT';
   if(!dep)return 'DEPENDENCY_PENDING';
   const source=dep.proposal?.type||dep.manual?.kind;
   const allowed=q.type==='calendar_event'&&q.action==='update'?['calendar_event']:
     q.type==='task'&&q.action==='create'?['master_task']:
     q.type==='task'?['task']:['task','master_task'];
   if(!allowed.includes(source)||!['applied','linked_existing'].includes(dep.status)||!dep.target)issue='DEPENDENCY_PENDING';
   q=dep.proposal;
 }
 return issue;
}
function dcpAllowsTarget(state,q,date,id,kind){
 if(!q.depends_on?.length)return true;
 const ledger=dcpLedger(state);
 if(dcpDependencyIssue(ledger,q))return false;
 const target=ledger.captures[q.depends_on[0]].target;
 return target.kind===kind&&target.date===date&&target.id===id;
}
function dcpTaskChanges(state,row){
 const q=row?.proposal,p=q?.payload,choices=[];
 if(!q||q.type!=='task'||!['update','complete'].includes(q.action)||!dcpPending(row)||q.corrects_capture_id||p.project_hint)return choices;
 if(dcpDependencyIssue(dcpLedger(state),q))return choices;
 const depTarget=q.depends_on?.length?dcpLedger(state).captures[q.depends_on[0]].target:null;
 const complete=q.action==='complete';
 for(const [key,list] of Object.entries(state)){
   const date=key.slice(6);
   if(!key.startsWith('tasks-')||!isPlannerDate(date)||p.date&&date!==p.date||!Array.isArray(list))continue;
   for(const t of list){
     if(!isTaskId(t.id)||t.isMainTask||t.backlogArchived||t.subtaskMovedTo||!dcpExact(t.text,p.task_hint)||q.depends_on?.length&&(depTarget.date!==date||depTarget.id!==t.id||depTarget.kind))continue;
     if(list.filter(x=>String(x.id)===String(t.id)).length!==1)continue;
     const done=(state['done-'+date]||[]).some(id=>String(id)===String(t.id));
     const before={text:t.text,dueDate:t.dueDate??null,priority:t.priority??null,notes:t.notes??null,done};
     const after={...before};
     if(complete)after.done=true;
     else{
       if(p.title)after.text=p.title.trim();
       if(p.priority)after.priority=p.priority[0].toUpperCase()+p.priority.slice(1);
       if(p.due_date)after.dueDate=p.due_date;
       if(p.notes)after.notes=p.notes;
       if(!p.title&&!p.priority&&!p.due_date&&!p.notes)continue;
     }
     const target={date,id:t.id};
     choices.push({target,before,after,complete,signature:dcpCanonical([q,target,t,done])});
   }
 }
 return choices;
}
function dcpApplyTaskChange(state,id,now,signature){
 const row=dcpLedger(state).captures[id],choice=dcpTaskChanges(state,row).find(c=>c.signature===signature);
 if(!choice)return state;
 const {target,before,after,complete}=choice;
 let next=state;
 if(complete){
   if(!before.done)next=setPlannerDone(state,target.date,[...(state['done-'+target.date]||[]),target.id],new Date(now));
 }else{
   if(before.text!==after.text)next=renamePlannerTask(next,target.date,target.id,after.text);
   for(const field of ['priority','dueDate','notes'])if(before[field]!==after[field])
     next=setLinkedPlannerTaskField(next,target.date,target.id,field,after[field]);
 }
 return dcpUpdateRow(next,row,{status:next===state?'linked_existing':'applied',code:null,target},now);
}

function dcpSlots(start,end,duration){
 const a=dcpMinute(start),b=end?dcpMinute(end):a+duration;
 if(!(b>a)||b>1440||a%15||b%15||duration!=null&&duration!==b-a)return null;
 const slots=ALL_TIME_SLOTS.filter(slot=>slotToMin(slot)>=a&&slotToMin(slot)<b);
 return slots.length===(b-a)/15?slots:null;
}
function dcpCalendarTasks(state,row,today){
 const q=row?.proposal,p=q?.payload;
 if(q?.type!=='calendar_event'||q.action!=='create'||!dcpPending(row)||!isPlannerDate(p.date)||!p.task_hint||q.depends_on?.length)return [];
 return crossDateScheduleTaskOptions(state,p.date,today).filter(t=>dcpExact(t.text,p.task_hint))
   .map(t=>({date:t.scheduleSourceDate,id:t.id,text:t.text}));
}
// Only a unique, contiguous event with identical native entries can be moved.
// Never infer event boundaries from adjacent labels or detach timer drafts.
function dcpEventChanges(state,row){
 const q=row?.proposal,p=q?.payload,choices=[];
 if(q?.type!=='calendar_event'||q.action!=='update'||!dcpPending(row)||q.corrects_capture_id||p.timer_requested||p.timer_hint)return choices;
 if(!p.target_date&&!p.start_time&&!p.end_time&&!p.duration_minutes&&!p.title&&!p.notes)return choices;
 const events=new Map();
 for(const [key,blocks] of Object.entries(state)){
   if(!key.startsWith('time-')||!isPlannerDate(key.slice(5))||!isRecord(blocks))continue;
   for(const [slot,entries] of Object.entries(blocks))for(const item of slotArr(entries)){
     if(!item?.dcpEventId)continue;
     if(!events.has(item.dcpEventId))events.set(item.dcpEventId,[]);
     events.get(item.dcpEventId).push({date:key.slice(5),slot,item});
   }
 }
 const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 for(const [id,entries] of events){
   const {date,item}=entries[0];
   if(!isTaskId(id)||p.date&&p.date!==date||!dcpExact(item.text,p.event_hint)||!dcpAllowsTarget(state,q,date,id,'calendar_event'))continue;
   if(item.timerDraftEnabled||item.timerDraftEventId||item.routineId||entries.some(e=>e.date!==date||!ALL_TIME_SLOTS.includes(e.slot)||dcpCanonical(e.item)!==dcpCanonical(item)))continue;
   const old=entries.map(e=>e.slot).sort((a,b)=>slotToMin(a)-slotToMin(b));
   const start=slotToMin(old[0]);
   if(old.some((s,i)=>slotToMin(s)!==start+i*15))continue;
   const dest=p.target_date||date;
   if(item.itemId!=null){
     const source=scheduledTaskDate(state,date,item.itemId);
     if(!source||scheduledTaskDate(state,dest,item.itemId)!==source||p.title&&p.title.trim()!==item.text)continue;
     const linked=state['tasks-'+source].filter(t=>String(t.id)===String(item.itemId));
     if(linked.length!==1||linked[0].subtaskMovedTo||linked[0].backlogArchived||linked[0].text!==item.text)continue;
   }
   const before={date,start:clock(start),end:clock(start+old.length*15),title:item.text,notes:item.notes||''};
   const after={date:dest,start:p.start_time||before.start,end:p.end_time||before.end,title:p.title?.trim()||item.text,notes:p.notes||before.notes};
   const slots=dcpSlots(after.start,p.duration_minutes&&!p.end_time?null:after.end,p.duration_minutes);
   if(!slots)continue;
   after.end=clock(dcpMinute(after.start)+slots.length*15);
   const occupied=slots.flatMap(slot=>slotArr(state['time-'+dest]?.[slot]).filter(b=>b?.dcpEventId!==id).map(block=>({slot,block})));
   if(occupied.some(({block})=>dcpExact(block?.text??block,after.title)||item.itemId!=null&&String(block?.itemId)===String(item.itemId)))continue;
   choices.push({id,item,old,slots,before,after,occupied,signature:dcpCanonical([q,id,item,before,after,occupied])});
 }
 return choices;
}
function dcpApplyEventChange(state,id,now,signature,overlap=false){
 const row=dcpLedger(state).captures[id],choice=dcpEventChanges(state,row).find(c=>c.signature===signature);
 if(!choice||choice.occupied.length&&!overlap)return state;
 const {before,after,old,slots,item}=choice;
 const target={kind:'calendar_event',id:choice.id,date:after.date};
 if(dcpCanonical(before)===dcpCanonical(after))return dcpUpdateRow(state,row,{status:'linked_existing',target,code:null},now);
 const next={...openPlannerDay(state,after.date)},from='time-'+before.date,to='time-'+after.date;
 next[from]={...next[from]};
 for(const slot of old){
   const kept=slotArr(next[from][slot]).filter(b=>b?.dcpEventId!==choice.id);
   if(kept.length)next[from][slot]=kept;else delete next[from][slot];
 }
 next[to]={...next[to]};
 const updated={...item,text:after.title,notes:after.notes};
 for(const slot of slots)next[to][slot]=[...slotArr(next[to][slot]),updated];
 return dcpUpdateRow(next,row,{status:'applied',target,code:null},now);
}
// Calendar creation: exact supported 15-minute native slots, stable event ID, explicit overlap review.
function dcpCalendarReview(state,row,today,selection=null){
 const q=row?.proposal,p=q?.payload;
 if(!q||!p||!dcpPending(row)||q.type!=='calendar_event'||q.action!=='create'||q.corrects_capture_id||p.timer_requested||p.timer_hint||!isPlannerDate(p.date)||!p.start_time||!p.end_time&&!p.duration_minutes)return null;
 const slots=dcpSlots(p.start_time,p.end_time,p.duration_minutes);
 if(!slots)return null;
 const norm=t=>String(t||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
 let task=null;
 if(q.depends_on?.length){
   if(q.depends_on.length!==1)return null;
   const dep=dcpLedger(state).captures[q.depends_on[0]],target=dep&&dcpTarget(state,dep);
   if(!target||target.kind||!dcpAllowsTarget(state,q,target.date,target.id))return null;
   const candidate=crossDateScheduleTaskOptions(state,p.date,today).find(t=>String(t.id)===String(target.id)&&t.scheduleSourceDate===target.date);
   if(!candidate||p.task_hint&&norm(p.task_hint)!==norm(candidate.text))return null;task={date:target.date,id:candidate.id,text:candidate.text};
 }else if(p.task_hint){
   task=dcpCalendarTasks(state,row,today).find(t=>t.date===selection?.date&&t.id===selection.id);
   if(!task)return null;
 }
 const eventId='dcp-event-'+row.id,existing=Object.entries(state).filter(([key,blocks])=>key.startsWith('time-')&&blocks&&typeof blocks==='object'&&Object.values(blocks).some(entries=>slotArr(entries).some(block=>block?.dcpEventId===eventId))).map(([key])=>key.slice(5));
 const blocks=state['time-'+p.date]||{},occupied=slots.flatMap(slot=>slotArr(blocks[slot]).map(block=>({slot,block})));
 const duplicates=occupied.filter(({block})=>norm(typeof block==='string'?block:block?.text)===norm(task?.text||p.title)||task&&String(block?.itemId)===String(task.id));
 return {slots,task,eventId,existing,occupied,duplicates,signature:dcpCanonical({q,slots,task,existing,occupied})};
}
function dcpApplyCalendarCreate(state,id,now,today,decision){
 const row=dcpLedger(state).captures[id],review=dcpCalendarReview(state,row,today,decision?.task);if(!review||!decision||decision.signature!==review.signature)return state;
 if(review.existing.length===1&&decision.kind==='recover')return dcpUpdateRow(state,row,{status:'linked_existing',code:null,target:{kind:'calendar_event',date:review.existing[0],id:review.eventId}},now);
 if(review.existing.length||decision.kind!=='create'||review.duplicates.length||review.occupied.length&&!decision.overlap)return state;
 const p=row.proposal.payload,next=openPlannerDay(state,p.date),key='time-'+p.date,blocks={...(next[key]||{})};
 // Preserve requested title and notes as provenance, without altering the linked native task's title.
 const item={text:review.task?.text||p.title.trim(),dcpEventId:review.eventId,dcpCaptureId:id,...(review.task?{itemId:review.task.id,dcpProposedTitle:p.title}:{}),...(p.notes?{notes:p.notes}:{})};
 for(const slot of review.slots)blocks[slot]=[...slotArr(blocks[slot]),item];
 return dcpUpdateRow({...next,[key]:blocks},row,{status:'applied',code:null,target:{kind:'calendar_event',date:p.date,id:review.eventId}},now);
}
function dcpDismiss(state,id,now,restore=false) {
  const row=dcpLedger(state).captures[id];
  if(!row||restore&&row.status!=='dismissed'||!restore&&!dcpPending(row))return state;
  if(restore){
    const [status,code]=row.manual?['pending_local',null]:dcpStatus(row.proposal);
    return dcpUpdateRow(state,row,{status:row.resolved?'pending_ready':status,code:row.resolved?null:code},now);
  }
  return dcpUpdateRow(state,row,{status:'dismissed',code:null},now);
}
function dcpReceipt(state,id) {
  const l=dcpLedger(state),p=l.packages[id];if(!p)return null;
  return {protocol:'DCP-RECEIPT',version:'1.0',package_id:id,received_at:p.receivedAt,captures:p.entries.filter(e=>e.id).map(e=>{
    const r=l.captures[e.id],issue=r&&dcpPending(r)&&dcpDependencyIssue(l,r.proposal),status=e.code==='ID_CONTENT_CONFLICT'?'conflict':r?.status||'rejected',code=e.code||issue||r?.code;
    return {capture_id:e.id,status,...(code?{code}:{})};
  })};
}
function dcpValidateLedger(l) {
  const fail=()=>{throw new Error('Invalid Capture Inbox ledger.');};
  if(!dcpKeys(l,['schemaVersion','packages','captures','shortcut'],['schemaVersion','packages','captures','shortcut'])||l.schemaVersion!==1||![null,'Alt+Shift+I','Alt+Shift+C'].includes(l.shortcut)||!isRecord(l.packages)||!isRecord(l.captures)||!dcpBound(l))fail();
  const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const codes=[null,'INVALID_ROW','UNSUPPORTED_OPERATION','DEPENDENCY_CYCLE','MISSING_FIELD','LOCAL_DESTINATION','ADAPTER_PENDING','ID_CONTENT_CONFLICT','POSSIBLE_DUPLICATE','STALE_TARGET'];
  for(const [id,p] of Object.entries(l.packages)){
    if(!dcpId(id)||!dcpKeys(p,['id','fingerprint','source','createdAt','receivedAt','entries'],['id','fingerprint','source','createdAt','receivedAt','entries'])||p.id!==id||!digest(p.fingerprint)||!dcpText(p.source,64)||p.createdAt!==null&&!dcpStamp(p.createdAt)||!dcpStamp(p.receivedAt)||!Array.isArray(p.entries)||!p.entries.length||p.entries.length>100||p.entries.some(e=>!dcpKeys(e,['id','code'],['id','code'])||e.id!==null&&(!dcpId(e.id)||!Object.hasOwn(l.captures,e.id))||!codes.includes(e.code)))fail();
  }
  for(const [id,r] of Object.entries(l.captures)){
    if(!dcpId(id)||!dcpKeys(r,['id','fingerprint','source','packageId','proposal','manual','status','code','receivedAt','updatedAt','resolved','target'],['id','fingerprint','source','packageId','proposal','status','code','receivedAt','updatedAt'])||r.id!==id||!dcpText(r.source,64)||!dcpStamp(r.receivedAt)||!dcpStamp(r.updatedAt)||!codes.includes(r.code)||!['pending_ready','pending_review','pending_local','applied','linked_existing','dismissed','rejected'].includes(r.status))fail();
    if(r.manual){if(r.packageId!==null||r.fingerprint!==null||r.proposal!==null||!dcpKeys(r.manual,['text','kind','date'],['text','kind','date'])||!dcpText(r.manual.text,4000)||!['unclassified','task','calendar_event','reflection','timer_session','meeting_note','terminology','other'].includes(r.manual.kind)||r.manual.date!==null&&!isPlannerDate(r.manual.date))fail();}
    else if(!dcpId(r.packageId)||!Object.hasOwn(l.packages,r.packageId)||!digest(r.fingerprint)||(r.status==='rejected'?r.proposal!==null:dcpRowCode(r.proposal)!==null||r.proposal.capture_id!==id))fail();
    if(r.resolved&&(!dcpTaskProposal(r)||!dcpFieldsValid(r.resolved)))fail();
    if(r.target?.kind==='terminology'){if(!termsProposal(r)||r.status!=='applied'||!dcpKeys(r.target,['kind','id'],['kind','id'])||!dcpId(r.target.id))fail();}
    else if(r.target?.kind==='project_hierarchy'){if(!(dcpHierarchyProposal(r.proposal)||r.proposal?.type==='project'&&r.proposal.action==='create'&&r.proposal.payload.import_mode==='hierarchy'&&r.target.recordKind==='project'&&r.target.id===r.target.projectId)||r.target.recordKind==='project'&&r.proposal.type!=='project'||r.status!=='applied'||!dcpKeys(r.target,['kind','projectKind','projectId','bucket','id','recordKind'],['kind','projectKind','projectId','bucket','id','recordKind'])||!['personal','department'].includes(r.target.projectKind)||!isTaskId(r.target.projectId)||!isTaskId(r.target.id)||!['objective','milestone','task','step','subtask','project'].includes(r.target.recordKind)||!(r.target.bucket===null?r.target.projectKind==='personal':r.target.projectKind==='department'&&typeof r.target.bucket==='string'))fail();}
    else if(['applied','linked_existing'].includes(r.status)!==!!r.target||r.target&&(!dcpKeys(r.target,['date','id','kind'],['date','id'])||r.target.kind!==undefined&&r.target.kind!=='calendar_event'||!isPlannerDate(r.target.date)||!isTaskId(r.target.id)))fail();
  }
  return l;
}
// DCP_CORE_END
