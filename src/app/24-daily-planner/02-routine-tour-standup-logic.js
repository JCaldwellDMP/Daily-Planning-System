function routineInterval(routine) {
  const n=Number(routine.repeatEvery);
  return Number.isInteger(n)&&n>=1&&n<=12?n:1;
}

function routineMatchesDate(routine, date) {
  if (!isPlannerDate(date) || date < routine.startDate || (!routine.indefinite && routine.endDate && date > routine.endDate)) return false;
  const day = new Date(date + 'T12:00:00');
  const interval=routineInterval(routine);
  const anchor=new Date(routine.startDate+'T12:00:00');
  if (!Number.isFinite(anchor.getTime())) return false;
  // Monday-based calendar weeks, measured in UTC civil days to avoid DST drift.
  const weekStart=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+6)%7);
  const monthOffset=d=>(d.getFullYear()-anchor.getFullYear())*12+d.getMonth()-anchor.getMonth();
  if (routine.frequency !== 'monthly') return (routine.days || []).includes(day.getDay()) &&
    Math.round((weekStart(day)-weekStart(anchor))/604800000)%interval===0;
  if (routine.monthlyType === 'date') {
    const requested = Number(routine.monthDay);
    if (!Number.isInteger(requested) || requested < 1 || requested > 31) return false;
    // A 29th–31st in a short month occurs on that month's last day; then apply
    // weekend forwarding. That may spill into the following month.
    for (const offset of [-1, 0]) {
      const month = new Date(day.getFullYear(), day.getMonth() + offset, 1, 12);
      if (monthOffset(month)<0 || monthOffset(month)%interval!==0) continue;
      const last = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12).getDate();
      const target = new Date(month.getFullYear(), month.getMonth(), Math.min(last, requested), 12);
      if (routine.skipWeekends && target.getDay() === 6) target.setDate(target.getDate() + 2);
      else if (routine.skipWeekends && target.getDay() === 0) target.setDate(target.getDate() + 1);
      if (localISO(target) === date) return true;
    }
    return false;
  }
  if (monthOffset(day)%interval!==0 || day.getDay() !== Number(routine.monthDow)) return false;
  return Number(routine.monthWeek) === -1
    ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + 7).getMonth() !== day.getMonth()
    : Math.ceil(day.getDate() / 7) === Number(routine.monthWeek);
}

/** Find the same occurrence even if a task has been carried, deferred, or completed elsewhere. */
function plannerOccurrenceIndex(state) {
  const lists=Object.entries(state).filter(([key,tasks])=>key.startsWith('tasks-')&&Array.isArray(tasks));
  const links=plannerTaskLinkIndex(lists),byId=new Map(),byOccurrence=new Map(),byKey=new Map();
  const add=(map,key,row)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(row);};
  for(const [key,tasks] of lists){
    const day=key.slice(6),done=new Set((state['done-'+day]||[]).map(String));
    for(const task of tasks){
      if(!isTaskId(task.id))continue;
      const row={day,task,completed:done.has(String(task.id))};
      byKey.set(plannerTaskKey(day,task.id),row);
      add(byId,String(task.id),plannerTaskKey(day,task.id));
      if(task.routineId!=null&&isPlannerDate(task.routineDate))add(byOccurrence,JSON.stringify([task.routineId,task.routineDate]),row);
    }
  }
  for(const key of links.keys())if(!byKey.has(key))add(byId,key.slice(11),key);
  return {links,byId,byOccurrence,byKey};
}
function routineOccurrenceRows(state, routineId, date, entry = {}, index=plannerOccurrenceIndex(state)) {
  const selected=new Set(index.byOccurrence.get(JSON.stringify([routineId,date]))||[]),prepKeys=new Set();
  for(const id of [entry.taskId,entry.prepId].filter(isTaskId)){
    for(const key of index.byId.get(String(id))||[]){
      for(const related of linkedPlannerTaskKeys(index.links,key.slice(0,10),key.slice(11))){
        const row=index.byKey.get(related);
        if(row)selected.add(row);
        if(String(id)===String(entry.prepId))prepKeys.add(related);
      }
    }
  }
  return [...selected].map(row=>({...row,prep:row.task.routineRole==='prep'||prepKeys.has(plannerTaskKey(row.day,row.task.id))||
    (row.task.routineRole!=='main'&&row.task.text?.startsWith('Tour: Future Date Teams - '))}));
}

