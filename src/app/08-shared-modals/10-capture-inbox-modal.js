// Capture Inbox is a local modal; keep editing in the native destination.
function CaptureInboxModal({state,initialView,today,sample,onCommit,onVerify,onNavigate,onClose}) {
  const h=React.createElement,ledger=state.captureInbox||dcpEmpty();
  const [view,setView]=useState(initialView||'inbox'),[filter,setFilter]=useState('all'),[query,setQuery]=useState(''),[typeFilter,setTypeFilter]=useState('all');
  const [expanded,setExpanded]=useState(null),[selected,setSelected]=useState([]),[edit,setEdit]=useState(null);
  const [raw,setRaw]=useState(''),[packet,setPacket]=useState(null),[quick,setQuick]=useState(''),[quickKind,setQuickKind]=useState('unclassified'),[quickDate,setQuickDate]=useState('');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(false),[receipt,setReceipt]=useState(''),[receiptPackage,setReceiptPackage]=useState('');
  const busyRef=useRef(false),shell=useRef(null),quickId=useRef(null);
  const [quickLocked,setQuickLocked]=useState(false);
  const [projectBuckets,setProjectBuckets]=useState({});
  const act=async(fn,success,after,hierarchy=null)=>{
    if(busyRef.current)return false;
    busyRef.current=true;setBusy(true);setMessage('');setError(false);setReceipt('');
    try{const result=await onCommit(fn,hierarchy);if(!result.ok){setError(true);setMessage(result.message);return false;}setMessage((sample?'Temporary sample: ':'')+success);after?.();return true;}
    catch(e){setError(true);setMessage(e.message||'Capture operation could not complete.');return false;}
    finally{busyRef.current=false;setBusy(false);}
  };
  const original=useRef(null);
  const [termDirty,setTermDirty]=useState(false);
  const changed=edit&&['title','date','due_date','priority','notes'].some(k=>(edit[k]??'')!==(original.current[k]??''));
  const allow=useDraftGuard(termDirty||changed||raw||quick||quickDate||quickKind!=='unclassified','Capture Inbox');
  const leaveEdit=()=>!busyRef.current&&(!(changed||termDirty)||confirm('Discard unsaved details?'));
  const close=()=>{if(!busyRef.current&&allow())onClose();};
  const switchView=v=>{if(!leaveEdit())return;setTermDirty(false);setView(v);setExpanded(null);setEdit(null);setMessage('');setError(false);setReceipt('');};
  useEffect(()=>{const el=document.activeElement;shell.current?.focus();return()=>{if(el?.isConnected)el.focus();};},[]);
  const label=r=>r.manual?r.manual.text:r.proposal?(r.proposal.payload.term||r.proposal.payload.term_hint||r.proposal.payload.title||r.proposal.payload.task_hint||r.proposal.payload.event_hint||r.proposal.payload.project_hint||r.proposal.payload.meeting_hint||r.proposal.payload.timer_hint||r.proposal.payload.target_hint||r.proposal.payload.body||r.proposal.type.replaceAll('_',' ')):'Rejected capture';
  const type=r=>r.manual?r.manual.kind:r.proposal?.type||'rejected';
  const status=r=>r.target?.kind==='terminology'?'Terminology reviewed':r.target?.kind==='project_hierarchy'?'Project change applied':({pending_ready:'Ready',pending_review:'Needs review',pending_local:'Local capture',applied:r.proposal?.action==='complete'?'Task completed':r.proposal?.action==='update'?(r.target?.kind?'Calendar event updated':'Task updated'):r.target?.kind==='calendar_event'?'Calendar event created':'Task created',linked_existing:r.target?.kind==='calendar_event'?'Linked existing event':'Linked existing task',dismissed:'Dismissed',rejected:'Rejected'}[r.status]||r.status);
  const reason=code=>({INVALID_ROW:'Invalid or unsupported fields; rejected details were not stored.',UNSUPPORTED_OPERATION:'This operation is not permitted.',DEPENDENCY_CYCLE:'Circular dependency. This capture stays pending.',MISSING_FIELD:'Choose a plan date and confirm the task details.',LOCAL_DESTINATION:'Linked task, correction, or dependency requires local review; not applied.',ADAPTER_PENDING:'Review an exact destination below. If none is available, use the native view or leave pending.',ID_CONTENT_CONFLICT:'This ID has conflicting content. Request reviewed proposals with distinct IDs.',POSSIBLE_DUPLICATE:'A similar task already exists. Choose an existing record or explicitly keep a separate task.',STALE_TARGET:'Matching tasks changed; review again.'}[code]||'');
  const rows=React.useMemo(()=>Object.values(ledger.captures).sort((a,b)=>b.receivedAt.localeCompare(a.receivedAt)||a.id.localeCompare(b.id)),[ledger.captures]);
  const pending=rows.filter(dcpPending);
  const shown=(view==='history'?rows.filter(r=>!dcpPending(r)):pending).filter(r=>(typeFilter==='all'||type(r)===typeFilter)&&(filter==='all'||view==='history'||filter==='ready'&&r.status==='pending_ready'||filter==='review'&&r.status!=='pending_ready')&&(!query||[label(r),type(r),r.source,r.id].some(v=>String(v).toLowerCase().includes(query.toLowerCase()))));
  const ready=shown.filter(r=>edit?.id!==r.id&&r.status==='pending_ready'&&dcpTaskFields(r));
  const btn=(text,action,opts={})=>h('button',{type:'button',className:'dps-capture-button'+(opts.primary?' primary':'')+(opts.danger?' danger':''),disabled:busy||opts.disabled,onClick:action,...(opts.label?{'aria-label':opts.label}:{})},text);
  const field=(title,node)=>h('label',{className:'dps-capture-field'},h('span',null,title),React.cloneElement(node,{'aria-label':title}));
  const quickSave=async()=>{
    if(!quick.trim())return;
    const id=quickId.current||(quickId.current='local-'+(globalThis.crypto?.randomUUID?.()||nid())),now=new Date().toISOString();setQuickLocked(true);
    await act(s=>dcpManual(s,id,quick,quickKind,now,quickDate||null),'Capture saved locally.',()=>{setQuick('');setQuickDate('');quickId.current=null;setQuickLocked(false);setQuickKind('unclassified');if(raw)setView('import');else onClose();});
  };
  const preview=async()=>{
    if(busyRef.current)return;busyRef.current=true;setBusy(true);setPacket(null);setMessage('');setError(false);
    try{const p=await dcpParse(raw),old=ledger.packages[p.id];if(old&&old.fingerprint!==p.fingerprint)throw new Error('This package ID already exists with different content. No records changed.');setPacket(p);setMessage(old?'Already received. Re-importing this package will not duplicate records.':'Preview only. No records have been imported.');}
    catch(e){setError(true);setMessage(e.message||'Invalid package.');}finally{busyRef.current=false;setBusy(false);}
  };
  const importPacket=()=>{
    if(!packet)return;
    const id=packet.id,now=new Date().toISOString();
    return act(s=>dcpImport(s,packet,now),'Package received. Review the pending captures in Inbox.',()=>{setRaw('');setPacket(null);setReceiptPackage(id);setView('inbox');});
  };
  const getReceipt=async()=>{
    if(sample||!receiptPackage||busyRef.current)return;
    busyRef.current=true;setBusy(true);setError(false);setMessage('');setReceipt('');
    try{const result=await onVerify(receiptPackage);if(!result.ok)throw new Error(result.message);setReceipt(JSON.stringify(result.receipt,null,2));setMessage('Saved receipt ready. Copy it only if you want to acknowledge the transfer.');}
    catch(e){setError(true);setMessage(e.message||'Receipt unavailable until the data is saved.');}
    finally{busyRef.current=false;setBusy(false);}
  };
  const apply=(r,decision=null)=>act(s=>dcpApplyTask(s,r.id,new Date().toISOString(),decision),'Review updated. Check Inbox or History.');
  const resolve=(r)=>act(s=>dcpResolveTask(s,r.id,{title:edit.title.trim(),date:edit.date||null,due_date:edit.due_date||null,priority:edit.priority||null,notes:edit.notes||null},new Date().toISOString()),'Task details updated.',()=>setEdit(null));
  const tree=plan=>h('div',{className:'dps-capture-preview','aria-label':'Full project hierarchy'},h('strong',null,plan.nodes.length+' records · '+plan.projectKind+' project'),...plan.nodes.map(n=>h('div',{key:n.id,style:{marginLeft:n.depth*18,padding:'5px 0',borderBottom:'1px solid var(--border,#444)'}},h('strong',null,({step:'Task',task:'Project task',subtask:'Subtask',project:'Project',milestone:'Milestone',objective:'Objective'}[n.kind])+': '+n.title),n.notes&&h('div',null,n.notes),h('div',{className:'dps-capture-muted'},[n.created_date&&'Created '+n.created_date,n.due_date&&'Due '+n.due_date,n.completed===true?'Completed'+(n.completed_at?' '+n.completed_at:n.completed_date?' '+n.completed_date:' (date unknown)'):null].filter(Boolean).join(' · ')))));
  const detail=r=>{
    const p=dcpTaskFields(r),matches=p&&dcpFieldsValid(p)&&dcpPending(r)?dcpTaskMatches(state,r,p):[],sig=dcpCanonical(matches.map(m=>[m.day,m.id,m.text,m.provenance]));
    const taskContext=(date,id)=>{
      const task=state['tasks-'+date]?.find(t=>t.id===id);
      const done=state['done-'+date]?.some(value=>String(value)===String(id));
      return [date,'ID '+id,task?.isMainTask?'Master':task?.subtaskId?'Subtask':null,task?.taskGroupId&&'Group '+task.taskGroupId,task?.priority,task?.dueDate&&'Due '+task.dueDate,done?'Completed':null].filter(Boolean).join(' · ');
    };
    const proposed=r.proposal?.payload||r.manual;
    const grouped=dcpGroupedCreateReview(state,r);
    const calendars=[null,...dcpCalendarTasks(state,r,today)].map(task=>dcpCalendarReview(state,r,today,task)).filter(Boolean);
    const changes=[...dcpTaskChanges(state,r),...dcpEventChanges(state,r)];
    const pendingReason=()=>{
      const q=r.proposal;
      if(termsProposal(r)||!dcpPending(r)||!q||p||grouped||changes.length||calendars.length)return null;
      const issue=dcpDependencyIssue(ledger,q);
      if(issue==='ID_CONTENT_CONFLICT')return 'A referenced capture ID has conflicting content. Verify the original and request a new, unique reference. No association made.';
      if(issue==='DEPENDENCY_CYCLE')return 'Circular dependency. Request corrected proposals with new IDs.';
      if(issue)return 'A single compatible, saved dependency is required. Check the referenced capture and its native destination.';
      if(dcpHierarchyProposal(q))return 'Review the exact project operation below. Ambiguous, duplicate or unsupported destinations remain pending.';
      if(q.corrects_capture_id||proposed.project_hint)return 'Corrections and project associations require native review. No destination was inferred.';
      if(q.type==='calendar_event'){
        if(proposed.timer_requested||proposed.timer_hint)return 'Timer requests require native review. No timer was created.';
        if(q.action==='update')return 'Open Schedule to review this event. Historical blocks without a stable capture event ID cannot be identified by title alone. Split or timer-linked events, conflicting slots and unsupported moves also require native review.';
        return 'Check the plan date, exact quarter-hour interval within Schedule and any linked task. Only an exact eligible task can be selected.';
      }
      if(q.type==='task'||q.type==='master_task')return 'Check the plan date and exact task or master title in To-Do. Missing or ineligible destinations stay pending.';
      return reason(r.code);
    };
    const warning=pendingReason();
    const membership=dcpProjectImportMembership(state,r.id),isRoot=membership?.rootId===r.id;
    const plan=isRoot?dcpProjectImportFromLedger(state,r.id):null;
    const bucket=plan?.projectKind==='personal'?null:projectBuckets[r.id]||'';
    const batch=isRoot&&dcpPending(r)?dcpProjectImportReview(state,r.id,loadProjects(),loadDeptProjects(),bucket,ADDITIONAL_ROLES.map(x=>x.id)):null;
    const hierarchy=!membership&&dcpHierarchyProposal(r.proposal)&&dcpPending(r);
    const destinations=hierarchy?dcpHierarchyDestinations(r.proposal,loadProjects(),loadDeptProjects()):[];
    const hierarchyReview=hierarchy?dcpHierarchyReview(state,r,loadProjects(),loadDeptProjects()):null;
    const groupedApply=decision=>act(s=>dcpApplyGroupedCreate(s,r.id,new Date().toISOString(),{...decision,signature:grouped.signature}),'Grouped capture reviewed. Check Inbox or History.');
    return h('div',{className:'dps-capture-detail'},
      h('div',{className:'dps-capture-muted'},r.source+' · '+localISO(new Date(r.receivedAt))+' · '+r.id),
      r.proposal?.corrects_capture_id&&h('p',null,'Correction to: '+r.proposal.corrects_capture_id),
      r.proposal?.depends_on?.length>0&&h('p',null,'Depends on: '+r.proposal.depends_on.join(', ')),
      proposed&&h('dl',{className:'dps-capture-fields'},Object.entries(proposed).filter(([,v])=>v!==null).map(([k,v])=>h(React.Fragment,{key:k},h('dt',null,k.replaceAll('_',' ')),h('dd',null,String(v))))),
      dcpPending(r)&&termsProposal(r)&&h(TerminologyCaptureReview,{key:r.id,state,row:r,act,busy,setDirty:setTermDirty}),
      !termsProposal(r)&&termsMatches(termsLibrary(state),Object.values(proposed||{}).filter(v=>typeof v==='string').join(' ')).slice(0,10).map(e=>h('p',{key:e.id,className:'dps-capture-muted'},'Reference: '+e.term+' — '+e.definition)),
      r.resolved&&h('div',{className:'dps-capture-muted'},'Locally resolved: '+r.resolved.title+' · '+r.resolved.date),
      (warning||p&&r.code)&&h('p',{className:'dps-capture-warning'},warning||reason(r.code)),
      dcpPending(r)&&p&&edit?.id===r.id&&h('div',{className:'dps-capture-edit'},
        field('Task title',h('input',{disabled:busy,value:edit.title,maxLength:240,onChange:e=>setEdit({...edit,title:e.target.value})})),
        h('div',{className:'dps-capture-form-grid'},field('Plan date',h('input',{type:'date',disabled:busy,value:edit.date||'',onChange:e=>setEdit({...edit,date:e.target.value})})),
          field('Due date (optional)',h('input',{type:'date',disabled:busy,value:edit.due_date||'',onChange:e=>setEdit({...edit,due_date:e.target.value})})),
          field('Priority',h('select',{disabled:busy,value:edit.priority||'',onChange:e=>setEdit({...edit,priority:e.target.value})},['','high','medium','low'].map(k=>h('option',{key:k,value:k},k||'Unassigned'))))),
        field('Notes',h('textarea',{rows:3,maxLength:4000,disabled:busy,value:edit.notes||'',onChange:e=>setEdit({...edit,notes:e.target.value})})),
        h('div',{className:'dps-capture-actions'},btn('Save task details',()=>resolve(r),{primary:true,disabled:!edit.title.trim()||!isPlannerDate(edit.date)}),btn('Cancel edit',()=>{if(leaveEdit())setEdit(null);}))),
      edit?.id!==r.id&&matches.length>0&&h('div',{className:'dps-capture-conflict'},h('strong',null,'Possible duplicate'),h('p',null,'Choose an existing task or keep a separate task only if they are intentionally different.'),
        matches.map((m,i)=>h('div',{key:i,className:'dps-capture-match'},h('span',null,m.text+' · '+taskContext(m.day,m.id)+(m.provenance?' · prior capture identity':'')),btn('Use existing',()=>apply(r,{kind:'link',signature:sig,date:m.day,id:m.id}),{label:'Use existing task '+m.text+' '+taskContext(m.day,m.id)}))),
        !matches.some(m=>m.provenance)&&btn('Keep separate task',()=>apply(r,{kind:'separate',signature:sig}))),
      membership&&!isRoot&&dcpPending(r)&&h('p',null,'Review and confirm the entire project from its root capture ('+membership.rootId+').'),
      isRoot&&dcpPending(r)&&h('section',{className:'dps-capture-conflict'},h('strong',null,'Review complete new project'),plan?.ok&&tree(plan),plan?.projectKind==='department'&&field('Department project bucket',h('select',{value:bucket,disabled:busy,onChange:e=>setProjectBuckets({...projectBuckets,[r.id]:e.target.value})},h('option',{value:''},'Choose local destination'),...ADDITIONAL_ROLES.map(x=>h('option',{key:x.id,value:x.id},x.label)))),h('p',null,batch?.ok?(batch.recover?'Previously saved project verified. Recover the capture receipt without creating another project.':'New project ready for confirmation. No existing project will be modified.'):batch?.code),batch?.ok&&btn(batch.recover?'Recover entire project receipt':'Confirm entire project',()=>act(s=>s,'Entire project saved.',null,{id:r.id,projectImport:true,bucket,signature:batch.signature}),{primary:true})),
      hierarchy&&h('div',{className:'dps-capture-conflict'},h('strong',null,'Native project review'),hierarchyReview?h('p',null,'Exact project match: '+hierarchyReview.dest.title):destinations.length===1?h('p',null,'Exact project match: '+destinations[0].title):h('p',null,destinations.length?'Multiple matching projects; choose manually in the native view.':'No exact active project match; locate the project manually.'),hierarchyReview&&h(React.Fragment,null,h('p',null,'Before: '+hierarchyReview.before),h('p',null,'After: '+hierarchyReview.after),btn('Confirm project change',()=>act(s=>s,'Project operation saved.',null,{id:r.id,signature:hierarchyReview.signature}),{primary:true}))),
      ...changes.map(choice=>{
        const event=!!choice.slots,overlap=!!choice.occupied?.length;
        const describe=value=>Object.entries(value).map(([k,v])=>k+': '+(v??'—')).join(' · ');
        const action=event?(overlap?'Confirm distinct overlap and update event':'Update calendar event'):choice.complete?'Confirm task completion':'Update task';
        return h('section',{className:'dps-capture-conflict',key:choice.signature},
          h('strong',null,event?'Calendar event ID '+choice.id:taskContext(choice.target.date,choice.target.id)),
          h('p',null,'Before · '+describe(choice.before)),h('p',null,'After · '+describe(choice.after)),
          h('p',null,event?'No linked timer draft. Existing overlapping entries will be preserved.':'Native linked copies follow To-Do rules.'),
          btn(action,()=>act(s=>(event?dcpApplyEventChange:dcpApplyTaskChange)(s,r.id,new Date().toISOString(),choice.signature,overlap),'Review updated. Check Inbox or History.'),{primary:true}));
      }),
      ...calendars.map(calendar=>{
        const calendarApply=decision=>act(s=>dcpApplyCalendarCreate(s,r.id,new Date().toISOString(),today,{...decision,task:calendar.task,signature:calendar.signature}),'Calendar proposal reviewed. Check Inbox or History.');
        return h('div',{className:'dps-capture-conflict',key:calendar.signature},h('strong',null,'Review native calendar event'),h('p',null,(calendar.task?'Linked task: '+calendar.task.text+' ('+taskContext(calendar.task.date,calendar.task.id)+')':'Standalone event')+' - '+r.proposal.payload.date+' '+r.proposal.payload.start_time+' for '+calendar.slots.length*15+' min'),
        calendar.existing.length===1?btn('Recover existing event link',()=>calendarApply({kind:'recover'})):
        calendar.duplicates.length?h('p',null,'A matching event or linked task already occupies this interval. Review the native schedule; no duplicate will be created.'):
        calendar.existing.length?h('p',null,'Multiple stored event identities require native review.'):
        h(React.Fragment,null,calendar.occupied.length>0&&h('p',null,calendar.occupied.length+' overlapping slot entries; existing schedule remains unchanged.'),btn(calendar.occupied.length?'Keep distinct overlapping event':'Create calendar event',()=>calendarApply({kind:'create',overlap:calendar.occupied.length>0}),{primary:true})));
      }),
      grouped&&h('div',{className:'dps-capture-conflict'},h('strong',null,grouped.master?'Create or link master task':'Choose the native master task'),
        ...((grouped.master?[null]:grouped.parents).map(parent=>h('section',{key:parent?.group||'master'},parent&&h('p',null,parent.text+' - '+taskContext(parent.date,parent.id)),
          ...grouped.matches.filter(match=>{const item=(state['tasks-'+match.day]||[]).find(t=>String(t.id)===String(match.id));return grouped.master?item?.isMainTask&&item.taskGroupId:item?.subtaskId&&item?.taskGroupId===parent.group;}).map(match=>btn('Use existing '+match.text+' ('+taskContext(match.day,match.id)+')',()=>groupedApply({kind:'link',date:match.day,id:match.id,parentDate:parent?.date,parentId:parent?.id}))),
          !grouped.provenance.length&&btn(grouped.matches.length?'Explicitly create separate '+(grouped.master?'master':'subtask'):'Create '+(grouped.master?'master task':'subtask')+(parent?' under '+parent.text:''),()=>groupedApply({kind:'create',separate:grouped.matches.length>0,parentDate:parent?.date,parentId:parent?.id}),{primary:true}))))),
      h('div',{className:'dps-capture-actions'},
        dcpPending(r)&&p&&edit?.id!==r.id&&btn('Edit task details',()=>{original.current=p;setEdit({id:r.id,...p});}),
        dcpPending(r)&&p&&dcpFieldsValid(p)&&!matches.length&&edit?.id!==r.id&&btn('Create task',()=>apply(r),{primary:true}),
        dcpPending(r)&&!p&&!membership&&!termsProposal(r)&&btn('Open native view',()=>{if(allow())onNavigate(r);}),
        dcpPending(r)&&edit?.id!==r.id&&btn('Dismiss',()=>{if(!leaveEdit())return;setTermDirty(false);return act(s=>dcpDismiss(s,r.id,new Date().toISOString()),'Capture dismissed. Restore it from History.');},{danger:true}),
        r.status==='dismissed'&&btn('Restore to Inbox',()=>act(s=>dcpDismiss(s,r.id,new Date().toISOString(),true),'Capture restored.')),
        r.target?.kind==='terminology'?btn('Open Terminology Library',()=>switchView('terms')):r.target?.kind==='project_hierarchy'?btn('Open project',()=>allow()&&onNavigate(r)):r.target&&(dcpTarget(state,r)?btn(r.target.kind==='calendar_event'?'Open calendar event':'Open To-Do task',()=>allow()&&onNavigate(r)):h('span',{className:'dps-capture-muted'},'Linked task no longer visible. Capture identity retained.'))
      )
    );
  };
  return h(Modal,{onClose:close,width:900,maxH:'90vh',contentClassName:'dps-capture-modal'},
    h('section',{ref:shell,tabIndex:-1,role:'dialog','aria-modal':true,'aria-label':'Capture Inbox',className:'dps-capture-shell',onKeyDown:e=>{
      if(e.key==='Escape'){e.stopPropagation();close();}
      if(view==='quick'&&e.ctrlKey&&e.key==='Enter'){e.preventDefault();quickSave();}
      if(e.key==='Tab'){const items=Array.from(shell.current?.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')||[]).filter(el=>el.getClientRects().length);if(items.length&&e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(items.length&&!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}}
    }},
      h('header',{className:'dps-capture-heading'},h('div',null,h('h2',null,'Capture Inbox'),h('div',{className:'dps-capture-muted'},pending.length+' pending · '+(sample?'Temporary sample session':'Local data folder'))),btn('Close',close,{label:'Close Capture Inbox'})),
      h('nav',{className:'dps-capture-tabs','aria-label':'Capture Inbox views'},[['inbox','Inbox'],['import','Import'],['quick','Quick Capture'],['history','History'],['terms','Terminology Library']].map(([v,name])=>h('button',{key:v,type:'button',className:'dps-capture-tab'+(view===v?' active':''),'aria-current':view===v?'page':undefined,onClick:()=>switchView(v),disabled:busy},name))),
      message&&h('div',{role:error?'alert':'status',className:'dps-capture-message'+(error?' error':'')},message,error&&h('div',{className:'dps-capture-actions'},btn('Retry saving current data',()=>act(s=>s,'Current data saved.')))),
      view==='terms'&&h(TerminologyPane,{state,act,busy,setDirty:setTermDirty}),
      view==='import'&&h('div',{className:'dps-capture-pane'},
        h('p',null,'Paste a DCP 1.0 package from an assistant. Review task creation, edits and completion, master tasks, subtasks and calendar changes. Other proposals stay in review. Do not paste sensitive personnel, customer, security or credential information.'),
        field('DCP package',h('textarea',{disabled:busy,value:raw,rows:9,spellCheck:false,maxLength:262144,placeholder:'Paste DCP JSON here',onChange:e=>{setRaw(e.target.value);setPacket(null);setMessage('');}})),
        h('div',{className:'dps-capture-actions'},btn('Preview package',preview,{primary:true,disabled:!raw.trim()}),packet&&btn('Import package',importPacket,{primary:true}),btn('Clear',()=>{if(raw&&!confirm('Discard unsubmitted package?'))return;setRaw('');setPacket(null);setMessage('');})),
        packet&&h('div',{className:'dps-capture-preview'},h('strong',null,packet.rows.length+' capture(s) · '+packet.rows.filter(r=>!r.code).length+' valid'),
          packet.projectImport&&tree(packet.projectImport),packet.rows.map((r,i)=>h('div',{key:i,className:'dps-capture-preview-row'},h('span',null,r.proposal?label({proposal:r.proposal}):'Rejected row '+(i+1)),h('span',{className:r.code?'dps-capture-warning':'dps-capture-muted'},r.code?reason(r.code):ledger.captures[r.id]?(ledger.captures[r.id].fingerprint===r.fingerprint?'Already received':'ID content conflict'):'Valid proposal'))))),
      view==='quick'&&h('div',{className:'dps-capture-pane'},h('p',null,'Capture a thought locally and return to what you were doing. No AI processing.'),
        field('Capture text',h('textarea',{value:quick,disabled:busy||quickLocked,rows:6,maxLength:4000,placeholder:'What do you want to remember?',onChange:e=>setQuick(e.target.value)})),
        h('div',{className:'dps-capture-form-grid'},field('Type (optional)',h('select',{value:quickKind,disabled:busy||quickLocked,onChange:e=>setQuickKind(e.target.value)},['unclassified','task','calendar_event','reflection','timer_session','meeting_note','terminology','other'].map(v=>h('option',{key:v,value:v},v.replaceAll('_',' '))))),field('Plan date (optional)',h('input',{type:'date',value:quickDate,disabled:busy||quickLocked,onChange:e=>setQuickDate(e.target.value)}))),
        h('div',{className:'dps-capture-actions'},btn('Save & return',quickSave,{primary:true,disabled:!quick.trim()}),h('span',{className:'dps-capture-muted'},'Ctrl+Enter')),
        field('Quick Capture shortcut (opt-in)',h('select',{value:ledger.shortcut||'',disabled:busy,onChange:e=>{const value=e.target.value||null;act(s=>({...s,captureInbox:{...dcpLedger(s),shortcut:value}}),'Shortcut preference saved.');}},h('option',{value:''},'Off'),h('option',{value:'Alt+Shift+I'},'Alt+Shift+I'),h('option',{value:'Alt+Shift+C'},'Alt+Shift+C')))),
      ['inbox','history'].includes(view)&&h('div',{className:'dps-capture-pane'},
        h('div',{className:'dps-capture-filters'},
          h('input',{'aria-label':'Search captures',type:'search',placeholder:'Search captures',disabled:!!edit,value:query,onChange:e=>setQuery(e.target.value)}),
          view==='inbox'&&h('select',{'aria-label':'Capture status filter',disabled:!!edit,value:filter,onChange:e=>setFilter(e.target.value)},h('option',{value:'all'},'All pending'),h('option',{value:'ready'},'Ready'),h('option',{value:'review'},'Needs review / local')),
          h('select',{'aria-label':'Capture type filter',disabled:!!edit,value:typeFilter,onChange:e=>setTypeFilter(e.target.value)},h('option',{value:'all'},'All types'),[...new Set(rows.map(type))].sort().map(v=>h('option',{key:v,value:v},v.replaceAll('_',' '))))),
        view==='inbox'&&ready.length>0&&h('div',{className:'dps-capture-actions'},
          btn('Select ready (up to 25)',()=>setSelected(ready.slice(0,25).map(r=>r.id))),
          btn('Create selected tasks ('+ready.filter(r=>selected.includes(r.id)).length+')',()=>{const ids=ready.filter(r=>selected.includes(r.id)).slice(0,25).map(r=>r.id),now=new Date().toISOString();act(s=>ids.reduce((next,id)=>dcpApplyTask(next,id,now),s),'Selected captures reviewed. Duplicates remain in Inbox.',()=>setSelected([]));},{primary:true,disabled:!ready.some(r=>selected.includes(r.id))})),
        !shown.length&&h('p',{className:'dps-capture-muted'},view==='history'?'No matching history.':'No matching pending captures.'),
        shown.slice(0,200).map(r=>h('article',{key:r.id,className:'dps-capture-row'},
          h('div',{className:'dps-capture-row-head'},
            view==='inbox'&&r.status==='pending_ready'&&dcpTaskFields(r)&&h('input',{type:'checkbox','aria-label':'Select '+label(r),checked:selected.includes(r.id),disabled:busy,onChange:e=>setSelected(s=>e.target.checked?[...s,r.id].slice(0,25):s.filter(id=>id!==r.id))}),
            h('button',{type:'button',className:'dps-capture-row-toggle','aria-expanded':expanded===r.id,onClick:()=>{if(!leaveEdit())return;setTermDirty(false);setExpanded(expanded===r.id?null:r.id);setEdit(null);}},h('strong',null,label(r).slice(0,240)),h('span',{className:'dps-capture-muted'},type(r).replaceAll('_',' ')+' · '+(dcpTaskFields(r)?.date||r.proposal?.payload.date||localISO(new Date(r.receivedAt))))),
            h('span',{className:'dps-capture-status '+(r.status==='pending_ready'||r.status==='applied'?'good':r.status==='rejected'?'bad':'')},status(r))),
          expanded===r.id&&detail(r))),
        shown.length>200&&h('p',{className:'dps-capture-muted'},'Showing the first 200 matches. Use search or filters to find older records.'),
        view==='history'&&h('div',{className:'dps-capture-receipt'},h('h3',null,'Package receipts'),Object.keys(ledger.packages).length?field('Select package',h('select',{value:receiptPackage,onChange:e=>{setReceiptPackage(e.target.value);setReceipt('');}},h('option',{value:''},'Choose a package'),Object.values(ledger.packages).sort((a,b)=>b.receivedAt.localeCompare(a.receivedAt)).map(p=>h('option',{key:p.id,value:p.id},p.id+' · '+localISO(new Date(p.receivedAt)))))):h('p',null,'No imported packages.'),
          receiptPackage&&ledger.packages[receiptPackage]&&h('p',{className:'dps-capture-muted'},ledger.packages[receiptPackage].entries.filter(e=>e.code==='ID_CONTENT_CONFLICT').length+' ID conflicts · '+ledger.packages[receiptPackage].entries.filter(e=>!e.id).length+' invalid rows without IDs'),
          btn('Prepare saved receipt',getReceipt,{disabled:sample||!receiptPackage}),sample&&h('p',{className:'dps-capture-muted'},'Sample sessions do not produce durable receipts.'),
          receipt&&h('div',null,field('Minimal receipt (IDs and statuses only)',h('textarea',{readOnly:true,value:receipt,rows:6,onFocus:e=>e.target.select()})),btn('Copy receipt',async()=>{try{await navigator.clipboard.writeText(receipt);setMessage('Receipt copied.');}catch(e){setMessage('Select the receipt text and copy it manually.');}})))),
      h('footer',{className:'dps-capture-footer'},busy?'Saving or validating…':error?'Review the message above. No automatic retries.':'Captures are proposals; native DPS records remain authoritative.')
    ));
}
