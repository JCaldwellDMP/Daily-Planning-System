/** Resolve the exact saved row, then follow dated provenance only. Never match titles. */
function plannerTaskLocation(state,day,id){
  const seen=new Set();
  let current=null;
  while(isPlannerDate(day)&&isTaskId(id)){
    const key=plannerTaskKey(day,id);
    if(seen.has(key))break;
    seen.add(key);
    const rows=plannerTasksForDate(state,day).filter(t=>String(t.id)===String(id));
    if(rows.length!==1)break;
    const item=rows[0];
    if(!current)current={day,item};
    const refs=[[item.carrySrcDate,item.carrySrcId],[item.deferSrcDate,item.deferSrcId]]
      .filter(([date,source])=>date!=null||source!=null);
    if(!refs.length)return {current,original:{day,item}};
    if(refs.some(([date,source])=>date!==refs[0][0]||String(source)!==String(refs[0][1])))break;
    [day,id]=refs[0];
  }
  return {current,original:null};
}

/** A heading is a progress summary. Only a live work item can earn a completion. */
function plannerCanFinishTask(state,day,item,groups=null){
  if(!item||item.isMainTask||item.subtaskMovedTo||item.backlogArchived||
    state['deferred-'+day]?.[item.id]||(state['done-'+day]||[]).some(id=>String(id)===String(item.id)))return false;
  if(!groups&&plannerTaskLocation(state,day,item.id).current?.item!==item)return false;
  if(item.subtaskId){
    const group=(groups||plannerTaskGroupsForDate(state,day,day)).find(g=>g.id===item.taskGroupId);
    const member=group?.members.find(m=>m.item.subtaskId===item.subtaskId);
    if(!member||member.completed||member.day!==day||member.item.id!==item.id)return false;
  }
  return true;
}
function finishLocatedTask(state,day,item,now=new Date()){
  if(!plannerCanFinishTask(state,day,item))return state;
  return setPlannerDone(state,day,[...(state['done-'+day]||[]),String(item.id)],now);
}

function plannerTaskGroupsForDate(state, date, today) {
  const byGroup = new Map();
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    const grouped = tasks.filter((task) => task.taskGroupId);
    if (!grouped.length) continue;
    const done = new Set((state['done-' + day] || []).map(String));
    const deferred = state['deferred-' + day] || {};
    for (const task of grouped) {
      if (!byGroup.has(task.taskGroupId)) {
        byGroup.set(task.taskGroupId, { id: task.taskGroupId, visible: false, members: new Map() });
      }
      const group = byGroup.get(task.taskGroupId);
      if (day === date) group.visible = true;
      if (task.isMainTask && (!group.parent || day < group.parentDay)) {
        group.parent = task;
        group.parentDay = day;
      } else if (task.subtaskId) {
        const previous = group.members.get(task.subtaskId);
        // A group can move to a date earlier than a previously planned copy.
        const mostRecent = !previous || (Boolean(task.subtaskMovedTo) === Boolean(previous.item.subtaskMovedTo)
          ? day > previous.day : !task.subtaskMovedTo);
        const target = task.subtaskMovedTo || deferred[task.id];
        const completedHere = done.has(String(task.id));
        const completion = completedHere && (!previous?.completion || day > previous.completion.day)
          ? { day, item: task } : previous?.completion;
        group.members.set(task.subtaskId, {
          day: mostRecent ? day : previous.day,
          item: mostRecent ? task : previous.item,
          deferredTo: mostRecent ? (isPlannerDate(target) ? target : null) : previous.deferredTo,
          completed: Boolean(completion),
          completion,
        });
      }
    }
  }
  // Expose a marker-only orphan on its intended day for explicit recovery. Do not
  // silently resurrect it: an old missing copy may have been intentionally deleted.
  return [...byGroup.values()].filter((group) => group.parent && (group.visible ||
    [...group.members.values()].some((member) => !member.completed && member.deferredTo === date &&
      member.item.subtaskMovedTo))).map((group) => {
    const members = [...group.members.values()].filter(member=>member.completed||date<today||!member.item.backlogArchived);
    const completedSubtaskIds = members.filter(member=>member.completed).map(member=>member.item.subtaskId);
    const pastDueMembers = members.filter(({ completed, item }) => !completed && isTaskPastDue(item.dueDate, today));
    return {
      id: group.id, parent: group.parent, parentDay: group.parentDay,
      completed: completedSubtaskIds.length, completedSubtaskIds, total: members.length, members,
      pastDue: pastDueMembers.length, pastDueMembers,
    };
  });
}

