// TERMINOLOGY_CORE_BEGIN
function termsEmpty(){return {version:1,entries:[]};}
function termsLibrary(s){return s.terminologyLibrary||termsEmpty();}
function termsKey(v){return v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();}
function termsFields(p){
  if(!dcpText(p.term,120)||!dcpText(p.definition,2000)||typeof p.category!=='string'||p.category.length>80||p.category&&!dcpText(p.category,80)||!Array.isArray(p.aliases)||p.aliases.length>20||!p.aliases.every(a=>dcpText(a,120)))throw new Error('Enter a term, definition and valid aliases/category.');
  const fields={term:p.term.trim(),definition:p.definition.trim(),category:p.category.trim(),aliases:p.aliases.map(a=>a.trim())};
  if(new Set([fields.term,...fields.aliases].map(termsKey)).size!==fields.aliases.length+1)throw new Error('Duplicate term or alias.');
  return fields;
}
function termsSnapshot(e){return {term:e.term,definition:e.definition,category:e.category,aliases:e.aliases,status:e.status,deletionRequest:e.deletionRequest};}
function termsValidate(l){
  const fail=()=>{throw new Error('Invalid terminology library.');};
  const fields=['term','definition','category','aliases','status','deletionRequest'];
  const req=r=>r===null||dcpKeys(r,['at','source','reason'],['at','source','reason'])&&dcpStamp(r.at)&&dcpText(r.source,160)&&typeof r.reason==='string'&&r.reason.length<=2000;
  const snapshot=e=>{if(!dcpKeys(e,fields,fields)||!['active','archived'].includes(e.status)||!req(e.deletionRequest)||e.status==='archived'&&e.deletionRequest!==null)fail();termsFields(e);};
  if(!dcpKeys(l,['version','entries'],['version','entries'])||l.version!==1||!Array.isArray(l.entries)||l.entries.length>400||new TextEncoder().encode(JSON.stringify(l)).length>200000)fail();
  const ids=new Set(),names=new Set();
  for(const e of l.entries){
    if(!dcpKeys(e,['id',...fields,'createdAt','updatedAt','history'],['id',...fields,'createdAt','updatedAt','history'])||!dcpId(e.id)||ids.has(e.id)||!dcpStamp(e.createdAt)||!dcpStamp(e.updatedAt)||!Array.isArray(e.history)||!e.history.length)fail();
    ids.add(e.id);snapshot(termsSnapshot(e));
    for(const n of [e.term,...e.aliases].map(termsKey)){if(names.has(n))throw new Error('Term or alias conflicts with an existing record: '+n);names.add(n);}
    for(const a of e.history){if(!dcpKeys(a,['at','action','source','before'],['at','action','source','before'])||!dcpStamp(a.at)||!dcpText(a.source,160)||!['create','update','request_delete','approve_delete','reject_delete','restore'].includes(a.action))fail();if(a.before!==null)snapshot(a.before);}
    if(e.history[0].action!=='create'||e.history[0].before!==null||e.history.slice(1).some(a=>a.before===null))fail();
  }
  return l;
}
function termsMutate(l,{id,action,fields,expected,reason='',source='Manual library'},now){
  termsValidate(l);
  const old=l.entries.find(e=>e.id===id);
  if(action==='create'&&old||action!=='create'&&(!old||expected!==dcpCanonical(old)))throw new Error('Term changed or already exists. Review again.');
  let next;
  if(action==='create')next={id,...termsFields(fields),status:'active',deletionRequest:null,createdAt:now,history:[]};
  else {
    next={...old};
    if(action==='update'&&old.status==='active'&&!old.deletionRequest)Object.assign(next,termsFields(fields));
    else if(action==='request_delete'&&old.status==='active'&&!old.deletionRequest)next.deletionRequest={at:now,source,reason};
    else if(action==='approve_delete'&&old.status==='active'&&old.deletionRequest&&source==='Manual library'){next.status='archived';next.deletionRequest=null;}
    else if(action==='reject_delete'&&old.deletionRequest&&source==='Manual library')next.deletionRequest=null;
    else if(action==='restore'&&old.status==='archived'&&source==='Manual library')next.status='active';
    else throw new Error('This action is not allowed. Review the current record.');
  }
  next={...next,updatedAt:now,history:[...next.history,{at:now,action,source,before:old?termsSnapshot(old):null}]};
  return termsValidate({version:1,entries:old?l.entries.map(e=>e.id===id?next:e):[...l.entries,next]});
}
function termsFind(l,hint){const key=termsKey(hint);return l.entries.filter(e=>[e.id,e.term,...e.aliases].some(v=>termsKey(v)===key));}
function termsMatches(l,text){
  const normalized=termsKey(text);
  return l.entries.filter(e=>e.status==='active'&&[e.term,...e.aliases].some(a=>{
    const q=termsKey(a);let at=normalized.indexOf(q);
    while(at!==-1){if((at===0||!/[\p{L}\p{N}_]/u.test(normalized[at-1]))&&(at+q.length===normalized.length||!/[\p{L}\p{N}_]/u.test(normalized[at+q.length])))return true;at=normalized.indexOf(q,at+1);}return false;
  }));
}
function termsImportPlan(l,raw){
  const incoming=termsValidate(dcpStrictJson(raw));termsValidate(l);
  const entries=[...l.entries];
  for(const e of incoming.entries){const old=entries.find(x=>x.id===e.id);if(old){if(dcpCanonical(old)!==dcpCanonical(e))throw new Error('Conflicting term ID; import cannot overwrite existing records.');}else entries.push(e);}
  return termsValidate({version:1,entries});
}
function termsReference(l){return l.entries.filter(e=>e.status==='active').map(e=>({term:e.term,definition:e.definition,aliases:e.aliases,category:e.category}));}
function termsProposal(r){return r?.proposal?.type==='terminology'||r?.proposal?.type==='deletion_request'&&r.proposal.payload.target_kind==='terminology'||r?.manual?.kind==='terminology';}
function termsCaptureReview(s,r,draft=null){
  if(!r||!dcpPending(r)||!termsProposal(r))return null;
  if(Object.values(dcpLedger(s).packages).some(p=>p.entries.some(e=>e.id===r.id&&e.code==='ID_CONTENT_CONFLICT')))throw new Error('Capture identity conflicts with another package. Review the original and request a new ID.');
  const q=r.proposal,p=q?.payload||{},l=termsLibrary(s);
  const action=r.manual?'create':q.type==='deletion_request'?'request_delete':q.action;
  const matches=action==='create'?[]:termsFind(l,p.term_hint||p.target_hint||'');
  const old=matches.length===1?matches[0]:null;
  if(action!=='create'&&(!old||old.status!=='active'))throw new Error('No exact active terminology match.');
  const fields=action==='create'?termsFields(draft||{term:p.term,definition:p.definition,category:p.category||'',aliases:p.aliases||[]}):action==='update'?termsFields({...termsSnapshot(old),...Object.fromEntries(['term','definition','category','aliases'].filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]]))}):null;
  const command={id:old?.id||'term-'+r.id.slice(0,123),action,fields,expected:old?dcpCanonical(old):null,reason:(p.notes||'').slice(0,2000),source:'Capture '+r.id};
  const candidate=termsMutate(l,command,new Date().toISOString());
  return {command,before:old?termsSnapshot(old):null,after:termsSnapshot(candidate.entries.find(e=>e.id===command.id)),signature:dcpCanonical([r,l,command])};
}
function termsApplyCapture(s,id,signature,draft,now){
  const r=dcpLedger(s).captures[id],review=termsCaptureReview(s,r,draft);
  if(!review||review.signature!==signature)throw new Error('Capture or terminology changed. Review again.');
  const l=termsMutate(termsLibrary(s),review.command,now);
  return dcpUpdateRow({...s,terminologyLibrary:l},r,{status:'applied',code:null,target:{kind:'terminology',id:review.command.id}},now);
}
// TERMINOLOGY_CORE_END
function TerminologyFields({draft,setDraft,busy}){
  const h=React.createElement;
  const field=(label,node)=>h('label',{className:'dps-capture-field'},label,React.cloneElement(node,{'aria-label':label,disabled:busy}));
  return h('div',null,field('Term',h('input',{value:draft.term,maxLength:120,onChange:e=>setDraft({...draft,term:e.target.value})})),field('Definition',h('textarea',{value:draft.definition,maxLength:2000,rows:3,onChange:e=>setDraft({...draft,definition:e.target.value})})),field('Category',h('input',{value:draft.category,maxLength:80,onChange:e=>setDraft({...draft,category:e.target.value})})),field('Aliases (one per line)',h('textarea',{value:draft.aliasText,rows:3,maxLength:2420,onChange:e=>setDraft({...draft,aliasText:e.target.value})})));
}
function termsDraft(e={}){e=e||{};return {term:e.term||'',definition:e.definition||'',category:e.category||'',aliasText:(e.aliases||[]).join('\n')};}
function termsForm(d){return {term:d.term,definition:d.definition,category:d.category,aliases:d.aliasText.split('\n').map(s=>s.trim()).filter(Boolean)};}
function TerminologyPane({state,act,busy,setDirty}){
  const h=React.createElement,l=termsLibrary(state);
  const [search,setSearch]=useState(''),[filter,setFilter]=useState('active'),[edit,setEdit]=useState(null),[draft,setDraft]=useState(termsDraft()),[transfer,setTransfer]=useState(''),[mode,setMode]=useState('');
  const btn=(label,onClick)=>h('button',{type:'button',className:'dps-capture-button',onClick,disabled:busy},label);
  const clear=()=>{setEdit(null);setMode('');setTransfer('');setDirty(false);};
  const start=e=>{if((edit||mode==='import')&&!confirm('Discard current unsaved terminology changes?'))return;setEdit(e||{id:'term-'+(globalThis.crypto?.randomUUID?.()||nid())});setDraft(termsDraft(e));setMode('');setDirty(true);};
  const apply=(e,action,fields=null,reason='')=>act(s=>({...s,terminologyLibrary:termsMutate(termsLibrary(s),{id:e.id,action,fields,expected:dcpCanonical(e),reason},new Date().toISOString())}),'Terminology saved.',clear);
  const shown=l.entries.filter(e=>(filter==='all'||filter==='pending'&&e.deletionRequest||filter===e.status)&&(!search||[e.term,e.category,e.definition,...e.aliases].some(v=>termsKey(v).includes(termsKey(search))))).sort((a,b)=>a.term.localeCompare(b.term));
  return h('div',{className:'dps-capture-pane'},h('h3',null,'Terminology Library'),h('p',null,'Local reference for DPS and assistant interpretation. Deletion requests require your separate approval; archived terms retain their history.'),
    h('div',{className:'dps-capture-actions'},btn('Add term',()=>start(null)),btn('Export library',()=>{if((edit||mode==='import')&&!confirm('Discard unsaved terminology changes?'))return;clear();setMode('export');setTransfer(JSON.stringify(l));}),btn('Export active reference',()=>{if((edit||mode==='import')&&!confirm('Discard unsaved terminology changes?'))return;clear();setMode('reference');setTransfer(JSON.stringify(termsReference(l),null,2));}),btn('Import library',()=>{if((edit||mode==='import')&&!confirm('Discard unsaved terminology changes?'))return;clear();setMode('import');setDirty(true);})),
    mode&&h('div',{className:'dps-capture-edit'},h('p',null,mode==='import'?'Paste a library backup. Existing records are never overwritten.':'Copy or save this JSON privately. Review before sharing with an assistant.'),h('textarea',{'aria-label':'Terminology JSON',rows:6,value:transfer,readOnly:mode!=='import',onChange:e=>setTransfer(e.target.value),maxLength:262144}),mode==='import'?btn('Review and merge',()=>{try{const next=termsImportPlan(l,transfer);if(confirm('Import '+(next.entries.length-l.entries.length)+' new terminology records?'))act(s=>({...s,terminologyLibrary:termsImportPlan(termsLibrary(s),transfer)}),'Library merged.',clear);}catch(e){alert(e.message);}}):btn('Download JSON',()=>{const u=URL.createObjectURL(new Blob([transfer],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=mode==='reference'?'DPS-terminology-reference.json':'DPS-terminology-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}),btn('Close transfer',()=>{if(mode!=='import'||confirm('Discard unsubmitted import?'))clear();})),
    edit&&h('div',{className:'dps-capture-edit'},h('h4',null,edit.term?'Edit '+edit.term:'New term'),h(TerminologyFields,{draft,setDraft,busy}),btn('Save term',()=>apply(edit,edit.term?'update':'create',termsForm(draft))),btn('Cancel',clear)),
    h('div',{className:'dps-capture-filters'},h('input',{type:'search','aria-label':'Search terminology',placeholder:'Search term, alias, category',value:search,onChange:e=>setSearch(e.target.value)}),h('select',{'aria-label':'Terminology status',value:filter,onChange:e=>setFilter(e.target.value)},[['active','Active'],['pending','Deletion requested'],['archived','Archived'],['all','All']].map(([v,n])=>h('option',{key:v,value:v},n)))),
    !shown.length&&h('p',null,'No matching terms.'),
    shown.map(e=>h('article',{key:e.id,className:'dps-capture-row'},h('strong',null,e.term),h('p',null,e.definition),h('p',{className:'dps-capture-muted'},[e.category,e.aliases.join(', '),e.status,e.deletionRequest?'Deletion requested':null].filter(Boolean).join(' · ')),e.deletionRequest&&h('p',null,e.deletionRequest.reason||'Deletion requested; awaiting approval.'),h('div',{className:'dps-capture-actions'},e.status==='active'&&!e.deletionRequest&&btn('Edit',()=>start(e)),e.status==='active'&&!e.deletionRequest&&btn('Flag for deletion',()=>{if(confirm('Flag this term for separate deletion approval?'))apply(e,'request_delete');}),e.deletionRequest&&btn('Approve archive',()=>{if(confirm('Approve deletion by archiving '+e.term+'? History is retained.'))apply(e,'approve_delete');}),e.deletionRequest&&btn('Reject deletion',()=>apply(e,'reject_delete')),e.status==='archived'&&btn('Restore term',()=>apply(e,'restore'))),h('details',null,h('summary',null,'History ('+e.history.length+')'),e.history.slice().reverse().map((a,i)=>h('p',{key:i},a.at+' · '+a.action+' · '+a.source,a.before&&h('pre',{style:{whiteSpace:'pre-wrap'}},JSON.stringify(a.before,null,2))))))));
}
function TerminologyCaptureReview({state,row,act,busy,setDirty}){
  const h=React.createElement,[draft,setDraft]=useState(termsDraft({definition:row.manual?.text.slice(0,2000)}));
  let review,error;
  try{review=termsCaptureReview(state,row,row.manual?termsForm(draft):null);}catch(e){error=e.message;}
  return h('section',{className:'dps-capture-conflict'},h('strong',null,'Review terminology'),row.manual&&h(TerminologyFields,{draft,setDraft:d=>{setDraft(d);setDirty(true);},busy}),error&&h('p',null,error),review&&h(React.Fragment,null,h('p',null,'Before: '+(review.before?JSON.stringify(review.before):'New term')),h('p',null,'After: '+JSON.stringify(review.after)),h('button',{type:'button',className:'dps-capture-button primary',disabled:busy,onClick:()=>act(s=>termsApplyCapture(s,row.id,review.signature,row.manual?termsForm(draft):null,new Date().toISOString()),review.command.action==='request_delete'?'Deletion flagged. Approval is separate.':'Terminology saved.',()=>setDirty(false))},review.command.action==='request_delete'?'Flag for deletion':'Confirm terminology change')));
}
