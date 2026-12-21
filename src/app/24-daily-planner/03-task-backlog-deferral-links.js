function latestTaskDayBefore(state, date) {
  return Object.keys(state)
    .filter((key) => key.startsWith('tasks-') && Array.isArray(state[key]) && state[key].some((task) => !task.isMainTask))
    .map((key) => key.slice(6))
    .filter((day) => day < date)
    .sort()
    .at(-1);
}

/** Both carry-forward paths skip completed tasks and tasks deferred to a separate date. */
function unfinishedCarrySources(state, date) {
  const done = new Set((state['done-' + date] || []).map(String));
  const deferred = state['deferred-' + date] || {};
  return (state['tasks-' + date] || []).filter(
    (task) => !task.isMainTask && !task.subtaskMovedTo && !task.backlogArchived && !done.has(String(task.id)) && !Object.hasOwn(deferred, task.id)
  );
}

/** Applies a batch to tasks that are still open on the selected day. */
function deferOpenTasks(state, date, ids, targetDate, today) {
  if (!isPlannerDate(targetDate) || targetDate <= date || targetDate < today) return state;
  const key = 'deferred-' + date;
  const deferred = state[key] || {};
  const done = new Set((state['done-' + date] || []).map(String));
  const selected = new Set(ids.map(String));
  const additions = (state['tasks-' + date] || [])
    .filter((task) => !task.isMainTask && !task.subtaskMovedTo)
    .map(({ id }) => String(id))
    .filter((id) => selected.has(id) && !done.has(id) && !Object.hasOwn(deferred, id));
  if (!additions.length) return state;
  return { ...state, [key]: { ...deferred, ...Object.fromEntries(additions.map((id) => [id, targetDate])) } };
}

const plannerTaskKey = (date, id) => date + ':' + String(id);

/** Clears erroneous deferrals of today's one-time tour tasks to their own date. */
function restoreSameDayTourTasks(state, tours, today) {
  const key = 'deferred-' + today;
  const deferred = state[key];
  if (!deferred) return state;
  const tourDayIds = new Set(tours.filter((tour) => !tour.archived && tour.date === today && Array.isArray(tour.taskIds))
    .map((tour) => tour.taskIds.at(-1)).filter(isTaskId).map(String));
  const tasks = state['tasks-' + today] || [];
  const selfDeferred = new Set(tasks.filter((task) =>
    tourDayIds.has(String(task.id)) && deferred[task.id] === today
  ).map((task) => String(task.id)));
  if (!selfDeferred.size) return state;
  return { ...state, [key]: Object.fromEntries(Object.entries(deferred).filter(([id]) => !selfDeferred.has(id))) };
}

/** Uses stable dated links (or a grouped member ID), never a task title, to locate related copies. */
function plannerIdentityKeys(linked, day, task) {
  if (task.subtaskId) return new Set(['subtask:' + task.subtaskId]);
  return linkedPlannerTaskKeys(linked, day, task.id);
}
function plannerTaskIdentitySet(linked, day, tasks) {
  const ids = new Set();
  for (const task of tasks) for (const id of plannerIdentityKeys(linked, day, task)) ids.add(id);
  return ids;
}
function hasPlannerIdentity(linked, day, task, identities) {
  return [...plannerIdentityKeys(linked, day, task)].some((id) => identities.has(id));
}

/** Durable, read-only backlog index across dates; never silently revive old or orphaned work. */
function plannerOpenBacklog(state, today) {
  const lists = Object.entries(state).filter(([key, tasks]) => /^tasks-\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(tasks));
  const linked = plannerTaskLinkIndex(lists);
  const all = [], complete = new Set(), rejected = new Set();
  const headers = new Map();
  for (const [key, value] of Object.entries(state)) if (key.startsWith('rejectedCarries-') && Array.isArray(value)) value.forEach(id => rejected.add(String(id)));
  for (const [key, tasks] of lists) {
    const day = key.slice(6), done = new Set((state['done-'+day] || []).map(String));
    for (const item of tasks) {
      if (!isTaskId(item.id)) continue;
      if (item.isMainTask) { if (item.taskGroupId) headers.set(item.taskGroupId,item.text); continue; }
      if (done.has(String(item.id))) for (const id of plannerIdentityKeys(linked,day,item)) complete.add(id);
      else if (typeof item.text==='string' && item.text.trim()) all.push({day,item,target:state['deferred-'+day]?.[item.id] || item.subtaskMovedTo || null});
    }
  }
  // Any live occurrence on or after today wins over prior copies.
  const current = new Set();
  for (const {day,item,target} of all) if ((!item.subtaskMovedTo && day>=today && !target) || (isPlannerDate(target)&&target>=today && !item.backlogArchived)) {
    for (const id of plannerIdentityKeys(linked,day,item)) current.add(id);
  }
  const seen = new Set(), backlog = [];
  all.sort((a,b)=>Number(Boolean(a.item.subtaskMovedTo))-Number(Boolean(b.item.subtaskMovedTo))||b.day.localeCompare(a.day));
  for (const row of all) {
    const {day,item,target}=row;
    if (day>=today || (isPlannerDate(target)&&target>today)) continue;
    const identities = plannerIdentityKeys(linked,day,item);
    if ([...identities].some(id=>seen.has(id)||complete.has(id)||current.has(id)) ||
      [...linkedPlannerTaskKeys(linked,day,item.id)].some(id=>rejected.has(id.slice(11)))) continue;
    for (const id of identities)seen.add(id);
    backlog.push({...row,parent:headers.get(item.taskGroupId),archived:item.backlogArchived===true});
  }
  return backlog.sort((a,b)=>a.day.localeCompare(b.day)||a.item.text.localeCompare(b.item.text));
}

