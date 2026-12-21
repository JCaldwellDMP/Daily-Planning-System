// ── Section 31: Daily Planner Root ──

/** Persist a checkpoint plus a wall-clock anchor, instead of accumulating a saved second counter.
 * Older running timers had no anchor; retain the greater of their stored elapsed and wall time.
 */
function plannerTimerIsRunning(state,day,key,now=Date.now()) {
  if(state[key+'Run-'+day]!==true||day!==localISO(new Date(now)))return false;
  const start=state[key+'Start-'+day],anchor=state[key+'Anchor-'+day];
  const valid=value=>Number.isFinite(value)&&value<=now&&localISO(new Date(value))===day;
  // Legacy sessions may have only a start or an anchor, but neither may point to a different day.
  return (valid(start)||valid(anchor))&&(start==null||valid(start))&&(anchor==null||valid(anchor));
}
function clearExpiredPlannerTimers(state,now=Date.now()) {
  let next=state;
  for(const [storageKey,running] of Object.entries(state)){
    const match=/^(.+)Run-(\d{4}-\d{2}-\d{2})$/.exec(storageKey);
    if(running!==true||!match)continue;
    const [,key,day]=match;
    if(plannerTimerIsRunning(state,day,key,now))continue;
    if(next===state)next={...state};
    // Discard only the unclosed timer, never previously recorded logs or other daily fields.
    next[storageKey]=false;next[key+'Ms-'+day]=0;
    next[key+'Start-'+day]=null;next[key+'Anchor-'+day]=null;
  }
  return next;
}
function plannerTimerElapsed(state, day, key, now) {
  const stored=Number(state[key+'Ms-'+day]);
  const base=Number.isFinite(stored)?Math.max(0,stored):0;
  if(state[key+'Run-'+day]!==true)return base;
  if(!plannerTimerIsRunning(state,day,key,now))return 0;
  const anchor=state[key+'Anchor-'+day];
  if(Number.isFinite(anchor))return base+Math.max(0,now-anchor);
  const start=state[key+'Start-'+day];
  return Math.max(base,Number.isFinite(start)?now-start:0);
}
function plannerRunningTimerDay(state,key,now=Date.now()) {
  const today=localISO(new Date(now));
  return plannerTimerIsRunning(state,today,key,now)?today:null;
}
function adjustPlannerTimer(state, day, key, delta, now) {
  if(!Number.isFinite(delta))return state;
  const fresh=clearExpiredPlannerTimers(state,now);
  if(day!==localISO(new Date(now)))return fresh;
  const running=plannerTimerIsRunning(fresh,day,key,now);
  return {...fresh,[key+'Ms-'+day]:Math.max(0,plannerTimerElapsed(fresh,day,key,now)+delta*60000),
    ...(running?{[key+'Anchor-'+day]:now}:{})};
}
function togglePlannerTimer(state, day, def, now, id) {
  state=clearExpiredPlannerTimers(state,now);
  if(day!==localISO(new Date(now)))return {state,log:null};
  const key = def.key;
  if (!plannerTimerIsRunning(state,day,key,now)) {
    return { state: { ...state, [key + 'Run-' + day]: true, [key + 'Start-' + day]: now,
      [key + 'Anchor-' + day]: now, [key + 'Ms-' + day]: plannerTimerElapsed(state, day, key, now) }, log: null };
  }
  const elapsed = plannerTimerElapsed(state, day, key, now);
  const duration = Math.round(elapsed / 60000);
  const savedStart = state[key + 'Start-' + day];
  const start = Number.isFinite(savedStart) ? savedStart : now - elapsed;
  const fmt = (ts) => {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  const log = duration > 0 ? { id, type: def.logType, timerId: def.id,
    startTime: fmt(start), endTime: fmt(now), duration } : null;
  const logKey = 'timerLogs-' + day;
  return { state: { ...state, [key + 'Ms-' + day]: 0, [key + 'Run-' + day]: false,
    [key + 'Start-' + day]: null, [key + 'Anchor-' + day]: null,
    [logKey]: log ? [...(state[logKey] || []), log] : state[logKey] || [] }, log };
}

// Owns daily task and schedule state, timers, summaries, and shared agent data. It also connects
// Settings actions to the storage and restore functions.

/**
 * TimerCtrl — individual timer control widget (Away / Training / Watchlist / Pull).
 * Displays elapsed milliseconds, start/stop toggle, and ±15s adjustment buttons.
 * @param {string} type - Timer type label (e.g. "Away", "Training").
 * @param {number} ms - Current elapsed milliseconds.
 * @param {boolean} running - True if this timer is currently ticking.
 * @param {string} color - Accent color for the timer display.
 * @param {Function} timerToggle - Start/stop toggle callback.
 * @param {Function} timerAdj - Adjust timer by ±ms callback.
 * @param {Function} flash - Flash a DOM element (passed from parent scope).
 * @param {boolean} isCompact - Compact layout mode flag.
 * @param {Function} fmtMs - Millisecond formatter (passed from parent scope).
 */
function TimerCtrl({
  type,
  label,
  ms,
  running,
  color,
  timerToggle,
  timerAdj,
  flash,
  isCompact,
  fmtMs,
  runningDay,
}) {
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', alignItems: 'center' } },
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function (e) {
          flash(e);
          timerAdj(type, -1);
        },
        style: {
          width: 20,
          height: 26,
          background: C.ca,
          border: '1px solid ' + C.bo,
          borderRadius: '4px 0 0 4px',
          color: C.tx,
          cursor: 'pointer',
          fontFamily: MO,
          fontSize: 13,
          padding: 0,
        },
      },
      '-'
    ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function (e) {
          flash(e);
          timerToggle(type);
        },
        style: {
          height: 26,
          padding: '0 8px',
          background: running ? color + '22' : C.ca,
          border: '1px solid ' + (running ? color : C.bo),
          borderLeft: 'none',
          borderRight: 'none',
          color: running ? color : C.tx,
          cursor: 'pointer',
          fontFamily: MO,
          fontSize: isCompact ? 10 : 11,
          minWidth: isCompact ? 90 : 110,
          transition: 'all .2s',
          whiteSpace: 'nowrap',
        },
        title: runningDay ? 'Stop and log today’s timer' : 'Start timer for today',
      },
      isCompact
        ? (label || type).slice(0, 3).toUpperCase()
        : label || type.charAt(0).toUpperCase() + type.slice(1),
      ': ',
      fmtMs(ms)
    ),
    /*#__PURE__*/ React.createElement(
      'button',
      {
        onClick: function (e) {
          flash(e);
          timerAdj(type, 1);
        },
        style: {
          width: 20,
          height: 26,
          background: C.ca,
          border: '1px solid ' + C.bo,
          borderRadius: '0 4px 4px 0',
          borderLeft: 'none',
          color: C.tx,
          cursor: 'pointer',
          fontFamily: MO,
          fontSize: 13,
          padding: 0,
        },
      },
      '+'
    )
  );
}
/** Tests a calendar day against a routine’s active dates and weekly or monthly recurrence. */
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