/** Moves the open members of one group through the normal dated deferral queue. */
function deferPlannerTaskGroup(state, date, groupId, targetDate, today) {
  if (!isPlannerDate(targetDate) || targetDate <= date || targetDate < today) return state;
  const group = plannerTaskGroupsForDate(state, date, today).find(({ id }) => id === groupId);
  if (!group) return state;
  const sources = new Map(group.members.filter(({ completed }) => !completed)
    .map(({ day, item }) => [item.subtaskId, plannerTaskKey(day, item.id)]));
  if (!sources.size) return state;
  let next = state;
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    const deferredKey = 'deferred-' + day;
    const existing = state[deferredKey] || {};
    const deferred = { ...existing };
    let datesChanged = false;
    const updated = tasks.map((task) => {
      if (task.taskGroupId !== groupId || !sources.has(task.subtaskId)) return task;
      const isSource = sources.get(task.subtaskId) === plannerTaskKey(day, task.id);
      const destination = isSource && day !== targetDate ? targetDate : undefined;
      if (deferred[task.id] !== destination) {
        datesChanged = true;
        if (destination) deferred[task.id] = destination;
        else delete deferred[task.id];
      }
      if (isSource && task.subtaskMovedTo) {
        const { subtaskMovedTo, ...source } = task;
        return source;
      }
      if (!isSource && !task.subtaskMovedTo) return { ...task, subtaskMovedTo: targetDate };
      return task;
    });
    const tasksChanged = updated.some((task, index) => task !== tasks[index]);
    if (!datesChanged && !tasksChanged) continue;
    if (next === state) next = { ...state };
    if (datesChanged) next[deferredKey] = deferred;
    if (tasksChanged) next[key] = updated;
  }
  return next;
}

/** Restores an explicitly selected stuck grouped member without reopening completed work. */
function restoreDeferredPlannerSubtask(state, date, groupId, subtaskId, today) {
  if (!isPlannerDate(date) || !groupId || !subtaskId) return state;
  const group = plannerTaskGroupsForDate(state, date, today).find(({ id }) => id === groupId);
  const member = group?.members.find(({ item }) => item.subtaskId === subtaskId);
  if (!member || member.completed || member.deferredTo !== date) return state;
  const { day, item } = member;
  const sourceKey = 'tasks-' + day;
  const destinationKey = 'tasks-' + date;
  const destination = state[destinationKey] || [];
  const deferredHere = state['deferred-' + date] || {};
  // An active copy already exists; never create a second one.
  if (destination.some((task) => task.subtaskId === subtaskId &&
      !task.subtaskMovedTo && !Object.hasOwn(deferredHere, task.id))) return state;

  const { subtaskMovedTo, ...restored } = item;
  const next = { ...state };
  if (day === date) {
    // Keep the original task ID and any same-day references.
    next[sourceKey] = state[sourceKey].map((task) => task === item ? restored : task);
  } else {
    // Keep the source day historical and use the normal dated-copy identity.
    next[sourceKey] = state[sourceKey].map((task) =>
      task === item ? { ...task, subtaskMovedTo: date } : task);
    next[destinationKey] = [...destination, {
      ...restored, id: nid(), deferSrcId: String(item.id), deferSrcDate: day, carried: true, source: 'brain',
    }];
  }
  const deferredKey = 'deferred-' + day;
  if (Object.hasOwn(state[deferredKey] || {}, item.id)) {
    const deferred = { ...state[deferredKey] };
    delete deferred[item.id];
    next[deferredKey] = deferred;
  }
  return next;
}

/** Restore one linked open task on the selected day, retaining historical rows. */
function undeferPlannerTaskToDate(state, date, sourceDay, sourceId) {
  if (!isPlannerDate(date) || !isPlannerDate(sourceDay)) return state;
  const lists = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks));
  const source = (state['tasks-' + sourceDay] || []).find(task => String(task.id) === String(sourceId));
  if (!source || source.isMainTask) return state;
  const linked = plannerTaskLinkIndex(lists);
  const identities = plannerIdentityKeys(linked, sourceDay, source);
  const related = (day, task) => !task.isMainTask && hasPlannerIdentity(linked, day, task, identities);
  const family = lists.flatMap(([key, tasks]) => tasks.filter(task => related(key.slice(6), task)).map(item => ({ day: key.slice(6), item })));
  if (family.some(({ day, item }) => (state['done-' + day] || []).map(String).includes(String(item.id)))) return state;
  const sameDay = family.filter(row => row.day === date);
  const active = sameDay.find(({ item }) => !item.subtaskMovedTo && !Object.hasOwn(state['deferred-' + date] || {}, item.id));
  const chosen = active || sameDay.find(({ item }) => item === source) || sameDay[0];
  const { subtaskMovedTo, backlogArchived, ...restored } = active?.item || source;
  let next = state;
  const write = (key, value) => { if (next === state) next = { ...state }; next[key] = value; };
  for (const [key, tasks] of lists) {
    const day = key.slice(6), queueKey = 'deferred-' + day;
    const queue = { ...(state[queueKey] || {}) };
    let queueChanged = false, changed = false;
    const updated = tasks.map(item => {
      if (!related(day, item)) return item;
      if (Object.hasOwn(queue, item.id)) { delete queue[item.id]; queueChanged = true; }
      if (day === date && item === chosen?.item) {
        if (active && !item.backlogArchived) return item;
        changed = true;
        const result = { ...restored, id: item.id };
        for (const field of ['deferSrcId','deferSrcDate','carrySrcId','carrySrcDate']) {
          if (Object.hasOwn(item, field)) result[field] = item[field];
          else delete result[field];
        }
        return result;
      }
      if (item.subtaskMovedTo === date) return item;
      changed = true;
      return { ...item, subtaskMovedTo: date };
    });
    if (changed) write(key, updated);
    if (queueChanged) write(queueKey, queue);
  }
  if (!chosen) write('tasks-' + date, [...(next['tasks-' + date] || []), {
    ...restored, id: nid(), deferSrcId: String(source.id), deferSrcDate: sourceDay, carried: true, source: 'brain',
  }]);
  return next;
}

