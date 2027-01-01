// ── Section 24: Department: Absences ──
// Captures absence and schedule-change records used by the department schedule and coverage views.

/**
 * getAbsenceRecord — retrieve the primary absence record for an agent on a date.
 * Returns the first matching record (full-day or partial-day absence).
 * @param {Object} absMap - Map of {date: {agentId: record[]}}.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @param {string} agentId - Agent's unique ID.
 * @returns {Object|undefined} Absence record, or undefined if none.
 */
function getAbsenceRecord(absMap, date, agentId) {
  var recs = absMap[date] || [];
  for (var i = 0; i < recs.length; i++) {
    var r = recs[i];
    var aid = typeof r === 'string' ? r : r.agentId;
    if (String(aid) === String(agentId)) {
      return typeof r === 'string'
        ? { kind: 'full', agentId: r, absenceType: '', time: null, swapWithId: null }
        : r;
    }
  }
  return null;
}
/**
 * getAbsenceRecords — retrieve all absence records for an agent on a date.
 * @param {Object} absMap - Map of {date: {agentId: record[]}}.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @param {string} agentId - Agent's unique ID.
 * @returns {Object[]} Array of absence records (may be empty).
 */
function getAbsenceRecords(absMap, date, agentId) {
  var recs = absMap[date] || [];
  return recs
    .filter(function (r) {
      var aid = typeof r === 'string' ? r : r.agentId;
      return String(aid) === String(agentId);
    })
    .map(function (r) {
      return typeof r === 'string'
        ? { kind: 'full', agentId: r, absenceType: '', time: null, swapWithId: null, id: r + '_legacy' }
        : r;
    });
}
/**
 * makeAbsentSet — build a Set of agent IDs with any absence on a given date.
 * Used by CoverageGrid to quickly check agent availability.
 * @param {Object} absMap - Absence map.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @returns {Set<string>} Set of absent agent ID strings.
 */
function makeAbsentSet(absMap, date) {
  var recs = absMap[date] || [];
  var ids = {};
  recs.forEach(function (r) {
    var aid = typeof r === 'string' ? r : r && r.agentId;
    if (aid) ids[String(aid)] = true;
  });
  return {
    has: function (id) {
      return !!ids[String(id)];
    },
    size: Object.keys(ids).length,
  };
}
/**
 * saveAbsenceRec — add or replace an absence record (and optional partner record)
 * in the absence map for a given date. Returns the updated absMap.
 * @param {Object} absMap - Existing absence map.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @param {Object} mainRec - Primary absence record to save.
 * @param {Object|null} partnerRec - Optional paired agent absence record.
 * @returns {Object} Updated absMap.
 */
function saveAbsenceRec(absMap, date, mainRec, partnerRec) {
  var recs = absMap[date] || [];
  var filtered;
  if (mainRec.kind === 'full') {
    // Full Day replaces all existing records for this agent
    var toRemove = [String(mainRec.agentId)];
    if (partnerRec) toRemove.push(String(partnerRec.agentId));
    filtered = recs.filter(function (r) {
      var aid = typeof r === 'string' ? String(r) : String(r.agentId);
      return toRemove.indexOf(aid) < 0;
    });
  } else {
    // All other kinds append — remove only same kind for this agent to prevent duplicates
    filtered = recs.filter(function (r) {
      var aid = typeof r === 'string' ? String(r) : String(r.agentId);
      var rkind = typeof r === 'string' ? 'full' : r.kind;
      var isMainAgent = String(aid) === String(mainRec.agentId);
      return !(isMainAgent && rkind === mainRec.kind);
    });
    if (partnerRec) {
      filtered = filtered.filter(function (r) {
        var aid = typeof r === 'string' ? String(r) : String(r.agentId);
        var rkind = typeof r === 'string' ? 'full' : r.kind;
        return !(String(aid) === String(partnerRec.agentId) && rkind === partnerRec.kind);
      });
    }
  }
  var next = filtered.concat([mainRec]);
  if (partnerRec) next = next.concat([partnerRec]);
  var updated = Object.assign({}, absMap);
  updated[date] = next;
  return updated;
}
/**
 * removeAbsenceById — remove a specific absence record by its ID from the map.
 * @param {Object} absMap - Existing absence map.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @param {string} recordId - ID of the record to remove.
 * @returns {Object} Updated absMap.
 */
