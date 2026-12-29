function plannerShiftCountdown(endTime, nowMinutes) {
  const [h,m] = String(endTime||'').split(':').map(Number);
  const diff = Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(nowMinutes) ? h*60+m-nowMinutes : 0;
  const absolute = Math.abs(diff);
  return { text:(diff<0?'-':'')+String(Math.floor(absolute/60)).padStart(2,'0')+':'+String(absolute%60).padStart(2,'0'),
    urgent:diff<=30, overtime:diff<0 };
}

function isMeetingCountdownUrgent(minutes) {
  return Number.isFinite(minutes) && minutes >= 0 && minutes <= 5;
}

/** Converts a legacy typed time to the most plausible clock minute within its schedule context. */
function appointmentTimeOverride(displayName, slotMin) {
  const match = displayName.match(/^\(?(\d{1,2}):([0-5]\d)\s*(am|pm)?(?=\)|\s|$)/i);
  if (!match) return null;
  const hour = Number(match[1]), minute = Number(match[2]), period = match[3]?.toLowerCase();
  if (period) return hour >= 1 && hour <= 12 ? (hour % 12 + (period === 'pm' ? 12 : 0)) * 60 + minute : null;
  if (hour > 23) return null;
  if (hour === 0 || hour > 12) return hour * 60 + minute;
  const choices = [hour % 12 * 60 + minute, (hour % 12 + 12) * 60 + minute];
  return choices.sort((a, b) => Math.abs(a - slotMin) - Math.abs(b - slotMin))[0];
}

/** Preserve overlapping appointments, and coalesce consecutive slots using identity before time parsing. */
function buildAppointmentEvents(blocks, keywords) {
  const prefixes = keywords.map(k => ({ match: k.match.toLowerCase(), title: k.icon + ' ' + k.label, type: k.match }));
  const events = [], lastById = new Map();
  for (const slot of ALL_TIME_SLOTS) {
    const gridStart = slotToMin(slot);
    for (const item of slotArr(blocks?.[slot])) {
      const text = (typeof item === 'string' ? item : item?.text || '').trim();
      const prefix = prefixes.find(p => text.toLowerCase().startsWith(p.match));
      if (!prefix) continue;
      const displayName = text.slice(prefix.match.length).trim();
      const key = JSON.stringify([isTaskId(item?.itemId) ? String(item.itemId) : null, text]);
      const previous = lastById.get(key);
      if (previous && previous.gridEnd === gridStart) {
        if (previous.structuredStart == null && item?.eventStartMin != null) { previous.structuredStart = item.eventStartMin; previous.structuredEnd = item.eventEndMin; }
        previous.gridEnd = gridStart + 15;
        continue;
      }
      if (previous && previous.gridStart === gridStart) continue;
      const event = { ...prefix, fullText: text, displayName, gridStart, gridEnd: gridStart + 15,
        structuredStart: item?.eventStartMin, structuredEnd: item?.eventEndMin };
      events.push(event); lastById.set(key, event);
    }
  }
  return events.map(event => {
    const valid = n => Number.isInteger(n) && n >= 0 && n <= 1440;
    const structured = valid(event.structuredStart) && valid(event.structuredEnd) && event.structuredStart < event.structuredEnd && event.structuredStart < event.gridEnd && event.structuredEnd > event.gridStart;
    const timeOverride = structured ? event.structuredStart : appointmentTimeOverride(event.displayName, event.gridStart);
    const startMin = timeOverride ?? event.gridStart;
    const endMin = structured ? event.structuredEnd :
      startMin >= event.gridStart && startMin < event.gridEnd ? event.gridEnd : Math.min(1440, startMin + (event.gridEnd - event.gridStart));
    return { ...event, timeOverride, startMin, endMin };
  }).filter(event => event.endMin > event.startMin).sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
}

/** Meeting ends in countdown takes precedence while active; keep the next upcoming event beneath it. */
function selectAppointmentCountdown(events, nowMin) {
  const active = events.filter(event => event.startMin <= nowMin && event.endMin > nowMin).sort((a,b)=>a.endMin-b.endMin || a.startMin-b.startMin);
  const upcoming = events.filter(event => event.startMin > nowMin);
  const main = active[0] || upcoming[0] || null;
  const next = active.length ? upcoming[0] || null : upcoming[1] || null;
  return { main, next, inMeeting: active.length > 0, overlap: active.length, difference: main ? (active.length ? main.endMin : main.startMin) - nowMin : null,
    nextDifference: next ? next.startMin - nowMin : null };
}