function todoGroupMemberView(member, activeSubtasks) {
  return member.completed ? 'completed' : activeSubtasks.has(member.item.subtaskId) ? 'active' : 'deferred';
}

/** Never infer the completion date from a task's planned day. */
function plannerCompletedDate(item) {
  return isPlannerDate(item.completedOn) ? item.completedOn : null;
}
function plannerCompletionRows(state) {
  const lists=Object.entries(state).filter(([key,rows])=>key.startsWith('tasks-')&&isPlannerDate(key.slice(6))&&Array.isArray(rows));
  const links=plannerTaskLinkIndex(lists),parents=new Map(),rows=[];
  for(const [key,tasks] of lists){
    const day=key.slice(6),done=new Set((state['done-'+day]||[]).map(String));
    for(const item of tasks){
      if(item.isMainTask&&item.taskGroupId&&!parents.has(item.taskGroupId))parents.set(item.taskGroupId,item);
      if(!item.isMainTask&&done.has(String(item.id)))rows.push({item,day,date:plannerCompletedDate(item)});
    }
  }
  const seen=new Set(),groups=new Set(),out=[];
  rows.sort((a,b)=>Number(!!b.date)-Number(!!a.date)||(b.item.completedAt||'').localeCompare(a.item.completedAt||'')||(b.date||'').localeCompare(a.date||'')||b.day.localeCompare(a.day));
  for(const row of rows){
    const identity=plannerTaskKey(row.day,row.item.id),group=row.item.subtaskId?JSON.stringify([row.item.taskGroupId,row.item.subtaskId]):null;
    if(seen.has(identity)||(group&&groups.has(group)))continue;
    for(const id of linkedPlannerTaskKeys(links,row.day,row.item.id))seen.add(id);
    if(group)groups.add(group);
    out.push({...row,parent:parents.get(row.item.taskGroupId)||null});
  }
  return out;
}
function plannerDailyCompletions(state,date){return plannerCompletionRows(state).filter(row=>row.date===date);}
function setPlannerDone(state,day,values,now=new Date(),cleanup=true){
  const key='done-'+day,old=new Set((state[key]||[]).map(String)),done=new Set(values.map(String));
  const tasks=plannerTasksForDate(state,day),stamp=now.toISOString(),date=localISO(now);
  const updated=tasks.map(item=>{
    const id=String(item.id);if(item.isMainTask)return item;
    if(done.has(id)&&!old.has(id))return {...item,completedOn:date,completedAt:stamp};
    if(old.has(id)&&!done.has(id)){const {completedOn,completedAt,...open}=item;return open;}
    return item;
  });
  const next={...state,[key]:values,['tasks-'+day]:updated};
  return cleanup?removeCompletedCarryovers(next):next;
}

/** Corrects the recorded date on an already completed task while preserving its planner day. */
function setPlannerCompletedDate(state, day, id, value, today) {
  if (!isPlannerDate(value) || value > today || !(state['done-' + day] || []).map(String).includes(String(id))) return state;
  const key = 'tasks-' + day;
  const tasks = plannerTasksForDate(state, day);
  const updated = tasks.map((task) => String(task.id) === String(id) && !task.isMainTask &&
    plannerCompletedDate(task, day) !== value ? { ...task, completedOn: value } : task);
  return updated.some((task, index) => task !== tasks[index]) ? { ...state, [key]: updated } : state;
}

