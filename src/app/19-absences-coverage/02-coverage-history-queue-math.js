/**
 * onScheduleOn — whether an agent belongs on the Schedule for a given date.
 * Only Active agents appear (Trainee, Pre-Hire and Inactive never do). An agent with a
 * sign-off (graduation) date appears starting that date; with no sign-off date they always appear.
 * Read-only check; changes no stored data.
 * @param {Object} agent - Agent record.
 * @param {string} dateStr - Date (YYYY-MM-DD).
 * @returns {boolean}
 */
function coverageHistoryValue(events,date,fallback) {
  const rows=Array.isArray(events)?events.filter(e=>isPlannerDate(e.date)).slice().sort((a,b)=>a.date.localeCompare(b.date)):[];
  const at=rows.filter(e=>e.date<=date).pop();
  return at ? at.value : rows.length ? rows[0].previous : fallback;
}

function coverageStatusOn(agent,date) {
  if(!agent)return null;
  let status=coverageHistoryValue(agent.coverageStatusHistory,date,agent.status);
  // Legacy automatic inactive entries are affirmative evidence of a prior departure.
  if(!agent.coverageStatusHistory?.length && agent.status==='inactive') {
    const inactive=(agent.agentHistory||[]).filter(e=>e.type==='auto'&&e.text==='Set to inactive.'&&isPlannerDate(e.date)).sort((a,b)=>b.date.localeCompare(a.date))[0];
    if(inactive&&date<inactive.date&&agent.trainingEval?.signedOffDate&&date>=agent.trainingEval.signedOffDate)status='active';
  }
  if(isPlannerDate(agent.scheduledInactiveDate)&&date>=agent.scheduledInactiveDate)return 'inactive';
  return status;
}

function onScheduleOn(agent,dateStr) {
  if(!isPlannerDate(dateStr))dateStr=localISO();
  if(!agent||coverageStatusOn(agent,dateStr)!=='active')return false;
  const start=agent.trainingEval?.signedOffDate||agent.dmpHireDate||agent.startDate;
  return !isPlannerDate(start)||!isPlannerDate(dateStr)||dateStr>=start;
}

function coverageQueueOn(agent,queueId,date) {
  const q=coverageHistoryValue(agent.coverageQueueHistory?.[queueId],date,agent.queues?.[queueId]||{});
  return !!q?.active&&(!isPlannerDate(q.date)||date>=q.date);
}

function coverageRoleOn(agent,date) {
  const role={specializedRole:agent.specializedRole||'',homeDepartmentId:agent.homeDepartmentId,departmentAssignments:agent.departmentAssignments||[]};
  if(!agent.coverageRoleHistory?.length&&isPlannerDate(agent.specializedDate)&&date<agent.specializedDate&&(agent.trainingEval?.signedOffDate||Object.values(agent.queues||{}).some(q=>q.active&&isPlannerDate(q.date)&&q.date<=date)))role.specializedRole='';
  return coverageHistoryValue(agent.coverageRoleHistory,date,role);
}

function coverageShiftOn(agent,date) {
  const fields=coverageHistoryValue(agent.coverageShiftHistory,date,null);
  return getShiftFor(fields?{...agent,...fields}:agent,date);
}

function coverageRosterForDepartment(agents,date,departmentId,departments,excludeSpecialized=true) {
  return (agents||[]).filter(a=>{
    const role=coverageRoleOn(a,date);
    if(excludeSpecialized&&role.specializedRole)return false;
    return belongsToDepartment({...a,...role},departmentId,departments);
  });
}