function removeAbsenceById(absMap, date, recordId) {
  var recs = absMap[date] || [];
  var target = recs.find(function (r) {
    return r && r.id === recordId;
  });
  var toRemoveIds = [recordId]; // If removing a swap record, also remove the partner's matching swap record
  if (target && target.kind === 'swap' && target.swapWithId) {
    var partner = recs.find(function (r) {
      return (
        r &&
        r.kind === 'swap' &&
        String(r.agentId) === String(target.swapWithId) &&
        String(r.swapWithId) === String(target.agentId)
      );
    });
    if (partner && partner.id) toRemoveIds.push(partner.id);
  }
  var next = recs.filter(function (r) {
    return !r || toRemoveIds.indexOf(r.id) < 0;
  });
  var updated = Object.assign({}, absMap);
  updated[date] = next;
  return updated;
}
/**
 * removeAbsenceRec — remove all absence records for an agent on a given date.
 * @param {Object} absMap - Existing absence map.
 * @param {string} date - Date string (YYYY-MM-DD).
 * @param {string} agentId - Agent ID whose records should be cleared.
 * @returns {Object} Updated absMap.
 */
function removeAbsenceRec(absMap, date, agentId) {
  var rec = getAbsenceRecord(absMap, date, agentId);
  var recs = absMap[date] || [];
  var toRemove = [String(agentId)];
  if (rec && rec.kind === 'swap' && rec.swapWithId) toRemove.push(String(rec.swapWithId));
  var next = recs.filter(function (r) {
    var aid = typeof r === 'string' ? String(r) : String(r.agentId);
    return toRemove.indexOf(aid) < 0;
  });
  var updated = Object.assign({}, absMap);
  updated[date] = next;
  return updated;
}

// ── applyAbsenceRange — writes same full-day rec across a date range ───────
/**
 * applyAbsenceRange — apply an absence record across a date range (inclusive).
 * Used for multi-day PTO or extended absence scheduling.
 * @param {Object} absMap - Existing absence map.
 * @param {string} startDate - Range start (YYYY-MM-DD).
 * @param {string} endDate - Range end (YYYY-MM-DD).
 * @param {Object} rec - Absence record template to apply to each date.
 * @returns {Object} Updated absMap with entries for each date in range.
 */
function applyAbsenceRange(absMap, startDate, endDate, rec) {
  var cur = new Date(startDate + 'T12:00:00');
  var end = new Date(endDate + 'T12:00:00');
  var next = Object.assign({}, absMap);
  while (cur <= end) {
    var ds = cur.toISOString().split('T')[0];
    var fresh = Object.assign({}, rec, { id: nid() });
    next = saveAbsenceRec(next, ds, fresh, null);
    cur.setDate(cur.getDate() + 1);
  }
  return next;
}

// ── AbsenceModal ───────────────────────────────────────────────────────────
/**
 * AbsenceModal — absence scheduling dialog for a single agent.
 * Supports full-day, partial-day, and multi-day absences with partner pairing.
 * @param {Object} agent - The agent being scheduled for absence.
 * @param {Object[]} allAgents - Full roster (for partner selection).
 * @param {Object[]} existingRecords - Current absence records for this agent/date.
 * @param {string} modalDate - The date being edited (YYYY-MM-DD).
 * @param {Function} onSave - Persist the absence record(s).
 * @param {Function} onRemoveById - Remove a single record by ID.
 * @param {Function} onClearAll - Clear all records for this agent on this date.
 * @param {Function} onClose - Modal close handler.
 */