/** Adds or moves selected children and promotes their destination parent in one update. */
function assignPlannerSubtasks(state, date, parentDate, parentId, requests, newGroupId) {
  const lists = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks));
  const parent = (state['tasks-' + parentDate] || []).find((task) => String(task.id) === String(parentId));
  if (!parent || parent.subtaskId || parent.subtaskMovedTo) return state;
  if (!parent.isMainTask && (
    (state['done-' + parentDate] || []).map(String).includes(String(parentId)) ||
    Object.hasOwn(state['deferred-' + parentDate] || {}, parentId)
  )) return state;
  const linked = plannerTaskLinkIndex(lists);
  const parentKey = plannerTaskKey(parentDate, parentId);
  const parentKeys = parent.isMainTask ? null : linkedPlannerTaskKeys(linked, parentDate, parentId);
  const groupId = parent.taskGroupId || newGroupId;
  const children = new Map((state['tasks-' + date] || []).map((task) => [String(task.id), task]));
  const done = new Set((state['done-' + date] || []).map(String));
  const deferred = state['deferred-' + date] || {};
  const moves = new Map();
  const movedMembers = new Set();
  const additions = [];
  for (const { childId, newChild, subtaskId } of requests) {
    if (newChild) {
      additions.push({ ...newChild, taskGroupId: groupId, subtaskId });
      continue;
    }
    const id = String(childId);
    const child = children.get(id);
    if (!child || child.isMainTask || child.subtaskMovedTo || child.taskGroupId === groupId ||
        done.has(id) || Object.hasOwn(deferred, id) || moves.has(plannerTaskKey(date, id))) continue;
    const childKeys = linkedPlannerTaskKeys(linked, date, id);
    if (childKeys.has(parentKey)) continue;
    for (const key of childKeys) moves.set(key, child.subtaskId || subtaskId);
    if (child.subtaskId) movedMembers.add(child.subtaskId);
  }
  if (!moves.size && !additions.length) return state;
  const next = { ...state };
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    const updated = tasks.map((task) => {
      const identity = plannerTaskKey(day, task.id);
      if (parentKeys?.has(identity) && !task.subtaskId) return { ...task, isMainTask: true, taskGroupId: groupId };
      const subtaskId = moves.get(identity) || (movedMembers.has(task.subtaskId) ? task.subtaskId : null);
      if (subtaskId && !task.isMainTask) {
        return { ...task, taskGroupId: groupId, subtaskId };
      }
      return task;
    });
    if (updated.some((task, index) => task !== tasks[index])) next[key] = updated;
  }
  if (additions.length) {
    const key = 'tasks-' + date;
    next[key] = [...(next[key] || []), ...additions];
  }
  return next;
}

/** Restores a child to the top-level task list while preserving its dated copies. */
function detachPlannerSubtask(state, date, id) {
  const child = (state['tasks-' + date] || []).find((task) => String(task.id) === String(id));
  if (!child?.subtaskId) return state;
  const next = { ...state };
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks) || !tasks.some((task) => task.subtaskId === child.subtaskId)) continue;
    next[key] = tasks.map((task) => {
      if (task.subtaskId !== child.subtaskId) return task;
      const { taskGroupId, subtaskId, ...standalone } = task;
      return standalone;
    });
  }
  return next;
}

/** Removes the main task from each dated list and detaches its subtasks in the same update. */
function deletePlannerMainTask(state, groupId) {
  if (!groupId) return state;
  let next = state;
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const groupTasks = tasks.filter((task) => task.taskGroupId === groupId);
    if (!groupTasks.length) continue;
    if (next === state) next = { ...state };
    const parents = new Set(groupTasks.filter((task) => task.isMainTask).map((task) => String(task.id)));
    next[key] = tasks.flatMap((task) => {
      if (task.taskGroupId !== groupId) return [task];
      if (task.isMainTask) return [];
      const { taskGroupId, subtaskId, ...standalone } = task;
      return [standalone];
    });
    if (!parents.size) continue;
    const day = key.slice(6);
    for (const list of ['done-', 'dismissed-']) {
      const listKey = list + day;
      if (state[listKey]) next[listKey] = state[listKey].filter((id) => !parents.has(String(id)));
    }
    const deferredKey = 'deferred-' + day;
    if (state[deferredKey]) next[deferredKey] = Object.fromEntries(
      Object.entries(state[deferredKey]).filter(([id]) => !parents.has(id))
    );
  }
  return next;
}

/** Updates one task field on the original and any linked carryover or deferred copies. */
function setLinkedPlannerTaskField(state, date, id, field, value, matchesTask = null) {
  const lists = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks));
  const related = linkedPlannerTaskKeys(plannerTaskLinkIndex(lists), date, id);
  let next = state;
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    let changed = false;
    const updated = tasks.map((task) => {
      if (!task || (task[field] ?? null) === value || !related.has(plannerTaskKey(day, task.id))) return task;
      if (matchesTask && !matchesTask(task)) return task;
      changed = true;
      return { ...task, [field]: value };
    });
    if (!changed) continue;
    if (next === state) next = { ...state };
    next[key] = updated;
  }
  return next;
}