/** Record only changed staffing fields with dated previous values; don't invent old events. */
function recordCoverageHistory(previous,next,today) {
  const byId=new Map(previous.map(a=>[String(a.id),a]));
  const append=(history,date,oldValue,value)=>{
    const rows=Array.isArray(history)?history.slice():[];
    const last=rows[rows.length-1];
    if(last?.date===date)rows[rows.length-1]={...last,value};
    else rows.push({date,previous:oldValue,value});
    return rows;
  };
  const role=a=>({specializedRole:a.specializedRole||'',homeDepartmentId:a.homeDepartmentId,departmentAssignments:a.departmentAssignments||[]});
  const shift=a=>({shiftStart:a.shiftStart||null,shiftEnd:a.shiftEnd||null,employmentType:a.employmentType||'full',ptPattern:a.ptPattern||{},ptDays:a.ptDays||{}});
  return next.map(a=>{
    const old=byId.get(String(a.id));
    if(!old||old===a)return a;
    let result=a;
    if(old.status!==a.status){
      const effective=a.status==='inactive'&&isPlannerDate(old.scheduledInactiveDate)&&old.scheduledInactiveDate<=today?old.scheduledInactiveDate:today;
      result={...result,coverageStatusHistory:append(old.coverageStatusHistory,effective,old.status,a.status)};
    }
    for(const key of new Set([...Object.keys(old.queues||{}),...Object.keys(a.queues||{})])){
      const prior=old.queues?.[key]||{},value=a.queues?.[key]||{};
      if(!!prior.active===!!value.active&&(prior.date||null)===(value.date||null))continue;
      const date=value.active&&!prior.active&&isPlannerDate(value.date)&&value.date<=today?value.date:today;
      result={...result,coverageQueueHistory:{...result.coverageQueueHistory,[key]:append(old.coverageQueueHistory?.[key],date,prior,value)}};
    }
    if(JSON.stringify(role(old))!==JSON.stringify(role(a)))result={...result,coverageRoleHistory:append(old.coverageRoleHistory,isPlannerDate(a.specializedDate)&&a.specializedRole!==old.specializedRole?a.specializedDate:today,role(old),role(a))};
    if(JSON.stringify(shift(old))!==JSON.stringify(shift(a)))result={...result,coverageShiftHistory:append(old.coverageShiftHistory,today,shift(old),shift(a))};
    return result;
  });
}

function coverageMinute(value) {
  if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
  const [h,m]=value.split(':').map(Number);return h*60+m;
}

function coverageClock(min) {
  return Number.isFinite(min)?String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0'):null;
}

/** Resolve planned shifts, partial absences and known off-queue time once for all views. */
function coverageAgentDay(agent,date,roster,absences,lunchOmit={}) {
  const recs=getAbsenceRecords(absences||{},date,agent.id);
  const one=kind=>recs.find(r=>r.kind===kind)||null;
  const fullRec=one('full'),swapRec=one('swap'),shiftRec=one('shift'),lateRec=one('late'),earlyRec=one('early');
  const own=coverageShiftOn(agent,date);
  const partner=swapRec&&roster.find(a=>String(a.id)===String(swapRec.swapWithId));
  const shift=partner?coverageShiftOn(partner,date):shiftRec?.shiftStart&&shiftRec?.shiftEnd?{start:shiftRec.shiftStart,end:shiftRec.shiftEnd}:own;
  const baseS=coverageMinute(shift.start),baseE=coverageMinute(shift.end);
  const late=coverageMinute(lateRec?.time),early=coverageMinute(earlyRec?.time);
  const s=baseS===null?null:late===null?baseS:Math.max(baseS,late);
  const e=baseE===null?null:early===null?baseE:Math.min(baseE,early);
  const employmentType=coverageHistoryValue(agent.coverageShiftHistory,date,null)?.employmentType||agent.employmentType;
  const lm=employmentType!=='part'&&s!==null&&e!==null&&s+240<e?s+240:null;
  const training=[];
  for(const record of agent.extTraining||[])for(const session of record.timeSessions||[]) {
    if(session.date!==date)continue;
    const start=coverageMinute(session.start),statedEnd=coverageMinute(session.end);
    const end=statedEnd??(start!==null&&Number.isFinite(session.duration)&&session.duration>0?Math.min(1440,start+session.duration):null);
    if(start!==null&&end!==null&&start<end)training.push([start,end]);
  }
  return {a:agent,date,s,e,lm,lunchStr:coverageClock(lm),lunchEnd:lm===null||lunchOmit[String(agent.id)]?null:Math.min(e,lm+30),training,
    rec:fullRec||swapRec||shiftRec||lateRec||earlyRec,recs,absent:!!fullRec,isSwap:!!swapRec,isShift:!!shiftRec,isLate:!!lateRec,isEarly:!!earlyRec,
    fullRec,swapRec,shiftRec,lateRec,earlyRec,effStart:coverageClock(s),effEnd:coverageClock(e),baseS,baseE};
}
function coverageInShift(s,e,minute) {return s!==null&&e!==null&&s<e&&minute>=s&&minute<e;}

