// ── DailyPlanner ──────────────────────────────────────────────────────────────
const STATUS_OPTS = ['active', 'on-hold', 'complete'];
const STATUS_LABEL = { active: 'Active', 'on-hold': 'On Hold', complete: 'Complete' };
const STATUS_COLOR = { active: C.bl, 'on-hold': C.or, complete: C.gr };
const ARCHIVED_PROJECT_COLOR = '#858da1';
const projectStatusColor = (project) => project.archived === true
  ? ARCHIVED_PROJECT_COLOR : STATUS_COLOR[project.status] || C.bo;

/** Existing projects have an ISO creation timestamp; legacy items with no date remain unknown. */
function projectCreatedDate(item) {
  if (isPlannerDate(item.dateCreated)) return item.dateCreated;
  if (typeof item.created === 'string') {
    if (isPlannerDate(item.created)) return item.created;
    const original = new Date(item.created);
    if (Number.isFinite(original.getTime())) return localISO(original);
  }
  return '';
}
/** Capture a real completion instant only on an incomplete-to-complete transition. */
function projectCompletionUpdate(item, changes, now=new Date().toISOString()) {
  const next={...item,...changes};
  const before=Boolean(item.done||item.status==='done'),after=Boolean(next.done||next.status==='done');
  if(!before&&after)next.completedAt=now;
  if(before&&!after){const original=item.completedAt||item.completeDate||item.completedOn||item.completedDate;if(original)next.completionHistory=[...(Array.isArray(item.completionHistory)?item.completionHistory:[]),original];next.completedAt=null;delete next.completeDate;delete next.completedOn;delete next.completedDate;}
  return next;
}
/** Preserve legacy completion dates without inventing a clock time. */
function projectCompletionRecord(item) {
  const dateOnly=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&isPlannerDate(value);
  const precise=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)&&Number.isFinite(new Date(value).getTime());
  for(const value of [item.completedAt,item.completeDate,item.completedOn,item.completedDate]){
    if(precise(value))return {instant:value,date:localISO(new Date(value))};
    if(dateOnly(value))return {instant:null,date:value};
  }
  return {instant:null,date:null};
}
function ProjectCompletionControl({item,onChange}) {
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState('');
  if(!(item.done||item.status==='done')||!onChange)return null;
  const record=projectCompletionRecord(item),instant=record.instant?new Date(record.instant):null;
  const startEdit=()=>{setDraft(instant?localISO(instant)+'T'+String(instant.getHours()).padStart(2,'0')+':'+String(instant.getMinutes()).padStart(2,'0')+':'+String(instant.getSeconds()).padStart(2,'0'):'');setEditing(true);};
  const h=React.createElement,title=item.title||item.text||'project item';
  const save=()=>{if(!draft)return;const date=new Date(draft);if(!Number.isFinite(date.getTime()))return;onChange({completedAt:date.toISOString()});setEditing(false);};
  const style={...snapshotButtonStyle,fontSize:10,padding:'3px 6px',color:C.gr};
  if(!editing)return h('button',{type:'button',style,onClick:e=>{e.stopPropagation();startEdit();},'aria-label':'Edit completion time for '+title,title:'Edit completion date and time'},
    instant?'Completed '+inputFmt(record.date)+' '+instant.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):record.date?'Completed '+inputFmt(record.date)+' (time unknown)':'Set completion date/time');
  return h('span',{onClick:e=>e.stopPropagation(),style:{display:'inline-flex',alignItems:'center',gap:4,flexWrap:'wrap'}},
    h('input',{type:'datetime-local',step:1,value:draft,onChange:e=>setDraft(e.target.value),autoFocus:true,'aria-label':'Completion date and time for '+title,style:{...style,color:C.tx,maxWidth:'100%'},onKeyDown:e=>{if(e.key==='Enter'&&!e.nativeEvent?.isComposing){e.preventDefault();save();}else if(e.key==='Escape'){e.stopPropagation();setEditing(false);}}}),
    h('button',{type:'button',style,disabled:!draft,onClick:save},'Save completion'),
    h('button',{type:'button',style:{...style,color:C.mu},onClick:()=>setEditing(false)},'Cancel'));
}
function projectMatchesFilter(project, filter) {
  if (filter === 'archived') return project.archived === true;
  return project.archived !== true && (filter === 'all' || project.status === filter);
}
function ProjectCreatedControl({ item, onChange }) {
  const actual = projectCreatedDate(item);
  return React.createElement(PlannerDateControl, {
    buttonText: actual ? 'Created ' + inputFmt(actual) : 'Set Date Created',
    fieldLabel: 'Date Created', context: item.title || item.text,
    initialDate: actual || localISO(), onSave: onChange,
  });
}
function ProjectPriorityControl({ item, onChange }) {
  const hasPriority = Object.hasOwn(priOrder, item.priority);
  return React.createElement('select', {
    value: hasPriority ? item.priority : '', 'aria-label': 'Priority for ' + (item.title || item.text),
    title: 'Set or change priority', onClick: (event) => event.stopPropagation(),
    onChange: (event) => onChange(event.target.value),
    style: { ...snapshotButtonStyle, fontSize: 10, padding: '3px 6px', colorScheme: 'dark',
      color: hasPriority ? PD[item.priority] : C.mu, borderColor: hasPriority ? PD[item.priority] : C.bo },
  }, React.createElement('option', { value: '' }, hasPriority ? 'No priority' : '+ Priority'),
    Object.keys(priOrder).map((priority) => React.createElement('option', { key: priority, value: priority }, priority)));
}

