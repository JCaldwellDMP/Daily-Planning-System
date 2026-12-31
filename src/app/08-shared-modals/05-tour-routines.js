/**
 * TourModal — create or edit a daily tour schedule entry.
 * A tour is a structured check-in visit with time, agent, and notes.
 * @param {Function} onSave - Called with the tour object on save.
 * @param {Function} onClose - Modal close handler.
 * @param {Object|null} existing - Existing tour to edit, or null to create new.
 */
function TourModal({ onSave, onClose, existing }) {
  var isEdit = !!(existing && existing.id);
  var [dealer, setDealer] = useState(isEdit ? existing.dealer : '');
  var [date, setDate] = useState(() => isEdit ? existing.date : localISO());
  var [time, setTime] = useState(isEdit ? existing.time : '10:00');
  var [endTime, setEndTime] = useState(isEdit ? existing.endTime : '10:30');
  var [dndEnabled, setDndEnabled] = useState(isEdit ? existing.dndEnabled !== false : true);
  var [dndTime, setDndTime] = useState(isEdit ? existing.dndTime : '09:30');
  var [dndEdited, setDndEdited] = useState(false);
  const close=useEditorClose([dealer,date,time,endTime,dndEnabled,dndTime],'tour',onClose);
  var handleTimeChange = function (val) {
    setTime(val);
    if (!dndEdited) setDndTime(subtractMins(val, 30));
  };
  var teamsLabel = '';
  var tourLabel = '';
  if (date) {
    var tdStr = tourTeamsDate(date);
    teamsLabel = new Date(tdStr + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    tourLabel = new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  var timeDisp = toSlot(time);
  var canSave = dealer.trim().length > 0 && date.length > 0;
  var handleSave = function () {
    if (!canSave) return;
    var saved = {
      id: isEdit ? existing.id : nid(),
      dealer: dealer.trim(),
      date: date,
      time: time,
      endTime: endTime,
      dndEnabled: dndEnabled,
      dndTime: dndEnabled ? dndTime : null,
      taskIds: isEdit ? existing.taskIds || [] : [],
      existingDate: isEdit ? existing.date : null,
      createdAt: isEdit ? existing.createdAt : new Date().toISOString(),
    };
    onSave(saved);
  };
  var inp = {
    fontFamily: MO,
    fontSize: 13,
    color: C.tx,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '8px 12px',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  };
  var lbl = {
    fontFamily: MO,
    fontSize: 10,
    color: C.mu,
    letterSpacing: 1,
    marginBottom: 4,
    display: 'block',
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: close, width: 480 },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 20 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 13, color: C.or, letterSpacing: 2, marginBottom: 16 } },
        isEdit ? 'EDIT TOUR' : 'SCHEDULE TOUR'
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement('span', { style: lbl }, 'DEALER / COMPANY'),
        /*#__PURE__*/ React.createElement('input', {
          value: dealer,
          onChange: function (e) {
            setDealer(e.target.value);
          },
          placeholder: 'e.g. Atronic',
          style: inp,
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement('span', { style: lbl }, 'TOUR DATE'),
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          value: date,
          onChange: function (e) {
            setDate(e.target.value);
          },
          style: {
            fontFamily: MO,
            fontSize: 13,
            color: date ? C.tx : C.mu,
            background: C.ca,
            border: '1px solid ' + (date ? C.bl : C.bo),
            borderRadius: 6,
            padding: '8px 12px',
            width: '100%',
            boxSizing: 'border-box',
            outline: 'none',
            colorScheme: 'dark',
          },
        })
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 12, marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lbl }, 'TOUR TIME IN DEPT'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: time,
            onChange: function (e) {
              handleTimeChange(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { flex: 1 } },
          /*#__PURE__*/ React.createElement('span', { style: lbl }, 'END TIME'),
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: endTime,
            onChange: function (e) {
              setEndTime(e.target.value);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 16 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 } },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, letterSpacing: 1 } },
            'DND BLACKOUT'
          ),
          /*#__PURE__*/ React.createElement(
            'label',
            { style: { display: 'flex', gap: 5, alignItems: 'center', cursor: 'pointer' } },
            /*#__PURE__*/ React.createElement('input', {
              type: 'checkbox',
              checked: dndEnabled,
              onChange: function (e) {
                setDndEnabled(e.target.checked);
              },
              style: { accentColor: C.yl },
            }),
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 10, color: dndEnabled ? C.yl : C.mu } },
              dndEnabled ? 'Enabled (30 min before)' : 'Disabled'
            )
          )
        ),
        dndEnabled &&
          /*#__PURE__*/ React.createElement('input', {
            type: 'time',
            value: dndTime,
            onChange: function (e) {
              setDndTime(e.target.value);
              setDndEdited(true);
            },
            style: {
              fontFamily: MO,
              fontSize: 13,
              color: C.tx,
              background: C.ca,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: '8px 12px',
              width: '100%',
              boxSizing: 'border-box',
              outline: 'none',
              colorScheme: 'dark',
            },
          })
      ),
      date &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              background: C.bg,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
              padding: 10,
              marginBottom: 16,
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
            isEdit ? 'TASKS TO BE RECREATED' : 'TASKS TO BE CREATED'
          ),
          dndEnabled &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.pu, marginBottom: 5 } },
              'Tour: Future Date Teams - ' + (dealer || '[Dealer]'),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { color: C.mu, fontSize: 10 } },
                ' -> ' + teamsLabel
              )
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.or } },
            'Tour: ' + (dealer || '[Dealer]') + ' @ ' + timeDisp,
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { color: C.mu, fontSize: 10 } },
              ' -> ' + tourLabel
            )
          )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: close,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '8px 16px',
              borderRadius: 6,
              cursor: 'pointer',
              border: '1px solid ' + C.bo,
              background: C.ca,
              color: C.mu,
            },
          },
          'Cancel'
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: handleSave,
            disabled: !canSave,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '8px 16px',
              borderRadius: 6,
              cursor: canSave ? 'pointer' : 'not-allowed',
              border: '1px solid ' + (canSave ? C.or : C.bo),
              background: canSave ? C.or + '22' : C.ca,
              color: canSave ? C.or : C.mu,
              fontWeight: 'bold',
            },
          },
          isEdit ? 'Update Tour' : 'Schedule Tour'
        )
      )
    )
  );
}