/** Saves the main task edit across linked copies while leaving its children independent. */
function editPlannerMainTask(state, date, id, title, priority) {
  const parent = (state['tasks-' + date] || []).find((task) => String(task.id) === String(id));
  if (!parent?.isMainTask || !title.trim() || (priority !== '' && !Object.hasOwn(priOrder, priority))) return state;
  const next = parent.text === title ? state : renamePlannerTask(state, date, id, title);
  return setLinkedPlannerTaskField(next, date, id, 'priority', priority || null,
    (task) => task.isMainTask && task.taskGroupId === parent.taskGroupId);
}

/** Saves a deadline without changing the task's planned date or any group member. */
function setPlannerTaskDueDate(state, date, id, value) {
  if (value !== '' && !isPlannerDate(value)) return state;
  return setLinkedPlannerTaskField(state, date, id, 'dueDate', value || null);
}

/** Stores the normalized web address, or clears the link when the editor is emptied. */
function setPlannerTaskWebUrl(state, date, id, value) {
  const address = plannerTaskWebUrl(value);
  if (value !== '' && !address) return state;
  return setLinkedPlannerTaskField(state, date, id, 'webUrl', address);
}

/** Resolves a schedule block to its task, including blocks scheduled on a different date. */
function scheduledTaskDate(state, date, id) {
  const hasTask = (tasks) => Array.isArray(tasks) && tasks.some((task) => String(task?.id) === String(id));
  if (hasTask(state['tasks-' + date])) return date;
  const candidates = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && hasTask(tasks));
  return candidates.length === 1 ? candidates[0][0].slice(6) : null;
}

/** Expose group headers to scheduling only when they contain work active on the selected day. */
function scheduleBlockTaskOptions(state, date, today) {
  const tasks = plannerTasksForDate(state,date);
  const done = new Set((state['done-'+date]||[]).map(String));
  const deferred = state['deferred-'+date]||{};
  const active = tasks.filter(task=>!task.isMainTask && !task.subtaskMovedTo && !task.backlogArchived &&
    !done.has(String(task.id)) && !Object.hasOwn(deferred,task.id));
  const activeById = new Map(active.filter(task=>task.subtaskId).map(task=>[task.subtaskId,task]));
  const groups = plannerTaskGroupsForDate(state,date,today);
  const complete = new Set(groups.flatMap(group=>group.completedSubtaskIds));
  const parents = groups.filter(group=>!group.members.length || group.members.some(m=>todoGroupMemberView(m,activeById)==='active')).map(group=>group.parent);
  return [...parents,...active.filter(task=>!complete.has(task.subtaskId))];
}

/** Current dated work, deduplicated by stable task identity. Selected date wins. */
function crossDateScheduleTaskOptions(state,date,today) {
  const dates=[date,...Object.keys(state).filter(k=>k.startsWith('tasks-')&&isPlannerDate(k.slice(6)))
    .map(k=>k.slice(6)).filter(d=>d!==date&&d>=today).sort()];
  const lists=Object.entries(state).filter(([k,v])=>k.startsWith('tasks-')&&Array.isArray(v));
  const links=plannerTaskLinkIndex(lists), completed=new Set(), seen=new Set(), result=[];
  for(const [k,tasks] of lists) {
    const day=k.slice(6), done=new Set((state['done-'+day]||[]).map(String));
    for(const task of tasks)if(done.has(String(task.id)))for(const id of plannerIdentityKeys(links,day,task))completed.add(id);
  }
  for(const day of dates){
    for(const task of scheduleBlockTaskOptions(state,day,today)){
      const source=scheduledTaskDate(state,day,task.id);
      if(!source||scheduledTaskDate(state,date,task.id)!==source)continue;
      const keys=task.isMainTask?new Set(['group:'+task.taskGroupId]):plannerIdentityKeys(links,source,task);
      if([...keys].some(k=>seen.has(k)||completed.has(k)))continue;
      for(const k of keys)seen.add(k);
      result.push({...task,scheduleSourceDate:source,scheduleOptionDate:day});
    }
  }
  return result;
}

/** Add a linked task to each requested slot without replacing any existing blocks. */
function addLinkedTaskSchedule(state,sourceDate,id,targetDate,start,end,options,today) {
  const task=crossDateScheduleTaskOptions(state,sourceDate,today).find(t=>String(t.id)===String(id)&&t.scheduleSourceDate===sourceDate);
  if(!task||!isPlannerDate(targetDate)||scheduledTaskDate(state,targetDate,id)!==sourceDate)return state;
  const si=ALL_TIME_SLOTS.indexOf(start),ei=ALL_TIME_SLOTS.indexOf(end);
  if(si<0||ei<=si)return state;
  const key='time-'+targetDate,blocks=state[key]||{},next={...blocks};
  const block={text:task.text,itemId:task.id,...options};
  let changed=false;
  for(let i=si;i<ei;i++){
    const slot=ALL_TIME_SLOTS[i],items=slotArr(blocks[slot]);
    if(items.some(x=>String(x.itemId)===String(id)))return state;
    next[slot]=[...items,block];changed=true;
  }
  return changed?{...state,[key]:next}:state;
}