/** Matches the title written to To-Do by both personal and department project date pickers. */
function projectPlannerTitle(project, item, step) {
  const title = item.type === 'milestone' ? item.title : item.text;
  return project.title + ': ' + title + (step ? ' - ' + step.text : '');
}

/** Adds just the selected steps beneath their milestone on the work date. Existing rows keep their original data. */
function linkedPlannerSendExists(state, date, identity) {
  const matches = task => !task.isMainTask && Object.entries(identity).every(([key,value]) => String(task[key]) === String(value));
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day=key.slice(6), deferred=state['deferred-'+day]||{};
    if (tasks.some(task => matches(task) && (day===date || deferred[task.id]===date || task.subtaskMovedTo===date))) return true;
  }
  return false;
}
function sendLinkedPlannerTask(state,date,identity,item,title,source,fallbackPriority='Medium') {
  if(!isPlannerDate(date)||!title?.trim()||!Object.keys(identity).length||!Object.values(identity).every(isTaskId)||linkedPlannerSendExists(state,date,identity))return state;
  const priority=Object.hasOwn(priOrder,item.priority)?item.priority:Object.hasOwn(priOrder,fallbackPriority)?fallbackPriority:'Medium';
  const url=plannerTaskWebUrl(item.webUrl);
  const task={...identity,id:nid(),text:title,priority,source,carried:false,
    ...(isPlannerDate(item.dueDate)&&{dueDate:item.dueDate}),
    ...(typeof item.notes==='string'&&item.notes.trim()&&{notes:item.notes}),
    ...(url&&{webUrl:url})};
  return {...state,['tasks-'+date]:[...plannerTasksForDate(state,date),task]};
}
function sendMilestoneStepsToDate(state, date, project, milestone, steps) {
  if (!isPlannerDate(date) || !isTaskId(project.id) || !isTaskId(milestone.id) || !milestone.title?.trim()) return state;
  const key = 'tasks-' + date;
  const tasks = plannerTasksForDate(state, date);
  const isProjectStep = (task) => !task.isMainTask && String(task.projectId) === String(project.id) &&
    isTaskId(task.projectItemId);
  const sent = new Set(tasks.filter(isProjectStep).map((task) => String(task.projectItemId)));
  // A step already deferred to this day may still be stored on its original day.
  for (const [storageKey, deferred] of Object.entries(state)) {
    if (!storageKey.startsWith('deferred-') || !isRecord(deferred) || !Object.values(deferred).includes(date)) continue;
    for (const task of plannerTasksForDate(state, storageKey.slice(9))) {
      if (deferred[task.id] === date && isProjectStep(task)) sent.add(String(task.projectItemId));
    }
  }
  const newSteps = steps.filter((step) => {
    if (!isTaskId(step.id) || !step.text?.trim() || sent.has(String(step.id)) || linkedPlannerSendExists(state,date,{projectId:project.id,projectItemId:step.id})) return false;
    sent.add(String(step.id));
    return true;
  });
  if (!newSteps.length) return state;

  const sameMilestone = (task) => task.isMainTask && String(task.projectId) === String(project.id) &&
    String(task.projectMilestoneId) === String(milestone.id);
  const parent = tasks.find(sameMilestone) ||
    plannerTaskGroupsForDate(state, date, date).find((group) => sameMilestone(group.parent))?.parent;
  const taskGroupId = parent?.taskGroupId || nid();
  const context = { projectId: project.id, projectMilestoneId: milestone.id, projectTitle: project.title };
  const heading = parent ? [] : [{
    ...context, id: nid(), text: milestone.title, taskGroupId, isMainTask: true, priority: null, source: 'project',
  }];
  const additions = newSteps.map((step) => {
    const webUrl = plannerTaskWebUrl(step.webUrl);
    return {
      ...context, id: nid(), text: step.text, taskGroupId, subtaskId: nid(),
      projectItemId: step.id, priority: [step.priority,milestone.priority,project.priority].find(p=>Object.hasOwn(priOrder,p)) || 'Medium', source: 'project', carried: false,
      ...(isPlannerDate(step.dueDate) && { dueDate: step.dueDate }),
      ...(typeof step.notes === 'string' && step.notes.trim() && { notes: step.notes }),
      ...(webUrl && { webUrl }),
    };
  });
  return { ...state, [key]: [...tasks, ...heading, ...additions] };
}