/** Uses the original planner day for completions saved before editable dates. */
function plannerCompletedDate(item, day) {
  return isPlannerDate(item.completedOn) ? item.completedOn : day;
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

/** Reads the selected date's task list, including older planner sessions. */
function plannerTasksForDate(state, date) {
  return state['tasks-' + date] || [
    ...(state['brain-' + date] || []).map((task) => ({ ...task, source: 'brain' })),
    ...(state['capture-' + date] || []).map((task) => ({ ...task, source: 'capture' })),
  ];
}

/** Restore a saved day in place or make explicit independent copies of its unfinished work. */
function restorePlannerHistory(state, summary, selectedDate, mode) {
  const sourceDate=summary?.dateKey;
  if(!isPlannerDate(sourceDate)||!isPlannerDate(selectedDate))return state;
  const snap=summary.snapshot;
  if(mode==='restore'){
    if(!snap||!Array.isArray(snap.tasks))return state;
    const next={...state,['tasks-'+sourceDate]:snap.tasks};
    for(const [field,key] of [['done','done'],['timeBlocks','time'],['deferred','deferred'],['notes','notes'],['timerLogs','timerLogs'],['dismissed','dismissed']]){
      if(Object.hasOwn(snap,field)&&snap[field]!=null)next[key+'-'+sourceDate]=snap[field];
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
  const done=new Set((snap?.done||[]).map(String));
  const sourceTasks=snap?.tasks||[];
  const items=snap?sourceTasks.filter(task=>!task.isMainTask&&!done.has(String(task.id))&&!task.subtaskMovedTo&&!task.backlogArchived):summary.undone||[];
  const current=plannerTasksForDate(state,selectedDate);
  const existing=new Set(current.map(task=>task.historyCopyKey).filter(Boolean));
  const result=[];
  const groups=new Map(current.filter(task=>task.isMainTask&&task.historyCopyGroup).map(task=>[task.historyCopyGroup,task.taskGroupId]));
  items.forEach((item,index)=>{
    const identity='history:'+sourceDate+':'+String(item.id??index)+':'+selectedDate;
    if(existing.has(identity))return;
    existing.add(identity);
    const {id,taskGroupId,subtaskId,isMainTask,subtaskMovedTo,completedOn,carrySrcId,carrySrcDate,deferSrcId,deferSrcDate,routineId,routineDate,routineRole,projectId,projectItemId,projectMilestoneId,meetingId,meetingActionId,backlogArchived,tourId,tourRole,tourDate,...details}=item;
    const copy={...details,id:nid(),historyCopyKey:identity,source:'capture',carried:false};
    if(taskGroupId&&subtaskId){
      const key='history-group:'+sourceDate+':'+String(taskGroupId)+':'+selectedDate;
      if(!groups.has(key)){
        const heading=sourceTasks.find(task=>task.isMainTask&&task.taskGroupId===taskGroupId);
        if(heading){
          const group=nid();groups.set(key,group);
          result.push({id:nid(),text:heading.text,priority:heading.priority||null,notes:heading.notes,taskGroupId:group,isMainTask:true,historyCopyGroup:key,source:'capture'});
        }
      }
      if(groups.has(key)){copy.taskGroupId=groups.get(key);copy.subtaskId=nid();}
    }
    result.push(copy);
  });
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
    .sort((a, b) => compareTodoTasks(a.item, b.item));
  const groups = plannerTaskGroupsForDate(state, today, today);
  const done = new Set((state['done-' + today] || []).map(String));
  const currentItems = (state['tasks-' + today] || []).filter((item) => !item.isMainTask && !done.has(String(item.id)));
  const pastDue = plannerPastDueRows(currentItems, groups, today, today)
    .map((row) => ({
      ...row, returnDate: row.item.subtaskMovedTo || state['deferred-' + row.day]?.[row.item.id],
    }))
    .sort((a, b) => compareTodoTasks(a.item, b.item));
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
  return { today, through, schedule: scheduleByDay.get(today), todayTasks, pastDue, priorityTasks, hires, openTraining, upcoming };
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
    Number(b.pinned) - Number(a.pinned) || rank(a.item) - rank(b.item) || compareTodoTasks(a.item, b.item));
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
function DailyLayoutDisclosure({ label, className = '', closeOnAction = false, children }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  return React.createElement('div', {
    className: 'dps-layout-disclosure ' + className, 'data-open': open,
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    },
    onKeyDown: (event) => {
      if (event.key !== 'Escape' || !open) return;
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    },
  },
    React.createElement('button', {
      className: 'dps-layout-trigger', type: 'button', ref: trigger, style: snapshotButtonStyle,
      'aria-expanded': open, onClick: () => setOpen((current) => !current),
    }, label),
    React.createElement('div', {
      className: 'dps-layout-disclosure-panel',
      onClick: closeOnAction ? () => { if (open) trigger.current?.focus(); setOpen(false); } : undefined,
    }, children)
  );
}

/** Presents the four planning summaries, with each row opening its source view. */
function PlannerSnapshot({ data, nowMin, isMobile, onOpen, onDigest }) {
  const { today, through, schedule, pastDue, priorityTasks, upcoming, hires, openTraining } = data;
  const [unscheduledOpen, setUnscheduledOpen] = useState(() =>
    store.getItem('dps-snapshot-unscheduled-open') !== 'false');
  const listHeight = isMobile ? 208 : 'clamp(208px, 27vh, 260px)';
  const badgeStyle = { background: C.ca, borderRadius: 4, padding: '2px 4px', fontSize: 10, whiteSpace: 'nowrap' };
  const training = [
    ...hires.map(({ hire, phase, next, ready }) => ({
      text: hire.name, detail: [phase, next].filter(Boolean).join(' · '), tab: 'new-hire', date: today, ready,
    })),
    ...openTraining.filter(({ date, remaining, hasSteps }) => (date && date <= through) || (hasSteps && !remaining.length))
      .map(({ agent, title, date, remaining, hasSteps }) => ({
        text: title, detail: [agent.name, hasSteps && !remaining.length ? 'Ready for sign-off' :
          [date && 'Start ' + fmtShortDate(date), remaining[0]?.text].filter(Boolean).join(' · ')].filter(Boolean).join(' · '),
        tab: 'dept-training', date: today, ready: hasSteps && !remaining.length,
      })),
  ].sort((a, b) => Number(b.ready) - Number(a.ready));
  const scheduleRow = (event) => ({
    text: event.text, detail: snapshotTime(event.start) + '–' + snapshotTime(event.end),
    badge: event.start <= nowMin && event.end > nowMin ? 'Now' : null,
    elapsed: event.end <= nowMin, tab: 'schedule', date: today,
  });
  const todaySchedule = schedule.filter((event) => event.end > nowMin).map(scheduleRow);
  const earlier = schedule.filter((event) => event.end <= nowMin).map(scheduleRow);
  const unscheduled = openTraining.filter(({ date, hasSteps, remaining }) =>
    !date && (!hasSteps || remaining.length > 0)
  ).map(({ agent, title, remaining }) => ({
    text: title, detail: [agent.name, remaining[0]?.text].filter(Boolean).join(' · '), tab: 'dept-training', date: today,
  }));
  const renderRow = (color) => ({ text, detail, priority, badge, pinned, tab, date, elapsed, nested, groupHeading }, rowIndex) => React.createElement(
    'button',
    {
      key: rowIndex, type: 'button', onClick: () => onOpen(tab, date),
      title: [text,snapshotPriorityReason({pinned,priority,badge}),detail].filter(Boolean).join(' — '),
      'aria-label': [text,snapshotPriorityReason({pinned,priority,badge}),detail].filter(Boolean).join(' — '),
      style: {
        display: 'flex', gap: 8, width: '100%', minHeight: nested ? 35 : groupHeading ? 36 : 52, alignItems: 'center', justifyContent: 'space-between',
        color: C.tx, padding: nested ? '5px 3px 5px 18px' : '7px 3px', background: 'none', border: 0, borderTop: nested ? 0 : '1px solid ' + C.bo,
        textAlign: 'left', font: 'inherit', cursor: 'pointer',
      },
    },
    React.createElement(
      'span', { style: { minWidth: 0, display: 'grid', gap: 2 } },
      React.createElement('span', { style: { fontSize: nested ? 12 : 13, fontWeight: groupHeading ? 600 : undefined, textDecoration: elapsed ? 'line-through' : undefined, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, nested ? React.createElement(React.Fragment,null,'\u21B3 ',todoTaskTitle(text)) : tab==='todo' ? todoTaskTitle(text) : text),
      detail && React.createElement('span', { style: { color: C.mu, fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, detail)
    ),
    (priority || badge || pinned) && React.createElement(
      'span', { style: { flexShrink: 0, maxWidth: '45%', display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 4 } },
      pinned && React.createElement('span', { style: { ...badgeStyle, color: C.yl } }, 'Pinned'),
      priority && React.createElement('span', { style: { ...badgeStyle, color: PD[priority] || C.mu } }, priority),
      badge && React.createElement('span', {
        style: { ...badgeStyle, color: badge === 'Past Due' ? C.rd : badge === 'Due today' ? C.yl : color },
      }, badge)
    )
  );
  const cards = [
    {
      title: 'Priorities', link: 'To-Do', tab: 'todo', color: C.or, empty: 'No active pinned tasks, High-priority tasks or deadlines due today.',
      rows: snapshotPriorityRows(priorityTasks),
    },
    {
      title: 'Today’s Schedule', link: 'Schedule', tab: 'schedule', color: C.bl, empty: 'No upcoming blocks today.',
      rows: todaySchedule, disclosure: { label: 'Earlier today', rows: earlier },
    },
    {
      title: 'Training', link: 'Training overview', tab: 'overview', color: C.pu, empty: 'No active new hires or upcoming training actions.',
      rows: training, disclosure: { label: 'Need to Schedule', rows: unscheduled,
        open: unscheduledOpen, onToggle: (event) => {
          const open = event.currentTarget.open;
          if (open === unscheduledOpen) return;
          setUnscheduledOpen(open);
          try { store.setItem('dps-snapshot-unscheduled-open', String(open)); } catch (error) {}
        },
      },
    },
    {
      title: 'Upcoming', link: 'View 14 days', tab: 'digest', color: C.te, empty: 'No upcoming items in the next 14 days.',
      rows: upcoming.map(({ text, date, kind, events, tab, agent, task }) => ({
        text, date: task && kind === 'Due' && task.scheduled !== date ? task.day : date, tab,
        detail: [fmtShortDate(date), events && snapshotTimeRanges(events),
          events && isPlannerDate(task?.item.dueDate) && task.item.dueDate !== date && 'Due ' + fmtShortDate(task.item.dueDate),
          agent?.name].filter(Boolean).join(' · '), badge: kind,
      })),
    },
  ];
  return React.createElement(
    'div', { style: { fontFamily: MO } },
    React.createElement(
      'div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 15 } },
      React.createElement(
        'div', null,
        React.createElement('h2', { style: { margin: '0 0 5px', fontSize: 20 } }, 'Snapshot'),
        React.createElement('div', { style: { color: C.mu, fontSize: 12 } },
          new Date(today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))
      ),
      React.createElement('button', {
        type: 'button', onClick: onDigest,
        style: { ...snapshotButtonStyle, color: C.or, borderColor: C.or + '75', background: C.or + '18', padding: '7px 11px' },
      }, 'Today’s Digest')
    ),
    React.createElement('div', {
      className: 'dps-snapshot-grid',
    }, cards.map(({ title, link, tab, color, rows, empty, disclosure }) => React.createElement(
      'section',
      {
        key: title, 'aria-label': title,
        style: { minWidth: 0, background: C.su, border: '1px solid ' + C.bo, borderRadius: 8, padding: '12px 14px' },
      },
      React.createElement(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 } },
        React.createElement('h3', { style: { color, margin: 0, fontSize: 14, flex: 1 } }, title),
        (tab === 'todo' ? priorityTasks.length : rows.length) > 5 && React.createElement('span', { style: { color: C.mu, fontSize: 10 } }, (tab === 'todo' ? priorityTasks.length : rows.length) + ' items'),
        tab === 'todo' && pastDue.length > 0 && React.createElement('button', {
          type: 'button', onClick: () => onOpen('todo', today, true),
          style: { ...snapshotButtonStyle, color: C.rd, borderColor: C.rd + '55' },
        }, pastDue.length + ' Past Due'),
        React.createElement('button', {
          type: 'button', onClick: tab === 'digest' ? onDigest : () => onOpen(tab, today),
          style: snapshotButtonStyle, 'aria-label': link + ' from ' + title,
        }, link)
      ),
      React.createElement(
        'div',
        {
          ...((tab === 'todo' ? priorityTasks.length : rows.length) > 4 && { role: 'region', 'aria-label': title + ' items', tabIndex: 0 }),
          style: {
            maxHeight: listHeight, overflowY: 'auto', overscrollBehaviorY: 'contain', scrollbarGutter: 'stable',
            padding: '0 3px',
          },
        },
        rows.length === 0 && React.createElement('div', { style: { color: C.mu, padding: '12px 0', fontSize: 12 } }, empty),
        rows.map((row, index) => row.groupHeading
          ? React.createElement('div', { key: row.id, style: { borderLeft: '2px solid ' + C.bo, paddingLeft: 4 } },
            renderRow(color)(row, index), row.children.map(renderRow(color)))
          : renderRow(color)(row, index))
      ),
      disclosure?.rows.length > 0 && React.createElement('details', {
        open: disclosure.open, onToggle: disclosure.onToggle,
        style: { marginTop: 8, padding: '4px 3px', borderTop: '1px solid ' + C.bo },
      },
        React.createElement('summary', {
          style: { cursor: 'pointer', padding: '6px 0', fontSize: 12, color },
        }, disclosure.label + ' (' + disclosure.rows.length + ')'),
        React.createElement('div', {
          style: { maxHeight: listHeight, overflowY: 'auto', overscrollBehaviorY: 'contain' },
        }, disclosure.rows.map(renderRow(color)))
      )
    )))
  );
}

/** Keeps editable previews for both name settings and copies only the selected preview. */
function TodayDigestModal({ previews, onClose }) {
  const [useAliases, setUseAliases] = useState(false);
  const [drafts, setDrafts] = useState(previews);
  const [status, setStatus] = useState('');
  const mode = useAliases ? 'withAliases' : 'withShortNames';
  const draft = drafts[mode];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      onClose();
    } catch (error) {
      setStatus('Clipboard access is unavailable. Select and copy the text in the preview.');
    }
  };
  return React.createElement(
    Modal, { onClose, width: 760 },
    React.createElement(
      'section', {
        role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'dps-digest-title', style: { padding: 16 },
        onKeyDown: (event) => { if (event.key === 'Escape') onClose(); },
      },
      React.createElement(
        'div', { style: { display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' } },
        React.createElement('h2', { id: 'dps-digest-title', style: { margin: 0, fontSize: 18 } }, 'Today’s Digest'),
        React.createElement('button', { type: 'button', onClick: onClose, style: snapshotButtonStyle }, 'Close')
      ),
      React.createElement(
        'label', { style: { display: 'flex', alignItems: 'center', gap: 6, margin: '10px 0 4px', fontSize: 12 } },
        React.createElement('input', {
          type: 'checkbox', checked: useAliases, style: { accentColor: C.or },
          onChange: (event) => { setUseAliases(event.target.checked); setStatus(''); },
        }),
        'Use aliases'
      ),
      React.createElement('p', { style: { color: C.mu, fontSize: 11, margin: '4px 0 9px' } },
        useAliases ? 'Review notes before copying.'
          : 'DPS shortens names it recognizes to first name and last initial. Review notes before copying.'),
      React.createElement('textarea', {
        'aria-label': 'Digest preview', value: draft, autoFocus: true, spellCheck: false,
        onChange: (event) => {
          const value = event.target.value;
          setDrafts((current) => ({ ...current, [mode]: value }));
          setStatus('');
        },
        style: {
          width: '100%', height: 'min(48vh, 420px)', padding: 10, boxSizing: 'border-box', color: C.tx, font: 'inherit',
          fontSize: 12, lineHeight: 1.5, background: C.bg, border: '1px solid ' + C.bo, borderRadius: 6, resize: 'vertical',
        },
      }),
      React.createElement(
        'div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8 } },
        React.createElement('button', {
          type: 'button', disabled: !draft.trim(), onClick: copy,
          style: { ...snapshotButtonStyle, color: C.or, borderColor: C.or + '75' },
        }, 'Copy digest'),
        React.createElement('span', { role: 'status', style: { fontSize: 11, color: C.mu } }, status)
      )
    )
  );
}

/**
 * DailyPlanner — root application component for the Daily Planning System.
 * Owns all top-level state (tasks, agents, projects, timers, settings),
 * manages date navigation and routes the main tab bar:
 * Collect → Schedule → WrapUp → Notes → Stats → Projects → Training → Department.
 */
function DailyPlanner({ onClearSampleSession }) {
  const [clock, setClock] = useState(() => new Date());
  const TODAY = localISO(clock);
  const nowMin = clock.getHours() * 60 + clock.getMinutes();
  const w = useWindowWidth();
  const isMobile = w < 700;
  const isCompact = w < 1050;
  const [ds, setDs] = useState(TODAY);
  const [collapsedGroups, setCollapsedGroups] = useState(new Set());
  const [todoJump, setTodoJump] = useState(null);
  const [tab, setTab] = useState('snapshot');
  const [projectToOpen, setProjectToOpen] = useState(null);
  const [lastProjectView, setLastProjectView] = useState('projects');
  useEffect(() => {
    if (tab === 'projects' && projectToOpen != null) setProjectToOpen(null);
    if (tab === 'projects' || tab === 'dept-projects') setLastProjectView(tab);
  }, [tab, projectToOpen]);
  const [sd, setSd] = useState(() => initDay(TODAY));
  const sdRef = useRef(sd);
  useEffect(
    function () {
      sdRef.current = sd;
    },
    [sd]
  );
  const [sums, setSums] = useState({});
  const [idx, setIdx] = useState([]); // Refs keep sums/idx current inside callbacks without needing them as deps
  const sumsRef = useRef({});
  const idxRef = useRef([]);
  useEffect(() => {
    sumsRef.current = sums;
  }, [sums]);
  useEffect(() => {
    idxRef.current = idx;
  }, [idx]);
  const [fontScale, setFontScale] = useState(() => {
    try {
      return parseFloat(store.getItem('dps-fontscale') || '1');
    } catch (e) {
      return 1;
    }
  });
  const adjFont = (delta) =>
    setFontScale((p) => {
      const n = Math.min(1.6, Math.max(0.8, parseFloat((p + delta).toFixed(1))));
      try {
        store.setItem('dps-fontscale', String(n));
      } catch (e) {}
      return n;
    });
  const [appMode, setAppMode] = useState('schedule');
  const scheduleHeaderRef = useRef(null);
  const [quickSavePending, setQuickSavePending] = useState(false);
  const [quickSaveStatus, setQuickSaveStatus] = useState('');
  const [trainingDepartmentView, setTrainingDepartmentView] = useState('training');
  const [departmentView, setDepartmentView] = useState('roster');
  const [editBlockSlot, setEditBlockSlot] = useState(null);
  useLayoutEffect(() => {
    setEditBlockSlot(null);
  }, [appMode, tab, ds]);

  // ── Feature visibility flags (render-only; persisted per-browser) ──────────
  const [features, setFeatures] = useState(() => loadFeatures());
  /** updateFeature — toggle one feature's visibility and persist to dps-features. */
  const updateFeature =
    (key, val) => {
      setFeatures((p) => {
        const n = { ...p, [key]: val };
        saveFeatures(n);
        return n;
      });
      if (!val && key === 'projects' && tab === 'projects') setTab(features.deptProjects ? 'dept-projects' : 'snapshot');
      if (!val && key === 'deptProjects' && tab === 'dept-projects') setTab(features.projects ? 'projects' : 'snapshot');
      if (!val && key === 'meetings' && tab === 'meetings') setTab('collect');
      if (!val && key === 'observationLog') setShowObsLog(false);
    };
  const [tours, setTours] = useState(() => loadTours());
  const [routines, setRoutines] = useState(() => loadRoutines());
  const saveOneTimeTour = updated => {
    const old = tours.find(tour => tour.id === updated.id);
    const today = localISO();
    let candidate = updated;
    if (old) {
      // If historical/edited artifacts need retention, preserve them and keep the old identity
      // when the date is unchanged. An edited date is a new occurrence with a new stable ID.
      if (old.date !== updated.date)
        candidate = { ...updated, taskIds: [] };
      else candidate = { ...updated, taskIds: old.taskIds || [] };
    }
    const nextTours = old ? tours.map(tour => tour.id === updated.id ? candidate : tour) : [...tours, candidate];
    const preview = repairOneTimeTours(old ? cleanOneTimeTour(sdRef.current, old, today) : sdRef.current, nextTours, today);
    setSd(current => repairOneTimeTours(old ? cleanOneTimeTour(current, old, today) : current, nextTours, today).state);
    setTours(preview.tours); saveTours(preview.tours);
  };
  const archiveOneTimeTour = (tour, archived) => {
    const today = localISO();
    const next = tours.map(entry => entry.id === tour.id ? { ...entry, archived } : entry);
    if (archived) {
      setSd(current => cleanOneTimeTour(current, tour, today));
      setTours(next); saveTours(next);
    } else {
      const preview = repairOneTimeTours(sdRef.current, next, today);
      setSd(current => repairOneTimeTours(current, next, today).state);
      setTours(preview.tours); saveTours(preview.tours);
    }
  };
  const deleteOneTimeTour = tour => {
    const next = tours.filter(entry => entry.id !== tour.id);
    setSd(current => cleanOneTimeTour(current, tour, localISO()));
    setTours(next); saveTours(next);
  };
  const generateRoutinesForDate = useCallback((date, entries) => {
    const today = localISO();
    const plan = planRoutineEntries(sdRef.current, entries, date, today);
    if (!plan.length) return;
    setSd((current) => applyRoutineEntries(current, plan));
    const next = entries.map((routine) => {
      const generated = { ...routine.generated };
      const additions = plan.filter((occurrence) => occurrence.routine.id === routine.id);
      if (!additions.length) return routine;
      additions.forEach(({ date, entry }) => { generated[date] = entry; });
      return { ...routine, generated };
    });
    setRoutines(next);
    saveRoutines(next);
  }, []);

  const saveRoutineEdit = (updated, old, keepOccurrences) => {
    const generated = keepOccurrences ? old.generated || {} : cleanPlannedRoutine(old, localISO(), sdRef.current, setSd);
    const saved = { ...updated, title: updated.title.trim(), generated };
    if (saved.kind === 'standup') saved.standupSince = old?.kind === 'standup' ? old.standupSince || old.startDate : localISO();
    const next = old ? routines.map((entry) => entry.id === saved.id ? saved : entry) : [...routines, saved];
    routinesGenDateRef.current = null;
    setRoutines(next);
    saveRoutines(next);
  };
  const archiveRoutine = (id, archived) => {
    const next = routines.map((routine) => {
      if (routine.id !== id) return routine;
      const generated = archived
        ? cleanPlannedRoutine(routine, localISO(), sdRef.current, setSd) : routine.generated;
      return { ...routine, archived, generated };
    });
    if (!archived) routinesGenDateRef.current = null;
    setRoutines(next);
    saveRoutines(next);
  };
  const deleteRoutineById = (id) => {
    cleanPlannedRoutine(routines.find((routine) => routine.id === id), localISO(), sdRef.current, setSd);
    const next = routines.filter((routine) => routine.id !== id);
    setRoutines(next);
    saveRoutines(next);
  };
  const migrateAgents = () => {
    try {
      const existing = store.getItem('dps-agents');
      if (existing) return JSON.parse(existing).map(sanitizeAgent); // Legacy key migration (dps-hires / dps-alumni)
      const hires = JSON.parse(store.getItem('dps-hires') || '[]');
      const alumni = JSON.parse(store.getItem('dps-alumni') || '[]');
      if (hires.length > 0 || alumni.length > 0) {
        const legacyMerged = [
          ...hires.map(function (h) {
            return sanitizeAgent({ ...h, status: 'trainee' });
          }),
          ...alumni.map(function (a) {
            return sanitizeAgent({ ...a, status: 'active' });
          }),
        ];
        store.setItem('dps-agents', JSON.stringify(legacyMerged));
        store.removeItem('dps-hires');
        store.removeItem('dps-alumni');
        return legacyMerged;
      } // No saved roster is available.
      return [];
    } catch (e) {
      return [];
    }
  };
  const [agents, setAgentsRaw] = useState(function () {
    return migrateAgents();
  });
  const setAgents = update => setAgentsRaw(current=>recordCoverageHistory(current,typeof update==='function'?update(current):update,localISO()));
  const [departmentConfig, setDepartmentConfig] = useState(() => {
    try {
      const saved = JSON.parse(store.getItem('dps-departments') || 'null');
      return isDepartmentConfig(saved) ? saved : DEFAULT_DEPARTMENT_CONFIG;
    } catch (error) {
      return DEFAULT_DEPARTMENT_CONFIG;
    }
  });
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(() =>
    store.getItem('dps-department-selection') || TECH_SUPPORT_ID);
  React.useLayoutEffect(() => {
    if (departmentConfig !== DEFAULT_DEPARTMENT_CONFIG) store.setItem('dps-departments', JSON.stringify(departmentConfig));
  }, [departmentConfig]);
  const selectDepartment = (id) => {
    setSelectedDepartmentId(id);
    try {
      store.setItem('dps-department-selection', id);
    } catch (error) {}
  };
  const saveDepartmentAssignments = (id, membership) => setAgents((current) =>
    current.map((person) => person.id === id ? { ...person, ...membership } : person));
  const editDepartmentAssignment = (departmentId, id, changes) => setAgents((current) =>
    current.map((person) => String(person.id) === id && belongsToDepartment(person, departmentId, departmentConfig.departments)
      ? updateDepartmentAssignment(person, departmentId, changes) : person));
  const setDepartmentSeats = (departmentId, changes, removedSeatId) => setAgents((current) =>
    assignDepartmentSeats(current, departmentId, departmentConfig.departments, changes, removedSeatId));
  const deleteDepartment = async (id, replacementId) => {
    const { departments } = departmentConfig;
    if (id === TECH_SUPPORT_ID || id === replacementId ||
      !departments.some((department) => department.id === id) ||
      !departments.some((department) => department.id === replacementId)) {
      throw new Error('Choose a custom department and a valid replacement home.');
    }
    if (!sampleSession && FolderIO.isActive()) {
      try {
        await FolderIO.writeBackup('manual');
      } catch (error) {
        throw new Error('DPS could not save a recovery backup. The department is still available.');
      }
    }
    const coverageKey = 'dps-department-coverage';
    const coverage = JSON.parse(store.getItem(coverageKey) || '{}');
    if (Object.hasOwn(coverage, id)) {
      const { [id]: removed, ...remaining } = coverage;
      store.setItem(coverageKey, JSON.stringify(remaining));
    }
    setAgents((current) => current.map((person) => removeDepartmentFromPerson(person, id, replacementId)));
    setDepartmentConfig((current) => ({
      ...current, departments: current.departments.filter((department) => department.id !== id),
    }));
    if (selectedDepartmentId === id) selectDepartment(replacementId);
  };
  syncSupColors(agents); // supervisor-name -> team color registry (idempotent)
  const activeAgents = agents.filter(function (a) {
    return a.status === 'active';
  });
  const inactiveAgents = agents.filter(function (a) {
    return a.status === 'inactive';
  });
  const [localReady, setLocalReady] = useState(function () {
    return store.getItem('dps-local-ready') === '1';
  });
  const startFresh = function () {
    try {
      store.setItem('dps-local-ready', '1');
    } catch (e) {}
    setLocalReady(true);
  }; // Auto-roll scheduled inactive dates and team transfers on page load
  useEffect(
    function () {
      if (agents.length === 0) return;
      var today = localISO();
      var changed = false; // First pass: fire team transfers
      var next = agents.map(function (a) {
        if (a.transferTeamDate && a.transferTeamDate <= today && a.transferSupervisorTo && a.supervisor) {
          // find agents on this supervisor's team and reassign
          return a;
        }
        return a;
      }); // Collect supervisors whose transfer date has arrived
      var pendingTransfers = {};
      next.forEach(function (a) {
        if (a.transferTeamDate && a.transferTeamDate <= today && a.transferSupervisorTo) {
          pendingTransfers[a.name] = a.transferSupervisorTo;
        }
      });
      if (Object.keys(pendingTransfers).length > 0) {
        changed = true;
        next = next.map(function (a) {
          if (a.supervisor && pendingTransfers[a.supervisor]) {
            return { ...a, supervisor: pendingTransfers[a.supervisor] };
          } // Clear transferTeamDate on the supervisor after firing
          if (pendingTransfers[a.name] !== undefined) {
            return { ...a, transferTeamDate: null, transferSupervisorTo: null };
          }
          return a;
        });
      } // Second pass: fire scheduled inactives
      next = next.map(function (a) {
        if (a.scheduledInactiveDate && a.scheduledInactiveDate <= today && a.status !== 'inactive') {
          changed = true;
          return { ...a, status: 'inactive', scheduledInactiveDate: null };
        }
        return a;
      }); // Third pass: fire pending promotions (and apply the promoted supervisor's team assignments)
      var promoAssign = [];
      next = next.map(function (a) {
        if (a.pendingPromotion && a.pendingPromotion.date && a.pendingPromotion.date <= today) {
          changed = true;
          var p = a.pendingPromotion;
          if (p.role === 'supervisor' && p.assignedIds && p.assignedIds.length)
            promoAssign.push({ sup: a.name, color: p.teamColor, ids: p.assignedIds });
          return promoteAgentRecord(a, p);
        }
        return a;
      });
      promoAssign.forEach(function (pa) {
        pa.ids.forEach(function (aid) {
          var idx = next.findIndex(function (x) {
            return String(x.id) === String(aid);
          });
          if (idx >= 0) {
            next[idx] = { ...next[idx], supervisor: pa.sup, team: pa.color || next[idx].team };
          }
        });
      }); // Fifth pass: fire prehire -> trainee auto-transition on start/hire date
      next = next.map(function (a) {
        if (a.status === 'prehire' && a.startDate && a.startDate <= today) {
          changed = true;
          return { ...a, status: 'trainee' };
        }
        return a;
      });
      if (changed) {
        setAgents(next);
      }
    },
    [agents.length]
  );
  const updateAgent = (updated, assignmentEdit) => {
    setAgents((current) => current.map((person) => {
      if (person.id !== updated.id) return person;
      const next = { ...updated, homeDepartmentId: person.homeDepartmentId, departmentAssignments: person.departmentAssignments };
      if (!assignmentEdit || !belongsToDepartment(person, assignmentEdit.departmentId, departmentConfig.departments)) return next;
      return updateDepartmentAssignment(next, assignmentEdit.departmentId, assignmentEdit.changes);
    }));
  }; // Called by the Training Outline after a day is added: re-runs sanitizeAgent over every record (exactly what a page load does)
  // so each hire gets its blank, unchecked record for the new day right away instead of after the next reload.
  const resanitizeAgents = function () {
    setAgents(function (prev) {
      var next = prev.map(sanitizeAgent);
      return next;
    });
  };
  const addAgent = function (a) {
    var entry = { id: nid(), date: localISO(), type: 'auto', text: 'Agent record created.' };
    var withHistory = { ...a, homeDepartmentId: a.homeDepartmentId || TECH_SUPPORT_ID,
      agentHistory: [...(a.agentHistory || []), entry] };
    setAgents(function (prev) {
      var next = [...prev, withHistory];
      return next;
    });
  };
  const deleteAgent = function (id) {
    setAgents(function (prev) {
      var next = prev.filter(function (a) {
        return a.id !== id;
      });
      return next;
    });
  };
  const graduateAgent = function (id) {
    setAgents(function (prev) {
      var entry = {
        id: nid(),
        date: localISO(),
        type: 'auto',
        text: 'Graduated from training to active status.',
      };
      var gradDay = localISO();
      var next = prev.map(function (a) {
        return a.id === id
          ? activateHeldQueues(
              {
                ...a,
                status: 'active',
                queues: { ...a.queues, programming: { active: true, date: gradDay } },
                agentHistory: [...(a.agentHistory || []), entry],
              },
              gradDay
            )
          : a;
      });
      return next;
    });
  };
  const deactivateAgent = function (id) {
    setAgents(function (prev) {
      var entry = { id: nid(), date: localISO(), type: 'auto', text: 'Set to inactive.' };
      var next = prev.map(function (a) {
        return a.id === id
          ? { ...a, status: 'inactive', agentHistory: [...(a.agentHistory || []), entry] }
          : a;
      });
      return next;
    });
  };
  const reactivateAgent = function (id) {
    setAgents(function (prev) {
      var next = prev.map(function (a) {
        return a.id === id ? { ...a, status: 'active' } : a;
      });
      return next;
    });
  };
  const [showHist, setShowHist] = useState(false);
  const [digest, setDigest] = useState(null);
  const [pastDueFilterDate, setPastDueFilterDate] = useState(null);
  useEffect(() => {
    if (pastDueFilterDate && (ds !== pastDueFilterDate || tab !== 'todo' || appMode !== 'schedule')) {
      setPastDueFilterDate(null);
    }
  }, [ds, tab, appMode, pastDueFilterDate]);
  const [showTL, setShowTL] = useState(false);
  const [trainingTimerTarget, setTrainingTimerTarget] = useState(null);
  const attachableTrainingEntry = trainingTimerTarget &&
    recordedTrainingTimer(sd, trainingTimerTarget.date, trainingTimerTarget.id);
  const [showRest, setShowRest] = useState(false);
  const [showFullBackup, setShowFullBackup] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showObsLog, setShowObsLog] = useState(false);
  const [showKwEditor, setShowKwEditor] = useState(false);
  const [apptKeywords, setApptKeywords] = useState(loadApptKeywords);
  const [blockDefaults, setBlockDefaults] = useState(loadBlockDefaults);
  const [dateInp, setDateInp] = useState(inputFmt(TODAY));
  const [storOk, setStorOk] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [endTime, setEndTime] = useState('17:00');
  const plannerPersistencePausedRef = useRef(false);
  // Only the display refreshes each second; persisted timer state changes on explicit actions.
  const [, setTimerDisplayTick] = useState(0);
  const calRef = useRef(null);
  const dk = (k) => `${k}-${ds}`;
  const gd = (k) => sd[dk(k)];
  const upd = useCallback((k, v) => {
    setSd((current) => {
      const key = `${k}-${ds}`;
      const next = { ...current, [key]: v };
      if (k !== 'done') return next;
      const doneIds = new Set(v.map(String));
      const reopened = new Set((current[key] || []).map(String).filter((id) => !doneIds.has(id)));
      if (reopened.size) {
        const tasks = plannerTasksForDate(current, ds);
        if (tasks.some((task) => task.completedOn && reopened.has(String(task.id)))) {
          next['tasks-' + ds] = tasks.map((task) => {
            if (!task.completedOn || !reopened.has(String(task.id))) return task;
            const { completedOn, ...openTask } = task;
            return openTask;
          });
        }
      }
      return removeCompletedCarryovers(next);
    });
  }, [ds]);
  const addTimeBlockForDate = useCallback(function (date, slot, blockItem) {
    setSd(function (p) {
      var key = 'time-' + date;
      var cur = p[key] || {};
      var existing = slotArr(cur[slot] || []);
      return Object.assign({}, p, { [key]: Object.assign({}, cur, { [slot]: [...existing, blockItem] }) });
    });
  }, []);
  const removeTimeBlockIds = useCallback(function (date, ids) {
    setSd(function (p) {
      var key = 'time-' + date;
      var cur = p[key] || {};
      var nb = {};
      Object.keys(cur).forEach(function (slot) {
        var filtered = slotArr(cur[slot]).filter(function (item) {
          return ids.indexOf(String(item.itemId)) === -1;
        });
        if (filtered.length > 0) nb[slot] = filtered;
      });
      return Object.assign({}, p, { [key]: nb });
    });
  }, []);
  const upsertDeptTimerLog = useCallback((id, start, end, duration, savedDate) => {
    setSd((current) => saveLinkedTrainingTimerLog(current, id, start, end, duration, savedDate));
  }, []);
  const removeDeptTimerLog = useCallback((id, savedDate) => {
    setSd((current) => removeLinkedTrainingTimerLog(current, id, savedDate));
  }, []);
  const dayTasks = plannerTasksForDate(sd, ds);
  const backlog = React.useMemo(()=>plannerOpenBacklog(sd, TODAY),[sd,TODAY]);
  const tasks = plannerWorkItems(dayTasks);
  const dismissed = gd('dismissed') || [];
  const timeBlocks = Object.fromEntries(Object.entries(gd('time') || {}).filter(([, v]) => v != null));
  const done = gd('done') || [];
  const deferred = gd('deferred') || {};
  const notes = gd('notes') || [];
  const allNotes = Object.entries(sd)
    .filter(([k]) => k.startsWith('notes-'))
    .flatMap(([, v]) => (Array.isArray(v) ? v : []))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const handleUpdateAllNotes = (updated) => {
    const byDay = {};
    updated.forEach((n) => {
      const d = n.createdAt ? n.createdAt.split('T')[0] : ds;
      if (!byDay[d]) byDay[d] = [];
      byDay[d].push(n);
    });
    setSd((p) => {
      const u = { ...p };
      Object.keys(p)
        .filter((k) => k.startsWith('notes-'))
        .forEach((k) => {
          u[k] = byDay[k.replace('notes-', '')] || [];
        });
      Object.keys(byDay).forEach((d) => {
        u[`notes-${d}`] = byDay[d];
      });
      return u;
    });
  };
  const timerLogs = gd('timerLogs') || [];
  const [timerDefs, setTimerDefsState] = useState(loadTimerDefs);
  const updateTimerDefs = (defs) => {
    setTimerDefsState(defs);
    saveTimerDefs(defs);
  };
  const timerNow = Date.now();
  const timerToday=localISO(new Date(timerNow));
  const timerMs = (d) => plannerTimerElapsed(sd, ds, d.key, timerNow);
  const timerRunningDay = d => plannerRunningTimerDay(sd, d.key, timerNow);
  const timerRun = d => Boolean(timerRunningDay(d));
  const timerControlDay = d => timerToday;
  const hasRunningTimer = timerDefs.some(timerRun);
  const awayMs = plannerTimerElapsed(sd, ds, 'away', timerNow);
  const trainMs = plannerTimerElapsed(sd, ds, 'train', timerNow);
  const watchMs = plannerTimerElapsed(sd, ds, 'watch', timerNow);
  const pullMs = plannerTimerElapsed(sd, ds, 'pull', timerNow);
  const awayRun = gd('awayRun') || false;
  const trainRun = gd('trainRun') || false;
  const watchRun = gd('watchRun') || false;
  const pullRun = gd('pullRun') || false;
  const timerLogMs = (d) =>
    timerLogs.filter((r) => r.type === d.logType).reduce((s, r) => s + (parseInt(r.duration) || 0), 0) *
    60000;
  const timerActive = d => timerMs(d) > 0 || plannerTimerIsRunning(sd,ds,d.key,timerNow) || timerLogs.some(r=>r.type===d.logType);
  const visibleTimerDefs = timerDefs.filter(d => timerVisibleOn(d, ds, timerActive(d)));
  const headerTimerDefs = timerDefs.filter(d=>timerRun(d)||timerVisibleOn(d,timerToday,plannerTimerElapsed(sd,timerToday,d.key,timerNow)>0||(sd['timerLogs-'+timerToday]||[]).some(row=>row.type===d.logType)));
  const timerMsMap = Object.fromEntries(timerDefs.map((d) => [d.id, timerMs(d)]));
  const timerMsSig = timerDefs.map((d) => timerMs(d)).join(',');
  const lastSumDate = idx
    .filter(Boolean)
    .filter((d) => d < TODAY && sums[d])
    .sort().slice(-1)[0]; // Most recent past day that actually has task data
  const lastTaskDate = latestTaskDayBefore(sd, TODAY);
  // Only show triage panel if summary date matches the most recent task date.
  // If there's a more recent day with tasks but no WrapUp summary, auto-carry
  // already handled it — showing the older summary would display stale tasks.
  const lastDate = lastSumDate && lastSumDate === lastTaskDate ? lastSumDate : null;
  const lastSum = lastDate ? sums[lastDate] : null;
  const plannerExportJson = () => JSON.stringify(
    { version: 2, savedAt: new Date().toISOString(), sd, sums, summaryIndex: idx },
    null, 2
  );
  useEffect(() => {
    const tick = () => setClock(new Date());
    const ms = 60000 - (Date.now() % 60000);
    let iv;
    const to = setTimeout(() => {
      tick();
      iv = setInterval(tick, 60000);
    }, ms);
    return () => {
      clearTimeout(to);
      clearInterval(iv);
    };
  }, []);
  useEffect(() => {
    setEndTime('17:00');
  }, [TODAY]); // Ref guard: prevents re-running routine generation for the same date after setRoutines
  // triggers a re-render (avoids the infinite-loop that would result from routines in deps).
  const routinesGenDateRef = useRef(null);
  useEffect(
    function () {
      if (!storageReady) return;
      if (routinesGenDateRef.current === ds) return;
      routinesGenDateRef.current = ds;
      generateRoutinesForDate(ds, routines);
    },
    [ds, storageReady, routines, generateRoutinesForDate]
  ); // Startup repair: rebuild missing tour artifacts for upcoming tours
  // Handles previously incomplete tour records saved by older releases
  const tourRepairRef = useRef(false);
  useEffect(() => {
    if (!storageReady || tourRepairRef.current) return;
    tourRepairRef.current = true;
    const result = repairOneTimeTours(sdRef.current, tours, localISO());
    setSd(current => repairOneTimeTours(current, tours, localISO()).state);
    if (result.tours !== tours) { setTours(result.tours); saveTours(result.tours); }
  }, [storageReady, tours]);
  useEffect(() => {
    if (!storageReady) return;
    setSd((state) => restoreSameDayTourTasks(state, tours, TODAY));
  }, [storageReady, tours, TODAY]);
  useEffect(() => {
    if (!storageReady) return;
    setSd((state) => resolveTaskDeferrals(state, ds, TODAY));
  }, [ds, TODAY, storageReady]);

  // ── Carry-forward: carry incomplete tasks from most recent past day only ──────
  const carryTasks = sd['tasks-' + lastTaskDate];
  const carryDone = sd['done-' + lastTaskDate];
  const carryDeferred = sd['deferred-' + lastTaskDate];
  useEffect(() => {
    if (!storageReady) return;
    setSd((state) => carryOpenPlannerTasks(state, TODAY));
  }, [storageReady, TODAY, lastTaskDate, carryTasks, carryDone, carryDeferred]);
  // Header countdowns use today's schedule even when the planner is showing a different date.
  const todayBlocks = sd[`time-${TODAY}`] || {};
  const getItemText = (i) => (typeof i === 'string' ? i : (i || {}).text || '').trim().toLowerCase();
  const lunchSlot = ALL_TIME_SLOTS.find((s) =>
    slotArr(todayBlocks[s]).some((i) => getItemText(i).startsWith('lunch'))
  );
  const lunchMin = lunchSlot ? slotToMin(lunchSlot) : null;
  const lunchDiff = lunchMin !== null ? Math.max(0, lunchMin - nowMin) : null;
  const lunchCd =
    lunchDiff !== null
      ? String(Math.floor(lunchDiff / 60)).padStart(2, '0') + ':' + String(lunchDiff % 60).padStart(2, '0')
      : null;
  const apptEvents = buildAppointmentEvents(todayBlocks, apptKeywords);
  const appointment = selectAppointmentCountdown(apptEvents, nowMin);
  const nextEvent = appointment.main;
  const nextEvent2 = appointment.next;
  const apptDiff = appointment.difference;
  const formatCountdown = minutes => minutes === null ? null : String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
  const apptCd = formatCountdown(apptDiff);
  const apptCd2 = formatCountdown(appointment.nextDifference);
  const defaultApptTitle = apptKeywords.length ? apptKeywords[0].icon + ' ' + apptKeywords[0].label : '📋 NEXT MEETING IN';
  const apptBoxTitle = appointment.inMeeting ? '📋 IN MEETING · ENDS IN' : nextEvent ? nextEvent.title : defaultApptTitle;
  const shiftCountdown = plannerShiftCountdown(endTime, nowMin);
  const endCd = shiftCountdown.text;
  useEffect(() => {
    if (!hasRunningTimer) return;
    const iv = setInterval(() => setTimerDisplayTick((tick) => tick + 1), 1000);
    return () => clearInterval(iv);
  }, [hasRunningTimer, ds]);

  // ── localStorage load (replaces window.storage.get) ───────────────────────
  useEffect(() => {
    try {
      const raw = store.getItem('dps-v2');
      if (raw) {
        const sv = JSON.parse(raw);
        if (sv.sd) setSd(() => clearExpiredPlannerTimers(repairMovedDeferrals(removeCompletedCarryovers({ ...initDay(TODAY), ...sv.sd }))));
        if (sv.sums) setSums(() => ({ ...sv.sums }));
        if (sv.summaryIndex) setIdx(sv.summaryIndex);
        setStorOk(true);
      }
    } catch (e) {}
    setStorageReady(true);
  }, []);

  // Midnight rollover (or wake from sleep) closes abandoned sessions without logging imaginary time.
  useEffect(()=>{
    if(!storageReady||plannerPersistencePausedRef.current)return;
    setSd(current=>clearExpiredPlannerTimers(current));
  },[storageReady,timerToday]);
  // Queue committed planner edits immediately, before paint. FolderIO performs bounded batching.
  // No second debounce and no side effects inside a React state updater.
  React.useLayoutEffect(() => {
    if (!storageReady || plannerPersistencePausedRef.current) return;
    try {
      store.setItem('dps-v2', JSON.stringify({ sd, sums, summaryIndex: idx, savedAt: new Date().toISOString() }));
      setStorOk(true);
    } catch (e) {
      setStorOk(false);
      console.error('[DPS] Could not queue planner changes:', e);
    }
  }, [sd, sums, idx, storageReady]);

  // ── Persist mode and hires separately ────────────────────────────────────
  useEffect(() => {
    try {
      store.setItem('dps-mode', appMode);
    } catch (e) {}
  }, [appMode]);
  React.useLayoutEffect(() => {
    if (plannerPersistencePausedRef.current) return;
    try {
      store.setItem('dps-agents', JSON.stringify(agents));
    } catch (e) {}
  }, [agents]);
  const [projects, setProjects] = useState(() => loadProjects());
  React.useLayoutEffect(() => {
    if (!plannerPersistencePausedRef.current) saveProjects(projects);
  }, [projects]);
  const [meetings, setMeetings] = useState(() => loadMeetings());
  React.useLayoutEffect(() => {
    if (!plannerPersistencePausedRef.current) saveMeetings(meetings);
  }, [meetings]);
  const [meetingTeams, setMeetingTeams] = useState(() => {
    try {
      const teams = JSON.parse(store.getItem('dps-meeting-teams') || '[]');
      return Array.isArray(teams) ? teams : [];
    } catch (error) { return []; }
  });
  React.useLayoutEffect(() => {
    if (plannerPersistencePausedRef.current) return;
    try {
      store.setItem('dps-meeting-teams', JSON.stringify(meetingTeams));
    } catch (error) {}
  }, [meetingTeams]);
  const meetingRoster = React.useMemo(() => agents
    .filter((agent) => agent.name && (isDeptTrainingAgent(agent) || (agent.specializedRole && agent.status !== 'inactive')))
    .sort((a, b) => a.name.localeCompare(b.name)), [agents]);
  useEffect(() => {
    if (!storageReady ||
      (!routines.some((routine) => routine.kind === 'standup') && !meetings.some((meeting) => meeting.routineId))) return;
    setMeetings((current) => syncStandupMeetings(current, routines, sd, meetingTeams, meetingRoster, TODAY, clock.getTime()));
  }, [storageReady, routines, sd, meetingTeams, meetingRoster, TODAY, clock, meetings]);
  const [meetingTypes, setMeetingTypes] = useState(() => loadMeetingTypes());
  useEffect(() => {
    saveMeetingTypes(meetingTypes);
  }, [meetingTypes]);
  const [deptProjects, setDeptProjects] = useState(() => loadDeptProjects());
  React.useLayoutEffect(() => {
    if (!plannerPersistencePausedRef.current) saveDeptProjects(deptProjects);
  }, [deptProjects]);
  const [deptLog, setDeptLog] = useState(() => loadDeptLog());
  const flushCommittedData = async () => {
    if (!storageReady || plannerPersistencePausedRef.current) throw new Error('Planner data is not ready to save.');
    if (onClearSampleSession) return; // sample changes stay in memory
    const ok = await FolderIO.flushNow();
    const status = FolderIO.getStatus();
    if (!ok || status.state !== 'ok' || status.pending || status.saving) {
      throw new Error(status.error || 'Changes are still waiting to be saved to the data folder.');
    }
  };
  const saveSession = async () => {
    try {
      await flushCommittedData();
      setStorOk(true);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1500);
    } catch (e) {
      setStorOk(false);
      alert('Save incomplete: ' + folderErrText(e));
    }
  };
  const shiftDate = (days) => {
    const d = new Date(ds + 'T12:00:00');
    d.setDate(d.getDate() + days);
    const ns = d.toISOString().split('T')[0];
    setDs(ns);
    setDateInp(inputFmt(ns));
    setSd((p) => openPlannerDay(p, ns));
  };
  const shiftWeekday = (dir) => {
    const d = new Date(ds + 'T12:00:00');
    d.setDate(d.getDate() + dir);
    const dow = d.getDay();
    if (dow === 6) {
      d.setDate(d.getDate() + (dir > 0 ? 2 : -1));
    }
    if (dow === 0) {
      d.setDate(d.getDate() + (dir > 0 ? 1 : -2));
    }
    const ns = d.toISOString().split('T')[0];
    setDs(ns);
    setDateInp(inputFmt(ns));
    setSd((p) => openPlannerDay(p, ns));
  };
  const handleDateInput = (v) => {
    setDateInp(v);
    const ns = parseFmt(v);
    if (ns) {
      setDs(ns);
      setSd((p) => openPlannerDay(p, ns));
    }
  };
  const viewTrainingTask = (id) => {
    const linked = findDeptTrainingTask(sd, id);
    if (!linked || linked.conflict) return;
    const date = linked.completed ? linked.day : linked.date;
    const groupId = linked.task.taskGroupId;
    if (groupId) setCollapsedGroups((current) => {
      const next = new Set(current);
      next.delete(groupId);
      return next;
    });
    setPastDueFilterDate(null);
    setDs(date);
    setDateInp(inputFmt(date));
    setSd((current) => resolveTaskDeferrals(openPlannerDay(current, date), date, TODAY));
    setTodoJump({ id, date });
    setAppMode('schedule');
    setTab('todo');
  };
  const jumpTask = appMode === 'schedule' && tab === 'todo' && todoJump?.date === ds
    ? findDeptTrainingTask(sd, todoJump.id) : null;
  const timerToggle = (type) => {
    const def = timerDefs.find((x) => x.id === type);
    if (!def) return;
    const now = Date.now();
    const id = nid();
    const day = localISO(new Date(now));
    const result = togglePlannerTimer(sd, day, def, now, id);
    setSd(current => togglePlannerTimer(current, day, def, now, id).state);
    if (type === 'training' && result.log) setTrainingTimerTarget({ date: day, id: result.log.id });
  };
  const timerAdj = (type, delta) => {
    const def = timerDefs.find((x) => x.id === type);
    if (!def) return;
    const now = Date.now();
    setSd(current => adjustPlannerTimer(current, localISO(new Date(now)), def.key, delta, now));
  };
  const timerReset = (type) => {
    const def = timerDefs.find((x) => x.id === type);
    if (!def) return;
    const k = def.key;
    if (plannerRunningTimerDay(sd,k) && plannerRunningTimerDay(sd,k)!==ds) { alert('This timer is still running on '+fmtDate(plannerRunningTimerDay(sd,k))+'. Stop it in the header before resetting a different date.'); return; }
    setSd((p) => ({
      ...p,
      [`${k}Ms-${ds}`]: 0,
      [`${k}Run-${ds}`]: false,
      [`${k}Start-${ds}`]: null,
      [`${k}Anchor-${ds}`]: null,
      [`timerLogs-${ds}`]: timerRowsAfterReset(p[`timerLogs-${ds}`] || [], def.logType),
    }));
  };
  const skipRoutineFn = (task) => {
    const date = task.routineDate || ds;
    const routine = routines.find((entry) => entry.id === task.routineId);
    const occurrence = routine?.generated?.[date] || { taskId: task.id };
    setSd((current) => {
      const next = removeOpenRoutineOccurrence(current, date, occurrence, ds, task.routineId, TODAY);
      const key = 'skippedRoutines-' + date;
      return {...next,[key]: [...new Set([...(current[key] || []), task.routineId])]};
    });
  };
  const resetAndRepull = useCallback(() => {
    if (!window.confirm('Refresh missing open carried tasks for ' + ds + ' from the previous task day? Existing edits and deferrals are kept.')) return;
    setSd((state) => carryOpenPlannerTasks(state, ds, Infinity));
  }, [ds]);
  const saveSummary = (sum) => {
    const snapshot=plannerDaySnapshot(sdRef.current,ds);
    setSd(current=>{const next={...current,['historyPinned-'+ds]:true};delete next['historyDeleted-'+ds];return next;});
    setSums((p) => ({ ...p, [ds]: {...sum,snapshot,autoSaved:false} }));
    setIdx((p) => {
      const n = p.filter(Boolean);
      if (!n.includes(ds)) n.push(ds);
      return n;
    });
  };
  const createTaskForDate = useCallback((text, targetDate) => {
    if (!isPlannerDate(targetDate)) return null;
    const taskId = nid();
    setSd((p) => ({
      ...p,
      [`tasks-${targetDate}`]: [
        ...(p[`tasks-${targetDate}`] || []),
        { id: taskId, text, priority: 'Medium', source: 'capture' },
      ],
    }));
    return taskId;
  }, []);
  const updateTaskText = useCallback((taskId, targetDate, newText) => {
    setSd((p) => renamePlannerTask(p, targetDate, taskId, newText));
  }, []);
  const updateSchedule = (blocks, renames) => setSd((p) => {
    let next = { ...p, ['time-' + ds]: blocks };
    for (const [id, title] of renames || []) {
      const date = scheduledTaskDate(next, ds, id);
      if (date) next = renamePlannerTask(next, date, id, title);
    }
    return next;
  });
  const rescheduleTrainingTask = useCallback((taskId, targetDate) => {
    const copyId = nid();
    setSd((current) => moveDeptTrainingTask(current, taskId, targetDate, copyId));
  }, []);
  var autoHistSaveRef = useRef(null);
  const historyPinned = Boolean(sd['historyPinned-' + ds]);
  const historyDeleted = Boolean(sd['historyDeleted-'+ds]);
  useEffect(() => {
    autoHistSaveRef.current = function () {
      if (!storageReady || plannerPersistencePausedRef.current || historyDeleted || (historyPinned && sumsRef.current[ds])) return;
      const hasActivity=tasks.length||timerLogs.length||notes.length||Object.keys(timeBlocks).length||awayMs||trainMs||watchMs||pullMs||timerDefs.some(def=>timerMs(def)>0)||sumsRef.current[ds];
      if(!hasActivity)return;
      var doneSet = {};
      done.forEach(function (id) {
        doneSet[String(id)] = true;
      });
      var deferredSet = {};
      Object.keys(deferred).forEach(function (k) {
        deferredSet[String(k)] = true;
      });
      var activeTasks = tasks.filter(function (i) {
        return !i.isMainTask && !i.backlogArchived && !deferredSet[String(i.id)] && !i.subtaskMovedTo;
      });
      var logAway =
        timerLogs
          .filter(function (r) {
            return r.type === 'Away';
          })
          .reduce(function (s, r) {
            return s + (parseInt(r.duration) || 0);
          }, 0) * 60000;
      var logTrain =
        timerLogs
          .filter(function (r) {
            return r.type === 'Training';
          })
          .reduce(function (s, r) {
            return s + (parseInt(r.duration) || 0);
          }, 0) * 60000;
      var logWatch =
        timerLogs
          .filter(function (r) {
            return r.type === 'Watching';
          })
          .reduce(function (s, r) {
            return s + (parseInt(r.duration) || 0);
          }, 0) * 60000;
      var logPull =
        timerLogs
          .filter(function (r) {
            return r.type === 'Pull Calls';
          })
          .reduce(function (s, r) {
            return s + (parseInt(r.duration) || 0);
          }, 0) * 60000;
      var sum = {
        dateKey: ds,
        dateLabel: fmtDate(ds),
        savedAt: new Date().toISOString(),
        completed: activeTasks.filter(function (i) {
          return doneSet[String(i.id)];
        }),
        undone: activeTasks.filter(function (i) {
          return !doneSet[String(i.id)];
        }),
        timerTotals: Object.assign(
          {
            away: awayMs + logAway,
            training: trainMs + logTrain,
            watching: watchMs + logWatch,
            pulling: pullMs + logPull,
          },
          (function () {
            var cu = buildCustomTimerTotals(timerDefs, timerMsMap, timerLogs);
            return cu ? { custom: cu } : {};
          })()
        ),
        snapshot: plannerDaySnapshot(sdRef.current,ds),
        autoSaved: true,
      };
      setSums(function (p) {
        const prior=p[ds];
        if(prior){const {savedAt:a,...previous}=prior;const {savedAt:b,...current}=sum;if(JSON.stringify(previous)===JSON.stringify(current))return p;}
        return Object.assign({}, p, { [ds]: sum });
      });
      setIdx(function (p) {
        var n = p.filter(Boolean);
        if (n.indexOf(ds) < 0) return [...n,ds].sort();
        return p;
      });
    };
  }, [
    ds,
    tasks,
    done,
    timerLogs,
    awayMs,
    trainMs,
    watchMs,
    pullMs,
    timeBlocks,
    deferred,
    timerDefs,
    timerMsSig,
    historyPinned, historyDeleted, notes,
    storageReady,
  ]);
  useEffect(() => {
    var fire = function () {
      if (autoHistSaveRef.current) autoHistSaveRef.current();
    };
    fire();
    var iv = setInterval(fire, 60 * 1000);
    return function () {
      clearInterval(iv);
    };
  }, [ds, storageReady]);
  const loadHistory = (summary, mode='copy') => {
    if(!isPlannerDate(summary.dateKey))return false;
    if(mode==='restore'){
      if(!summary.snapshot)return false;
      if(!window.confirm('Restore the saved tasks, completed status, schedule, deferrals and any included notes/timer values and logs to '+fmtDate(summary.dateKey)+'? This replaces those fields on the original day.'))return false;
      setSd(current=>restorePlannerHistory(current,summary,ds,'restore'));
      setDs(summary.dateKey);setDateInp(inputFmt(summary.dateKey));setPastDueFilterDate(null);
    }else{
      if(!window.confirm('Copy unfinished saved tasks to '+fmtDate(ds)+'? Existing tasks remain; repeated copies are skipped; original schedules and timer logs stay on their dates.'))return false;
      setSd(current=>restorePlannerHistory(current,summary,ds,'copy'));
    }
    return true;
  };
  const deleteHistory = (keys) => {
    setSums((p) => {
      const n = { ...p };
      keys.forEach((k) => delete n[k]);
      return n;
    });
    setIdx((p) => p.filter((d) => !keys.includes(d)));
    setSd((state) => {
      const next={...state};
      for(const date of keys){delete next['historyPinned-'+date];next['historyDeleted-'+date]=true;}
      return next;
    });
  };

  /**
   * Merges summaries validated by the Day History dialog into the planner state. Imported dates
   * replace matching summaries, and new dates are added to the index.
   */
  const importHistory = (data) => {
    if (data.summaries) {
      setSums((p) => ({ ...p, ...data.summaries }));
      setSd(current=>{const next={...current};for(const date of Object.keys(data.summaries)){delete next['historyDeleted-'+date];next['historyPinned-'+date]=true;}return next;});
    }
    if (data.idx)
      setIdx((p) => {
        const n = [...p];
        data.idx.forEach((d) => {
          if (!n.includes(d)) n.push(d);
        });
        return n;
      });
  };

  /**
   * Applies the session-only snapshot from the planner import dialog. Restores task state and
   * supplied history, then opens the newest date with tasks.
   */
  const restoreSession = (data) => {
    if (data.sd) setSd(() => clearExpiredPlannerTimers(repairMovedDeferrals(removeCompletedCarryovers({ ...initDay(TODAY), ...data.sd }))));
    if (data.sums) setSums(() => ({ ...data.sums }));
    if (data.summaryIndex) setIdx(data.summaryIndex);
    if (data.sd) {
      const dates = Object.keys(data.sd)
        .filter((k) => k.startsWith('tasks-') && Array.isArray(data.sd[k]) && data.sd[k].length > 0)
        .map((k) => k.replace('tasks-', ''))
        .sort()
        .reverse();
      if (dates[0]) {
        setDs(dates[0]);
        setDateInp(inputFmt(dates[0]));
      }
    }
  };

  /**
   * Previews the Settings repair, asks for confirmation, and saves a recovery backup before applying
   * changes to the current planner state.
   */
  const stripUndoneByRange = async (fromDate, toDate) => {
    if (!isPlannerDate(fromDate) || !isPlannerDate(toDate) || fromDate > toDate) {
      return 'Choose a valid start and end date in order.';
    }
    const original = sdRef.current;
    const previousSummaries = sumsRef.current;
    const preview = stripUndoneTasks(original, fromDate, toDate, previousSummaries);
    if (!preview.count) return 'No undone tasks in the selected date range.';
    if (
      !window.confirm(
        'Remove ' +
          preview.count +
          ' undone task(s) from ' +
          fromDate +
          ' through ' +
          toDate +
          '? DPS will save a recovery copy first.'
      )
    )
      return 'No tasks were removed.';
    const recovery = JSON.stringify({
      sd: original,
      sums: previousSummaries,
      summaryIndex: idxRef.current,
      savedAt: new Date().toISOString(),
    });
    try {
      await FolderIO.writeBackup('manual', recovery);
    } catch (error) {
      return 'No tasks were removed. The recovery backup could not be saved.';
    }
    const current = sdRef.current;
    const currentSummaries = sumsRef.current;
    const result = stripUndoneTasks(current, fromDate, toDate, currentSummaries, preview.removedByDate);
    if (!result.count) return 'No tasks were removed. The selected tasks changed before the repair.';
    setSd((state) =>
      state === current
        ? result.next
        : stripUndoneTasks(state, fromDate, toDate, sumsRef.current, preview.removedByDate).next
    );
    return 'Removed ' + result.count + ' undone task(s). Completed tasks and saved history were kept.';
  };
  // Reconcile only proven completed descendants. A matching title is not proof of duplicate work.
  const dedupeAllDays = () => {
    setSd((current) => removeCompletedCarryovers(current));
  };

  /**
   * Handles the real-data Settings action that clears the planner session store key and asks FolderIO
   * to save the change before reloading.
   */
  const clearTaskData = async function () {
    const previous = store.getItem('dps-v2');
    plannerPersistencePausedRef.current = true;
    try {
      store.removeItem('dps-v2');
      const ok = await FolderIO.flushNow();
      const status = FolderIO.getStatus();
      if (!ok || status.state !== 'ok' || status.pending || status.saving) throw new Error(status.error || 'Folder save incomplete.');
      alert('Task data cleared. Page will reload.');
      if (!(await FolderIO.reloadNow())) throw new Error('Reload did not complete.');
    } catch (e) {
      if (previous != null) store.setItem('dps-v2', previous);
      plannerPersistencePausedRef.current = false;
      alert('Task data was not cleared successfully: ' + folderErrText(e));
    }
  };

  const exportPlannerDay = () =>
    downloadBlob(new Blob([plannerExportJson()], { type: 'application/json' }), `dps-planner-session-${ds}.json`);
  const backupToDataFolder = async () => {
    await flushCommittedData();
    return FolderIO.writeBackup('manual');
  };
  const quickSave = async () => {
    if (quickSavePending) return;
    setQuickSavePending(true);
    setQuickSaveStatus('Saving…');
    // Start the download while the browser still has the click's user activation.
    let downloadResult = 'Planner download started.';
    try {
      exportPlannerDay();
    } catch (error) {
      downloadResult = 'Planner export failed. ' + folderErrText(error);
    }
    let backupResult = 'All pending folder changes saved; backup created.';
    try {
      if (onClearSampleSession) backupResult = 'Sample data stays out of folder backups.';
      else await backupToDataFolder();
    } catch (error) {
      backupResult = 'Save/backup incomplete. ' + folderErrText(error);
    } finally {
      setQuickSaveStatus(backupResult + ' ' + downloadResult);
      setQuickSavePending(false);
    }
  };

  /**
   * Connects Settings’ Back Up Now action to the manual folder backup and reports the resulting
   * filename or error.
   */
  const exportFullBackup = () => {
    backupToDataFolder()
      .then(function (name) {
        alert('Protected record backup saved to the data folder:\n' + name + '\n\nAutomatic daily backups retain 30 days. For attached documents and images, use Complete Backup.');
      })
      .catch(function (e) {
        alert('Backup FAILED: ' + (e && e.message ? e.message : e) + '\nNothing was changed.');
      });
  };

  /**
   * Normalizes the selected backup, applies it through FolderIO, and reloads after a successful save.
   * Reports validation or write failures to the user.
   */
  const restoreFullBackup = async (data, mode = 'merge') => {
    try {
      const map = FolderIO.normalizeBackup(data);
      if (!map) throw new Error('That file is not a DPS full backup.');
      plannerPersistencePausedRef.current = true;
      await FolderIO.applySnapshot(map, mode);
      setShowFullBackup(false);
      alert('Record backup restored and verified. The page will now reload.');
      if (!(await FolderIO.reloadNow())) throw new Error('Reload did not complete.');
    } catch (error) {
      plannerPersistencePausedRef.current = false;
      alert('Restore failed: ' + folderErrText(error));
    }
  };
  useEffect(() => {
    const handler = (e) => {
      const tag = ((e.target || {}).tagName || '').toUpperCase();
      const isEditable = (e.target || {}).isContentEditable;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || isEditable) return;
      if (e.key === 'Escape') {
        setShowHist(false);
        setShowTL(false);
        setShowRest(false);
        setShowFullBackup(false);
        setShowSettings(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [tab]);
  const tabInfo = {
    snapshot: { label: 'Snapshot', icon: '▤', step: null },
    todo: { label: 'To-Do', icon: '☑', step: null },
    schedule: { label: 'Schedule', icon: '📅', step: null },
    training: { label: 'Training', icon: '👥', color: C.pu },
    department: { label: 'Department', icon: '🏢', color: C.bl },
    wrapup: { label: 'Wrap Up', icon: '🎁', step: null },
    projects: { label: 'Projects', icon: '🗂', step: null, color: C.te },
    meetings: { label: 'Standup & Meetings', icon: '🗒', step: null, color: C.yl },
    notes: { label: 'Notes', icon: '📝', step: null, color: C.bl },
    stats: { label: 'Stats', icon: '📊', step: null, color: C.bl },
  };
  const inProjects = tab === 'projects' || tab === 'dept-projects';
  const projectDestination = features.deptProjects && (!features.projects || lastProjectView === 'dept-projects')
    ? 'dept-projects' : 'projects';
  const secondaryPlanningTabs = ['wrapup', 'projects', 'meetings', 'notes', 'stats']
    .filter((target) => features[target] || (target === 'projects' && features.deptProjects));
  const renderPlanningTab = (target) => {
    const info = tabInfo[target];
    const area = target === 'training' || target === 'department' ? target : 'schedule';
    const active = appMode === area && (area !== 'schedule' || tab === target || (target === 'projects' && inProjects));
    const color = info.color || C.or;
    return React.createElement('button', {
      key: target, type: 'button', 'aria-current': active ? 'page' : undefined,
      onClick: (event) => {
        flash(event);
        setAppMode(area);
        if (area === 'schedule') {
          if (target === 'snapshot' && ds !== TODAY) handleDateInput(inputFmt(TODAY));
          setTab(target === 'projects' ? projectDestination : target);
        }
      },
      style: {
        fontFamily: MO, fontSize: 12, lineHeight: '1.3', padding: '5px 12px', borderRadius: 20, cursor: 'pointer',
        border: active ? 'none' : '1px solid ' + (info.color ? color + '66' : C.bo),
        background: active ? color : C.ca,
        color: active ? (target === 'meetings' ? '#111' : '#fff') : (info.color || C.tx),
        transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap',
      },
    }, React.createElement('span', { style: { fontSize: 'inherit', lineHeight: 'inherit' } }, info.icon), React.createElement('span', { style: { fontSize: 'inherit', lineHeight: 'inherit' } }, info.label));
  };
  const logAwayMs =
    timerLogs.filter((r) => r.type === 'Away').reduce((s, r) => s + (parseInt(r.duration) || 0), 0) * 60000;
  const logTrainMs =
    timerLogs.filter((r) => r.type === 'Training').reduce((s, r) => s + (parseInt(r.duration) || 0), 0) *
    60000;
  const logWatchMs =
    timerLogs.filter((r) => r.type === 'Watching').reduce((s, r) => s + (parseInt(r.duration) || 0), 0) *
    60000;
  const logPullMs =
    timerLogs.filter((r) => r.type === 'Pull Calls').reduce((s, r) => s + (parseInt(r.duration) || 0), 0) *
    60000;
  const snapshotData=React.useMemo(()=>storageReady && appMode==='schedule' && tab==='snapshot' ? buildPlannerSnapshot(sd,agents,routines,loadOutline(),TODAY) : null,[storageReady,appMode,tab,sd,agents,routines,TODAY]);
  if (!storageReady)
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          minHeight: '100vh',
          background: C.bg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 13, color: C.or, letterSpacing: 2 } },
        'DAILY PLANNING SYSTEM'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
        'Loading your data\u2026'
      )
    );
  const compactHeader = isCompact && appMode !== 'schedule';
  const cdBoxStyle = {
    flex: '1 1 130px',
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 8,
    padding: '8px 12px',
    boxSizing: 'border-box',
    minWidth: isMobile ? 0 : 130,
  };
  const cdValSize = isMobile ? 18 : 22;
  const meetingCountdownUrgent = Boolean(nextEvent && !appointment.inMeeting && nextEvent.startMin > nowMin && isMeetingCountdownUrgent(apptDiff));
  const meetingNameStyle = { fontFamily: MO, fontSize: 9, color: C.tx, lineHeight: 1.3, wordBreak: 'break-word' };
  return /*#__PURE__*/ React.createElement(
    'div',
    { className: 'dps-daily-layout',
      style: { minHeight: '100vh', background: C.bg, fontFamily: MO, color: C.tx, zoom: fontScale } },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        ref: scheduleHeaderRef,
        className: 'dps-planner-header',
        style: { background: C.su, borderBottom: `1px solid ${C.bo}`, padding: '10px 14px',
          ...(editBlockSlot && { position: 'sticky', top: 0, zIndex: 499 }) },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          className: 'dps-heading-row',
          style: { display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 6, flexWrap: 'wrap' },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-header-date', style: { flex: '1 1 180px', minWidth: 0 } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: compactHeader ? 9 : 11,
                color: C.or,
                letterSpacing: 2,
                marginBottom: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              },
            },
            'DMP TECHNICAL SUPPORT'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: compactHeader ? 14 : 16,
                fontWeight: 'bold',
                color: C.tx,
                marginBottom: 2,
              },
            },
            'Daily Planning System ',
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontSize: compactHeader ? 9 : 11, color: C.mu, fontWeight: 'normal' } },
              DPS_VERSION
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: compactHeader ? 9 : 10, color: C.mu, marginBottom: 4 } },
            'Technical Support Trainer'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => shiftWeekday(-1),
                style: {
                  width: 26,
                  height: 26,
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 4,
                  color: C.tx,
                  cursor: 'pointer',
                  fontFamily: MO,
                  fontSize: 12,
                  flexShrink: 0,
                },
              },
              '\u2039'
            ),
            /*#__PURE__*/ React.createElement('input', {
              value: dateInp,
              onChange: (e) => handleDateInput(e.target.value),
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.tx,
                background: C.ca,
                border: `1px solid ${C.bo}`,
                borderRadius: 4,
                padding: '3px 8px',
                width: 86,
                textAlign: 'center',
                outline: 'none',
              },
            }),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => shiftWeekday(1),
                style: {
                  width: 26,
                  height: 26,
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 4,
                  color: C.tx,
                  cursor: 'pointer',
                  fontFamily: MO,
                  fontSize: 12,
                  flexShrink: 0,
                },
              },
              '\u203A'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { position: 'relative', display: 'inline-flex', flexShrink: 0 } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    if (calRef.current) {
                      try {
                        calRef.current.showPicker();
                      } catch (e) {
                        calRef.current.click();
                      }
                    }
                  },
                  title: 'Jump to any date',
                  style: {
                    width: 26,
                    height: 26,
                    background: C.ca,
                    border: `1px solid ${C.bo}`,
                    borderRadius: 4,
                    color: C.mu,
                    cursor: 'pointer',
                    fontFamily: MO,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                },
                '\uD83D\uDCC5'
              ),
              /*#__PURE__*/ React.createElement('input', {
                ref: calRef,
                type: 'date',
                value: ds,
                onChange: (e) => {
                  const v = e.target.value;
                  if (v) {
                    setDs(v);
                    setDateInp(inputFmt(v));
                    setSd((p) => openPlannerDay(p, v));
                  }
                },
                style: {
                  position: 'absolute',
                  opacity: 0,
                  width: 0,
                  height: 0,
                  pointerEvents: 'none',
                  top: 0,
                  left: 0,
                },
              })
            ),
            ds !== TODAY &&
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    setDs(TODAY);
                    setDateInp(inputFmt(TODAY));
                    setSd((p) => openPlannerDay(p, TODAY));
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '3px 10px',
                    background: C.or + '22',
                    border: `1px solid ${C.or}`,
                    borderRadius: 4,
                    color: C.or,
                    cursor: 'pointer',
                  },
                },
                'Today'
              ),
            !isMobile &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginLeft: 2 } },
                fmtDate(ds)
              )
          ),
          isMobile &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
              fmtDate(ds)
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            role: 'group',
            'aria-label': "Today's countdowns",
            style: { display: 'flex', gap: 6, flex: '1 1 300px', flexWrap: 'wrap' },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { ...cdBoxStyle, position: 'relative', ...(meetingCountdownUrgent && { minWidth: isMobile ? 160 : 190 }) } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 6,
                  flexWrap: 'wrap',
                  paddingRight: 18,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: compactHeader ? 9 : 11,
                    color: C.tx,
                    letterSpacing: 1,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  },
                },
                apptBoxTitle
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: apptCd === null ? 14 : cdValSize * (meetingCountdownUrgent ? 2 : 1),
                    ...(meetingCountdownUrgent && { flexBasis: '100%' }),
                    fontWeight: 'bold',
                    lineHeight: 1.1,
                    color: apptCd === null ? C.mu : C.or,
                    whiteSpace: 'nowrap',
                  },
                },
                apptCd !== null ? apptCd : '—'
              )
            ),
            nextEvent &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { ...meetingNameStyle, marginTop: 2 } },
                formatMeetingCountdownTitle(nextEvent), appointment.overlap > 1 ? ' · ' + appointment.overlap + ' overlapping' : ''
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  borderTop: '1px solid ' + C.bo,
                  marginTop: 6,
                  paddingTop: 4,
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 6,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.mu,
                    letterSpacing: 1,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  },
                },
                nextEvent2 ? (appointment.inMeeting ? 'NEXT · ' + nextEvent2.title : nextEvent2.title) : 'THEN'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    fontWeight: 'bold',
                    lineHeight: 1.1,
                    color: apptCd2 === null ? C.mu : C.or,
                  },
                },
                apptCd2 !== null ? apptCd2 : '—'
              ),
              nextEvent2 &&
                React.createElement(
                  'span',
                  { style: { ...meetingNameStyle, minWidth: 0 } },
                  formatMeetingCountdownTitle(nextEvent2)
                )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => setShowKwEditor(true),
                title: 'Edit keywords',
                style: {
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  fontFamily: MO,
                  fontSize: 9,
                  padding: '1px 5px',
                  borderRadius: 3,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: C.mu,
                  cursor: 'pointer',
                  lineHeight: 1,
                },
              },
              '\u270E'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: cdBoxStyle },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: compactHeader ? 9 : 11,
                  color: C.tx,
                  letterSpacing: 1,
                  marginBottom: 2,
                },
              },
              '\uD83E\uDD57 LUNCH IN'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: lunchCd === null || lunchDiff === 0 ? 14 : cdValSize,
                  fontWeight: 'bold',
                  lineHeight: 1.1,
                  color: lunchCd === null || lunchDiff === 0 ? C.mu : C.gr,
                  whiteSpace: 'nowrap',
                },
              },
              lunchCd !== null ? lunchCd : '—'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: cdBoxStyle },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: compactHeader ? 9 : 11,
                  color: C.tx,
                  letterSpacing: 1,
                  marginBottom: 2,
                },
              },
              '\uD83C\uDFC1 ' + (shiftCountdown.overtime ? 'SHIFT OVERTIME' : 'SHIFT ENDS IN')
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: shiftCountdown.urgent ? cdValSize * 2 : cdValSize,
                  fontWeight: 'bold',
                  lineHeight: 1.1,
                  color: shiftCountdown.overtime ? C.rd : C.bl,
                  whiteSpace: 'nowrap',
                },
              },
              endCd
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 4, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' } },
              [['16:00', '4 PM'], ['17:00', '5 PM'], ['18:00', '6 PM'], ['19:00', '7 PM']].map(([time, label]) =>
                React.createElement(
                  'button',
                  {
                    key: time,
                    type: 'button',
                    onClick: () => setEndTime(time),
                    'aria-pressed': endTime === time,
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 6px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      border: '1px solid ' + (endTime === time ? C.bl : C.bo),
                      background: endTime === time ? C.bl + '22' : C.ca,
                      color: endTime === time ? C.bl : C.mu,
                      whiteSpace: 'nowrap',
                    },
                  },
                  label
                )
              ),
              /*#__PURE__*/ React.createElement('input', {
                type: 'time',
                value: endTime,
                onChange: (e) => setEndTime(e.target.value),
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 4,
                  padding: '2px 4px',
                  color: C.tx,
                  outline: 'none',
                  width: 75,
                  colorScheme: 'dark',
                },
              })
            )
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { className: 'dps-header-controls', style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
        React.createElement('div', { className: 'dps-header-timers' }, features.timers &&
          /*#__PURE__*/ React.createElement(
            DailyLayoutDisclosure,
            { label: hasRunningTimer ? 'Timers · Running' : 'Timers', className: 'dps-layout-timers' },
            headerTimerDefs.map((d) =>
              /*#__PURE__*/ React.createElement(TimerCtrl, {
                key: d.id,
                type: d.id,
                label: d.barLabel || d.label,
                ms: plannerTimerElapsed(sd,timerControlDay(d),d.key,timerNow)+(sd['timerLogs-'+timerControlDay(d)]||[]).filter(row=>row.type===d.logType).reduce((sum,row)=>sum+(parseInt(row.duration)||0),0)*60000,
                running: timerRun(d), runningDay: timerRunningDay(d),
                color: timerDefColor(d),
                timerToggle: timerToggle,
                timerAdj: timerAdj,
                flash: flash,
                isCompact: compactHeader,
                fmtMs: fmtMs,
              })
            )
          )),
        /*#__PURE__*/ React.createElement(
          'div',
          { className: 'dps-header-actions', style: { display: 'flex', gap: 4, marginLeft: 'auto', flexWrap: 'wrap' } },
          React.createElement(DailyLayoutDisclosure, { label: 'Tools' },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 0, alignItems: 'center' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => adjFont(-0.1),
                title: 'Smaller text',
                style: {
                  fontFamily: MO,
                  fontSize: compactHeader ? 10 : 11,
                  padding: '4px 7px',
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderRadius: '6px 0 0 6px',
                  color: C.mu,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                },
              },
              'A\u2212'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => adjFont(0.1),
                title: 'Larger text',
                style: {
                  fontFamily: MO,
                  fontSize: compactHeader ? 10 : 11,
                  padding: '4px 7px',
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderLeft: 'none',
                  borderRadius: '0 6px 6px 0',
                  color: C.tx,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  fontWeight: 'bold',
                },
              },
              'A+'
            )
          ),
          features.timers &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => setShowTL(true),
                style: {
                  fontFamily: MO,
                  fontSize: compactHeader ? 10 : 11,
                  padding: '4px 8px',
                  background: C.ca,
                  border: `1px solid ${C.bo}`,
                  borderRadius: 6,
                  color: C.tx,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                },
              },
              '\u23F1 ',
              compactHeader ? '' : 'TIMER LOG'
            ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => setShowHist(true),
              style: {
                fontFamily: MO,
                fontSize: compactHeader ? 10 : 11,
                padding: '4px 8px',
                background: C.ca,
                border: `1px solid ${C.bo}`,
                borderRadius: 6,
                color: C.tx,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              },
            },
            '\u25A0 ',
              compactHeader ? 'HIST' : 'HISTORY'
            )),
          features.observationLog && /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => setShowObsLog(true),
              'aria-label': 'Log Observation',
              style: {
                fontFamily: MO,
                fontSize: compactHeader ? 10 : 11,
                padding: '4px 8px',
                background: '#0d0d1a',
                border: `1px solid ${C.pu}`,
                borderRadius: 6,
                color: C.pu,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              },
            },
            '\uD83D\uDCDD ',
            compactHeader ? 'LOG' : 'LOG OBSERVATION'
          ),
          React.createElement('button', {
            type: 'button', onClick: quickSave, disabled: quickSavePending,
            'aria-label': 'Save backup and export planner day',
            title: 'Save backup and export planner day',
            style: {
              ...snapshotButtonStyle, width: 34, minHeight: 32, padding: 0, fontSize: 16,
              color: C.gr, borderColor: C.gr + '66', opacity: quickSavePending ? 0.6 : 1,
            },
          }, React.createElement('span', { 'aria-hidden': true }, '💾')),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => setShowSettings(true),
              style: {
                fontFamily: MO,
                fontSize: compactHeader ? 10 : 11,
                padding: '4px 8px',
                background: '#0d0d1a',
                border: `1px solid ${C.bl}`,
                borderRadius: 6,
                color: C.bl,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              },
            },
            '\u2699 ',
            compactHeader ? '' : 'SETTINGS'
          )
        )
      )
    ),
    React.createElement('div', {
      role: 'status', style: {
        padding: quickSaveStatus ? '5px 12px' : 0,
        fontFamily: MO, fontSize: 11, color: C.tx, textAlign: 'right',
      },
    }, quickSaveStatus),
    React.createElement('nav', {
      className: 'dps-daily-nav', 'aria-label': 'DPS views',
      style: { background: C.su, borderBottom: '1px solid ' + C.bo,
        padding: '6px 12px' },
    },
      React.createElement('div', { className: 'dps-nav-wide' },
        React.createElement('div', null,
          ['snapshot', 'todo', 'schedule', ...secondaryPlanningTabs.filter((target) =>
            target === 'projects' || target === 'meetings')].map(renderPlanningTab)),
        React.createElement('div', null, ['training', 'department'].map(renderPlanningTab)),
        React.createElement('div', { className: 'dps-nav-right' },
          secondaryPlanningTabs.filter((target) => target !== 'projects' && target !== 'meetings').map(renderPlanningTab))
      ),
      React.createElement('div', { className: 'dps-nav-compact' },
        ['snapshot', 'todo', 'schedule', 'training', 'department', ...secondaryPlanningTabs].map(renderPlanningTab)
      )
    ),
    appMode === 'training'
      ? /*#__PURE__*/ React.createElement(TrainingMode, {
          onOutlineChanged: resanitizeAgents,
          agents: agents,
          departments: departmentConfig.departments,
          departmentView: trainingDepartmentView,
          setDepartmentView: setTrainingDepartmentView,
          onUpdateAgent: updateAgent,
          onAddAgent: addAgent,
          onGraduateAgent: graduateAgent,
          onDeleteAgent: deleteAgent,
          onCreateTask: createTaskForDate,
          onUpdateTask: updateTaskText,
          onMoveTask: rescheduleTrainingTask,
          onViewTask: viewTrainingTask,
          sd: sd,
          onUpsertTimerLog: upsertDeptTimerLog,
          onRemoveTimerLog: removeDeptTimerLog,
        })
      : appMode === 'department'
        ? /*#__PURE__*/ React.createElement(DepartmentWorkspace, {
            agents: agents,
            config: departmentConfig,
            setConfig: setDepartmentConfig,
            selectedId: selectedDepartmentId,
            selectedView: departmentView,
            setView: setDepartmentView,
            onSelect: selectDepartment,
            onSaveAssignments: saveDepartmentAssignments,
            onUpdateDepartmentAssignment: editDepartmentAssignment,
            onAssignDepartmentSeats: setDepartmentSeats,
            onDeleteDepartment: deleteDepartment,
            onUpdateAgent: updateAgent,
            onAddAgent: addAgent,
            onDeactivateAgent: deactivateAgent,
            onReactivateAgent: reactivateAgent,
            onDeleteAgent: deleteAgent,
            date: ds,
          })
        : /*#__PURE__*/ React.createElement(
            React.Fragment,
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { className: 'dps-daily-content', style: { padding: isMobile ? '16px 12px' : '24px 20px' } },
              tab === 'snapshot' && (() => {
                const data = snapshotData || buildPlannerSnapshot(sd, agents, routines, loadOutline(), TODAY);
                return React.createElement(PlannerSnapshot, {
                  data, nowMin, isMobile,
                  onOpen: (target, date, showPastDue = false) => {
                    if (target === 'todo' || target === 'schedule') {
                      handleDateInput(inputFmt(date));
                      setPastDueFilterDate(showPastDue ? date : null);
                      setTab(target);
                    } else {
                      store.setItem('dps-training-subtab', target);
                      if (target === 'dept-training') setTrainingDepartmentView('training');
                      setAppMode('training');
                    }
                  },
                  onDigest: () => {
                    const projectOutlook = features.projects ? buildProjectOutlook(sd, projects, deptProjects, TODAY) : null;
                    const digestData = { ...data, projectOutlook };
                    setDigest({
                      withAliases: formatTodayDigest(digestData, sd, agents, endTime),
                      withShortNames: formatTodayDigest(digestData, sd, agents, endTime, true),
                    });
                  },
                });
              })(),
              tab === 'todo' &&
                /*#__PURE__*/ React.createElement(CollectTab, {
                  tasks: dayTasks,
                  focusedTaskId: jumpTask && !jumpTask.conflict ? jumpTask.task.id : null,
                  onTaskFocused: () => setTodoJump(null),
                  personalProjects: projects,
                  onOpenProject: features.projects ? (id) => {
                    setProjectToOpen(id);
                    setTab('projects');
                  } : undefined,
                  collapsedGroups, setCollapsedGroups, meetingTeams, meetingRoster,
                  taskGroups: plannerTaskGroupsForDate(sd, ds, TODAY),
                  getCarryForwardCopies: (items) => plannerCarryForwardCopies(sd, ds, items),
                  pastDueOnly: pastDueFilterDate === ds,
                  onTogglePastDue: () => setPastDueFilterDate((current) => current === ds ? null : ds),
                  onAssignSubtask: (parentDay, parentId, childId, title) => {
                    const newChild = title ? { id: nid(), text: title, priority: null, source: 'dump' } : null;
                    const groupId = nid(), subtaskId = nid();
                    const requests = [{ childId, newChild, subtaskId }];
                    setSd((p) => assignPlannerSubtasks(p, ds, parentDay, parentId, requests, groupId));
                  },
                  onGroupTasks: (parentDay, parentId, ids) => {
                    const groupId = nid();
                    const requests = ids.map((childId) => ({ childId, subtaskId: nid() }));
                    setSd((p) => assignPlannerSubtasks(p, ds, parentDay, parentId, requests, groupId));
                  },
                  onDetachSubtask: (id) => setSd((p) => detachPlannerSubtask(p, ds, id)),
                  onEditMainTask: (id, day, title, priority) => setSd((p) => editPlannerMainTask(p, day, id, title, priority)),
                  onDeleteMainTask: (groupId) => setSd((p) => deletePlannerMainTask(p, groupId)),
                  onDeferMainTask: (groupId, target) => setSd((p) => deferPlannerTaskGroup(p, ds, groupId, target, TODAY)),
                  onUndeferTask: (day, id) => setSd(p => undeferPlannerTaskToDate(p, ds, day, id)),
                  onUndeferGroup: (groupId) => setSd(p => {
                    const group = plannerTaskGroupsForDate(p, ds, TODAY).find(g => g.id === groupId);
                    const active = new Map((p['tasks-' + ds] || []).filter(t => t.subtaskId && !t.subtaskMovedTo && !Object.hasOwn(p['deferred-' + ds] || {}, t.id)).map(t => [t.subtaskId, t]));
                    return (group?.members || []).filter(m => todoGroupMemberView(m, active) === 'deferred')
                      .reduce((state,m) => undeferPlannerTaskToDate(state, ds, m.day, m.item.id), p);
                  }),
                  onPinTask: (id, day, value) => setSd((p) => setLinkedPlannerTaskField(p, day, id, 'pinned', Boolean(value))),
                  onEditCompletedDate: (day, id, value) => setSd((p) => setPlannerCompletedDate(p, day, id, value, TODAY)),
                  onOpenTaskDay: (date) => handleDateInput(inputFmt(date)),
                  done: done,
                  dismissed: dismissed,
                  lastSum: lastSum,
                  deferred: deferred,
                  onUpdateTasks: (v) => upd('tasks', v),
                  onRenameTask: (id, title) => updateTaskText(id, ds, title),
                  onUpdateTaskDueDate: (id, value, day = ds) => setSd((p) => setPlannerTaskDueDate(p, day, id, value)),
                  onUpdateTaskWebUrl: (id, value, day = ds) => setSd((p) => setPlannerTaskWebUrl(p, day, id, value)),
                  onUpdateDone: (v) => upd('done', v),
                  onUpdateDismissed: (v) => upd('dismissed', v),
                  onUpdateDeferred: (v) => upd('deferred', v),
                  onBatchDefer: (ids, target) => setSd((p) => deferOpenTasks(p, ds, ids, target, TODAY)),
                  onRejectCarry: (srcId, srcDate) =>
                    setSd((p) => {
                      var next = {
                        ...p,
                        [`rejectedCarries-${TODAY}`]: [...(p[`rejectedCarries-${TODAY}`] || []), srcId],
                      };
                      if (srcDate) {
                        next = { ...next, [`done-${srcDate}`]: [...(p[`done-${srcDate}`] || []), srcId] };
                      }
                      return removeCompletedCarryovers(next);
                    }),
                  onResetCarry: resetAndRepull,
                  backlog, onRestoreBacklog:(day,id)=>setSd(current=>restorePlannerBacklogTask(current,TODAY,day,id)),
                  onArchiveBacklog:(day,id,archived)=>setSd(current=>setBacklogArchived(current,day,id,archived)),
                  tours: tours,
                  onUpdateTours: setTours,
                  onSaveOneTimeTour: saveOneTimeTour,
                  onArchiveOneTimeTour: archiveOneTimeTour,
                  onDeleteOneTimeTour: deleteOneTimeTour,
                  onUpdateTime: (v) => upd('time', v),
                  onAddTimeBlock: addTimeBlockForDate,
                  onRemoveTimeBlockIds: removeTimeBlockIds,
                  timeBlocks: timeBlocks,
                  ds: ds,
                  routines: routines,
                  onSaveRoutineEdit: saveRoutineEdit,
                  onDeleteRoutine: deleteRoutineById,
                  onArchiveRoutine: archiveRoutine,
                  onSkipRoutine: skipRoutineFn,

                  features: features,
                }),
              tab === 'schedule' &&
                /*#__PURE__*/ React.createElement(ScheduleTab, {
                  timeBlocks: timeBlocks,
                  tasks: tasks,
                  blockTaskOptions: scheduleBlockTaskOptions(sd, ds, TODAY),
                  getScheduledTaskState: (id) => {
                    const taskDate = scheduledTaskDate(sd, ds, id) || ds;
                    const sourceTasks = taskDate === ds ? dayTasks : plannerTasksForDate(sd, taskDate);
                    const sourceTask = sourceTasks.find(task => String(task.id) === String(id));
                    const group = sourceTask?.isMainTask ? plannerTaskGroupsForDate(sd, taskDate, TODAY).find(g=>g.id===sourceTask.taskGroupId) : null;
                    return {
                      priority: sourceTasks.find((task) => String(task.id) === String(id))?.priority,
                      done: group ? group.total > 0 && group.completed === group.total : (sd['done-' + taskDate] || []).some((doneId) => String(doneId) === String(id)),
                    };
                  },
                  done: done,
                  dismissed: dismissed,
                  timerLogs: timerLogs,
                  timerDefs: timerDefs,
                  deferred: deferred,
                  agents: coverageRosterForDepartment(agents,ds,TECH_SUPPORT_ID,departmentConfig.departments),
                  blockDefaults: blockDefaults,
                  onSaveDefaults: function (arr) {
                    setBlockDefaults(arr);
                    saveBlockDefaults(arr);
                  },
                  onUpdateTime: updateSchedule,
                  isCompact: isCompact,
                  date: ds,
                  features: features,
                  editSlot: editBlockSlot,
                  setEditSlot: setEditBlockSlot,
                  headerRef: scheduleHeaderRef,
                }),
              tab === 'notes' &&
                /*#__PURE__*/ React.createElement(NotesTab, {
                  notes: allNotes,
                  onUpdateNotes: handleUpdateAllNotes,
                }),
              tab === 'wrapup' &&
                /*#__PURE__*/ React.createElement(WrapUpTab, {
                  tasks: tasks,
                  dayTasks: dayTasks,
                  done: done,
                  timeBlocks: timeBlocks,
                  timerDefs: timerDefs,
                  timerMsMap: timerMsMap,
                  awayMs: awayMs,
                  trainMs: trainMs,
                  watchMs: watchMs,
                  pullMs: pullMs,
                  timerLogs: timerLogs,
                  ds: ds,
                  sums: sums,
                  onSaveSummary: saveSummary,
                  isMobile: isMobile,
                  deferred: deferred,
                }),
              tab === 'stats' &&
                /*#__PURE__*/ React.createElement(StatsTab, {
                  sums: sums,
                  idx: idx,
                  today: TODAY,
                  fontScale: fontScale,
                  isMobile: isMobile,
                  timerDefs: timerDefs,
                }),
              inProjects && features.projects && features.deptProjects &&
                React.createElement('div', {
                  role: 'group', 'aria-label': 'Project views',
                  style: { display: 'flex', gap: 6, marginBottom: 12 },
                }, [['projects', 'Personal'], ['dept-projects', 'Department']].map(([target, label]) =>
                  React.createElement('button', {
                    key: target, type: 'button', 'aria-pressed': tab === target, onClick: () => setTab(target),
                    style: {
                      ...snapshotButtonStyle,
                      ...(tab === target && { color: C.te, borderColor: C.te + '80', background: C.te + '18' }),
                    },
                  }, label))),
              tab === 'projects' &&
                features.projects &&
                /*#__PURE__*/ React.createElement(ProjectsTab, {
                  projects: projects,
                  state: sd,
                  initialProjectId: projectToOpen,
                  setProjects: setProjects,
                  setSd: setSd,
                  isCompact: isCompact,
                }),
              tab === 'meetings' &&
                features.meetings &&
                /*#__PURE__*/ React.createElement(MeetingsTab, {
                  plannerState: sd,
                  plannerDate: ds,
                  meetings: meetings,
                  setMeetings: setMeetings,
                  meetingTeams, setMeetingTeams, meetingRoster,
                  upcomingStandups: upcomingRoutineStandups(routines, sd, meetingTeams, meetingRoster, TODAY),
                  meetingTypes: meetingTypes,
                  setMeetingTypes: setMeetingTypes,
                  agents: agents,
                  setSd: setSd,
                  isCompact: isCompact,
                }),
              tab === 'dept-projects' && features.deptProjects &&
                /*#__PURE__*/ React.createElement(DeptProjectsIndexTab, {
                  allBuckets: deptProjects,
                  setAllBuckets: setDeptProjects,
                  deptLog: deptLog,
                  setDeptLog: setDeptLog,
                  setSd: setSd,
                  isCompact: isCompact,
                })
            )
          ),
    digest && React.createElement(TodayDigestModal, { previews: digest, onClose: () => setDigest(null) }),
    attachableTrainingEntry && React.createElement(LogTrainingSessionModal, {
      agents,
      allAgents: agents,
      target: { date: trainingTimerTarget.date, timerEntry: attachableTrainingEntry },
      onUpdateAgent: updateAgent,
      onLinkTimer: (date, id) => {
        if (!recordedTrainingTimer(sd, date, id)) return false;
        setSd((current) => linkRecordedTrainingTimer(current, date, id));
        return true;
      },
      onClose: () => setTrainingTimerTarget(null),
    }),
    showHist &&
      /*#__PURE__*/ React.createElement(HistoryModal, {
        sums: sums,
        idx: idx,
        timerDefs: timerDefs,
        onClose: () => setShowHist(false),
        onLoad: loadHistory,
        onDelete: deleteHistory,
        onImport: importHistory,
      }),
    features.observationLog && showObsLog &&
      /*#__PURE__*/ React.createElement(ObservationLogModal, {
        agents: agents,
        onUpdateAgent: updateAgent,
        onClose: () => setShowObsLog(false),
      }),
    showTL &&
      /*#__PURE__*/ React.createElement(TimerLogModal, {
        logs: timerLogs,
        timerDefs: timerDefs,
        visibleDefs: visibleTimerDefs,
        timerMsMap: Object.fromEntries(timerDefs.map((d) => [d.id, timerMs(d)])),
        todayStr: TODAY,
        logDate: ds,
        onSaveDefs: updateTimerDefs,
        onSave: function (rows) {
          setSd(function (p) {
            var key = 'timerLogs-' + ds;
            var deptEntries = (p[key] || []).filter(function (e) {
              return e.source === 'dept';
            });
            var manualRows = rows.filter(function (r) {
              return r.source !== 'dept';
            });
            var t2m = function (t) {
              var pts = (t || '').split(':').map(Number);
              return pts[0] * 60 + (pts[1] || 0);
            };
            return Object.assign({}, p, {
              [key]: [...manualRows, ...deptEntries].sort(function (a, b) {
                return t2m(a.startTime) - t2m(b.startTime);
              }),
            });
          });
        },
        onClose: () => setShowTL(false),
        onReset: timerReset,
      }),
    showRest &&
      /*#__PURE__*/ React.createElement(RestoreModal, {
        onRestore: restoreSession,
        onClose: () => setShowRest(false),
      }),
    showFullBackup &&
      /*#__PURE__*/ React.createElement(FullBackupRestoreModal, {
        onRestore: restoreFullBackup,
        onClose: () => setShowFullBackup(false),
      }),
    showSettings &&
      /*#__PURE__*/ React.createElement(SettingsModal, {
        onClose: () => setShowSettings(false),
        plannerState: sd,
        today: TODAY,
        onClearSampleSession: onClearSampleSession,
        onDedup: dedupeAllDays,
        onStripUndone: stripUndoneByRange,
        onExportSession: exportPlannerDay,
        onRestoreSession: () => setShowRest(true),
        onExportFullBackup: exportFullBackup,
        onOpenFullRestore: function () {
          setShowSettings(false);
          setShowFullBackup(true);
        },
        onClearData: clearTaskData,
        onSave: saveSession,
        savedFlash: savedFlash,
        features: features,
        onUpdateFeature: updateFeature,
      }),
    showKwEditor &&
      /*#__PURE__*/ React.createElement(KeywordEditorModal, {
        current: apptKeywords,
        onSave: (kws) => {
          setApptKeywords(kws);
          saveApptKeywords(kws);
          setShowKwEditor(false);
        },
        onClose: () => setShowKwEditor(false),
      }),
    agents.length === 0 &&
      !localReady &&
      !showFullBackup &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.85)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.ca,
              border: '1px solid ' + C.te,
              borderRadius: 10,
              padding: 28,
              maxWidth: 380,
              width: '100%',
              fontFamily: MO,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 13, color: C.te, letterSpacing: 2, marginBottom: 4 } },
            'DPS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 12, letterSpacing: 1 } },
            DPS_VERSION,
            ' \u2014 local only'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontSize: 11, color: C.mu, marginBottom: 18, lineHeight: 1.6 } },
            'No data found in this browser. Restore from a Full Backup file, or start fresh.'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                setShowFullBackup(true);
              },
              style: {
                width: '100%',
                background: C.te,
                color: '#111318',
                border: 'none',
                padding: '10px 0',
                fontFamily: MO,
                fontSize: 13,
                fontWeight: 'bold',
                borderRadius: 5,
                cursor: 'pointer',
                marginBottom: 8,
              },
            },
            'Restore from Full Backup'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: startFresh,
              style: {
                width: '100%',
                background: 'none',
                color: C.tx,
                border: '1px solid ' + C.bo,
                padding: '10px 0',
                fontFamily: MO,
                fontSize: 12,
                borderRadius: 5,
                cursor: 'pointer',
              },
            },
            'Start fresh'
          )
        )
      )
  );
}

// ── Error Boundary ────────────────────────────────────────────────────────────