function routineTimeSlots(startTime, endTime, itemId) {
  const start = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime || '') ? Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3)) : NaN;
  const end = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(endTime || '') ? Number(endTime.slice(0, 2)) * 60 + Number(endTime.slice(3)) : NaN;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > 1440 || end <= start) return [];
  const slots = [];
  for (let minute = Math.floor(start / 15) * 15; minute < end; minute += 15) {
    const clock = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
    const slot = toSlot(clock);
    if (ALL_TIME_SLOTS.includes(slot)) slots.push({ slot, itemId, eventStartMin: start, eventEndMin: end });
  }
  return slots;
}
/** Uses the same tour labels for single tours and recurring tours. */
function tourDayLabel(name, time) { return 'Tour: ' + name + ' @ ' + toSlot(time); }
function tourPrepLabel(name) { return 'Tour: Future Date Teams - ' + name; }

/** Plans the selected date and looks ahead to tours whose advance reminder is already due. */
function planRoutineEntries(state, routines, date, today) {
  const anchor = new Date(date + 'T12:00:00');
  const tourDates = Array.from({ length: 6 }, (_, offset) =>
    localISO(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + offset, 12))
  );
  const plan = [], occurrenceIndex=plannerOccurrenceIndex(state);
  for (const routine of routines) {
    const isTour = routine.kind === 'tour';
    if (routine.archived || (isTour && date < today)) continue;
    const dates = isTour ? tourDates : [date];
    for (const occurrenceDate of dates) {
      const prepDay = isTour && routine.tourPrep !== false ? tourTeamsDate(occurrenceDate) : null;
      if (occurrenceDate !== date && (!prepDay || prepDay > date)) continue;
      if (!routineMatchesDate(routine, occurrenceDate) || (state['skippedRoutines-' + occurrenceDate] || []).includes(routine.id)) continue;
      const prior = routine.generated?.[occurrenceDate];
      if (prior?.retained) continue;
      const defaultId = 'routine-' + routine.id + '-' + occurrenceDate;
      const rows = routineOccurrenceRows(state, routine.id, occurrenceDate, prior || { taskId: defaultId, prepId: defaultId + '-prep' }, occurrenceIndex);
      const main = rows.find(row => !row.prep && !row.task.subtaskMovedTo) || rows.find(row => !row.prep);
      const otherBlock = Object.values(state['time-' + occurrenceDate] || {}).flatMap(slotArr)
        .find(block => block.routineId === routine.id && (!block.routineDate || block.routineDate === occurrenceDate) && isTaskId(block.itemId));
      const taskId = prior?.taskId || main?.task.id || otherBlock?.itemId || defaultId;
      const text = main?.task.text || (isTour ? tourDayLabel(routine.title, routine.startTime)
        : routine.kind === 'standup' ? 'Meeting: ' + routine.title : routine.title);
      const attribution = { source: 'routine', routineId: routine.id, routineDate: occurrenceDate };
      const task = { id: taskId, text, dueDate: occurrenceDate, priority: routineDefaultPriority(routine), ...attribution, routineRole: 'main' };
      const slots = (isTour || routine.kind === 'standup' || routine.timeBlock) ? routineTimeSlots(routine.startTime, routine.endTime, taskId) : [];
      const existingSlots = Object.entries(state['time-' + occurrenceDate] || {}).filter(([, items]) =>
        slotArr(items).some(item => String(item.itemId) === String(taskId)));
      const expectedSlots = new Set(slots.map(block => block.slot));
      const movedGrid = existingSlots.some(([slot]) => !expectedSlots.has(slot));
      const mainDone = (state['done-'+occurrenceDate]||[]).map(String).includes(String(taskId)) || rows.some(row=>!row.prep&&row.completed);
      const blockSlots = movedGrid || mainDone ? [] :
        slots.filter(block => !existingSlots.some(([slot]) => slot === block.slot));
      const entry = { ...(prior || {}), taskId, blockSlots: slots };
      let prepTask = null, missingPrep = false;
      if (prepDay) {
        const prep = rows.find(row => row.prep && !row.task.subtaskMovedTo) || rows.find(row => row.prep);
        entry.prepId = prior?.prepId || prep?.task.id || taskId + '-prep';
        entry.prepDate = prior?.prepDate || prep?.day || (prepDay < today ? today : prepDay);
        prepTask = { id: entry.prepId, text: tourPrepLabel(routine.title), dueDate: entry.prepDate,
          priority: 'High', ...attribution, routineRole: 'prep' };
        missingPrep = !prep && !(state['done-'+entry.prepDate]||[]).map(String).includes(String(entry.prepId));
      }
      // Only mutate the generation map if a new occurrence or a missing component needs repair.
      if (!prior || (!main&&!mainDone) || missingPrep || blockSlots.length)
        plan.push({ routine, date: occurrenceDate, entry, task, prepTask, missingMain: !main&&!mainDone, missingPrep, blockSlots });
    }
  }
  return plan;
}

