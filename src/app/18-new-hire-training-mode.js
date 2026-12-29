// ── Section 22: Training: New Hire ──
// Shows onboarding progress and quiz results for trainees. The training checklist uses the shared
// outline and agent records.

/**
 * QuizScoresPanel — read-only cross-agent quiz view, grouped by training day.
 * For each day lists every agent with a score (name, correct/total, %), highest first, with the day
 * average, agent count and green/red/yellow flags vs that average. Also shows review quizzes (custom
 * quiz steps) under their day and the Final Quiz as its own block. Reads existing hire data only.
 * @param {Object[]} agents - Full roster (trainees + everyone else with scores on record).
 * @param {Function} onClose - Close the panel.
 */
function QuizScoresPanel({ agents, onClose }) {
  const [filter, setFilter] = useState('all');
  const [limit,setLimit]=useState(loadQuizBenchmarkLimit);
  const chooseLimit=value=>{const next=Number(value)===6?6:10;setLimit(next);store.setItem('dps-quiz-benchmark-limit',String(next));};
  const outline = loadOutline();
  const people = (agents || []).filter((a) => a && (filter === 'all' || a.status === 'trainee'));
  const flagOf = (pct, avg, n) => {
    if (n < 1 || avg == null) return null;
    const d = pct - avg;
    if (d > 3) return { t: '▲ Above Avg', c: C.gr };
    if (d < -3) return { t: '▼ Below Avg', c: C.rd };
    return { t: '= Avg', c: C.yl };
  };
  const renderBlock = (key, title, sub, rows, indent) => {
    const sorted = rows.slice().sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name));
    const benchmark=recentTrainingQuizBenchmark(agents,null,key,limit);
    const avg=benchmark.avg;
    return /*#__PURE__*/ React.createElement(
      'div',
      {
        key: key,
        style: {
          marginBottom: 12,
          marginLeft: indent ? 14 : 0,
          padding: '8px 10px',
          background: C.ca,
          border: '1px solid ' + C.bo,
          borderRadius: 6,
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 5,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: indent ? C.te : C.tx, fontWeight: 'bold' } },
          title,
          sub &&
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { color: C.mu, fontWeight: 'normal' } },
              ' ',
              '—',
              ' ',
              sub
            )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          'Recent avg ',
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: C.tx, fontWeight: 'bold' } },
            avg==null?'—':avg+'%'
          ),
          ' ',
          '·',
          ' ',
          benchmark.count,
          ' scored · ',sorted.length,' history record',sorted.length===1?'':'s'
        )
      ),
      sorted.map((r, i) => {
        const peer=recentTrainingQuizBenchmark(agents,r.agent,key,limit);
        const f = flagOf(r.pct, peer.avg, peer.count);
        return /*#__PURE__*/ React.createElement(
          'div',
          {
            key: r.id + '_' + i,
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: MO,
              fontSize: 11,
              padding: '2px 0',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { flex: '1 1 auto', color: C.tx } },
            r.name,
            r.status === 'trainee' &&
              /*#__PURE__*/ React.createElement('span', { style: { color: C.pu, fontSize: 9 } }, ' ', '🎓')
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: C.mu, minWidth: 56, textAlign: 'right' } },
            r.c,
            '/',
            r.t
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: f ? f.c : C.tx, fontWeight: 'bold', minWidth: 40, textAlign: 'right' } },
            r.pct,
            '%'
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { color: f ? f.c : C.mu, fontSize: 9, minWidth: 78 },title:peer.avg==null?'No earlier scored trainees':peer.avg+'% average of '+peer.count+' earlier scored trainees' },
            f ? f.t : ''
          )
        );
      })
    );
  };
  const blocks = [];
  const empty = [];
  let saved=[];try{saved=loadOutlineVersions();}catch(e){}
  const catalog=trainingQuizHistoryCatalog(agents,saved,outline);
  const currentKeys=new Set(trainingOutlineQuizzes(outline).map(q=>q.key));
  const keys=[...catalog,{key:'final',label:'🏁 Final Quiz'}];
  for(const q of keys){
    const rows=people.flatMap(agent=>{
      const e=trainingQuizEntry(agent,q.key);return e?[{id:agent.id,agent,name:agent.name||'(unnamed)',status:agent.status,pct:e.pct,c:e.correct,t:e.total}]:[];
    });
    if(rows.length)blocks.push(renderBlock(q.key,q.label,q.key==='final'?null:q.key,rows,q.key.startsWith('step:')));
    else if(currentKeys.has(q.key))empty.push(q.label);
  }
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      onClick: onClose,
      style: {
        position: 'fixed',
        inset: 0,
        background: '#000000aa',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      },
    },
    /*#__PURE__*/ React.createElement(
      'div',
      {
        onClick: (e) => e.stopPropagation(),
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 10,
          maxWidth: 720,
          width: '100%',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
        },
      },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            padding: '14px 18px',
            borderBottom: '1px solid ' + C.bo,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 13, color: C.pu, fontWeight: 'bold' } },
            '📊',
            ' Quiz Score History'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
            'Independent quiz histories. Flags compare to up to the selected number of earlier scored trainees (±3%).'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6, alignItems: 'center' } },
          React.createElement('select',{value:limit,onChange:e=>chooseLimit(e.target.value),'aria-label':'Quiz history benchmark size',style:{fontSize:11,background:C.su,color:C.tx,border:'1px solid '+C.bo,padding:'4px'}},
            React.createElement('option',{value:10},'Last 10'),React.createElement('option',{value:6},'Last 6')),
          [
            ['all', 'All'],
            ['trainee', 'Trainees only'],
          ].map(([k, l]) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                key: k,
                onClick: () => setFilter(k),
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '4px 10px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: '1px solid ' + (filter === k ? C.pu : C.bo),
                  background: filter === k ? C.pu + '33' : 'transparent',
                  color: filter === k ? C.pu : C.mu,
                },
              },
              l
            )
          ),
          /*#__PURE__*/ React.createElement(
            'button',
            {
              onClick: onClose,
              style: {
                fontFamily: MO,
                fontSize: 12,
                padding: '3px 10px',
                borderRadius: 4,
                cursor: 'pointer',
                border: '1px solid ' + C.bo,
                background: 'transparent',
                color: C.mu,
              },
            },
            '✕'
          )
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { overflowY: 'auto', padding: '12px 18px', flex: 1 } },
        blocks.length === 0
          ? /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, fontStyle: 'italic' } },
              'No quiz scores on record',
              filter === 'trainee' ? ' for current trainees' : '',
              '.'
            )
          : blocks,
        empty.length > 0 &&
          blocks.length > 0 &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 6 } },
            'No scores on record: ',
            empty.join(', ')
          )
      )
    )
  );
}
/**
 * NewHireTraining — new hire onboarding and individual trainee management view.
 * Renders the HireCard list and AgentDetail panel side-by-side.
 * Handles add, graduate, and delete of trainee agents.
 * @param {Object[]} trainees - Current trainee agent array.
 * @param {Object[]} agents - Full agent roster.
 * @param {Function} onUpdateAgent - Persist updates to a trainee.
 * @param {Function} onAddAgent - Add a new trainee to the roster.
 * @param {Function} onGraduateAgent - Graduate a trainee to active status.
 * @param {Function} onDeleteAgent - Delete a trainee record.
 */