/** Reads the selected date's task list, including older planner sessions. */
function plannerTasksForDate(state, date) {
  return state['tasks-' + date] || [
    ...(state['brain-' + date] || []).map((task) => ({ ...task, source: 'brain' })),
    ...(state['capture-' + date] || []).map((task) => ({ ...task, source: 'capture' })),
  ];
}

/** Canonical master headers, including those stored on a date earlier than their children. */
function plannerMasterHeaders(state, excludedDate = null) {
  const headers = new Map();
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    if (day === excludedDate) continue;
    for (const task of tasks) {
      if (!task.isMainTask || !task.taskGroupId) continue;
      const previous = headers.get(task.taskGroupId);
      if (!previous || day < previous.day) headers.set(task.taskGroupId, { day, item: task });
    }
  }
  return headers;
}

/** A valid historical grouping link is not the same as an ordinary standalone task. */
function plannerMissingMasterLink(item, visibleGroupIds) {
  return !item.isMainTask && !!item.taskGroupId && !!item.subtaskId && !visibleGroupIds.has(item.taskGroupId);
}

/** Plan without mutation: only exact group identities may recover a historical master. */
function plannerHistoryCopyPlan(state, summary, selectedDate) {
  const sourceDate = summary.dateKey;
  const snap = summary.snapshot;
  const done = new Set((snap?.done || []).map(String));
  const sourceTasks = snap?.tasks || [];
  const items = snap ? sourceTasks.filter(task => !task.isMainTask && !done.has(String(task.id)) &&
    !task.subtaskMovedTo && !task.backlogArchived) : summary.undone || [];
  const current = plannerTasksForDate(state, selectedDate);
  const existing = new Set(current.map(task => task.historyCopyKey).filter(Boolean));
  const groups = new Map(current.filter(task => task.isMainTask && task.taskGroupId && task.historyCopyGroup)
    .map(task => [task.historyCopyGroup, task.taskGroupId]));
  const savedHeaders = new Map(sourceTasks.filter(task => task.isMainTask && task.taskGroupId)
    .map(task => [task.taskGroupId, task]));
  const liveHeaders = plannerMasterHeaders(state);
  const entries = [], missing = new Set();
  items.forEach((item, index) => {
    const identity = 'history:' + sourceDate + ':' + String(item.id ?? index) + ':' + selectedDate;
    if (existing.has(identity)) return;
    existing.add(identity);
    const groupKey = item.taskGroupId && item.subtaskId
      ? 'history-group:' + sourceDate + ':' + String(item.taskGroupId) + ':' + selectedDate : null;
    const heading = groupKey && (savedHeaders.get(item.taskGroupId) || liveHeaders.get(item.taskGroupId)?.item);
    if (groupKey && !groups.has(groupKey) && !heading) missing.add(item.taskGroupId);
    entries.push({ item, identity, groupKey, heading });
  });
  return { current, groups, entries, missing };
}

/** Preserve cross-date master/member identities during an original-day restore.
 * Conflicting identities are deliberately blocked rather than guessed or overwritten.
 */