function setBacklogArchived(state, day, id, archived) {
  const source = plannerTasksForDate(state,day).find(task=>String(task.id)===String(id));
  if (!source) return state;
  const lists=Object.entries(state).filter(([key,tasks])=>key.startsWith('tasks-')&&Array.isArray(tasks));
  const links=plannerTaskLinkIndex(lists);
  const related=plannerIdentityKeys(links,day,source);
  let next=state;
  for (const [key,tasks] of lists) {
    const date=key.slice(6),done=new Set((state['done-'+date]||[]).map(String));
    let changed=false;
    const updated=tasks.map(task=>{
      if(done.has(String(task.id))||task.isMainTask||!hasPlannerIdentity(links,date,task,related)||Boolean(task.backlogArchived)===Boolean(archived))return task;
      changed=true;return {...task,backlogArchived:Boolean(archived)};
    });
    if(changed){if(next===state)next={...state};next[key]=updated;}
  }
  return next;
}
/** Deliberate bring-back creates a single linked active copy, retaining history and all task fields. */
function restorePlannerBacklogTask(state, today, sourceDate, sourceId) {
  const row=plannerOpenBacklog(state,today).find(record=>record.day===sourceDate&&String(record.item.id)===String(sourceId));
  if(!row)return state;
  const {subtaskMovedTo,backlogArchived,...task}=row.item;
  let next=setBacklogArchived(state,sourceDate,sourceId,false);
  const linked=plannerTaskLinkIndex(Object.entries(next).filter(([key,tasks])=>key.startsWith('tasks-')&&Array.isArray(tasks)));
  const ids=plannerIdentityKeys(linked,sourceDate,row.item);
  const output={...next};
  for(const [key,tasks] of Object.entries(next)){
    if(!key.startsWith('tasks-')||!Array.isArray(tasks))continue;
    const day=key.slice(6),deferred={...(next['deferred-'+day]||{})};
    let changed=false,defChanged=false;
    const updated=tasks.map(item=>{
      if(day>=today||item.isMainTask||!hasPlannerIdentity(linked,day,item,ids))return item;
      if(Object.hasOwn(deferred,item.id)){delete deferred[item.id];defChanged=true;}
      if(item.subtaskMovedTo===today)return item;
      changed=true;return {...item,subtaskMovedTo:today};
    });
    if(changed)output[key]=updated;
    if(defChanged)output['deferred-'+day]=deferred;
  }
  output['tasks-'+today]=[...plannerTasksForDate(output,today),{...task,id:nid(),deferSrcId:String(sourceId),deferSrcDate:sourceDate,carried:true,source:'brain'}];
  return output;
}

/** Appends missing linked open tasks, keeping existing copies, edits, and rejection history. */
function carryOpenPlannerTasks(state, date, maxDays = 7) {
  const existing = state['tasks-' + date] || [];
  const sourceDate = latestTaskDayBefore(state, date);
  if (!sourceDate) return state;
  const linked = plannerTaskLinkIndex(Object.entries(state).filter(([key, tasks]) =>
    key.startsWith('tasks-') && Array.isArray(tasks)));
  const identities = plannerTaskIdentitySet(linked, date, existing);
  const rejected = new Set((state['rejectedCarries-' + date] || []).map(String));
  const todayMs = new Date(date + 'T12:00:00').getTime();
  const toAdd = [];
  for (const task of unfinishedCarrySources(state, sourceDate)) {
    if (rejected.has(String(task.id)) || hasPlannerIdentity(linked, sourceDate, task, identities)) continue;
    const age = Math.floor((todayMs - new Date((task.carrySrcDate || sourceDate) + 'T12:00:00').getTime()) / 86400000);
    if (age > maxDays) continue;
    for (const id of plannerIdentityKeys(linked, sourceDate, task)) identities.add(id);
    toAdd.push({ ...task, id: nid(), carrySrcId: String(task.id), carrySrcDate: sourceDate, carried: true, source: 'brain' });
  }
  return toAdd.length ? { ...state, ['tasks-' + date]: [...existing, ...toAdd] } : state;
}