function formatMeetingCountdownTitle(event) {
  const start = event.startMin;
  const hour = Math.floor(start / 60);
  const minute = start % 60;
  const stamp = fmtTime(hour + ':' + minute).replace(' ', '').toLowerCase();
  const isStartTime = (raw) => {
    const [, h, m, period] = raw.match(/^(\d{1,2}):([0-5]\d)\s*(am|pm)?$/i) || [];
    if (Number(m) !== minute) return false;
    const value = Number(h);
    if (period) {
      return value >= 1 && value <= 12 && value % 12 + (period.toLowerCase() === 'pm' ? 12 : 0) === hour;
    }
    return value === hour || value === (hour % 12 || 12);
  };
  const removeDuplicate = (match, time) => isStartTime(time) ? '' : match;
  let title = event.displayName.trim()
    .replace(/^\((\d{1,2}:[0-5]\d\s*(?:am|pm)?)\)\s*/i, removeDuplicate)
    .replace(/\s*\((\d{1,2}:[0-5]\d\s*(?:am|pm)?)\)$/i, removeDuplicate);
  if (event.timeOverride !== null) {
    title = title.replace(/^(\d{1,2}:[0-5]\d\s*(?:am|pm)?)(?=\s|$)\s*/i, removeDuplicate);
  }
  return '(' + stamp + ')' + (title.trim() ? ' ' + title.trim() : '');
}

// ── Snapshot and Today’s Digest ──

/** Combines adjacent planner slots into schedule blocks for both views. */
function snapshotSchedule(blocks) {
  const events = [];
  const lastByTask = new Map();
  for (const slot of ALL_TIME_SLOTS) {
    const start = slotToMin(slot);
    for (const block of slotArr(blocks?.[slot])) {
      const text = typeof block === 'string' ? block : block.text;
      if (typeof text !== 'string' || !text.trim()) continue;
      const itemId = block.itemId;
      const key = JSON.stringify([itemId, text]);
      const previous = lastByTask.get(key);
      const notes = typeof block.notes === 'string' ? [block.notes] : [];
      if (previous?.end === start) {
        previous.end = start + 15;
        previous.notes.push(...notes);
      } else if (previous?.start !== start && previous?.end !== start + 15) {
        const event = { text, itemId, start, end: start + 15, notes };
        events.push(event);
        lastByTask.set(key, event);
      } else {
        previous.notes.push(...notes);
      }
    }
  }
  return events;
}

/** Picks one open record per task while retaining future deferrals and deadlines. */
function snapshotOpenTasks(state, today, through, from = today) {
  const lists = Object.entries(state).filter(([key, tasks]) =>
    key.startsWith('tasks-') && isPlannerDate(key.slice(6)) && Array.isArray(tasks)
  );
  const linked = plannerTaskLinkIndex(lists);
  const completed = new Set();
  const completedSubtasks = new Set();
  const parents = new Map();
  const candidates = [];
  const inWindow = (date) => isPlannerDate(date) && date >= from && date <= through;
  for (const [key, tasks] of lists) {
    const day = key.slice(6);
    const done = new Set((state['done-' + day] || []).map(String));
    const deferred = state['deferred-' + day] || {};
    for (const item of tasks) {
      if (!isTaskId(item.id)) continue;
      if (item.isMainTask) {
        parents.set(item.taskGroupId, item);
        continue;
      }
      const identity = plannerTaskKey(day, item.id);
      if (done.has(String(item.id))) {
        completed.add(identity);
        if (item.subtaskId) completedSubtasks.add(item.subtaskId);
        continue;
      }
      if (item.subtaskMovedTo || item.backlogArchived || typeof item.text !== 'string' || !item.text.trim()) continue;
      const target = deferred[item.id];
      const returnDate = isPlannerDate(target) ? target : null;
      const scheduled = returnDate && returnDate < today ? today : returnDate || day;
      if (!inWindow(scheduled) && !inWindow(item.dueDate)) continue;
      candidates.push({ item, identity, day, scheduled, returnDate });
    }
  }
  // Today's active copy takes precedence over its other dated copies.
  candidates.sort((a, b) =>
    Number(b.day === today && !b.returnDate) - Number(a.day === today && !a.returnDate) ||
    b.day.localeCompare(a.day)
  );
  const seen = new Set();
  const seenSubtasks = new Set();
  return candidates.filter(({ item, identity, day }) => {
    if (seen.has(identity) || (item.subtaskId && (seenSubtasks.has(item.subtaskId) || completedSubtasks.has(item.subtaskId)))) {
      return false;
    }
    const copies = linkedPlannerTaskKeys(linked, day, item.id);
    if ([...copies].some((key) => completed.has(key))) return false;
    for (const copy of copies) seen.add(copy);
    if (item.subtaskId) seenSubtasks.add(item.subtaskId);
    return true;
  }).map((record) => {
    const heading = parents.get(record.item.taskGroupId);
    return { ...record, parent: heading?.text, projectHeading: isTaskId(heading?.projectMilestoneId) ? heading : null };
  });
}