/** Finds ungrouped step families on a work date using their stored project and step IDs. */
function planPreviouslySentProjectSteps(state, date, project) {
  const moves = [];
  let skipped = 0;
  if (!isPlannerDate(date) || !isTaskId(project.id)) return { moves, skipped };
  const steps = new Map();
  for (const milestone of project.items || []) {
    if (milestone.type !== 'milestone' || !isTaskId(milestone.id) || !milestone.title?.trim()) continue;
    for (const step of milestone.steps || []) {
      if (!isTaskId(step.id)) continue;
      const id = String(step.id);
      steps.set(id, steps.has(id) ? null : { milestone, step });
    }
  }
  if (!steps.size) return { moves, skipped };

  const lists = Object.entries(state).filter(([key, tasks]) => /^tasks-\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(tasks));
  const links = plannerTaskLinkIndex(lists);
  const saved = new Map();
  const candidates = new Map();
  const matches = (task, stepId) => !task.isMainTask &&
    String(task.projectId) === String(project.id) && String(task.projectItemId) === stepId;
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    const deferred = state['deferred-' + day] || {};
    for (const task of tasks) {
      if (!task || !isTaskId(task.id)) continue;
      const identity = plannerTaskKey(day, task.id);
      saved.set(identity, saved.has(identity) ? null : task);
      const stepId = String(task.projectItemId);
      if ((day !== date && deferred[task.id] !== date) || !steps.has(stepId) || !matches(task, stepId)) continue;
      if (!candidates.has(stepId)) candidates.set(stepId, []);
      candidates.get(stepId).push({ identity, day, task });
    }
  }

  const groups = plannerTaskGroupsForDate(state, date, date);
  for (const [stepId, rows] of candidates) {
    const candidate = rows.find(({ task }) => !task.taskGroupId);
    if (!candidate) continue;
    const match = steps.get(stepId);
    const identities = linkedPlannerTaskKeys(links, candidate.day, candidate.task.id);
    const family = [...identities].filter((identity) => saved.has(identity)).map((identity) => saved.get(identity));
    const matchingGroups = match ? groups.filter(({ parent }) =>
      String(parent.projectId) === String(project.id) &&
      String(parent.projectMilestoneId) === String(match.milestone.id)) : [];
    const [group] = matchingGroups;
    if (
      !match || matchingGroups.length > 1 ||
      rows.some(({ identity }) => !identities.has(identity)) ||
      family.some((task) => !task || !matches(task, stepId) || task.taskGroupId || task.subtaskId) ||
      group?.members.some(({ item }) => matches(item, stepId))
    ) {
      skipped++;
      continue;
    }
    const { milestone, step } = match;
    // Shorten the former generated title only when every saved copy still uses it.
    const oldTitle = projectPlannerTitle(project, milestone, step);
    const title = step.text?.trim() && family.every((task) => task.text === oldTitle) ? step.text : null;
    moves.push({ ...candidate, identities, milestone, title, groupId: group?.id });
  }
  return { moves, skipped };
}