function NewHireTraining({
  trainees,
  agents,
  allAgents=agents,
  sd={},
  onUpsertTimerLog,
  onRemoveTimerLog,
  onUpdateAgent,
  onAddAgent,
  onGraduateAgent,
  onDeleteAgent,
  navigationProfileId,
  onNavigateProfile,
}) {
  const [localSelectedId,setLocalSelectedId]=useState(null);
  const selectedId=onNavigateProfile?navigationProfileId:localSelectedId;
  const setSelectedId=id=>{setLocalSelectedId(id);onNavigateProfile?.(id);};
  const [selectedShowTraining, setSelectedShowTraining] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showQuizScores, setShowQuizScores] = useState(false);
  const [showTrainingLog,setShowTrainingLog]=useState(false);
  const [newName, setNewName] = useState('');
  const [newStart, setNewStart] = useState(localISO());
  const [newSup, setNewSup] = useState('');
  const [newDisc, setNewDisc] = useState('');
  const [newHireType, setNewHireType] = useState('dmp'); // After Sign Off the agent becomes active (leaves the trainee list); keep their panel open so the
  // final emails and sign-off date edit stay reachable until the tab is left or another trainee is picked.
  const selectedHire =
    trainees.find((h) => h.id === selectedId) ||
    agents.find((h) => h.id === selectedId && h.trainingEval && h.trainingEval.signedOff);
  const addHire = () => {
    if (!newName.trim()) return;
    const h = {
      ...initAgent(newName.trim(), newStart),
      supervisor: newSup.trim(),
      team: supervisorColor(newSup.trim()),
      discProfile: newDisc.trim(),
      hireType: newHireType,
      penmacHireDate: newHireType === 'penmac' ? newStart : null,
      email: deriveDmpEmail(newName.trim()),
    };
    onAddAgent(h);
    setSelectedId(h.id);
    setShowAdd(false);
    setNewName('');
    setNewSup('');
    setNewDisc('');
    setNewHireType('dmp');
  };
  const updateHire = (hire) => onUpdateAgent(sanitizeAgent(hire));
  const deleteHire = (id) => {
    if (!window.confirm('Delete this record and all data?')) return;
    onDeleteAgent(id);
    if (selectedId === id) setSelectedId(null);
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    null,
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 11, color: C.pu, letterSpacing: 2, marginBottom: 4 } },
      'NEW HIRE TRAINING TRACKER'
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginBottom: 16 } },
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 12, color: C.mu } },
        'Active Trainees: ',
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { color: C.pu, fontWeight: 'bold' } },
          trainees.length
        ),
        ' ',
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { color: C.mu, fontSize: 10 } },
          '\u2014 Add new hires via Department Mode \u2192 Agent Roster'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'button',
        {
          onClick: () => setShowQuizScores(true),
          style: {
            marginTop: 8,
            fontFamily: MO,
            fontSize: 11,
            fontWeight: 'bold',
            padding: '5px 12px',
            borderRadius: 5,
            cursor: 'pointer',
            border: '1px solid ' + C.pu,
            background: C.pu + '22',
            color: C.pu,
          },
        },
        '📊',
        ' Quiz Score History'
      )
    ),
    trainees.length>0&&React.createElement('button',{type:'button',onClick:()=>setShowTrainingLog(true),style:{...snapshotButtonStyle,marginBottom:12,color:C.pu}},'⏱ Log Training Session'),
    showTrainingLog&&React.createElement(LogTrainingSessionModal,{agents:trainees,allAgents,target:{date:localISO()},trainingContext:'newHire',plannerState:sd,onUpdateAgent,onUpsertTimerLog,onRemoveTimerLog,onClose:()=>setShowTrainingLog(false)}),
    showQuizScores &&
      /*#__PURE__*/ React.createElement(QuizScoresPanel, {
        agents: agents,
        onClose: () => setShowQuizScores(false),
      }),
    trainees.length === 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: C.ca,
            border: '1px dashed ' + C.bo,
            borderRadius: 10,
            padding: '50px 20px',
            textAlign: 'center',
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontSize: 36, marginBottom: 12 } },
          '\uD83D\uDC65'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 13, color: C.mu } },
          'No active trainees. Add a new hire via Department Mode \u2192 Agent Roster.'
        )
      ),
    trainees.length > 0 &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { display: 'flex', gap: 12, flexWrap: 'wrap' } },
        trainees.map((h) =>
          /*#__PURE__*/ React.createElement(
            'div',
            { key: h.id, style: { position: 'relative', flex: '1 1 190px', maxWidth: 280 } },
            /*#__PURE__*/ React.createElement(HireCard, {
              hire: h,
              selected: selectedId === h.id,
              onSelect: (id) => {
                setSelectedId(selectedId === id ? null : id);
                setSelectedShowTraining(false);
              },
              onSelectTraining: (id) => {
                setSelectedId(id);
                setSelectedShowTraining(true);
              },
            })
          )
        )
      ),
    selectedHire &&
      /*#__PURE__*/ React.createElement(AgentDetail, {
        key: selectedHire.id,
        hire: selectedHire,
        onUpdate: updateHire,
        onGraduate: onGraduateAgent,
        peerHires: agents.filter((h) => h.id !== selectedHire.id),
        forceTraining: true,
        supervisorAgents: agents.filter(
          (a) => a.specializedRole === 'supervisor' && a.status !== 'inactive'
        ),
      })
  );
}