/** Summarizes the same completion gates used by New Hire Training and its sign-off screen. */
function snapshotNewHire(hire, outline) {
  outline = trainingOutlineFor(hire, outline);
  const days = countCompletedDays(hire, outline);
  const unfinishedDays = outline.filter((day) => !hire.days?.[day.id]?.completed);
  const mocks = mockCallsDoneCount(hire) + '/' + (hire.mockCallsGoal || 15) + ' graded';
  const buddy = (hire.buddyCalls || []).length + '/' + (hire.buddyCallsGoal || 25) + ' logged';
  const remaining = [];
  if (!hire.trainingDaysComplete || unfinishedDays.length) {
    remaining.push(unfinishedDays.length ? {
      text: 'Training days left',
      days: unfinishedDays.map((day) => ({
        text: 'Day ' + day.day + (day.title ? ' – ' + day.title : ''),
        notes: hire.days?.[day.id]?.notes,
      })),
    } : { text: 'Mark training days complete' });
  }
  if (!hire.mockCallsComplete) remaining.push({ text: 'Complete Mock Calls (' + mocks + ')' });
  if (!hire.buddyCallsComplete) remaining.push({ text: 'Complete Buddy Calls (' + buddy + ')' });
  for (const reason of trainingGraduationMissing(hire, outline)) {
    if (reason.startsWith('record ') || reason.startsWith('rate ')) remaining.push({ text: reason.charAt(0).toUpperCase() + reason.slice(1) });
  }
  if (!hire.trainingEval?.signedOff) remaining.push({ text: 'Clear for Solo sign-off' });
  const phase = hire.trainingEval?.signedOff ? 'Signed off'
    : (!hire.trainingDaysComplete || unfinishedDays.length) ? 'Training days (' + days + '/' + outline.length + ')'
      : !hire.mockCallsComplete ? 'Mock Calls (' + mocks + ')'
        : !hire.buddyCallsComplete ? 'Buddy Calls (' + buddy + ')'
          : evalAllRatedGlobal(hire) ? 'Ready for sign-off' : 'Final evaluation';
  const nextDay = unfinishedDays[0];
  const next = nextDay ? 'Next: Day ' + nextDay.day + (nextDay.title ? ' – ' + nextDay.title : '')
    : remaining[0]?.text;
  return { hire, phase, remaining, next, ready: phase === 'Ready for sign-off' };
}

/** A task's scheduled appointment does not replace its separate deadline. */
function snapshotLinkedSchedule(task, calendarEntry, addUpcoming) {
  const {item,scheduled,returnDate}=task;
  calendarEntry.task=task;
  calendarEntry.text=item.text;
  if (item.dueDate === calendarEntry.date) calendarEntry.kind='Scheduled · Due';
  if ((returnDate || item.deferSrcDate) && scheduled!==calendarEntry.date)
    addUpcoming(scheduled,{text:item.text,task,kind:scheduled===item.dueDate?'Deferred · Due':'Deferred',tab:'todo'});
  if (isPlannerDate(item.dueDate) && item.dueDate!==calendarEntry.date &&
      !((returnDate || item.deferSrcDate) && scheduled===item.dueDate))
    addUpcoming(item.dueDate,{text:item.text,task,kind:'Due',tab:'todo'});
}

