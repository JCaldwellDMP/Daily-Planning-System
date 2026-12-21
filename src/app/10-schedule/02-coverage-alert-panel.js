// ── CoverageAlertPanel ────────────────────────────────────────────────────────
/**
 * CoverageAlertPanel — alert banner shown when agents have coverage gaps.
 * Inspects the agent roster for the given date and lists coverage issues.
 * @param {Object[]} agents - Full agent roster array.
 * @param {string} date - Current date string (YYYY-MM-DD).
 */
function CoverageAlertPanel({ agents, date, nowMin }) {
  const TODAY = localISO();
  var gridDate = date || TODAY;
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(null);
  const absences = (() => {
    try {
      return JSON.parse(store.getItem('dps-absences') || '{}');
    } catch (e) {
      return {};
    }
  })();
  const [sampleTime,setSampleTime]=useState('');
  useEffect(()=>setSampleTime(''),[gridDate]);
  const minute=coverageMinute(sampleTime)??(gridDate===TODAY&&Number.isFinite(nowMin)?nowMin:720);
  const duringHours=minute>=420&&minute<1140;
  const active=agents.filter(a=>onScheduleOn(a,gridDate));
  const qMins=(()=>{try{return JSON.parse(store.getItem('dps-queue-minimums')||'null')||{};}catch(e){return {};}})();
  const lunchOmit=(()=>{try{return JSON.parse(store.getItem('dps-lunch-omit-'+gridDate)||'{}');}catch(e){return {};}})();
  const rows=active.map(a=>coverageAgentDay(a,gridDate,active,absences,lunchOmit));
  const hasSchedule=rows.some(m=>m.baseS!==null&&m.baseE!==null&&m.baseS<m.baseE);
  const qStats=coverageQueueStats(rows,QUEUES,gridDate,minute,qMins);
  const {missingOpeners,missingClosers}=coverageBoundaryGaps(rows);
  const lateAgents=rows.filter(m=>m.isLate&&m.s!==null&&minute<m.s).map(m=>({agent:m.a,rec:m.lateRec,shift:coverageShiftOn(m.a,gridDate)}));
  const alertCount =
    (duringHours && hasSchedule ? qStats.filter(s=>s.available===0||s.available<s.min||s.pct<90).length : 0) +
    missingOpeners.length +
    missingClosers.length +
    lateAgents.length;
  var dayLabel =
    gridDate === TODAY
      ? 'TODAY'
      : new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  var dayRecs = absences[gridDate] || [];
  var sickCount = 0,
    ptoCount = 0,
    approvedCount = 0,
    swapRecs = 0,
    earlyCount = 0,
    lateCount = 0;
  dayRecs.forEach(function (r) {
    if (typeof r === 'string') {
      sickCount++;
      return;
    }
    if (r.kind === 'swap') {
      swapRecs++;
    } else if (r.absenceType === 'Sick') {
      sickCount++;
    } else if (r.absenceType === 'PTO') {
      ptoCount++;
    } else if (r.absenceType === 'Approved Time Off') {
      approvedCount++;
    } else if (r.kind === 'early') {
      earlyCount++;
    } else if (r.kind === 'late') {
      lateCount++;
    }
  });
  var swapPairCount = Math.round(swapRecs / 2);
  const levelColor = (pct, present, min) =>
    pct === 0 ? C.rd : present < min ? C.rd : pct < 90 ? C.yl : C.gr;
  const levelLabel = (pct, present, min) =>
    pct === 0 ? '⛔ ZERO' : present < min ? '🔴 DANGER' : pct < 90 ? '🟡 THIN' : '✓';
  const agentQueues = (a) =>
    QUEUES.filter(q=>coverageQueueOn(a,q.id,gridDate))
      .map((q) => q.label.split('/')[0].trim())
      .join(', ') || 'None';
  const doCopy = (text, key) => {
    navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };
  const fmtT = (t) => {
    if (!t) return '—';
    const [h, m] = t.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${h12}:${String(m || 0).padStart(2, '0')} ${ap}`;
  };
  const copyNote = (agent, role, dayOf) => {
    const lines = [
      `⚠ ${role.toUpperCase()} ${dayOf ? 'OUT' : 'COVERAGE NEEDED'} — ${new Date(gridDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}`,
      `Agent: ${agent.name}`,
      `Shift: ${fmtT(getShiftFor(agent, gridDate).start)} – ${fmtT(getShiftFor(agent, gridDate).end)}`,
      `Queues: ${agentQueues(agent)}`,
      dayOf && role === 'Opener'
        ? `Note: Same-day opener replacement not available. Notify team.`
        : `Action: Same-day closer replacement still possible. Contact team lead.`,
    ];
    doCopy(lines.join('\n'), agent.id);
  };
  const panelBorder = alertCount > 0 ? C.rd + '66' : C.gr + '44';
  const btnS = (active) => ({
    fontFamily: MO,
    fontSize: 10,
    padding: '4px 8px',
    background: active ? C.gr + '22' : C.ca,
    border: '1px solid ' + (active ? C.gr : C.bo),
    borderRadius: 4,
    color: active ? C.gr : C.mu,
    cursor: 'pointer',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  });
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: { marginBottom: 12, border: '1px solid ' + panelBorder, borderRadius: 8, overflow: 'hidden' },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: () => setOpen((p) => !p),
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          background: C.ca,
          cursor: 'pointer',
          userSelect: 'none',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
        /*#__PURE__*/ React.createElement(
          'span',
          {
            style: {
              fontFamily: MO,
              fontSize: 10,
              color: alertCount > 0 ? C.rd : C.gr,
              letterSpacing: 2,
              fontWeight: 'bold',
            },
          },
          '\uD83D\uDCCA DEPT COVERAGE'
        ),
        alertCount > 0
          ? /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 9,
                  background: C.rd + '22',
                  border: '1px solid ' + C.rd + '66',
                  borderRadius: 4,
                  padding: '1px 8px',
                  color: C.rd,
                },
              },
              alertCount,
              ' alert',
              alertCount > 1 ? 's' : ''
            )
          : /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 9, color: C.gr } },
              !hasSchedule ? 'No scheduled shifts' : !duringHours ? 'Outside coverage hours' : '\u2713 Nominal'
            ),
        sickCount > 0 &&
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
                padding: '1px 7px',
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
                fontSize: 9,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 4,
                padding: '1px 7px',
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
                fontSize: 9,
                color: C.or,
                background: C.or + '18',
                border: '1px solid ' + C.or + '33',
                borderRadius: 4,
                padding: '1px 7px',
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
                fontSize: 9,
                color: C.te,
                background: C.te + '18',
                border: '1px solid ' + C.te + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            swapPairCount + (swapPairCount === 1 ? ' swap' : ' swaps')
          ),
        earlyCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.yl,
                background: C.yl + '18',
                border: '1px solid ' + C.yl + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            earlyCount + ' early'
          ),
        lateCount > 0 &&
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 9,
                color: C.yl,
                background: C.yl + '18',
                border: '1px solid ' + C.yl + '33',
                borderRadius: 4,
                padding: '1px 7px',
              },
            },
            lateCount + ' late'
          )
      ),
      /*#__PURE__*/ React.createElement(
        'span',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
        open ? '▲' : '▼'
      )
    ),
    open &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { padding: '10px 12px', background: C.su } },
        React.createElement('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',marginBottom:8,color:C.mu,fontSize:10}},
          React.createElement('label',null,'Coverage at ',React.createElement('input',{type:'time',value:coverageClock(minute)||'12:00',onChange:e=>setSampleTime(e.target.value),style:{background:C.ca,color:C.tx,border:'1px solid '+C.bo,colorScheme:'dark'}})),
          sampleTime&&React.createElement('button',{type:'button',style:snapshotButtonStyle,onClick:()=>setSampleTime('')},'Reset time'),
          'Estimated available / scheduled · planned lunch (30 min) and logged training excluded',!duringHours?' · Outside normal hours':'',gridDate<TODAY?' · Undated legacy history may be incomplete.':''),
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill,minmax(155px,1fr))',
              gap: 8,
              marginBottom: missingOpeners.length || missingClosers.length ? 10 : 0,
            },
          },
          qStats.map(({ q, base, present, available, pct, min }) => {
            const applicable=duringHours&&hasSchedule;
            const col = applicable?levelColor(pct, available, min):C.mu;
            const flagged=applicable&&(available===0||pct<90||available<min);
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: q.id,
                style: {
                  background: C.ca,
                  border: '1px solid ' + (flagged ? col + '55' : C.bo),
                  borderRadius: 6,
                  padding: '8px 10px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 3,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                  q.label.split('/')[0].trim().toUpperCase()
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 9, color: col, fontWeight: 'bold' } },
                  applicable?levelLabel(pct, available, min):'—'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 5 } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: { fontFamily: MO, fontSize: 20, fontWeight: 'bold', color: col, lineHeight: 1 },
                  },
                  available
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                  '/ ',
                  base,
                  ' scheduled · ', present, ' present'
                ),
                min > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginLeft: 4 } },
                    'min ',
                    min
                  ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: col, marginLeft: 'auto' } },
                  applicable?pct+'%':'—'
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { height: 4, background: C.bo, borderRadius: 2 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    height: '100%',
                    width: Math.min(100,pct) + '%',
                    background: col,
                    borderRadius: 2,
                    transition: 'width .3s',
                  },
                })
              )
            );
          })
        ),
        missingOpeners.map((agent) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: agent.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#1a0d0d',
                border: '1px solid ' + C.rd + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.rd, letterSpacing: 2, marginBottom: 2 } },
                '🔴 OPENER OUT — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                agent.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(getShiftFor(agent, gridDate).start),
                ' \u2013 ',
                fmtT(getShiftFor(agent, gridDate).end),
                ' \xB7 ',
                agentQueues(agent)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.rd, marginTop: 2 } },
                'Same-day replacement not available'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: () => copyNote(agent, 'Opener', true), style: btnS(copied === agent.id) },
              copied === agent.id ? '✓ Copied' : '📋 Copy Note'
            )
          )
        ),
        missingClosers.map((agent) =>
          /*#__PURE__*/ React.createElement(
            'div',
            {
              key: agent.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#1a1200',
                border: '1px solid ' + C.yl + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 2, marginBottom: 2 } },
                '🟡 CLOSER OUT — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                agent.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(getShiftFor(agent, gridDate).start),
                ' \u2013 ',
                fmtT(getShiftFor(agent, gridDate).end),
                ' \xB7 ',
                agentQueues(agent)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, marginTop: 2 } },
                'Same-day replacement still possible'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              { onClick: () => copyNote(agent, 'Closer', true), style: btnS(copied === agent.id) },
              copied === agent.id ? '✓ Copied' : '📋 Copy Note'
            )
          )
        ),
        lateAgents.map(function (item) {
          var a = item.agent;
          var rec = item.rec;
          var shift = item.shift;
          var arrivalStr = rec.time ? fmtTime(rec.time) : 'unknown time';
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: a.id,
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                marginBottom: 6,
                background: '#0d1520',
                border: '1px solid ' + C.bl + '55',
                borderRadius: 6,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 2, marginBottom: 2 } },
                '🔵 LATE IN — ' + dayLabel
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, color: C.tx, fontWeight: 'bold' } },
                a.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                fmtT(shift.start),
                ' \u2013 ',
                fmtT(shift.end),
                ' \xB7 ',
                agentQueues(a)
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.bl, marginTop: 2 } },
                'Arriving at ' + arrivalStr
              )
            )
          );
        }),
        alertCount === 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.gr, padding: '4px 0' } },
            '✓ All queues have sufficient coverage for ' + dayLabel + '.'
          )
      )
  );
}