function plannerHistoryRestorePlan(state, summary) {
  const date = summary.dateKey;
  const saved = summary.snapshot?.tasks;
  if (!Array.isArray(saved)) return { tasks: null, preservedParents: [], preservedMembers: 0, conflicts: [] };
  const current = state['tasks-' + date] || [];
  const currentById = new Map(current.map(task => [String(task.id), task]));
  const outsideHeaders = plannerMasterHeaders(state, date);
  const liveHeaders = plannerMasterHeaders(state);
  const requiredGroups = new Set();
  const outsideMembers = new Set();
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || key === 'tasks-' + date || !Array.isArray(tasks)) continue;
    for (const task of tasks) {
      if (!task.isMainTask && task.taskGroupId && task.subtaskId) {
        requiredGroups.add(task.taskGroupId);
        outsideMembers.add(JSON.stringify([task.taskGroupId, task.subtaskId]));
      }
    }
  }
  const conflicts = [], preservedParents = [];
  let preservedMembers = 0;
  let tasks = saved.map(task => {
    const live = currentById.get(String(task.id));
    if (!live || live.isMainTask || !live.taskGroupId || !live.subtaskId || !outsideMembers.has(JSON.stringify([live.taskGroupId, live.subtaskId]))) return task;
    if (task.taskGroupId === live.taskGroupId && task.subtaskId === live.subtaskId && !task.isMainTask) return task;
    if (task.isMainTask || task.taskGroupId || task.subtaskId) {
      conflicts.push('member:' + String(task.id));
      return task;
    }
    preservedMembers++;
    return { ...task, taskGroupId: live.taskGroupId, subtaskId: live.subtaskId };
  });
  const restoredHeaders = new Set(tasks.filter(task => task.isMainTask && task.taskGroupId).map(task => task.taskGroupId));
  for (const task of tasks) {
    if (!task.isMainTask && task.taskGroupId && task.subtaskId) requiredGroups.add(task.taskGroupId);
  }
  for (const groupId of requiredGroups) {
    if (restoredHeaders.has(groupId) || outsideHeaders.has(groupId)) continue;
    const header = liveHeaders.get(groupId);
    if (!header || header.day !== date) {
      // Existing orphans on other days are not repaired by an unrelated restore. However,
      // do not introduce a missing-master member from a saved snapshot without a known parent.
      if (tasks.some(task => !task.isMainTask && task.taskGroupId === groupId && task.subtaskId)) {
        conflicts.push('missing:' + String(groupId));
      }
      continue;
    }
    const parent = header.item;
    const matches = tasks.filter(task => String(task.id) === String(parent.id));
    if (matches.length > 1 || matches.some(task => task.isMainTask || task.taskGroupId || task.subtaskId)) {
      conflicts.push('master:' + String(groupId));
      continue;
    }
    // The same ID can be an ordinary task in a snapshot taken before it became a master.
    // Preserve its current header rather than create a second conflicting row.
    tasks = matches.length ? tasks.map(task => String(task.id) === String(parent.id) ? parent : task)
      : [...tasks, parent];
    preservedParents.push(String(parent.id));
    restoredHeaders.add(groupId);
  }
  return { tasks, preservedParents, preservedMembers, conflicts };
}

/** Restore a saved day in place or make explicit independent copies of its unfinished work. */
function historyLinkReview(state,summary,selectedDate,mode) {
  const plan=mode==='copy'?plannerHistoryCopyPlan(state,summary,selectedDate):plannerHistoryRestorePlan(state,summary);
  const conflicts=mode==='copy'?[...plan.missing].map(id=>'missing:'+id):plan.conflicts;
  const saved=summary.snapshot?.tasks||summary.undone||[];
  const affected=[];
  for(const conflict of conflicts){
    const i=conflict.indexOf(':'),kind=conflict.slice(0,i),id=conflict.slice(i+1);
    const matching=t=>kind==='member'?String(t.id)===id:String(t.taskGroupId)===id;
    for(const t of saved.filter(matching))affected.push({date:summary.dateKey,id:t.id,title:t.text||'Untitled task',saved:true,conflict});
    for(const [key,tasks] of Object.entries(state)){
      if(!key.startsWith('tasks-')||!Array.isArray(tasks))continue;
      for(const t of tasks.filter(matching))affected.push({date:key.slice(6),id:t.id,title:t.text||'Untitled task',saved:false,conflict});
    }
  }
  return {conflicts,affected,signature:JSON.stringify([conflicts,affected])};
}
function restorePlannerHistory(state, summary, selectedDate, mode, approvedMissing = null) {
  const sourceDate=summary?.dateKey;
  if(!isPlannerDate(sourceDate)||!isPlannerDate(selectedDate))return state;
  const snap=summary.snapshot;
  if(mode==='restore'){
    const plan = plannerHistoryRestorePlan(state, summary);
    if (!plan.tasks || plan.conflicts.length) return state;
    const next={...state,['tasks-'+sourceDate]:plan.tasks};
    for(const [field,key] of [['done','done'],['timeBlocks','time'],['deferred','deferred'],['notes','notes'],['timerLogs','timerLogs'],['dismissed','dismissed']]){
      if(Object.hasOwn(snap,field)&&snap[field]!=null)next[key+'-'+sourceDate]=snap[field];
    }
    // A retained master must not inherit old ordinary-task completion or deferral markers.
    if (plan.preservedParents.length) {
      const ids = new Set(plan.preservedParents);
      for (const prefix of ['done-', 'dismissed-']) {
        const key = prefix + sourceDate;
        if (Array.isArray(next[key])) next[key] = next[key].filter(id => !ids.has(String(id)));
      }
      const queue = 'deferred-' + sourceDate;
      if (isRecord(next[queue])) next[queue] = Object.fromEntries(Object.entries(next[queue]).filter(([id]) => !ids.has(id)));
    }
    if(snap.timerValues){
      for(const [key,ms] of Object.entries(snap.timerValues)){
        next[key+'Ms-'+sourceDate]=ms;next[key+'Run-'+sourceDate]=false;
        next[key+'Start-'+sourceDate]=null;next[key+'Anchor-'+sourceDate]=null;
      }
    }
    return next;
  }
  if(mode!=='copy')return state;
  const {current, groups, entries, missing} = plannerHistoryCopyPlan(state, summary, selectedDate);
  // Only an explicitly reviewed list of missing groups may yield independent copies.
  if (missing.size && (!Array.isArray(approvedMissing)||JSON.stringify([...missing].sort())!==JSON.stringify([...approvedMissing].sort()))) return state;
  const result=[];
  for (const {item, identity, groupKey, heading} of entries) {
    const {id,taskGroupId,subtaskId,isMainTask,subtaskMovedTo,completedOn,carrySrcId,carrySrcDate,deferSrcId,deferSrcDate,routineId,routineDate,routineRole,projectId,projectBucketId,projectItemId,projectMilestoneId,meetingId,meetingActionId,backlogArchived,tourId,tourRole,tourDate,...details}=item;
    const copy={...details,id:nid(),historyCopyKey:identity,source:'capture',carried:false};
    const origin=todoOriginReference(item);
    if (origin) copy.todoOrigin=origin;
    if (groupKey && !missing.has(taskGroupId)) {
      if (!groups.has(groupKey)) {
        const group=nid();groups.set(groupKey,group);
        result.push({id:nid(),text:heading.text,priority:heading.priority||null,notes:heading.notes,taskGroupId:group,isMainTask:true,historyCopyGroup:groupKey,source:'capture',todoOrigin:todoOriginReference(heading)||undefined});
      }
      copy.taskGroupId=groups.get(groupKey);copy.subtaskId=nid();
    }
    result.push(copy);
  }
  return result.length?{...state,['tasks-'+selectedDate]:[...current,...result]}:state;
}
function plannerDaySnapshot(state,date,now=Date.now()){
  const timerValues={};
  for(const key of Object.keys(state)){
    const suffix=['Ms-','Run-'].find(part=>key.endsWith(part+date));
    if(!suffix)continue;
    const name=key.slice(0,-(suffix.length+date.length));
    if(/^[A-Za-z0-9_-]+$/.test(name))timerValues[name]=plannerTimerElapsed(state,date,name,now);
  }
  return {timerValues, tasks:plannerTasksForDate(state,date),done:state['done-'+date]||[],timeBlocks:state['time-'+date]||{},
    deferred:state['deferred-'+date]||{},notes:state['notes-'+date]||[],timerLogs:state['timerLogs-'+date]||[],dismissed:state['dismissed-'+date]||[] };
}