function coverageAt(row,minute) {
  const scheduled=coverageInShift(row.baseS,row.baseE,minute);
  const present=!row.absent&&coverageInShift(row.s,row.e,minute);
  const lunch=present&&coverageInShift(row.lm,row.lunchEnd,minute);
  const training=present&&row.training.some(([s,e])=>coverageInShift(s,e,minute));
  return {scheduled,present,available:present&&!lunch&&!training,lunch,training};
}

function coverageQueueStats(rows,queues,date,minute,minimums={}) {
  return queues.map(q=>{
    const eligible=rows.filter(m=>coverageQueueOn(m.a,q.id,date));
    const base=eligible.filter(m=>coverageAt(m,minute).scheduled).length;
    const present=eligible.filter(m=>coverageAt(m,minute).present).length;
    const available=eligible.filter(m=>coverageAt(m,minute).available).length;
    const min=Object.hasOwn(minimums,q.id)?Math.max(0,Number(minimums[q.id])||0):Math.floor(base*.75);
    return {q,base,present,available,min,pct:base?Math.round(available/base*100):available?100:0,eligible:eligible.length,minute};
  });
}

function coverageBoundaryGaps(rows) {
  return {missingOpeners:rows.filter(m=>coverageAt(m,420).scheduled&&!coverageAt(m,420).present).map(m=>m.a),
    missingClosers:rows.filter(m=>coverageAt(m,1139).scheduled&&!coverageAt(m,1139).present).map(m=>m.a)};
}
/**
 * getShiftFor — resolve an agent's effective shift times for a given date.
 * Walks the agent's shiftHistory to find the applicable shift window.
 * @param {Object} agent - Agent object with shiftStart, shiftEnd, shiftHistory.
 * @param {string} dateStr - Date string (YYYY-MM-DD).
 * @returns {{start: string|null, end: string|null}} Shift start/end in HH:MM format.
 */
function getShiftFor(agent, dateStr) {
  // Part-time: per-date override first, then optional weekly default; anything else = OFF (no shift).
  if (agent.employmentType === 'part') {
    var ov = (agent.ptDays || {})[dateStr];
    if (ov) {
      if (ov.off || !ov.start || !ov.end) return { start: null, end: null };
      return { start: ov.start, end: ov.end };
    }
    var ptp = (agent.ptPattern || {})[new Date(dateStr + 'T12:00:00').getDay()];
    if (ptp && ptp.start && ptp.end) return { start: ptp.start, end: ptp.end };
    return { start: null, end: null };
  } // Full-time: optional day-specific times (same ptDays / ptPattern fields) win over the regular shift / shift history.
  var fov = (agent.ptDays || {})[dateStr];
  if (fov) {
    if (fov.off || !fov.start || !fov.end) return { start: null, end: null };
    return { start: fov.start, end: fov.end };
  }
  var fpp = (agent.ptPattern || {})[new Date(dateStr + 'T12:00:00').getDay()];
  if (fpp && fpp.start && fpp.end) return { start: fpp.start, end: fpp.end };
  var hist = (agent.shiftHistory || []).filter(function (e) {
    return e.effective <= dateStr;
  });
  if (hist.length === 0) return { start: agent.shiftStart || null, end: agent.shiftEnd || null };
  hist.sort(function (a, b) {
    return b.effective.localeCompare(a.effective);
  });
  return { start: hist[0].start || null, end: hist[0].end || null };
}
/**
 * ActiveQueueGrid — Department "Active Queue" view. Agent names down the left (Schedule order:
 * shift start for the date, then name), the six queues across the top, a dot where the agent is
 * active in that queue, and a total per queue. Read-only; uses the same agent filter as the Schedule.
 * @param {Object[]} agents - Department agent roster (non-specialized).
 * @param {string} date - Current date string (YYYY-MM-DD).
 */