/** Opens dated deferrals, including an explicit queue with a stale moved marker. */
function resolveTaskDeferrals(state, date, today) {
  const cutoff = new Date(today + 'T12:00:00');
  cutoff.setDate(cutoff.getDate() - 30);
  const oldestStandaloneDate = localISO(cutoff);
  const destinationKey = 'tasks-' + date;
  const destination = state[destinationKey] || [];
  const linked = plannerTaskLinkIndex(Object.entries(state).filter(([key, tasks]) =>
    key.startsWith('tasks-') && Array.isArray(tasks)));
  const targetIdentities = plannerTaskIdentitySet(linked, date, destination.filter((task) => !task.subtaskMovedTo));
  const completed = new Set();
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const day = key.slice(6);
    const done = new Set((state['done-' + day] || []).map(String));
    for (const task of tasks) if (done.has(String(task.id))) {
      for (const id of plannerIdentityKeys(linked, day, task)) completed.add(id);
    }
  }
  const arrivals = [];
  let next = state;
  for (const [key, deferred] of Object.entries(state)) {
    if (!key.startsWith('deferred-') || !isRecord(deferred)) continue;
    const sourceDate = key.slice(9);
    const sourceKey = 'tasks-' + sourceDate;
    const sourceTasks = state[sourceKey] || [];
    const done = new Set((state['done-' + sourceDate] || []).map(String));
    const moved = new Set();
    const restoredHere = new Set();
    for (const [id, targetDate] of Object.entries(deferred)) {
      if (!isPlannerDate(targetDate) || done.has(id)) continue;
      if (targetDate !== date && !(date === today && targetDate < today)) continue;
      const task = sourceTasks.find((item) => String(item.id) === id);
      if (!task || task.isMainTask || task.backlogArchived || (task.subtaskMovedTo && task.subtaskMovedTo !== targetDate)) continue;
      if (!task.subtaskId && targetDate < oldestStandaloneDate) continue;
      // Do not reopen a previously completed grouped member or a completed linked task.
      if (hasPlannerIdentity(linked, sourceDate, task, completed)) continue;
      if (sourceDate === date) {
        // A stale same-day explicit queue is restored in place, including its original ID.
        restoredHere.add(id);
        for (const identity of plannerIdentityKeys(linked, sourceDate, task)) targetIdentities.add(identity);
        continue;
      }
      if (!hasPlannerIdentity(linked, sourceDate, task, targetIdentities)) {
        const { subtaskMovedTo, ...restored } = task;
        arrivals.push({ ...restored, id: nid(), deferSrcId: id, deferSrcDate: sourceDate, carried: true, source: 'brain' });
        for (const identity of plannerIdentityKeys(linked, sourceDate, task)) targetIdentities.add(identity);
      }
      // A definite linked destination already present also settles a stale explicit queue.
      moved.add(id);
    }
    if (!moved.size && !restoredHere.size) continue;
    if (next === state) next = { ...state };
    next[key] = Object.fromEntries(Object.entries(deferred).filter(([id]) => !moved.has(id) && !restoredHere.has(id)));
    next[sourceKey] = sourceTasks.map((task) => {
      if (restoredHere.has(String(task.id))) {
        const { subtaskMovedTo, ...restored } = task;
        return restored;
      }
      return moved.has(String(task.id)) ? { ...task, subtaskMovedTo: date } : task;
    });
  }
  if (arrivals.length) {
    if (next === state) next = { ...state };
    next[destinationKey] = [...(next[destinationKey] || []), ...arrivals];
  }
  return next;
}