/** Repair a one-time tour one component at a time using saved IDs, not names. */
function repairOneTimeTours(state, tours, today) {
  let next = state, changedTours = false;
  const updated = tours.map(tour => {
    if (tour.archived || !isPlannerDate(tour.date) || tour.date < today || !isTaskId(tour.id)) return tour;
    const ids = (tour.taskIds || []).flat().filter(isTaskId).map(String);
    const mainId = ids.at(-1) || 'tour-' + tour.id + '-' + tour.date + '-day';
    const prepId = tour.dndEnabled !== false ? (ids.length > 1 ? ids[0] : 'tour-' + tour.id + '-' + tour.date + '-prep') : null;
    const includesId = (task, id) => String(task.id) === id || String(task.deferSrcId) === id || String(task.carrySrcId) === id;
    const rows = Object.entries(next).filter(([key, tasks]) => key.startsWith('tasks-') && Array.isArray(tasks))
      .flatMap(([key, tasks]) => tasks.map(task => ({ day: key.slice(6), task })));
    const links = plannerTaskLinkIndex(Object.entries(next).filter(([key,tasks])=>key.startsWith('tasks-')&&Array.isArray(tasks)));
    const represents = (row, id, role) => includesId(row.task,id) || (row.task.tourId === tour.id && row.task.tourRole === role && row.task.tourDate === tour.date) ||
      [...linkedPlannerTaskKeys(links, row.day,row.task.id)].some(key => key.slice(11) === id);
    const main = rows.find(row => represents(row,mainId,'main'));
    const prep = prepId && rows.find(row => represents(row,prepId,'prep'));
    const doneMain = (next['done-'+tour.date]||[]).map(String).includes(mainId) || rows.some(row => represents(row,mainId,'main') && (next['done-' + row.day] || []).map(String).includes(String(row.task.id)));
    const text = main?.task.text || tourDayLabel(tour.dealer, tour.time);
    const add = (date,task) => { next = { ...next, ['tasks-' + date]: [...plannerTasksForDate(next,date),task] }; };
    if (!main && !(next['done-'+tour.date]||[]).map(String).includes(mainId)) add(tour.date, { id: mainId, text, dueDate: tour.date, priority: 'High', source: 'capture', tourId: tour.id, tourRole:'main', tourDate:tour.date });
    if (prepId && !prep) {
      const requested = tourTeamsDate(tour.date), prepDay = requested < today ? today : requested;
      add(prepDay, { id: prepId, text: tourPrepLabel(tour.dealer), dueDate: requested, priority:'High', source:'capture', tourId:tour.id, tourRole:'prep', tourDate:tour.date });
    }
    const timeKey = 'time-' + tour.date;
    const startSlot=toSlot(tour.time);
    const planned = routineTimeSlots(tour.time,tour.endTime,mainId);
    const expected = planned.length ? planned : ALL_TIME_SLOTS.includes(startSlot) ? [{slot:startSlot,itemId:mainId}] : [];
    const blocks = next[timeKey] || {};
    const existing = Object.entries(blocks).filter(([,items])=>slotArr(items).some(item=>String(item.itemId)===mainId));
    const moved = existing.some(([slot])=>!expected.some(block=>block.slot===slot));
    if (!doneMain && !moved) {
      const missing = expected.filter(block=>!existing.some(([slot])=>slot===block.slot));
      if (missing.length) {
        const repaired={...blocks};
        for (const block of missing) repaired[block.slot]=[...slotArr(repaired[block.slot]), {text,itemId:mainId,tourId:tour.id,eventStartMin:block.eventStartMin,eventEndMin:block.eventEndMin}];
        next={...next,[timeKey]:repaired};
      }
    }
    const taskIds=prepId?[prepId,mainId]:[mainId];
    if (JSON.stringify(taskIds)!==JSON.stringify(tour.taskIds||[])) { changedTours=true; return {...tour,taskIds}; }
    return tour;
  });
  return {state:next,tours:changedTours?updated:tours};
}