/** Builds Snapshot and Digest from live planner data and a read-only routine forecast. */
function buildPlannerSnapshot(state, agents, routines, outline, today) {
  const anchor = new Date(today + 'T12:00:00');
  const dates = Array.from({ length: 15 }, (_, offset) =>
    localISO(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset, 12))
  );
  const through = dates.at(-1);
  const forecast = dates.reduce((current, date) =>
    applyRoutineEntries(current, planRoutineEntries(current, routines, date, today)), state
  );
  const scheduleByDay = new Map(dates.map((date) => [date, snapshotSchedule(forecast['time-' + date])]));
  const tasks = snapshotOpenTasks(forecast, today, through);
  const todayTasks = tasks.filter(({ item, scheduled }) => scheduled === today || item.dueDate === today)
    .sort((a, b) => compareTodoTasks(a.item, b.item,today));
  const groups = plannerTaskGroupsForDate(state, today, today);
  const done = new Set((state['done-' + today] || []).map(String));
  const currentItems = (state['tasks-' + today] || []).filter((item) => !item.isMainTask && !done.has(String(item.id)));
  const pastDue = plannerPastDueRows(currentItems, groups, today, today)
    .map((row) => ({
      ...row, returnDate: row.item.subtaskMovedTo || state['deferred-' + row.day]?.[row.item.id],
    }))
    .sort((a, b) => compareTodoTasks(a.item, b.item,today));
  const completedChildren = new Set(groups.flatMap((group) => group.completedSubtaskIds));
  const priorityTasks = snapshotPriorities(todayTasks, pastDue, completedChildren, today, groups);
  const hires = agents.filter((agent) => agent.status === 'trainee' &&
    (!isPlannerDate(agent.startDate) || agent.startDate <= today))
    .map((agent) => snapshotNewHire(agent, outline));
  const openTraining = agents.filter(isDeptTrainingAgent).flatMap((agent) =>
    (agent.extTraining || []).filter((record) => !record.signedOff).map((record) => ({
      agent,
      title: record.subjectLabel || record.label || 'Department training',
      date: isPlannerDate(record.plannedStartDate) ? record.plannedStartDate : null,
      notes: record.notes,
      remaining: (record.steps || []).filter((step) => !step.completed).map((step) => ({
        text: step.label || step.type || 'Training step',
        notes: step.notes,
      })),
      hasSteps: Boolean(record.steps?.length),
    }))
  );
  const upcoming = [];
  const withinUpcoming = (date) => isPlannerDate(date) && date > today && date <= through;
  const addUpcoming = (date, entry) => {
    if (withinUpcoming(date)) upcoming.push({ ...entry, date });
  };
  const scheduledByTask = new Map();
  for (const [date, events] of scheduleByDay) {
    if (!withinUpcoming(date)) continue;
    for (const event of events) {
      const key = isTaskId(event.itemId) ? plannerTaskKey(date, event.itemId) : null;
      const existing = scheduledByTask.get(key);
      if (existing) {
        existing.events.push(event);
        continue;
      }
      const entry = { text: event.text, date, events: [event], kind: 'Scheduled', tab: 'schedule' };
      upcoming.push(entry);
      if (key) scheduledByTask.set(key, entry);
    }
  }
  for (const task of tasks) {
    const { item, scheduled, returnDate } = task;
    const deferred = !!returnDate || Boolean(item.deferSrcDate);
    const scheduleKind = deferred ? 'Deferred' : 'Task';
    // Combine only records linked by a task ID and date, so repeated titles stay independent.
    const calendarEntry = scheduledByTask.get(task.identity) || scheduledByTask.get(plannerTaskKey(scheduled, item.id));
    if (calendarEntry) {
      snapshotLinkedSchedule(task,calendarEntry,addUpcoming);
      continue;
    }
    if (scheduled !== item.dueDate || deferred) {
      const kind = scheduled === item.dueDate ? scheduleKind + ' · Due' : scheduleKind;
      addUpcoming(scheduled, { text: item.text, task, kind, tab: 'todo' });
    }
    if (scheduled !== item.dueDate || !deferred) {
      addUpcoming(item.dueDate, { text: item.text, task, kind: 'Due', tab: 'todo' });
    }
  }
  for (const training of openTraining) {
    addUpcoming(training.date, {
      text: training.title, agent: training.agent, notes: training.notes, kind: 'Training start', tab: 'dept-training',
    });
  }
  for (const agent of agents) {
    if (agent.status === 'prehire' || agent.status === 'trainee') {
      addUpcoming(agent.startDate, { text: 'New-hire training', agent, kind: 'New-hire start', tab: 'new-hire' });
    }
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date) ||
    (a.events?.[0].start ?? 1440) - (b.events?.[0].start ?? 1440) || a.text.localeCompare(b.text));
  return { today, through, schedule: scheduleByDay.get(today), tomorrowSchedule:scheduleByDay.get(dates[1]), todayTasks, pastDue, priorityTasks, hires, openTraining, upcoming };
}