/** Recovers the source's deferred status from a linked copy saved by an earlier release. */
function repairMovedDeferrals(state) {
  const taskLists = Object.entries(state).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks));
  const movedTo = new Map();
  for (const [key, tasks] of taskLists) {
    const date = key.slice(6);
    if (!isPlannerDate(date)) continue;
    for (const task of tasks) {
      const sourceDate = task.deferSrcDate;
      if (sourceDate === date || task.subtaskMovedTo === sourceDate || !isPlannerDate(sourceDate) || !isTaskId(task.deferSrcId)) continue;
      const source = plannerTaskKey(sourceDate, task.deferSrcId);
      if (!movedTo.has(source) || date < movedTo.get(source)) movedTo.set(source, date);
    }
  }
  if (!movedTo.size) return state;
  let next = state;
  for (const [key, tasks] of taskLists) {
    const date = key.slice(6);
    const done = new Set((state['done-' + date] || []).map(String));
    const deferred = state['deferred-' + date] || {};
    let changed = false;
    const repaired = tasks.map((task) => {
      const id = String(task.id);
      const destination = movedTo.get(plannerTaskKey(date, id));
      if (!destination || task.isMainTask || task.subtaskMovedTo || done.has(id) || Object.hasOwn(deferred, id)) return task;
      changed = true;
      return { ...task, subtaskMovedTo: destination };
    });
    if (!changed) continue;
    if (next === state) next = { ...state };
    next[key] = repaired;
  }
  return next;
}

/** Returns the recorded source identities for carryovers and deferred copies. */
function plannerTaskSources(task, date) {
  return [
    [task.carrySrcDate, task.carrySrcId],
    [task.deferSrcDate, task.deferSrcId],
  ]
    .filter(([sourceDate, sourceId]) =>
      typeof sourceDate === 'string' && sourceDate !== date && isTaskId(sourceId)
    )
    .map(([sourceDate, sourceId]) => plannerTaskKey(sourceDate, sourceId));
}

/** Finds distinct active copies whose dated source links lead to one common original task. */
function plannerCarryForwardCopies(state, date, activeTasks) {
  if (activeTasks.length < 2) return [];
  const earlierSources = (task, day) => task ? plannerTaskSources(task, day).filter((source) => {
    const sourceDate = source.slice(0, 10);
    return source[10] === ':' && isPlannerDate(sourceDate) && sourceDate < day;
  }) : [];
  const tasksByDay = new Map();
  const readSource = (source, day) => {
    if (!tasksByDay.has(day)) {
      const tasks = state['tasks-' + day];
      tasksByDay.set(day, new Map(Array.isArray(tasks) ? tasks.map((task) => [String(task.id), task]) : []));
    }
    return tasksByDay.get(day).get(source.slice(11));
  };
  const copiesBySource = new Map();
  for (const task of activeTasks) {
    if (!isTaskId(task.id)) continue;
    const parents = earlierSources(task, date);
    if (!parents.length) continue;
    const visited = new Set(parents);
    const originals = new Set();
    for (const identity of visited) {
      const day = identity.slice(0, 10);
      const sources = earlierSources(readSource(identity, day), day);
      if (sources.length) {
        for (const source of sources) visited.add(source);
      } else {
        originals.add(identity);
      }
    }
    // Multiple unrelated roots provide too little evidence to flag this row.
    if (originals.size !== 1) continue;
    const [source] = originals;
    if (!copiesBySource.has(source)) copiesBySource.set(source, new Map());
    copiesBySource.get(source).set(String(task.id), {
      task, sourceDates: [...new Set(parents.map((parent) => parent.slice(0, 10)))].sort(),
    });
  }
  return [...copiesBySource].filter(([, copies]) => copies.size > 1).map(([source, copies]) => ({
    source, sourceDate: source.slice(0, 10), copies: [...copies.values()],
  }));
}

/** Task identity is resolved through plannerIdentityKeys and the saved link index. */

/** Removes open descendants by source date and ID, leaving completed records and the schedule intact. */
function removeCompletedCarryovers(state) {
  const copies = new Map();
  const settled = new Set();
  for (const [key, records] of Object.entries(state)) {
    if (!Array.isArray(records)) continue;
    if (key.startsWith('done-')) {
      for (const id of records) settled.add(plannerTaskKey(key.slice(5), id));
    }
    if (!key.startsWith('tasks-')) continue;
    const date = key.slice(6);
    for (const task of records) {
      if (!task || !isTaskId(task.id)) continue;
      const copy = { date, id: String(task.id) };
      for (const source of plannerTaskSources(task, date)) {
        if (!copies.has(source)) copies.set(source, []);
        copies.get(source).push(copy);
      }
    }
  }
  const removed = new Map();
  // Visit newly settled IDs too, following chains across days and avoiding cycles in imported data.
  for (const key of settled) {
    for (const { date, id } of copies.get(key) || []) {
      const descendant = plannerTaskKey(date, id);
      if (settled.has(descendant)) continue;
      settled.add(descendant);
      if (!removed.has(date)) removed.set(date, new Set());
      removed.get(date).add(id);
    }
  }
  if (!removed.size) return state;
  const next = { ...state };
  for (const [date, ids] of removed) {
    next['tasks-' + date] = state['tasks-' + date].filter((task) => !ids.has(String(task?.id)));
    const deferred = 'deferred-' + date;
    if (state[deferred]) {
      next[deferred] = Object.fromEntries(Object.entries(state[deferred]).filter(([id]) => !ids.has(id)));
    }
    const dismissed = 'dismissed-' + date;
    if (state[dismissed]) next[dismissed] = state[dismissed].filter((id) => !ids.has(String(id)));
  }
  return next;
}