/** Archive/delete only untouched future tour artifacts; never erase completed or edited history. */
function cleanOneTimeTour(state, tour, today) {
  const ids=new Set((tour.taskIds||[]).flat().filter(isTaskId).map(String));
  if (tour.date < today || !ids.size) return state;
  const lists=Object.entries(state).filter(([key,tasks])=>key.startsWith('tasks-')&&Array.isArray(tasks));
  const links=plannerTaskLinkIndex(lists);
  const rows=[];
  for (const [key,tasks] of lists) {
    const day=key.slice(6), done=new Set((state['done-'+day]||[]).map(String));
    for(const task of tasks) {
      if(task.tourId!==tour.id && ![...linkedPlannerTaskKeys(links,day,task.id)].some(value=>ids.has(value.slice(11))))continue;
      const prep=task.tourRole==='prep'||task.text?.startsWith('Tour: Future Date Teams - ');
      const expected=prep?tourPrepLabel(tour.dealer):tourDayLabel(tour.dealer,tour.time);
      rows.push({day,task,touched:done.has(String(task.id))||day<today||task.notes?.trim()||task.webUrl||task.pinned||
        task.subtaskId||task.deferSrcId||task.carrySrcId||task.subtaskMovedTo||task.text!==expected||
        (task.priority&&task.priority!=='High')});
    }
  }
  if(rows.some(row=>row.touched))return state;
  return removeOpenRoutineOccurrence(state,tour.date,{taskId:[...ids].at(-1),prepId:[...ids][0]},tour.date,undefined,today);
}

/** Builds the same meeting identity for a routine date regardless of how it is opened. */
function planStandupMeeting(routine, day, state, teams, roster) {
  if (routine.kind !== 'standup' || routine.archived || day < (routine.standupSince || routine.startDate) ||
    !routineMatchesDate(routine, day) || (state['skippedRoutines-' + day] || []).includes(routine.id)) return null;
  const start = new Date(day + 'T' + routine.startTime);
  const end = new Date(day + 'T' + routine.endTime);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return null;
  return {
    id: 'standup:' + routine.id + ':' + day,
    routineId: routine.id, routineDate: day, type: STANDUP_TYPE, title: routine.title,
    timestamp: start.toISOString(), endTimestamp: end.toISOString(),
    attendees: resolveMeetingAttendees(routine.attendeeSelection, teams, roster), topics: [], draft: true,
  };
}

/** Finds one next scheduled occurrence after today for a recurring stand-up. */
function nextRoutineStandup(routine, state, teams, roster, today) {
  if (routine.kind !== 'standup' || routine.archived) return null;
  const anchor = new Date(today + 'T12:00:00');
  for (let offset = 1; offset <= 366; offset++) {
    const day = new Date(anchor);
    day.setDate(day.getDate() + offset);
    const planned = planStandupMeeting(routine, localISO(day), state, teams, roster);
    if (planned) return planned;
  }
  return null;
}