/** Keeps deadline urgency visible while ranking Snapshot by the priority assigned in To-Do. */
function snapshotPriorities(todayTasks, pastDue, completedChildren, today, groups = []) {
  const keyFor = ({ item, day }) => item.subtaskId ? 'subtask:' + item.subtaskId : 'task:' + plannerTaskKey(day, item.id);
  const activeToday = ({ item, scheduled, returnDate }) =>
    scheduled === today && !item.subtaskMovedTo && (!returnDate || returnDate <= today);
  const isOpen = ({ item }) => !completedChildren.has(item.subtaskId);
  const active = todayTasks.filter((record) => isOpen(record) && activeToday(record));
  const activePins = new Set(active.filter(({ item }) => item.pinned === true).map(keyFor));
  const overdue = pastDue.filter((record) => isOpen(record) &&
    (record.item.priority === 'High' || activePins.has(keyFor(record))))
    .map(({ item, day, parent }) => ({ item, day, parent: parent?.text, status: 'Past Due' }));
  const planned = todayTasks.filter((record) => {
    if (!isOpen(record)) return false;
    const { item, returnDate } = record;
    const pinned = activePins.has(keyFor(record));
    return pinned || (!isTaskPastDue(item.dueDate, today) &&
      (item.dueDate === today || (item.priority === 'High' && (!returnDate || returnDate <= today))));
  }).map((record) => ({ ...record, status: isTaskPastDue(record.item.dueDate, today) ? 'Past Due' :
    record.item.dueDate === today ? 'Due today' : null }));

  // A pinned master may qualify on its own while its group is active; do not promote its children.
  const activeGroups = new Set(active.map(({ item }) => item.taskGroupId).filter(Boolean));
  const pinnedMasters = groups.filter(({ id, parent, parentDay, completed, total }) =>
    parent.pinned === true && (total ? completed < total && activeGroups.has(id) : parentDay === today))
    .map(({ parent, parentDay }) => ({
      item: parent, day: parentDay,
      status: isTaskPastDue(parent.dueDate, today) ? 'Past Due' : parent.dueDate === today ? 'Due today' : null,
    }));
  for (const record of pinnedMasters) activePins.add(keyFor(record));
  const rank = (item) => Object.hasOwn(priOrder, item.priority) ? priOrder[item.priority] : 3;
  const distinct = new Map();
  for (const record of [...overdue, ...planned, ...pinnedMasters]) {
    const key = keyFor(record);
    if (!distinct.has(key)) distinct.set(key, { ...record, pinned: activePins.has(key) });
  }
  return [...distinct.values()].sort((a, b) =>
    Number(b.pinned) - Number(a.pinned) || rank(a.item) - rank(b.item) || compareTodoTasks(a.item, b.item,today));
}

/** Explain why a row qualified without changing its ranking. */
function snapshotPriorityReason({pinned,priority,badge}) {
  return [pinned && 'Pinned',badge,priority==='High' && 'High priority'].filter(Boolean).join(' · ');
}

/** Group the already-qualified rows by stable group identity, not the title. */
function snapshotPriorityRows(records) {
  const rows = [];
  const groups = new Map();
  const toRow = ({ item, day, status, pinned }) => ({
    text: item.text, detail: item.dueDate && 'Due ' + fmtShortDate(item.dueDate),
    priority: item.priority, badge: status, pinned, tab: 'todo', date: day,
  });
  for (const record of records) {
    const { item, parent } = record;
    const id = item.taskGroupId;
    const title = item.isMainTask ? item.text : parent;
    if (!id || !title) {
      rows.push(toRow(record));
      continue;
    }
    let group = groups.get(id);
    if (!group) {
      group = { id, text: title, tab: 'todo', date: record.day, children: [], groupHeading: true };
      groups.set(id, group);
      rows.push(group);
    }
    if (item.isMainTask) {
      Object.assign(group, toRow(record));
    } else {
      group.children.push({ ...toRow(record), nested: true });
    }
  }
  return rows;
}

/** Lists the schedulable steps of a project in its saved order, including legacy title matches. */
function projectOutlookSteps(project) {
  const keyFor = (id) => JSON.stringify([project.id, id]);
  const items = Array.isArray(project.items) ? project.items.filter(isRecord) : [];
  return items.flatMap((item) => {
    const milestone = item.type === 'milestone';
    const done = item.done || (milestone && item.status === 'done');
    if (milestone && Array.isArray(item.steps) && item.steps.length) {
      const milestoneInfo = { title: item.title, deadline: item.dueDate, notes: item.notes };
      return item.steps.filter(isRecord).map((step) => ({
        key: keyFor(step.id), title: step.text, plannerTitle: projectPlannerTitle(project, item, step),
        done: done || step.done, deadline: step.dueDate, notes: step.notes,
        milestone: milestoneInfo,
      }));
    }
    return [{
      key: keyFor(item.id), title: milestone ? item.title : item.text,
      plannerTitle: projectPlannerTitle(project, item), done, deadline: item.dueDate, notes: item.notes,
    }];
  });
}