/** Indexes carryovers and deferred copies by source date and task ID. */
function plannerTaskLinkIndex(lists) {
  const linked = new Map();
  const connect = (from, to) => {
    if (!linked.has(from)) linked.set(from, []);
    linked.get(from).push(to);
  };
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    for (const task of tasks) {
      if (!task || !isTaskId(task.id)) continue;
      const identity = plannerTaskKey(day, task.id);
      for (const source of plannerTaskSources(task, day)) {
        connect(identity, source);
        connect(source, identity);
      }
    }
  }
  return linked;
}

/** Resolves the source, carryovers, and deferred copies of a task by date and ID. */
function linkedPlannerTaskKeys(linked, date, id) {
  const related = new Set([plannerTaskKey(date, id)]);
  for (const identity of related) {
    for (const neighbor of linked.get(identity) || []) related.add(neighbor);
  }
  return related;
}

/** Finds the live or completed task behind the ID saved on a department training record. */
function findDeptTrainingTask(state, id) {
  if (!isTaskId(id)) return null;
  const lists = Object.entries(state).filter(([key, tasks]) =>
    key.startsWith('tasks-') && isPlannerDate(key.slice(6)) && Array.isArray(tasks));
  const links = plannerTaskLinkIndex(lists);
  const origins = new Set([...links.keys()].filter((identity) => identity.slice(11) === String(id)));
  for (const [key, tasks] of lists) {
    if (tasks.some((task) => String(task?.id) === String(id))) origins.add(plannerTaskKey(key.slice(6), id));
  }
  if (!origins.size) return null;
  const [origin] = origins;
  const related = linkedPlannerTaskKeys(links, origin.slice(0, 10), id);
  if ([...origins].some((identity) => !related.has(identity))) return { conflict: true };

  const rows = [];
  const seen = new Set();
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    const done = new Set((state['done-' + day] || []).map(String));
    for (const task of tasks) {
      const identity = task && plannerTaskKey(day, task.id);
      if (!related.has(identity)) continue;
      if (seen.has(identity)) return { conflict: true };
      seen.add(identity);
      const deferredTo = state['deferred-' + day]?.[task.id];
      rows.push({ day, task, date: isPlannerDate(deferredTo) ? deferredTo : day, completed: done.has(String(task.id)) });
    }
  }
  rows.sort((a, b) => b.day.localeCompare(a.day));
  const current = rows.find((row) => row.completed) || rows.find(({ task }) => !task.subtaskMovedTo);
  return current ? { ...current, rows } : null;
}

/** Moves open training work using the planner's existing dated source and moved markers. */
function moveDeptTrainingTask(state, taskId, target, copyId) {
  if (!isPlannerDate(target)) return state;
  const current = findDeptTrainingTask(state, taskId);
  if (!current || current.conflict || current.completed || current.task.isMainTask || current.date === target) return state;
  const next = { ...state };
  for (const { day, task } of current.rows) {
    const deferredKey = 'deferred-' + day;
    if (Object.hasOwn(next[deferredKey] || {}, task.id)) {
      const deferred = { ...next[deferredKey] };
      delete deferred[task.id];
      next[deferredKey] = deferred;
    }
    if (task.subtaskMovedTo || (task === current.task && day === target)) continue;
    const key = 'tasks-' + day;
    next[key] = next[key].map((row) => row === task ? { ...row, subtaskMovedTo: target } : row);
  }
  if (target !== current.day) {
    const key = 'tasks-' + target;
    next[key] = [...plannerTasksForDate(next, target), {
      ...current.task, id: copyId, deferSrcDate: current.day, deferSrcId: String(current.task.id),
    }];
  }
  return next;
}

/** Resolves the latest copy and completion date of each subtask in a visible group. */