function ActiveQueueGrid({ agents, date }) {
  var TODAY = localISO();
  var gridDate = date || TODAY;
  var cols = [
    { id: 'programming', label: 'Program & Installation' },
    { id: 'dealerAdmin', label: 'DA & VK' },
    { id: 'accessControl', label: 'Access Control' },
    { id: 'communicators', label: '3rd Party & Comm' },
    { id: 'video', label: 'Video' },
    { id: 'entre', label: "Entre'" },
  ];
  function mins(t) {
    if (!t) return null;
    var p = t.split(':').map(Number);
    return p[0] * 60 + (p[1] || 0);
  }
  var rows = (agents || [])
    .filter(function (a) {
      return onScheduleOn(a, gridDate);
    })
    .sort(function (a, b) {
      var am = mins(coverageShiftOn(a, gridDate).start) || 0,
        bm = mins(coverageShiftOn(b, gridDate).start) || 0;
      return am !== bm ? am - bm : a.name.localeCompare(b.name);
    });
  function has(a, qid) {
    return coverageQueueOn(a,qid,gridDate);
  }
  var totals = cols.map(function (c) {
    return rows.filter(function (a) {
      return has(a, c.id);
    }).length;
  });
  var dayLabel =
    gridDate === TODAY
      ? 'TODAY'
      : new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  var thStyle = {
    fontFamily: MO,
    fontSize: 10,
    fontWeight: 'bold',
    color: C.mu,
    padding: '8px 6px',
    textAlign: 'center',
    borderBottom: '1px solid ' + C.bo,
    position: 'sticky',
    top: 0,
    background: C.su,
    whiteSpace: 'normal',
    lineHeight: 1.25,
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { padding: '4px 0' } },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 8 } },
      '\uD83D\uDFE2 ACTIVE QUEUE \u2014 ',
      dayLabel,
      ' \xB7 ',
      rows.length,
      ' agents'
    ),
    rows.length === 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 12, color: C.mu, padding: '30px', textAlign: 'center' } },
        'No eligible agents for this date.'
      ),
    rows.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { overflowX: 'auto', border: '1px solid ' + C.bo, borderRadius: 8 } },
        /*#__PURE__*/ React.createElement(
          'table',
          { style: { borderCollapse: 'collapse', width: '100%', minWidth: 560 } },
          /*#__PURE__*/ React.createElement(
            'thead',
            null,
            /*#__PURE__*/ React.createElement(
              'tr',
              null,
              /*#__PURE__*/ React.createElement(
                'th',
                {
                  style: Object.assign({}, thStyle, {
                    textAlign: 'left',
                    paddingLeft: 12,
                    left: 0,
                    zIndex: 2,
                  }),
                },
                'AGENT'
              ),
              cols.map(function (c) {
                return /*#__PURE__*/ React.createElement('th', { key: c.id, style: thStyle }, c.label);
              })
            )
          ),
          /*#__PURE__*/ React.createElement(
            'tbody',
            null,
            rows.map(function (a, i) {
              return /*#__PURE__*/ React.createElement(
                'tr',
                { key: a.id, style: { background: i % 2 ? C.ca : 'transparent' } },
                /*#__PURE__*/ React.createElement(
                  'td',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      color: C.tx,
                      padding: '6px 12px',
                      whiteSpace: 'nowrap',
                      position: 'sticky',
                      left: 0,
                      background: i % 2 ? C.ca : C.bg,
                    },
                  },
                  a.name
                ),
                cols.map(function (c) {
                  return /*#__PURE__*/ React.createElement(
                    'td',
                    { key: c.id, style: { textAlign: 'center', padding: '6px' } },
                    has(a, c.id) &&
                      /*#__PURE__*/ React.createElement('span', {
                        style: {
                          display: 'inline-block',
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: C.gr,
                        },
                      })
                  );
                })
              );
            })
          ),
          /*#__PURE__*/ React.createElement(
            'tfoot',
            null,
            /*#__PURE__*/ React.createElement(
              'tr',
              null,
              /*#__PURE__*/ React.createElement(
                'td',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    fontWeight: 'bold',
                    color: C.mu,
                    padding: '8px 12px',
                    borderTop: '1px solid ' + C.bo,
                    position: 'sticky',
                    left: 0,
                    background: C.su,
                  },
                },
                'TOTAL'
              ),
              totals.map(function (t, i) {
                return /*#__PURE__*/ React.createElement(
                  'td',
                  {
                    key: cols[i].id,
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      fontWeight: 'bold',
                      color: C.tx,
                      textAlign: 'center',
                      padding: '8px 6px',
                      borderTop: '1px solid ' + C.bo,
                      background: C.su,
                    },
                  },
                  t
                );
              })
            )
          )
        )
      )
  );
}