// ── TrainingOverview ──────────────────────────────────────────────────────────
/** Returns elapsed calendar days for unfinished department training that has stalled. */
function stalledTrainingDays(record, today) {
  const planned = isPlannerDate(record.plannedStartDate) ? record.plannedStartDate : null;
  if (planned > today || !(record.steps || []).some((step) => !step.completed)) return null;
  const lastCompleted = (record.steps || [])
    .filter((step) => step.completed && isPlannerDate(step.completedDate))
    .map((step) => step.completedDate).sort().at(-1);
  const anchor = lastCompleted || planned || record.createdDate;
  if (!isPlannerDate(anchor)) return null;
  const days = (Date.parse(today) - Date.parse(anchor)) / 86400000;
  return days >= 7 ? days : null;
}

/**
 * TrainingOverview — high-level training dashboard showing all trainees at a glance.
 * Displays phase progress, day count, mock call totals, and buddy call status
 * as a card grid. Links to individual agent detail views.
 * @param {Object[]} trainees - Current trainee agent array.
 * @param {Object[]} agents - Full agent roster (for peer context).
 * @param {Function} onSwitchTab - Navigate to a specific training sub-tab.
 */
function TrainingOverview({ trainees, agents, onSwitchTab }) {
  const TODAY = localISO();

  // ── New Hire helpers ───────────────────────────────────────────────────────
  const overallPct = (hire) => {
    if (hire.trainingEval && hire.trainingEval.signedOff) return 100;
    const ol = trainingOutlineFor(hire);
    const days = Math.round((countCompletedDays(hire, ol) / Math.max(ol.length, 1)) * 33.33);
    const mock = Math.round(
      (Math.min(mockCallsDoneCount(hire), hire.mockCallsGoal || 15) / (hire.mockCallsGoal || 15)) * 33.33
    );
    const buddy = Math.round(
      (Math.min((hire.buddyCalls || []).length, hire.buddyCallsGoal || 25) / (hire.buddyCallsGoal || 25)) *
        33.33
    );
    return Math.min(100, days + mock + buddy);
  };
  const nextThing = (hire) => {
    const outline = trainingOutlineFor(hire);
    if (hire.trainingEval?.signedOff) return null;
    const comp = countCompletedDays(hire, outline);
    if (comp < outline.length) {
      const next = outline.find(day => !hire.days?.[day.id]?.completed);
      if (!next) return null;
      return next.isReviewDay ? `Day ${next.day} — Review` : `Day ${next.day}`;
    }
    const mockGoal = hire.mockCallsGoal || 15;
    const buddyGoal = hire.buddyCallsGoal || 25;
    if (!hire.mockCallsComplete) return `Mock Calls (${mockCallsDoneCount(hire)}/${mockGoal})`;
    if (!hire.buddyCallsComplete)
      return `Buddy Calls (${(hire.buddyCalls || []).length}/${buddyGoal})`;
    if (!(hire.trainingEval || {}).signedOff) return 'Eval & Sign-Off';
    return null; // complete
  };
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  const avgQuiz = (hire) => {
    const pcts = Object.values(hire.days)
      .map((d) => {
        const c = parseFloat(d.quizCorrect),
          t = parseFloat(d.quizTotal);
        return (!c && c !== 0) || !t || t === 0 ? null : Math.round((c / t) * 100);
      })
      .filter((s) => s != null);
    return pcts.length > 0 ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  };
  const activeHires = trainees.filter((h) => h.startDate <= TODAY);
  const futureHires = trainees.filter((h) => h.startDate > TODAY);

  // ── Dept Training data ─────────────────────────────────────────────────────
  const TODAY_MS = new Date(TODAY).getTime();
  const openDeptTraining = agents.filter(isDeptTrainingAgent)
    .flatMap((agent) => (agent.extTraining || []).filter((rec) => !rec.signedOff).map((rec) => ({
      agent, rec, readyForSignOff: rec.steps?.length > 0 && rec.steps.every((step) => step.completed),
    })));
  const allActiveRecs = openDeptTraining.filter(({ agent }) => agent.status === 'active');
  const awaitingSignOff = allActiveRecs.filter(({ readyForSignOff }) => readyForSignOff);
  const needToSchedule = openDeptTraining.filter(({ rec, readyForSignOff }) =>
    !readyForSignOff && !isPlannerDate(rec.plannedStartDate)
  ).sort((a, b) => a.agent.name.localeCompare(b.agent.name));
  const needsAttention = allActiveRecs
    .filter(({ rec }) => !rec.steps.every((s) => s.completed))
    .map(({ agent, rec }) => {
      const nextStep = rec.steps.find((s) => !s.completed);
      return nextStep && (nextStep.type === 'homework' || nextStep.type === 'quiz')
        ? { agent, rec, nextStep }
        : null;
    })
    .filter(Boolean);
  const stalled = allActiveRecs
    .map(({ agent, rec }) => {
      const daysSince = stalledTrainingDays(rec, TODAY);
      return daysSince === null ? null : { agent, rec, daysSince };
    })
    .filter(Boolean)
    .sort((a, b) => b.daysSince - a.daysSince);
  const upcoming7 = allActiveRecs
    .filter(({ rec }) => rec.plannedStartDate)
    .map(({ agent, rec }) => {
      const diff = Math.round((new Date(rec.plannedStartDate).getTime() - TODAY_MS) / 86400000);
      return diff >= 0 && diff <= 7 ? { agent, rec, diff } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.diff - b.diff);
  const recentSignOffs = agents
    .filter((a) => a.status === 'active' && !a.specializedRole)
    .flatMap((a) =>
      (a.extTraining || [])
        .filter((r) => r.signedOff && r.signedOffDate)
        .map((r) => {
          const diff = Math.round((TODAY_MS - new Date(r.signedOffDate).getTime()) / 86400000);
          return diff <= 7 ? { agent: a, rec: r, diff } : null;
        })
        .filter(Boolean)
    )
    .sort((a, b) => a.diff - b.diff);
  const typeBadge = (type) =>
    /*#__PURE__*/ React.createElement(
      'span',
      {
        style: {
          fontFamily: MO,
          fontSize: 9,
          padding: '1px 5px',
          borderRadius: 3,
          color: type === 'queue' ? C.bl : C.pu,
          border: `1px solid ${type === 'queue' ? C.bl : C.pu}44`,
        },
      },
      type === 'queue' ? 'QUEUE' : 'PRODUCT'
    );
  const RecRow = ({ agent, rec, meta }) =>
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 10px',
          background: C.ca,
          borderRadius: 5,
          marginBottom: 5,
        },
      },
      /*#__PURE__*/ React.createElement('div', {
        style: {
          width: 3,
          height: 24,
          borderRadius: 2,
          flexShrink: 0,
          background: teamHex(agent.team || 'none') || C.mu,
        },
      }),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { flex: 1, minWidth: 0 } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 11, color: C.tx, fontWeight: 'bold' } },
          agent.name
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
          rec.subjectLabel
        )
      ),
      typeBadge(rec.type),
      meta &&
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 10, color: meta.color, flexShrink: 0 } },
          meta.text
        )
    );
  const secLabel = { fontFamily: MO, fontSize: 9, color: C.pu, letterSpacing: 2, marginBottom: 10 };
  const card = {
    background: C.su,
    border: '1px solid ' + C.bo,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
  };
  const mu = { fontFamily: MO, fontSize: 10, color: C.mu };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' } },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: '2 1 340px', minWidth: 0 } },
      /*#__PURE__*/ React.createElement('div', { style: secLabel }, 'NEW HIRE TRAINING'),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 12 } },
        'Active trainees: ',
        /*#__PURE__*/ React.createElement(
          'span',
          { style: { color: C.pu, fontWeight: 'bold' } },
          activeHires.length
        ),
        /*#__PURE__*/ React.createElement('span', { style: { color: C.bo } }, ' / 3')
      ),
      activeHires.length === 0 &&
        /*#__PURE__*/ React.createElement(
          'div',
          {
            style: {
              ...card,
              textAlign: 'center',
              color: C.mu,
              fontSize: 11,
              fontFamily: MO,
              padding: '30px 16px',
            },
          },
          'No active trainees.'
        ),
      activeHires.map((hire) => {
        const pct = overallPct(hire);
        const next = nextThing(hire);
        const quiz = avgQuiz(hire);
        const done = pct >= 100 && !next;
        const pctColor = done ? C.gr : pct >= 66 ? C.bl : pct >= 33 ? C.or : C.yl;
        const fqPct =
          hire.finalQuizCorrect != null && hire.finalQuizTotal != null && hire.finalQuizTotal > 0
            ? Math.round((hire.finalQuizCorrect / hire.finalQuizTotal) * 100)
            : null;
        const fqPeers = activeHires
          .filter(
            (h) =>
              h.id !== hire.id &&
              h.finalQuizCorrect != null &&
              h.finalQuizTotal != null &&
              h.finalQuizTotal > 0
          )
          .map((h) => Math.round((h.finalQuizCorrect / h.finalQuizTotal) * 100));
        const fqAvg =
          fqPeers.length > 0 ? Math.round(fqPeers.reduce((a, b) => a + b, 0) / fqPeers.length) : null;
        const fqBadge =
          fqPct != null && fqAvg != null
            ? fqPct - fqAvg > 3
              ? { label: '▲ Above Avg', color: C.gr }
              : fqPct - fqAvg < -3
                ? { label: '▼ Below Avg', color: C.rd }
                : { label: '= Avg', color: C.yl }
            : null;
        return /*#__PURE__*/ React.createElement(
          'div',
          { key: hire.id, style: card },
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                gap: 8,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: C.tx } },
              hire.name
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 16, fontWeight: 'bold', color: pctColor } },
              pct,
              '%'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { height: 4, background: C.bo, borderRadius: 2, marginBottom: 8 } },
            /*#__PURE__*/ React.createElement('div', {
              style: {
                height: '100%',
                width: `${pct}%`,
                background: pctColor,
                borderRadius: 2,
                transition: 'width .4s',
              },
            })
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 16,
                flexWrap: 'wrap',
                marginBottom: next || fqPct != null ? 8 : 0,
              },
            },
            quiz != null &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: mu },
                'Avg Quiz ',
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { color: quiz >= 90 ? C.gr : quiz >= 75 ? C.yl : C.rd, fontWeight: 'bold' } },
                  quiz,
                  '%'
                )
              ),
            quiz == null &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { ...mu, fontStyle: 'italic' } },
                'No quiz scores yet'
              ),
            fqPct != null &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: mu },
                '\uD83C\uDFC1 Final Quiz ',
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { color: fqPct >= 90 ? C.gr : fqPct >= 75 ? C.yl : C.rd, fontWeight: 'bold' } },
                  fqPct,
                  '%'
                ),
                fqBadge &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        marginLeft: 5,
                        fontSize: 9,
                        color: fqBadge.color,
                        border: '1px solid ' + fqBadge.color + '44',
                        borderRadius: 3,
                        padding: '1px 5px',
                      },
                    },
                    fqBadge.label
                  )
              )
          ),
          done &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.gr } },
              '\u2713 Training Complete'
            ),
          next &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
              'Next: ',
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { color: C.or, fontWeight: 'bold' } },
                next
              )
            )
        );
      }),
      futureHires.length > 0 &&
        /*#__PURE__*/ React.createElement(
          React.Fragment,
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { ...secLabel, marginTop: 16, paddingTop: 12, borderTop: '1px solid ' + C.bo } },
            'UPCOMING'
          ),
          futureHires.map((hire) => {
            const diff = daysBetween(TODAY, hire.startDate);
            return /*#__PURE__*/ React.createElement(
              'div',
              { key: hire.id, style: { ...card, borderColor: C.pu + '55', background: C.ca } },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { fontFamily: MO, fontSize: 12, fontWeight: 'bold', color: C.tx, marginBottom: 4 },
                },
                hire.name
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                'Starts ',
                /*#__PURE__*/ React.createElement('span', { style: { color: C.tx } }, hire.startDate),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { marginLeft: 10, color: diff === 0 ? C.gr : C.pu, fontWeight: 'bold' } },
                  diff === 0 ? '🎉 Starting today!' : `${diff} day${diff === 1 ? '' : 's'} away`
                )
              )
            );
          })
        ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginTop: 12 } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => onSwitchTab('new-hire'),
            style: {
              fontFamily: MO,
              fontSize: 10,
              color: C.mu,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              textDecoration: 'underline',
            },
          },
          '\u2192 Go to New Hire Training'
        )
      )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { flex: '1 1 260px', minWidth: 0 } },
      /*#__PURE__*/ React.createElement('div', { style: secLabel }, 'DEPT. TRAINING'),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 2, marginBottom: 8 } },
        '\u2713 AWAITING SIGN-OFF'
      ),
      awaitingSignOff.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 14 } },
            'No training awaiting sign-off.'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 14 } },
            awaitingSignOff.map(({ agent, rec }, i) =>
              /*#__PURE__*/ React.createElement(RecRow, { key: i, agent: agent, rec: rec })
            )
          ),
      React.createElement('section', { 'aria-label': 'Need to Schedule', style: { marginBottom: 14 } },
        React.createElement('h3', {
          style: { fontFamily: MO, fontSize: 9, fontWeight: 'normal', color: C.bl, letterSpacing: 2, margin: '0 0 8px' },
        }, 'NEED TO SCHEDULE'),
        needToSchedule.length
          ? needToSchedule.map(({ agent, rec }) => React.createElement(RecRow, {
            key: JSON.stringify([agent.id, rec.id]), agent, rec,
          }))
          : React.createElement('div', {
            style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic' },
          }, 'No training needs a date.')
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 2, marginBottom: 8 } },
        '\u26A0 NEEDS ATTENTION'
      ),
      needsAttention.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 14 } },
            'No attention needed.'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 14 } },
            needsAttention.map(({ agent, rec, nextStep }, i) =>
              /*#__PURE__*/ React.createElement(RecRow, {
                key: i,
                agent: agent,
                rec: rec,
                meta: {
                  color: C.yl,
                  text: nextStep.type === 'homework' ? 'Homework pending' : 'Quiz pending',
                },
              })
            )
          ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 2, marginBottom: 8 } },
        '\u25CF STALLED'
      ),
      stalled.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 14 } },
            'No stalled training.'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 14 } },
            stalled.map(({ agent, rec, daysSince }, i) =>
              /*#__PURE__*/ React.createElement(RecRow, {
                key: i,
                agent: agent,
                rec: rec,
                meta: { color: C.or, text: `${daysSince} days` },
              })
            )
          ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 2, marginBottom: 8 } },
        '\uD83D\uDCC5 UPCOMING \u2014 NEXT 7 DAYS'
      ),
      upcoming7.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 14 } },
            'No upcoming training this week.'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 14 } },
            upcoming7.map(({ agent, rec, diff }, i) =>
              /*#__PURE__*/ React.createElement(RecRow, {
                key: i,
                agent: agent,
                rec: rec,
                meta: {
                  color: C.bl,
                  text: diff === 0 ? 'today' : `in ${diff} day${diff === 1 ? '' : 's'}`,
                },
              })
            )
          ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 2, marginBottom: 8 } },
        '\u2713 TRAINED \u2014 LAST 7 DAYS'
      ),
      recentSignOffs.length === 0
        ? /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, fontStyle: 'italic', marginBottom: 14 } },
            'No sign-offs in the last 7 days.'
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            { style: { marginBottom: 14 } },
            recentSignOffs.map(({ agent, rec, diff }, i) =>
              /*#__PURE__*/ React.createElement(RecRow, {
                key: i,
                agent: agent,
                rec: rec,
                meta: {
                  color: C.mu,
                  text: diff === 0 ? 'today' : `${diff} day${diff === 1 ? '' : 's'} ago`,
                },
              })
            )
          ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginTop: 4 } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => onSwitchTab('dept-training'),
            style: {
              fontFamily: MO,
              fontSize: 10,
              color: C.mu,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              textDecoration: 'underline',
            },
          },
          '\u2192 Go to Dept. Training'
        )
      )
    )
  );
}