/** Attaches existing rows and their history to milestone headings without creating new task copies. */
function groupPreviouslySentProjectSteps(state, date, project) {
  const { moves } = planPreviouslySentProjectSteps(state, date, project);
  if (!moves.length) return state;
  let next = state;
  const headings = new Map();
  const assignments = new Map();
  for (const { identities, milestone, day, task, title, groupId } of moves) {
    const context = { projectId: project.id, projectMilestoneId: milestone.id, projectTitle: project.title };
    const milestoneId = String(milestone.id);
    if (!groupId && !headings.has(milestoneId)) {
      headings.set(milestoneId, {
        ...context, id: nid(), text: milestone.title, taskGroupId: nid(), isMainTask: true,
        priority: null, source: 'project',
      });
    }
    const grouping = { ...context, taskGroupId: groupId || headings.get(milestoneId).taskGroupId, subtaskId: nid() };
    for (const identity of identities) assignments.set(identity, grouping);
    if (title) next = renamePlannerTask(next, day, task.id, title);
  }
  const updated = { ...next };
  for (const [key, tasks] of Object.entries(next)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    const grouped = tasks.map((task) => {
      const grouping = task && assignments.get(plannerTaskKey(day, task.id));
      return grouping ? { ...task, ...grouping } : task;
    });
    if (grouped.some((task, index) => task !== tasks[index])) updated[key] = grouped;
  }
  const key = 'tasks-' + date;
  if (headings.size) updated[key] = [...plannerTasksForDate(updated, date), ...headings.values()];
  return updated;
}

/** Previews the selected day's eligible steps and applies the same checks again when grouping them. */
function GroupSentProjectSteps({ state, setSd, project, onClose }) {
  const h = React.createElement;
  const [date, setDate] = useState(localISO);
  const { moves, skipped } = React.useMemo(() => planPreviouslySentProjectSteps(state, date, project), [state, date, project]);
  const button = {
    font: 'inherit', padding: '5px 10px', cursor: 'pointer',
    background: C.ca, border: `1px solid ${C.bo}`, borderRadius: 5,
  };
  return h(Modal, { onClose, width: 440 },
    h('form', {
      style: { padding: 20, display: 'grid', gap: 12, fontFamily: MO, fontSize: 12 },
      onSubmit: (event) => {
        event.preventDefault();
        if (!moves.length) return;
        setSd((current) => groupPreviouslySentProjectSteps(current, date, project));
        onClose();
      },
    },
    h('strong', { style: { fontSize: 14 } }, 'Group previously sent steps'),
    h('label', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
      'To-Do date',
      h('input', {
        type: 'date', required: true, value: date,
        style: { font: 'inherit', colorScheme: 'dark' },
        onChange: (event) => setDate(event.target.value),
      })),
    h('div', { role: 'status', style: { color: C.mu } },
      moves.length ? `${moves.length} linked ${moves.length === 1 ? 'step' : 'steps'} ready to group under their milestones.`
        : 'No ungrouped steps ready on this date.',
      skipped > 0 && h('div', { style: { color: C.yl, marginTop: 6 } },
        `${skipped} ${skipped === 1 ? 'step needs' : 'steps need'} review because of conflicting saved copies or links.`)),
    h('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
      h('button', { type: 'button', onClick: onClose, style: { ...button, color: C.tx } }, 'Cancel'),
      h('button', {
        type: 'submit', disabled: !moves.length,
        style: { ...button, color: moves.length ? C.te : C.mu },
      }, 'Group steps'))));
}

// Copy only project content. Planner links and history belong to the original IDs.
function copyProjectItems(items, selectedIds, keepDates, keepProgress) {
  const copyContent = (item) => ({
    id: nid(),
    done: keepProgress && Boolean(item.done || (item.type === 'milestone' && item.status === 'done')),
    ...(typeof item.notes === 'string' && { notes: item.notes }),
    ...(typeof item.webUrl === 'string' && { webUrl: item.webUrl }),
    ...(projectCreatedDate(item) && { dateCreated: projectCreatedDate(item) }),
    ...(Object.hasOwn(priOrder, item.priority) && { priority: item.priority }),
    ...(keepDates && keepProgress && (item.done||item.status==='done') && (()=>{const r=projectCompletionRecord(item);return r.instant?{completedAt:r.instant}:r.date?{completeDate:r.date}:{};})()),
    ...(keepDates && isPlannerDate(item.dueDate) && { dueDate: item.dueDate }),
    ...(keepDates && isPlannerDate(item.plannedDate) && { plannedDate: item.plannedDate }),
  });
  return items.filter((item) => selectedIds.has(item.id)).map((item) => {
    const content = copyContent(item);
    if (item.type === 'task') return { ...content, type: 'task', text: item.text };
    return {
      ...content,
      type: 'milestone',
      objectiveId: null,
      title: item.title,
      status: content.done ? 'done' : keepProgress && item.status === 'in-progress' ? 'in-progress' : 'not-started',
      steps: (item.steps || []).filter(isRecord).map((step) => ({ ...copyContent(step), text: step.text, ...(Array.isArray(step.subtasks)?{subtasks:step.subtasks.filter(isRecord).map(c=>({...copyContent(c),text:c.text}))}:{}) })),
    };
  });
}