/** Main tasks are group headers and do not add to the To-Do task total. */
function plannerWorkItems(tasks) {
  return tasks.filter((task) => !task.isMainTask);
}

function recentPlannerTaskCounts(state, today) {
  const history = [...new Set(Object.keys(state)
    .filter((key) => /^(tasks|brain|capture)-/.test(key))
    .map((key) => key.slice(key.indexOf('-') + 1))
    .filter((date) => date < today && isPlannerDate(date)))].sort().reverse().slice(0, 13);
  return [today, ...history].map((date) => ({
    date, count: plannerWorkItems(plannerTasksForDate(state, date)).length,
  }));
}

/** Renames tasks and linked schedule entries together, preserving dates, IDs, and task details. */
function renamePlannerTask(state, date, id, newTitle) {
  const title = newTitle.trim();
  if (!title) return state;
  const lists = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks));
  const related = linkedPlannerTaskKeys(plannerTaskLinkIndex(lists), date, id);
  const taskDates = new Map();
  let next = state;
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    let changed = false;
    const updated = tasks.map((task) => {
      if (!task || !isTaskId(task.id)) return task;
      const taskId = String(task.id);
      taskDates.set(taskId, taskDates.has(taskId) ? null : day);
      if (!related.has(plannerTaskKey(day, taskId)) || task.text === title) return task;
      changed = true;
      return { ...task, text: title };
    });
    if (!changed) continue;
    if (next === state) next = { ...state };
    next[key] = updated;
  }
  for (const [key, slots] of Object.entries(state)) {
    if (!key.startsWith('time-') || !isRecord(slots)) continue;
    const day = key.slice(5);
    let changedSlots = null;
    for (const [slot, contents] of Object.entries(slots)) {
      let changed = false;
      const updated = slotArr(contents).map((item) => {
        if (!isTaskId(item.itemId) || item.text === title) return item;
        const taskDay = taskDates.get(String(item.itemId));
        if (
          !related.has(plannerTaskKey(day, item.itemId)) &&
          !(taskDay && related.has(plannerTaskKey(taskDay, item.itemId)))
        ) return item;
        changed = true;
        return { ...item, text: title };
      });
      if (changed) {
        changedSlots ??= { ...slots };
        changedSlots[slot] = updated;
      }
    }
    if (!changedSlots) continue;
    if (next === state) next = { ...state };
    next[key] = changedSlots;
  }
  return next;
}

/** Formats the countdown's start time once, without changing the saved title. */