function AbsenceModal({
  agent,
  allAgents,
  existingRecords,
  modalDate,
  onSave,
  onRemoveById,
  onClearAll,
  onClose,
}) {
  var hasRecords = existingRecords && existingRecords.length > 0;
  var hasFull =
    hasRecords &&
    existingRecords.some(function (r) {
      return r.kind === 'full';
    });
  var existKinds = hasRecords
    ? existingRecords.map(function (r) {
        return r.kind;
      })
    : [];
  var [kind, setKind] = React.useState('full');
  var [absType, setAbsType] = React.useState('Sick');
  var [time, setTime] = React.useState('');
  var [swapWith, setSwapWith] = React.useState('');
  var [shiftStart, setShiftStart] = React.useState('');
  var [shiftEnd, setShiftEnd] = React.useState('');
  var [endDate, setEndDate] = React.useState('');
  const [formError,setFormError]=React.useState('');
  const formRef=React.useRef(null);
  const invalid=(message,field)=>{setFormError(message);formRef.current?.querySelector('[aria-label="'+field+'"]')?.focus();};
  var swappable = allAgents.filter(function (a) {
    return String(a.id) !== String(agent.id) && a.status === 'active';
  });
  var ALL_KINDS = [
    { k: 'full', lbl: 'Full Day' },
    { k: 'early', lbl: 'Left Early' },
    { k: 'late', lbl: 'Arrived Late' },
    { k: 'swap', lbl: 'Shift Exchange' },
    { k: 'shift', lbl: 'Shift Change' },
  ];
  var ABS_TYPES = ['Sick', 'PTO', 'Approved Time Off']; // Disable Full Day if any records exist; disable existing kinds; disable all if Full Day exists
  function kindDisabled(k) {
    if (hasFull) return true;
    if (k === 'full' && hasRecords) return true;
    return existKinds.indexOf(k) >= 0;
  } // Auto-select first available kind on mount if default is disabled
  React.useEffect(function () {
    if (kindDisabled(kind)) {
      var first = ALL_KINDS.find(function (o) {
        return !kindDisabled(o.k);
      });
      if (first) setKind(first.k);
    }
  }, []);
  const firstKind=ALL_KINDS.find(o=>!kindDisabled(o.k))?.k||'full';
  const allowClose=useDraftGuard(kind!==firstKind||absType!=='Sick'||!!(time||swapWith||shiftStart||shiftEnd||endDate),'absence');
  function kindColor(k) {
    if (k === 'swap') return C.te;
    if (k === 'shift') return C.pu;
    return C.rd;
  }
  function chipLabel(rec) {
    if (rec.kind === 'full') return (rec.absenceType || 'ABS').toUpperCase();
    if (rec.kind === 'swap') return 'SWAP';
    if (rec.kind === 'shift') return 'SHIFT';
    if (rec.kind === 'early') return 'OUT ' + (rec.time ? fmtTime(rec.time) : '');
    if (rec.kind === 'late') return 'IN ' + (rec.time ? fmtTime(rec.time) : '');
    return rec.kind.toUpperCase();
  }
  function handleSave() {
    if (kindDisabled(kind)) {
      invalid('This record type already exists or is unavailable. Review Active Records or select another type.','Record type');
      return;
    }
    if ((kind === 'early' || kind === 'late') && !time) {
      invalid('Enter the actual arrival or departure time.','Absence time');
      return;
    }
    if (kind === 'swap' && !swapWith) {
      invalid('Select a swap partner.','Swap partner');
      return;
    }
    if (kind === 'shift' && (!shiftStart || !shiftEnd)) {
      invalid('Enter both shift times.',!shiftStart?'Shift start':'Shift end');
      return;
    }
    if (kind === 'full' && endDate && endDate <= modalDate) {
      invalid('End date must be after the start date.','Absence end date');
      return;
    }
    var mainRec = {
      id: nid(),
      agentId: agent.id,
      kind: kind,
      absenceType: kind === 'swap' || kind === 'shift' ? null : absType,
      time: kind === 'early' || kind === 'late' ? time : null,
      swapWithId: kind === 'swap' ? swapWith : null,
      shiftStart: kind === 'shift' ? shiftStart : null,
      shiftEnd: kind === 'shift' ? shiftEnd : null,
    };
    var partnerRec = null;
    if (kind === 'swap') {
      partnerRec = {
        id: nid(),
        agentId: swapWith,
        kind: 'swap',
        absenceType: null,
        time: null,
        swapWithId: String(agent.id),
        shiftStart: null,
        shiftEnd: null,
      };
    }
    var rangeEnd = kind === 'full' && endDate ? endDate : null;
    onSave(mainRec, partnerRec, rangeEnd);
  }
  var addColor = kindDisabled(kind) ? C.mu : kindColor(kind);
  var canAdd = !hasFull;
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,.75)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        ref:formRef,
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 12,
          padding: 20,
          width: '100%',
          maxWidth: 420,
          maxHeight: '90vh',
          overflowY: 'auto',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.tx, marginBottom: 2 } },
        'Record Absence'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 14 } },
        agent.name
      ),
      formError&&React.createElement('p',{role:'alert',style:{color:C.yl}},formError),
      hasRecords &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 14 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
            'ACTIVE RECORDS'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', gap: 5 } },
            existingRecords.map(function (rec) {
              var col = kindColor(rec.kind);
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: rec.id,
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    background: col + '18',
                    border: '1px solid ' + col + '44',
                    borderRadius: 5,
                    padding: '3px 7px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: col, fontWeight: 'bold' } },
                  chipLabel(rec)
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      onRemoveById(rec.id, rec.kind === 'swap' ? rec.swapWithId : null);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      color: col,
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0 0 0 3px',
                      lineHeight: 1,
                    },
                  },
                  '\u2715'
                )
              );
            })
          )
        ),
      canAdd &&
        /*#__PURE__*/ React.createElement(
          React.Fragment,
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 8 } },
            hasRecords ? 'ADD ANOTHER' : 'RECORD TYPE'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 } },
            ALL_KINDS.map(function (opt) {
              var sel = kind === opt.k;
              var dis = kindDisabled(opt.k);
              var col = kindColor(opt.k);
              var isLast = opt.k === 'shift';
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: opt.k,
                  onClick: function () {
                    if (!dis) setKind(opt.k);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '9px 6px',
                    borderRadius: 7,
                    border: '1px solid ' + (sel && !dis ? col : C.bo),
                    background: sel && !dis ? col + '22' : C.ca,
                    color: dis ? C.bo : sel ? col : C.mu,
                    cursor: dis ? 'not-allowed' : 'pointer',
                    fontWeight: sel && !dis ? 'bold' : 'normal',
                    textAlign: 'center',
                    gridColumn: isLast ? 'span 2' : 'span 1',
                    opacity: dis ? 0.4 : 1,
                  },
                },
                opt.lbl
              );
            })
          ),
          (kind === 'early' || kind === 'late') &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 12 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 } },
                kind === 'early' ? 'Departure Time' : 'Arrival Time'
              ),
              /*#__PURE__*/ React.createElement('input', {
                type: 'time',
                'aria-label':'Absence time',value: time,
                onChange: function (e) {
                  setTime(e.target.value);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid ' + C.bo,
                  background: C.ca,
                  color: C.tx,
                  width: '100%',
                },
              })
            ),
          kind === 'shift' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 14 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6, letterSpacing: 1 } },
                'APPROVED SHIFT TIMES'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'Start Time'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'time',
                    'aria-label':'Shift start',value: shiftStart,
                    onChange: function (e) {
                      setShiftStart(e.target.value);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      padding: '7px 10px',
                      borderRadius: 6,
                      border: '1px solid ' + (shiftStart ? C.pu : C.bo),
                      background: C.ca,
                      color: C.tx,
                      width: '100%',
                    },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'End Time'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'time',
                    'aria-label':'Shift end',value: shiftEnd,
                    onChange: function (e) {
                      setShiftEnd(e.target.value);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 12,
                      padding: '7px 10px',
                      borderRadius: 6,
                      border: '1px solid ' + (shiftEnd ? C.pu : C.bo),
                      background: C.ca,
                      color: C.tx,
                      width: '100%',
                    },
                  })
                )
              )
            ),
          kind !== 'swap' &&
            kind !== 'shift' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 14 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Absence Type'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                ABS_TYPES.map(function (t) {
                  var sel = absType === t;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: t,
                      onClick: function () {
                        setAbsType(t);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '5px 10px',
                        borderRadius: 6,
                        border: '1px solid ' + (sel ? C.rd : C.bo),
                        background: sel ? C.rd + '22' : C.ca,
                        color: sel ? C.rd : C.mu,
                        cursor: 'pointer',
                      },
                    },
                    t
                  );
                })
              )
            ),
          kind === 'full' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 14 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'End Date ',
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 9 } },
                  '(leave blank for single day)'
                )
              ),
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                'aria-label':'Absence end date',value: endDate,
                min: modalDate,
                onChange: function (e) {
                  setEndDate(e.target.value);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid ' + (endDate ? C.rd : C.bo),
                  background: C.ca,
                  color: C.tx,
                  width: '100%',
                },
              })
            ),
          kind === 'swap' &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 14 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 } },
                'Swap With'
              ),
              /*#__PURE__*/ React.createElement(
                'select',
                {
                  'aria-label':'Swap partner',value: swapWith,
                  onChange: function (e) {
                    setSwapWith(e.target.value);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '7px 10px',
                    borderRadius: 6,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    width: '100%',
                  },
                },
                /*#__PURE__*/ React.createElement('option', { value: '' }, '-- Select agent --'),
                swappable.map(function (a) {
                  return /*#__PURE__*/ React.createElement('option', { key: a.id, value: a.id }, a.name);
                })
              )
            )
        ),
      hasFull &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 12 } },
          'Full Day absence is active \u2014 remove it to add other records.'
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 } },
        hasRecords
          ? /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: onClearAll,
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '5px 12px',
                  borderRadius: 6,
                  border: '1px solid ' + C.rd + '44',
                  background: C.rd + '11',
                  color: C.rd,
                  cursor: 'pointer',
                },
              },
              'Clear All'
            )
          : /*#__PURE__*/ React.createElement('div', null),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 8 } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: ()=>{if(allowClose())onClose();},
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '6px 14px',
                borderRadius: 6,
                border: '1px solid ' + C.bo,
                background: 'transparent',
                color: C.mu,
                cursor: 'pointer',
              },
            },
            'Close'
          ),
          canAdd &&
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: handleSave,
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  fontWeight: 'bold',
                  padding: '6px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: addColor,
                  color: '#fff',
                  cursor: 'pointer',
                },
              },
              'Add'
            )
        )
      )
    )
  );
}

// ── Section 25: Department: Coverage ──
// Calculates scheduled and active coverage from shifts, absences, and lunch records.

