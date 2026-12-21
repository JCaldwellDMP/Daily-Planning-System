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