// ── TrainingMode (shell) ──────────────────────────────────────────────────────
// ── Section 23: Training Mode ──
// Routes between onboarding, practice, department training views, and training configuration.

/**
 * TrainingMode — top-level shell for the Training mode tab in DailyPlanner.
 * Manages sub-tab routing between Overview, New Hire, Dept Training, and Outline.
 * Filters the roster passed to each view while edits target the original agent records.
 * @param {Object[]} agents - Full agent roster.
 * @param {Object[]} departments - Department settings used to resolve roster assignments.
 * @param {Object} sd - Full DPS state object.
 */
function TrainingMode({
  agents,
  departments,
  departmentView,
  setDepartmentView,
  onUpdateAgent,
  onAddAgent,
  onGraduateAgent,
  onDeleteAgent,
  onCreateTask,
  onUpdateTask,
  onMoveTask,
  onViewTask,
  sd,
  onUpsertTimerLog,
  onRemoveTimerLog,
  onOutlineChanged,
  navigationTab,
  onNavigateTab,
  navigationProfileId,
  onNavigateProfile,
}) {
  const [localTrainingTab,setTrainingTab] = useState(() => store.getItem('dps-training-subtab') || 'overview');
  const trainingTab=navigationTab||localTrainingTab;
  const [departmentFilter, setDepartmentFilter] = useState(() => store.getItem('dps-training-department') || '');
  const departmentId = departments.some((department) => department.id === departmentFilter) ? departmentFilter : '';
  const roster = departmentId ? agents.filter((agent) => belongsToDepartment(agent, departmentId, departments)) : agents;
  const trainees = roster.filter((agent) => agent.status === 'trainee');
  const changeDepartment = (event) => {
    const id = event.target.value;
    setDepartmentFilter(id);
    try {
      store.setItem('dps-training-department', id);
    } catch (error) {}
  };
  const addTrainingHire = (agent) => {
    if (!departmentId || departmentId === TECH_SUPPORT_ID) {
      onAddAgent(agent);
      return;
    }
    onAddAgent(updateDepartmentAssignment({ ...agent, homeDepartmentId: departmentId }, departmentId,
      { supervisor: (agent.supervisor || '').slice(0, 120) }));
  };
  const switchTrainingTab = (tab) => {
    setTrainingTab(tab);
    onNavigateTab?.(tab);
    store.setItem('dps-training-subtab', tab);
  };
  return /*#__PURE__*/ React.createElement(
    'div',
    { style: { padding: '24px 20px' } },
    React.createElement('label', { style: { display: 'inline-flex', gap: 8, alignItems: 'center', marginBottom: 12 } },
      'Department', React.createElement('select', { value: departmentId, onChange: changeDepartment,
        style: departmentFieldStyle },
        React.createElement('option', { value: '' }, 'All Departments'),
        departments.map(({ id, name }) => React.createElement('option', { key: id, value: id }, name)))),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: 0,
          borderRadius: 8,
          overflow: 'hidden',
          border: '1px solid ' + C.bo,
          marginBottom: 20,
          width: 'fit-content',
          maxWidth: '100%',
        },
      },
      [
        ['overview', '📊 Overview'],
        ['new-hire', '👥 New Hire Training'],
        ['dept-training', '📚 Dept. Training'],
        ['outline', '📋 Outline'],
      ].map(([k, l]) =>
        /*#__PURE__*/ React.createElement(
          'button',
          {
            key: k,
            onClick: () => switchTrainingTab(k),
            style: {
              fontFamily: MO,
              fontSize: 12,
              fontWeight: 'bold',
              padding: '7px 18px',
              border: 'none',
              borderLeft: k !== 'overview' ? '1px solid ' + C.bo : 'none',
              background: trainingTab === k ? C.pu : C.ca,
              color: trainingTab === k ? '#fff' : C.mu,
              cursor: 'pointer',
              transition: 'all .15s',
            },
          },
          l
        )
      )
    ),
    trainingTab === 'overview' &&
      /*#__PURE__*/ React.createElement(TrainingOverview, {
        key: departmentId,
        trainees: trainees,
        agents: roster,
        onSwitchTab: switchTrainingTab,
      }),
    trainingTab === 'new-hire' &&
      /*#__PURE__*/ React.createElement(NewHireTraining, {
        key: departmentId,
        trainees: trainees,
        agents: roster,
        allAgents: agents,sd,onUpsertTimerLog,onRemoveTimerLog,
        navigationProfileId,onNavigateProfile,
        onUpdateAgent: onUpdateAgent,
        onAddAgent: addTrainingHire,
        onGraduateAgent: onGraduateAgent,
        onDeleteAgent: onDeleteAgent,
      }),
    trainingTab === 'dept-training' &&
      React.createElement(
        React.Fragment,
        null,
        React.createElement(
          'div',
          {
            role: 'group',
            'aria-label': 'Department Training views',
            style: { display: 'flex', gap: 8, marginBottom: 14 },
          },
          [
            ['training', 'Training records'],
            ['call-reviews', 'Call Reviews'],
          ].map(([view, label]) =>
            React.createElement(
              'button',
              {
                key: view,
                type: 'button',
                'aria-pressed': departmentView === view,
                onClick: () => setDepartmentView(view),
                style: {
                  font: 'inherit',
                  fontSize: 12,
                  padding: '6px 12px',
                  border: '1px solid ' + (departmentView === view ? C.pu : C.bo),
                  borderRadius: 6,
                  color: C.tx,
                  background: departmentView === view ? C.pu + '33' : C.ca,
                  cursor: 'pointer',
                },
              },
              label
            )
          )
        ),
        departmentView === 'call-reviews'
          ? React.createElement(CallReviewsTab, { key: departmentId, agents: roster, onUpdateAgent })
          : React.createElement(DeptTrainingTab, {
              key: departmentId,
              agents: roster,
              allAgents: agents,
              departmentFiltered: Boolean(departmentId),
              onUpdateAgent,
              onCreateTask,
              onUpdateTask,
              onMoveTask,
              onViewTask,
              sd,
              onUpsertTimerLog,
              onRemoveTimerLog,
            })
      ),
    trainingTab === 'outline' &&
      /*#__PURE__*/ React.createElement(TrainingOutline, {
        key: departmentId,
        trainees: trainees,
        agents: roster,
        onUpdateAgent: onUpdateAgent,
        onOutlineChanged: onOutlineChanged,
      })
  );
}

// ── SeatingChart ──────────────────────────────────────────────────────────────