/** Looks back through saved carryover or deferral links when an older send has no project IDs. */
function legacyProjectTaskTitle(state, item, day) {
  if (item.source === 'project') return item.text;
  const sources = new Set(plannerTaskSources(item, day));
  for (const key of sources) {
    const date = key.slice(0, 10);
    const id = key.slice(11);
    const sourceTask = (state['tasks-' + date] || []).find((task) => String(task.id) === id);
    if (sourceTask?.source === 'project') return sourceTask.text;
    if (sourceTask) for (const source of plannerTaskSources(sourceTask, date)) sources.add(source);
  }
  return null;
}

/** Joins the next three project steps to open To-Do entries without changing either record. */
function buildProjectOutlook(state, projects, deptProjects, today) {
  const personal = projects.filter((project) => typeof project?.title === 'string')
    .map((project) => ({ project, steps: projectOutlookSteps(project) }));
  const active = personal.filter(({ project }) => projectMatchesFilter(project, 'active')).map(({ project, steps }) => ({
    title: project.title,
    notes: project.notes,
    steps: steps.filter((step) => !step.done && typeof step.title === 'string' && step.title.trim()).slice(0, 3),
  }));
  const plans = new Map(active.flatMap(({ steps }) =>
    steps.map(({ key, deadline }) => [key, {
      dates: new Set(), deadlines: new Set(isPlannerDate(deadline) ? [deadline] : []),
    }])
  ));
  if (!plans.size) return active;

  // Older personal and department sends stored the same title format. Ignore ambiguous matches.
  const legacyKeys = new Map();
  for (const { steps } of personal) {
    for (const { key, plannerTitle } of steps) {
      legacyKeys.set(plannerTitle, legacyKeys.has(plannerTitle) ? null : key);
    }
  }
  for (const projectsInBucket of Object.values(deptProjects || {})) {
    if (!Array.isArray(projectsInBucket)) continue;
    for (const project of projectsInBucket.filter(isRecord)) {
      for (const { plannerTitle } of projectOutlookSteps(project)) legacyKeys.set(plannerTitle, null);
    }
  }
  for (const { item, day, scheduled } of snapshotOpenTasks(state, today, '9999-12-31', '0001-01-01')) {
    const linked = isTaskId(item.projectId) && isTaskId(item.projectItemId);
    const key = linked ? JSON.stringify([item.projectId, item.projectItemId])
      : legacyKeys.get(item.text) && legacyKeys.get(legacyProjectTaskTitle(state, item, day));
    const plan = plans.get(key);
    if (!plan) continue;
    if (scheduled >= today) plan.dates.add(scheduled);
    if (isPlannerDate(item.dueDate)) plan.deadlines.add(item.dueDate);
  }
  return active.map(({ title, notes, steps }) => ({
    title,
    notes,
    steps: steps.map((step) => {
      const { dates, deadlines } = plans.get(step.key);
      return { ...step, dates: [...dates].sort(), deadlines: [...deadlines].sort() };
    }),
  }));
}

const snapshotTime = (minutes) => fmtTime(Math.floor(minutes / 60) + ':' + (minutes % 60));
const snapshotTimeRanges = (events) => events.map(({ start, end }) => snapshotTime(start) + '–' + snapshotTime(end)).join(', ');

/** Formats roster names in either First Last or Last, First order. */
function formatDigestStaffName(name) {
  const cleaned = name.trim().replace(/(?:,\s*|\s+)(?:jr|sr|ii|iii|iv|v)\.?$/i, '');
  const [family, given] = cleaned.split(',', 2).map((part) => part.trim());
  const words = family.split(/\s+/);
  const first = given ? given.split(/\s+/)[0] : words[0];
  const surname = given ? family : words.length > 1 ? words.at(-1) : '';
  return surname ? first + ' ' + Array.from(surname)[0].toUpperCase() + '.' : first;
}