function CopyToProject({ project, projects, onCopy, onClose }) {
  const h = React.createElement;
  const items = (project.items || []).filter((item) => item?.type === 'milestone' || item?.type === 'task');
  const destinations = projects.filter((candidate) => candidate.id !== project.id && candidate.archived !== true);
  const [selectedIds, setSelectedIds] = useState(() => new Set(items.map((item) => item.id)));
  const [destination, setDestination] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState(project.description || '');
  const [keepDates, setKeepDates] = useState(false);
  const [keepProgress, setKeepProgress] = useState(false);
  const existing = destinations.find((candidate) => String(candidate.id) === destination);
  const creating = destination === '';
  const canCopy = selectedIds.size > 0 && (creating ? title.trim().length > 0 : Boolean(existing));
  const allSelected = items.every((item) => selectedIds.has(item.id));
  const field = { font: 'inherit', color: C.tx, colorScheme: 'dark', background: C.bg,
    border: '1px solid ' + C.bo, borderRadius: 5, padding: '7px 9px', width: '100%', boxSizing: 'border-box' };
  const label = { display: 'grid', gap: 5 };
  return h(Modal, { onClose, width: 540 },
    h('form', {
      'aria-label': 'Copy to Project',
      style: { padding: 20, display: 'grid', gap: 12, fontFamily: MO, fontSize: 12 },
      onSubmit: (event) => {
        event.preventDefault();
        if (!canCopy) return;
        const target = existing || {
          id: nid(), title: title.trim(), description: description.trim(),
          status: 'active', created: new Date().toISOString(), dateCreated: projectCreatedDate(project) || localISO(),
          ...(Object.hasOwn(priOrder, project.priority) && { priority: project.priority }), objectives: [], items: [],
        };
        onCopy(target, creating, selectedIds, keepDates, keepProgress);
      },
    },
    h('strong', { style: { fontSize: 15 } }, 'Copy to Project'),
    h('div', { style: { color: C.mu, overflowWrap: 'anywhere' } }, 'From ', project.title),
    h('label', { style: label }, 'Destination',
      h('select', { style: field, value: destination, onChange: (event) => setDestination(event.target.value) },
        h('option', { value: '' }, 'New Project'),
        destinations.map((candidate) => h('option', { key: candidate.id, value: String(candidate.id) }, candidate.title)))),
    creating && h('label', { style: label }, 'New project name',
      h('input', { autoFocus: true, required: true, style: field, value: title, onChange: (event) => setTitle(event.target.value) })),
    creating && h('label', { style: label }, 'Project description',
      h('textarea', { rows: 2, style: field, value: description, onChange: (event) => setDescription(event.target.value) })),
    h('fieldset', { style: { minWidth: 0, margin: 0, padding: 10, border: '1px solid ' + C.bo, borderRadius: 5 } },
      h('legend', null, 'Milestones and tasks'),
      h('label', null, h('input', { type: 'checkbox', checked: allSelected, onChange: (event) =>
        setSelectedIds(new Set(event.target.checked ? items.map((item) => item.id) : [])) }), ' Select all'),
      h('div', { style: { display: 'grid', gap: 5, marginTop: 8, maxHeight: '25vh', overflowY: 'auto' } },
        items.map((item) => h('label', { key: item.id, style: { display: 'flex', alignItems: 'flex-start', gap: 6, overflowWrap: 'anywhere' } },
          h('input', { type: 'checkbox', checked: selectedIds.has(item.id), onChange: (event) => {
            const checked = event.target.checked;
            setSelectedIds((current) => {
              const next = new Set(current);
              if (checked) next.add(item.id);
              else next.delete(item.id);
              return next;
            });
          } }),
          h('span', null, item.type === 'milestone' ? item.title : item.text,
            item.type === 'milestone' && h('small', { style: { marginLeft: 6, color: C.mu } },
              (item.steps || []).length + ' steps')))))),
    h('label', null, h('input', { type: 'checkbox', checked: keepDates,
      onChange: (event) => setKeepDates(event.target.checked) }), ' Keep planned dates and deadlines'),
    h('label', null, h('input', { type: 'checkbox', checked: keepProgress,
      onChange: (event) => setKeepProgress(event.target.checked) }), ' Keep completion status'),
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' } },
      h(Btn, { type: 'button', onClick: onClose }, 'Cancel'),
      h('button', { type: 'submit', disabled: !canCopy,
        style: { ...field, width: 'auto', color: canCopy ? C.te : C.mu, cursor: canCopy ? 'pointer' : 'default' } },
      creating ? 'Create Project and Copy' : 'Copy Selected Items'))));
}