/** Refreshes future routine details, expires empty drafts after three days, and preserves meeting history. */
function routineStandupHeld(meeting, state, routine, index=plannerOccurrenceIndex(state)) {
  if (meeting.held === true) return true;
  if (!meeting.routineId || !isPlannerDate(meeting.routineDate)) return false;
  const entry = routine?.generated?.[meeting.routineDate] || { taskId: 'routine-' + meeting.routineId + '-' + meeting.routineDate };
  return routineOccurrenceRows(state, meeting.routineId, meeting.routineDate, entry, index).some(row => row.completed && !row.prep);
}
function syncStandupMeetings(meetings, routines, state, teams, roster, today, now) {
  const routineById = new Map(routines.map(routine => [routine.id, routine]));
  const occurrenceIndex=plannerOccurrenceIndex(state);
  const nextByRoutine = new Map(routines.filter(routine => routine.kind === 'standup' && !routine.archived).map(routine =>
    [routine.id, nextRoutineStandup(routine, state, teams, roster, today)]));
  const draftMaxAgeMs = 3 * 24 * 60 * 60 * 1000;
  let changed = false;
  const next = meetings.flatMap(meeting => {
    if (!meeting.routineId || meeting.cancelled) return [meeting];
    const routine = routineById.get(meeting.routineId);
    if (routineStandupHeld(meeting, state, routine, occurrenceIndex)) {
      if (meeting.held === true && meeting.draft === false) return [meeting];
      changed = true; return [{ ...meeting, held: true, draft: false }];
    }
    if(meeting.draft===false)return [meeting];
    const emptyDraft = !meeting.routineDetailsEdited && !meeting.notes?.trim() && !meeting.topics?.length;
    const scheduledAt = Date.parse(meeting.timestamp);
    if (emptyDraft && Number.isFinite(scheduledAt) && now - scheduledAt >= draftMaxAgeMs) {
      changed = true; return [];
    }
    if (meeting.routineDate < today) return [meeting];
    const planned = routine && planStandupMeeting(routine, meeting.routineDate, state, teams, roster);
    const nextOccurrence = nextByRoutine.get(meeting.routineId);
    if (emptyDraft && meeting.routineDate > today && (!nextOccurrence || meeting.routineDate !== nextOccurrence.routineDate)) {
      changed = true; return [];
    }
    if (!planned) {
      if (meeting.routineDate === today && Number.isFinite(scheduledAt) && scheduledAt <= now) return [meeting];
      changed = true;
      if (emptyDraft) return [];
      const { routineId, routineDate, routineDetailsEdited, ...detached } = meeting;
      return [{ ...detached, draft: false }];
    }
    if (meeting.routineDetailsEdited || scheduledAt <= now) return [meeting];
    if (meeting.timestamp === planned.timestamp && meeting.endTimestamp === planned.endTimestamp &&
      meeting.title === planned.title && JSON.stringify(meeting.attendees) === JSON.stringify(planned.attendees)) return [meeting];
    const { title, timestamp, endTimestamp, attendees } = planned;
    changed = true; return [{ ...meeting, title, timestamp, endTimestamp, attendees }];
  });
  const ids = new Set(next.map(meeting => meeting.id));
  // Persist today's draft and exactly the next scheduled date, never the entire recurrence horizon.
  for (const routine of routines) {
    for (const meeting of [planStandupMeeting(routine, today, state, teams, roster), nextByRoutine.get(routine.id)]) {
      if (!meeting || ids.has(meeting.id)) continue;
      const held = routineStandupHeld(meeting, state, routine, occurrenceIndex);
      next.push(held ? { ...meeting, held: true, draft: false } : meeting);
      ids.add(meeting.id); changed = true;
    }
  }
  return changed ? next : meetings;
}

/** Shows only the next scheduled stand-up for each recurring routine. */
function upcomingRoutineStandups(routines, state, teams, roster, today) {
  return routines.map((routine) => nextRoutineStandup(routine, state, teams, roster, today)).filter(Boolean);
}

/** Adds tasks and grid blocks by ID so a retry can reuse the same occurrence. */
function applyRoutineEntries(state, plan) {
  const next = { ...state };
  const addTask = (date, task) => {
    const key = 'tasks-' + date;
    const tasks = next[key] || [];
    if (!tasks.some((existing) => String(existing.id) === String(task.id))) next[key] = [...tasks, task];
  };
  for (const { date, entry, task, prepTask, missingMain = true, missingPrep = true, blockSlots = entry.blockSlots } of plan) {
    if (missingMain) addTask(date, task);
    if (missingPrep && prepTask) addTask(entry.prepDate, prepTask);
    if (!blockSlots.length) continue;
    const key = 'time-' + date;
    const blocks = { ...next[key] };
    for (const { slot, itemId, eventStartMin, eventEndMin } of blockSlots) {
      const items = slotArr(blocks[slot]);
      if (!items.some((item) => String(item.itemId) === String(itemId))) {
        blocks[slot] = [...items, { itemId, text: task.text, source: task.source, routineId: task.routineId, routineDate: task.routineDate, eventStartMin, eventEndMin }];
      }
    }
    next[key] = blocks;
  }
  return next;
}