/** Shortens full roster names that also appear in the schedule, tasks, and notes. */
function shortenKnownDigestNames(text, names) {
  const normalize = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();
  const labels = new Map();
  for (const name of names) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const key = normalize(name);
    const label = formatDigestStaffName(name);
    if (key !== normalize(label)) labels.set(key, label);
  }
  if (!labels.size) return text;
  const alternatives = [...labels.keys()].sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&').replace(/ /g, '[\\t ]+'));
  const pattern = new RegExp('(?<![\\p{L}\\p{N}])(?:' + alternatives.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
  return text.replace(pattern, (name, offset) => {
    const label = labels.get(normalize(name)) ?? name;
    return label.endsWith('.') && text[offset + name.length] === '.' ? label.slice(0, -1) : label;
  });
}

/** Places nonblank notes below their item and keeps embedded line breaks. */
function digestNotes(indent, ...notes) {
  const entries = [...new Set(notes.filter((note) => typeof note === 'string')
    .map((note) => note.replace(/\r\n?/g, '\n').trim()).filter(Boolean))];
  return entries.map((note) => '\n' + indent + 'Notes: ' + note.replace(/\n/g, '\n' + indent + '       ')).join('');
}

/** Reads notes from the displayed schedule blocks and the exact tasks those blocks reference. */
function digestScheduleNotes(state, date, events, linkedTask) {
  const blockNotes = events.flatMap((event) => event.notes);
  if (linkedTask) return [...blockNotes, linkedTask.notes];
  const taskNotes = events.map(({ itemId }) => {
    if (!isTaskId(itemId)) return null;
    const sameTask = (item) => String(item.id) === String(itemId);
    const current = plannerTasksForDate(state, date).find(sameTask);
    if (current) return current.notes;
    const sourceDate = scheduledTaskDate(state, date, itemId);
    return sourceDate ? plannerTasksForDate(state, sourceDate).find(sameTask)?.notes : null;
  });
  return [...blockNotes, ...taskNotes];
}