// Objective CRUD is independent of milestone assignment and display.
function changeProjectObjective(project, action, id, title, description) {
  if (!validProjectObjectives(project) || !isTaskId(id)) return project;
  const objectives = project.objectives || [];
  const exists = objectives.some(o => String(o.id) === String(id));
  if (action === 'delete') {
    if (!exists) return project;
    return {...project, objectives: objectives.filter(o => String(o.id) !== String(id)),
      items: project.items.map(i => i.type === 'milestone' && i.objectiveId != null && String(i.objectiveId) === String(id) ? {...i, objectiveId:null} : i)};
  }
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string') return project;
  const fields = {title:title.trim(), description:description.trim()};
  if (action === 'create' && !exists) return {...project, objectives:[...objectives,{id,...fields}]};
  if (action === 'edit' && exists) return {...project, objectives:objectives.map(o => String(o.id) === String(id) ? {...o,...fields} : o)};
  return project;
}

function ProjectObjectivesControl({project, onChange}) {
  const [draft,setDraft] = useState(null);
  const el = React.createElement;
  const button = (label,fn,disabled=false) => el('button',{type:'button',onClick:fn,disabled,style:{background:C.bg,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:'5px 9px',cursor:'pointer'}},label);
  const inputStyle={background:C.bg,color:C.tx,border:'1px solid '+C.bo,borderRadius:5,padding:7,width:'100%',boxSizing:'border-box'};
  const objectives=project.objectives || [];
  if (!validProjectObjectives(project)) return el('div',{style:{color:C.mu}},'Objective data requires repair before editing.');
  const commit=(action,id,title,description)=>{
    const next=changeProjectObjective(project,action,id,title,description);
    if(next===project)return;
    onChange({objectives:next.objectives,items:next.items});
    setDraft(null);
  };
  return el('section',{style:{border:'1px solid '+C.bo,borderRadius:8,padding:10,marginBottom:12}},
    el('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}},el('strong',null,'Objectives'),button('+ Objective',()=>setDraft({id:null,title:'',description:''}),!!draft)),
    !objectives.length && !draft ? el('div',{style:{color:C.mu}},'No objectives (optional).') : null,
    ...objectives.map(o=>el('div',{key:String(o.id),style:{display:'flex',gap:8,alignItems:'center',padding:'6px 0',borderTop:'1px solid '+C.bo}},
      el('div',{style:{flex:1,minWidth:0,overflowWrap:'anywhere'}},el('strong',null,o.title),o.description?el('div',{style:{color:C.mu,whiteSpace:'pre-wrap'}},o.description):null),
      button('Edit',()=>setDraft({id:o.id,title:o.title,description:o.description||''}),!!draft),
      button('Delete',()=>{if(confirmPlannerDeletion('objective',o.title,'Linked milestones will become unassigned. No milestones or tasks will be deleted.'))commit('delete',o.id);},!!draft))),
    draft?el('form',{onSubmit:e=>{e.preventDefault();commit(draft.id===null?'create':'edit',draft.id===null?nid():draft.id,draft.title,draft.description);},style:{display:'grid',gap:6,marginTop:8}},
      el('input',{autoFocus:true,required:true,'aria-label':'Objective title',placeholder:'Objective title',style:inputStyle,value:draft.title,onChange:e=>setDraft({...draft,title:e.target.value})}),
      el('textarea',{'aria-label':'Objective description',placeholder:'Description (optional)',style:inputStyle,value:draft.description,onChange:e=>setDraft({...draft,description:e.target.value})}),
      el('div',{style:{display:'flex',gap:6}},el('button',{type:'submit',disabled:!draft.title.trim()},'Save objective'),button('Cancel',()=>setDraft(null)))):null);
}

// Assignment changes only the selected milestone's optional parent reference.
function assignMilestoneObjective(project, milestoneId, objectiveId) {
  if (!validProjectObjectives(project) || !isTaskId(milestoneId)) return project;
  const milestone = project.items.find(i => i.type === 'milestone' && String(i.id) === String(milestoneId));
  if (!milestone) return project;
  const objective = objectiveId === null ? null : (project.objectives || []).find(o => isTaskId(objectiveId) && String(o.id) === String(objectiveId));
  if (objectiveId !== null && !objective) return project;
  const nextId = objective ? objective.id : null;
  if (milestone.objectiveId === nextId) return project;
  return {...project, items:project.items.map(i => i === milestone ? {...i, objectiveId:nextId} : i)};
}

// Display-only grouping: every item remains in its original project array.
function projectHierarchyGroups(project) {
  const items = project.items || [];
  const objectives = validProjectObjectives(project) ? (project.objectives || []) : [];
  const groups = objectives.map(objective => ({objective, items:[]}));
  const direct = {objective:null, items:[]};
  for (const item of items) {
    const group = item.type === 'milestone' && item.objectiveId != null
      ? groups.find(g => String(g.objective.id) === String(item.objectiveId)) : null;
    (group || direct).items.push(item);
  }
  return [...groups, direct];
}

// Match the existing project completion rule; count each assigned milestone once.
function objectiveProgress(items) {
  const milestones = items.filter(i => i.type === 'milestone');
  const total = milestones.length;
  const done = milestones.filter(i => i.status === 'done' || i.done).length;
  return {total, done, pct: total ? Math.round(done / total * 100) : 0};
}

function renderObjectiveProgress(items) {
  const el = React.createElement;
  const {total, done, pct} = objectiveProgress(items);
  const color = done === total && total > 0 ? C.gr : pct >= 50 ? C.te : C.mu;
  return el('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:8}},
    el('div',{role:'progressbar','aria-label':'Objective milestone completion','aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':pct,style:{flex:1,height:6,background:C.bo,borderRadius:3,overflow:'hidden'}},
      el('div',{style:{width:pct+'%',height:'100%',background:color}})),
    el('span',{style:{color:C.tx,fontSize:11,flexShrink:0}},done+'/'+total+' milestones complete · '+pct+'%'));
}

function renderProjectHierarchy(project, renderItems) {
  const el = React.createElement;
  const groups = projectHierarchyGroups(project);
  if (groups.length === 1) return renderItems(groups[0].items);
  return groups.map(group => el('section', {
    key: group.objective ? 'objective:'+String(group.objective.id) : 'direct',
    style:{marginBottom:12,borderLeft:'3px solid '+C.bo,paddingLeft:12,minWidth:0},
    'aria-label':group.objective ? 'Objective: '+group.objective.title : 'Project-level work'
  },
    el('div',{style:{fontWeight:700,padding:'8px 0',overflowWrap:'anywhere'}},group.objective ? 'Objective: '+group.objective.title : 'Project-level work'),
    group.objective ? renderObjectiveProgress(group.items) : null,
    group.objective?.description ? el('div',{style:{color:C.mu,whiteSpace:'pre-wrap',marginBottom:8}},group.objective.description) : null,
    group.items.length ? renderItems(group.items) : el('div',{style:{color:C.mu,padding:'4px 0 8px'}},group.objective ? 'No milestones assigned.' : 'No unassigned milestones or standalone tasks.')
  ));
}

// Reorder within the visible sibling list, preserving unrelated items.
function moveProjectHierarchyItem(project, item, sibling, items) {
  const a = items.indexOf(item), b = items.indexOf(sibling);
  if (a < 0 || b < 0 || a === b) return items;
  const next = items.slice();
  [next[a],next[b]] = [next[b],next[a]];
  return next;
}
