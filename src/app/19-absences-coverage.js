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
      alert('That record type already exists or is not available.');
      return;
    }
    if ((kind === 'early' || kind === 'late') && !time) {
      alert('Please enter a time.');
      return;
    }
    if (kind === 'swap' && !swapWith) {
      alert('Please select a swap partner.');
      return;
    }
    if (kind === 'shift' && (!shiftStart || !shiftEnd)) {
      alert('Please enter both shift times.');
      return;
    }
    if (kind === 'full' && endDate && endDate <= modalDate) {
      alert('End date must be after the start date.');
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
                value: time,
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
                    value: shiftStart,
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
                    value: shiftEnd,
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
                value: endDate,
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
                  value: swapWith,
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
              onClick: onClose,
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
/**
 * CoverageGrid — 15-minute interval coverage visualization grid.
 * Shows all active agents as lane strips across the day, color-coded by queue,
 * with absence overlays. Allows inline queue assignment per time slot.
 * @param {Object[]} agents - Full active agent roster.
 * @param {string} date - Current date string (YYYY-MM-DD).
 * @param {Function} onQueueUpdate - Persist a queue assignment change for an agent/slot.
 */
function CoverageGrid({ agents: allAgentsIn, date, onQueueUpdate, departmentId, rosterForDate }) {
  const GRID_START = 7 * 60;
  const GRID_END = 19 * 60;
  const SLOT_MIN = 30;
  const NUM_SLOTS = (GRID_END - GRID_START) / SLOT_MIN;
  const TODAY = localISO();
  const queueTools = !departmentId;
  // Keep the existing Tech Support files and use a separate private record for other departments.
  const readCoverage = (key) => {
    if (!departmentId) return JSON.parse(store.getItem(key) || '{}');
    const all = JSON.parse(store.getItem('dps-department-coverage') || '{}');
    return Object.hasOwn(all, departmentId) ? all[departmentId][key] || {} : {};
  };
  const writeCoverage = (key, record) => {
    if (!departmentId) {
      store.setItem(key, JSON.stringify(record));
      return;
    }
    const all = JSON.parse(store.getItem('dps-department-coverage') || '{}');
    const previous = Object.hasOwn(all, departmentId) ? all[departmentId] : {};
    store.setItem('dps-department-coverage', JSON.stringify({
      ...all, [departmentId]: { ...previous, [key]: record },
    }));
  };
  const [filterTeam, setFilterTeam] = React.useState('');
  const [filterQueue, setFilterQueue] = React.useState('');
  const [showQueues, setShowQueues] = React.useState(false);
  const [showTeams, setShowTeams] = React.useState(false);
  const [showLookahead, setShowLookahead] = React.useState(true);
  const [expandedDay, setExpandedDay] = React.useState(null);
  var gridDate = date || TODAY; // Schedule shows Active agents only (graduation-date aware); see onScheduleOn.
  const agents = React.useMemo(()=>(rosterForDate?rosterForDate(gridDate):allAgentsIn||[]).filter(a=>onScheduleOn(a,gridDate)),[allAgentsIn,gridDate,rosterForDate]);
  const [allAbsences, setAllAbsences] = React.useState(() => {
    try {
      return readCoverage('dps-absences');
    } catch (e) {
      return {};
    }
  });
  const [absenceModal, setAbsenceModal] = React.useState(null);

  // ── Lunch tracking ────────────────────────────────────────────────────────
  const lunchKey = (d) => 'dps-lunch-' + d;
  const [lunchTaken, setLunchTaken] = React.useState(() => {
    try {
      return readCoverage(lunchKey(gridDate));
    } catch (e) {
      return {};
    }
  });
  React.useEffect(
    function () {
      try {
        setLunchTaken(readCoverage(lunchKey(gridDate)));
      } catch (e) {
        setLunchTaken({});
      }
    },
    [gridDate]
  );
  const persistLunch = (date, next) => {
    try {
      writeCoverage(lunchKey(date), next);
    } catch (e) {}
  };
  const toggleLunch = (agentId) => {
    setLunchTaken(function (prev) {
      var next = Object.assign({}, prev);
      if (next[String(agentId)]) {
        delete next[String(agentId)];
      } else {
        next[String(agentId)] = true;
      }
      persistLunch(gridDate, next);
      return next;
    });
  };

  // ── Lunch omit (exclude from count + queue) ──────────────────────────────
  const lunchOmitKey = (d) => 'dps-lunch-omit-' + d;
  const [lunchOmit, setLunchOmit] = React.useState(() => {
    try {
      return readCoverage(lunchOmitKey(gridDate));
    } catch (e) {
      return {};
    }
  });
  React.useEffect(
    function () {
      try {
        setLunchOmit(readCoverage(lunchOmitKey(gridDate)));
      } catch (e) {
        setLunchOmit({});
      }
    },
    [gridDate]
  );
  const persistLunchOmit = (date, next) => {
    try {
      writeCoverage(lunchOmitKey(date), next);
    } catch (e) {}
  };
  const toggleLunchOmit = (agentId) => {
    setLunchOmit(function (prev) {
      var next = Object.assign({}, prev);
      if (next[String(agentId)]) {
        delete next[String(agentId)];
      } else {
        next[String(agentId)] = true;
      }
      persistLunchOmit(gridDate, next);
      return next;
    });
  };
  const [showMins, setShowMins] = React.useState(false);
  const [queueMins, setQueueMins] = React.useState(() => {
    if (!queueTools) return {};
    try {
      const saved = JSON.parse(store.getItem('dps-queue-minimums') || 'null');
      return saved || {};
    } catch (e) {
      return {};
    }
  });
  const saveMins = (mins) => {
    setQueueMins(mins);
    try {
      store.setItem('dps-queue-minimums', JSON.stringify(mins));
    } catch (e) {}
  };
  const persistAbsences = (next) => {
    try {
      writeCoverage('dps-absences', next);
    } catch (e) {}
  };
  const applyAbsenceRecord = (date, mainRec, partnerRec, rangeEnd) => {
    setAllAbsences((prev) => {
      var next;
      if (rangeEnd && mainRec.kind === 'full') {
        var cur = new Date(date + 'T12:00:00');
        var end = new Date(rangeEnd + 'T12:00:00');
        var overlaps = [];
        var tmp = new Date(cur);
        while (tmp <= end) {
          var ds = tmp.toISOString().split('T')[0];
          if (getAbsenceRecord(prev, ds, mainRec.agentId)) overlaps.push(ds);
          tmp.setDate(tmp.getDate() + 1);
        }
        if (overlaps.length > 0) {
          var proceed = window.confirm(
            overlaps.length +
              ' day(s) in this range already have a record.\n\nOverwrite all days from ' +
              date +
              ' through ' +
              rangeEnd +
              '?'
          );
          if (!proceed) return prev;
        }
        next = applyAbsenceRange(prev, date, rangeEnd, mainRec);
      } else {
        next = saveAbsenceRec(prev, date, mainRec, partnerRec || null);
      }
      persistAbsences(next);
      return next;
    }); // Keep modal open so user can add more records
  };
  const removeAbsenceByIdHandler = (date, recordId) => {
    setAllAbsences((prev) => {
      var next = removeAbsenceById(prev, date, recordId);
      persistAbsences(next);
      return next;
    });
  };
  const clearAllAbsences = (date, agentId) => {
    setAllAbsences((prev) => {
      var next = removeAbsenceRec(prev, date, agentId);
      persistAbsences(next);
      return next;
    });
    setAbsenceModal(null);
  };
  const clearAbsenceRecord = (date, agentId) => {
    setAllAbsences((prev) => {
      var next = removeAbsenceRec(prev, date, agentId);
      persistAbsences(next);
      return next;
    });
    setAbsenceModal(null);
  }; // Lookahead chip: simple full-day toggle for future dates
  const toggleAbsentForDate = (id, date) => {
    setAllAbsences((prev) => {
      var existing = getAbsenceRecord(prev, date, id);
      var next = existing
        ? removeAbsenceRec(prev, date, id)
        : saveAbsenceRec(
            prev,
            date,
            {
              id: nid(),
              agentId: id,
              kind: 'full',
              absenceType: 'Approved Time Off',
              time: null,
              swapWithId: null,
            },
            null
          );
      persistAbsences(next);
      return next;
    });
  };
  const toMin = (t) => {
    if (!t) return null;
    const parts = t.split(':').map(Number);
    return parts[0] * 60 + (parts[1] || 0);
  };
  const fmtSlot = (min) => {
    const h = Math.floor(min / 60),
      m = min % 60,
      h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${h12}${m ? ':' + String(m).padStart(2, '0') : ''}`;
  };
  const fmtTime = (t) => {
    if (!t) return '—';
    const [hh, mm] = t.split(':').map(Number);
    const ap = hh >= 12 ? 'PM' : 'AM',
      h12 = hh > 12 ? hh - 12 : hh === 0 ? 12 : hh;
    return `${h12}:${String(mm || 0).padStart(2, '0')} ${ap}`;
  };
  const getLunch = (shiftStart) => {
    if (!shiftStart) return null;
    const m = toMin(shiftStart);
    if (m === null) return null;
    const lm = m + 240; // lunch always 4hr after start
    const h = Math.floor(lm / 60),
      mn = lm % 60;
    return `${String(h).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
  };
  const slots = Array.from({ length: NUM_SLOTS }, (_, i) => GRID_START + i * SLOT_MIN);
  const visible = agents.filter((a) => {
    if (filterTeam && (a.supervisor || '') !== filterTeam) return false;
    if (filterQueue && !coverageQueueOn(a,filterQueue,gridDate)) return false;
    return true;
  });
  const sorted = [...visible].sort((a, b) => {
    const am = toMin(coverageShiftOn(a, gridDate).start) || 0,
      bm = toMin(coverageShiftOn(b, gridDate).start) || 0;
    return am !== bm ? am - bm : a.name.localeCompare(b.name);
  });
  const allMeta=agents.map(a=>coverageAgentDay(a,gridDate,agents,allAbsences,lunchOmit));
  const byId=new Map(allMeta.map(m=>[String(m.a.id),m]));
  const agentMeta=sorted.map(a=>({...byId.get(String(a.id)),teamColor:teamHex(a.team||'none')||C.mu}));
  const inShift=coverageInShift;
  const coverage=slots.map(sl=>agentMeta.filter(m=>coverageAt(m,sl).available).length);
  const presentCoverage=slots.map(sl=>agentMeta.filter(m=>coverageAt(m,sl).present).length);
  const scheduledCoverage=slots.map(sl=>agentMeta.filter(m=>coverageAt(m,sl).scheduled).length);
  const queueMeta=(queueTools?QUEUES:[]).map(q=>({q,counts:slots.map(sl=>agentMeta.filter(m=>coverageQueueOn(m.a,q.id,gridDate)&&coverageAt(m,sl).available).length)}));
  const teamKeys = [...new Set(agents.map((a) => a.team || 'none'))].sort();
  const teamMeta = teamKeys.map((tk) => ({
    tk,
    color: teamHex(tk) || C.mu,
    label:
      tk === 'none'
        ? 'No Team'
        : TEAM_COLORS[tk]
          ? tk.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          : (
              agents.find(function (x) {
                return x.team === tk && x.supervisor;
              }) || {}
            ).supervisor || tk,
    counts: slots.map(
      (sl) =>
        agentMeta.filter(function (m) {
          return (
            (m.a.team || 'none') === tk && coverageAt(m,sl).available
          );
        }).length
    ),
  }));
  const absentAgents = agentMeta.filter((m) => m.rec && m.rec.kind !== 'swap');

  // ── Notify parent of queue changes ──────────────────────────────────────
  React.useEffect(
    function () {
      if (!onQueueUpdate) return;
      var q = allMeta.filter(function (m) {
        return (
          m.lunchStr &&
          !(m.rec && m.rec.kind === 'full') &&
          !lunchOmit[String(m.a.id)] &&
          !lunchTaken[String(m.a.id)]
        );
      });
      var items = q.slice(0, 6).map(function (m) {
        var parts = m.a.name.split(' ');
        return {
          id: m.a.id,
          name: parts[0] + (parts.length > 1 ? ' ' + parts[parts.length - 1] : ''),
          lunchStr: m.lunchStr,
        };
      });
      const next={items,total:q.length};
      onQueueUpdate(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
    },
    [lunchTaken, lunchOmit, gridDate, agents, allAbsences, onQueueUpdate]
  );
  const sickCount = agentMeta.filter(function (m) {
    return m.rec && m.rec.absenceType === 'Sick';
  }).length;
  const ptoCount = agentMeta.filter(function (m) {
    return m.rec && m.rec.absenceType === 'PTO';
  }).length;
  const approvedCount = agentMeta.filter(function (m) {
    return m.rec && m.rec.absenceType === 'Approved Time Off';
  }).length;
  const swapPairCount = Math.round(
    agentMeta.filter(function (m) {
      return m.isSwap;
    }).length / 2
  );
  const presentCount = agentMeta.filter(function (m) {
    return !m.absent&&m.s!==null&&m.e!==null&&m.s<m.e;
  }).length;
  const covColor = (n) => (n === 0 ? C.rd : n <= 2 ? C.yl : C.gr);
  const inpS = {
    fontFamily: MO,
    fontSize: 11,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 5,
    padding: '4px 8px',
    color: C.tx,
    outline: 'none',
    colorScheme: 'dark',
  };
  const hdrTxt = {
    fontFamily: MO,
    fontSize: 9,
    color: C.mu,
    letterSpacing: 1,
    textAlign: 'center',
    whiteSpace: 'nowrap',
  }; // Fixed left cols: Name(150) Schedule(110) Lunch(62) | then slots | Supervisor(110)
  const COL_NAME = 190,
    COL_SCHED = 110,
    COL_LUNCH = 82,
    COL_SLOT = 40,
    COL_SUP = 75;
  const leftCols = `${COL_NAME}px ${COL_SCHED}px ${COL_LUNCH}px`;
  const gridCols = `${leftCols} repeat(${NUM_SLOTS},${COL_SLOT}px) ${COL_SUP}px`;
  const cellBorder = '1px solid ' + C.bo + '55';
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: C.su,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '3px 10px',
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
          'DATE'
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
          new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })
        ),
        gridDate === TODAY &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.gr,
                background: C.gr + '18',
                border: '1px solid ' + C.gr + '33',
                borderRadius: 4,
                padding: '1px 5px',
              },
            },
            'TODAY'
          )
      ),
      makeAbsentSet(allAbsences, gridDate).size > 0 &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: function () {
              if (window.confirm('Clear all absence records for ' + gridDate + '?')) {
                setAllAbsences(function (prev) {
                  var u = Object.assign({}, prev);
                  u[gridDate] = [];
                  persistAbsences(u);
                  return u;
                });
              }
            },
            style: {
              fontFamily: MO,
              fontSize: 9,
              padding: '3px 8px',
              borderRadius: 5,
              border: '1px solid ' + C.rd + '44',
              background: C.rd + '11',
              color: C.rd,
              cursor: 'pointer',
            },
          },
          'Clear Day'
        ),
      /*#__PURE__*/ React.createElement(
        'select',
        { value: filterTeam, onChange: (e) => setFilterTeam(e.target.value), style: inpS },
        /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Supervisors'),
        Array.from(new Set(agents.map((a) => a.supervisor).filter(Boolean)))
          .sort()
          .map((n) => /*#__PURE__*/ React.createElement('option', { key: n, value: n }, n))
      ),
      queueTools && /*#__PURE__*/ React.createElement(
        'select',
        { value: filterQueue, onChange: (e) => setFilterQueue(e.target.value), style: inpS },
        /*#__PURE__*/ React.createElement('option', { value: '' }, 'All Queues'),
        QUEUES.map((q) => /*#__PURE__*/ React.createElement('option', { key: q.id, value: q.id }, q.label))
      ),
      (filterTeam || filterQueue) &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              setFilterTeam('');
              setFilterQueue('');
            },
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '4px 8px',
              borderRadius: 5,
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.mu,
              cursor: 'pointer',
            },
          },
          '\u2715 Clear'
        ),
      React.createElement('span',{style:{fontFamily:MO,fontSize:10,color:C.mu}},'30-min samples · estimated lunch 30 min + recorded training excluded'+(gridDate<TODAY?' · Undated legacy history may be incomplete.':'')),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
        sickCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.gr,
                background: C.gr + '18',
                border: '1px solid ' + C.gr + '33',
                borderRadius: 5,
                padding: '2px 7px',
              },
            },
            sickCount + ' sick'
          ),
        ptoCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 5,
                padding: '2px 7px',
              },
            },
            ptoCount + ' PTO'
          ),
        approvedCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 5,
                padding: '2px 7px',
              },
            },
            approvedCount + ' approved'
          ),
        swapPairCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.te,
                background: C.te + '18',
                border: '1px solid ' + C.te + '33',
                borderRadius: 5,
                padding: '2px 7px',
              },
            },
            swapPairCount + (swapPairCount === 1 ? ' swap' : ' swaps')
          ),
        (function () {
          var lunchEligible = agentMeta.filter(function (m) {
            return m.lunchStr && !(m.rec && m.rec.kind === 'full') && !lunchOmit[String(m.a.id)];
          });
          var lunchLeft = lunchEligible.filter(function (m) {
            return !lunchTaken[String(m.a.id)];
          }).length;
          if (lunchEligible.length === 0) return null;
          var col = lunchLeft === 0 ? C.gr : C.yl;
          return /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: col,
                background: col + '18',
                border: '1px solid ' + col + '33',
                borderRadius: 5,
                padding: '2px 7px',
              },
            },
            '🍽 ' + (lunchLeft === 0 ? 'all lunched' : lunchLeft + ' lunch left')
          );
        })(),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          presentCount + '/' + sorted.length + ' working today'
        )
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { overflowX: 'auto', borderRadius: 8, border: '1px solid ' + C.bo, background: C.su } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'grid',
            gridTemplateColumns: gridCols,
            background: C.ca,
            borderBottom: '2px solid ' + C.bo,
            position: 'sticky',
            top: 0,
            zIndex: 2,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...hdrTxt,
              textAlign: 'left',
              padding: '7px 10px',
              fontSize: 10,
              color: C.tx,
              fontWeight: 'bold',
              borderRight: cellBorder,
            },
          },
          'TECHNICIAN'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...hdrTxt,
              padding: '7px 4px',
              borderRight: cellBorder,
              fontSize: 10,
              color: C.tx,
              fontWeight: 'bold',
            },
          },
          'SCHEDULE'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...hdrTxt,
              padding: '7px 4px',
              borderRight: cellBorder,
              fontSize: 10,
              color: C.tx,
              fontWeight: 'bold',
            },
          },
          'LUNCH'
        ),
        slots.map((sl) => {
          const isHour = sl % 60 === 0;
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: sl,
              style: {
                ...hdrTxt,
                padding: '5px 1px',
                borderRight: cellBorder,
                fontWeight: isHour ? 'bold' : 'normal',
                color: isHour ? C.tx : C.mu,
                fontSize: isHour ? 9 : 7,
              },
            },
            fmtSlot(sl)
          );
        }),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...hdrTxt,
              padding: '7px 6px',
              fontSize: 10,
              color: C.tx,
              fontWeight: 'bold',
              borderLeft: '1px solid ' + C.bo,
            },
          },
          'SUPERVISOR'
        )
      ),
      agentMeta.length === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 12, color: C.mu, padding: '30px', textAlign: 'center' } },
          'No agents match filters.'
        ),
      agentMeta.map(
        (
          {
            a,
            s,
            e,
            lm,
            lunchStr,
            teamColor,
            rec,
            recs,
            absent,
            isSwap,
            isShift,
            isLate,
            isEarly,
            swapRec,
            lateRec,
            earlyRec,
            effStart,
            effEnd,
            baseS,baseE,lunchEnd,training,
          },
          ri
        ) => {
          var partial = isLate || isEarly;
          var rowBg = absent
            ? C.rd + '08'
            : isSwap
              ? C.te + '08'
              : isShift
                ? C.pu + '08'
                : partial
                  ? C.yl + '08'
                  : ri % 2 === 0
                    ? C.su
                    : C.su + '88';
          var barColor = absent ? C.mu : isSwap ? C.te : isShift ? C.pu : partial ? C.yl : teamColor;
          var tookLunch = !!lunchTaken[String(a.id)];
          var hasAny = recs.length > 0;
          var swapPartnerName = '';
          if (isSwap && swapRec && swapRec.swapWithId) {
            var sp = agents.find(function (x) {
              return String(x.id) === String(swapRec.swapWithId);
            });
            swapPartnerName = sp ? sp.name.split(' ')[0] : '?';
          } // Build badge list from all records
          function kindColor2(k) {
            return k === 'swap' ? C.te : k === 'shift' ? C.pu : C.rd;
          }
          var badges = recs.map(function (r) {
            var col = kindColor2(r.kind);
            var at = r.absenceType || '';
            var lbl =
              r.kind === 'full'
                ? at === 'Sick'
                  ? 'SICK'
                  : at === 'PTO'
                    ? 'PTO'
                    : at === 'Approved Time Off'
                      ? 'APPR'
                      : 'ABS'
                : r.kind === 'swap'
                  ? 'SWAP' + (swapPartnerName ? ' ' + swapPartnerName : '')
                  : r.kind === 'shift'
                    ? 'SHIFT'
                    : r.kind === 'early'
                      ? 'OUT ' + (r.time ? fmtTime(r.time) : '')
                      : r.kind === 'late'
                        ? 'IN ' + (r.time ? fmtTime(r.time) : '')
                        : r.kind.toUpperCase();
            return { lbl, col, id: r.id };
          });
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: a.id,
              style: {
                display: 'grid',
                gridTemplateColumns: gridCols,
                borderBottom: cellBorder,
                background: rowBg,
                opacity: absent ? 0.55 : 1,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  padding: '0 6px 0 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  overflow: 'hidden',
                  borderRight: cellBorder,
                  minHeight: 30,
                },
              },
              /*#__PURE__*/ React.createElement('div', {
                style: {
                  width: 3,
                  height: 16,
                  borderRadius: 2,
                  background: absent ? C.rd : isSwap ? C.te : partial ? C.yl : isShift ? C.pu : teamColor,
                  flexShrink: 0,
                },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    color: absent ? C.rd : C.tx,
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    textDecoration: absent ? 'line-through' : 'none',
                  },
                },
                a.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { display: 'flex', gap: 3, flexShrink: 0, flexWrap: 'nowrap', overflow: 'hidden' },
                },
                badges.map(function (b) {
                  return /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      key: b.id,
                      style: {
                        fontFamily: MO,
                        fontSize: 7,
                        color: b.col,
                        background: b.col + '22',
                        border: '1px solid ' + b.col + '44',
                        borderRadius: 3,
                        padding: '1px 3px',
                        whiteSpace: 'nowrap',
                      },
                    },
                    b.lbl
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    setAbsenceModal({ agent: a, date: gridDate });
                  },
                  title: hasAny ? 'Edit absence records' : 'Record absence',
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    padding: '1px 5px',
                    borderRadius: 4,
                    border: '1px solid ' + (hasAny ? C.gr + '66' : C.rd + '66'),
                    background: hasAny ? C.gr + '18' : C.rd + '18',
                    color: hasAny ? C.gr : C.rd,
                    cursor: 'pointer',
                    flexShrink: 0,
                    lineHeight: 1,
                  },
                },
                hasAny ? '✓' : '✕'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: cellBorder,
                  padding: '0 4px',
                },
              },
              (function () {
                var hasPending = (a.shiftHistory || []).some(function (e) {
                  return e.effective > gridDate;
                });
                var shiftLabel = effStart && effEnd ? fmtTime(effStart) + ' – ' + fmtTime(effEnd) : '—';
                return /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, whiteSpace: 'nowrap' } },
                  shiftLabel,
                  hasPending &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { marginLeft: 3, color: C.yl, fontSize: 8 } },
                      '\u23F3'
                    )
                );
              })()
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  borderRight: cellBorder,
                  padding: '0 3px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: lunchOmit[String(a.id)] ? C.rd : C.mu,
                    whiteSpace: 'nowrap',
                    textDecoration: lunchOmit[String(a.id)] ? 'line-through' : 'none',
                  },
                },
                lunchStr ? fmtTime(lunchStr) : '—'
              ),
              lunchStr &&
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      toggleLunchOmit(a.id);
                    },
                    title: 'Omit from lunch count',
                    style: {
                      fontFamily: MO,
                      fontSize: 8,
                      padding: '1px 3px',
                      borderRadius: 3,
                      border: '1px solid ' + (lunchOmit[String(a.id)] ? C.mu + '66' : C.rd + '66'),
                      background: lunchOmit[String(a.id)] ? C.bo : C.rd + '18',
                      color: lunchOmit[String(a.id)] ? C.mu : C.rd,
                      cursor: 'pointer',
                      lineHeight: 1,
                      flexShrink: 0,
                    },
                  },
                  '✕'
                )
            ),
            slots.map((sl, si) => {
              const ins = inShift(s, e, sl);
              const state=coverageAt({s,e,lm,lunchEnd,baseS,baseE,training,absent},sl);
              var isLunchWindow=state.lunch;
              var showBar=state.present;
              const showAbsent=state.scheduled&&!state.present;
              const isFirst = showBar && (si === 0 || !inShift(s, e, slots[si - 1]));
              const isLast = showBar && (si === slots.length - 1 || !inShift(s, e, slots[si + 1]));
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: sl, title: state.training?'Recorded off-queue training':state.lunch?'Estimated lunch':state.present?'Expected present':state.scheduled?'Scheduled, absent':'Not scheduled',
                  style: {
                    height: 30,
                    borderRight: cellBorder,
                    position: 'relative',
                    overflow: 'hidden',
                    background: showAbsent ? C.rd + '18' : state.training ? C.pu+'33' : showBar ? barColor + '33' : 'transparent',
                    
                    cursor: isLunchWindow && ins && !showAbsent ? 'pointer' : 'default',
                  },
                  onClick:
                    isLunchWindow && ins && !showAbsent
                      ? function () {
                          toggleLunch(a.id);
                        }
                      : undefined,
                },
                showBar &&
                  /*#__PURE__*/ React.createElement('div', {
                    style: {
                      position: 'absolute',
                      inset: 0,
                      borderTop: isFirst ? '2px solid ' + barColor : 'none',
                      borderBottom: isLast ? '2px solid ' + barColor : 'none',
                      borderLeft: isFirst ? '2px solid ' + barColor : 'none',
                      borderRight: isLast ? '2px solid ' + barColor : 'none',
                      background: barColor + '22',
                    },
                  }),
                isLunchWindow &&
                  ins &&
                  !showAbsent &&
                  !tookLunch &&
                  /*#__PURE__*/ React.createElement('div', {
                    style: {
                      position: 'absolute',
                      inset: 0,
                      background: C.yl + '14',
                      borderTop: '1px dashed ' + C.yl + '55',
                      borderBottom: '1px dashed ' + C.yl + '55',
                    },
                  }),
                isLunchWindow &&
                  ins &&
                  !showAbsent &&
                  tookLunch &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        position: 'absolute',
                        inset: 0,
                        background: '#2a2d3a',
                        borderTop: '2px solid #52566a',
                        borderBottom: '2px solid #52566a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.gr, fontWeight: 'bold', pointerEvents: 'none' } },
                      '\u2713'
                    )
                  )
              );
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 8px',
                  borderLeft: '1px solid ' + C.bo,
                  minWidth: 120,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, whiteSpace: 'nowrap' } },
                a.supervisor || '—'
              )
            )
          );
        }
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'grid',
            gridTemplateColumns: gridCols,
            background: C.ca,
            borderTop: '2px solid ' + C.bo,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: '0 10px', display: 'flex', alignItems: 'center', borderRight: cellBorder } },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
            'AVAILABLE / PRESENT / SCHED'
          )
        ),
        /*#__PURE__*/ React.createElement('div', { style: { borderRight: cellBorder } }),
        /*#__PURE__*/ React.createElement('div', { style: { borderRight: cellBorder } }),
        coverage.map(function (n, i) {
          var missing = scheduledCoverage[i] - presentCoverage[i];
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: i, title: n+' estimated available · '+presentCoverage[i]+' expected present · '+scheduledCoverage[i]+' scheduled',
              style: {
                borderRight: cellBorder,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: 36,
                gap: 1,
              },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  fontWeight: 'bold',
                  color: covColor(n),
                  lineHeight: 1,
                },
              },
              n
            ),
            /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, fontWeight: 'bold', color: missing>0?C.rd:C.mu, lineHeight: 1 } },
                presentCoverage[i]+'/'+scheduledCoverage[i]
              )
          );
        }),
        /*#__PURE__*/ React.createElement('div', null)
      )
    ),
    (function () {
      var absPartial = agentMeta.filter(function (m) {
        return m.rec && m.rec.kind !== 'swap';
      });
      var swaps = agentMeta.filter(function (m) {
        return m.isSwap;
      });
      var showAny = absPartial.length > 0 || swaps.length > 0;
      if (!showAny) return null;
      var stripBg = absPartial.length > 0 ? C.rd + '0d' : C.te + '0d';
      var stripBorder = absPartial.length > 0 ? C.rd + '33' : C.te + '33';
      return /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            marginTop: 8,
            background: stripBg,
            border: '1px solid ' + stripBorder,
            borderRadius: 7,
            padding: '8px 12px',
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            alignItems: 'center',
          },
        },
        absPartial.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 9, color: C.rd, letterSpacing: 2, flexShrink: 0 } },
            'ABSENT'
          ),
        absPartial.map(function (m) {
          var lbl =
            m.rec.kind === 'early' && m.rec.time
              ? m.a.name.split(' ')[0] + ' (out ' + fmtTime(m.rec.time) + ')'
              : m.rec.kind === 'late' && m.rec.time
                ? m.a.name.split(' ')[0] + ' (in ' + fmtTime(m.rec.time) + ')'
                : m.a.name;
          var col = m.rec.kind === 'full' ? C.rd : C.yl;
          return /*#__PURE__*/ React.createElement(
            'span',
            {
              key: m.a.id,
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: col,
                background: col + '18',
                border: '1px solid ' + col + '44',
                borderRadius: 4,
                padding: '2px 7px',
              },
            },
            lbl
          );
        }),
        swaps.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.te,
                letterSpacing: 2,
                flexShrink: 0,
                marginLeft: absPartial.length > 0 ? 8 : 0,
              },
            },
            'SWAP'
          ),
        swaps.map(function (m) {
          var sp = agents.find(function (x) {
            return String(x.id) === String(m.rec.swapWithId);
          });
          var spName = sp ? sp.name.split(' ')[0] : '?';
          return /*#__PURE__*/ React.createElement(
            'span',
            {
              key: m.a.id,
              style: {
                fontFamily: MO,
                fontSize: 10,
                color: C.te,
                background: C.te + '18',
                border: '1px solid ' + C.te + '44',
                borderRadius: 4,
                padding: '2px 7px',
              },
            },
            m.a.name.split(' ')[0] + ' \u2194 ' + spName
          );
        })
      );
    })(),
    absenceModal &&
      /*#__PURE__*/ React.createElement(AbsenceModal, {
        agent: absenceModal.agent,
        allAgents:(rosterForDate?rosterForDate(absenceModal.date):allAgentsIn||[]).filter(a=>onScheduleOn(a,absenceModal.date)),
        existingRecords: getAbsenceRecords(allAbsences, absenceModal.date, absenceModal.agent.id),
        modalDate: absenceModal.date,
        onSave: function (mainRec, partnerRec, rangeEnd) {
          applyAbsenceRecord(absenceModal.date, mainRec, partnerRec, rangeEnd);
        },
        onRemoveById: function (recId) {
          removeAbsenceByIdHandler(absenceModal.date, recId);
        },
        onClearAll: function () {
          clearAllAbsences(absenceModal.date, absenceModal.agent.id);
        },
        onClose: function () {
          setAbsenceModal(null);
        },
      }),
    queueTools && /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginTop: 12, border: '1px solid ' + C.bo, borderRadius: 8, overflow: 'hidden' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          onClick: () => setShowQueues((v) => !v),
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            background: C.ca,
            cursor: 'pointer',
            borderBottom: showQueues ? '1px solid ' + C.bo : 'none',
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.bl, letterSpacing: 2 } },
          'QUEUE COVERAGE'
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
          showQueues ? '▲' : '▼'
        )
      ),
      showQueues &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { overflowX: 'auto' } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'grid',
                gridTemplateColumns: `200px repeat(${NUM_SLOTS},${COL_SLOT}px)`,
                background: C.ca,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { ...hdrTxt, textAlign: 'left', padding: '5px 10px', color: C.mu } },
              'QUEUE'
            ),
            slots.map((sl) => {
              const isHour = sl % 60 === 0;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: sl,
                  style: {
                    ...hdrTxt,
                    padding: '4px 1px',
                    borderLeft: cellBorder,
                    fontWeight: isHour ? 'bold' : 'normal',
                    color: isHour ? C.tx : C.mu,
                    fontSize: isHour ? 9 : 7,
                  },
                },
                fmtSlot(sl)
              );
            })
          ),
          queueMeta.map(({ q, counts }, ri) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: q.id,
                style: {
                  display: 'grid',
                  gridTemplateColumns: `200px repeat(${NUM_SLOTS},${COL_SLOT}px)`,
                  borderBottom: cellBorder,
                  background: ri % 2 === 0 ? C.su + '44' : 'transparent',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { padding: '0 10px', display: 'flex', alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: C.tx,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    },
                  },
                  q.label
                )
              ),
              counts.map((n, i) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: i,
                    style: {
                      borderLeft: cellBorder,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 24,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: n > 0 ? C.gr : C.bo } },
                    n || ''
                  )
                )
              )
            )
          )
        )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginTop: 12, border: '1px solid ' + C.bo, borderRadius: 8, overflow: 'hidden' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          onClick: () => setShowTeams((v) => !v),
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            background: C.ca,
            cursor: 'pointer',
            borderBottom: showTeams ? '1px solid ' + C.bo : 'none',
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.pu, letterSpacing: 2 } },
          'TEAM BREAKDOWN'
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
          showTeams ? '▲' : '▼'
        )
      ),
      showTeams &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { overflowX: 'auto' } },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'grid',
                gridTemplateColumns: `200px repeat(${NUM_SLOTS},${COL_SLOT}px)`,
                background: C.ca,
                borderBottom: '1px solid ' + C.bo,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { ...hdrTxt, textAlign: 'left', padding: '5px 10px', color: C.mu } },
              'TEAM'
            ),
            slots.map((sl) => {
              const isHour = sl % 60 === 0;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: sl,
                  style: {
                    ...hdrTxt,
                    padding: '4px 1px',
                    borderLeft: cellBorder,
                    fontWeight: isHour ? 'bold' : 'normal',
                    color: isHour ? C.tx : C.mu,
                    fontSize: isHour ? 9 : 7,
                  },
                },
                fmtSlot(sl)
              );
            })
          ),
          teamMeta.map(({ tk, color, label, counts }, ri) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: tk,
                style: {
                  display: 'grid',
                  gridTemplateColumns: `200px repeat(${NUM_SLOTS},${COL_SLOT}px)`,
                  borderBottom: cellBorder,
                  background: ri % 2 === 0 ? C.su + '44' : 'transparent',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { padding: '0 10px', display: 'flex', alignItems: 'center', gap: 6 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: { width: 3, height: 14, borderRadius: 2, background: color, flexShrink: 0 },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.tx } },
                  label
                )
              ),
              counts.map((n, i) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: i,
                    style: {
                      borderLeft: cellBorder,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: 24,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: n > 0 ? color : C.bo } },
                    n || ''
                  )
                )
              )
            )
          )
        )
    ),
    queueTools && /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginTop: 12, border: '1px solid ' + C.bo, borderRadius: 8, overflow: 'hidden' } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          onClick: () => setShowMins((v) => !v),
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
            background: C.ca,
            cursor: 'pointer',
            borderBottom: showMins ? '1px solid ' + C.bo : 'none',
          },
        },
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 10, color: C.gr, letterSpacing: 2 } },
          '\u2699 QUEUE MINIMUMS'
        ),
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
          showMins ? '▲' : '▼'
        )
      ),
      showMins &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: '10px 12px', background: C.su } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 10 } },
            'Set the minimum viable headcount per queue. Below this = \uD83D\uDD34 DANGER regardless of %.'
          ),
          QUEUES.map((q) => {
            const base = agents.filter(a=>coverageQueueOn(a,q.id,gridDate)).length;
            const cur = Object.hasOwn(queueMins,q.id)?queueMins[q.id]:Math.floor(base*.75);
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: q.id,
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 7,
                  padding: '6px 10px',
                  background: C.ca,
                  borderRadius: 6,
                  border: '1px solid ' + C.bo,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.tx, flex: 1 } },
                q.label.split('/')[0].trim()
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                'baseline ',
                base
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => saveMins({ ...queueMins, [q.id]: Math.max(0, cur - 1) }),
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    width: 24,
                    height: 24,
                    borderRadius: 4,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    cursor: 'pointer',
                    padding: 0,
                  },
                },
                '\u2212'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    fontWeight: 'bold',
                    color: cur > 0 ? C.or : C.mu,
                    width: 20,
                    textAlign: 'center',
                  },
                },
                cur
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => saveMins({ ...queueMins, [q.id]: Math.min(base, cur + 1) }),
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    width: 24,
                    height: 24,
                    borderRadius: 4,
                    border: '1px solid ' + C.bo,
                    background: C.ca,
                    color: C.tx,
                    cursor: 'pointer',
                    padding: 0,
                  },
                },
                '+'
              )
            );
          }),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: () => saveMins({}),
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '4px 12px',
                borderRadius: 5,
                border: '1px solid ' + C.bo,
                background: C.ca,
                color: C.mu,
                cursor: 'pointer',
                marginTop: 4,
              },
            },
            '\u21BA Reset to Auto (75% of scheduled)'
          )
        )
    ),
    (() => {
      const rosterOn=day=>(rosterForDate?rosterForDate(day):allAgentsIn||[]).filter(a=>onScheduleOn(a,day));
      const weekdays = [];
      const d = new Date(gridDate + 'T12:00:00');
      d.setDate(d.getDate() + 1);
      while (weekdays.length < 7) {
        const dow = d.getDay();
        if (dow !== 0 && dow !== 6) {
          weekdays.push(d.toISOString().split('T')[0]);
        }
        d.setDate(d.getDate() + 1);
      }
      const fmtDay = (iso) => {
        const dt = new Date(iso + 'T12:00:00');
        return {
          dow: dt.toLocaleDateString('en-US', { weekday: 'short' }),
          date: dt.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
        };
      };
      const worstQueue=(rows,iso)=>{
        let worst=null;
        for(const minute of slots)for(const stat of coverageQueueStats(rows,QUEUES,iso,minute,queueMins)) {
          if(!rows.some(m=>coverageAt(m,minute).scheduled))continue;
          const score=stat.available===0?-2:stat.available<stat.min?-1:stat.pct;
          if(!worst||score<worst.score)worst={...stat,score,present:stat.available,label:stat.q.label.split('/')[0].trim()};
        }
        return worst;
      };
      const badgeFor = (pct, present, min) => {
        if (pct === null) return null;
        if (pct === 0) return { text: '⛔ ZERO', color: C.rd };
        if (present < min) return { text: '🔴 DANGER', color: C.rd };
        if (pct < 90) return { text: '🟡 THIN', color: C.yl };
        return { text: '✓ OK', color: C.gr };
      };
      return /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginTop: 12, border: '1px solid ' + C.bo, borderRadius: 8, overflow: 'hidden' } },
        /*#__PURE__*/ React.createElement(
          'div',
          {
            onClick: () => setShowLookahead((v) => !v),
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              background: C.ca,
              cursor: 'pointer',
              borderBottom: showLookahead ? '1px solid ' + C.bo : 'none',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2 } },
            '\uD83D\uDCC5 7-DAY COVERAGE LOOKAHEAD'
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
            showLookahead ? '▲' : '▼'
          )
        ),
        showLookahead &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '10px 12px' } },
            weekdays.map((iso) => {
              const activeOnly=rosterOn(iso);
              let omit={};try{omit=readCoverage(lunchOmitKey(iso));}catch(e){}
              const rows=activeOnly.map(a=>coverageAgentDay(a,iso,activeOnly,allAbsences,omit));
              const trueAbsentCount=rows.filter(m=>m.absent).length;
              const {missingOpeners:openers,missingClosers:closers}=coverageBoundaryGaps(rows);
              const wq=worstQueue(rows,iso);
              const badge = badgeFor(
                nz((wq || {}).pct, null),
                nz((wq || {}).present, 0),
                nz((wq || {}).min, 0)
              );
              const { dow, date } = fmtDay(iso);
              const isExp = expandedDay === iso;
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  key: iso,
                  style: {
                    marginBottom: 6,
                    border: '1px solid ' + (badge && badge.color !== C.gr ? badge.color + '44' : C.bo),
                    borderRadius: 7,
                    overflow: 'hidden',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    onClick: () => setExpandedDay(isExp ? null : iso),
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '7px 10px',
                      background: C.ca,
                      cursor: 'pointer',
                      flexWrap: 'wrap',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 12,
                        color: C.tx,
                        fontWeight: 'bold',
                        minWidth: 32,
                      },
                    },
                    dow
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu, minWidth: 40 } },
                    date
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        color: trueAbsentCount > 0 ? C.rd : C.mu,
                        background: trueAbsentCount > 0 ? C.rd + '18' : 'transparent',
                        border: trueAbsentCount > 0 ? '1px solid ' + C.rd + '44' : '1px solid transparent',
                        borderRadius: 4,
                        padding: '1px 7px',
                      },
                    },
                    trueAbsentCount > 0 ? trueAbsentCount + ' absent' : 'Full'
                  ),
                  badge &&
                    badge.color !== C.gr &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: badge.color,
                          border: '1px solid ' + badge.color + '55',
                          borderRadius: 4,
                          padding: '1px 7px',
                        },
                      },
                      badge.text,
                      ' \u2014 ',
                      wq.label+' @ '+fmtSlot(wq.minute)
                    ),
                  openers.length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.rd,
                          border: '1px solid ' + C.rd + '44',
                          borderRadius: 4,
                          padding: '1px 7px',
                        },
                      },
                      '\uD83D\uDD34 Opener out'
                    ),
                  closers.length > 0 &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.yl,
                          border: '1px solid ' + C.yl + '44',
                          borderRadius: 4,
                          padding: '1px 7px',
                        },
                      },
                      '\uD83D\uDFE1 Closer out'
                    ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginLeft: 'auto' } },
                    isExp ? '▲' : '▼'
                  )
                ),
                isExp &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { padding: '10px 12px', background: C.su } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill,minmax(145px,1fr))',
                          gap: 6,
                          marginBottom: 10,
                        },
                      },
                      QUEUES.map((q) => {
                        const stat=coverageQueueStats(rows,[q],iso,wq?.minute??720,queueMins)[0];
                        const base={length:stat.base},present={length:stat.available},pct=stat.pct,min=stat.min;
                        const col = pct === 0 ? C.rd : present.length < min ? C.rd : pct < 90 ? C.yl : C.gr;
                        const flagged = pct < 90 || present.length < min;
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: q.id,
                            style: {
                              background: C.ca,
                              border: '1px solid ' + (flagged ? col + '55' : C.bo),
                              borderRadius: 6,
                              padding: '7px 9px',
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'baseline',
                                marginBottom: 2,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                              q.label.split('/')[0].trim().toUpperCase()
                            ),
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 9, color: col, fontWeight: 'bold' } },
                              present.length < min ? '🔴 DANGER' : pct < 90 ? '🟡 THIN' : '✓'
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { display: 'flex', alignItems: 'baseline', gap: 4 } },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 18,
                                  fontWeight: 'bold',
                                  color: col,
                                  lineHeight: 1,
                                },
                              },
                              present.length
                            ),
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                              '/ ',
                              base.length
                            ),
                            min > 0 &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginLeft: 'auto' } },
                                'min ',
                                min
                              )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { height: 3, background: C.bo, borderRadius: 2, marginTop: 4 } },
                            /*#__PURE__*/ React.createElement('div', {
                              style: { height: '100%', width: Math.min(100,pct) + '%', background: col, borderRadius: 2 },
                            })
                          )
                        );
                      })
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.mu,
                          letterSpacing: 1,
                          marginBottom: 5,
                        },
                      },
                      'CLICK AGENT TO ADD OR EDIT ABSENCE'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', flexWrap: 'wrap', gap: 5 } },
                      activeOnly
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map((a) => {
                          const chipRecs=getAbsenceRecords(allAbsences,iso,a.id);
                          var absent=chipRecs.some(r=>r.kind==='full');
                          var isSwap=chipRecs.some(r=>r.kind==='swap');
                          const partial=chipRecs.length&&!absent&&!isSwap;
                          return /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              key: a.id,
                              title:chipRecs.length?'Edit existing absence records':'Add full-day absence',
                              onClick: () => chipRecs.length?setAbsenceModal({agent:a,date:iso}):toggleAbsentForDate(a.id,iso),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '3px 9px',
                                borderRadius: 4,
                                cursor: 'pointer',
                                border: '1px solid ' + (absent ? C.rd + '66' : isSwap ? C.te + '55' : partial?C.yl+'66':C.bo),
                                background: absent ? C.rd + '22' : isSwap ? C.te + '18' : C.ca,
                                color: absent ? C.rd : isSwap ? C.te : partial?C.yl:C.tx,
                                transition: 'all .15s',
                                textDecoration: absent ? 'line-through' : 'none',
                              },
                            },
                            a.name
                          );
                        })
                    )
                  )
              );
            })
          )
      );
    })()
  );
}