// ── Agent History Modal ────────────────────────────────────────────────────────
/** Resolves a routine's chosen priority and preserves the built-in default for older tours. */
function routineDefaultPriority(routine) {
  if (Object.hasOwn(priOrder, routine.priority)) return routine.priority;
  return routine.priority === null || routine.kind !== 'tour' ? null : 'High';
}

/**
 * RoutineEditModal — create or edit a recurring task routine.
 * Routines inject task items into the Collect tab on selected days.
 * @param {Object|null} routine - Existing routine to edit, or null to create.
 * @param {Function} onSave - Called with updated routine on save.
 * @param {Function} onDelete - Called to delete this routine.
 * @param {Function} onClose - Modal close handler.
 */
function RoutineEditModal({ routine, meetingTeams, meetingRoster, onSave, onDelete, onClose }) {
  var inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    color: C.tx,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '5px 8px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  };
  var DAY_LABELS = [
    { v: 1, l: 'Mon' },
    { v: 2, l: 'Tue' },
    { v: 3, l: 'Wed' },
    { v: 4, l: 'Thu' },
    { v: 5, l: 'Fri' },
    { v: 6, l: 'Sat' },
    { v: 0, l: 'Sun' },
  ];
  var WEEK_OPTS = [
    { v: 1, l: '1st' },
    { v: 2, l: '2nd' },
    { v: 3, l: '3rd' },
    { v: 4, l: '4th' },
    { v: 5, l: '5th' },
    { v: -1, l: 'Last' },
  ];
  var blank = {
    id: nid(),
    title: '',
    kind: 'standard',
    frequency: 'weekly',
    repeatEvery: 1,
    days: [],
    monthlyType: 'date',
    monthDay: 1,
    monthWeek: 1,
    monthDow: 1,
    skipWeekends: false,
    startDate: localISO(),
    endDate: '',
    indefinite: true,
    timeBlock: false,
    startTime: '08:00',
    endTime: '08:30',
    generated: {},
  };
  const [initialDraft] = useState(() => routine ? { ...blank, ...routine } : blank);
  var [draft, setDraft] = useState(initialDraft);
  const close=useEditorClose(draft,'routine',onClose);
  var [confirmDel, setConfirmDel] = useState(false);
  var sf = function (k, v) {
    setDraft(function (p) {
      return Object.assign({}, p, { [k]: v });
    });
  };
  var toggleDay = function (v) {
    setDraft(function (p) {
      var days = p.days || [];
      var has = days.indexOf(v) !== -1;
      return Object.assign({}, p, {
        days: has
          ? days.filter(function (d) {
              return d !== v;
            })
          : [...days, v].sort(),
      });
    });
  };
  var isMonthly = draft.frequency === 'monthly';
  const isTour = draft.kind === 'tour';
  const isStandup = draft.kind === 'standup';
  const hasTimeBlock = isTour || isStandup || draft.timeBlock;
  var weeklyOk = (draft.days || []).length > 0;
  var monthlyOk =
    draft.monthlyType === 'date'
      ? draft.monthDay >= 1 && draft.monthDay <= 31
      : draft.monthWeek && Number.isInteger(Number(draft.monthDow)) && Number(draft.monthDow)>=0 && Number(draft.monthDow)<=6;
  var timeOk = !hasTimeBlock || (draft.startTime && draft.endTime && draft.startTime < draft.endTime);
  var canSave =
    draft.title.trim() &&
    (isMonthly ? monthlyOk : weeklyOk) &&
    isPlannerDate(draft.startDate) &&
    (draft.indefinite || (isPlannerDate(draft.endDate) && draft.endDate >= draft.startDate)) &&
    timeOk;
  var btnBase = { fontFamily: MO, fontSize: 11, padding: '5px 14px', borderRadius: 5, cursor: 'pointer' };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: close, width: 500 },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          padding: '14px 20px',
          borderBottom: '1px solid ' + C.bo,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { color: C.gr, fontFamily: MO, fontSize: 11, letterSpacing: 2 } },
        routine ? 'EDIT ROUTINE' : '+ NEW ROUTINE'
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: close,
          style: {
            fontFamily: MO,
            fontSize: 12,
            padding: '3px 9px',
            background: 'transparent',
            border: '1px solid ' + C.bo,
            borderRadius: 5,
            color: C.mu,
            cursor: 'pointer',
          },
        },
        '\u2715'
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: '18px 20px' } },
      React.createElement(
        'label',
        { style: { display: 'grid', gap: 5, marginBottom: 14, color: C.mu, fontSize: 11 } },
        'Routine type',
        React.createElement(
          'select',
          { value: draft.kind || 'standard', onChange: (event) => sf('kind', event.target.value), style: inpS },
          React.createElement('option', { value: 'standard' }, 'Standard'),
          React.createElement('option', { value: 'tour' }, 'Tour'),
          React.createElement('option', { value: 'standup' }, 'Stand-up')
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
          isTour ? 'DEALER / TOUR NAME' : 'TITLE'
        ),
        /*#__PURE__*/ React.createElement('input', {
          value: draft.title || '',
          onChange: function (e) {
            sf('title', e.target.value);
          },
          'aria-label': isTour ? 'Dealer or tour name' : 'Routine title',
          placeholder: isTour ? 'e.g. Dealer onboarding tour' : 'e.g. Monday Report',
          style: inpS,
        })
      ),
      React.createElement(
        'label',
        { style: { display: 'grid', gap: 5, marginBottom: 14, color: C.mu, fontSize: 11 } },
        'Default priority',
        React.createElement(
          'select',
          {
            value: routineDefaultPriority(draft) ?? '',
            onChange: (event) => sf('priority', event.target.value || null),
            style: inpS,
          },
          React.createElement('option', { value: '' }, 'No priority'),
          Object.keys(priOrder).map((priority) => React.createElement('option', { key: priority, value: priority }, priority))
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
          'FREQUENCY'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              gap: 0,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid ' + C.bo,
              width: 'fit-content',
            },
          },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                sf('frequency', 'weekly');
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 16px',
                background: !isMonthly ? C.gr + '22' : C.ca,
                color: !isMonthly ? C.gr : C.mu,
                border: 'none',
                borderRight: '1px solid ' + C.bo,
                cursor: 'pointer',
                fontWeight: !isMonthly ? 'bold' : 'normal',
              },
            },
            'Weekly'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                sf('frequency', 'monthly');
              },
              style: {
                fontFamily: MO,
                fontSize: 11,
                padding: '5px 16px',
                background: isMonthly ? C.te + '22' : C.ca,
                color: isMonthly ? C.te : C.mu,
                border: 'none',
                cursor: 'pointer',
                fontWeight: isMonthly ? 'bold' : 'normal',
              },
            },
            'Monthly'
          )
        )
      ),
      React.createElement('label', { style: { display:'flex', alignItems:'center', gap:8, marginBottom:14, color:C.mu, fontSize:11 } },
        'Repeat every',
        React.createElement('select', { value:routineInterval(draft), onChange:e=>sf('repeatEvery',Number(e.target.value)), style:{...inpS,width:70}, 'aria-label':'Repeat interval' },
          Array.from({length:12},(_,i)=>React.createElement('option',{key:i+1,value:i+1},i+1))),
        isMonthly ? 'month(s)' : 'week(s)'),
      !isMonthly &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { marginBottom: 14 } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 6 } },
            'REPEAT ON'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            DAY_LABELS.map(function (d) {
              var on = (draft.days || []).indexOf(d.v) !== -1;
              return /*#__PURE__*/ React.createElement(
                'button',
                {
                  key: d.v,
                  onClick: function () {
                    toggleDay(d.v);
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 5,
                    border: '1px solid ' + (on ? C.gr : C.bo),
                    background: on ? C.gr + '22' : C.ca,
                    color: on ? C.gr : C.mu,
                    cursor: 'pointer',
                    fontWeight: on ? 'bold' : 'normal',
                  },
                },
                d.l
              );
            })
          )
        ),
      isMonthly &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              marginBottom: 14,
              padding: '12px 14px',
              background: C.su,
              borderRadius: 7,
              border: '1px solid ' + C.te + '33',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 8 } },
            'REPEAT ON'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 0,
                borderRadius: 6,
                overflow: 'hidden',
                border: '1px solid ' + C.bo,
                width: 'fit-content',
                marginBottom: 12,
              },
            },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  sf('monthlyType', 'date');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 14px',
                  background: draft.monthlyType === 'date' ? C.te + '22' : C.ca,
                  color: draft.monthlyType === 'date' ? C.te : C.mu,
                  border: 'none',
                  borderRight: '1px solid ' + C.bo,
                  cursor: 'pointer',
                  fontWeight: draft.monthlyType === 'date' ? 'bold' : 'normal',
                },
              },
              'By Date'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: function () {
                  sf('monthlyType', 'weekday');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '4px 14px',
                  background: draft.monthlyType === 'weekday' ? C.te + '22' : C.ca,
                  color: draft.monthlyType === 'weekday' ? C.te : C.mu,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: draft.monthlyType === 'weekday' ? 'bold' : 'normal',
                },
              },
              'By Weekday'
            )
          ),
          draft.monthlyType === 'date' &&
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Day of month (1–31; short months use the last day):'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 } },
                [
                  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
                  26, 27, 28, 29, 30, 31,
                ].map(function (n) {
                  var on = draft.monthDay === n;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: n,
                      onClick: function () {
                        sf('monthDay', n);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        width: 30,
                        height: 28,
                        borderRadius: 4,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    n
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'label',
                { style: { display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' } },
                /*#__PURE__*/ React.createElement('input', {
                  type: 'checkbox',
                  checked: !!draft.skipWeekends,
                  onChange: function (e) {
                    sf('skipWeekends', e.target.checked);
                  },
                  style: { accentColor: C.te },
                }),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: draft.skipWeekends ? C.te : C.mu } },
                  'If date falls on weekend, use next weekday'
                )
              )
            ),
          draft.monthlyType === 'weekday' &&
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Which occurrence:'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 5, marginBottom: 10, flexWrap: 'wrap' } },
                WEEK_OPTS.map(function (w) {
                  var on = draft.monthWeek === w.v;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: w.v,
                      onClick: function () {
                        sf('monthWeek', w.v);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    w.l
                  );
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                'Day of week:'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 5, flexWrap: 'wrap' } },
                DAY_LABELS.map(function (d) {
                  var on = draft.monthDow === d.v;
                  return /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: d.v,
                      onClick: function () {
                        sf('monthDow', d.v);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 5,
                        border: '1px solid ' + (on ? C.te : C.bo),
                        background: on ? C.te + '22' : C.ca,
                        color: on ? C.te : C.mu,
                        cursor: 'pointer',
                        fontWeight: on ? 'bold' : 'normal',
                      },
                    },
                    d.l
                  );
                })
              )
            )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 } },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
            'START DATE'
          ),
          /*#__PURE__*/ React.createElement('input', {
            type: 'date',
            value: draft.startDate || '',
            onChange: function (e) {
              sf('startDate', e.target.value);
            },
            style: Object.assign({}, inpS, { colorScheme: 'dark' }),
          })
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
              'END DATE'
            ),
            /*#__PURE__*/ React.createElement(
              'label',
              { style: { display: 'flex', gap: 4, alignItems: 'center', cursor: 'pointer' } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'checkbox',
                checked: !!draft.indefinite,
                onChange: function (e) {
                  sf('indefinite', e.target.checked);
                },
                style: { accentColor: C.gr },
              }),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 9, color: draft.indefinite ? C.gr : C.mu } },
                'Indefinite'
              )
            )
          ),
          /*#__PURE__*/ React.createElement('input', {
            type: 'date',
            value: draft.endDate || '',
            onChange: function (e) {
              sf('endDate', e.target.value);
            },
            disabled: !!draft.indefinite,
            style: Object.assign({}, inpS, { colorScheme: 'dark', opacity: draft.indefinite ? 0.4 : 1 }),
          })
        )
      ),
      isStandup && React.createElement(MeetingAttendeePicker, {
        teams: meetingTeams, roster: meetingRoster, selection: draft.attendeeSelection,
        onChange: (selection) => sf('attendeeSelection', selection),
      }),
      !isTour && !isStandup && /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginBottom: 12 } },
        /*#__PURE__*/ React.createElement(
          'label',
          { style: { display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' } },
          /*#__PURE__*/ React.createElement('input', {
            type: 'checkbox',
            checked: !!draft.timeBlock,
            onChange: function (e) {
              sf('timeBlock', e.target.checked);
            },
            style: { accentColor: C.or },
          }),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 11, color: draft.timeBlock ? C.or : C.mu } },
            'Add to Schedule (time block)'
          )
        )
      ),
      hasTimeBlock&&React.createElement('div',{style:{display:'flex',gap:8,alignItems:'center',marginBottom:12}},
        React.createElement('label',null,React.createElement('input',{type:'checkbox',checked:!!draft.timerDraftEnabled,onChange:e=>{const enabled=e.target.checked;setDraft(p=>({...p,timerDraftEnabled:enabled,timerDraftSince:enabled?localISO():p.timerDraftSince,timerDraftCategory:p.timerDraftCategory||timerDraftDefaultDef()?.id}));}}),'Create a timer draft for each occurrence'),
        draft.timerDraftEnabled&&React.createElement('select',{'aria-label':'Routine draft timer',value:draft.timerDraftCategory||'',onChange:e=>sf('timerDraftCategory',e.target.value)},...loadTimerDefs().filter(d=>!d.retiredDate).map(d=>React.createElement('option',{key:d.id,value:d.id},d.label)))),
      hasTimeBlock &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 14,
              padding: '10px 12px',
              background: C.su,
              borderRadius: 6,
              border: '1px solid ' + C.or + '33',
            },
          },
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'START TIME'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'time',
              'aria-label': 'Start time',
              value: draft.startTime || '',
              onChange: function (e) {
                sf('startTime', e.target.value);
              },
              style: Object.assign({}, inpS, { colorScheme: 'dark' }),
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
              'END TIME'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'time',
              'aria-label': 'End time',
              value: draft.endTime || '',
              onChange: function (e) {
                sf('endTime', e.target.value);
              },
              style: Object.assign({}, inpS, { colorScheme: 'dark' }),
            })
          )
        ),
      isTour &&
        React.createElement(
          'div',
          { style: { marginBottom: 14, fontSize: 11 } },
          React.createElement(
            'label',
            { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            React.createElement('input', {
              type: 'checkbox',
              checked: draft.tourPrep !== false,
              onChange: (event) => sf('tourPrep', event.target.checked),
            }),
            'Add the advance Teams / DND prep task'
          ),
          draft.tourPrep !== false &&
            React.createElement(
              'label',
              { style: { display: 'grid', gap: 5, marginTop: 8, color: C.mu } },
              'DND time',
              React.createElement('input', {
                type: 'time',
                value: draft.tourDndTime || (draft.startTime ? subtractMins(draft.startTime, 30) : ''),
                onChange: (event) => sf('tourDndTime', event.target.value),
                style: { ...inpS, colorScheme: 'dark' },
              })
            )
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 } },
        routine
          ? confirmDel
            ? /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                  'Delete this routine?'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      onDelete(routine.id);
                    },
                    style: Object.assign({}, btnBase, {
                      border: '1px solid ' + C.rd,
                      background: '#2a1515',
                      color: C.rd,
                    }),
                  },
                  'Yes'
                ),
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      setConfirmDel(false);
                    },
                    style: Object.assign({}, btnBase, {
                      border: '1px solid ' + C.bo,
                      background: 'transparent',
                      color: C.mu,
                    }),
                  },
                  'Cancel'
                )
              )
            : /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    setConfirmDel(true);
                  },
                  style: Object.assign({}, btnBase, {
                    border: '1px solid ' + C.rd + '44',
                    background: 'transparent',
                    color: C.rd,
                  }),
                },
                'Delete'
              )
          : /*#__PURE__*/ React.createElement('div', null),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 8 } },
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: close,
              style: Object.assign({}, btnBase, {
                border: '1px solid ' + C.bo,
                background: 'transparent',
                color: C.mu,
              }),
            },
            'Cancel'
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: function () {
                if (canSave) {
                  const keepOccurrences = routine && Object.keys(draft).every((key) =>
                    key === 'priority' || JSON.stringify(draft[key]) === JSON.stringify(initialDraft[key]));
                  onSave(draft, keepOccurrences);
                }
              },
              disabled: !canSave,
              style: Object.assign({}, btnBase, {
                border: '1px solid ' + (canSave ? C.gr : C.bo + '44'),
                background: canSave ? C.gr + '22' : 'transparent',
                color: canSave ? C.gr : C.mu,
                cursor: canSave ? 'pointer' : 'not-allowed',
              }),
            },
            'Save'
          )
        )
      )
    )
  );
}