/** Formats a digest with aliases or shortened staff names and masks contact details in both. */
function formatTodayDigest(data, state, agents, endTime, includeShortNames = false) {
  const { today, through, schedule, todayTasks, pastDue, upcoming, hires, openTraining, projectOutlook } = data;
  const aliases = new Map(hires.map(({ hire }, index) => [hire.id, 'Trainee ' + (index + 1)]));
  const label = (agent) => {
    const name = typeof agent.name === 'string' ? agent.name.trim() : '';
    if (includeShortNames && name) return formatDigestStaffName(name);
    if (!aliases.has(agent.id)) aliases.set(agent.id, 'Agent ' + (aliases.size + 1 - hires.length));
    return aliases.get(agent.id);
  };
  const taskText = ({ item, parent, returnDate, scheduled }) => {
    const details = [
      item.priority,
      isPlannerDate(item.dueDate) && (item.dueDate < today ? 'Past due ' : 'Due ') + item.dueDate,
      returnDate && 'Deferred to ' + returnDate,
      !returnDate && scheduled > today && (item.deferSrcDate ? 'Deferred to ' : 'Planned for ') + scheduled,
      parent && 'Under ' + parent,
    ].filter(Boolean);
    return item.text + (details.length ? ' (' + details.join(' · ') + ')' : '');
  };
  const identity = ({ item, day }) => item.subtaskId || plannerTaskKey(day, item.id);
  const todayIds = new Set(todayTasks.map(identity));
  const otherPastDue = pastDue.filter((row) => !todayIds.has(identity(row)));
  const digestTaskLines = (entries) => {
    const groups = new Map();
    const blocks = [];
    for (const { date, text, kind, events, task, agent, notes } of entries) {
      const heading = task?.projectHeading;
      const detail = date ? kind + (events ? ' · ' + snapshotTimeRanges(events) : '') + ' · ' : '';
      const itemText = task
        ? taskText(heading ? { ...task, parent: null } : task)
        : text + (agent ? ' · ' + label(agent) : '');
      const entryNotes = events ? digestScheduleNotes(state, date, events, task?.item) : [task?.item.notes, notes];
      if (!heading) {
        blocks.push(['- ' + (date ? date + ' · ' : '') + detail + itemText + digestNotes('  ', ...entryNotes)]);
        continue;
      }
      const key = JSON.stringify([heading.taskGroupId, date]);
      if (!groups.has(key)) {
        const block = ['- ' + (date ? date + ' · ' : '') + heading.text];
        if (heading.projectTitle) block.push('  Project: ' + heading.projectTitle);
        groups.set(key, block);
        blocks.push(block);
      }
      groups.get(key).push('  - ' + detail + itemText + digestNotes('    ', ...entryNotes));
    }
    return blocks.flat();
  };
  const upcomingLines = digestTaskLines(upcoming);
  const projectLines = projectOutlook?.flatMap(({ title, notes, steps }) => {
    const lines = ['- ' + title + digestNotes('  ', notes)];
    if (!steps.length) lines.push('  - No unfinished steps.');
    let previousMilestone = null;
    for (const { title, dates, deadlines, milestone, notes } of steps) {
      if (milestone && milestone !== previousMilestone) {
        lines.push('  - Milestone: ' + milestone.title +
          (isPlannerDate(milestone.deadline) ? ' · Deadline: ' + milestone.deadline : '') +
          digestNotes('    ', milestone.notes));
      }
      previousMilestone = milestone;
      const future = dates.filter((date) => date > today);
      const details = [
        dates.includes(today) && 'On today’s To-Do',
        future.length > 0 && 'Planned for ' + future.join(', '),
        dates.length === 0 && 'Unscheduled',
        deadlines.length > 0 && 'Deadline: ' + deadlines.join(', '),
      ].filter(Boolean);
      const indent = milestone ? '    ' : '  ';
      lines.push(indent + '- ' + title + ' · ' + details.join(' · ') + digestNotes(indent + '  ', notes));
    }
    return lines;
  });
  const text = [
    'DPS Today’s Digest · ' + today,
    '',
    'TODAY’S SCHEDULE',
    ...(schedule.length ? schedule.map((event) => '- ' + snapshotTime(event.start) + '–' + snapshotTime(event.end) +
      ' · ' + event.text + digestNotes('  ', ...digestScheduleNotes(state, today, [event])))
      : ['- No schedule blocks in DPS.']),
    ...(endTime ? ['- Shift ends at ' + fmtTime(endTime)] : []),
    '',
    'TODAY’S OPEN TASKS',
    ...(todayTasks.length ? digestTaskLines(todayTasks.map((task) => ({ task }))) : ['- No open tasks for today.']),
    ...(otherPastDue.length ? ['', 'OTHER PAST-DUE TASKS IN TODAY’S LIST',
      ...digestTaskLines(otherPastDue.map((row) => ({ task: {
        ...row, parent: row.parent?.text,
        projectHeading: isTaskId(row.parent?.projectMilestoneId) ? row.parent : null,
      } })))
    ] : []),
    '',
    'NEXT 14 DAYS · Through ' + through,
    ...(upcomingLines.length ? upcomingLines : ['- No upcoming items in DPS.']),
    ...(projectLines ? ['', 'PROJECT OUTLOOK', ...(projectLines.length ? projectLines : ['- No active personal projects.'])] : []),
    '',
    'NEW-HIRE TRAINING',
    ...(hires.length ? hires.flatMap(({ hire, phase, remaining }) => [
      '- ' + label(hire) + ' · ' + phase,
      ...remaining.flatMap(({ text, days }) => days ? [
        '  - ' + text + ':',
        ...days.map((day) => '    - ' + day.text + digestNotes('      ', day.notes)),
      ] : ['  - ' + text]),
    ]) : ['- No active new hires.']),
    '',
    'OPEN DEPARTMENT TRAININGS',
    ...(openTraining.length ? openTraining.flatMap(({ agent, title, date, notes, remaining, hasSteps }) => [
      '- ' + title + ' · ' + label(agent) + (date ? ' · Planned start ' + date : '') + digestNotes('  ', notes),
      ...(remaining.length ? [
        '  Remaining:',
        ...remaining.map((step) => '  - ' + step.text + digestNotes('    ', step.notes)),
      ] : ['  ' + (hasSteps ? 'Ready for sign-off' : 'Open · No steps listed')]),
    ]) : ['- No open department trainings.']),
  ].join('\n');
  const staffNames = agents.flatMap((agent) => [agent.name, agent.supervisor]);
  const cleanText = includeShortNames
    ? shortenKnownDigestNames(redactFeedbackPrompt(text, []), staffNames)
    : redactFeedbackPrompt(text, staffNames);
  return cleanText + '\n\nLet’s use this snapshot to plan today and think through what’s coming up. ' +
    'What stands out to you, and where do you think it makes sense to focus first?';
}

const snapshotButtonStyle = {
  font: 'inherit', fontSize: 11, color: C.tx, background: C.ca, border: '1px solid ' + C.bo,
  borderRadius: 6, padding: '5px 8px', cursor: 'pointer', whiteSpace: 'nowrap',
};

/** Keeps controls inline until the layout needs a disclosure. */