/** Removes open items linked to one occurrence while preserving completed items and their blocks. */
function removeOpenRoutineOccurrence(state, date, entry, viewedDate = date, routineId, preserveBefore = null) {
  const rows = routineOccurrenceRows(state, routineId, date, entry);
  const relatedIds = new Set([entry.taskId, entry.prepId, ...rows.map(row => row.task.id)].filter(isTaskId).map(String));
  const completedIds = new Set(rows.filter(row => row.completed).map(row => String(row.task.id)));
  let next = state;
  const ensure = () => { if (next === state) next = { ...state }; };
  const days = new Set([...Object.keys(state).filter(key => /^(?:tasks|time|deferred)-/.test(key)).map(key => key.slice(key.indexOf('-') + 1)),
    date, entry.prepDate, viewedDate].filter(Boolean));
  for (const day of days) {
    if (preserveBefore && day < preserveBefore) continue;
    const ids = new Set(rows.filter(row => row.day === day && !row.completed).map(row => String(row.task.id)));
    const shouldRemove = id => relatedIds.has(String(id)) && !completedIds.has(String(id));
    const tasksKey = 'tasks-' + day, timeKey = 'time-' + day, deferredKey = 'deferred-' + day;
    if (Array.isArray(state[tasksKey]) && ids.size) {
      ensure(); next[tasksKey] = state[tasksKey].filter(task => !ids.has(String(task.id)));
    }
    if (isRecord(state[timeKey])) {
      const entries = Object.entries(state[timeKey]).map(([slot, values]) => [slot, slotArr(values).filter(item => !shouldRemove(item.itemId))]);
      if (entries.some(([slot, values]) => values.length !== slotArr(state[timeKey][slot]).length)) {
        ensure(); next[timeKey] = Object.fromEntries(entries.filter(([, values]) => values.length));
      }
    }
    if (isRecord(state[deferredKey]) && Object.keys(state[deferredKey]).some(shouldRemove)) {
      ensure(); next[deferredKey] = Object.fromEntries(Object.entries(state[deferredKey]).filter(([id]) => !shouldRemove(id)));
    }
  }
  return next;
}

/** Only untouched future occurrences are removed on archive/edit/delete. Retain edited or completed occurrences. */
function routineOccurrenceTouched(state, routine, date, entry, today) {
  const expectedSlots=new Set((entry.blockSlots||[]).map(block=>block.slot));
  if(entry.taskId&&(state['done-'+date]||[]).map(String).includes(String(entry.taskId)))return true;
  if(expectedSlots.size&&Object.entries(state['time-'+date]||{}).some(([slot,items])=>!expectedSlots.has(slot)&&slotArr(items).some(item=>String(item.itemId)===String(entry.taskId))))return true;
  return routineOccurrenceRows(state, routine.id, date, entry).some(({ day, task, completed, prep }) => {
    const expected = prep ? tourPrepLabel(routine.title) : routine.kind === 'tour' ? tourDayLabel(routine.title, routine.startTime)
      : routine.kind === 'standup' ? 'Meeting: ' + routine.title : routine.title;
    return completed || day < today || task.notes?.trim() || task.webUrl || task.pinned || task.subtaskId ||
      task.subtaskMovedTo || task.deferSrcId || task.carrySrcId || task.text !== expected ||
      (task.priority && task.priority !== (prep ? 'High' : routineDefaultPriority(routine))) ||
      (task.dueDate && task.dueDate !== (prep ? entry.prepDate : date)) ||
      Object.hasOwn(state['deferred-' + day] || {}, task.id);
  });
}
function cleanPlannedRoutine(routine, today, state, setState) {
  if (!routine) return {};
  const generated = { ...routine.generated };
  // Older releases sometimes have linked projections but no generated entry.
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    for (const task of tasks) if (task.routineId === routine.id && isPlannerDate(task.routineDate)) {
      const date = task.routineDate;
      const entry = generated[date] || {};
      if (task.routineRole === 'prep' || task.text?.startsWith('Tour: Future Date Teams - '))
        generated[date] = { ...entry, prepId: entry.prepId || task.id, prepDate: entry.prepDate || key.slice(6) };
      else generated[date] = { ...entry, taskId: entry.taskId || task.id };
    }
  }
  const planned = [];
  for (const [date, entry] of Object.entries(generated)) {
    if (date < today) continue;
    if (routineOccurrenceTouched(state, routine, date, entry, today)) {
      generated[date] = { ...entry, retained: true };
    } else {
      planned.push([date, entry]);
      delete generated[date];
    }
  }
  if (planned.length) setState(current => planned.reduce((result, [date, entry]) =>
    routineOccurrenceTouched(result, routine, date, entry, today) ? result :
      removeOpenRoutineOccurrence(result, date, entry, date, routine.id, today), current));
  return generated;
}

/** Finds the preceding task list used by automatic carry-forward and Re-pull. */
