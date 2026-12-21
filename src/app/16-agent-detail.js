// ── Section 20: Training: Agent Detail ──
// Shows one agent’s training history, checklist, quizzes, call practice, and evaluation. Updates flow
// to the shared agent record.

/**
 * AgentHistoryModal — shift history and status change log modal for an agent.
 * Displays the full shift history timeline with dates, teams, and supervisors.
 * @param {Object} agent - Agent object with shiftHistory array.
 * @param {Function} onClose - Modal close handler.
 * @param {Function} onUpdate - Persist updates to the agent object.
 */
function AgentHistoryModal({ agent, onClose, onUpdate }) {
  var TODAY = localISO();
  var [manualDate, setManualDate] = React.useState(TODAY);
  var [manualText, setManualText] = React.useState('');
  var history = (agent.agentHistory || []).slice().sort(function (a, b) {
    return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
  });
  var isEmpty = history.length === 0;
  var addEntry = function () {
    var text = manualText.trim();
    if (!text) return;
    var entry = { id: nid(), date: manualDate, type: 'manual', text: text };
    onUpdate({ ...agent, agentHistory: [...(agent.agentHistory || []), entry] });
    setManualText('');
  };
  var deleteEntry = function (id) {
    onUpdate({
      ...agent,
      agentHistory: (agent.agentHistory || []).filter(function (e) {
        return e.id !== id;
      }),
    });
  };
  return /*#__PURE__*/ React.createElement(
    Modal,
    { onClose: onClose, title: 'Agent History — ' + agent.name },
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 10, minWidth: 340, maxWidth: 520 } },
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            gap: 6,
            alignItems: 'center',
            background: C.ca,
            border: '1px solid ' + C.bo,
            borderRadius: 6,
            padding: '8px 10px',
          },
        },
        /*#__PURE__*/ React.createElement('input', {
          type: 'date',
          value: manualDate,
          onChange: function (e) {
            setManualDate(e.target.value);
          },
          style: {
            fontFamily: MO,
            fontSize: 11,
            background: 'transparent',
            border: '1px solid ' + C.bo,
            borderRadius: 4,
            color: C.tx,
            padding: '3px 6px',
            colorScheme: 'dark',
            flexShrink: 0,
          },
        }),
        /*#__PURE__*/ React.createElement('input', {
          value: manualText,
          onChange: function (e) {
            setManualText(e.target.value);
          },
          onKeyDown: function (e) {
            if (e.key === 'Enter') addEntry();
          },
          placeholder: 'Add manual note\u2026',
          style: {
            fontFamily: MO,
            fontSize: 12,
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid ' + C.bo,
            color: C.tx,
            flex: 1,
            outline: 'none',
            padding: '2px 0',
          },
        }),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: addEntry,
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '4px 10px',
              borderRadius: 5,
              cursor: 'pointer',
              border: '1px solid ' + C.gr,
              background: C.gr + '22',
              color: C.gr,
              flexShrink: 0,
            },
          },
          '+ Add'
        )
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 } },
        isEmpty &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                fontFamily: MO,
                fontSize: 12,
                color: C.mu,
                fontStyle: 'italic',
                padding: '10px 4px',
              },
            },
            'No history recorded before today.'
          ),
        history.map(function (e) {
          var isManual = e.type === 'manual';
          return /*#__PURE__*/ React.createElement(
            'div',
            {
              key: e.id,
              style: {
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 5,
                padding: '7px 10px',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  flexShrink: 0,
                  minWidth: 72,
                  fontFamily: MO,
                  fontSize: 10,
                  color: C.mu,
                  paddingTop: 1,
                },
              },
              e.date
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1, fontFamily: MO, fontSize: 12, color: C.tx, lineHeight: 1.4 } },
              e.text
            ),
            !isManual &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    color: C.te,
                    border: '1px solid ' + C.te + '44',
                    borderRadius: 3,
                    padding: '1px 5px',
                    flexShrink: 0,
                    alignSelf: 'center',
                  },
                },
                'auto'
              ),
            isManual &&
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    deleteEntry(e.id);
                  },
                  style: {
                    background: 'none',
                    border: 'none',
                    color: C.mu,
                    cursor: 'pointer',
                    fontSize: 13,
                    flexShrink: 0,
                    padding: '0 2px',
                  },
                  title: 'Delete entry',
                },
                '\xD7'
              )
          );
        })
      )
    )
  );
}
var DISC_MATRIX = {
  D: {
    D: {
      strengths:
        "You are both results-driven and direct. You understand each other's need to achieve and can build mutual respect through shared wins.",
      struggles:
        'Both of you want control and can clash when priorities conflict. Neither likes to be told what to do, which can lead to power struggles.',
      strategies:
        'Establish clear ownership of tasks upfront. Focus on shared goals rather than competing priorities. Pick your battles — not every disagreement needs to become a standoff.',
    },
    I: {
      strengths:
        'You provide structure and decisiveness this person needs, while they bring enthusiasm and relationship skills that keep the team energized.',
      struggles:
        'You may see this person as unfocused or too social. They may see you as too harsh or dismissive of their ideas. The gap in pace and process can cause friction.',
      strategies:
        'Lead with encouragement before correction. Give them visibility and recognition — they are motivated by it. Set clear expectations and deadlines, then let them work their way.',
    },
    S: {
      strengths:
        'This person is loyal, reliable, and steady — qualities a results-driven leader depends on. They will follow through without needing to be the center of attention.',
      struggles:
        'Your urgency and directness can overwhelm an S-type. What feels decisive to you may feel threatening to them. Sudden changes without warning can shut them down.',
      strategies:
        'Slow down when communicating expectations. Give advance notice when things are changing. Show genuine appreciation for their consistency — they need to feel secure to perform.',
    },
    C: {
      strengths:
        'This person will catch the details you miss and push back on decisions that need more thought. Their analytical nature is a valuable counterweight to your decisiveness.',
      struggles:
        'You want answers now; they want to be sure first. This gap in pace can create serious frustration on both sides.',
      strategies:
        'Give them time to process before expecting a decision. Respect their need for accuracy and data. Do not dismiss their concerns as overthinking — their caution often prevents costly mistakes.',
    },
  },
  I: {
    D: {
      strengths:
        'You both are outgoing and activity-driven. Both of you like to win. You may admire the strengths and achievements of this person.',
      struggles:
        'You may find the other person to be too controlling, while you are too permissive. You are more social, while the other person is more task-driven.',
      strategies:
        'Understand that a D-type person is direct and results-oriented. Be more direct, and get to the point with them. Do not be afraid of confrontation. Expect it, and do not take it personally. Work first, and then have fun.',
    },
    I: {
      strengths:
        'Both of you live enthusiastically and enjoy being with people. You both like to have fun and tend to forgive easily.',
      struggles:
        'Both of you tend to live emotionally and may compete for attention. Both of you are impulsive, and that can lead to challenges with following through with responsibilities and staying organized.',
      strategies:
        "Remember to listen to the other person, because he or she likes to talk as much as you do. When working on important tasks, keep each other accountable, and be clear about who is responsible for what. Give sincere recognition of this person's abilities, ideas and contributions.",
    },
    S: {
      strengths:
        'Both of you are people-oriented. You like to talk and the other person likes to listen. You tend to get along very well.',
      struggles:
        'Most struggles are related to pace. You like things fast-paced, exciting, spontaneous and with high energy. The other person likes things to be more calm, quiet and predictable.',
      strategies:
        'Slow down your approach. Tone down your enthusiasm. Be sincere with praise and appreciation. Do not embarrass this person in public. Allow this person time to warm up and open up to you.',
    },
    C: {
      strengths:
        "Your opposite strengths provide a good balance to each other's weaknesses. You can learn from the other person's analytical nature, and this person can learn not to take things so seriously and to have more fun.",
      struggles:
        "Your differences can lead to misunderstandings. You love to talk and be on the go, but the other person likes time alone. You are much more verbal, and it is easy for you to miss the other person's more indirect way of sharing concerns.",
      strategies:
        'Tone down your emotional reactions. Be more factual and objective, especially in the face of conflict. Do not rush or push this person. Be specific in your communication, and expect this person to speak literally and to take things literally.',
    },
  },
  S: {
    D: {
      strengths:
        "You bring stability and a calm leadership presence that can ground a D-type's intensity. Your team-first approach creates a safe environment for this person to take ownership.",
      struggles:
        'A D-type may see your measured pace as indecisiveness. They may push boundaries or work around you if they feel held back.',
      strategies:
        'Be direct with expectations — D-types respect clarity over diplomacy. Do not avoid conflict; address issues head-on. Let them know you value their drive while holding firm on your standards.',
    },
    I: {
      strengths:
        'Both of you are people-oriented and care about the team. Your steady, supportive style creates a safe space for this person to thrive and bring their energy.',
      struggles:
        'This person moves fast and gets excited by new ideas. You may struggle to keep pace, and their inconsistency can feel unreliable over time.',
      strategies:
        'Channel their enthusiasm toward specific goals. Give them public recognition — they are fueled by it. Set clear follow-through expectations and check in frequently rather than waiting for them to report back.',
    },
    S: {
      strengths:
        'You share a people-first approach and value stability. This creates a naturally harmonious working relationship built on trust and consistency.',
      struggles:
        'Neither of you may push hard enough for needed change. Conflict avoidance on both sides can let small issues grow quietly.',
      strategies:
        'Be intentional about surfacing concerns early — neither of you will naturally raise problems. Set clear timelines and push for decisions, even when it feels uncomfortable.',
    },
    C: {
      strengths:
        'Both of you are steady and thorough. You share a preference for accuracy and calm, which builds a reliable, low-drama working relationship.',
      struggles:
        'This person processes internally and rarely volunteers concerns, which can make it difficult to know if something is wrong.',
      strategies:
        'Check in regularly with specific questions — open-ended check-ins will get minimal response. Make space for their feedback without rushing. Affirm the value of their precision even when you need things to move faster.',
    },
  },
  C: {
    D: {
      strengths:
        "Your thoroughness and attention to detail balance this person's boldness. Together you can produce strong results — they move, you make sure it is done right.",
      struggles:
        'A D-type may see you as too slow, too cautious, or overly focused on process. This can lead to frustration on both sides if expectations are not clear.',
      strategies:
        'Be more direct and concise than feels natural to you. Get to the point quickly. Do not over-explain or load them down with data — give them the key points and let them act.',
    },
    I: {
      strengths:
        'You bring the structure and follow-through that this person lacks, while they bring the energy and relationship warmth that you tend to underuse.',
      struggles:
        'You may find this person disorganized or too emotional. They may find you cold, overly critical, or hard to read.',
      strategies:
        'Start with personal connection before business. Acknowledge their ideas and enthusiasm before offering corrections. Be warmer and more expressive than feels comfortable — this person needs encouragement to perform.',
    },
    S: {
      strengths:
        'Both of you are steady, detail-oriented, and low-drama. This creates a calm and reliable working dynamic where both people feel respected.',
      struggles:
        'Neither of you will naturally push for change or raise conflict. Things that need to be addressed may stay unspoken for too long.',
      strategies:
        'Create regular structured check-ins so concerns have a natural outlet. Be clear and specific with feedback — this person needs to hear it plainly but gently.',
    },
    C: {
      strengths:
        'You share a high standard for accuracy and quality. Expectations will be clearly understood and taken seriously.',
      struggles:
        'Both of you may struggle with decisions that lack complete information. Progress can stall when both sides want more data before committing.',
      strategies:
        'Set firm decision deadlines. Remind yourself and this person that done well is better than done perfectly. Push toward action when analysis is sufficient.',
    },
  },
};
/**
 * activateHeldQueues — post every held New Q record when a trainee graduates.
 * A held record (queueHeld) was signed off while the agent was still a trainee. It keeps its real
 * sign-off date, but its queue only goes active now, on the graduation date (same day as Programming).
 * @param {Object} agent - Agent object already carrying the graduated state.
 * @param {string} gradDate - Graduation date (YYYY-MM-DD).
 * @returns {Object} Agent with queues and extTraining updated (same object if nothing was held).
 */
function activateHeldQueues(agent, gradDate) {
  var recs = agent.extTraining || [];
  if (
    !recs.some(function (r) {
      return r.queueHeld;
    })
  )
    return agent;
  var queues = { ...(agent.queues || {}) };
  var nextRecs = recs.map(function (r) {
    if (!r.queueHeld) return r;
    if (r.type === 'queue' && r.subject && r.subject !== 'other') {
      queues[r.subject] = { ...(queues[r.subject] || {}), active: true, date: gradDate };
    }
    return {
      ...r,
      queueHeld: false,
      queueGradLinked: true,
      queueActiveDate: r.type === 'queue' ? gradDate : r.queueActiveDate,
    };
  });
  return { ...agent, queues: queues, extTraining: nextRecs };
}
/**
 * moveGradQueues — re-date queues that were activated by graduation when the graduation date is edited.
 * @param {Object} agent - Agent object.
 * @param {string} newDate - New graduation date (YYYY-MM-DD).
 * @returns {Object} Agent with graduation-linked queues moved to newDate.
 */
function moveGradQueues(agent, newDate) {
  var recs = agent.extTraining || [];
  if (
    !recs.some(function (r) {
      return r.queueGradLinked;
    })
  )
    return agent;
  var queues = { ...(agent.queues || {}) };
  var nextRecs = recs.map(function (r) {
    if (!r.queueGradLinked) return r;
    if (r.type === 'queue' && r.subject && r.subject !== 'other') {
      queues[r.subject] = { ...(queues[r.subject] || {}), active: true, date: newDate };
    }
    return { ...r, queueActiveDate: r.type === 'queue' ? newDate : r.queueActiveDate };
  });
  return { ...agent, queues: queues, extTraining: nextRecs };
}
/**
 * reholdGradQueues — put graduation-linked queues back on hold when graduation is undone.
 * @param {Object} agent - Agent object.
 * @returns {Object} Agent with those queues deactivated and their records held again.
 */
function reholdGradQueues(agent) {
  var recs = agent.extTraining || [];
  if (
    !recs.some(function (r) {
      return r.queueGradLinked;
    })
  )
    return agent;
  var queues = { ...(agent.queues || {}) };
  var nextRecs = recs.map(function (r) {
    if (!r.queueGradLinked) return r;
    if (r.type === 'queue' && r.subject && r.subject !== 'other') {
      queues[r.subject] = { ...(queues[r.subject] || {}), active: false, date: null };
    }
    return { ...r, queueHeld: true, queueGradLinked: false, queueActiveDate: null };
  });
  return { ...agent, queues: queues, extTraining: nextRecs };
}
/**
 * toggleTrainingStatus — flip trainee <-> active from the profile Training toggle.
 * Moving to active starts Programming / Installation today (if not already active) and posts any held New Q.
 * @param {Object} hire - Agent object.
 * @returns {Object} Updated agent.
 */
function toggleTrainingStatus(hire) {
  if (hire.status !== 'trainee') return { ...hire, status: 'trainee' };
  var today = localISO();
  var q = hire.queues || {};
  var prog = q.programming && q.programming.active ? q.programming : { active: true, date: today };
  return activateHeldQueues({ ...hire, status: 'active', queues: { ...q, programming: prog } }, today);
}
/**
 * AgentDetail — comprehensive agent detail view for the training roster.
 * The largest component in DPS (~2,500 lines). Renders all training tabs:
 * Overview, Day Tracker, Mock Calls, Buddy Calls, CT, Evaluation, and Profile.
 * @param {Object} hire - Full agent object.
 * @param {Function} onUpdate - Persist changes to this agent.
 * @param {Function} onGraduate - Graduate agent from trainee to active status.
 * @param {Object[]} [peerHires=[]] - Other trainees for buddy call pairing.
 * @param {boolean} [forceTraining=false] - Force training tab open on mount.
 * @param {boolean} [hideSnapshot=false] - Hide the overview snapshot card.
 * @param {boolean} [isSpecialized=false] - Agent is on specialized pathway.
 * @param {string[]} [supervisorList=[]] - List of supervisor names for team assignment.
 */
function AgentDetail({
  hire,
  onUpdate,
  onGraduate,
  peerHires = [],
  forceTraining = false,
  hideSnapshot = false,
  isSpecialized = false,
  supervisorList = [],
  supervisorAgents = [],
  departmentProfile = null,
}) {
  const profileSupervisor = departmentProfile ? departmentProfile.supervisor : hire.supervisor || '';
  const [feedbackDraft, setFeedbackDraft] = useState(null);
  const [feedbackError, setFeedbackError] = useState('');
  const reviewFeedbackPrompt = (prompt, onCopied) => {
    const names = [
      hire.name,
      profileSupervisor,
      ...supervisorList,
      ...peerHires.map((agent) => agent.name),
      ...supervisorAgents.map((agent) => agent.name),
      ...(hire.buddyCalls || []).map((call) => call.observerName),
    ];
    setFeedbackError('');
    setFeedbackDraft({ text: redactFeedbackPrompt(prompt, names), onCopied });
  };
  const copyReviewedFeedback = async () => {
    try {
      await navigator.clipboard.writeText(feedbackDraft.text);
      if (feedbackDraft.onCopied) feedbackDraft.onCopied();
      setFeedbackDraft(null);
    } catch (error) {
      setFeedbackError('Clipboard access failed. You can select and copy the reviewed text.');
    }
  };
  const outlineDays = trainingOutlineFor(hire).map((od) => ({
    ...od,
    review: od.isReviewDay,
    topics: od.title,
    finalQuiz: od.isFinalQuiz,
  }));
  const isTrainee = departmentProfile ? hire.status === 'trainee' : !!((hire.queues || {}).training || {}).active;
  const [showTraining, setShowTraining] = useState(forceTraining);
  const showTabs = isTrainee || showTraining;
  const defaultSection = (function () {
    if (!isTrainee && !forceTraining) return 'notes';
    if (hire.buddyCallsComplete) return 'eval';
    if (hire.mockCallsComplete) return 'buddy';
    if (hire.trainingDaysComplete) return 'mocks';
    return 'days';
  })();
  const [section, setSection] = useState(defaultSection);
  useEffect(
    function () {
      var sec;
      if (!isTrainee && !forceTraining) {
        sec = 'notes';
      } else if (hire.buddyCallsComplete) {
        sec = 'eval';
      } else if (hire.mockCallsComplete) {
        sec = 'buddy';
      } else if (hire.trainingDaysComplete) {
        sec = 'mocks';
      } else {
        sec = 'days';
      }
      setSection(sec);
    },
    [hire.id]
  );
  const [hwPrompt, setHwPrompt] = useState(null);
  const [hwDateDraft, setHwDateDraft] = useState('');
  const [rqPrompt, setRqPrompt] = useState(null);
  const [rqDateDraft, setRqDateDraft] = useState('');
  const [dayNotesOpen, setDayNotesOpen] = useState(null);
  const [materialsOpen, setMaterialsOpen] = useState(null);
  const [trainDocs, setTrainDocs] = useState({});
  useEffect(function () {
    getAllTrainDocs()
      .then(setTrainDocs)
      .catch(function () {});
  }, []);
  const [newCallOpen, setNewCallOpen] = useState(false);
  const [callDraft, setCallDraft] = useState({});
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [expandedCall, setExpandedCall] = useState(null);
  const [editingCall, setEditingCall] = useState(null);
  const [noteTag, setNoteTag] = useState('positive');
  const [noteBody, setNoteBody] = useState('');
  const [noteDate, setNoteDate] = useState(localISO());
  const [noteTime, setNoteTime] = useState(new Date().toTimeString().slice(0, 5));
  const [noteReplyTo, setNoteReplyTo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [fqCorrect, setFqCorrect] = useState(
    hire.finalQuizCorrect != null ? String(hire.finalQuizCorrect) : ''
  );
  const [fqTotal, setFqTotal] = useState(hire.finalQuizTotal != null ? String(hire.finalQuizTotal) : '');
  const [goalDraft, setGoalDraft] = useState(String(hire.mockCallsGoal || 15));
  const [editGoal, setEditGoal] = useState(false);
  const [buddyGoalDraft, setBuddyGoalDraft] = useState(String(hire.buddyCallsGoal || 25));
  const [editBuddyGoal, setEditBuddyGoal] = useState(false);
  const [newBuddyOpen, setNewBuddyOpen] = useState(false);
  const [buddyDraft, setBuddyDraft] = useState({});
  const [expandedBuddy, setExpandedBuddy] = useState(null);
  const [editingBuddy, setEditingBuddy] = useState(null);
  const [pendingDeleteBuddy, setPendingDeleteBuddy] = useState(null);
  const [evalSubTab, setEvalSubTab] = useState('dmp');
  const [editProfile, setEditProfile] = useState(false);
  const [showDiscGuide, setShowDiscGuide] = useState(false);
  const [discViewer, setDiscViewer] = useState({ name: 'Viewer', fullName: 'Viewer', disc: 'I' });
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [showBuddyImport, setShowBuddyImport] = useState(false);
  const [buddyImportText, setBuddyImportText] = useState('');
  const [showScenarios, setShowScenarios] = useState(false);
  const [scenarios, setScenarios] = useState(loadScenarios);
  const updateScenarios = function (s) {
    setScenarios(s);
    saveScenarios(s);
  };
  const [pathways, setPathways] = useState(loadPathways);
  const updatePathways = function (p) {
    setPathways(p);
    savePathways(p);
  };
  const [bankMeta, setBankMeta] = useState(loadBankMeta);
  const updateBankMeta = function (m) {
    setBankMeta(m);
    saveBankMeta(m);
  };
  const [buddyImportError, setBuddyImportError] = useState('');
  const [nameDraft, setNameDraft] = useState(hire.name);
  const [discDraft, setDiscDraft] = useState(hire.discProfile || '');
  const [supDraft, setSupDraft] = useState(profileSupervisor);
  const [roleDraft, setRoleDraft] = useState(departmentProfile?.role || '');
  const [emailDraft, setEmailDraft] = useState(hire.email || deriveDmpEmail(hire.name) || '');
  const [startDraft, setStartDraft] = useState(hire.startDate);
  const [penmacHireDateDraft, setPenmacHireDateDraft] = useState(hire.penmacHireDate || '');
  const [dmpHireDateDraft, setDmpHireDateDraft] = useState(hire.dmpHireDate || '');
  const [penmacEligHoursDraft, setPenmacEligHoursDraft] = useState(String(hire.penmacEligibleHours || 480));
  const [wellDraft, setWellDraft] = useState(hire.doingWell || '');
  const [improveDraft, setImproveDraft] = useState(hire.areasOfImprovement || '');
  const TODAY_T = localISO();
  const nowTime = () => {
    const n = new Date();
    return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
  };
  const inpS = {
    fontFamily: MO,
    fontSize: 12,
    background: C.ca,
    border: '1px solid ' + C.bo,
    borderRadius: 6,
    padding: '6px 10px',
    color: C.tx,
    outline: 'none',
    boxSizing: 'border-box',
  };
  const QUAL = [
    ['needs-work', '⚠️ Needs Work', C.rd],
    ['good', '👍 Good Work', C.gr],
    ['great', '⭐ Great Work', C.yl],
  ];
  const qualLabel = (v) =>
    ({ good: '👍 Good Work', great: '⭐ Great Work', 'needs-work': '⚠️ Needs Work' })[v] || '';
  const qualColor = (v) => ({ 'good': C.gr, 'great': C.yl, 'needs-work': C.rd })[v] || C.mu;
  const tagCol = (t) => ({ positive: C.gr, coaching: C.pu, improvement: C.yl, milestone: C.bl })[t] || C.mu;
  const tagIcon = (t) =>
    ({ positive: '👍', coaching: '🎯', improvement: '⚠️', milestone: '📌' })[t] || '📌';
  const tagLabel = (t) =>
    ({ positive: 'Positive', coaching: 'Coaching', improvement: 'Growth Area', milestone: 'Milestone' })[
      t
    ] || t;
  const totalDays = outlineDays.length;
  const daysComp = countCompletedDays(hire, outlineDays);
  const daysPct = Math.round((daysComp / Math.max(totalDays, 1)) * 100);
  const mockGoal = hire.mockCallsGoal || 15;
  const mockPct = Math.min(100, Math.round((mockCallsDoneCount(hire) / mockGoal) * 100));
  const buddyCalls = hire.buddyCalls || [];
  const buddyGoal = hire.buddyCallsGoal || 25;
  const buddyPct = Math.min(100, Math.round((buddyCalls.length / buddyGoal) * 100));
  const dayQuizPct = (d) => {
    const c = parseFloat((d || {}).quizCorrect),
      t = parseFloat((d || {}).quizTotal);
    return (!c && c !== 0) || !t || t === 0 ? null : Math.round((c / t) * 100);
  };
  const avgDayQuizPct = (n) => {
    const scores = peerHires.map((h) => dayQuizPct((h.days || {})[n])).filter((s) => s != null);
    return scores.length === 0 ? null : Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }; // A day counts as 'no quiz' when its quiz is switched off (and it has no score, final quiz or scored review quiz).
  const isNoQuizDay = (td, d, qpct) =>
    qpct == null &&
    !td.finalQuiz &&
    (d.hasQuiz === false || td.showQuizToggle === false || d.showQuizToggle === false) &&
    !(d.customSteps || []).some(
      (s) => s.isQuiz && s.quizCorrect != null && s.quizTotal != null && parseFloat(s.quizTotal) > 0
    );
  const quizBadge = (pct, n) => {
    const avg = avgDayQuizPct(n);
    if (avg == null || pct == null) return null;
    const diff = pct - avg;
    if (diff > 3) return { label: '▲ Above Avg', color: C.gr };
    if (diff < -3) return { label: '▼ Below Avg', color: C.rd };
    return { label: '= Avg', color: C.yl };
  };
  const customStepQuizBadge = (stepId, pct, dayNum) => {
    const scores = peerHires
      .map((h) => {
        const s = ((h.days || {})[dayNum] || {}).customSteps || [];
        const cs = s.find((x) => x.id === stepId);
        if (!cs || cs.quizTotal == null || cs.quizCorrect == null || parseFloat(cs.quizTotal) === 0)
          return null;
        return Math.round((parseFloat(cs.quizCorrect) / parseFloat(cs.quizTotal)) * 100);
      })
      .filter((s) => s != null);
    if (!scores.length || pct == null) return null;
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const diff = pct - avg;
    if (diff > 3) return { label: '▲ Above Avg', color: C.gr };
    if (diff < -3) return { label: '▼ Below Avg', color: C.rd };
    return { label: '= Avg', color: C.yl };
  }; // Final Quiz is a dedicated hire-level field (finalQuizCorrect/finalQuizTotal), not a per-day quiz —
  // it needs its own peer average rather than reusing avgDayQuizPct(15), which reads the (always-empty) Day 15 regular quiz fields.
  const avgFinalQuizPct = () => {
    const scores = peerHires
      .map((h) => {
        const c = parseFloat(h.finalQuizCorrect),
          t = parseFloat(h.finalQuizTotal);
        return (!c && c !== 0) || !t || t === 0 ? null : Math.round((c / t) * 100);
      })
      .filter((s) => s != null);
    return scores.length === 0 ? null : Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };
  const finalQuizBadge = (pct) => {
    const avg = avgFinalQuizPct();
    if (avg == null || pct == null) return null;
    const diff = pct - avg;
    if (diff > 3) return { label: '▲ Above Avg', color: C.gr };
    if (diff < -3) return { label: '▼ Below Avg', color: C.rd };
    return { label: '= Avg', color: C.yl };
  }; // Averages whichever of the given custom-step quiz scores a hire actually has (skips any missing ones) — used to
  // combine Day 15's Review Quiz steps into one score per trainee, for both this hire and the peer comparison pool.
  const avgReviewStepsPct = (h, dayNum, stepIds) => {
    const pcts = stepIds
      .map((id) => {
        const s = ((h.days || {})[dayNum] || {}).customSteps || [];
        const cs = s.find((x) => x.id === id);
        if (!cs || cs.quizTotal == null || cs.quizCorrect == null || parseFloat(cs.quizTotal) === 0)
          return null;
        return Math.round((parseFloat(cs.quizCorrect) / parseFloat(cs.quizTotal)) * 100);
      })
      .filter((s) => s != null);
    return pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  }; // Formats one feedback-prompt line: "<label>: <score> — <above/below/about average> average (<peer avg>% avg across previous trainees)"
  const cmpLine = (label, pct, scoreStr, avg) => {
    if (pct == null) return label + ': not yet entered';
    if (avg == null) return label + ': ' + scoreStr + ' — no historical data yet to compare against';
    const diff = pct - avg;
    const cmp = diff > 3 ? 'above' : diff < -3 ? 'below' : 'about average compared to';
    return label + ': ' + scoreStr + ' — ' + cmp + ' average (' + avg + '% avg across previous trainees)';
  };
  const allDayPcts = Object.values(hire.days)
    .map((d) => dayQuizPct(d))
    .filter((s) => s != null);
  const quizAvg =
    allDayPcts.length > 0 ? Math.round(allDayPcts.reduce((a, b) => a + b, 0) / allDayPcts.length) : null;
  const quizHigh = allDayPcts.length > 0 ? Math.max(...allDayPcts) : null;
  const quizLow = allDayPcts.length > 0 ? Math.min(...allDayPcts) : null;
  const hwEnabledDays = outlineDays.filter((td) => !td.review && (hire.days[td.id] || {}).hasHw !== false);
  const hwDoneCount = hwEnabledDays.filter((td) => (hire.days[td.id] || {}).hwComplete).length;
  const finalQuizPct =
    hire.finalQuizCorrect != null && hire.finalQuizTotal != null
      ? Math.round((hire.finalQuizCorrect / hire.finalQuizTotal) * 100)
      : null; // Day handlers
  // Check-off stamps today's LOCAL date and clears any manual date (the completed date becomes the anchor);
  // un-checking clears both, so the day falls back to its computed expected date.
  const toggleDay = (n) => {
    const c = hire.days[n],
      nv = !c.completed;
    onUpdate({
      ...hire,
      days: {
        ...hire.days,
        [n]: { ...c, completed: nv, completedDate: nv ? localISO() : null, manualDate: null },
      },
    });
  };
  const setDayDate = (n, v) => {
    const c = hire.days[n];
    onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, completedDate: v } } });
  }; // Expected-date schedule (null until a first-day-of-training date is entered)
  const sched = computeTrainingSchedule(hire, outlineDays);
  const setSchedStart = (v) => onUpdate({ ...hire, schedStart: v || null });
  const setManualDate = (n, v) => {
    const c = hire.days[n];
    onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, manualDate: v || null } } });
  };
  const dowShort = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
  const toggleDayHasHw = (n) => {
    const c = hire.days[n];
    onUpdate({
      ...hire,
      days: { ...hire.days, [n]: { ...c, hasHw: !c.hasHw, hwComplete: false, hwDate: null } },
    });
  };
  const toggleDayHasQuiz = (n) => {
    const c = hire.days[n];
    onUpdate({
      ...hire,
      days: {
        ...hire.days,
        [n]: {
          ...c,
          hasQuiz: !c.hasQuiz,
          quizSent: false,
          quizComplete: false,
          quizCorrect: null,
          quizTotal: null,
        },
      },
    });
  };
  const toggleQuizSent = (n) => {
    const c = hire.days[n];
    onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, quizSent: !c.quizSent } } });
  };
  const toggleHw = (n) => {
    const c = hire.days[n];
    if (!c.hwComplete) {
      setHwPrompt(n);
      setHwDateDraft(TODAY_T);
    } else onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, hwComplete: false, hwDate: null } } });
  };
  const commitHw = () => {
    const c = hire.days[hwPrompt];
    onUpdate({
      ...hire,
      days: { ...hire.days, [hwPrompt]: { ...c, hwComplete: true, hwDate: hwDateDraft || TODAY_T } },
    });
    setHwPrompt(null);
  };
  const setHwDate = (n, v) => {
    const c = hire.days[n];
    onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, hwDate: v } } });
  };
  const toggleReviewQuiz = (n) => {
    const c = hire.days[n];
    if (!c.reviewQuizComplete) {
      setRqPrompt(n);
      setRqDateDraft(TODAY_T);
    } else
      onUpdate({
        ...hire,
        days: { ...hire.days, [n]: { ...c, reviewQuizComplete: false, reviewQuizDate: null } },
      });
  };
  const commitRq = () => {
    const c = hire.days[rqPrompt];
    onUpdate({
      ...hire,
      days: {
        ...hire.days,
        [rqPrompt]: { ...c, reviewQuizComplete: true, reviewQuizDate: rqDateDraft || TODAY_T },
      },
    });
    setRqPrompt(null);
  };
  const toggleDayQuiz = (n) => {
    const c = hire.days[n];
    onUpdate({ ...hire, days: { ...hire.days, [n]: { ...c, quizComplete: !(c.quizComplete || false) } } });
  };
  const setQuizField = (n, f, v) => {
    const c = hire.days[n];
    onUpdate({
      ...hire,
      days: { ...hire.days, [n]: { ...c, [f]: v === '' ? null : parseFloat(v) || null } },
    });
  }; // Mock calls
  const saveGoal = () => {
    const n = parseInt(goalDraft);
    if (!isNaN(n) && n > 0) onUpdate({ ...hire, mockCallsGoal: n });
    setEditGoal(false);
  };
  const scenarioByNum = {};
  scenarios.forEach((s) => {
    scenarioByNum[s.num] = s;
  });
  const scenarioNumSet = new Set(scenarios.map((s) => String(s.num)));
  const CallerRefPanel = ({ scenarioNum }) => {
    const s = scenarioByNum[scenarioNum];
    if (!s || !s.openingStatement) return null;
    const rows = [
      ['OPENING STATEMENT', s.openingStatement],
      ['CALLER ROLE', s.callerInstructions],
      ['TELL THEM UP FRONT', s.volunteerInitially],
      ["DON'T VOLUNTEER", s.doNotVolunteer],
      ['TESTS AVAILABLE', s.testsAvailable],
      ['FAULT SETUP', s.faultSetup],
    ].filter((r) => r[1]);
    if (rows.length === 0) return null;
    return /*#__PURE__*/ React.createElement(
      'details',
      {
        style: {
          background: C.ca,
          border: '1px solid ' + C.pu + '66',
          borderRadius: 6,
          marginBottom: 8,
          padding: '8px 10px',
        },
      },
      /*#__PURE__*/ React.createElement(
        'summary',
        {
          style: {
            fontFamily: MO,
            fontSize: 10,
            color: C.pu,
            letterSpacing: 1,
            cursor: 'pointer',
            outline: 'none',
          },
        },
        '\uD83D\uDCCB Caller Reference \u2014 Scenario #',
        s.num
      ),
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { marginTop: 8 } },
        rows.map(([label, val]) =>
          /*#__PURE__*/ React.createElement(
            'div',
            { key: label, style: { marginBottom: 6 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 2 } },
              label
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.tx,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                },
              },
              val
            )
          )
        )
      )
    );
  };
  const activePathway = pathways.find((p) => p.id === hire.mockCallsPathwayId) || null;
  const [showPathwaySwitch, setShowPathwaySwitch] = useState(false);
  const buildPathwaySlots = (pw, startNum) =>
    pw.callIds.map((cid, idx) => {
      const s = scenarioByNum[cid];
      return {
        id: nid(),
        callNum: startNum + idx,
        scenarioNum: String(cid),
        callTitle: s ? s.callTitle : '',
        status: 'pending',
        date: '',
        time: '',
        details: '',
        duration: null,
        resolved: null,
        wintouchQuality: null,
        overallPerformance: null,
        holdTimestamps: [],
        locked: false,
      };
    });
  const startPathway = (pathwayId) => {
    const pw = pathways.find((p) => p.id === pathwayId);
    if (!pw) return;
    onUpdate({
      ...hire,
      mockCallsPathwayId: pathwayId,
      mockCallsRoute: routeForPathway(pw),
      mockCallsGoal: pw.callIds.length,
      mockCalls: buildPathwaySlots(pw, 1),
    });
    setShowPathwaySwitch(false);
  }; // switchPathway — mid-run pathway change. Any call the user has 🔒 locked is kept exactly
  // as-is and appended after the new pathway's fresh slots (renumbered to continue the
  // sequence); everything unlocked is replaced. Confirms first since it's destructive to
  // unlocked calls.
  const switchPathway = (pathwayId) => {
    const pw = pathways.find((p) => p.id === pathwayId);
    if (!pw) return;
    const locked = hire.mockCalls.filter((c) => c.locked);
    const unlockedCount = hire.mockCalls.length - locked.length;
    const msg =
      locked.length > 0
        ? `Switch to ${pw.level} ${pw.variant}? ${unlockedCount} unlocked call${unlockedCount !== 1 ? 's' : ''} will be replaced with this pathway's ${pw.callIds.length} slots. ${locked.length} locked call${locked.length !== 1 ? 's' : ''} will be kept and renumbered to follow.`
        : `Switch to ${pw.level} ${pw.variant}? This replaces all ${hire.mockCalls.length} current call slot(s) with this pathway's ${pw.callIds.length} slots.`;
    if (!window.confirm(msg)) return;
    const newSlots = buildPathwaySlots(pw, 1);
    const keptLocked = locked.map((c, idx) => ({ ...c, callNum: newSlots.length + idx + 1 }));
    onUpdate({
      ...hire,
      mockCallsPathwayId: pathwayId,
      mockCallsRoute: routeForPathway(pw),
      mockCallsGoal: newSlots.length + keptLocked.length,
      mockCalls: [...newSlots, ...keptLocked],
    });
    setShowPathwaySwitch(false);
  }; // moveCall — shift one call up (-1) or down (+1) in the order, then renumber all calls 1..N.
  // Only position/callNum change; every other field on every call is carried over untouched.
  const moveCall = (callId, dir) => {
    const sorted = [...hire.mockCalls].sort((a, b) => a.callNum - b.callNum);
    const i = sorted.findIndex((c) => c.id === callId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sorted.length) return;
    const t = sorted[i];
    sorted[i] = sorted[j];
    sorted[j] = t;
    onUpdate({ ...hire, mockCalls: sorted.map((c, k) => ({ ...c, callNum: k + 1 })) });
  }; // relinkPathway — point a trainee whose pathway link is orphaned at a pathway in the current list.
  // Changes ONLY mockCallsPathwayId (and fills mockCallsRoute if blank). Never touches the calls or goal.
  const relinkPathway = (pathwayId) => {
    const pw = pathways.find((p) => p.id === pathwayId);
    if (!pw) return;
    if (
      !window.confirm(
        'Re-link ' +
          hire.name +
          ' to ' +
          pw.level +
          ' ' +
          pw.variant +
          ' (' +
          (routeForPathway(pw) || 'no route') +
          ')? This changes only the pathway link. Existing calls, dates, grades and the goal are not changed.'
      )
    )
      return;
    onUpdate({
      ...hire,
      mockCallsPathwayId: pw.id,
      mockCallsRoute: hire.mockCallsRoute || routeForPathway(pw),
    });
  };
  const toggleCallLock = (callId) =>
    onUpdate({
      ...hire,
      mockCalls: hire.mockCalls.map((c) => (c.id === callId ? { ...c, locked: !c.locked } : c)),
    });
  const [insertAtIndex, setInsertAtIndex] = useState(null);
  const openCall = (call) => {
    if (call) {
      setEditingSlotId(call.id);
      setInsertAtIndex(null);
      setCallDraft({ holdTimestamps: [], ...call });
    } else {
      setEditingSlotId(null);
      setInsertAtIndex(null);
      setCallDraft({
        date: TODAY_T,
        time: nowTime(),
        scenarioNum: '',
        callTitle: '',
        details: '',
        duration: '5-10',
        resolved: true,
        wintouchQuality: 'good',
        overallPerformance: 'good',
        holdTimestamps: [],
      });
    }
    setNewCallOpen(true);
  }; // openInsertCall — insert a new call at an arbitrary position in the list (e.g. between
  // the last practice call and the final write-off calls). Position is by array index
  // among calls sorted by callNum; saveCall splices it in and renumbers everything after.
  const openInsertCall = (index) => {
    setEditingSlotId(null);
    setInsertAtIndex(index);
    setCallDraft({
      date: '',
      time: '',
      scenarioNum: '',
      callTitle: '',
      details: '',
      duration: null,
      resolved: null,
      wintouchQuality: null,
      overallPerformance: null,
      holdTimestamps: [],
    });
    setNewCallOpen(true);
  };
  const saveCall = () => {
    if (editingSlotId) {
      onUpdate({
        ...hire,
        mockCalls: hire.mockCalls.map((c) =>
          c.id === editingSlotId
            ? { ...c, ...callDraft, status: 'logged', date: callDraft.date || TODAY_T }
            : c
        ),
      });
    } else if (insertAtIndex != null) {
      const sorted = [...hire.mockCalls].sort((a, b) => a.callNum - b.callNum);
      sorted.splice(insertAtIndex, 0, { id: nid(), status: 'logged', ...callDraft });
      onUpdate({
        ...hire,
        mockCalls: sorted.map((c, i) => ({ ...c, callNum: i + 1 })),
        mockCallsGoal: hire.mockCallsGoal + 1,
      });
    } else {
      onUpdate({
        ...hire,
        mockCalls: [
          ...hire.mockCalls,
          { id: nid(), callNum: hire.mockCalls.length + 1, status: 'logged', ...callDraft },
        ],
      });
    }
    setEditingSlotId(null);
    setInsertAtIndex(null);
    setNewCallOpen(false);
  };
  const importCall = () => {
    if (!importText.trim()) {
      setImportError('Paste the email text first.');
      return;
    }
    const p = parseMockCallEmail(importText);
    if (!p.date && !p.agentName) {
      setImportError('Could not parse — make sure you pasted the full email text.');
      return;
    }
    const fields = {
      date: p.date || localISO(),
      scenarioNum: p.scenarioNum || '',
      callTitle: p.callTitle || '',
      time: p.time || '',
      details: p.details || '',
      duration: p.duration || '15-20',
      resolved: p.resolved,
      wintouchQuality: p.wintouchQuality || 'good',
      overallPerformance: p.overallPerformance || 'good',
      trainerName: p.trainerName,
      agentName: p.agentName,
      agentEmail: p.agentEmail,
      supervisorEmail: p.supervisorEmail,
      askedCompanyName: p.askedCompanyName,
      askedMyName: p.askedMyName,
      askedPanelType: p.askedPanelType,
      callDropped: p.callDropped,
      triedCallBack: p.triedCallBack,
      onHoldCount: p.onHoldCount,
      askedBeforeHold: p.askedBeforeHold,
      thankedForHolding: p.thankedForHolding,
      pulledPanelProgramming: p.pulledPanelProgramming,
      whatWentWell: p.whatWentWell,
      whatToImprove: p.whatToImprove,
      loggedWintouch: p.loggedWintouch,
      wintouchCaseNum: p.wintouchCaseNum,
      wintouchNotesFeedback: p.wintouchNotesFeedback,
      totalCallTime: p.totalCallTime,
      feedbackFromCall: p.feedbackFromCall,
    }; // If a pathway pre-created a matching "Not Started" slot for this scenario number, fill
    // it in place (keeps its callNum/position in the pathway) instead of appending a
    // duplicate — same end result as manually clicking that slot and filling the New Call
    // Log form, just fed from a pasted MachForm email instead of typed by hand.
    const pendingSlot = p.scenarioNum
      ? hire.mockCalls.find((c) => !mockCallIsGraded(c) && String(c.scenarioNum) === String(p.scenarioNum))
      : null;
    if (pendingSlot) {
      onUpdate({
        ...hire,
        mockCalls: hire.mockCalls.map((c) =>
          c.id === pendingSlot.id ? { ...c, ...fields, status: 'logged' } : c
        ),
      });
    } else {
      onUpdate({
        ...hire,
        mockCalls: [
          ...hire.mockCalls,
          { id: nid(), callNum: hire.mockCalls.length + 1, status: 'logged', ...fields },
        ],
      });
    }
    setImportText('');
    setImportError('');
    setShowImport(false);
  }; // Buddy calls
  const saveBuddyGoal = () => {
    const n = parseInt(buddyGoalDraft);
    if (!isNaN(n) && n > 0) onUpdate({ ...hire, buddyCallsGoal: n });
    setEditBuddyGoal(false);
  };
  const openBuddy = () => {
    setBuddyDraft({
      date: TODAY_T,
      agentNotes: '',
      traineeNotes: '',
      observerName: '',
      wintouchCaseNum: '',
      neededToPullProgramming: null,
      schemaVersion: 'v2',
      problemNavigation: null,
      callEtiquette: null,
      confidenceInDelivery: null,
      situationalFlags: [],
      independence: null,
      confidence: null,
      checklist: {
        greetedCorrectly: false,
        confirmedIssue: false,
        identifiedIssue: false,
        pulledProgramming: false,
        loggedWintouch: false,
        askedForHelpApprop: false,
      },
    });
    setNewBuddyOpen(true);
  };
  const saveBuddy = () => {
    const d = buddyDraft;
    const base = {
      id: nid(),
      date: d.date,
      observerName: d.observerName || '',
      wintouchCaseNum: d.wintouchCaseNum || '',
      agentNotes: d.agentNotes || '',
      traineeNotes: d.traineeNotes || '',
    };
    const rec =
      String(d.date || '') >= BR_FORM_DATE
        ? {
            ...base,
            schemaVersion: 'v3',
            newHireName: hire.name,
            rubric: d.rubric || {},
            callOutcome: d.callOutcome || null,
            delivery: d.delivery || null,
            helpLevel: d.helpLevel || null,
            askedHelp: d.askedHelp || null,
            rubricFlags: d.rubricFlags || [],
            keepBehavior: d.keepBehavior || '',
            coachNext: d.coachNext || '',
          }
        : { id: base.id, ...d };
    onUpdate({ ...hire, buddyCalls: [...buddyCalls, rec] });
    setNewBuddyOpen(false);
  };
  const deleteBuddy = (id) => onUpdate({ ...hire, buddyCalls: buddyCalls.filter((c) => c.id !== id) });
  const importBuddyCall = () => {
    if (!buddyImportText.trim()) {
      setBuddyImportError('Paste the email text first.');
      return;
    }
    if (isBuddyRubricEmail(buddyImportText)) {
      const r = parseBuddyRubricEmail(buddyImportText);
      if (!r.date && !r.observerName) {
        setBuddyImportError('Could not parse \u2014 make sure you pasted the full email text.');
        return;
      }
      onUpdate({ ...hire, buddyCalls: [...buddyCalls, { id: nid(), ...r, date: r.date || TODAY_T }] });
      setBuddyImportText('');
      setBuddyImportError('');
      setShowBuddyImport(false);
      return;
    }
    const p = parseBuddyCallEmail(buddyImportText);
    if (!p.date && !p.observerName && !p.agentNotes) {
      setBuddyImportError('Could not parse — make sure you pasted the full email text.');
      return;
    }
    const ntpp = p.neededToPullProgramming !== undefined ? p.neededToPullProgramming : null;
    const ck = p.checklist || {};
    if (ntpp === false || ntpp === null) ck.pulledProgramming = 'na';
    const newCall = {
      id: nid(),
      date: p.date || TODAY_T,
      agentNotes: p.agentNotes || '',
      traineeNotes: p.traineeNotes || '',
      observerName: p.observerName || '',
      newHireName: p.newHireName || '',
      independence: p.independence,
      confidence: p.confidence,
      wintouchCaseNum: p.wintouchCaseNum || '',
      neededToPullProgramming: ntpp,
      checklist: ck,
      schemaVersion: p.schemaVersion || 'v1',
      problemNavigation: p.problemNavigation || null,
      callEtiquette: p.callEtiquette || null,
      confidenceInDelivery: p.confidenceInDelivery || null,
      situationalFlags: p.situationalFlags || [],
    };
    onUpdate({ ...hire, buddyCalls: [...buddyCalls, newCall] });
    setBuddyImportText('');
    setBuddyImportError('');
    setShowBuddyImport(false);
  }; // Eval
  const setEvalRating = (group, key, val) => {
    const ev = hire.trainingEval;
    const cur = ev[group][key];
    const newRating = cur.rating === val ? null : val;
    onUpdate({
      ...hire,
      trainingEval: { ...ev, [group]: { ...ev[group], [key]: { ...cur, rating: newRating } } },
    });
  };
  const setEvalNotes = (group, key, val) => {
    const ev = hire.trainingEval;
    onUpdate({
      ...hire,
      trainingEval: { ...ev, [group]: { ...ev[group], [key]: { ...ev[group][key], notes: val } } },
    });
  };
  const evalAllRated = () => evalAllRatedGlobal(hire);
  const signOff = () => {
    if (!evalAllRated()) return;
    const today = localISO();
    const entry = {
      id: nid(),
      date: today,
      type: 'auto',
      text: 'Signed off and graduated from training to active status. Programming / Installation queue Day 1.',
    }; // Sign-off = graduation: remove Training tag (status -> active) and start Programming / Installation Day 1.
    const updated = {
      ...hire,
      status: 'active',
      trainingEval: { ...hire.trainingEval, signedOff: true, signedOffDate: today },
      trainingOutlineSnapshot: trainingOutlineFor(hire),
      trainingOutlineCapturedAt: hire.trainingOutlineCapturedAt || today,
      trainingOutlineCaptureSource: hire.trainingOutlineCaptureSource || 'graduation',
      queues: { ...hire.queues, programming: { active: true, date: today } },
      agentHistory: [...(hire.agentHistory || []), entry],
    };
    onUpdate(activateHeldQueues(updated, today));
  }; // Edit the sign-off date after the fact; Programming / Installation Day 1 (and any held New Q) follows it.
  const changeSignOffDate = (d) => {
    if (!d) return;
    onUpdate(
      moveGradQueues(
        {
          ...hire,
          trainingEval: { ...hire.trainingEval, signedOffDate: d },
          queues: {
            ...hire.queues,
            programming: { ...((hire.queues || {}).programming || {}), active: true, date: d },
          },
        },
        d
      )
    );
  };
  const undoSignOff = () => {
    if (
      !window.confirm(
        'Remove the sign-off for ' +
          hire.name +
          '? They will return to Trainee status, Programming / Installation will be cleared, and any New Q that posted at graduation goes back on hold.'
      )
    )
      return;
    var ev = hire.trainingEval;
    var today = localISO();
    var entry = {
      id: nid(),
      date: today,
      type: 'auto',
      text: 'Sign-off removed; returned to trainee status.',
    };
    onUpdate(
      reholdGradQueues({
        ...hire,
        status: 'trainee',
        trainingEval: { ...ev, signedOff: false, signedOffDate: null },
        queues: { ...hire.queues, programming: { active: false, date: null } },
        agentHistory: [...(hire.agentHistory || []), entry],
      })
    );
  }; // Notes
  const addNote = () => {
    if (!noteBody.trim()) return;
    onUpdate({
      ...hire,
      notes: [
        ...hire.notes,
        {
          id: nid(),
          date: noteDate || TODAY_T,
          time: noteTime || null,
          tag: noteTag,
          body: noteBody.trim(),
          parentId: noteReplyTo,
        },
      ],
    });
    setNoteBody('');
    setNoteReplyTo(null);
    setNoteDate(localISO());
    setNoteTime(new Date().toTimeString().slice(0, 5));
  };
  const [shiftStartDraft, setShiftStartDraft] = useState(hire.shiftStart || '');
  const [shiftEndDraft, setShiftEndDraft] = useState(hire.shiftEnd || '');
  const [shiftHistoryDraft, setShiftHistoryDraft] = useState(hire.shiftHistory || []);
  const [employmentDraft, setEmploymentDraft] = useState(hire.employmentType === 'part' ? 'part' : 'full');
  const [ptPatternDraft, setPtPatternDraft] = useState(hire.ptPattern || {});
  const [ptDaysDraft, setPtDaysDraft] = useState(hire.ptDays || {});
  const [ptNewDate, setPtNewDate] = useState('');
  const [ptNewStart, setPtNewStart] = useState('');
  const [ptNewEnd, setPtNewEnd] = useState('');
  const [ptNewOff, setPtNewOff] = useState(false);
  const setPtPat = (d, k, v) =>
    setPtPatternDraft(function (p) {
      var cur = p[d] || {};
      var n = { ...cur, [k]: v };
      var o = { ...p };
      if (!n.start && !n.end) delete o[d];
      else o[d] = n;
      return o;
    });
  const [newShiftEff, setNewShiftEff] = useState('');
  const [newShiftS, setNewShiftS] = useState('');
  const [newShiftE, setNewShiftE] = useState('');
  const [teamDraft, setTeamDraft] = useState(hire.team || 'none');
  const [queuesDraft, setQueuesDraft] = useState(hire.queues || {});
  const [smeDraft, setSmeDraft] = useState(hire.smeQueues || []);
  const [addRolesDraft, setAddRolesDraft] = useState(hire.additionalRoles || {});
  const [currentIssuesDraft, setCurrentIssuesDraft] = useState(hire.currentIssues || '');
  const [trainingNeedsDraft, setTrainingNeedsDraft] = useState(hire.trainingNeeds || '');
  const [trainingDraft, setTrainingDraft] = useState(hire.status === 'trainee');
  const [inactiveDraft, setInactiveDraft] = useState(hire.status === 'inactive'); // Re-seed every profile draft from the CURRENT agent each time the editor opens, so edits made elsewhere
  // (training toggle, eval sign-off, held-queue activation) are never overwritten by stale mount-time drafts.
  const openProfileEditor = () => {
    setNameDraft(hire.name);
    setDiscDraft(hire.discProfile || '');
    setSupDraft(profileSupervisor);
    setRoleDraft(departmentProfile?.role || '');
    setEmailDraft(hire.email || deriveDmpEmail(hire.name) || '');
    setStartDraft(hire.startDate);
    setPenmacHireDateDraft(hire.penmacHireDate || '');
    setDmpHireDateDraft(hire.dmpHireDate || '');
    setPenmacEligHoursDraft(String(hire.penmacEligibleHours || 480));
    setWellDraft(hire.doingWell || '');
    setImproveDraft(hire.areasOfImprovement || '');
    setShiftStartDraft(hire.shiftStart || '');
    setShiftEndDraft(hire.shiftEnd || '');
    setShiftHistoryDraft(hire.shiftHistory || []);
    setEmploymentDraft(hire.employmentType === 'part' ? 'part' : 'full');
    setPtPatternDraft(hire.ptPattern || {});
    setPtDaysDraft(hire.ptDays || {});
    setTeamDraft(hire.team || 'none');
    setQueuesDraft(hire.queues || {});
    setSmeDraft(hire.smeQueues || []);
    setAddRolesDraft(hire.additionalRoles || {});
    setCurrentIssuesDraft(hire.currentIssues || '');
    setTrainingNeedsDraft(hire.trainingNeeds || '');
    setTrainingDraft(hire.status === 'trainee');
    setInactiveDraft(hire.status === 'inactive');
    setEditProfile(true);
  };
  const commitProfile = () => {
    const base = {
      name: nameDraft.trim() || hire.name,
      discProfile: discDraft.trim(),
      ...(!departmentProfile && { supervisor: supDraft.trim() }),
      email: emailDraft.trim(),
      startDate: startDraft,
      doingWell: wellDraft.trim(),
      areasOfImprovement: improveDraft.trim(),
      penmacHireDate: penmacHireDateDraft || null,
      dmpHireDate: dmpHireDateDraft || null,
      penmacEligibleHours: parseInt(penmacEligHoursDraft) || 480,
    };
    const newStatus = inactiveDraft
      ? 'inactive'
      : hire.status === 'prehire'
        ? 'prehire'
        : trainingDraft
          ? 'trainee'
          : 'active';
    const dept =
      hire.status !== 'inactive' && !departmentProfile
        ? {
            employmentType: employmentDraft,
            ptPattern: ptPatternDraft,
            ptDays: ptDaysDraft,
            shiftStart: shiftStartDraft || null,
            shiftEnd: shiftEndDraft || null,
            shiftHistory: shiftHistoryDraft,
            team: supervisorColor(supDraft.trim()),
            queues: queuesDraft,
            smeQueues: smeDraft,
            additionalRoles: addRolesDraft,
            currentIssues: currentIssuesDraft.trim(),
            trainingNeeds: trainingNeedsDraft.trim(),
          }
        : departmentProfile ? {
            currentIssues: currentIssuesDraft.trim(),
            trainingNeeds: trainingNeedsDraft.trim(),
          } : {}; // diff-based auto history
    var today = localISO();
    var diffs = [];
    if (supDraft.trim() !== profileSupervisor)
      diffs.push('Supervisor' + (departmentProfile ? ' in ' + departmentProfile.name : '') +
        ' changed to ' + (supDraft.trim() || '(none)'));
    if (
      (shiftStartDraft || null) !== (hire.shiftStart || null) ||
      (shiftEndDraft || null) !== (hire.shiftEnd || null)
    )
      diffs.push('Shift updated to ' + (shiftStartDraft || '?') + '–' + (shiftEndDraft || '?'));
    if (employmentDraft !== (hire.employmentType === 'part' ? 'part' : 'full'))
      diffs.push('Employment type changed to ' + (employmentDraft === 'part' ? 'Part Time' : 'Full Time'));
    var oldQ = hire.queues || {};
    var newQ = queuesDraft || {};
    var allQKeys = [...new Set([...Object.keys(oldQ), ...Object.keys(newQ)])];
    allQKeys.forEach(function (q) {
      var wasActive = oldQ[q] && oldQ[q].active;
      var nowActive = newQ[q] && newQ[q].active;
      if (!wasActive && nowActive) diffs.push('Queue added: ' + q);
      else if (wasActive && !nowActive) diffs.push('Queue removed: ' + q);
    });
    if (!departmentProfile && (hire.seatId || '') !== (base.seatId || '')) diffs.push('Seat ID updated');
    var autoEntries = diffs.map(function (text) {
      return { id: nid(), date: today, type: 'auto', text: text };
    });
    var updatedHistory = [...(hire.agentHistory || []), ...autoEntries];
    var merged = { ...hire, ...base, ...dept, status: newStatus, agentHistory: updatedHistory };
    if (!departmentProfile && hire.status === 'trainee' && newStatus === 'active') merged = activateHeldQueues(merged, today);
    onUpdate(merged, departmentProfile ? { supervisor: supDraft.trim(), role: roleDraft.trim() } : undefined);
    setEditProfile(false);
  };
  const saveFinalQuiz = () => {
    const c = parseFloat(fqCorrect),
      t = parseFloat(fqTotal);
    if (!isNaN(c) && !isNaN(t) && t > 0 && c >= 0)
      onUpdate({ ...hire, finalQuizCorrect: c, finalQuizTotal: t });
  };
  const generateReport = () => {
    const L = [];
    const today = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: '2-digit',
    }); // INTRO
    L.push(`Here is the progress report for ${hire.name}. Please let me know if you have any questions.\n`); // HEADER
    L.push('NEW HIRE PROGRESS REPORT\n========================');
    L.push(
      `Name: ${hire.name}${profileSupervisor ? '\nSupervisor: ' + profileSupervisor : ''}${hire.discProfile ? '\nDISC Profile: ' + hire.discProfile : ''}\nStart Date: ${fmtShortDate(hire.startDate)}\nCurrent Phase: ${phaseLabel(hire)}\nGenerated: ${today}`
    ); // QUIZ PERFORMANCE
    const allPcts = Object.values(hire.days)
      .map((d) => dayQuizPct(d))
      .filter((s) => s != null);
    if (allPcts.length > 0 || finalQuizPct != null) {
      if (allPcts.length > 0) {
        const avg = Math.round(allPcts.reduce((a, b) => a + b, 0) / allPcts.length);
        const hiPct = Math.max(...allPcts);
        const loPct = Math.min(...allPcts);
        const hiDay = outlineDays.find((td) => dayQuizPct(hire.days[td.id]) === hiPct);
        const loDay = outlineDays.find((td) => dayQuizPct(hire.days[td.id]) === loPct);
        L.push(
          `\nQUIZ PERFORMANCE (per-day)\nAgent's Average Quiz Score: ${avg}%\nAgent's Highest Quiz Score: ${hiPct}%${hiDay ? ' (Day ' + hiDay.day + ' — ' + hiDay.topics + ')' : ''}\nAgent's Lowest Quiz Score:  ${loPct}%${loDay ? ' (Day ' + loDay.day + ' — ' + loDay.topics + ')' : ''}`
        );
      }
      if (finalQuizPct != null)
        L.push(`Final Quiz Score: ${finalQuizPct}% (${hire.finalQuizCorrect}/${hire.finalQuizTotal})`);
    } // DOING WELL / AREAS OF IMPROVEMENT
    if (hire.doingWell) L.push(`\nWhat the Agent is Doing Well\n${hire.doingWell}`);
    if (hire.areasOfImprovement) L.push(`\nAreas of Improvement\n${hire.areasOfImprovement}`); // TRAINING DAYS COMPLETED (completed only)
    const completedDays = outlineDays.filter((td) => hire.days[td.id] && hire.days[td.id].completed);
    L.push(`\nTraining Days Completed (${daysComp}/${totalDays} = ${daysPct}%)`);
    if (completedDays.length === 0) {
      L.push('  No days completed yet.');
    } else {
      completedDays.forEach((td) => {
        const d = hire.days[td.id];
        const qpct = dayQuizPct(d);
        const badge = quizBadge(qpct, td.id);
        const badgeText = badge
          ? ` — ${badge.label.replace('\u25b2 ', '').replace('\u25bc ', '').replace('= ', '')} Score`
          : '';
        const quizStr =
          qpct != null
            ? ` | Quiz: ${qpct}% (${d.quizCorrect}/${d.quizTotal})${badgeText}`
            : isNoQuizDay(td, d, qpct)
              ? ' | No Quiz'
              : '';
        const fqLine =
          td.finalQuiz && finalQuizPct != null
            ? `\n  Final Quiz: ${finalQuizPct}% (${hire.finalQuizCorrect}/${hire.finalQuizTotal})`
            : '';
        const csLines = (d.customSteps || [])
          .filter(
            (s) => s.isQuiz && s.quizCorrect != null && s.quizTotal != null && parseFloat(s.quizTotal) > 0
          )
          .map((s) => {
            const p = Math.round((parseFloat(s.quizCorrect) / parseFloat(s.quizTotal)) * 100);
            return `\n  ${s.label}: ${p}% (${s.quizCorrect}/${s.quizTotal})`;
          })
          .join('');
        L.push(`Day ${td.day}${quizStr}${fqLine}${csLines}\n~ ${td.topics}\n`);
      });
    } // HOMEWORK (completed only)
    const hwEn = outlineDays.filter((td) => !td.review && (hire.days[td.id] || {}).hasHw !== false);
    const hwDone = hwEn.filter((td) => (hire.days[td.id] || {}).hwComplete);
    L.push(`\nHomework (${hwDone.length}/${hwEn.length} Completed)`);
    if (hwDone.length === 0) {
      L.push('  No homework submitted yet.');
    } else {
      hwDone.forEach((td) => L.push(`Day ${td.day} Homework - Completed`));
    } // NEXT TRAINING DAY
    const nextDay = outlineDays.find((td) => !(hire.days[td.id] || {}).completed);
    if (nextDay) {
      L.push(`\nNext Training Day\nDay ${nextDay.day}\n~ ${nextDay.topics}`);
    }
    return L.join('\n');
  };
  const generateReportHtml = function (showSubject) {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: '2-digit',
    });
    const mu = '#444';
    const tx = '#111';
    const gr = '#166534';
    const rd = '#991b1b';
    const yl = '#713f12';
    const h = (tag, style, content) => `<${tag} style="${style}">${content}</${tag}>`;
    const div = (s, c) => h('div', s, c);
    const sp = (s, c) => h('span', s, c);
    const p = (s, c) => h('p', s, c);
    const base = 'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx + ';';
    const rows = []; // SUBJECT LINE SUGGESTION
    const todayFull = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
    if (showSubject !== false) {
      rows.push(
        div(
          'font-size:12px;color:#888;margin-bottom:8px;',
          'Subject: New Hire Progress Report: ' + hire.name + ' - ' + todayFull
        )
      );
    } // INTRO (standalone only)
    if (showSubject !== false) {
      rows.push(
        p(
          'font-size:14px;color:' + tx + ';margin-bottom:16px;',
          'Here is the progress report for ' +
            sp('font-weight:bold;', hire.name) +
            '. Please let me know if you have any questions.'
        )
      );
    } // HEADER
    rows.push(
      div(
        'margin-bottom:16px;',
        h('h2', 'margin:0 0 4px;font-size:18px;color:#222;', 'NEW HIRE PROGRESS REPORT') +
          div(
            'font-size:13px;color:' + mu + ';line-height:1.8;',
            sp('', 'Name: ') +
              sp('font-weight:bold;color:' + tx + ';', hire.name) +
              '<br/>' +
              (profileSupervisor
                ? sp('', 'Supervisor: ') + sp('font-weight:bold;', profileSupervisor) + '<br/>'
                : '') +
              (hire.discProfile
                ? sp('', 'DISC Profile: ') + sp('font-weight:bold;', hire.discProfile) + '<br/>'
                : '') +
              sp('', 'Start Date: ') +
              sp('font-weight:bold;', fmtShortDate(hire.startDate)) +
              '<br/>' +
              sp('', 'Current Phase: ') +
              sp('font-weight:bold;', phaseLabel(hire)) +
              '<br/>' +
              (hire.trainingDaysCompleteDate
                ? sp('', 'Training Days Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.trainingDaysCompleteDate)) +
                  '<br/>'
                : '') +
              (hire.mockCallsCompleteDate
                ? sp('', 'Mock Calls Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.mockCallsCompleteDate)) +
                  '<br/>'
                : '') +
              (hire.buddyCallsCompleteDate
                ? sp('', 'Buddy Calls Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.buddyCallsCompleteDate)) +
                  '<br/>'
                : '') +
              sp('', 'Generated: ') +
              sp('font-weight:bold;', today)
          )
      )
    ); // NEXT TRAINING DAY (only shown when days not complete)
    if (!hire.trainingDaysComplete) {
      const nextDay = outlineDays.find((td) => !(hire.days[td.id] || {}).completed);
      if (nextDay) {
        rows.push(
          div(
            'background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;padding:10px;',
            h('div', 'font-weight:bold;color:#1e40af;margin-bottom:4px;', '⏭️ Next Training Day') +
              div('font-size:14px;font-weight:bold;color:' + tx + ';', 'Day ' + nextDay.day) +
              div('font-size:12px;color:' + mu + ';margin-top:2px;', '~ ' + nextDay.topics)
          )
        );
      }
    }
    return rows.join('');
  };
  const quizNarrativeSectionHtml = () => {
    const mu = '#444';
    const tx = '#111';
    const gr = '#166534';
    const rd = '#991b1b';
    const yl = '#713f12';
    const h = (tag, style, content) => `<${tag} style="${style}">${content}</${tag}>`;
    const div = (s, c) => h('div', s, c);
    const sp = (s, c) => h('span', s, c);
    const rows = []; // QUIZ PERFORMANCE
    const allPcts = Object.values(hire.days)
      .map((d) => dayQuizPct(d))
      .filter((s) => s != null);
    if (allPcts.length > 0 || finalQuizPct != null) {
      const qpLines = [];
      if (allPcts.length > 0) {
        const avg = Math.round(allPcts.reduce((a, b) => a + b, 0) / allPcts.length);
        const hiPct = Math.max(...allPcts);
        const loPct = Math.min(...allPcts);
        const hiDay = outlineDays.find((td) => dayQuizPct(hire.days[td.id]) === hiPct);
        const loDay = outlineDays.find((td) => dayQuizPct(hire.days[td.id]) === loPct);
        qpLines.push(
          div(
            '',
            '' +
              sp('color:' + mu + ';', "Agent's Average Quiz Score: ") +
              sp('font-weight:bold;font-size:15px;', avg + '%')
          )
        );
        qpLines.push(
          div(
            '',
            '' +
              sp('color:' + mu + ';', "Agent's Highest Quiz Score: ") +
              sp('font-weight:bold;color:' + gr + ';font-size:15px;', hiPct + '%') +
              (hiDay
                ? ' ' +
                  sp('color:' + mu + ';font-size:12px;', '(Day ' + hiDay.day + ' — ' + hiDay.topics + ')')
                : '')
          )
        );
        qpLines.push(
          div(
            '',
            '' +
              sp('color:' + mu + ';', "Agent's Lowest Quiz Score:  ") +
              sp('font-weight:bold;color:' + rd + ';font-size:15px;', loPct + '%') +
              (loDay
                ? ' ' +
                  sp('color:' + mu + ';font-size:12px;', '(Day ' + loDay.day + ' — ' + loDay.topics + ')')
                : '')
          )
        );
      }
      if (finalQuizPct != null)
        qpLines.push(
          div(
            'margin-top:4px;',
            '' +
              sp('color:' + mu + ';', '🏁 Final Quiz Score: ') +
              sp(
                'font-weight:bold;font-size:15px;color:' +
                  (finalQuizPct >= 90 ? gr : finalQuizPct >= 75 ? yl : rd) +
                  ';',
                finalQuizPct + '%'
              ) +
              sp(
                'color:' + mu + ';font-size:12px;margin-left:6px;',
                '(' + hire.finalQuizCorrect + '/' + hire.finalQuizTotal + ')'
              )
          )
        );
      rows.push(
        div(
          'margin-bottom:16px;border-left:4px solid #3b82f6;padding-left:12px;',
          h('h3', 'margin:0 0 8px;font-size:15px;color:#1e40af;', '📊 Quiz Performance (per-day)') +
            div('line-height:2;font-size:13px;', qpLines.join(''))
        )
      );
    } // DOING WELL / AREAS OF IMPROVEMENT
    if (hire.doingWell || hire.areasOfImprovement) {
      const cols = [];
      if (hire.doingWell)
        cols.push(
          div(
            'flex:1;min-width:200px;background:#f0fdf4;border:1px solid #86efac;border-radius:6px;padding:10px;',
            h(
              'div',
              'font-weight:bold;color:' + gr + ';margin-bottom:4px;',
              '✅ Training Days - What the Agent is Doing Well'
            ) + div('font-size:13px;color:' + tx + ';white-space:pre-wrap;', hire.doingWell)
          )
        );
      if (hire.areasOfImprovement)
        cols.push(
          div(
            'flex:1;min-width:200px;background:#fefce8;border:1px solid #fde047;border-radius:6px;padding:10px;',
            h(
              'div',
              'font-weight:bold;color:' + yl + ';margin-bottom:4px;',
              '⚠️ Training Days - Areas of Improvement'
            ) + div('font-size:13px;color:' + tx + ';white-space:pre-wrap;', hire.areasOfImprovement)
          )
        );
      rows.push(div('display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;', cols.join('')));
    }
    return rows.join('');
  };
  const daysSectionHtml = (includeNotes = false) => {
    const mu = '#444';
    const tx = '#111';
    const gr = '#166534';
    const rd = '#991b1b';
    const yl = '#713f12';
    const h = (tag, style, content) => `<${tag} style="${style}">${content}</${tag}>`;
    const div = (s, c) => h('div', s, c);
    const p = (s, c) => h('p', s, c);
    const sp = (s, c) => h('span', s, c);
    const rows = []; // TRAINING DAYS COMPLETED
    const completedDays = outlineDays.filter((td) => hire.days[td.id] && hire.days[td.id].completed);
    rows.push(
      h(
        'h3',
        'margin:0 0 8px;font-size:15px;color:#222;',
        `📋 Training Days Completed (${daysComp}/${totalDays} = ${daysPct}%)`
      )
    );
    if (completedDays.length === 0) {
      rows.push(p('color:' + mu + ';font-size:13px;', 'No days completed yet.'));
    } else {
      const dayRows = completedDays.map((td) => {
        const d = hire.days[td.id];
        const qpct = dayQuizPct(d);
        const badge = quizBadge(qpct, td.id);
        const badgeCol = badge
          ? { color: badge.label.includes('Above') ? gr : badge.label.includes('Below') ? rd : yl }
          : { color: mu };
        const badgeHtml = badge
          ? sp(
              'font-weight:bold;color:' + badgeCol.color + ';font-size:12px;margin-left:8px;',
              badge.label.replace('▲ ', '').replace('▼ ', '').replace('= ', '') + ' Score'
            )
          : '';
        const quizHtml =
          qpct != null
            ? sp('font-weight:bold;', ` | Quiz: ${qpct}% (${d.quizCorrect}/${d.quizTotal})`) + badgeHtml
            : isNoQuizDay(td, d, qpct)
              ? sp('font-weight:bold;color:' + mu + ';', ' | No Quiz')
              : '';
        const fqHtml =
          td.finalQuiz && finalQuizPct != null
            ? div(
                'font-size:12px;color:' + mu + ';margin-top:3px;',
                '🏁 Final Quiz: ' +
                  sp(
                    'font-weight:bold;color:' +
                      (finalQuizPct >= 90 ? gr : finalQuizPct >= 75 ? yl : rd) +
                      ';',
                    finalQuizPct + '%'
                  ) +
                  sp('color:' + mu + ';', ' (' + hire.finalQuizCorrect + '/' + hire.finalQuizTotal + ')')
              )
            : '';
        const csHtml = (d.customSteps || [])
          .filter(
            (s) => s.isQuiz && s.quizCorrect != null && s.quizTotal != null && parseFloat(s.quizTotal) > 0
          )
          .map((s) => {
            const p2 = Math.round((parseFloat(s.quizCorrect) / parseFloat(s.quizTotal)) * 100);
            return div(
              'font-size:12px;color:' + mu + ';margin-top:3px;',
              sp('', '📝 ' + s.label + ': ') +
                sp('font-weight:bold;color:' + (p2 >= 90 ? gr : p2 >= 75 ? yl : rd) + ';', p2 + '%') +
                sp('color:' + mu + ';', ' (' + s.quizCorrect + '/' + s.quizTotal + ')')
            );
          })
          .join('');
        const notesHtml =
          includeNotes && d.notes && d.notes.trim()
            ? div('font-size:12px;color:' + mu + ';margin-top:3px;', '📝 Notes: ' + d.notes.trim())
            : '';
        return div(
          'margin-bottom:10px;padding:8px 10px;background:#f8f9fa;border-radius:4px;border-left:3px solid #cbd5e1;',
          div('font-size:14px;font-weight:bold;color:' + tx + ';', 'Day ' + td.day + quizHtml) +
            div('font-size:12px;color:' + mu + ';margin-top:2px;', '~ ' + td.topics) +
            fqHtml +
            csHtml +
            notesHtml
        );
      });
      rows.push(div('margin-bottom:16px;', dayRows.join('')));
    } // HOMEWORK
    const hwEn = outlineDays.filter((td) => !td.review && (hire.days[td.id] || {}).hasHw !== false);
    const hwDone = hwEn.filter((td) => (hire.days[td.id] || {}).hwComplete);
    rows.push(
      h(
        'h3',
        'margin:0 0 8px;font-size:15px;color:#222;',
        `📎 Homework (${hwDone.length}/${hwEn.length} Completed)`
      )
    );
    if (hwDone.length === 0) {
      rows.push(p('color:' + mu + ';font-size:13px;', 'No homework submitted yet.'));
    } else {
      rows.push(
        div(
          'margin-bottom:16px;',
          hwDone
            .map((td) =>
              div(
                'font-size:13px;color:' + gr + ';line-height:1.8;',
                '✅ Day ' + td.day + ' Homework — Completed'
              )
            )
            .join('')
        )
      );
    }
    return rows.join('');
  };
  const copyReport = () => {
    const comp = daysComp;
    const mockLen = mockCallsDoneCount(hire);
    const buddyLen = (hire.buddyCalls || []).length;
    const hasMock = hire.trainingDaysComplete || comp >= totalDays || mockLen > 0;
    const hasBuddy = hire.mockCallsComplete || buddyLen > 0;
    const hasEval = hire.buddyCallsComplete && hire.trainingEval;
    const base = 'font-family:Calibri,Arial,sans-serif;font-size:14px;color:#111;';
    var inner = generateReportHtml();
    if (hasEval) inner += evalSectionHtml();
    if (hasBuddy) inner += buddySectionHtml();
    if (hasMock) inner += mockSectionHtml();
    inner += quizNarrativeSectionHtml();
    inner += daysSectionHtml();
    const full = '<div style="' + base + '">' + inner + '</div>';
    copyClipboardReport(full)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
  };

  // ── Staged report helpers ─────────────────────────────────────────────────
  const mu2 = '#444';
  const tx2 = '#111';
  const gr2 = '#166534';
  const rd2 = '#991b1b';
  const yl2 = '#713f12';
  const bl2 = '#1e40af';
  const hTag = (tag, style, content) => `<${tag} style="${style}">${content}</${tag}>`;
  const dv = (s, c) => hTag('div', s, c);
  const sp2 = (s, c) => hTag('span', s, c);
  const perfDot = (v) => (v === 'great' ? '🟡' : v === 'good' ? '🟢' : '🔴');
  const indDot = (v) => (v === 'exceeding' ? '🟢' : v === 'independent' ? '🟠' : '🔴');
  const confDot = (v) => (v === 'confident' ? '🟢' : v === 'developing' ? '🟠' : '🔴'); // Wintouch-optional helpers: a call is "optional-ticket" when its scenario has wintouchOptional ticked.
  const wtYes = (v) => (typeof v === 'string' && v.trim().toLowerCase() === 'yes') || v === true;
  const wtOptional = (c) => {
    const sc = scenarioByNum[c.scenarioNum];
    return !!(sc && sc.wintouchOptional);
  }; // True when the Wintouch ticket should be ignored for this call (optional scenario, no ticket logged).
  const wtExempt = (c) => wtOptional(c) && !wtYes(c.loggedWintouch);
  const mockSectionHtml = () => {
    const calls = mockCallsGraded(hire); // graded calls only — pending / ungraded slots are ignored
    const goal = hire.mockCallsGoal || 15;
    const rows = [];
    rows.push(
      hTag(
        'h3',
        'margin:16px 0 8px;font-size:15px;color:#222;border-top:2px solid #e2e8f0;padding-top:12px;',
        `📞 Mock Calls (${calls.length}/${goal})`
      )
    );
    if (calls.length === 0) {
      rows.push(dv('color:' + mu2 + ';font-size:13px;margin-bottom:12px;', 'No mock calls logged yet.'));
      return rows.join('');
    } // Resolution rate
    const resolved = calls.filter((c) => c.resolved).length;
    const resPct = Math.round((resolved / calls.length) * 100); // Checklist compliance
    const ckKeys = [
      ['askedCompanyName', 'Asked company name'],
      ['askedMyName', 'Asked caller name'],
      ['askedPanelType', 'Asked panel type'],
      ['pulledPanelProgramming', 'Pulled panel programming'],
      ['loggedWintouch', 'Logged HubSpot ticket'],
    ];
    const ckStats = ckKeys
      .map(([k, l]) => {
        const yes = calls.filter((c) => wtYes(c[k])).length;
        const den = k === 'loggedWintouch' ? calls.filter((c) => !wtExempt(c)).length : calls.length;
        const pct = den ? Math.round((yes / den) * 100) : null;
        return { k, l, yes, pct };
      })
      .filter((x) => x.pct !== null); // Trend dots
    const dots = calls.map((c) => perfDot(c.overallPerformance)).join(' ');
    rows.push(
      dv(
        'margin-bottom:12px;',
        dv(
          'display:flex;gap:16px;flex-wrap:wrap;margin-bottom:8px;',
          dv(
            'font-size:13px;color:' + mu2 + ';',
            'Resolution rate: ' +
              sp2(
                'font-weight:bold;color:' + (resPct >= 80 ? gr2 : resPct >= 60 ? yl2 : rd2) + ';',
                resPct + '%'
              )
          ) + dv('font-size:13px;color:' + mu2 + ';', 'Performance trend: ' + dots)
        ) +
          hTag('h4', 'margin:8px 0 4px;font-size:13px;color:#333;', 'Checklist Compliance') +
          ckStats
            .map(({ l, pct }) =>
              dv(
                'font-size:13px;color:' + (pct >= 80 ? gr2 : pct >= 60 ? yl2 : rd2) + ';line-height:1.8;',
                (pct >= 80 ? '✅ ' : '⚠️ ') + l + ': ' + pct + '%' + (pct < 80 ? ' — below 80%' : '')
              )
            )
            .join('')
      )
    );
    if (hire.mockDoingWell || hire.mockAreasOfImprovement) {
      var mcols = [];
      if (hire.mockDoingWell) {
        var dwItems = hire.mockDoingWell.split('\n\n').filter(function (l) {
          return l.trim();
        });
        var dwList =
          dwItems.length > 1
            ? hTag(
                'ul',
                'margin:4px 0 0;padding-left:18px;font-size:13px;color:' + tx2 + ';line-height:1.8;',
                dwItems
                  .map(function (l) {
                    return hTag('li', '', l.trim());
                  })
                  .join('')
              )
            : dv('font-size:13px;color:' + tx2 + ';white-space:pre-wrap;', hire.mockDoingWell);
        mcols.push(
          dv(
            'flex:1;min-width:200px;background:#f0fdf4;border:1px solid #86efac;border-radius:6px;padding:10px;',
            hTag(
              'div',
              'font-weight:bold;color:' + gr2 + ';margin-bottom:4px;',
              '✅ Mock Calls - Doing Well'
            ) + dwList
          )
        );
      }
      if (hire.mockAreasOfImprovement) {
        var aiItems = hire.mockAreasOfImprovement.split('\n\n').filter(function (l) {
          return l.trim();
        });
        var aiList =
          aiItems.length > 1
            ? hTag(
                'ul',
                'margin:4px 0 0;padding-left:18px;font-size:13px;color:' + tx2 + ';line-height:1.8;',
                aiItems
                  .map(function (l) {
                    return hTag('li', '', l.trim());
                  })
                  .join('')
              )
            : dv('font-size:13px;color:' + tx2 + ';white-space:pre-wrap;', hire.mockAreasOfImprovement);
        mcols.push(
          dv(
            'flex:1;min-width:200px;background:#fefce8;border:1px solid #fde047;border-radius:6px;padding:10px;',
            hTag(
              'div',
              'font-weight:bold;color:' + yl2 + ';margin-bottom:4px;',
              '⚠️ Mock Calls - Areas to Develop'
            ) + aiList
          )
        );
      }
      rows.push(dv('display:flex;gap:12px;flex-wrap:wrap;margin:8px 0 12px;', mcols.join('')));
    }
    rows.push(hTag('h4', 'margin:8px 0 6px;font-size:13px;color:#333;', 'Call Log'));
    calls.forEach((c, i) => {
      const col = c.overallPerformance === 'great' ? yl2 : c.overallPerformance === 'good' ? gr2 : rd2;
      rows.push(
        dv(
          'margin-bottom:10px;padding:8px 10px;background:#f8f9fa;border-radius:4px;border-left:3px solid ' +
            (c.overallPerformance === 'great'
              ? '#eab308'
              : c.overallPerformance === 'good'
                ? '#22c55e'
                : '#ef4444') +
            ';',
          dv(
            'font-size:13px;font-weight:bold;color:' + tx2 + ';',
            'Call #' +
              (c.callNum || i + 1) +
              (c.date ? ' — ' + c.date : '') +
              ' ' +
              perfDot(c.overallPerformance) +
              sp2(
                'font-weight:normal;font-size:12px;color:' + mu2 + ';margin-left:8px;',
                (c.resolved ? '✅ Resolved' : '❌ Not Resolved') +
                  (c.wintouchCaseNum ? ' · Case# ' + c.wintouchCaseNum : '')
              )
          ) +
            dv(
              'font-size:11px;color:' + mu2 + ';margin-top:3px;',
              (c.wintouchQuality && !wtExempt(c)
                ? sp2(
                    'color:' +
                      (c.wintouchQuality === 'great'
                        ? '#eab308'
                        : c.wintouchQuality === 'good'
                          ? '#166534'
                          : '#991b1b') +
                      ';',
                    ticketName(c) +
                      ': ' +
                      (c.wintouchQuality === 'great'
                        ? 'Great Work'
                        : c.wintouchQuality === 'good'
                          ? 'Good Work'
                          : 'Needs Work')
                  )
                : '') +
                (c.wintouchQuality && !wtExempt(c) && c.overallPerformance ? ' · ' : '') +
                (c.overallPerformance
                  ? sp2(
                      'color:' +
                        (c.overallPerformance === 'great'
                          ? '#eab308'
                          : c.overallPerformance === 'good'
                            ? '#166534'
                            : '#991b1b') +
                        ';',
                      'Grade: ' +
                        (c.overallPerformance === 'great'
                          ? 'Great Work'
                          : c.overallPerformance === 'good'
                            ? 'Good Work'
                            : 'Needs Work')
                    )
                  : '')
            ) +
            (c.whatWentWell
              ? dv('font-size:12px;color:' + gr2 + ';margin-top:4px;', '👍 Doing Well: ' + c.whatWentWell)
              : '') +
            (c.whatToImprove
              ? dv(
                  'font-size:12px;color:' + yl2 + ';margin-top:2px;',
                  '⚠️ Areas to Develop: ' + c.whatToImprove
                )
              : '') +
            (c.wintouchNotesFeedback
              ? dv(
                  'font-size:12px;color:' + bl2 + ';margin-top:2px;',
                  '📋 ' + ticketName(c) + ' Notes: ' + c.wintouchNotesFeedback
                )
              : '')
        )
      );
    });
    return rows.join('');
  };
  const buddySectionHtml = () => {
    const calls = hire.buddyCalls || [];
    const goal = hire.buddyCallsGoal || 25;
    const rows = [];
    rows.push(
      hTag(
        'h3',
        'margin:16px 0 8px;font-size:15px;color:#222;border-top:2px solid #e2e8f0;padding-top:12px;',
        `🤝 Buddy Calls (${calls.length}/${goal})`
      )
    ); // Doing Well / Areas to Develop boxes, same layout as the mock calls section (blank-line separated entries become bullets).
    const noteBox = (text, title, boxStyle, titleColor) => {
      const items = text.split(/\r?\n\s*\r?\n/).filter((l) => l.trim());
      const body =
        items.length > 1
          ? hTag(
              'ul',
              'margin:4px 0 0;padding-left:18px;font-size:13px;color:' + tx2 + ';line-height:1.8;',
              items.map((l) => hTag('li', '', l.trim())).join('')
            )
          : dv('font-size:13px;color:' + tx2 + ';white-space:pre-wrap;', text);
      return dv(
        'flex:1;min-width:200px;' + boxStyle + 'border-radius:6px;padding:10px;',
        hTag('div', 'font-weight:bold;color:' + titleColor + ';margin-bottom:4px;', title) + body
      );
    };
    const bcols = [];
    if ((hire.buddyDoingWell || '').trim())
      bcols.push(
        noteBox(
          hire.buddyDoingWell,
          '✅ Buddy Calls - Doing Well',
          'background:#f0fdf4;border:1px solid #86efac;',
          gr2
        )
      );
    if ((hire.buddyAreasOfImprovement || '').trim())
      bcols.push(
        noteBox(
          hire.buddyAreasOfImprovement,
          '⚠️ Buddy Calls - Areas to Develop',
          'background:#fefce8;border:1px solid #fde047;',
          yl2
        )
      );
    const buddyNotesHtml = bcols.length
      ? dv('display:flex;gap:12px;flex-wrap:wrap;margin:8px 0 12px;', bcols.join(''))
      : '';
    if (calls.length === 0) {
      rows.push(dv('color:' + mu2 + ';font-size:13px;margin-bottom:12px;', 'No buddy calls logged yet.'));
      rows.push(buddyNotesHtml);
      return rows.join('');
    }
    const withInd = calls.filter((c) => c.independence);
    const withConf = calls.filter((c) => c.confidence);
    const indDots = withInd.map((c) => indDot(c.independence)).join(' ');
    const confDots = withConf.map((c) => confDot(c.confidence)).join(' ');
    const ckBKeys = [
      ['greetedCorrectly', 'Greeted caller correctly'],
      ['confirmedIssue', 'Confirmed the problem statement with the caller'],
      ['identifiedIssue', 'Identified the issue'],
      ['pulledProgramming', 'Pulled panel programming'],
      ['loggedWintouch', 'Logged HubSpot ticket'],
      ['askedForHelpApprop', 'Asked for help appropriately'],
    ]; // Schema-aware: checklist and Independence/Confidence belong to the older (V1) form; V2 calls have their own three ratings.
    const bsm = summarizeBuddyObserver(calls);
    const v2c = calls.filter((c) => c.schemaVersion === 'v2');
    const dimDot = (v) => (v === 3 ? '🟢' : v === 2 ? '🟠' : '🔴');
    const dimTrend = (f) =>
      v2c
        .filter((c) => c[f] === 1 || c[f] === 2 || c[f] === 3)
        .map((c) => dimDot(c[f]))
        .join(' ');
    const navTr = dimTrend('problemNavigation'),
      etqTr = dimTrend('callEtiquette'),
      delTr = dimTrend('confidenceInDelivery');
    const ckBStats = ckBKeys
      .map(([k, l]) => ({ l, pct: bsm.v1.ck[k] ? bsm.v1.ck[k].pct : null }))
      .filter((x) => x.pct !== null);
    const v3c = calls.filter((c) => c.schemaVersion === 'v3');
    const v3Tr = v3c
      .map((c) => {
        const st = brScore(c).status;
        return st === 'pass' ? '\uD83D\uDFE2' : st === 'fail' ? '\uD83D\uDD34' : '\u26AA';
      })
      .join(' ');
    const v3Miss = Object.keys(bsm.v3.missed)
      .map((k) => k + ' (' + bsm.v3.missed[k] + ')')
      .join(', ');
    rows.push(
      dv(
        'margin-bottom:12px;',
        (v3Tr
          ? dv(
              'font-size:13px;color:' + mu2 + ';margin-bottom:4px;',
              'Rubric results: ' +
                v3Tr +
                ' \u2014 ' +
                bsm.v3.pass +
                ' passed, ' +
                bsm.v3.fail +
                ' failed, ' +
                bsm.v3.incomplete +
                ' incomplete'
            ) +
            v3c
              .map((c) =>
                dv(
                  'font-size:12px;color:' + mu2 + ';',
                  'Call #' +
                    (calls.indexOf(c) + 1) +
                    ': ' +
                    brResultText(c) +
                    (brHelpFlag(c) ? ' \u00b7 ' + brHelpFlag(c) : '')
                )
              )
              .join('') +
            (v3Miss
              ? dv('font-size:13px;color:' + mu2 + ';margin:4px 0 8px;', 'Missed or partial: ' + v3Miss)
              : '')
          : '') +
          (navTr
            ? dv(
                'font-size:13px;color:' + mu2 + ';margin-bottom:4px;',
                'Problem Navigation trend: ' + navTr
              )
            : '') +
          (etqTr
            ? dv('font-size:13px;color:' + mu2 + ';margin-bottom:4px;', 'Call Etiquette trend: ' + etqTr)
            : '') +
          (delTr
            ? dv(
                'font-size:13px;color:' + mu2 + ';margin-bottom:8px;',
                'Confidence in Delivery trend: ' + delTr
              )
            : '') +
          (indDots
            ? dv('font-size:13px;color:' + mu2 + ';margin-bottom:4px;', 'Independence trend: ' + indDots)
            : '') +
          (confDots
            ? dv('font-size:13px;color:' + mu2 + ';margin-bottom:8px;', 'Confidence trend:  ' + confDots)
            : '') +
          (bsm.v1.count > 0 && ckBStats.length > 0
            ? hTag(
                'h4',
                'margin:8px 0 4px;font-size:13px;color:#333;',
                'Checklist Compliance' +
                  (bsm.v2.count > 0
                    ? ' (older form, ' + bsm.v1.count + ' call' + (bsm.v1.count !== 1 ? 's' : '') + ')'
                    : '')
              ) +
              ckBStats
                .map(({ l, pct }) =>
                  dv(
                    'font-size:13px;color:' +
                      (pct >= 80 ? gr2 : pct >= 60 ? yl2 : rd2) +
                      ';line-height:1.8;',
                    (pct >= 80 ? '✅ ' : '⚠️ ') + l + ': ' + pct + '%' + (pct < 80 ? ' — below 80%' : '')
                  )
                )
                .join('')
            : '')
      )
    );
    rows.push(buddyNotesHtml);
    const withNotes = calls.filter((c) => c.agentNotes || c.traineeNotes || c.keepBehavior || c.coachNext);
    if (withNotes.length > 0) {
      rows.push(hTag('h4', 'margin:8px 0 6px;font-size:13px;color:#333;', 'Observer Notes'));
      withNotes.forEach((c, i) => {
        rows.push(
          dv(
            'margin-bottom:8px;padding:7px 10px;background:#f8f9fa;border-radius:4px;border-left:3px solid #a855f7;',
            dv(
              'font-size:12px;font-weight:bold;color:' + tx2 + ';margin-bottom:3px;',
              'Call #' +
                (calls.indexOf(c) + 1) +
                (c.date ? ' — ' + c.date : '') +
                (c.observerName ? ' · ' + c.observerName : '')
            ) +
              (c.agentNotes ? dv('font-size:12px;color:' + gr2 + ';', '👁 ' + c.agentNotes) : '') +
              (c.keepBehavior ? dv('font-size:12px;color:' + tx2 + ';', 'Keep: ' + c.keepBehavior) : '') +
              (c.coachNext ? dv('font-size:12px;color:' + tx2 + ';', 'Improve: ' + c.coachNext) : '') +
              (c.traineeNotes
                ? dv('font-size:12px;color:#5b21b6;margin-top:2px;', '🔄 ' + c.traineeNotes)
                : '')
          )
        );
      });
    }
    return rows.join('');
  };
  const evalSectionHtml = () => {
    const ev = hire.trainingEval;
    if (!ev) return '';
    const rows = [];
    rows.push(
      hTag(
        'h3',
        'margin:16px 0 8px;font-size:15px;color:#222;border-top:2px solid #e2e8f0;padding-top:12px;',
        '📝 Training Evaluation'
      )
    );
    if (ev.signedOff)
      rows.push(
        dv(
          'background:#f0fdf4;border:1px solid #86efac;border-radius:6px;padding:8px 12px;margin-bottom:10px;font-weight:bold;color:' +
            gr2 +
            ';',
          '✅ TRAINING COMPLETE — Signed off ' + fmtShortDate(ev.signedOffDate)
        )
      );
    const renderCats = (title, group) => {
      const cats = ev[group] || {};
      const entries = Object.entries(cats);
      if (!entries.some(([, v]) => v.rating)) return '';
      const catLabels = {
        honestyIntegrity: 'Honesty and integrity',
        innovationInitiative: 'Innovation and initiative',
        responsiveness: 'Responsiveness',
        kindness: 'Kindness',
        fun: 'Fun!',
        profit: 'Profit',
        teamworkDmp: 'Teamwork',
        generosity: 'Generosity',
        appearance: 'Appearance',
        resolutionMindset: 'Resolution mindset',
        phoneEtiquette: 'Phone etiquette',
        attitude: 'Attitude',
        initiative: 'Initiative',
        documentingCalls: 'Documenting calls',
        responseToCoaching: 'Response to coaching',
        attendance: 'Attendance',
        teamworkTswp: 'Teamwork',
      };
      const catRows = entries
        .filter(([, v]) => v.rating)
        .map(([k, v]) => {
          const col = v.rating === 'great' ? gr2 : v.rating === 'good' ? yl2 : rd2;
          const icon = v.rating === 'great' ? '⭐' : v.rating === 'good' ? '👍' : '⚠️';
          return dv(
            'font-size:13px;line-height:1.8;color:' + col + ';',
            icon +
              ' ' +
              (catLabels[k] || k) +
              ': ' +
              sp2(
                'font-weight:bold;',
                v.rating === 'great' ? 'Great Work' : v.rating === 'good' ? 'Good Work' : 'Needs Work'
              ) +
              (v.notes ? sp2('font-weight:normal;color:' + mu2 + ';font-size:12px;', ' — ' + v.notes) : '')
          );
        })
        .join('');
      return (
        hTag('h4', 'margin:8px 0 4px;font-size:13px;color:#333;', title) +
        dv('margin-bottom:10px;', catRows)
      );
    };
    rows.push(renderCats('DMP Values', 'dmpValues'));
    rows.push(renderCats('Tech Support Word Pictures', 'tswp'));
    return rows.join('');
  };
  const [copiedMock, setCopiedMock] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [copiedBuddyFeedback, setCopiedBuddyFeedback] = useState(false);
  const [copiedBuddy, setCopiedBuddy] = useState(false);
  const [copiedEval, setCopiedEval] = useState(false);
  const [copiedEvalFeedback, setCopiedEvalFeedback] = useState(false);
  const [copiedDaysProgress, setCopiedDaysProgress] = useState(false);
  const [copiedDaysReport, setCopiedDaysReport] = useState(false);
  const [copiedEvalSupEmail, setCopiedEvalSupEmail] = useState(false);
  const [copiedEvalAgentEmail, setCopiedEvalAgentEmail] = useState(false);
  const [supEmailSent, setSupEmailSent] = useState(false);
  const [agentEmailSent, setAgentEmailSent] = useState(false);
  const [showReadinessWhy, setShowReadinessWhy] = useState(false);
  const [phaseNarrativesExpanded, setPhaseNarrativesExpanded] = useState(false);
  const [copiedSupEmail, setCopiedSupEmail] = useState(false);
  const [copiedAgentEmail, setCopiedAgentEmail] = useState(false);
  const [copiedMockSupEmail, setCopiedMockSupEmail] = useState(false);
  const [copiedMockAgentEmail, setCopiedMockAgentEmail] = useState(false);
  const [copiedBuddySupEmail, setCopiedBuddySupEmail] = useState(false);
  const [copiedBuddyAgentEmail, setCopiedBuddyAgentEmail] = useState(false);
  const fmtMockStartDate = (ds, long) => {
    if (!ds) return '[mock call start date]';
    const d = new Date(ds + 'T12:00:00');
    if (long)
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'numeric',
        day: 'numeric',
        year: '2-digit',
      });
    return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
  };
  const quizTier = (pct) => (pct >= 95 ? 'an outstanding' : pct >= 85 ? 'a great' : 'a solid'); // Standardized subject lines + copy-subject mechanism shared by the Progress, Mock,
  // Buddy, and Eval supervisor/agent email pairs. Same subject text is used for both the
  // agent and supervisor version of a given stage. Supervisor emails copy as rich HTML,
  // so this also gives them an easy plain-text subject to grab on its own, matching what
  // agent emails (plain text, subject as line 1) already provide.
  const subjectDays = hire.name + ' \u2014 Training Progress and Next Steps';
  const subjectMock = hire.name + ' \u2014 Mock Calls Complete and Next Steps';
  const subjectBuddy = hire.name + ' \u2014 Buddy Calls Complete \u2014 Final Evaluation Next';
  const subjectEval = hire.name + ' \u2014 Training Complete, Ready for Solo Calls';
  const [copiedSubjectStage, setCopiedSubjectStage] = useState(null);
  const copySubject = (stage, subjectText) => {
    navigator.clipboard
      .writeText('Subject: ' + subjectText)
      .then(() => {
        setCopiedSubjectStage(stage);
        setTimeout(() => setCopiedSubjectStage(null), 2500);
      })
      .catch(() => {});
  };
  const generateSupEmailHtml = () => {
    const supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    const fqPct = finalQuizPct != null ? finalQuizPct : 0;
    const msd = fmtMockStartDate(hire.mockCallStartDate, false);
    const tx2 = '#111';
    const mu2 = '#555';
    const gr2 = '#166534';
    const h = (tag, st, c) => `<${tag} style="${st}">${c}</${tag}>`;
    const dv = (s, c) => h('div', s, c);
    const p = (s, c) => h('p', s, c);
    return dv(
      'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx2 + ';max-width:700px;',
      dv('font-size:12px;color:#888;margin-bottom:8px;', 'Subject: ' + subjectDays) +
        p('margin:0 0 12px;', supFirst + ',') +
        p(
          'margin:0 0 12px;',
          h('b', '', hire.name) +
            ' has completed their initial ' +
            totalDays +
            ' days of training and the final quiz with a passing score of ' +
            h('b', '', fqPct + '%') +
            '.'
        ) +
        p(
          'margin:0 0 12px;',
          'At this point, I would suggest you have a one-on-one with them to discuss how things are going, ask for their feedback on training, and start building their pathway for the next few months.'
        ) +
        h('div', 'margin:0 0 8px;font-weight:bold;', 'Next Steps') +
        h(
          'ul',
          'margin:0 0 12px;padding-left:20px;line-height:2;',
          h('li', '', 'Plan to start Mock Calls on ' + h('b', '', msd) + '.') +
            h(
              'li',
              '',
              'Needs to get all of their product on their board and ready for mock calls next week (Panels on DA / VK / Remote Link)'
            ) +
            h(
              'li',
              '',
              'When they are not on Mock Calls, they need to sit with people in the department and begin taking notes for them while they talk to the caller.'
            ) +
            h(
              'li',
              '',
              'After Mock Calls, I will update you on the progress and give the approval to start pulling calls with someone listening to them.'
            ) +
            h(
              'li',
              '',
              'When they show proficiency in taking calls, etiquette, note taking, and using the tools, they will be ready to pull calls on their own.'
            )
        ) +
        p(
          'margin:0 0 12px;',
          'I will update you on ' +
            h('b', '', hire.name) +
            "'s Mock Calls as we progress. I will typically do between 6-10 Mock Calls (but can do more if needed) to gauge their call etiquette and skills before moving to the next steps of pulling calls with someone listening."
        ) +
        p('margin:0 0 16px;', "I have attached their quiz to this email for your review if you'd like.") +
        h('hr', 'border:none;border-top:1px solid #ddd;margin:16px 0;', '') +
        generateReportHtml(false) +
        daysSectionHtml()
    );
  };
  const generateAgentEmailText = () => {
    const agFirst = hire.name ? hire.name.split(' ')[0] : '[Agent]';
    const fqPct = finalQuizPct != null ? finalQuizPct : 0;
    const tier = quizTier(fqPct);
    const msd = fmtMockStartDate(hire.mockCallStartDate, true);
    const wellWrap = hire.doingWell
      ? 'You have shown several strong qualities that will serve you well in this role, including ' +
        hire.doingWell +
        ". Those are important strengths, and they reflect both your work ethic and your approach to learning. Keep up the good work, stay open to coaching, and continue building on the strengths you've already shown."
      : '';
    const improvWrap = hire.areasOfImprovement
      ? 'One area I want you to keep developing is ' +
        hire.areasOfImprovement +
        ". We will be able to see this more clearly as you begin mock calls, and I'll continue to give you feedback as we move forward."
      : '';
    const lines = [
      'Subject: ' + subjectDays,
      '',
      'Hi ' + agFirst + ',',
      '',
      "I wanted to take a moment to recognize the work you've done throughout training. You completed your initial " +
        totalDays +
        ' days of training and finished your final quiz with a passing score of ' +
        fqPct +
        '%, which is ' +
        tier +
        ' result.',
      '',
      "Overall, you've made strong progress, and I'm pleased with your approach to training." +
        (wellWrap ? ' ' + wellWrap : ''),
      '',
    ];
    if (improvWrap) lines.push(improvWrap, '');
    lines.push(
      'Your next step will be mock calls beginning ' +
        msd +
        '. Before that, please make sure all of your products are set up on your board and ready for the calls next week, including getting all your panels on Dealer Admin, Virtual Keypad, and Remote Link. When you are not on mock calls, you will be shadowing others in the department and taking notes while they work with callers. That will help you continue building familiarity, confidence, and call flow.',
      '',
      "As you progress through mock calls, I'll be watching for proficiency in etiquette, note taking, tool use, and how you handle troubleshooting in a live-style setting. Once you are showing consistency in those areas, you'll be ready for buddy calls with someone listening in, and eventually taking calls on your own.",
      '',
      'If you have any questions, please feel free to reach out.',
      '',
      'Thank you, have a wonderful and blessed day!',
      ''
    );
    return lines.join('\n');
  };
  const doCopy = (html, setCp) => {
    const base = 'font-family:Calibri,Arial,sans-serif;font-size:14px;color:#111;';
    const full = `<div style="${base}">${html}</div>`;
    copyClipboardReport(full)
      .then(() => {
        setCp(true);
        setTimeout(() => setCp(false), 2500);
      })
      .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
  };
  const generateMockCopyIntroHtml = () => {
    var todayFull = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
    var today = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: '2-digit',
    });
    var supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    var agFirst = hire.name ? hire.name.split(' ')[0] : hire.name;
    var tx = '#111';
    var mu = '#444';
    var gr = '#166534';
    var h = function (tag, style, content) {
      return '<' + tag + ' style="' + style + '">' + content + '</' + tag + '>';
    };
    var dv = function (s, c) {
      return h('div', s, c);
    };
    var sp = function (s, c) {
      return h('span', s, c);
    };
    var p = function (s, c) {
      return h('p', s, c);
    };
    var rows = []; // Subject line
    rows.push(
      dv(
        'font-size:12px;color:#888;margin-bottom:8px;',
        'Subject: New Hire Progress Report: ' + hire.name + ' - ' + todayFull
      )
    ); // Letter opener
    rows.push(p('margin:0 0 12px;font-size:14px;color:' + tx + ';', supFirst + ','));
    rows.push(
      p(
        'margin:0 0 8px;font-size:14px;color:' + tx + ';',
        'Here is the progress report for ' + sp('font-weight:bold;', hire.name) + '.'
      )
    );
    rows.push(
      p(
        'margin:0 0 16px;font-size:14px;color:' + tx + ';',
        'I would like to move ' +
          agFirst +
          ' into the next step of training where they begin to take real calls with an experienced agent listening to them.'
      )
    ); // My Conclusion
    rows.push(dv('font-weight:bold;font-size:14px;color:' + tx + ';margin-bottom:8px;', 'My Conclusion'));
    rows.push(
      h(
        'ul',
        'margin:0 0 20px;padding-left:28px;font-size:14px;color:' + tx + ';line-height:1.8;',
        h('li', 'margin-bottom:16px;', '&nbsp;') + h('li', 'margin-bottom:4px;', '&nbsp;')
      )
    ); // Buddy calls transition sentence
    rows.push(
      p(
        'margin:0 0 10px;font-size:14px;color:' + tx + ';',
        'Once on the buddy calls, I will have the agent sitting with ' +
          agFirst +
          ' do a very high-level evaluation of their calls checking for the following'
      )
    ); // Buddy call criteria
    rows.push(
      h(
        'ul',
        'margin:0 0 20px;padding-left:28px;font-size:14px;color:' + tx + ';',
        h(
          'li',
          'margin-bottom:10px;',
          h('b', '', 'Basic Checklist') +
            h(
              'ul',
              'margin:6px 0 0 0;padding-left:22px;line-height:2;',
              h('li', '', 'Did they greet the caller correctly') +
                h('li', '', 'Did they confirm the issue with the caller') +
                h('li', '', 'Did they identify the issue at the start of the call') +
                h('li', '', 'Did they pull the panel programming (if applicable)') +
                h('li', '', 'Did they log a HubSpot ticket') +
                h(
                  'li',
                  '',
                  'Did they ask for help when they needed it (or did they just keep trying to figure it out on their own)'
                )
            )
        ) +
          h(
            'li',
            'margin-bottom:10px;',
            h('b', '', 'Independence') +
              h(
                'ul',
                'margin:6px 0 0 0;padding-left:22px;line-height:2;',
                h(
                  'li',
                  '',
                  'Needed Guidance / Handled the call independently / Exceeded Expectations for handling the call on their own'
                )
              )
          ) +
          h(
            'li',
            'margin-bottom:10px;',
            h('b', '', 'Confidence') +
              ' - How is their confidence in their answers' +
              h(
                'ul',
                'margin:6px 0 0 0;padding-left:22px;line-height:2;',
                h('li', '', 'Low / Developing / Confident')
              )
          )
      )
    ); // Closing line
    rows.push(
      p(
        'margin:0 0 20px;font-size:14px;color:' + tx + ';',
        'I have included their progress report below, and please reach out with any questions.'
      )
    );
    rows.push(h('hr', 'border:none;border-top:1px solid #ddd;margin:0 0 16px;', '')); // Report header block
    rows.push(
      dv(
        'margin-bottom:16px;',
        h('h2', 'margin:0 0 4px;font-size:18px;color:#222;', 'NEW HIRE PROGRESS REPORT') +
          dv(
            'font-size:13px;color:' + mu + ';line-height:1.8;',
            sp('', 'Name: ') +
              sp('font-weight:bold;color:' + tx + ';', hire.name) +
              '<br/>' +
              (profileSupervisor
                ? sp('', 'Supervisor: ') + sp('font-weight:bold;', profileSupervisor) + '<br/>'
                : '') +
              (hire.discProfile
                ? sp('', 'DISC Profile: ') + sp('font-weight:bold;', hire.discProfile) + '<br/>'
                : '') +
              sp('', 'Start Date: ') +
              sp('font-weight:bold;', fmtShortDate(hire.startDate)) +
              '<br/>' +
              sp('', 'Current Phase: ') +
              sp('font-weight:bold;', phaseLabel(hire)) +
              '<br/>' +
              (hire.trainingDaysCompleteDate
                ? sp('', 'Training Days Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.trainingDaysCompleteDate)) +
                  '<br/>'
                : '') +
              (hire.mockCallsCompleteDate
                ? sp('', 'Mock Calls Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.mockCallsCompleteDate)) +
                  '<br/>'
                : '') +
              (hire.buddyCallsCompleteDate
                ? sp('', 'Buddy Calls Complete: ') +
                  sp('font-weight:bold;color:' + gr + ';', fmtShortDate(hire.buddyCallsCompleteDate)) +
                  '<br/>'
                : '') +
              sp('', 'Generated: ') +
              sp('font-weight:bold;', today)
          )
      )
    );
    return rows.join('');
  };
  const copyMockReport = () =>
    doCopy(
      generateMockCopyIntroHtml() + mockSectionHtml() + quizNarrativeSectionHtml() + daysSectionHtml(),
      setCopiedMock
    );
  const copyMockFeedback = () => {
    const agentName = 'the trainee';
    const supName = profileSupervisor || '';
    const supFirst = 'the supervisor';
    const supAgent = peerHires.find(function (a) {
      return a.name === supName;
    });
    var supDiscFull = supAgent ? (supAgent.discProfile || '').trim().toUpperCase() : '';
    var supDisc = supDiscFull ? supDiscFull.split('/')[0].trim() : '';
    const calls = mockCallsGraded(hire); // graded calls only — pending / ungraded slots are ignored
    if (!calls.length) {
      navigator.clipboard.writeText('No graded calls yet.').catch(function () {});
      setCopiedFeedback(true);
      setTimeout(function () {
        setCopiedFeedback(false);
      }, 2500);
      return;
    }
    const notes = calls
      .map(function (c, i) {
        var wtEx = wtExempt(c);
        var lines =
          'Call ' +
          (i + 1) +
          (wtEx
            ? ' [HubSpot ticket was optional on this call and none was logged - do not count or mention a missing ticket as a miss]'
            : '') +
          ':';
        if (c.whatWentWell && c.whatWentWell.trim()) lines += '\n  Went Well: ' + c.whatWentWell.trim();
        if (c.whatToImprove && c.whatToImprove.trim()) lines += '\n  To Improve: ' + c.whatToImprove.trim();
        if (c.wintouchNotesFeedback && c.wintouchNotesFeedback.trim())
          lines += '\n  HubSpot Feedback: ' + c.wintouchNotesFeedback.trim();
        if (!c.whatWentWell && !c.whatToImprove && !c.wintouchNotesFeedback) {
          lines +=
            '\n  Ratings only - ' +
            (wtEx ? '' : ticketName(c) + ': ' + qualLabel(c.wintouchQuality || 'good') + ' - ') +
            (c.resolved !== false ? 'Resolved' : 'Not Resolved') +
            ' - Overall: ' +
            qualLabel(c.overallPerformance || 'good');
        }
        return lines;
      })
      .join('\n\n');
    var discToneMap = {
      'D': 'Format as short, direct bullet points under each heading. No filler phrases. Lead with the behavior, follow with the impact. Keep each point to one sentence. High D readers want action signals, not narrative.',
      'I': 'Write as warm, specific narrative under each heading. Acknowledge momentum and positive patterns. Be encouraging but precise - avoid generic praise. High I readers respond to recognition and forward energy.',
      'S': 'Write as steady, supportive narrative under each heading. Frame development areas as natural next steps in their growth, not deficiencies. Avoid abrupt or blunt language. High S readers need psychological safety to hear critical feedback.',
      'C': 'Write as detailed, analytical prose under each heading. Reference specific patterns across calls, cite observable behaviors, and explain the reasoning behind each observation. High C readers want evidence and thoroughness, not summaries.',
    };
    var discTone = supDisc && discToneMap[supDisc] ? discToneMap[supDisc] : discToneMap['I'];
    var recipientCtx =
      'Write this in first person from my perspective as the trainer — I am observing and reporting on ' +
      agentName +
      '. Use third person for ' +
      agentName +
      ' (e.g. "She demonstrated..." or "He struggled with..."). Do not write as if ' +
      agentName +
      ' is the author. I am reporting to';
    if (supFirst) recipientCtx += ' ' + supFirst;
    recipientCtx += '.';
    var intro =
      'The following are raw observer notes from ' +
      calls.length +
      ' mock call' +
      (calls.length !== 1 ? 's' : '') +
      ' with ' +
      agentName +
      '. Each call has up to three note types: what went well, what to improve, and HubSpot documentation feedback.' +
      '\n\n' +
      'CRITICAL RULES - follow these exactly:' +
      '\n' +
      '1. MUTUAL EXCLUSIVITY: Every skill, behavior, or topic must appear in ONE section only. If the same topic could fit both Strengths and Areas of Development, place it in one and remove it from the other. Never repeat a concept in both sections, even with different wording.' +
      '\n' +
      '2. CONFLICT RESOLUTION: If a topic appears in both Went Well and To Improve notes across different calls, use the most recent calls as the definitive signal. Consistent recent improvement = Strength. Inconsistency or recent regression = Development Area. Make a clear judgment call - do not hedge by listing it in both.' +
      '\n' +
      '3. HUBSPOT NOTES: Parse these yourself. Fold positive HubSpot observations into Strengths. Fold improvement observations into Areas of Development. Apply the same mutual exclusivity rule.' +
      '\n' +
      '4. SPECIFICITY: Be specific about what the agent did or did not do. Avoid generic statements like "showed improvement" or "needs to work on communication." Name the behavior.' +
      '\n\n' +
      'Output format - use exactly these two labeled sections:' +
      '\n' +
      '  STRENGTHS' +
      '\n' +
      '  AREAS OF DEVELOPMENT' +
      '\n\n' +
      'Tone and format instructions: ' +
      discTone +
      '\n\n' +
      recipientCtx +
      ' Do not format it as an email.';
    var prompt = intro + '\n\n' + '---' + '\n\n' + notes;
    reviewFeedbackPrompt(prompt, () => {
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2500);
    });
  };
  const copyBuddyReport = () =>
    doCopy(
      generateReportHtml(false) + buddySectionHtml() + mockSectionHtml() + daysSectionHtml(),
      setCopiedBuddy
    );
  const copyBuddyFeedback = () => {
    const agentName = 'the trainee';
    const supName = profileSupervisor || '';
    const supFirst = 'the supervisor';
    const supAgent = peerHires.find(function (a) {
      return a.name === supName;
    });
    var supDiscFull = supAgent ? (supAgent.discProfile || '').trim().toUpperCase() : '';
    var supDisc = supDiscFull ? supDiscFull.split('/')[0].trim() : '';
    const calls = hire.buddyCalls || [];
    if (!calls.length) {
      navigator.clipboard.writeText('No buddy calls logged yet.').catch(function () {});
      setCopiedBuddyFeedback(true);
      setTimeout(function () {
        setCopiedBuddyFeedback(false);
      }, 2500);
      return;
    }
    var ckLabels = {
      greetedCorrectly: 'Greeted caller correctly',
      confirmedIssue: 'Confirmed problem statement with caller',
      identifiedIssue: 'Identified the issue',
      pulledProgramming: 'Pulled panel programming',
      loggedWintouch: 'Logged HubSpot ticket',
      askedForHelpApprop: 'Asked for help appropriately',
    };
    const notes = calls
      .map(function (c, i) {
        var lines = 'Call #' + (i + 1) + ':';
        if (c.schemaVersion === 'v3') {
          lines += '\n  ' + brLines(c).join('\n  ');
        } else if (c.schemaVersion === 'v2') {
          var dl = function (v) {
            return v === 3 ? 'Great Work' : v === 2 ? 'Good Work' : v === 1 ? 'Needs Work' : 'Not scored';
          };
          var fn = {
            disconnected: 'Disconnected',
            hostile: 'Hostile customer',
            technical: 'Technical issue',
            calledAway: 'Observer away',
            observerTookOver: 'Observer took over',
          };
          lines +=
            '\n  Problem Navigation: ' +
            dl(c.problemNavigation) +
            '\n  Call Etiquette: ' +
            dl(c.callEtiquette) +
            '\n  Confidence in Delivery: ' +
            dl(c.confidenceInDelivery);
          if (c.neededToPullProgramming === true || c.neededToPullProgramming === false)
            lines += '\n  Needed to pull programming: ' + (c.neededToPullProgramming ? 'Yes' : 'No');
          if (c.situationalFlags && c.situationalFlags.length)
            lines +=
              '\n  Situational Flags: ' +
              c.situationalFlags
                .map(function (f) {
                  return fn[f] || f;
                })
                .join(', ');
        } else {
          if (c.independence)
            lines +=
              '\n  Independence: ' +
              (c.independence === 'exceeding'
                ? 'Exceeded Expectations'
                : c.independence === 'independent'
                  ? 'Handled Independently'
                  : 'Needed Guidance');
          if (c.confidence)
            lines +=
              '\n  Confidence: ' +
              (c.confidence === 'confident'
                ? 'Confident'
                : c.confidence === 'developing'
                  ? 'Developing'
                  : 'Low');
          var ck = c.checklist || {};
          var ckFailed = [];
          Object.keys(ckLabels).forEach(function (k) {
            if (!ck[k]) ckFailed.push(ckLabels[k]);
          });
          if (ckFailed.length) lines += '\n  Checklist Missed: ' + ckFailed.join(', ');
        }
        if (c.agentNotes && c.agentNotes.trim()) lines += '\n  Observer Notes: ' + c.agentNotes.trim();
        if (c.traineeNotes && c.traineeNotes.trim())
          lines += '\n  Trainee Self-Reflection: ' + c.traineeNotes.trim();
        return lines;
      })
      .join('\n\n');
    var discToneMap = {
      'D': 'Format as short, direct bullet points under each heading. No filler phrases. Lead with the behavior, follow with the impact. Keep each point to one sentence. High D readers want action signals, not narrative.',
      'I': 'Write as warm, specific narrative under each heading. Acknowledge momentum and positive patterns. Be encouraging but precise - avoid generic praise. High I readers respond to recognition and forward energy.',
      'S': 'Write as steady, supportive narrative under each heading. Frame development areas as natural next steps in their growth, not deficiencies. Avoid abrupt or blunt language. High S readers need psychological safety to hear critical feedback.',
      'C': 'Write as detailed, analytical prose under each heading. Reference specific patterns across calls, cite observable behaviors, and explain the reasoning behind each observation. High C readers want evidence and thoroughness, not summaries.',
    };
    var discTone = supDisc && discToneMap[supDisc] ? discToneMap[supDisc] : discToneMap['I'];
    var recipientCtx =
      'Write this in first person from my perspective as the trainer — I am observing and reporting on ' +
      agentName +
      '. Use third person for ' +
      agentName +
      '. I am reporting to';
    if (supFirst) recipientCtx += ' ' + supFirst;
    recipientCtx += '.';
    var intro =
      'The following are raw observer reports from ' +
      calls.length +
      ' buddy call' +
      (calls.length !== 1 ? 's' : '') +
      ' with ' +
      agentName +
      ". Each call includes the observing agent's ratings and any written observer notes. Older calls have independence and confidence ratings plus checklist items missed. Newer calls are rated Needs Work, Good Work or Great Work on Problem Navigation, Call Etiquette and Confidence in Delivery, and are not scored on a checklist. The newest calls use a points rubric (75% passes; Incomplete means something was not observed and is not a failure). A buddy directing or taking over a call is not by itself a failure." +
      '\n\nCRITICAL RULES - follow these exactly:' +
      '\n1. MUTUAL EXCLUSIVITY: Every skill or behavior must appear in ONE section only. Never repeat a concept in both sections, even with different wording.' +
      '\n2. CONFLICT RESOLUTION: If a behavior appears in both positive and negative signals across calls, use the most recent calls as the definitive signal. Make a clear judgment call - do not hedge by listing it in both.' +
      '\n3. RATINGS: Ratings are direct observer assessments. Weight them heavily. Consistent "Needed Guidance" or "Low" confidence, and consistent "Needs Work" on Problem Navigation, Call Etiquette or Confidence in Delivery, signal development areas.' +
      '\n4. CHECKLIST (older calls only): Missed checklist items are missed fundamentals. Flag persistent misses as development areas.' +
      '\n5. SPECIFICITY: Name the behavior. Avoid generic statements like "showed improvement" or "needs to work on communication."' +
      '\n\nOutput format - use exactly these two labeled sections:' +
      '\n  STRENGTHS' +
      '\n  AREAS OF DEVELOPMENT' +
      '\n\nTone and format instructions: ' +
      discTone +
      '\n\n' +
      recipientCtx +
      ' Do not format it as an email.';
    var prompt = intro + '\n\n---\n\n' + notes;
    reviewFeedbackPrompt(prompt, () => {
      setCopiedBuddyFeedback(true);
      setTimeout(() => setCopiedBuddyFeedback(false), 2500);
    });
  };
  const copyEvalReport = () =>
    doCopy(
      generateReportHtml(false) +
        evalSectionHtml() +
        buddySectionHtml() +
        mockSectionHtml() +
        daysSectionHtml(),
      setCopiedEval
    );
  const copyEvalFeedback = () => {
    var agentName = 'the trainee';
    var supName = profileSupervisor || '';
    var supFirst = 'the supervisor';
    var supAgent = peerHires.find(function (a) {
      return a.name === supName;
    });
    var supDiscFull = supAgent ? (supAgent.discProfile || '').trim().toUpperCase() : '';
    var supDisc = supDiscFull ? supDiscFull.split('/')[0].trim() : '';
    var sections = [];
    if (hire.doingWell || hire.areasOfImprovement) {
      sections.push(
        'TRAINING DAYS\n  Strengths: ' +
          (hire.doingWell || '(none entered)') +
          '\n  Areas to Develop: ' +
          (hire.areasOfImprovement || '(none entered)')
      );
    }
    if (hire.mockCallsComplete && (hire.mockDoingWell || hire.mockAreasOfImprovement)) {
      sections.push(
        'MOCK CALLS\n  Strengths: ' +
          (hire.mockDoingWell || '(none entered)') +
          '\n  Areas to Develop: ' +
          (hire.mockAreasOfImprovement || '(none entered)')
      );
    }
    if (hire.buddyCallsComplete && (hire.buddyDoingWell || hire.buddyAreasOfImprovement)) {
      sections.push(
        'BUDDY CALLS\n  Strengths: ' +
          (hire.buddyDoingWell || '(none entered)') +
          '\n  Areas to Develop: ' +
          (hire.buddyAreasOfImprovement || '(none entered)')
      );
    }
    if (!sections.length) {
      navigator.clipboard.writeText('No phase narratives entered yet.').catch(function () {});
      setCopiedEvalFeedback(true);
      setTimeout(function () {
        setCopiedEvalFeedback(false);
      }, 2500);
      return;
    }
    var discToneMap = {
      'D': 'Format as short, direct bullet points under each heading. No filler phrases. Lead with the behavior, follow with the impact. Keep each point to one sentence.',
      'I': 'Write as warm, specific narrative under each heading. Acknowledge momentum and positive patterns. Be encouraging but precise - avoid generic praise.',
      'S': 'Write as steady, supportive narrative under each heading. Frame development areas as natural next steps in their growth, not deficiencies. Avoid abrupt or blunt language.',
      'C': 'Write as detailed, analytical prose under each heading. Reference specific patterns across phases, cite observable behaviors, and explain the reasoning behind each observation.',
    };
    var discTone = supDisc && discToneMap[supDisc] ? discToneMap[supDisc] : discToneMap['I'];
    var recipientCtx =
      'Write this in first person from my perspective as the trainer - I am observing and reporting on ' +
      agentName +
      '. Use third person for ' +
      agentName +
      '. I am reporting to';
    if (supFirst) recipientCtx += ' ' + supFirst;
    recipientCtx += '.';
    var prompt =
      'The following are training phase summaries for ' +
      agentName +
      ' across their full training journey (Days, Mock Calls, Buddy Calls). Each phase has a strengths section and an areas to develop section.' +
      '\n\nCRITICAL RULES - follow these exactly:' +
      '\n1. MUTUAL EXCLUSIVITY: Every skill or behavior must appear in ONE section only. Never repeat a concept in both sections.' +
      '\n2. CONFLICT RESOLUTION: If a behavior appears positively in one phase and negatively in another, use the most recent phase as the definitive signal.' +
      '\n3. SYNTHESIS: Combine and consolidate observations across all phases into a single unified STRENGTHS section and a single AREAS OF DEVELOPMENT section. Do not re-list phase by phase.' +
      '\n4. SPECIFICITY: Name the actual behavior. Avoid generic statements like "showed improvement" or "needs to work on communication."' +
      '\n\nOutput format - use exactly these two labeled sections:' +
      '\n  STRENGTHS' +
      '\n  AREAS OF DEVELOPMENT' +
      '\n\nTone and format instructions: ' +
      discTone +
      '\n\n' +
      recipientCtx +
      ' Do not format it as an email.' +
      '\n\n---\n\n' +
      sections.join('\n\n');
    reviewFeedbackPrompt(prompt, () => {
      setCopiedEvalFeedback(true);
      setTimeout(() => setCopiedEvalFeedback(false), 2500);
    });
  };
  const copyDaysFeedback = function () {
    var agentName = 'the trainee';
    var supName = profileSupervisor || '';
    var supFirst = 'the supervisor';
    var supAgent = peerHires.find(function (a) {
      return a.name === supName;
    });
    var supDiscFull = supAgent ? (supAgent.discProfile || '').trim().toUpperCase() : '';
    var supDisc = supDiscFull ? supDiscFull.split('/')[0].trim() : '';
    var allPcts = Object.values(hire.days)
      .map(function (d) {
        return dayQuizPct(d);
      })
      .filter(function (s) {
        return s != null;
      });
    var avg = allPcts.length
      ? Math.round(
          allPcts.reduce(function (a, b) {
            return a + b;
          }, 0) / allPcts.length
        )
      : null;
    var quizLine =
      avg != null
        ? 'Average Quiz Score: ' +
          avg +
          '%' +
          (finalQuizPct != null ? ' | Final Quiz: ' + finalQuizPct + '%' : '')
        : '';
    var narrative = '';
    if (hire.doingWell) narrative += 'Strengths: ' + hire.doingWell + '\n';
    if (hire.areasOfImprovement) narrative += 'Areas to Develop: ' + hire.areasOfImprovement + '\n';
    if (!narrative.trim()) {
      navigator.clipboard.writeText('No training days narrative entered yet.').catch(function () {});
      return;
    }
    var discToneMap = {
      'D': 'Format as short, direct bullet points under each heading. No filler phrases. Lead with the behavior, follow with the impact.',
      'I': 'Write as warm, specific narrative under each heading. Acknowledge momentum and positive patterns. Be encouraging but precise.',
      'S': 'Write as steady, supportive narrative. Frame development areas as natural next steps, not deficiencies.',
      'C': 'Write as detailed, analytical prose. Reference specific patterns, cite observable behaviors, explain the reasoning.',
    };
    var discTone = supDisc && discToneMap[supDisc] ? discToneMap[supDisc] : discToneMap['I'];
    var prompt =
      'The following is a training days narrative for ' +
      agentName +
      (quizLine ? '\n' + quizLine : '') +
      '. Refine and expand these raw notes into a polished summary.' +
      '\n\nOutput format - use exactly these two labeled sections:\n  STRENGTHS\n  AREAS OF DEVELOPMENT' +
      '\n\nCRITICAL: Every topic must appear in ONE section only. Name the actual behavior. No generic filler.' +
      '\n\nTone: ' +
      discTone +
      '\n\nWrite in first person as the trainer reporting on ' +
      agentName +
      ' to ' +
      (supFirst || 'the supervisor') +
      '. Do not format as an email.' +
      '\n\n---\n\n' +
      narrative;
    reviewFeedbackPrompt(prompt);
  };
  const copyDaysReport = () =>
    doCopy(generateReportHtml(false) + daysSectionHtml(true), setCopiedDaysReport);
  const getFeedbackCtx = function () {
    var agentName = 'the trainee';
    var supName = profileSupervisor || '';
    var supFirst = 'the supervisor';
    var supAgent = peerHires.find(function (a) {
      return a.name === supName;
    });
    var supDiscFull = supAgent ? (supAgent.discProfile || '').trim().toUpperCase() : '';
    var supDisc = supDiscFull ? supDiscFull.split('/')[0].trim() : '';
    return { agentName: agentName, supFirst: supFirst, supDisc: supDisc };
  };
  const feedbackDiscToneMap = {
    'D': 'Format as short, direct bullet points under each heading. No filler phrases. Lead with the behavior, follow with the impact. Keep each point to one sentence. High D readers want action signals, not narrative.',
    'I': 'Write as warm, specific narrative under each heading. Acknowledge momentum and positive patterns. Be encouraging but precise - avoid generic praise. High I readers respond to recognition and forward energy.',
    'S': 'Write as steady, supportive narrative under each heading. Frame development areas as natural next steps in their growth, not deficiencies. Avoid abrupt or blunt language. High S readers need psychological safety to hear critical feedback.',
    'C': 'Write as detailed, analytical prose under each heading. Reference specific patterns across days, cite observable behaviors, and explain the reasoning behind each observation. High C readers want evidence and thoroughness, not summaries.',
  };
  const feedbackRecipientCtx = function (ctx) {
    var s =
      'Write this in first person from my perspective as the trainer — I am observing and reporting on ' +
      ctx.agentName +
      '. Use third person for ' +
      ctx.agentName +
      ' (e.g. "She demonstrated..." or "He struggled with..."). Do not write as if ' +
      ctx.agentName +
      ' is the author. I am reporting to';
    if (ctx.supFirst) s += ' ' + ctx.supFirst;
    s += '.';
    return s;
  }; // Final-quiz-day extras (the day flagged isFinalQuiz in the outline) shared by both the single-day and overall feedback prompts: Final Quiz (hire-level field, its own
  // peer average), each Review Quiz custom step individually (existing customStepQuizBadge pattern), and a new
  // combined Review Quiz average — this trainee's mean of whichever review steps they have, compared against the
  // peer pool's mean of the same (each peer averaged first, then those averaged together).
  const buildFinalDayExtraLines = function (d, td) {
    var lines = [];
    if (
      hire.finalQuizCorrect != null &&
      hire.finalQuizTotal != null &&
      parseFloat(hire.finalQuizTotal) > 0
    ) {
      var fqPct = Math.round((parseFloat(hire.finalQuizCorrect) / parseFloat(hire.finalQuizTotal)) * 100);
      lines.push(
        cmpLine(
          'Final Quiz',
          fqPct,
          fqPct + '% (' + hire.finalQuizCorrect + '/' + hire.finalQuizTotal + ')',
          avgFinalQuizPct()
        )
      );
    } else {
      lines.push('Final Quiz: not yet entered');
    }
    var reviewSteps = (d.customSteps || []).filter(function (cs) {
      return cs.isQuiz;
    });
    if (reviewSteps.length) {
      reviewSteps.forEach(function (cs) {
        var pct =
          cs.quizCorrect != null && cs.quizTotal != null && parseFloat(cs.quizTotal) > 0
            ? Math.round((parseFloat(cs.quizCorrect) / parseFloat(cs.quizTotal)) * 100)
            : null;
        var scoreStr = pct != null ? pct + '% (' + cs.quizCorrect + '/' + cs.quizTotal + ')' : '';
        var peerScores = peerHires
          .map(function (h) {
            var s = ((h.days || {})[td.id] || {}).customSteps || [];
            var m = s.find(function (x) {
              return x.id === cs.id;
            });
            if (!m || m.quizTotal == null || m.quizCorrect == null || parseFloat(m.quizTotal) === 0)
              return null;
            return Math.round((parseFloat(m.quizCorrect) / parseFloat(m.quizTotal)) * 100);
          })
          .filter(function (s) {
            return s != null;
          });
        var pAvg = peerScores.length
          ? Math.round(
              peerScores.reduce(function (a, b) {
                return a + b;
              }, 0) / peerScores.length
            )
          : null;
        lines.push(cmpLine(cs.label, pct, scoreStr, pAvg));
      });
      var stepIds = reviewSteps.map(function (cs) {
        return cs.id;
      });
      var ownAvg = avgReviewStepsPct(hire, td.id, stepIds);
      if (ownAvg != null) {
        var peerAvgs = peerHires
          .map(function (h) {
            return avgReviewStepsPct(h, td.id, stepIds);
          })
          .filter(function (v) {
            return v != null;
          });
        var poolAvg = peerAvgs.length
          ? Math.round(
              peerAvgs.reduce(function (a, b) {
                return a + b;
              }, 0) / peerAvgs.length
            )
          : null;
        lines.push(cmpLine('Combined Review Quiz Average', ownAvg, ownAvg + '%', poolAvg));
      }
    }
    return lines;
  };
  const buildDayLines = function (td, d) {
    var lines = ['Day ' + td.day + ' — Topics: ' + td.topics];
    if (d.hasQuiz === false) {
      lines.push('Quiz: no quiz on this day');
    } else {
      var qpct = dayQuizPct(d);
      var scoreStr = qpct != null ? qpct + '% (' + d.quizCorrect + '/' + d.quizTotal + ')' : '';
      lines.push(cmpLine('Quiz', qpct, scoreStr, avgDayQuizPct(td.id)));
    }
    lines.push('Notes: ' + (d.notes && d.notes.trim() ? d.notes.trim() : 'No notes entered'));
    if (td.finalQuiz) lines = lines.concat(buildFinalDayExtraLines(d, td));
    return (
      lines[0] +
      lines
        .slice(1)
        .map(function (l) {
          return '\n  ' + l;
        })
        .join('')
    );
  }; // Per-day 💬 button — feedback on just this one day, including how its quiz compares to previous trainees.
  const copyDayFeedback = function (dayId) {
    var ctx = getFeedbackCtx();
    var td = outlineDays.find(function (o) {
      return o.id === dayId;
    }) || { id: dayId, day: '?', topics: '' };
    var d = hire.days[dayId] || {};
    var dayBlock = buildDayLines(td, d);
    var rangeLabel =
      'Day ' + td.day + (td.finalQuiz ? (td.review ? ' (Review Day & Final Quiz)' : ' (Final Quiz)') : '');
    var discTone =
      ctx.supDisc && feedbackDiscToneMap[ctx.supDisc]
        ? feedbackDiscToneMap[ctx.supDisc]
        : feedbackDiscToneMap['I'];
    var intro =
      'The following is the raw training record for ' +
      rangeLabel +
      ' with ' +
      ctx.agentName +
      '. It includes the topic covered, quiz score (if applicable) with how it compares to previous trainees on this same day, and freeform trainer notes.' +
      '\n\nCRITICAL RULES - follow these exactly:' +
      '\n1. MUTUAL EXCLUSIVITY: Every skill, behavior, or topic must appear in ONE section only. Never repeat a concept in both sections, even with different wording.' +
      '\n2. QUIZ COMPARISON: Treat the quiz score and its comparison to previous trainees as an objective performance signal. Above-average or below-average results are meaningful context — weigh them accordingly.' +
      '\n3. SPECIFICITY: Be specific about what the agent did or did not do. Avoid generic statements like "showed improvement" or "needs to work on communication." Name the behavior.' +
      '\n\nOutput format - use exactly these two labeled sections:' +
      '\n  STRENGTHS' +
      '\n  AREAS OF DEVELOPMENT' +
      '\n\nTone and format instructions: ' +
      discTone +
      '\n\n' +
      feedbackRecipientCtx(ctx) +
      ' Do not format it as an email.';
    var prompt = intro + '\n\n---\n\n' + dayBlock;
    reviewFeedbackPrompt(prompt, () => {
      setCopiedDaysProgress(true);
      setTimeout(() => setCopiedDaysProgress(false), 2500);
    });
  }; // Top-level 📋 Feedback button — the whole training so far, automatically skipping any day not yet marked complete.
  const copyOverallTrainingFeedback = function () {
    var ctx = getFeedbackCtx();
    var completedDays = outlineDays.filter(function (td) {
      var d = hire.days[td.id];
      return d && d.completed;
    });
    if (!completedDays.length) {
      navigator.clipboard.writeText('No training days completed yet.').catch(function () {});
      return;
    }
    var dayBlocks = completedDays
      .map(function (td) {
        return buildDayLines(td, hire.days[td.id] || {});
      })
      .join('\n\n');
    var dayNums = completedDays.map(function (td) {
      return td.day;
    });
    var isContiguous = dayNums.every(function (n, i) {
      return i === 0 || n === dayNums[i - 1] + 1;
    });
    var rangeLabel = isContiguous ? 'Days 1–' + dayNums[dayNums.length - 1] : 'Days ' + dayNums.join(', ');
    var discTone =
      ctx.supDisc && feedbackDiscToneMap[ctx.supDisc]
        ? feedbackDiscToneMap[ctx.supDisc]
        : feedbackDiscToneMap['I'];
    var intro =
      'The following are raw training records for ' +
      rangeLabel +
      ' with ' +
      ctx.agentName +
      ' — only days marked complete are included. Each day includes the topics covered, quiz score (if applicable) with how it compares to previous trainees on that same day, and freeform trainer notes.' +
      '\n\nCRITICAL RULES - follow these exactly:' +
      '\n1. MUTUAL EXCLUSIVITY: Every skill, behavior, or topic must appear in ONE section only. Never repeat a concept in both sections, even with different wording.' +
      '\n2. CONFLICT RESOLUTION: If a topic appears inconsistently across days, use the most recent days as the definitive signal. Consistent recent improvement = Strength. Inconsistency or recent regression = Development Area. Make a clear judgment call - do not hedge by listing it in both.' +
      '\n3. QUIZ SCORES: Treat quiz scores and their comparison to previous trainees as objective performance signals. Persistently low or below-average scores belong in Areas of Development; consistently high or above-average scores can support Strengths.' +
      '\n4. SPECIFICITY: Be specific about what the agent did or did not do. Avoid generic statements like "showed improvement" or "needs to work on communication." Name the behavior.' +
      '\n\nOutput format - use exactly these two labeled sections:' +
      '\n  STRENGTHS' +
      '\n  AREAS OF DEVELOPMENT' +
      '\n\nTone and format instructions: ' +
      discTone +
      '\n\n' +
      feedbackRecipientCtx(ctx) +
      ' Do not format it as an email.';
    var prompt = intro + '\n\n---\n\n' + dayBlocks;
    reviewFeedbackPrompt(prompt, () => {
      setCopiedDaysProgress(true);
      setTimeout(() => setCopiedDaysProgress(false), 2500);
    });
  };
  const generateEvalSupEmailHtml = function () {
    var supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    var todayFull = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
    var mu = '#444';
    var tx = '#111';
    var gr = '#166534';
    var rd = '#991b1b';
    var yl = '#713f12';
    var bl = '#1e40af';
    var h = function (tag, style, content) {
      return '<' + tag + ' style="' + style + '">' + content + '</' + tag + '>';
    };
    var div = function (s, c) {
      return h('div', s, c);
    };
    var sp = function (s, c) {
      return h('span', s, c);
    };
    var p = function (s, c) {
      return h('p', s, c);
    };
    var base = 'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx + ';';
    var rows = [];
    rows.push(div('font-size:12px;color:#888;margin-bottom:8px;', 'Subject: ' + subjectEval));
    rows.push(p('margin-bottom:4px;', sp('font-weight:bold;', supFirst + ',')));
    rows.push(
      p(
        'margin-bottom:8px;',
        'Here is the final training evaluation for ' + sp('font-weight:bold;', hire.name) + '.'
      )
    );
    rows.push(
      p(
        'margin-bottom:16px;',
        'I am pleased to recommend ' +
          sp('font-weight:bold;', hire.name) +
          ' to begin taking solo calls. Below is a summary of my conclusions and their overall performance throughout training.'
      )
    );
    var conclusionItems = [];
    if (hire.evalDoingWell && hire.evalDoingWell.trim()) {
      conclusionItems.push(
        div(
          'margin-bottom:10px;',
          h('div', 'font-weight:bold;color:' + gr + ';margin-bottom:4px;', 'Strengths') +
            div('font-size:13px;color:' + tx + ';white-space:pre-wrap;line-height:1.6;', hire.evalDoingWell)
        )
      );
    }
    if (hire.evalAreasOfImprovement && hire.evalAreasOfImprovement.trim()) {
      conclusionItems.push(
        div(
          'margin-bottom:10px;',
          h('div', 'font-weight:bold;color:' + yl + ';margin-bottom:4px;', 'Areas of Development') +
            div(
              'font-size:13px;color:' + tx + ';white-space:pre-wrap;line-height:1.6;',
              hire.evalAreasOfImprovement
            )
        )
      );
    }
    if (conclusionItems.length) {
      rows.push(
        div(
          'background:#f8f9fa;border-left:4px solid #3b82f6;border-radius:0 6px 6px 0;padding:12px 16px;margin-bottom:16px;',
          h(
            'div',
            'font-weight:bold;font-size:15px;color:' + tx + ';margin-bottom:10px;',
            'My Conclusion'
          ) + conclusionItems.join('')
        )
      );
    }
    var evalSummaryLines = [];
    var allPctsE = Object.values(hire.days)
      .map(function (d) {
        return dayQuizPct(d);
      })
      .filter(function (s) {
        return s != null;
      });
    var avgE = allPctsE.length
      ? Math.round(
          allPctsE.reduce(function (a, b) {
            return a + b;
          }, 0) / allPctsE.length
        )
      : null;
    if (avgE != null)
      evalSummaryLines.push(
        sp('', 'Avg Quiz: ') +
          sp('font-weight:bold;color:' + (avgE >= 90 ? gr : avgE >= 75 ? yl : rd) + ';', avgE + '%')
      );
    if (finalQuizPct != null)
      evalSummaryLines.push(
        sp('', 'Final Quiz: ') +
          sp(
            'font-weight:bold;color:' + (finalQuizPct >= 90 ? gr : finalQuizPct >= 75 ? yl : rd) + ';',
            finalQuizPct + '%'
          )
      );
    var evR = hire.trainingEval;
    var secSt = function (group) {
      var cats = Object.values((evR && evR[group]) || {});
      var rated = cats.filter(function (c) {
        return c.rating != null;
      }).length;
      if (!rated) return null;
      var needs = cats.filter(function (c) {
        return c.rating === 'needs-work';
      }).length;
      return needs === 0 ? 'On Track' : needs <= 2 ? 'Needs Attention' : 'At Risk';
    };
    var dmpStE = secSt('dmpValues');
    var tswpStE = secSt('tswp');
    if (dmpStE)
      evalSummaryLines.push(
        sp('', 'DMP Values: ') +
          sp(
            'font-weight:bold;color:' +
              (dmpStE === 'On Track' ? gr : dmpStE === 'Needs Attention' ? yl : rd) +
              ';',
            dmpStE
          )
      );
    if (tswpStE)
      evalSummaryLines.push(
        sp('', 'Tech Support Word Pictures: ') +
          sp(
            'font-weight:bold;color:' +
              (tswpStE === 'On Track' ? gr : tswpStE === 'Needs Attention' ? yl : rd) +
              ';',
            tswpStE
          )
      );
    if (evR && evR.signedOffDate)
      evalSummaryLines.push(
        sp('', 'Cleared for Solo: ') +
          sp('font-weight:bold;color:' + gr + ';', fmtShortDate(evR.signedOffDate))
      );
    if (evalSummaryLines.length) {
      rows.push(
        div(
          'margin-bottom:16px;',
          h(
            'div',
            'font-weight:bold;font-size:14px;color:' + tx + ';margin-bottom:8px;',
            'Evaluation Summary'
          ) + div('font-size:13px;color:' + mu + ';line-height:2.2;', evalSummaryLines.join('<br/>'))
        )
      );
    }
    rows.push(
      p('', 'I have included the full training report below, and please reach out with any questions.')
    );
    rows.push(
      div(
        'border-top:1px solid #ddd;margin-top:20px;padding-top:20px;',
        generateReportHtml(false) +
          evalSectionHtml() +
          buddySectionHtml() +
          mockSectionHtml() +
          daysSectionHtml()
      )
    );
    return rows.join('');
  };
  const generateEvalAgentEmailText = function () {
    var agentFirst = hire.name ? hire.name.split(' ')[0] : 'there';
    var todayFull = new Date().toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
    });
    var ev = hire.trainingEval;
    var lines = [];
    lines.push('Subject: ' + subjectEval);
    lines.push('');
    lines.push(agentFirst + ',');
    lines.push('');
    lines.push(
      'Congratulations on completing your training! I am proud of the work you have put in and am excited to see you grow in this role. Here is my overview of your performance.'
    );
    lines.push('');
    if (hire.evalDoingWell && hire.evalDoingWell.trim()) {
      lines.push('What You Are Doing Well');
      hire.evalDoingWell
        .trim()
        .split('\n')
        .forEach(function (l) {
          var t = l.trim();
          if (t) lines.push('  • ' + t);
        });
      lines.push('');
    }
    if (hire.evalAreasOfImprovement && hire.evalAreasOfImprovement.trim()) {
      lines.push('Areas to Continue Developing');
      hire.evalAreasOfImprovement
        .trim()
        .split('\n')
        .forEach(function (l) {
          var t = l.trim();
          if (t) lines.push('  • ' + t);
        });
      lines.push('');
    }
    var allPcts = Object.values(hire.days)
      .map(function (d) {
        return dayQuizPct(d);
      })
      .filter(function (s) {
        return s != null;
      });
    var avg = allPcts.length
      ? Math.round(
          allPcts.reduce(function (a, b) {
            return a + b;
          }, 0) / allPcts.length
        )
      : null;
    if (avg != null || finalQuizPct != null) {
      lines.push('Your Quiz Performance');
      if (avg != null) lines.push('  Average Quiz Score: ' + avg + '%');
      if (finalQuizPct != null) lines.push('  Final Quiz Score: ' + finalQuizPct + '%');
      lines.push('');
    }
    if (ev && ev.signedOffDate) {
      lines.push('You have been cleared for solo calls as of ' + fmtShortDate(ev.signedOffDate) + '.');
      lines.push('');
    }
    lines.push(
      'Keep up the great work, and please do not hesitate to reach out if you ever have questions.'
    );
    return lines.join('\n');
  };
  const copyEvalSupEmail = function () {
    doCopy(generateEvalSupEmailHtml(), setCopiedEvalSupEmail);
  };
  const copyEvalAgentEmail = function () {
    var txt = generateEvalAgentEmailText();
    navigator.clipboard
      .writeText(txt)
      .then(function () {
        setCopiedEvalAgentEmail(true);
        setTimeout(function () {
          setCopiedEvalAgentEmail(false);
        }, 2500);
      })
      .catch(function () {});
  };
  const copySupEmail = () => doCopy(generateSupEmailHtml(), setCopiedSupEmail);
  const copyAgentEmail = () => {
    const txt = generateAgentEmailText();
    navigator.clipboard
      .writeText(txt)
      .then(() => {
        setCopiedAgentEmail(true);
        setTimeout(() => setCopiedAgentEmail(false), 2500);
      })
      .catch(() => {});
  };
  const generateMockSupEmailHtml = () => {
    const supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    const gradedCalls = mockCallsGraded(hire);
    const mCnt = gradedCalls.length;
    const resolved = gradedCalls.filter((c) => c.resolved !== false).length;
    const resPct = mCnt ? Math.round((resolved / mCnt) * 100) : 0;
    const bsd = hire.buddyCallStartDate
      ? fmtMockStartDate(hire.buddyCallStartDate, false)
      : '[buddy call start date]';
    const todayFull = new Date().toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
    const tx2 = '#111';
    const mu2 = '#555';
    const gr2 = '#166534';
    const h = (tag, st, c) => `<${tag} style="${st}">${c}</${tag}>`;
    const dv = (s, c) => h('div', s, c);
    const p = (s, c) => h('p', s, c);
    return dv(
      'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx2 + ';max-width:700px;',
      dv('font-size:12px;color:#888;margin-bottom:8px;', 'Subject: ' + subjectMock) +
        p('margin:0 0 12px;', supFirst + ',') +
        p(
          'margin:0 0 12px;',
          h('b', '', hire.name) +
            ' has completed their mock calls phase. They completed ' +
            h('b', '', mCnt) +
            ' mock calls with a resolution rate of ' +
            h('b', '', resPct + '%') +
            '.'
        ) +
        p(
          'margin:0 0 12px;',
          'At this point I believe ' +
            h('b', '', hire.name) +
            ' is ready to move into buddy calls with a seasoned agent. I would suggest they start on ' +
            h('b', '', bsd) +
            '.'
        ) +
        h(
          'div',
          'margin:0 0 8px;font-weight:bold;text-decoration:underline;',
          'Next Steps - Pending your Approval'
        ) +
        h(
          'ul',
          'margin:0 0 12px;padding-left:20px;line-height:2;',
          h('li', '', 'Plan to start Buddy Calls on ' + h('b', '', bsd) + '.') +
            h(
              'li',
              '',
              '' +
                h('b', '', hire.name) +
                ' will handle live calls with a seasoned agent listening in and taking notes to report back.'
            ) +
            h(
              'li',
              '',
              'When they show consistency in etiquette, note taking, tool use, and call flow, they will be ready to pull calls on their own.'
            )
        ) +
        p(
          'margin:0 0 16px;',
          'I will update you on ' +
            h('b', '', hire.name) +
            "'s progress through buddy calls. I have attached their mock call report below for your review."
        ) +
        h('hr', 'border:none;border-top:1px solid #ddd;margin:16px 0;', '') +
        generateReportHtml(false) +
        mockSectionHtml() +
        daysSectionHtml()
    );
  };
  const generateMockAgentEmailText = () => {
    const agFirst = hire.name ? hire.name.split(' ')[0] : '[Agent]';
    const gradedCalls = mockCallsGraded(hire);
    const mCnt = gradedCalls.length;
    const resolved = gradedCalls.filter((c) => c.resolved !== false).length;
    const resPct = mCnt ? Math.round((resolved / mCnt) * 100) : 0;
    const bsd = hire.buddyCallStartDate
      ? fmtMockStartDate(hire.buddyCallStartDate, true)
      : '[buddy call start date]';
    const wellWrap = hire.mockDoingWell
      ? 'You have shown several strong qualities during mock calls, including ' +
        hire.mockDoingWell +
        '. Those are important strengths — keep building on them as you move into buddy calls.'
      : '';
    const improvWrap = hire.mockAreasOfImprovement
      ? 'One area I want you to keep developing is ' +
        hire.mockAreasOfImprovement +
        '. We will continue watching for growth in that area as you move into buddy calls with live customers.'
      : '';
    const lines = [
      'Subject: ' + subjectMock,
      '',
      'Hi ' + agFirst + ',',
      '',
      'I wanted to take a moment to recognize the work you put in during your mock calls. You completed ' +
        mCnt +
        ' mock call' +
        (mCnt !== 1 ? 's' : '') +
        ' with a resolution rate of ' +
        resPct +
        '%. That is solid progress and a good foundation going into the next phase.',
      '',
      'Overall, I am pleased with your effort and approach during this phase.' +
        (wellWrap ? ' ' + wellWrap : ''),
      '',
    ];
    if (improvWrap) lines.push(improvWrap, '');
    lines.push(
      'Your next step will be buddy calls beginning ' +
        bsd +
        '. During this phase, you will be sitting with a seasoned agent and handling live calls with them listening in. This is your opportunity to put everything you have practiced into action with real customers.',
      '',
      'As you work through buddy calls, I will be watching for consistency in your call etiquette, note taking, tool use, and how you handle troubleshooting in a live setting. Once you are showing that consistency, you will be ready to pull calls on your own.',
      '',
      'If you have any questions before we start, please feel free to reach out.',
      '',
      'Thank you, have a wonderful and blessed day!',
      ''
    );
    return lines.join('\n');
  };
  const copyMockSupEmail = () => doCopy(generateMockSupEmailHtml(), setCopiedMockSupEmail);
  const copyMockAgentEmail = () => {
    const txt = generateMockAgentEmailText();
    navigator.clipboard
      .writeText(txt)
      .then(() => {
        setCopiedMockAgentEmail(true);
        setTimeout(() => setCopiedMockAgentEmail(false), 2500);
      })
      .catch(() => {});
  }; // Per-call Mock Call feedback emails (Phase 3) — replaces MachForm's outgoing feedback
  // email for mock calls. Supervisor version = rich HTML (paste into Outlook, mirrors
  // doCopy pattern used elsewhere). Agent version = plain text with Subject as line 1.
  // Recipients: agent = hire.email (the trainee taking the call), supervisor = looked up
  // from supervisorAgents by profileSupervisor name match (same pattern as supervisorColor()).
  const [copiedCallFeedback, setCopiedCallFeedback] = useState(null);
  const supervisorEmailLookup = () => {
    const s = supervisorAgents.find((a) => a.name === profileSupervisor);
    return s ? s.email : '';
  };
  const callFeedbackSubject = (call) =>
    hire.name +
    ' \u2014 Mock Call #' +
    call.callNum +
    ' Feedback' +
    (call.callTitle ? ': ' + call.callTitle : '');
  const yn = (v) => v || '\u2014';
  const generateCallFeedbackSupHtml = (call) => {
    const supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    const tx2 = '#111';
    const h = (tag, st, c) => `<${tag} style="${st}">${c}</${tag}>`;
    const dv = (s, c) => h('div', s, c);
    const p = (s, c) => h('p', s, c);
    const holdList =
      call.holdTimestamps && call.holdTimestamps.length
        ? call.holdTimestamps
            .map(
              (ht, i) =>
                i +
                1 +
                '. On Hold ' +
                (ht.holdTime || '\u2014') +
                ' \u2192 Back ' +
                (ht.backTime || '\u2014')
            )
            .join('<br/>')
        : 'Hold count: ' + yn(call.onHoldCount);
    return dv(
      'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx2 + ';max-width:700px;',
      dv('font-size:12px;color:#888;margin-bottom:8px;', 'Subject: ' + callFeedbackSubject(call)) +
        p('margin:0 0 12px;', supFirst + ',') +
        p(
          'margin:0 0 12px;',
          'Mock call feedback for ' +
            h('b', '', hire.name) +
            ' \u2014 Call #' +
            call.callNum +
            (call.callTitle ? ' (' + call.callTitle + ')' : '') +
            ', ' +
            yn(fmtShortDate(call.date)) +
            ' ' +
            yn(call.time) +
            '.'
        ) +
        h(
          'table',
          'width:100%;border-collapse:collapse;margin:0 0 12px;font-size:13px;',
          [
            ['Trainer', yn(call.trainerName)],
            ['Duration', yn(call.duration)],
            ['Total Call Time', yn(call.totalCallTime)],
            ['Resolved', call.resolved !== false ? 'Yes' : 'No'],
            ['Asked Company Name', yn(call.askedCompanyName)],
            ['Asked My Name', yn(call.askedMyName)],
            ['Asked Panel Type', yn(call.askedPanelType)],
            ['Call Dropped', yn(call.callDropped)],
            ['Tried Callback', yn(call.triedCallBack)],
            ['Asked Before Hold', yn(call.askedBeforeHold)],
            ['Thanked for Holding', yn(call.thankedForHolding)],
            ['Pulled Panel Programming', yn(call.pulledPanelProgramming)],
            ['Logged ' + ticketName(call), yn(call.loggedWintouch)],
            [ticketName(call) + ' Case #', yn(call.wintouchCaseNum)],
            [ticketName(call) + ' Notes Quality', qualLabel(call.wintouchQuality) || '\u2014'],
            ['Overall Performance', qualLabel(call.overallPerformance) || '\u2014'],
          ]
            .map((row) =>
              h(
                'tr',
                '',
                h('td', 'padding:3px 8px 3px 0;color:#666;white-space:nowrap;', row[0]) +
                  h('td', 'padding:3px 0;font-weight:bold;', row[1])
              )
            )
            .join('')
        ) +
        dv('margin:0 0 8px;font-weight:bold;', 'Hold Timestamps') +
        p('margin:0 0 12px;', holdList) +
        (call.details
          ? dv('margin:0 0 8px;font-weight:bold;', 'Call Details') +
            p('margin:0 0 12px;white-space:pre-wrap;', call.details)
          : '') +
        (call.whatWentWell
          ? dv('margin:0 0 8px;font-weight:bold;', 'Doing Well') + p('margin:0 0 12px;', call.whatWentWell)
          : '') +
        (call.whatToImprove
          ? dv('margin:0 0 8px;font-weight:bold;', 'Areas to Develop') +
            p('margin:0 0 12px;', call.whatToImprove)
          : '') +
        (call.wintouchNotesFeedback
          ? dv('margin:0 0 8px;font-weight:bold;', ticketName(call) + ' Notes Feedback') +
            p('margin:0 0 12px;', call.wintouchNotesFeedback)
          : '') +
        (call.feedbackFromCall
          ? dv('margin:0 0 8px;font-weight:bold;', 'Feedback From Call') +
            p('margin:0 0 12px;', call.feedbackFromCall)
          : '')
    );
  };
  const generateCallFeedbackAgentText = (call) => {
    const agFirst = hire.name ? hire.name.split(' ')[0] : '[Agent]';
    const holdList =
      call.holdTimestamps && call.holdTimestamps.length
        ? call.holdTimestamps
            .map(
              (ht, i) =>
                i + 1 + '. On Hold ' + (ht.holdTime || '\u2014') + ' -> Back ' + (ht.backTime || '\u2014')
            )
            .join('\n')
        : 'Hold count: ' + yn(call.onHoldCount);
    const lines = [
      'Subject: ' + callFeedbackSubject(call),
      '',
      'Hi ' + agFirst + ',',
      '',
      'Here is feedback from Mock Call #' +
        call.callNum +
        (call.callTitle ? ' (' + call.callTitle + ')' : '') +
        ' on ' +
        yn(fmtShortDate(call.date)) +
        '.',
      '',
      'Duration: ' +
        yn(call.duration) +
        ' | Total Call Time: ' +
        yn(call.totalCallTime) +
        ' | Resolved: ' +
        (call.resolved !== false ? 'Yes' : 'No'),
      ticketName(call) +
        ' Notes Quality: ' +
        (qualLabel(call.wintouchQuality) || '\u2014') +
        ' | Overall Performance: ' +
        (qualLabel(call.overallPerformance) || '\u2014'),
      '',
      'Hold Timestamps:',
      holdList,
      '',
    ];
    if (call.whatWentWell) lines.push('Doing Well:', call.whatWentWell, '');
    if (call.whatToImprove) lines.push('Areas to Develop:', call.whatToImprove, '');
    if (call.wintouchNotesFeedback)
      lines.push(ticketName(call) + ' Notes Feedback:', call.wintouchNotesFeedback, '');
    if (call.feedbackFromCall) lines.push('Additional Feedback:', call.feedbackFromCall, '');
    lines.push('Thank you, have a wonderful and blessed day!', '');
    return lines.join('\n');
  };
  const copyCallFeedbackSup = (call) => {
    const base = 'font-family:Calibri,Arial,sans-serif;font-size:14px;color:#111;';
    const full = `<div style="${base}">${generateCallFeedbackSupHtml(call)}</div>`;
    const flag = call.id + '-sup';
    const done = () => {
      setCopiedCallFeedback(flag);
      setTimeout(() => setCopiedCallFeedback(null), 2500);
    };
    copyClipboardReport(full)
      .then(done)
      .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
  };
  const copyCallFeedbackAgent = (call) => {
    const flag = call.id + '-agent';
    navigator.clipboard
      .writeText(generateCallFeedbackAgentText(call))
      .then(() => {
        setCopiedCallFeedback(flag);
        setTimeout(() => setCopiedCallFeedback(null), 2500);
      })
      .catch(() => {});
  };
  const generateBuddySupEmailHtml = () => {
    const supFirst = profileSupervisor ? profileSupervisor.split(' ')[0] : '[Supervisor]';
    const bCnt = (hire.buddyCalls || []).length;
    const bsm = summarizeBuddyObserver(hire.buddyCalls || []);
    const tx2 = '#111';
    const mu2 = '#555';
    const gr2 = '#166534';
    const h = (tag, st, c) => `<${tag} style="${st}">${c}</${tag}>`;
    const dv = (s, c) => h('div', s, c);
    const p = (s, c) => h('p', s, c); // Top ratings from both forms: V1 Exceeded Expectations / Confident, V2 Great Work on Problem Navigation / Confidence in Delivery.
    const hiBits = [];
    if (bsm.v1.ind.exceeding)
      hiBits.push(
        h('b', '', bsm.v1.ind.exceeding) +
          ' call' +
          (bsm.v1.ind.exceeding !== 1 ? 's' : '') +
          ' rated Exceeded Expectations for independence'
      );
    if (bsm.v2.nav[3])
      hiBits.push(
        h('b', '', bsm.v2.nav[3]) +
          ' call' +
          (bsm.v2.nav[3] !== 1 ? 's' : '') +
          ' rated Great Work for Problem Navigation'
      );
    if (bsm.v1.conf.confident)
      hiBits.push(h('b', '', bsm.v1.conf.confident) + ' showing confident handling');
    if (bsm.v2.del[3])
      hiBits.push(h('b', '', bsm.v2.del[3]) + ' rated Great Work for Confidence in Delivery');
    if (bsm.v3.pass) hiBits.push(h('b', '', bsm.v3.pass) + ' passing the buddy call rubric');
    return dv(
      'font-family:Calibri,Arial,sans-serif;font-size:14px;color:' + tx2 + ';max-width:700px;',
      dv('font-size:12px;color:#888;margin-bottom:8px;', 'Subject: ' + subjectBuddy) +
        p('margin:0 0 12px;', supFirst + ',') +
        p(
          'margin:0 0 12px;',
          h('b', '', hire.name) +
            ' has completed the buddy calls phase. They completed ' +
            h('b', '', bCnt) +
            ' buddy call' +
            (bCnt !== 1 ? 's' : '') +
            (hiBits.length ? ', with ' + hiBits.join(', and ') : '') +
            '.'
        ) +
        p(
          'margin:0 0 12px;',
          'Based on their performance through training days, mock calls, and buddy calls, I believe ' +
            h('b', '', hire.name) +
            ' is ready for the final evaluation and sign-off for solo calls.'
        ) +
        h('div', 'margin:0 0 8px;font-weight:bold;', 'Next Steps') +
        h(
          'ul',
          'margin:0 0 12px;padding-left:20px;line-height:2;',
          h('li', '', 'Complete the final evaluation in the DPS training system.') +
            h('li', '', 'Rate all DMP Values and Tech Support Word Pictures categories.') +
            h('li', '', 'Issue the Clear for Solo sign-off when ready.')
        ) +
        p('margin:0 0 16px;', 'I have attached the full buddy calls report below for your records.') +
        h('hr', 'border:none;border-top:1px solid #ddd;margin:16px 0;', '') +
        generateReportHtml(false) +
        buddySectionHtml() +
        mockSectionHtml() +
        daysSectionHtml()
    );
  };
  const generateBuddyAgentEmailText = () => {
    const agFirst = hire.name ? hire.name.split(' ')[0] : '[Agent]';
    const bCnt = (hire.buddyCalls || []).length;
    const bsm = summarizeBuddyObserver(hire.buddyCalls || []);
    const hiBits = [];
    if (bsm.v1.ind.exceeding)
      hiBits.push(
        'rated Exceeded Expectations for independence on ' + bsm.v1.ind.exceeding + ' of those calls'
      );
    if (bsm.v2.nav[3])
      hiBits.push('rated Great Work for Problem Navigation on ' + bsm.v2.nav[3] + ' of those calls');
    if (bsm.v3.pass) hiBits.push('passed the buddy call rubric on ' + bsm.v3.pass + ' of those calls');
    const wellWrap = hire.buddyDoingWell
      ? 'Throughout buddy calls, you consistently showed: ' +
        hire.buddyDoingWell +
        '. Those qualities are exactly what we look for in a strong tech support agent — keep building on them.'
      : '';
    const improvWrap = hire.buddyAreasOfImprovement
      ? 'One area I want you to keep developing going forward is ' +
        hire.buddyAreasOfImprovement +
        '. I will be noting that in your final evaluation and we will continue working on it.'
      : '';
    const lines = [
      'Subject: ' + subjectBuddy,
      '',
      'Hi ' + agFirst + ',',
      '',
      'I want to take a moment to recognize the work you put in during buddy calls. You completed ' +
        bCnt +
        ' buddy call' +
        (bCnt !== 1 ? 's' : '') +
        (hiBits.length ? ' and ' + hiBits.join(', and ') : '') +
        '. That is a great accomplishment and shows you are ready for the next step.',
      '',
      'Overall, I am proud of the progress you have made from day one of training through to pulling live calls.' +
        (wellWrap ? ' ' + wellWrap : ''),
      '',
    ];
    if (improvWrap) lines.push(improvWrap, '');
    lines.push(
      'The next step is your final evaluation. I will be reviewing your performance across DMP Values and Tech Support Word Pictures and issuing your Clear for Solo sign-off. Once that is complete, you will be pulling calls on your own as an active member of the team.',
      '',
      'You have put in the work and it shows. Keep the same effort and focus going forward.',
      '',
      'If you have any questions before we meet for the final eval, feel free to reach out.',
      '',
      'Thank you, have a wonderful and blessed day!',
      ''
    );
    return lines.join('\n');
  };
  const copyBuddySupEmail = () => doCopy(generateBuddySupEmailHtml(), setCopiedBuddySupEmail);
  const copyBuddyAgentEmail = () => {
    const txt = generateBuddyAgentEmailText();
    navigator.clipboard
      .writeText(txt)
      .then(() => {
        setCopiedBuddyAgentEmail(true);
        setTimeout(() => setCopiedBuddyAgentEmail(false), 2500);
      })
      .catch(() => {});
  };

  // ── render ────────────────────────────────────────────────────────────────
  return /*#__PURE__*/ React.createElement(
    'div',
    {
      style: {
        background: C.su,
        border: `1px solid ${C.bo}`,
        borderRadius: 10,
        marginTop: 16,
        overflow: 'hidden',
      },
    },
    feedbackDraft &&
      /*#__PURE__*/ React.createElement(
        Modal,
        { width: 680, onClose: () => setFeedbackDraft(null) },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { padding: 18 } },
          /*#__PURE__*/ React.createElement(
            'h2',
            { style: { fontFamily: MO, fontSize: 15, marginBottom: 8 } },
            'Review AI feedback prompt'
          ),
          /*#__PURE__*/ React.createElement(
            'p',
            { style: { fontSize: 12, color: C.mu, marginBottom: 12 } },
            'DPS removes recognized names, email addresses, links and phone numbers. Review these notes for other identifying details, including customer information, before sharing them with an approved service.'
          ),
          /*#__PURE__*/ React.createElement('textarea', {
            'aria-label': 'Feedback prompt to review',
            spellCheck: false,
            value: feedbackDraft.text,
            onChange: (event) => setFeedbackDraft({ ...feedbackDraft, text: event.target.value }),
            style: {
              width: '100%',
              height: 'min(48vh,390px)',
              padding: 10,
              background: C.bg,
              color: C.tx,
              border: '1px solid ' + C.bo,
              borderRadius: 6,
            },
          }),
          feedbackError &&
            /*#__PURE__*/ React.createElement(
              'p',
              { role: 'alert', style: { color: C.rd, marginTop: 8 } },
              feedbackError
            ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginTop: 12 } },
            /*#__PURE__*/ React.createElement(
              OBtn,
              { onClick: copyReviewedFeedback, disabled: !feedbackDraft.text.trim() },
              'Copy reviewed prompt'
            ),
            /*#__PURE__*/ React.createElement(Btn, { onClick: () => setFeedbackDraft(null) }, 'Cancel')
          )
        )
      ),
    hire.hireType === 'penmac' &&
      !hire.penmacGraduatedDate &&
      /*#__PURE__*/ React.createElement(
        'div',
        {
          style: {
            background: C.or + '18',
            borderBottom: '2px solid ' + C.or + '66',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
          },
        },
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.or, fontWeight: 'bold', letterSpacing: 1 } },
            '\uD83D\uDCCB PENMAC \u2014 EVALUATION PERIOD'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 2 } },
            'Graduate when ready to move to standard DMP training flow.'
          )
        ),
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              if (
                window.confirm(
                  'Graduate ' + hire.name + ' to standard DMP training? This ends the Evaluation Period.'
                )
              )
                onUpdate({ ...hire, penmacGraduatedDate: localISO() });
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '6px 16px',
              borderRadius: 5,
              cursor: 'pointer',
              border: '1px solid ' + C.gr,
              background: C.gr + '22',
              color: C.gr,
              fontWeight: 'bold',
              flexShrink: 0,
            },
          },
          '\u2713 Graduate to Standard Training'
        )
      ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { background: C.ca, padding: '12px 16px', borderBottom: '1px solid ' + C.bo } },
      editProfile
        ? /*#__PURE__*/ React.createElement(
            'div',
            null,
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2 } },
                'EDIT PROFILE'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: commitProfile, style: { fontSize: 11, padding: '5px 14px' } },
                  'Save'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  { onClick: () => setEditProfile(false), style: { fontSize: 11 } },
                  'Cancel'
                )
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
              /*#__PURE__*/ React.createElement('input', {
                value: nameDraft,
                onChange: (e) => setNameDraft(e.target.value),
                placeholder: 'Full name',
                style: { ...inpS, flex: '2 1 120px' },
              }),
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                value: startDraft,
                onChange: (e) => setStartDraft(e.target.value),
                style: { ...inpS, flex: '1 1 110px', colorScheme: 'dark' },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
              !departmentProfile && supervisorList.length > 0
                ? /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      value: supDraft,
                      onChange: function (e) {
                        setSupDraft(e.target.value);
                      },
                      style: { ...inpS, flex: '1 1 160px' },
                    },
                    /*#__PURE__*/ React.createElement('option', { value: '' }, '-- No Supervisor --'),
                    supervisorList.map(function (s) {
                      return /*#__PURE__*/ React.createElement('option', { key: s, value: s }, s);
                    })
                  )
                : /*#__PURE__*/ React.createElement('input', {
                    'aria-label': 'Supervisor',
                    value: supDraft,
                    onChange: (e) => setSupDraft(e.target.value),
                    placeholder: 'Supervisor name\u2026',
                    maxLength: departmentProfile ? 120 : undefined,
                    style: { ...inpS, flex: '1 1 160px' },
                  }),
              departmentProfile && React.createElement('input', {
                'aria-label': 'Department role', placeholder: 'Department role', value: roleDraft, maxLength: 120,
                style: { ...inpS, flex: '1 1 150px' }, onChange: (event) => setRoleDraft(event.target.value),
              }),
              /*#__PURE__*/ React.createElement('input', {
                value: emailDraft,
                onChange: (e) => setEmailDraft(e.target.value),
                placeholder: 'email@dmp.com',
                style: { ...inpS, flex: '1 1 180px' },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  marginBottom: 10,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
                'DISC:'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                ['D', 'I', 'S', 'C', 'DI', 'IS', 'SC', 'CD'].map((v) =>
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      key: v,
                      onClick: () => setDiscDraft(discDraft === v ? '' : v),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '3px 9px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: `1px solid ${discDraft === v ? C.pu : C.bo}`,
                        background: discDraft === v ? C.pu + '22' : C.ca,
                        color: discDraft === v ? C.pu : C.mu,
                      },
                    },
                    v
                  )
                ),
                /*#__PURE__*/ React.createElement('input', {
                  value: discDraft,
                  onChange: (e) => setDiscDraft(e.target.value),
                  placeholder: 'Custom\u2026',
                  style: { ...inpS, width: 80, padding: '3px 8px', fontSize: 11 },
                })
              )
            ),
            hire.hireType === 'penmac' &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { borderTop: '1px solid ' + C.or + '44', paddingTop: 10, marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 2, marginBottom: 8 },
                  },
                  '\uD83D\uDCCB PENMAC'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: '1 1 140px' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                      'PENMAC HIRE DATE (Day 1)'
                    ),
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: penmacHireDateDraft,
                      onChange: (e) => setPenmacHireDateDraft(e.target.value),
                      style: {
                        width: '100%',
                        fontFamily: MO,
                        fontSize: 11,
                        background: C.bg,
                        color: C.tx,
                        border: '1px solid ' + C.bo,
                        borderRadius: 5,
                        padding: '5px 8px',
                        colorScheme: 'dark',
                      },
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: '1 1 140px' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                      'DMP HIRE DATE'
                    ),
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: dmpHireDateDraft,
                      onChange: (e) => setDmpHireDateDraft(e.target.value),
                      style: {
                        width: '100%',
                        fontFamily: MO,
                        fontSize: 11,
                        background: C.bg,
                        color: C.tx,
                        border: '1px solid ' + C.bo,
                        borderRadius: 5,
                        padding: '5px 8px',
                        colorScheme: 'dark',
                      },
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: '1 1 100px' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                      'ELIGIBLE HOURS'
                    ),
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'number',
                      value: penmacEligHoursDraft,
                      onChange: (e) => setPenmacEligHoursDraft(e.target.value),
                      style: {
                        width: '100%',
                        fontFamily: MO,
                        fontSize: 11,
                        background: C.bg,
                        color: C.tx,
                        border: '1px solid ' + C.bo,
                        borderRadius: 5,
                        padding: '5px 8px',
                      },
                    })
                  )
                )
              ),
            !isSpecialized &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 200px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.gr,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    '\u2705 DOING WELL'
                  ),
                  /*#__PURE__*/ React.createElement('textarea', {
                    value: wellDraft,
                    onChange: (e) => setWellDraft(e.target.value),
                    placeholder: 'What are they doing well\u2026',
                    rows: 3,
                    style: { ...inpS, width: '100%', resize: 'vertical', fontSize: 11, lineHeight: 1.5 },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: '1 1 200px' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.yl,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    '\u26A0\uFE0F AREAS TO DEVELOP'
                  ),
                  /*#__PURE__*/ React.createElement('textarea', {
                    value: improveDraft,
                    onChange: (e) => setImproveDraft(e.target.value),
                    placeholder: 'Areas to develop\u2026',
                    rows: 3,
                    style: { ...inpS, width: '100%', resize: 'vertical', fontSize: 11, lineHeight: 1.5 },
                  })
                )
              ),
            hire.status !== 'inactive' && !departmentProfile &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { borderTop: '1px solid ' + C.bo, paddingTop: 10, marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 2, marginBottom: 8 },
                  },
                  '\uD83C\uDFE2 DEPARTMENT'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                    'EMPLOYMENT'
                  ),
                  [
                    ['full', 'Full Time'],
                    ['part', 'Part Time'],
                  ].map(function (pair) {
                    var on = employmentDraft === pair[0];
                    return /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: pair[0],
                        onClick: function () {
                          setEmploymentDraft(pair[0]);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 10px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: '1px solid ' + (on ? C.pu : C.bo),
                          background: on ? C.pu + '22' : C.ca,
                          color: on ? C.pu : C.mu,
                        },
                      },
                      pair[1]
                    );
                  })
                ),
                employmentDraft !== 'part' &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: '1 1 140px' } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                        'SHIFT START'
                      ),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'time',
                        value: shiftStartDraft || '',
                        onChange: (e) => setShiftStartDraft(e.target.value),
                        style: { ...inpS, width: '100%', fontSize: 11, colorScheme: 'dark' },
                      })
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: '1 1 140px' } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                        'SHIFT END'
                      ),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'time',
                        value: shiftEndDraft || '',
                        onChange: (e) => setShiftEndDraft(e.target.value),
                        style: { ...inpS, width: '100%', fontSize: 11, colorScheme: 'dark' },
                      })
                    )
                  ),
                employmentDraft !== 'part' &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginBottom: 8 } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.yl,
                          letterSpacing: 1,
                          marginBottom: 5,
                        },
                      },
                      '\u23F3 SCHEDULED SHIFT CHANGES'
                    ),
                    shiftHistoryDraft.length === 0 &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 6 } },
                        'No future shift changes scheduled.'
                      ),
                    shiftHistoryDraft
                      .slice()
                      .sort(function (a, b) {
                        return a.effective.localeCompare(b.effective);
                      })
                      .map(function (entry) {
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: entry.id,
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 4,
                              padding: '4px 6px',
                              background: C.ca,
                              borderRadius: 4,
                              border: '1px solid ' + C.bo,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 10, color: C.tx, flex: 1 } },
                            entry.effective,
                            ' \u2014 ',
                            fmtTime(entry.start) || '?',
                            ' to ',
                            fmtTime(entry.end) || '?'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: function () {
                                setShiftHistoryDraft(function (p) {
                                  return p.filter(function (e) {
                                    return e.id !== entry.id;
                                  });
                                });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '2px 7px',
                                borderRadius: 3,
                                cursor: 'pointer',
                                border: '1px solid ' + C.rd,
                                background: C.rd + '22',
                                color: C.rd,
                              },
                            },
                            'Remove'
                          )
                        );
                      }),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { flex: '1 1 110px' } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                          'EFFECTIVE DATE'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'date',
                          value: newShiftEff,
                          onChange: function (e) {
                            setNewShiftEff(e.target.value);
                          },
                          style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                        })
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { flex: '1 1 90px' } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                          'NEW START'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'time',
                          value: newShiftS,
                          onChange: function (e) {
                            setNewShiftS(e.target.value);
                          },
                          style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                        })
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { flex: '1 1 90px' } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                          'NEW END'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'time',
                          value: newShiftE,
                          onChange: function (e) {
                            setNewShiftE(e.target.value);
                          },
                          style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                        })
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', alignItems: 'flex-end' } },
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function () {
                              if (!newShiftEff || !newShiftS || !newShiftE) return;
                              var entry = {
                                id: nid(),
                                effective: newShiftEff,
                                start: newShiftS,
                                end: newShiftE,
                              };
                              setShiftHistoryDraft(function (p) {
                                return [...p, entry];
                              });
                              setNewShiftEff('');
                              setNewShiftS('');
                              setNewShiftE('');
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '5px 12px',
                              borderRadius: 4,
                              cursor: 'pointer',
                              border: '1px solid ' + C.te,
                              background: C.te + '22',
                              color: C.te,
                            },
                          },
                          'Add'
                        )
                      )
                    )
                  ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      marginBottom: 8,
                      padding: '8px 10px',
                      background: C.ca,
                      border: '1px solid ' + C.pu + '44',
                      borderRadius: 6,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.pu,
                        letterSpacing: 1,
                        marginBottom: 6,
                      },
                    },
                    employmentDraft === 'part'
                      ? '🗓 PART-TIME SCHEDULE — any day with no entry is OFF'
                      : '🗓 DAY-SPECIFIC TIMES (optional) — days with no entry use the regular shift above'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 4 } },
                    'WEEKLY DEFAULT (optional)'
                  ),
                  [0, 1, 2, 3, 4, 5, 6].map(function (d) {
                    var pp = ptPatternDraft[d] || {};
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      { key: d, style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 } },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 10, color: C.tx, width: 30 } },
                        PT_DOW[d]
                      ),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'time',
                        value: pp.start || '',
                        onChange: function (e) {
                          setPtPat(d, 'start', e.target.value);
                        },
                        style: { ...inpS, width: 110, fontSize: 10, colorScheme: 'dark' },
                      }),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                        'to'
                      ),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'time',
                        value: pp.end || '',
                        onChange: function (e) {
                          setPtPat(d, 'end', e.target.value);
                        },
                        style: { ...inpS, width: 110, fontSize: 10, colorScheme: 'dark' },
                      }),
                      (pp.start || pp.end) &&
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function () {
                              setPtPatternDraft(function (p) {
                                var o = { ...p };
                                delete o[d];
                                return o;
                              });
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '2px 6px',
                              borderRadius: 3,
                              cursor: 'pointer',
                              border: '1px solid ' + C.bo,
                              background: 'transparent',
                              color: C.mu,
                            },
                          },
                          'Clear'
                        )
                    );
                  }),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, margin: '8px 0 4px' } },
                    'SPECIFIC DATES (override the weekly default; past dates allowed)'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { maxHeight: 150, overflowY: 'auto', marginBottom: 4 } },
                    Object.keys(ptDaysDraft).length === 0 &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                        'No specific dates set.'
                      ),
                    Object.keys(ptDaysDraft)
                      .sort()
                      .map(function (dt) {
                        var ov = ptDaysDraft[dt] || {};
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: dt,
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 3,
                              padding: '3px 6px',
                              background: C.su,
                              borderRadius: 4,
                              border: '1px solid ' + C.bo,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: { fontFamily: MO, fontSize: 10, color: ov.off ? C.mu : C.tx, flex: 1 },
                            },
                            dt,
                            ' (',
                            PT_DOW[new Date(dt + 'T12:00:00').getDay()],
                            ') \u2014 ',
                            ov.off ? 'OFF' : (fmtTime(ov.start) || '?') + ' to ' + (fmtTime(ov.end) || '?')
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: function () {
                                setPtNewDate(dt);
                                setPtNewOff(!!ov.off);
                                setPtNewStart(ov.start || '');
                                setPtNewEnd(ov.end || '');
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '2px 7px',
                                borderRadius: 3,
                                cursor: 'pointer',
                                border: '1px solid ' + C.te,
                                background: C.te + '22',
                                color: C.te,
                              },
                            },
                            'Edit'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: function () {
                                setPtDaysDraft(function (p) {
                                  var o = { ...p };
                                  delete o[dt];
                                  return o;
                                });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '2px 7px',
                                borderRadius: 3,
                                cursor: 'pointer',
                                border: '1px solid ' + C.rd,
                                background: C.rd + '22',
                                color: C.rd,
                              },
                            },
                            'Remove'
                          )
                        );
                      })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'flex-end' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: '1 1 120px' } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                        'DATE'
                      ),
                      /*#__PURE__*/ React.createElement('input', {
                        type: 'date',
                        value: ptNewDate,
                        onChange: function (e) {
                          setPtNewDate(e.target.value);
                        },
                        style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                      })
                    ),
                    !ptNewOff &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { flex: '1 1 90px' } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                          'START'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'time',
                          value: ptNewStart,
                          onChange: function (e) {
                            setPtNewStart(e.target.value);
                          },
                          style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                        })
                      ),
                    !ptNewOff &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { flex: '1 1 90px' } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                          'END'
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'time',
                          value: ptNewEnd,
                          onChange: function (e) {
                            setPtNewEnd(e.target.value);
                          },
                          style: { ...inpS, width: '100%', fontSize: 10, colorScheme: 'dark' },
                        })
                      ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function () {
                          setPtNewOff(!ptNewOff);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '5px 10px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: '1px solid ' + (ptNewOff ? C.rd : C.bo),
                          background: ptNewOff ? C.rd + '22' : C.ca,
                          color: ptNewOff ? C.rd : C.mu,
                        },
                      },
                      'OFF'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function () {
                          if (!ptNewDate) return;
                          if (!ptNewOff && (!ptNewStart || !ptNewEnd)) return;
                          var entry = ptNewOff ? { off: true } : { start: ptNewStart, end: ptNewEnd };
                          setPtDaysDraft(function (p) {
                            var o = { ...p };
                            o[ptNewDate] = entry;
                            return o;
                          });
                          setPtNewDate('');
                          setPtNewStart('');
                          setPtNewEnd('');
                          setPtNewOff(false);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '5px 12px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: '1px solid ' + C.te,
                          background: C.te + '22',
                          color: C.te,
                        },
                      },
                      'Set'
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, margin: '8px 0 4px' } },
                    'NEXT 14 DAYS (preview)'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                    Array.from({ length: 14 }, function (_, i) {
                      var dd = new Date();
                      dd.setDate(dd.getDate() + i);
                      var iso =
                        dd.getFullYear() +
                        '-' +
                        String(dd.getMonth() + 1).padStart(2, '0') +
                        '-' +
                        String(dd.getDate()).padStart(2, '0');
                      var sh = getShiftFor(
                        {
                          employmentType: employmentDraft,
                          ptPattern: ptPatternDraft,
                          ptDays: ptDaysDraft,
                          shiftStart: shiftStartDraft,
                          shiftEnd: shiftEndDraft,
                          shiftHistory: shiftHistoryDraft,
                        },
                        iso
                      );
                      var on = !!(sh.start && sh.end);
                      return /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          key: iso,
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '2px 6px',
                            borderRadius: 3,
                            border: '1px solid ' + (on ? C.te + '66' : C.bo),
                            color: on ? C.te : C.mu,
                            background: on ? C.te + '11' : 'transparent',
                          },
                        },
                        PT_DOW[dd.getDay()] +
                          ' ' +
                          (dd.getMonth() + 1) +
                          '/' +
                          dd.getDate() +
                          ': ' +
                          (on ? fmtTime(sh.start) + '–' + fmtTime(sh.end) : 'Off')
                      );
                    })
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginBottom: 8 } },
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
                    'QUEUES'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 5 } },
                    QUEUES.map((q) => {
                      const active = nz(((queuesDraft || {})[q.id] || {}).active, false);
                      const qdate = ((queuesDraft || {})[q.id] || {}).date || '';
                      const isSme = smeDraft.indexOf(q.id) !== -1;
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        { key: q.id, style: { display: 'flex', alignItems: 'center', gap: 8 } },
                        active &&
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: function () {
                                setSmeDraft(function (p) {
                                  return isSme
                                    ? p.filter(function (id) {
                                        return id !== q.id;
                                      })
                                    : [...p, q.id];
                                });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '2px 7px',
                                borderRadius: 3,
                                cursor: 'pointer',
                                border: '1px solid ' + (isSme ? C.te : C.bo),
                                background: isSme ? C.te + '22' : C.ca,
                                color: isSme ? C.te : C.mu,
                                flexShrink: 0,
                              },
                            },
                            'SME'
                          ),
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () =>
                              setQueuesDraft((p) => ({
                                ...p,
                                [q.id]: {
                                  active: !active,
                                  date: !active ? localISO() : ((p || {})[q.id] || {}).date || null,
                                },
                              })),
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '3px 10px',
                              borderRadius: 4,
                              cursor: 'pointer',
                              border: `1px solid ${active ? C.bl : C.bo}`,
                              background: active ? C.bl + '22' : C.ca,
                              color: active ? C.bl : C.mu,
                              minWidth: 130,
                              textAlign: 'left',
                            },
                          },
                          active ? '✓' : ' ',
                          ' ',
                          q.label
                        ),
                        active &&
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'date',
                            value: qdate,
                            onChange: (e) =>
                              setQueuesDraft((p) => ({
                                ...p,
                                [q.id]: { ...p[q.id], date: e.target.value },
                              })),
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.ca,
                              border: '1px solid ' + C.bo,
                              borderRadius: 4,
                              padding: '2px 6px',
                              color: C.tx,
                              outline: 'none',
                              colorScheme: 'dark',
                            },
                          }),
                        active &&
                          qdate &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                            'since ',
                            new Date(qdate + 'T12:00:00').toLocaleDateString('en-US', {
                              month: 'numeric',
                              day: 'numeric',
                              year: '2-digit',
                            })
                          )
                      );
                    }),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 8, marginTop: 4 } },
                      hire.status !== 'prehire' &&
                        /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: () => setTrainingDraft((p) => !p),
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '3px 7px',
                              borderRadius: 4,
                              cursor: 'pointer',
                              border: `1px solid ${trainingDraft ? C.pu : C.bo}`,
                              background: trainingDraft ? C.pu + '22' : C.ca,
                              color: trainingDraft ? C.pu : C.mu,
                            },
                          },
                          '\uD83C\uDF93 Training'
                        )
                    )
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginBottom: 8 } },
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
                    'ADDITIONAL ROLES'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                    ADDITIONAL_ROLES.map((r) => {
                      const on = nz((addRolesDraft || {})[r.id], false);
                      return /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          key: r.id,
                          onClick: () => setAddRolesDraft((p) => ({ ...p, [r.id]: !on })),
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '3px 7px',
                            borderRadius: 4,
                            cursor: 'pointer',
                            border: `1px solid ${on ? C.pu : C.bo}`,
                            background: on ? C.pu + '22' : C.ca,
                            color: on ? C.pu : C.mu,
                          },
                        },
                        r.label
                      );
                    })
                  )
                )
              ),
            hire.status !== 'inactive' && /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: '1 1 200px' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.rd,
                          letterSpacing: 1,
                          marginBottom: 4,
                        },
                      },
                      '\u26A0\uFE0F CURRENT ISSUES'
                    ),
                    /*#__PURE__*/ React.createElement('textarea', {
                      value: currentIssuesDraft,
                      onChange: (e) => setCurrentIssuesDraft(e.target.value),
                      placeholder: 'Any active issues\u2026',
                      rows: 2,
                      style: { ...inpS, width: '100%', resize: 'vertical', fontSize: 11, lineHeight: 1.5 },
                    })
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { flex: '1 1 200px' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          color: C.yl,
                          letterSpacing: 1,
                          marginBottom: 4,
                        },
                      },
                      '\uD83D\uDCDA TRAINING NEEDS'
                    ),
                    /*#__PURE__*/ React.createElement('textarea', {
                      value: trainingNeedsDraft,
                      onChange: (e) => setTrainingNeedsDraft(e.target.value),
                      placeholder: 'Skills to develop\u2026',
                      rows: 2,
                      style: { ...inpS, width: '100%', resize: 'vertical', fontSize: 11, lineHeight: 1.5 },
                    })
                  )
                ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8 } },
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: commitProfile, style: { fontSize: 11, padding: '5px 14px' } },
                'Save'
              ),
              /*#__PURE__*/ React.createElement(
                Btn,
                { onClick: () => setEditProfile(false), style: { fontSize: 11 } },
                'Cancel'
              )
            )
          )
        : /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: 8,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              null,
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    marginBottom: 3,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 15, fontWeight: 'bold', color: C.tx } },
                  hire.name
                ),
                hire.discProfile &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '1px 7px',
                        borderRadius: 3,
                        border: '1px solid ' + C.pu + '55',
                        color: C.pu,
                        background: C.pu + '11',
                      },
                    },
                    'DISC: ',
                    hire.discProfile
                  ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 7px',
                      borderRadius: 3,
                      border: `1px solid ${hire.status === 'active' ? C.gr : hire.status === 'trainee' ? C.pu : hire.status === 'prehire' ? C.yl : C.mu}44`,
                      color:
                        hire.status === 'active'
                          ? C.gr
                          : hire.status === 'trainee'
                            ? C.pu
                            : hire.status === 'prehire'
                              ? C.yl
                              : C.mu,
                    },
                    title:
                      hire.status === 'prehire'
                        ? 'Pre-Hire'
                        : hire.status === 'trainee'
                          ? 'Trainee'
                          : hire.status,
                  },
                  hire.status === 'prehire'
                    ? '🕐 Pre-Hire'
                    : hire.status === 'trainee'
                      ? '🎓 Trainee'
                      : hire.status
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                hire.status === 'prehire'
                  ? 'Starts ' + fmtShortDate(hire.startDate)
                  : 'Started ' + fmtShortDate(hire.startDate),
                profileSupervisor ? ' · Supervisor: ' + profileSupervisor : '',
                departmentProfile?.role ? ' · ' + departmentProfile.role : '',
                hire.email ? ' · ' + hire.email : '',
                isTrainee ? ' · ' + phaseLabel(hire) : ''
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
              hire.status === 'prehire' &&
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => {
                      if (window.confirm('Move ' + hire.name + ' to Trainee status now?'))
                        onUpdate({ ...hire, status: 'trainee' });
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      fontWeight: 'bold',
                      padding: '5px 12px',
                      background: C.yl + '22',
                      border: '1px solid ' + C.yl,
                      borderRadius: 6,
                      color: C.yl,
                      cursor: 'pointer',
                    },
                  },
                  '\uD83C\uDF93 Move to Trainee'
                ),
              /*#__PURE__*/ React.createElement(
                Btn,
                { onClick: () => openProfileEditor(), style: { fontSize: 11, padding: '5px 10px' } },
                '\u270E Profile'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyReport();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copied ? C.gr + '22' : C.ca,
                    border: `1px solid ${copied ? C.gr : C.bo}`,
                    borderRadius: 6,
                    color: copied ? C.gr : C.tx,
                    cursor: 'pointer',
                    transition: 'all .3s',
                  },
                },
                copied ? '✓ COPIED' : '📤 Copy Report'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function (e) {
                    flash(e);
                    copyDaysFeedback();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: C.ca,
                    border: '1px solid ' + C.pu + '66',
                    borderRadius: 6,
                    color: C.pu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                  },
                },
                'Feedback'
              )
            )
          )
    ),
    isTrainee &&
      !showTraining &&
      /*#__PURE__*/ React.createElement(
        'div',
        { style: { background: C.su, borderBottom: '1px solid ' + C.bo, padding: '12px 16px' } },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { fontFamily: MO, fontSize: 9, color: C.or, letterSpacing: 2, marginBottom: 10 } },
          '\uD83D\uDCCA PROGRESS SNAPSHOT'
        ),
        /*#__PURE__*/ React.createElement(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 } },
          [
            [`📋 Days`, `${daysComp}/${totalDays}`, daysPct >= 100 ? C.gr : C.or, `${daysPct}%`],
            [
              `📞 Calls`,
              `${mockCallsDoneCount(hire)}/${mockGoal}`,
              mockPct >= 100 ? C.gr : C.or,
              `${mockPct}%`,
            ],
            [
              `🤝 Buddy`,
              `${buddyCalls.length}/${buddyGoal}`,
              buddyPct >= 100 ? C.gr : C.bl,
              `${buddyPct}%`,
            ],
            [`📌 Notes`, `${hire.notes.length}`, '', ''],
          ].map(([label, val, col, pct]) =>
            /*#__PURE__*/ React.createElement(
              'div',
              {
                key: label,
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                  minWidth: 80,
                  flex: '1 1 80px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                label
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 13, fontWeight: 'bold', color: col || C.tx } },
                val,
                pct &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 10, color: col, marginLeft: 4 } },
                    pct
                  )
              )
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 6,
                padding: '6px 10px',
                minWidth: 80,
                flex: '1 1 80px',
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
              '\uD83D\uDCDD Homework'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 13,
                  fontWeight: 'bold',
                  color: hwDoneCount === hwEnabledDays.length && hwEnabledDays.length > 0 ? C.gr : C.tx,
                },
              },
              hwDoneCount,
              '/',
              hwEnabledDays.length
            )
          )
        ),
        (quizAvg != null || finalQuizPct != null) &&
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 6,
                flexWrap: 'wrap',
                marginBottom: hire.doingWell || hire.areasOfImprovement ? 10 : 0,
              },
            },
            quizAvg != null &&
              [
                ['Avg Quiz', quizAvg],
                [' High', quizHigh],
                ['Low', quizLow],
              ].map(([label, val]) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: label,
                    style: {
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 6,
                      padding: '6px 10px',
                      flex: '1 1 60px',
                      minWidth: 60,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                    label
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 13,
                        fontWeight: 'bold',
                        color: val >= 90 ? C.gr : val >= 70 ? C.yl : C.rd,
                      },
                    },
                    val,
                    '%'
                  )
                )
              ),
            finalQuizPct != null &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    background: C.ca,
                    border: '1px solid ' + C.or + '44',
                    borderRadius: 6,
                    padding: '6px 10px',
                    flex: '1 1 80px',
                    minWidth: 80,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.or, marginBottom: 2 } },
                  '\uD83C\uDFC1 Final Quiz'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 13,
                      fontWeight: 'bold',
                      color: finalQuizPct >= 90 ? C.gr : finalQuizPct >= 75 ? C.yl : C.rd,
                    },
                  },
                  finalQuizPct,
                  '% ',
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontSize: 10, color: C.mu } },
                    '(',
                    hire.finalQuizCorrect,
                    '/',
                    hire.finalQuizTotal,
                    ')'
                  )
                )
              )
          ),
        (hire.doingWell || hire.areasOfImprovement) &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            hire.doingWell &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    flex: '1 1 200px',
                    background: C.gr + '0d',
                    border: '1px solid ' + C.gr + '33',
                    borderRadius: 6,
                    padding: '8px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 1, marginBottom: 4 },
                  },
                  '\u2705 DOING WELL'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.tx,
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                    },
                  },
                  hire.doingWell
                )
              ),
            hire.areasOfImprovement &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    flex: '1 1 200px',
                    background: C.yl + '0d',
                    border: '1px solid ' + C.yl + '33',
                    borderRadius: 6,
                    padding: '8px 10px',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 1, marginBottom: 4 },
                  },
                  '\u26A0\uFE0F AREAS TO DEVELOP'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: C.tx,
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                    },
                  },
                  hire.areasOfImprovement
                )
              )
          )
      ),
    (hire.status === 'active' ||
      hire.status === 'trainee' ||
      hire.status === 'prehire' ||
      hire.status === 'inactive') &&
      (() => {
        const teamColor = departmentProfile ? C.bl : teamHex(hire.team || 'none') || C.mu;
        const activeQueues = QUEUES.filter((q) => ((hire.queues || {})[q.id] || {}).active);
        const activeRoles = departmentProfile ? [] : ADDITIONAL_ROLES.filter((r) => (hire.additionalRoles || {})[r.id]);
        const shiftText = departmentProfile ? departmentProfile.shift
          : hire.employmentType === 'part' ? 'Part-time · by day' : fmtShift(hire.shiftStart, hire.shiftEnd);
        const seatLabel = departmentProfile ? departmentProfile.seat : hire.seatId;
        return /*#__PURE__*/ React.createElement(
          'div',
          { style: { background: C.su, borderBottom: '1px solid ' + C.bo, padding: '12px 16px' } },
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 2, marginBottom: 10 } },
            '\uD83C\uDFE2 DEPARTMENT INFO'
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                  flex: '1 1 100px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                'SUPERVISOR'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 12, fontWeight: 'bold', color: teamColor } },
                profileSupervisor || 'Unassigned'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                  flex: '1 1 100px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                'SHIFT'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 12,
                    fontWeight: 'bold',
                    color: shiftText ? C.tx : C.mu,
                  },
                },
                shiftText || 'Not set'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '6px 10px',
                  flex: '1 1 100px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 2 } },
                'SEAT'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 12,
                    fontWeight: 'bold',
                    color: seatLabel ? C.tx : C.mu,
                  },
                },
                seatLabel || 'Unassigned'
              )
            ),
            !departmentProfile && /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  padding: '8px 12px',
                  flex: '2 1 200px',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 6 } },
                'QUEUES (',
                activeQueues.length,
                ')'
              ),
              activeQueues.length === 0
                ? /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        color: C.mu,
                        display: 'block',
                        marginBottom: 6,
                      },
                    },
                    'None active'
                  )
                : /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8 } },
                    activeQueues.map((q) => {
                      const qdate = ((hire.queues || {})[q.id] || {}).date;
                      const isSme = (hire.smeQueues || []).indexOf(q.id) !== -1;
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          key: q.id,
                          style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
                        },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              display: 'flex',
                              alignItems: 'center',
                              gap: 5,
                              fontFamily: MO,
                              fontSize: 10,
                              color: C.bl,
                            },
                          },
                          '\u2713 ',
                          q.label,
                          isSme &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 8,
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  background: C.te + '22',
                                  border: '1px solid ' + C.te + '55',
                                  color: C.te,
                                },
                              },
                              'SME'
                            )
                        ),
                        qdate &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                            'since ',
                            new Date(qdate + 'T12:00:00').toLocaleDateString('en-US', {
                              month: 'numeric',
                              day: 'numeric',
                              year: '2-digit',
                            })
                          )
                      );
                    })
                  ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => onUpdate(toggleTrainingStatus(hire)),
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      padding: '2px 7px',
                      borderRadius: 3,
                      cursor: 'pointer',
                      border: '1px solid ' + (hire.status === 'trainee' ? C.pu : C.bo),
                      background: hire.status === 'trainee' ? C.pu + '22' : C.ca,
                      color: hire.status === 'trainee' ? C.pu : C.mu,
                      transition: 'all .15s',
                    },
                  },
                  '\uD83C\uDF93 Training'
                )
              )
            )
          ),
          activeRoles.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: hire.currentIssues || hire.trainingNeeds ? 10 : 0 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 4 } },
                'ADDITIONAL ROLES'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                activeRoles.map((r) =>
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      key: r.id,
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 6px',
                        borderRadius: 3,
                        background: C.pu + '22',
                        border: '1px solid ' + C.pu + '44',
                        color: C.pu,
                      },
                    },
                    r.label
                  )
                )
              )
            ),
          (hire.currentIssues || hire.trainingNeeds) &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              hire.currentIssues &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      flex: '1 1 200px',
                      background: C.rd + '0d',
                      border: '1px solid ' + C.rd + '33',
                      borderRadius: 6,
                      padding: '8px 10px',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.rd,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    '\u26A0\uFE0F CURRENT ISSUES'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        color: C.tx,
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                      },
                    },
                    hire.currentIssues
                  )
                ),
              hire.trainingNeeds &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      flex: '1 1 200px',
                      background: C.yl + '0d',
                      border: '1px solid ' + C.yl + '33',
                      borderRadius: 6,
                      padding: '8px 10px',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.yl,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    '\uD83D\uDCDA TRAINING NEEDS'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        color: C.tx,
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                      },
                    },
                    hire.trainingNeeds
                  )
                )
            )
        );
      })(),
    (() => {
      const agentDisc = (hire.discProfile || '').trim().toUpperCase();
      const agentPrimary = agentDisc[0];
      if (!agentDisc || !['D', 'I', 'S', 'C'].includes(agentPrimary)) return null;
      const viewerPrimary = (discViewer.disc || 'I')[0].toUpperCase();
      const g =
        (DISC_MATRIX[viewerPrimary] || DISC_MATRIX['I'])[agentPrimary] || DISC_MATRIX['I'][agentPrimary];
      const agentColor = { D: C.rd, I: C.or, S: C.gr, C: C.bl }[agentPrimary] || C.mu;
      const viewerColor = { D: C.rd, I: C.or, S: C.gr, C: C.bl }[viewerPrimary] || C.mu;
      const viewers = [{ name: 'Viewer', fullName: 'Viewer', disc: 'I' }].concat(
        supervisorAgents
          .filter(function (a) {
            return a.status !== 'inactive';
          })
          .map(function (a) {
            return {
              name: (a.name || '').split(' ')[0],
              fullName: a.name || '',
              disc: (a.discProfile || 'I').trim().toUpperCase(),
            };
          })
      );
      function copyRichText() {
        var gr2 = '#22c55e';
        var yl2 = '#eab308';
        var or2 = '#f97316';
        var bg2 = '#1c1f2b';
        var tx2 = '#e8ebf4';
        var bo2 = '#252836';
        var cardStyle =
          'display:inline-block;width:31%;min-width:160px;vertical-align:top;background:' +
          bg2 +
          ';border-radius:8px;padding:14px 16px;margin:0 1%;';
        var viewerFullName = discViewer.fullName || discViewer.name;
        var subject =
          'DISC Interaction Guide \u2014 ' +
          viewerFullName +
          ' (' +
          viewerPrimary +
          ') & ' +
          hire.name +
          ' (' +
          agentPrimary +
          ')';
        var html =
          '<div style="font-family:Courier New,monospace;font-size:12px;color:#8b90a8;margin-bottom:12px;padding:6px 10px;background:#1c1f2b;border-radius:5px;border:1px solid #252836;">Subject: ' +
          subject +
          '</div>' +
          '<div style="font-family:Courier New,monospace;background:#111318;padding:20px;border-radius:10px;max-width:680px;">' +
          '<div style="font-size:11px;color:#8b90a8;letter-spacing:2px;margin-bottom:4px;">DISC INTERACTION GUIDE</div>' +
          '<div style="font-size:18px;font-weight:bold;color:' +
          tx2 +
          ';margin-bottom:4px;">' +
          discViewer.name +
          ' <span style="color:' +
          viewerColor +
          ';">' +
          viewerPrimary +
          '</span> &harr; ' +
          hire.name.split(' ')[0] +
          ' <span style="color:' +
          agentColor +
          ';">' +
          agentPrimary +
          '</span></div>' +
          '<div style="font-size:11px;color:#8b90a8;margin-bottom:16px;">How ' +
          discViewer.name +
          ' (DISC: ' +
          viewerPrimary +
          ') can best work with ' +
          hire.name +
          ' (DISC: ' +
          agentPrimary +
          ')</div>' +
          '<div style="margin-bottom:12px;">' +
          '<div style="' +
          cardStyle +
          'border:1px solid ' +
          gr2 +
          '44;">' +
          '<div style="font-size:10px;font-weight:bold;color:' +
          gr2 +
          ';letter-spacing:1px;margin-bottom:8px;">STRENGTHS</div>' +
          '<div style="font-size:12px;color:' +
          tx2 +
          ';line-height:1.7;">' +
          g.strengths +
          '</div></div>' +
          '<div style="' +
          cardStyle +
          'border:1px solid ' +
          yl2 +
          '44;">' +
          '<div style="font-size:10px;font-weight:bold;color:' +
          yl2 +
          ';letter-spacing:1px;margin-bottom:8px;">STRUGGLES</div>' +
          '<div style="font-size:12px;color:' +
          tx2 +
          ';line-height:1.7;">' +
          g.struggles +
          '</div></div>' +
          '<div style="' +
          cardStyle +
          'border:1px solid ' +
          or2 +
          '44;">' +
          '<div style="font-size:10px;font-weight:bold;color:' +
          or2 +
          ';letter-spacing:1px;margin-bottom:8px;">STRATEGIES</div>' +
          '<div style="font-size:12px;color:' +
          tx2 +
          ';line-height:1.7;">' +
          g.strategies +
          '</div></div>' +
          '</div>' +
          '<div style="font-size:10px;color:#8b90a8;border-top:1px solid ' +
          bo2 +
          ';padding-top:10px;margin-top:4px;">Generated by DPS &mdash; Daily Planning System</div>' +
          '</div>';
        copyClipboardReport(html)
          .then(() => {
            alert('Formatted report copied to the clipboard.');
          })
          .catch(() => alert('Could not copy the report. Check your browser clipboard permissions.'));
      }
      return /*#__PURE__*/ React.createElement(
        'div',
        { style: { borderBottom: '1px solid ' + C.bo } },
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => setShowDiscGuide((p) => !p),
            style: {
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 16px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              textAlign: 'left',
            },
          },
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.pu, letterSpacing: 2 } },
            'DISC INTERACTION GUIDE'
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            {
              style: {
                fontFamily: MO,
                fontSize: 10,
                padding: '1px 7px',
                borderRadius: 3,
                border: '1px solid ' + viewerColor + '55',
                color: viewerColor,
                background: viewerColor + '11',
              },
            },
            discViewer.name +
              ' ' +
              viewerPrimary +
              ' \u2194 ' +
              hire.name.split(' ')[0] +
              ' ' +
              agentPrimary
          ),
          /*#__PURE__*/ React.createElement(
            'span',
            { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginLeft: 'auto' } },
            showDiscGuide ? 'hide' : 'show'
          )
        ),
        showDiscGuide &&
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { padding: '0 12px 14px' } },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 10,
                  flexWrap: 'wrap',
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                'View as:'
              ),
              viewers.map(function (v) {
                var vp = (v.disc || 'I')[0].toUpperCase();
                var vc = { D: C.rd, I: C.or, S: C.gr, C: C.bl }[vp] || C.mu;
                var active = v.name === discViewer.name;
                return /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    key: v.name,
                    onClick: function () {
                      setDiscViewer(v);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '2px 10px',
                      borderRadius: 10,
                      border: '1px solid ' + (active ? vc : C.bo),
                      background: active ? vc + '22' : C.ca,
                      color: active ? vc : C.mu,
                      cursor: 'pointer',
                      fontWeight: active ? 'bold' : 'normal',
                    },
                  },
                  v.name + ' (' + vp + ')'
                );
              }),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: copyRichText,
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    padding: '2px 10px',
                    borderRadius: 10,
                    border: '1px solid ' + C.te + '55',
                    background: C.te + '11',
                    color: C.te,
                    cursor: 'pointer',
                    marginLeft: 'auto',
                  },
                },
                'Copy for Email'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 0 } },
              [
                ['Strengths', g.strengths, C.gr],
                ['Struggles', g.struggles, C.yl],
                ['Strategies', g.strategies, C.or],
              ].map(function (row) {
                var label = row[0];
                var text = row[1];
                var col = row[2];
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    key: label,
                    style: {
                      flex: 1,
                      background: C.bg,
                      border: '1px solid ' + col + '33',
                      borderRadius: 7,
                      padding: '10px 12px',
                      margin: '0 4px',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        fontWeight: 'bold',
                        color: col,
                        letterSpacing: 1,
                        marginBottom: 6,
                      },
                    },
                    label
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 11, color: C.tx, lineHeight: 1.6 } },
                    text
                  )
                );
              })
            )
          )
      );
    })(),
    /*#__PURE__*/ React.createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: 0,
          borderBottom: '1px solid ' + C.bo,
          overflowX: 'auto',
          alignItems: 'center',
        },
      },
      (showTabs
        ? [
            ['days', `📋 Days ${daysComp}/${totalDays} · ${daysPct}%`],
            ['mocks', `📞 Calls ${mockCallsDoneCount(hire)}/${mockGoal} · ${mockPct}%`],
            ['buddy', `🤝 Buddy ${buddyCalls.length}/${buddyGoal} · ${buddyPct}%`],
            ['eval', '📊 Eval'],
            ['notes', '📌 Notes'],
          ]
        : [['notes', '📌 Notes']]
      ).map(([k, l]) =>
        /*#__PURE__*/ React.createElement(
          'button',
          {
            key: k,
            onClick: () => setSection(k),
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '9px 16px',
              cursor: 'pointer',
              border: 'none',
              borderBottom: `2px solid ${section === k ? C.or : 'transparent'}`,
              background: 'transparent',
              color: section === k ? C.or : C.mu,
              transition: 'all .15s',
              flex: 1,
              whiteSpace: 'nowrap',
            },
          },
          l
        )
      ),
      !isTrainee &&
        /*#__PURE__*/ React.createElement(
          'button',
          {
            onClick: () => {
              setShowTraining((p) => !p);
              setSection(showTraining ? 'notes' : 'days');
            },
            style: {
              fontFamily: MO,
              fontSize: 10,
              padding: '6px 12px',
              marginLeft: 'auto',
              marginRight: 8,
              cursor: 'pointer',
              border: `1px solid ${showTraining ? C.pu : C.bo}`,
              borderRadius: 5,
              background: showTraining ? C.pu + '22' : 'transparent',
              color: showTraining ? C.pu : C.mu,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            },
          },
          showTraining ? '🎓 Hide Training' : '🎓 Training History'
        )
    ),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { padding: 16 } },
      section === 'days' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          (() => {
            const missingGate = [];
            if (daysComp < totalDays)
              missingGate.push('All ' + totalDays + ' days must be checked complete');
            outlineDays.forEach((td) => {
              const d = hire.days[td.id] || {};
              if (
                !td.finalQuiz &&
                d.showQuizToggle !== false &&
                d.hasQuiz !== false &&
                (d.quizCorrect == null || d.quizTotal == null)
              )
                missingGate.push('Day ' + td.day + ' quiz score missing');
            });
            if (hire.finalQuizCorrect == null || hire.finalQuizTotal == null)
              missingGate.push('Final quiz score missing');
            const gateOk = missingGate.length === 0;
            return /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: gateOk
                      ? () =>
                          onUpdate({
                            ...hire,
                            trainingDaysComplete: !hire.trainingDaysComplete,
                            trainingDaysCompleteDate: hire.trainingDaysComplete ? null : localISO(),
                          })
                      : null,
                    style: {
                      flexShrink: 0,
                      width: 16,
                      height: 16,
                      borderRadius: 3,
                      border: `2px solid ${hire.trainingDaysComplete ? C.gr : gateOk ? C.bo : C.mu + '44'}`,
                      background: hire.trainingDaysComplete ? C.gr + '22' : 'transparent',
                      cursor: gateOk ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: gateOk ? 1 : 0.5,
                    },
                  },
                  hire.trainingDaysComplete &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.gr, lineHeight: 1 } },
                      '\u2713'
                    )
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: hire.trainingDaysComplete ? C.gr : gateOk ? C.mu : C.mu + '88',
                    },
                  },
                  'Mark this step complete'
                ),
                hire.trainingDaysComplete &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        fontWeight: 'bold',
                        color: C.gr,
                        background: C.gr + '11',
                        border: '1px solid ' + C.gr + '44',
                        borderRadius: 4,
                        padding: '1px 8px',
                      },
                    },
                    '\u2713 Complete',
                    hire.trainingDaysCompleteDate ? ' ' + fmtShortDate(hire.trainingDaysCompleteDate) : ''
                  ),
                hire.trainingDaysComplete &&
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    value: hire.trainingDaysCompleteDate || '',
                    onChange: (e) =>
                      onUpdate({ ...hire, trainingDaysCompleteDate: e.target.value || null }),
                    title: 'Training days completion date',
                    style: { ...inpS, fontSize: 10, padding: '1px 6px', width: 112, colorScheme: 'dark' },
                  })
              ),
              !gateOk &&
                !hire.trainingDaysComplete &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: C.mu,
                      marginTop: 4,
                      paddingLeft: 24,
                      lineHeight: 1.7,
                    },
                  },
                  missingGate.map((m, i) =>
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { key: i, style: { color: C.rd + 'cc' } },
                      '\u2022 ',
                      m
                    )
                  )
                )
            );
          })(),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                marginBottom: hire.trainingDaysComplete ? 8 : 14,
              },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 11, color: C.tx, flexShrink: 0 } },
              daysComp,
              '/',
              totalDays,
              ' days complete'
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: 1, height: 5, background: C.bo, borderRadius: 3 } },
              /*#__PURE__*/ React.createElement('div', {
                style: {
                  height: '100%',
                  width: `${daysPct}%`,
                  background: daysPct >= 100 ? C.gr : C.or,
                  borderRadius: 3,
                  transition: 'width .4s',
                },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 13,
                  fontWeight: 'bold',
                  color: daysPct >= 100 ? C.gr : C.or,
                  flexShrink: 0,
                },
              },
              daysPct,
              '%'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
              '\uD83D\uDCC5 First day of training'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: hire.schedStart || '',
              onChange: (e) => setSchedStart(e.target.value),
              title:
                'Enter the first day of training to fill in an expected date (Mon-Fri) for every day. Clear it to hide the dates.',
              style: { ...inpS, fontSize: 11, padding: '3px 6px', width: 118, colorScheme: 'dark' },
            }),
            sched &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    fontWeight: 'bold',
                    color: C.bl,
                    background: C.bl + '11',
                    border: '1px solid ' + C.bl + '44',
                    borderRadius: 4,
                    padding: '1px 8px',
                  },
                },
                'Projected finish: ',
                dowShort(sched.finish),
                ' ',
                fmtShortDate(sched.finish)
              )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  flash(e);
                  copyDaysReport();
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '5px 12px',
                  background: copiedDaysReport ? C.gr + '22' : C.ca,
                  border: `1px solid ${copiedDaysReport ? C.gr : C.bo}`,
                  borderRadius: 6,
                  color: copiedDaysReport ? C.gr : C.tx,
                  cursor: 'pointer',
                  transition: 'all .3s',
                  flexShrink: 0,
                },
              },
              copiedDaysReport ? '✓ COPIED' : '📤 Copy Report'
            ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: (e) => {
                  flash(e);
                  copyOverallTrainingFeedback();
                },
                title:
                  'Copy all completed days as a combined AI-refinement prompt (skips any day not yet marked complete)',
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '5px 12px',
                  background: copiedDaysProgress ? C.pu + '22' : C.ca,
                  border: `1px solid ${copiedDaysProgress ? C.pu : C.pu + '66'}`,
                  borderRadius: 6,
                  color: C.pu,
                  cursor: 'pointer',
                  transition: 'all .3s',
                  flexShrink: 0,
                },
              },
              copiedDaysProgress ? '✓ COPIED' : '📋 Feedback'
            )
          ),
          hire.trainingDaysComplete &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copySupEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedSupEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedSupEmail ? C.gr : C.bl}`,
                    borderRadius: 6,
                    color: copiedSupEmail ? C.gr : C.bl,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedSupEmail ? '✓ COPIED' : '📧 Final Email — Supervisor'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copySubject('days', subjectDays);
                  },
                  title: 'Copy just the subject line',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 10px',
                    background: copiedSubjectStage === 'days' ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedSubjectStage === 'days' ? C.gr : C.mu}`,
                    borderRadius: 6,
                    color: copiedSubjectStage === 'days' ? C.gr : C.mu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedSubjectStage === 'days' ? '✓ COPIED' : '📋 Subject'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyAgentEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedAgentEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedAgentEmail ? C.gr : C.te}`,
                    borderRadius: 6,
                    color: copiedAgentEmail ? C.gr : C.te,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedAgentEmail ? '✓ COPIED' : '📧 Final Email — Agent'
              )
            ),
          outlineDays.map((td, tdIdx) => {
            const prevTd = tdIdx > 0 ? outlineDays[tdIdx - 1] : null;
            const d = hire.days[td.id] || {},
              isRev = td.review,
              qpct = dayQuizPct(d);
            const hasHw = d.hasHw !== false,
              hasQuiz = d.hasQuiz !== false;
            const showHwBtn = td.showHwToggle !== false || hasHw;
            const showQuizBtn = td.showQuizToggle !== false || hasQuiz;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: td.id,
                style: {
                  background: isRev ? '#1a1500' : C.ca,
                  border: `1px solid ${isRev ? C.yl + '44' : C.bo}`,
                  borderRadius: 7,
                  padding: '10px 12px',
                  marginBottom: 6,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => toggleDay(td.id),
                    style: {
                      flexShrink: 0,
                      width: 18,
                      height: 18,
                      borderRadius: 3,
                      border: `2px solid ${d.completed ? C.gr : C.bo}`,
                      background: d.completed ? C.gr + '22' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 2,
                    },
                  },
                  d.completed &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 10, color: C.gr, lineHeight: 1 } },
                      '\u2713'
                    )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 1, minWidth: 0 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          fontWeight: 'bold',
                          color: isRev ? C.yl : C.tx,
                        },
                      },
                      'Day ',
                      td.day
                    ),
                    isRev &&
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 8,
                            color: C.yl,
                            border: '1px solid ' + C.yl + '44',
                            padding: '1px 5px',
                            borderRadius: 3,
                          },
                        },
                        'REVIEW \u2605'
                      )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 3, lineHeight: 1.4 } },
                    td.topics
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, flexShrink: 0, alignItems: 'center' } },
                  !isRev &&
                    showHwBtn &&
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => toggleDayHasHw(td.id),
                        title: hasHw ? 'Disable homework for this day' : 'Enable homework for this day',
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          padding: '2px 6px',
                          borderRadius: 3,
                          cursor: 'pointer',
                          border: `1px solid ${hasHw ? C.gr + '66' : C.bo}`,
                          background: hasHw ? C.gr + '11' : C.ca,
                          color: hasHw ? C.gr : C.mu + '88',
                          transition: 'all .15s',
                        },
                      },
                      'HW'
                    ),
                  showQuizBtn &&
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => toggleDayHasQuiz(td.id),
                        title: hasQuiz ? 'Disable quiz for this day' : 'Enable quiz for this day',
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          padding: '2px 6px',
                          borderRadius: 3,
                          cursor: 'pointer',
                          border: `1px solid ${hasQuiz ? C.bl + '66' : C.bo}`,
                          background: hasQuiz ? C.bl + '11' : C.ca,
                          color: hasQuiz ? C.bl : C.mu + '88',
                          transition: 'all .15s',
                        },
                      },
                      'QZ'
                    ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setDayNotesOpen(dayNotesOpen === td.id ? null : td.id),
                      title: dayNotesOpen === td.id ? 'Hide notes' : 'Notes for this day',
                      style: {
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 13,
                        padding: '0 2px',
                        flexShrink: 0,
                        opacity: d.notes && d.notes.trim() ? 1 : 0.4,
                        color: d.notes && d.notes.trim() ? C.yl : C.mu,
                      },
                    },
                    '\uD83D\uDCDD'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setMaterialsOpen(materialsOpen === td.id ? null : td.id),
                      title: (trainDocs[td.id] || []).length
                        ? 'Print/download materials for this day'
                        : 'No materials imported for this day',
                      style: {
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 13,
                        padding: '0 2px',
                        flexShrink: 0,
                        opacity: (trainDocs[td.id] || []).length ? 1 : 0.4,
                        color: (trainDocs[td.id] || []).length ? C.gr : C.mu,
                      },
                    },
                    '\uD83D\uDDA8'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: (e) => {
                        flash(e);
                        copyDayFeedback(td.id);
                      },
                      title: 'Copy feedback prompt for Day ' + td.day + ' only',
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 6px',
                        borderRadius: 3,
                        cursor: 'pointer',
                        border: `1px solid ${C.pu}66`,
                        background: C.pu + '11',
                        color: C.pu,
                        transition: 'all .15s',
                      },
                    },
                    '\uD83D\uDCAC'
                  ),
                  d.completed &&
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'date',
                      value: d.completedDate || '',
                      onChange: (e) => setDayDate(td.id, e.target.value),
                      title: 'Completion date',
                      style: { ...inpS, fontSize: 11, padding: '2px 6px', width: 118, colorScheme: 'dark' },
                    }),
                  !d.completed &&
                    sched &&
                    (function () {
                      var isMan = sched.sources[td.id] === 'manual';
                      var dateTip = isMan
                        ? 'Manual date (locked). Press Auto to go back to the expected date.'
                        : 'Expected date. Change it to set a manual date.';
                      return /*#__PURE__*/ React.createElement(
                        React.Fragment,
                        null,
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 9, color: isMan ? C.or : C.mu } },
                          isMan ? '🔒 ' : '',
                          dowShort(sched.dates[td.id])
                        ),
                        /*#__PURE__*/ React.createElement('input', {
                          type: 'date',
                          value: sched.dates[td.id],
                          onChange: (e) => setManualDate(td.id, e.target.value),
                          title: dateTip,
                          style: {
                            ...inpS,
                            fontSize: 11,
                            padding: '2px 6px',
                            width: 118,
                            colorScheme: 'dark',
                            borderColor: isMan ? C.or : C.bo,
                            color: isMan ? C.or : C.mu,
                          },
                        }),
                        isMan &&
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => setManualDate(td.id, null),
                              title: 'Go back to the expected date',
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '2px 6px',
                                borderRadius: 3,
                                cursor: 'pointer',
                                border: '1px solid ' + C.bo,
                                background: C.ca,
                                color: C.mu,
                              },
                            },
                            'Auto'
                          )
                      );
                    })()
                )
              ),
              (hasHw || hasQuiz || td.hasReviewQuiz || (d.customSteps || []).length > 0) &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: '1px solid ' + C.bo + '55',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    },
                  },
                  (function () {
                    var slotOrder =
                      d.stepOrder ||
                      td.stepOrder ||
                      ['hw', 'quizSent', 'quiz', 'reviewQuiz'].concat(
                        (d.customSteps || []).map(function (s) {
                          return s.id;
                        })
                      );
                    return slotOrder.map(function (slotId) {
                      if (slotId === 'hw') {
                        if (!hasHw || isRev) return null;
                        if (hwPrompt === td.id)
                          return /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              key: 'hw',
                              style: {
                                display: 'flex',
                                gap: 6,
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                paddingLeft: 4,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.gr, flexShrink: 0 } },
                              '\uD83D\uDCCE HW Date:'
                            ),
                            /*#__PURE__*/ React.createElement('input', {
                              autoFocus: true,
                              type: 'date',
                              value: hwDateDraft,
                              onChange: (e) => setHwDateDraft(e.target.value),
                              style: {
                                ...inpS,
                                padding: '3px 6px',
                                fontSize: 11,
                                width: 120,
                                colorScheme: 'dark',
                                flexShrink: 0,
                              },
                            }),
                            /*#__PURE__*/ React.createElement(
                              OBtn,
                              {
                                onClick: commitHw,
                                style: { fontSize: 10, padding: '3px 10px', flexShrink: 0 },
                              },
                              '\u2713 Mark Done'
                            ),
                            /*#__PURE__*/ React.createElement(
                              Btn,
                              {
                                onClick: () => setHwPrompt(null),
                                style: { fontSize: 10, padding: '3px 8px', flexShrink: 0 },
                              },
                              '\u2715'
                            )
                          );
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: 'hw',
                            style: {
                              display: 'flex',
                              gap: 8,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              paddingLeft: 4,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => toggleHw(td.id),
                              style: {
                                flexShrink: 0,
                                width: 14,
                                height: 14,
                                borderRadius: 2,
                                border: '2px solid ' + (d.hwComplete ? C.gr : C.bo),
                                background: d.hwComplete ? C.gr + '22' : 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            },
                            d.hwComplete &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontSize: 8, color: C.gr, lineHeight: 1 } },
                                '\u2713'
                              )
                          ),
                          d.hwComplete
                            ? /*#__PURE__*/ React.createElement(
                                React.Fragment,
                                null,
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 10, color: C.gr, flex: 1 } },
                                  '\uD83D\uDCCE Day ',
                                  td.day,
                                  ' HW \u2014 done'
                                ),
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'date',
                                  value: d.hwDate || '',
                                  onChange: (e) => setHwDate(td.id, e.target.value),
                                  title: 'HW completed date',
                                  style: {
                                    ...inpS,
                                    padding: '2px 6px',
                                    fontSize: 10,
                                    width: 112,
                                    colorScheme: 'dark',
                                    flexShrink: 0,
                                  },
                                })
                              )
                            : /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                'Day ',
                                td.day,
                                ' Homework'
                              )
                        );
                      }
                      if (slotId === 'quizSent') {
                        if (!hasQuiz) return null;
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: 'quizSent',
                            style: { display: 'flex', gap: 8, alignItems: 'center', paddingLeft: 4 },
                          },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => toggleQuizSent(td.id),
                              style: {
                                flexShrink: 0,
                                width: 14,
                                height: 14,
                                borderRadius: 2,
                                border: '2px solid ' + (d.quizSent ? C.yl : C.bo),
                                background: d.quizSent ? C.yl + '22' : 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            },
                            d.quizSent &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontSize: 8, color: C.yl, lineHeight: 1 } },
                                '\u2713'
                              )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 10, color: d.quizSent ? C.yl : C.mu } },
                            'Day ',
                            td.day,
                            ' Quiz Sent'
                          )
                        );
                      }
                      if (slotId === 'quiz') {
                        if (!hasQuiz) return null;
                        if (td.finalQuiz)
                          return /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              key: 'quiz',
                              style: {
                                display: 'flex',
                                gap: 8,
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                paddingLeft: 4,
                                paddingTop: 4,
                                borderTop: '1px solid ' + C.bo,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.or, flexShrink: 0 } },
                              '\uD83C\uDFC1 Final Quiz:'
                            ),
                            /*#__PURE__*/ React.createElement('input', {
                              type: 'number',
                              min: 0,
                              step: 0.5,
                              value: fqCorrect,
                              onChange: (e) => setFqCorrect(e.target.value),
                              placeholder: '?',
                              title: 'Correct',
                              style: { ...inpS, width: 52, padding: '3px 8px', fontSize: 11 },
                            }),
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.mu, flexShrink: 0 } },
                              '/'
                            ),
                            /*#__PURE__*/ React.createElement('input', {
                              type: 'number',
                              min: 1,
                              step: 0.5,
                              value: fqTotal,
                              onChange: (e) => setFqTotal(e.target.value),
                              placeholder: '?',
                              title: 'Total',
                              style: { ...inpS, width: 52, padding: '3px 8px', fontSize: 11 },
                            }),
                            /*#__PURE__*/ React.createElement(
                              OBtn,
                              { onClick: saveFinalQuiz, style: { fontSize: 10, padding: '3px 10px' } },
                              'Save'
                            ),
                            hire.finalQuizCorrect != null &&
                              hire.finalQuizTotal != null &&
                              (() => {
                                const fp = Math.round((hire.finalQuizCorrect / hire.finalQuizTotal) * 100);
                                const b = finalQuizBadge(fp);
                                return /*#__PURE__*/ React.createElement(
                                  React.Fragment,
                                  null,
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 13,
                                        fontWeight: 'bold',
                                        color: fp >= 90 ? C.gr : fp >= 75 ? C.yl : C.rd,
                                      },
                                    },
                                    fp,
                                    '% (',
                                    hire.finalQuizCorrect,
                                    '/',
                                    hire.finalQuizTotal,
                                    ')'
                                  ),
                                  b &&
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      {
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 9,
                                          fontWeight: 'bold',
                                          color: b.color,
                                          background: b.color + '22',
                                          border: '1px solid ' + b.color + '55',
                                          borderRadius: 4,
                                          padding: '1px 5px',
                                          flexShrink: 0,
                                        },
                                      },
                                      b.label
                                    )
                                );
                              })()
                          );
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: 'quiz',
                            style: {
                              display: 'flex',
                              gap: 8,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              paddingLeft: 4,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => toggleDayQuiz(td.id),
                              style: {
                                flexShrink: 0,
                                width: 14,
                                height: 14,
                                borderRadius: 2,
                                border: '2px solid ' + (d.quizComplete ? C.bl : C.bo),
                                background: d.quizComplete ? C.bl + '22' : 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            },
                            d.quizComplete &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontSize: 8, color: C.bl, lineHeight: 1 } },
                                '\u2713'
                              )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                color: d.quizComplete ? C.bl : C.mu,
                                flexShrink: 0,
                              },
                            },
                            'Day ',
                            td.day,
                            ' Quiz'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'number',
                            min: 0,
                            step: 0.5,
                            value: d.quizCorrect != null ? String(d.quizCorrect) : '',
                            onChange: (e) => setQuizField(td.id, 'quizCorrect', e.target.value),
                            placeholder: '?',
                            title: 'Correct',
                            style: { ...inpS, width: 52, padding: '2px 6px', fontSize: 11, flexShrink: 0 },
                          }),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 10, color: C.mu, flexShrink: 0 } },
                            '/'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'number',
                            min: 1,
                            step: 0.5,
                            value: d.quizTotal != null ? String(d.quizTotal) : '',
                            onChange: (e) => setQuizField(td.id, 'quizTotal', e.target.value),
                            placeholder: '?',
                            title: 'Total',
                            style: { ...inpS, width: 52, padding: '2px 6px', fontSize: 11, flexShrink: 0 },
                          }),
                          qpct != null &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 12,
                                  fontWeight: 'bold',
                                  color: qpct >= 90 ? C.gr : qpct >= 70 ? C.yl : C.rd,
                                  flexShrink: 0,
                                },
                              },
                              '= ',
                              qpct,
                              '%'
                            ),
                          qpct != null &&
                            (() => {
                              const b = quizBadge(qpct, td.id);
                              return b
                                ? /*#__PURE__*/ React.createElement(
                                    'span',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 9,
                                        fontWeight: 'bold',
                                        color: b.color,
                                        background: b.color + '22',
                                        border: '1px solid ' + b.color + '55',
                                        borderRadius: 4,
                                        padding: '1px 5px',
                                        flexShrink: 0,
                                      },
                                    },
                                    b.label
                                  )
                                : null;
                            })()
                        );
                      }
                      if (slotId === 'reviewQuiz') {
                        if (
                          !td.hasReviewQuiz ||
                          !prevTd ||
                          !hire.days[prevTd.id] ||
                          hire.days[prevTd.id].hasQuiz === false
                        )
                          return null;
                        if (rqPrompt === td.id)
                          return /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              key: 'reviewQuiz',
                              style: {
                                display: 'flex',
                                gap: 6,
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                paddingLeft: 4,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.pu, flexShrink: 0 } },
                              '\uD83D\uDCDD RQ Date:'
                            ),
                            /*#__PURE__*/ React.createElement('input', {
                              autoFocus: true,
                              type: 'date',
                              value: rqDateDraft,
                              onChange: (e) => setRqDateDraft(e.target.value),
                              style: {
                                ...inpS,
                                padding: '3px 6px',
                                fontSize: 11,
                                width: 120,
                                colorScheme: 'dark',
                                flexShrink: 0,
                              },
                            }),
                            /*#__PURE__*/ React.createElement(
                              OBtn,
                              {
                                onClick: commitRq,
                                style: { fontSize: 10, padding: '3px 10px', flexShrink: 0 },
                              },
                              '\u2713 Mark Done'
                            ),
                            /*#__PURE__*/ React.createElement(
                              Btn,
                              {
                                onClick: () => setRqPrompt(null),
                                style: { fontSize: 10, padding: '3px 8px', flexShrink: 0 },
                              },
                              '\u2715'
                            )
                          );
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            key: 'reviewQuiz',
                            style: {
                              display: 'flex',
                              gap: 8,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              paddingLeft: 4,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => toggleReviewQuiz(td.id),
                              style: {
                                flexShrink: 0,
                                width: 14,
                                height: 14,
                                borderRadius: 2,
                                border: '2px solid ' + (d.reviewQuizComplete ? C.pu : C.bo),
                                background: d.reviewQuizComplete ? C.pu + '22' : 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            },
                            d.reviewQuizComplete &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontSize: 8, color: C.pu, lineHeight: 1 } },
                                '\u2713'
                              )
                          ),
                          d.reviewQuizComplete
                            ? /*#__PURE__*/ React.createElement(
                                React.Fragment,
                                null,
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 10, color: C.pu, flex: 1 } },
                                  '\uD83D\uDCDD Review Day ',
                                  prevTd.day,
                                  ' Quiz - In Class \u2014 done'
                                ),
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'date',
                                  value: d.reviewQuizDate || '',
                                  onChange: (e) =>
                                    onUpdate({
                                      ...hire,
                                      days: {
                                        ...hire.days,
                                        [td.id]: { ...d, reviewQuizDate: e.target.value },
                                      },
                                    }),
                                  title: 'Review quiz date',
                                  style: {
                                    ...inpS,
                                    padding: '2px 6px',
                                    fontSize: 10,
                                    width: 112,
                                    colorScheme: 'dark',
                                    flexShrink: 0,
                                  },
                                })
                              )
                            : /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                'Review Day ',
                                prevTd.day,
                                ' Quiz - In Class'
                              )
                        );
                      }
                      var cs = (d.customSteps || []).find(function (s) {
                        return s.id === slotId;
                      });
                      if (!cs) return null;
                      var csi = (d.customSteps || []).indexOf(cs);
                      var cqPct =
                        cs.isQuiz &&
                        cs.quizCorrect != null &&
                        cs.quizTotal != null &&
                        parseFloat(cs.quizTotal) > 0
                          ? Math.round((parseFloat(cs.quizCorrect) / parseFloat(cs.quizTotal)) * 100)
                          : null;
                      var cqBadge = cqPct != null ? customStepQuizBadge(cs.id, cqPct, td.id) : null;
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          key: cs.id,
                          style: { paddingLeft: 4, marginBottom: cs.isQuiz || cs.isPersonPick ? 5 : 0 },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', gap: 8, alignItems: 'center' } },
                          /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => {
                                var steps = [...(d.customSteps || [])];
                                steps[csi] = {
                                  ...cs,
                                  complete: !cs.complete,
                                  completeDate: cs.complete ? null : localISO(),
                                };
                                onUpdate({
                                  ...hire,
                                  days: { ...hire.days, [td.id]: { ...d, customSteps: steps } },
                                });
                              },
                              style: {
                                flexShrink: 0,
                                width: 14,
                                height: 14,
                                borderRadius: 2,
                                border: '2px solid ' + (cs.complete ? C.gr : C.bo),
                                background: cs.complete ? C.gr + '22' : 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            },
                            cs.complete &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { fontSize: 8, color: C.gr, lineHeight: 1 } },
                                '\u2713'
                              )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                color: cs.complete ? C.gr : C.mu,
                                textDecoration: cs.complete ? 'line-through' : 'none',
                                flex: 1,
                              },
                            },
                            cs.label
                          ),
                          (cs.complete || (cs.plannedDate !== null && cs.plannedDate !== undefined)) &&
                            /*#__PURE__*/ React.createElement('input', {
                              type: 'date',
                              value: cs.completeDate || '',
                              onChange: (e) => {
                                var steps = [...(d.customSteps || [])];
                                steps[csi] = { ...cs, completeDate: e.target.value || null };
                                onUpdate({
                                  ...hire,
                                  days: { ...hire.days, [td.id]: { ...d, customSteps: steps } },
                                });
                              },
                              title: 'Date completed',
                              style: {
                                ...inpS,
                                padding: '2px 6px',
                                fontSize: 10,
                                width: 112,
                                colorScheme: 'dark',
                                flexShrink: 0,
                              },
                            })
                        ),
                        cs.isQuiz &&
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'flex',
                                gap: 6,
                                alignItems: 'center',
                                marginTop: 3,
                                paddingLeft: 22,
                              },
                            },
                            /*#__PURE__*/ React.createElement('input', {
                              type: 'number',
                              min: '0',
                              placeholder: '?',
                              value: cs.quizCorrect != null ? String(cs.quizCorrect) : '',
                              onChange: (e) => {
                                var steps = [...(d.customSteps || [])];
                                steps[csi] = {
                                  ...cs,
                                  quizCorrect:
                                    e.target.value === '' ? null : parseFloat(e.target.value) || null,
                                };
                                onUpdate({
                                  ...hire,
                                  days: { ...hire.days, [td.id]: { ...d, customSteps: steps } },
                                });
                              },
                              style: {
                                ...inpS,
                                width: 44,
                                padding: '2px 5px',
                                fontSize: 10,
                                textAlign: 'center',
                              },
                            }),
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                              '/'
                            ),
                            /*#__PURE__*/ React.createElement('input', {
                              type: 'number',
                              min: '1',
                              placeholder: '#',
                              value: cs.quizTotal != null ? String(cs.quizTotal) : '',
                              onChange: (e) => {
                                var steps = [...(d.customSteps || [])];
                                steps[csi] = {
                                  ...cs,
                                  quizTotal:
                                    e.target.value === '' ? null : parseFloat(e.target.value) || null,
                                };
                                onUpdate({
                                  ...hire,
                                  days: { ...hire.days, [td.id]: { ...d, customSteps: steps } },
                                });
                              },
                              style: {
                                ...inpS,
                                width: 44,
                                padding: '2px 5px',
                                fontSize: 10,
                                textAlign: 'center',
                              },
                            }),
                            cqPct != null &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    color: cqPct >= 90 ? C.gr : cqPct >= 75 ? C.yl : C.rd,
                                    fontWeight: 'bold',
                                  },
                                },
                                cqPct,
                                '%'
                              ),
                            cqBadge &&
                              /*#__PURE__*/ React.createElement(
                                'span',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: cqBadge.color,
                                    border: '1px solid ' + cqBadge.color + '44',
                                    borderRadius: 3,
                                    padding: '1px 5px',
                                  },
                                },
                                cqBadge.label
                              )
                          ),
                        cs.isPersonPick &&
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'flex',
                                gap: 6,
                                alignItems: 'center',
                                marginTop: 3,
                                paddingLeft: 22,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                              'Sat with:'
                            ),
                            /*#__PURE__*/ React.createElement(
                              'select',
                              {
                                value: cs.pairedWith || '',
                                onChange: (e) => {
                                  var steps = [...(d.customSteps || [])];
                                  steps[csi] = { ...cs, pairedWith: e.target.value || null };
                                  onUpdate({
                                    ...hire,
                                    days: { ...hire.days, [td.id]: { ...d, customSteps: steps } },
                                  });
                                },
                                style: { ...inpS, fontSize: 10, padding: '2px 6px' },
                              },
                              /*#__PURE__*/ React.createElement(
                                'option',
                                { value: '' },
                                '\u2014 Select agent \u2014'
                              ),
                              peerHires
                                .filter(function (a) {
                                  return a.status === 'active';
                                })
                                .sort(function (a, b) {
                                  return a.name.localeCompare(b.name);
                                })
                                .map(function (a) {
                                  return /*#__PURE__*/ React.createElement(
                                    'option',
                                    { key: a.id, value: a.name },
                                    a.name
                                  );
                                })
                            )
                          )
                      );
                    });
                  })()
                ),
              materialsOpen === td.id &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid ' + C.bo + '55' } },
                  (trainDocs[td.id] || []).length === 0 &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                      'No materials imported for this day \u2014 use Connect / Re-sync Training Folder in the Training Outline editor.'
                    ),
                  (trainDocs[td.id] || []).map(function (f) {
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: f.id,
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '5px 8px',
                          marginBottom: 4,
                          background: C.su,
                          borderRadius: 5,
                          border: '1px solid ' + C.bo,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: f.ext === 'pdf' ? C.gr : C.bl,
                            flexShrink: 0,
                          },
                        },
                        f.ext.toUpperCase()
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            color: C.tx,
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          },
                        },
                        f.name
                      ),
                      f.ext === 'pdf'
                        ? /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => printBlob(f.blob),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '3px 10px',
                                borderRadius: 4,
                                border: '1px solid ' + C.gr + '55',
                                background: C.gr + '18',
                                color: C.gr,
                                cursor: 'pointer',
                                flexShrink: 0,
                              },
                            },
                            '\uD83D\uDDA8 Print'
                          )
                        : /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: () => downloadBlob(f.blob, f.name),
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '3px 10px',
                                borderRadius: 4,
                                border: '1px solid ' + C.bl + '55',
                                background: C.bl + '18',
                                color: C.bl,
                                cursor: 'pointer',
                                flexShrink: 0,
                              },
                            },
                            '\u2B07 Download'
                          )
                    );
                  })
                ),
              dayNotesOpen === td.id
                ? /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid ' + C.bo + '55' } },
                    /*#__PURE__*/ React.createElement('textarea', {
                      autoFocus: true,
                      value: d.notes || '',
                      onChange: (e) =>
                        onUpdate({
                          ...hire,
                          days: { ...hire.days, [td.id]: { ...d, notes: e.target.value } },
                        }),
                      placeholder: `Notes for ${hire.name || 'this hire'} — Day ${td.day}...`,
                      rows: 3,
                      style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5, fontSize: 11 },
                    })
                  )
                : d.notes && d.notes.trim()
                  ? /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        onClick: () => setDayNotesOpen(td.id),
                        style: {
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: '1px solid ' + C.bo + '55',
                          cursor: 'pointer',
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            color: C.mu,
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          },
                        },
                        '\uD83D\uDCDD ',
                        d.notes.trim()
                      )
                    )
                  : null
            );
          })
        ),
      section === 'mocks' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick:
                  mockCallsDoneCount(hire) >= 1
                    ? () =>
                        onUpdate({
                          ...hire,
                          mockCallsComplete: !hire.mockCallsComplete,
                          mockCallsCompleteDate: hire.mockCallsComplete ? null : localISO(),
                        })
                    : null,
                style: {
                  flexShrink: 0,
                  width: 16,
                  height: 16,
                  borderRadius: 3,
                  border: `2px solid ${hire.mockCallsComplete ? C.gr : mockCallsDoneCount(hire) >= 1 ? C.bo : C.mu + '44'}`,
                  background: hire.mockCallsComplete ? C.gr + '22' : 'transparent',
                  cursor: mockCallsDoneCount(hire) >= 1 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: mockCallsDoneCount(hire) >= 1 ? 1 : 0.5,
                },
              },
              hire.mockCallsComplete &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontSize: 9, color: C.gr, lineHeight: 1 } },
                  '\u2713'
                )
            ),
            /*#__PURE__*/ React.createElement(
              'span',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: hire.mockCallsComplete ? C.gr : mockCallsDoneCount(hire) >= 1 ? C.mu : C.mu + '88',
                },
              },
              'Mark this step complete'
            ),
            hire.mockCallsComplete &&
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 10,
                    fontWeight: 'bold',
                    color: C.gr,
                    background: C.gr + '11',
                    border: '1px solid ' + C.gr + '44',
                    borderRadius: 4,
                    padding: '1px 8px',
                  },
                },
                '\u2713 Complete',
                hire.mockCallsCompleteDate ? ' ' + fmtShortDate(hire.mockCallsCompleteDate) : ''
              ),
            hire.mockCallsComplete &&
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                value: hire.mockCallsCompleteDate || '',
                onChange: (e) => onUpdate({ ...hire, mockCallsCompleteDate: e.target.value || null }),
                title: 'Mock calls completion date',
                style: { ...inpS, fontSize: 10, padding: '1px 6px', width: 112, colorScheme: 'dark' },
              }),
            mockCallsDoneCount(hire) === 0 &&
              !hire.mockCallsComplete &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 10, color: C.rd + 'cc', marginLeft: 4 } },
                '\u2022 Log at least 1 call first'
              ),
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: () => setShowScenarios(true),
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  padding: '5px 14px',
                  borderRadius: 6,
                  border: '1px solid ' + C.pu + '66',
                  background: C.pu + '11',
                  color: C.pu,
                  cursor: 'pointer',
                  marginLeft: 'auto',
                  flexShrink: 0,
                },
              },
              '\uD83D\uDCD6 Scenarios'
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
              'Mock Calls Start Date:'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: hire.mockCallStartDate || '',
              onChange: (e) => onUpdate({ ...hire, mockCallStartDate: e.target.value || null }),
              style: {
                ...inpS,
                fontSize: 11,
                padding: '3px 8px',
                width: 140,
                colorScheme: 'dark',
                flexShrink: 0,
              },
            }),
            hire.mockCallStartDate &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.or } },
                (() => {
                  const d = new Date(hire.mockCallStartDate + 'T12:00:00');
                  return d.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'numeric',
                    day: 'numeric',
                    year: '2-digit',
                  });
                })()
              )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: '1 1 200px' } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 1, marginBottom: 4 } },
                '\u2705 MOCK CALLS \u2014 DOING WELL'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: hire.mockDoingWell || '',
                onChange: (e) => onUpdate({ ...hire, mockDoingWell: e.target.value }),
                placeholder: 'What are they doing well in mock calls...',
                rows: Math.max(
                  3,
                  Math.ceil((hire.mockDoingWell || '').length / 60),
                  (hire.mockDoingWell || '').split('\n').length,
                  Math.ceil((hire.mockAreasOfImprovement || '').length / 60),
                  (hire.mockAreasOfImprovement || '').split('\n').length
                ),
                style: {
                  ...inpS,
                  width: '100%',
                  resize: 'none',
                  fontSize: 11,
                  lineHeight: 1.5,
                  boxSizing: 'border-box',
                },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: '1 1 200px' } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 1, marginBottom: 4 } },
                '\u26A0\uFE0F MOCK CALLS \u2014 AREAS TO DEVELOP'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: hire.mockAreasOfImprovement || '',
                onChange: (e) => onUpdate({ ...hire, mockAreasOfImprovement: e.target.value }),
                placeholder: 'Areas to develop through mock calls...',
                rows: Math.max(
                  3,
                  Math.ceil((hire.mockDoingWell || '').length / 60),
                  (hire.mockDoingWell || '').split('\n').length,
                  Math.ceil((hire.mockAreasOfImprovement || '').length / 60),
                  (hire.mockAreasOfImprovement || '').split('\n').length
                ),
                style: {
                  ...inpS,
                  width: '100%',
                  resize: 'none',
                  fontSize: 11,
                  lineHeight: 1.5,
                  boxSizing: 'border-box',
                },
              })
            )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                padding: 12,
                marginBottom: 14,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  marginBottom: 10,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 12, fontWeight: 'bold', color: C.tx } },
                'Mock Calls'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                '(Days 16\u201320)'
              ),
              !hire.mockCallsPathwayId &&
                pathways.length > 0 &&
                /*#__PURE__*/ React.createElement(
                  'select',
                  {
                    onChange: (e) => {
                      if (e.target.value) startPathway(e.target.value);
                    },
                    value: '',
                    style: { ...inpS, fontSize: 10, padding: '3px 6px' },
                  },
                  /*#__PURE__*/ React.createElement(
                    'option',
                    { value: '' },
                    '\uD83D\uDDFA Select Pathway\u2026'
                  ),
                  pathways.map((p) =>
                    /*#__PURE__*/ React.createElement(
                      'option',
                      { key: p.id, value: p.id },
                      p.level,
                      ' ',
                      p.variant,
                      ' \u2014 ',
                      routeForPathway(p) || 'no route',
                      ' (',
                      p.callIds.length,
                      ' calls)'
                    )
                  )
                ),
              pathways.length === 0 &&
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '3px 8px',
                      borderRadius: 4,
                      border: '1px solid ' + C.yl + '66',
                      background: C.yl + '15',
                      color: C.yl,
                    },
                  },
                  '\u26A0 No pathways loaded \u2014 open Scenarios \u2192 \uD83D\uDDFA Pathways \u2192 \u21BB Apply New Standard'
                ),
              hire.mockCallsPathwayId &&
                !activePathway &&
                pathways.length > 0 &&
                (() => {
                  const suggested = pathways.find((p) => routeForPathway(p) === hire.mockCallsRoute);
                  return /*#__PURE__*/ React.createElement(
                    React.Fragment,
                    null,
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 8px',
                          borderRadius: 4,
                          border: '1px solid ' + C.yl + '66',
                          background: C.yl + '15',
                          color: C.yl,
                        },
                      },
                      '\u26A0 Pathway link lost',
                      hire.mockCallsRoute ? ' (' + hire.mockCallsRoute + ')' : ''
                    ),
                    suggested &&
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => relinkPathway(suggested.id),
                          style: {
                            fontFamily: MO,
                            fontSize: 10,
                            padding: '3px 8px',
                            borderRadius: 4,
                            border: '1px solid ' + C.pu + '66',
                            background: C.pu + '15',
                            color: C.pu,
                            cursor: 'pointer',
                          },
                        },
                        '\uD83D\uDD17 Re-link to ',
                        suggested.level,
                        ' ',
                        suggested.variant
                      ),
                    /*#__PURE__*/ React.createElement(
                      'select',
                      {
                        onChange: (e) => {
                          if (e.target.value) relinkPathway(e.target.value);
                        },
                        value: '',
                        style: { ...inpS, fontSize: 10, padding: '3px 6px' },
                      },
                      /*#__PURE__*/ React.createElement(
                        'option',
                        { value: '' },
                        '\uD83D\uDD17 Re-link to\u2026'
                      ),
                      pathways.map((p) =>
                        /*#__PURE__*/ React.createElement(
                          'option',
                          { key: p.id, value: p.id },
                          p.level,
                          ' ',
                          p.variant,
                          ' \u2014 ',
                          routeForPathway(p) || 'no route',
                          ' (',
                          p.callIds.length,
                          ' calls)'
                        )
                      )
                    )
                  );
                })(),
              activePathway &&
                !showPathwaySwitch &&
                /*#__PURE__*/ React.createElement(
                  React.Fragment,
                  null,
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      title: 'Click Change to switch pathways',
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: '1px solid ' + C.pu + '66',
                        background: C.pu + '15',
                        color: C.pu,
                      },
                    },
                    '\uD83D\uDDFA ',
                    activePathway.level,
                    ' ',
                    activePathway.variant,
                    ' \u2014 ',
                    hire.mockCallsRoute || routeForPathway(activePathway) || 'no route'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setShowPathwaySwitch(true),
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '\uD83D\uDD04 Change'
                  )
                ),
              activePathway &&
                showPathwaySwitch &&
                /*#__PURE__*/ React.createElement(
                  React.Fragment,
                  null,
                  /*#__PURE__*/ React.createElement(
                    'select',
                    {
                      onChange: (e) => {
                        if (e.target.value) switchPathway(e.target.value);
                      },
                      value: '',
                      style: { ...inpS, fontSize: 10, padding: '3px 6px' },
                    },
                    /*#__PURE__*/ React.createElement(
                      'option',
                      { value: '' },
                      '\uD83D\uDDFA Switch to\u2026'
                    ),
                    pathways
                      .filter((p) => p.id !== activePathway.id)
                      .map((p) =>
                        /*#__PURE__*/ React.createElement(
                          'option',
                          { key: p.id, value: p.id },
                          p.level,
                          ' ',
                          p.variant,
                          ' \u2014 ',
                          routeForPathway(p) || 'no route',
                          ' (',
                          p.callIds.length,
                          ' calls)'
                        )
                      )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setShowPathwaySwitch(false),
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    'Cancel'
                  )
                ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4, alignItems: 'center', marginLeft: 'auto' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                  'Goal:'
                ),
                editGoal
                  ? /*#__PURE__*/ React.createElement(
                      React.Fragment,
                      null,
                      /*#__PURE__*/ React.createElement('input', {
                        autoFocus: true,
                        type: 'number',
                        min: 1,
                        value: goalDraft,
                        onChange: (e) => setGoalDraft(e.target.value),
                        onKeyDown: (e) => {
                          if (e.key === 'Enter') saveGoal();
                          if (e.key === 'Escape') setEditGoal(false);
                        },
                        style: { ...inpS, width: 60, padding: '2px 6px', fontSize: 11 },
                      }),
                      /*#__PURE__*/ React.createElement(
                        OBtn,
                        { onClick: saveGoal, style: { fontSize: 10, padding: '2px 8px' } },
                        '\u2713'
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          setGoalDraft(String(mockGoal));
                          setEditGoal(true);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '2px 10px',
                          background: C.su,
                          border: '1px solid ' + C.bo,
                          borderRadius: 4,
                          color: C.or,
                          cursor: 'pointer',
                        },
                      },
                      mockGoal,
                      ' \u270E'
                    )
              ),
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: () => openCall(), style: { fontSize: 11, padding: '5px 12px', flexShrink: 0 } },
                '+ Log Call'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    setShowImport((p) => !p);
                    setImportError('');
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: `1px solid ${showImport ? C.pu : C.bo}`,
                    background: showImport ? C.pu + '22' : C.ca,
                    color: showImport ? C.pu : C.mu,
                    flexShrink: 0,
                  },
                },
                '\uD83D\uDCE5 Import'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyMockReport();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedMock ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedMock ? C.gr : C.bo}`,
                    borderRadius: 6,
                    color: copiedMock ? C.gr : C.tx,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedMock ? '✓ COPIED' : '📤 Copy Report'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyMockFeedback();
                  },
                  title: 'Copy all feedback notes as a combined Perplexity prompt',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedFeedback ? C.pu + '22' : C.ca,
                    border: `1px solid ${copiedFeedback ? C.pu : C.pu + '66'}`,
                    borderRadius: 6,
                    color: copiedFeedback ? C.pu : C.pu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedFeedback ? '✓ COPIED' : '📋 Feedback'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    if (
                      window.confirm(
                        `Delete all ${hire.mockCalls.length} mock call(s) and reset this section? This clears the pathway, goal (back to 15), and all logged data. Cannot be undone.`
                      )
                    )
                      onUpdate({
                        ...hire,
                        mockCalls: [],
                        mockCallsPathwayId: null,
                        mockCallsRoute: null,
                        mockCallsGoal: 15,
                        mockCallsComplete: false,
                        mockCallsCompleteDate: null,
                      });
                  },
                  title: 'Delete all mock calls and start fresh',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 6,
                    border: '1px solid ' + C.rd + '66',
                    background: C.rd + '11',
                    color: C.rd,
                    cursor: 'pointer',
                    flexShrink: 0,
                  },
                },
                '\uD83D\uDDD1 Clear All'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, alignItems: 'center' } },
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    color: mockPct >= 100 ? C.gr : C.or,
                    flexShrink: 0,
                  },
                },
                mockCallsDoneCount(hire),
                '/',
                mockGoal
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1, height: 5, background: C.bo, borderRadius: 3 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    height: '100%',
                    width: `${mockPct}%`,
                    background: mockPct >= 100 ? C.gr : C.or,
                    borderRadius: 3,
                    transition: 'width .4s',
                  },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    fontWeight: 'bold',
                    color: mockPct >= 100 ? C.gr : C.or,
                    flexShrink: 0,
                  },
                },
                mockPct,
                '%'
              )
            ),
            activePathway &&
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 4,
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: '1px solid ' + C.bo,
                  },
                },
                [...hire.mockCalls]
                  .sort((a, b) => a.callNum - b.callNum)
                  .map((call) => {
                    const done = mockCallIsGraded(call);
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        key: call.id,
                        title: `#${call.callNum} — ${call.callTitle || '(no title)'}${done ? ' — logged' : ' — not started'}${call.locked ? ' — locked' : ''}`,
                        onClick: () => openCall(call),
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          fontFamily: MO,
                          fontSize: 9,
                          padding: '3px 7px',
                          borderRadius: 10,
                          cursor: 'pointer',
                          border: '1px solid ' + (done ? C.gr + '66' : C.bo),
                          background: done ? C.gr + '15' : 'transparent',
                          color: done ? C.gr : C.mu,
                          whiteSpace: 'nowrap',
                        },
                      },
                      done ? '✓' : '○',
                      ' #',
                      call.callNum,
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          onClick: (e) => {
                            e.stopPropagation();
                            toggleCallLock(call.id);
                          },
                          title: call.locked ? 'Unlock' : 'Lock (protects from pathway switch)',
                          style: { cursor: 'pointer', opacity: call.locked ? 1 : 0.35 },
                        },
                        call.locked ? '🔒' : '🔓'
                      )
                    );
                  })
              )
          ),
          hire.mockCallsComplete &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyMockSupEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedMockSupEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedMockSupEmail ? C.gr : C.bl}`,
                    borderRadius: 6,
                    color: copiedMockSupEmail ? C.gr : C.bl,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedMockSupEmail ? '✓ COPIED' : '📧 Final Email — Supervisor'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copySubject('mock', subjectMock);
                  },
                  title: 'Copy just the subject line',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 10px',
                    background: copiedSubjectStage === 'mock' ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedSubjectStage === 'mock' ? C.gr : C.mu}`,
                    borderRadius: 6,
                    color: copiedSubjectStage === 'mock' ? C.gr : C.mu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedSubjectStage === 'mock' ? '✓ COPIED' : '📋 Subject'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyMockAgentEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedMockAgentEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedMockAgentEmail ? C.gr : C.te}`,
                    borderRadius: 6,
                    color: copiedMockAgentEmail ? C.gr : C.te,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedMockAgentEmail ? '✓ COPIED' : '📧 Final Email — Agent'
              )
            ),
          showImport &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.pu,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.pu, letterSpacing: 2, marginBottom: 8 } },
                '\uD83D\uDCE5 IMPORT FROM EMAIL'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 8 } },
                'Paste the full mock call email submission below. All available fields will be auto-filled. If a pathway slot for this scenario is still "Not Started," it fills that slot instead of adding a new call.'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: importText,
                onChange: (e) => {
                  setImportText(e.target.value);
                  setImportError('');
                },
                rows: 8,
                placeholder: 'Paste email text here\u2026',
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.tx,
                  background: C.su,
                  border: `1px solid ${importError ? C.rd : C.bo}`,
                  borderRadius: 6,
                  padding: '8px 10px',
                  width: '100%',
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                  lineHeight: 1.5,
                  marginBottom: 6,
                },
              }),
              importError &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginBottom: 6 } },
                  importError
                ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: importCall, style: { background: C.pu } },
                  '\uD83D\uDCE5 Parse & Import'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: () => {
                      setShowImport(false);
                      setImportText('');
                      setImportError('');
                    },
                  },
                  'Cancel'
                )
              )
            ),
          newCallOpen &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.or,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2, marginBottom: 10 },
                },
                insertAtIndex != null ? 'INSERT CALL' : 'NEW CALL LOG'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                  'SCENARIO'
                ),
                /*#__PURE__*/ React.createElement(
                  'select',
                  {
                    value: callDraft.scenarioIsCustom
                      ? '__custom__'
                      : scenarioNumSet.has(String(callDraft.scenarioNum))
                        ? String(callDraft.scenarioNum)
                        : '',
                    onChange: (e) => {
                      const v = e.target.value;
                      if (v === '__custom__') setCallDraft((p) => ({ ...p, scenarioIsCustom: true }));
                      else if (v === '')
                        setCallDraft((p) => ({
                          ...p,
                          scenarioNum: '',
                          callTitle: '',
                          scenarioIsCustom: false,
                        }));
                      else {
                        const s = scenarioByNum[v];
                        setCallDraft((p) => ({
                          ...p,
                          scenarioNum: v,
                          callTitle: s ? s.callTitle : '',
                          scenarioIsCustom: false,
                        }));
                      }
                    },
                    style: { ...inpS, width: '100%' },
                  },
                  /*#__PURE__*/ React.createElement('option', { value: '' }, '-- Select Scenario --'),
                  [...scenarios]
                    .sort((a, b) => a.num - b.num)
                    .map((s) =>
                      /*#__PURE__*/ React.createElement(
                        'option',
                        { key: s.num, value: s.num },
                        '#',
                        s.num,
                        ' \u2014 ',
                        s.callTitle
                      )
                    ),
                  /*#__PURE__*/ React.createElement(
                    'option',
                    { value: '__custom__' },
                    'Custom / Not in Library'
                  )
                ),
                callDraft.scenarioIsCustom &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8, marginTop: 6 } },
                    /*#__PURE__*/ React.createElement('input', {
                      value: callDraft.scenarioNum || '',
                      onChange: (e) => setCallDraft((p) => ({ ...p, scenarioNum: e.target.value })),
                      placeholder: 'Scenario #',
                      style: { ...inpS, width: '100%' },
                    }),
                    /*#__PURE__*/ React.createElement('input', {
                      value: callDraft.callTitle || '',
                      onChange: (e) => setCallDraft((p) => ({ ...p, callTitle: e.target.value })),
                      placeholder: 'Call title',
                      style: { ...inpS, width: '100%' },
                    })
                  )
              ),
              !callDraft.scenarioIsCustom &&
                callDraft.scenarioNum &&
                /*#__PURE__*/ React.createElement(CallerRefPanel, { scenarioNum: callDraft.scenarioNum }),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'DATE'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    value: callDraft.date || '',
                    onChange: (e) => setCallDraft((p) => ({ ...p, date: e.target.value })),
                    style: { ...inpS, width: '100%', colorScheme: 'dark' },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'TIME'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'time',
                    value: callDraft.time || '',
                    onChange: (e) => setCallDraft((p) => ({ ...p, time: e.target.value })),
                    style: { ...inpS, width: '100%', colorScheme: 'dark' },
                  })
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                  'CALL DETAILS / ',
                  ticketUp(callDraft),
                  ' NOTES'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: callDraft.details || '',
                  onChange: (e) => setCallDraft((p) => ({ ...p, details: e.target.value })),
                  rows: 3,
                  placeholder: 'Paste ' + ticketName(callDraft) + ' notes or call details…',
                  style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 5,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                    'HOLD TIMESTAMPS'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () =>
                        setCallDraft((p) => ({
                          ...p,
                          holdTimestamps: [...(p.holdTimestamps || []), { holdTime: '', backTime: '' }],
                        })),
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '2px 8px',
                        borderRadius: 4,
                        border: '1px solid ' + C.bo,
                        background: C.ca,
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '+ Add Hold'
                  )
                ),
                (callDraft.holdTimestamps || []).map((ht, i) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { key: i, style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 } },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu, width: 14 } },
                      i + 1
                    ),
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'time',
                      step: '1',
                      value: ht.holdTime || '',
                      onChange: (e) =>
                        setCallDraft((p) => ({
                          ...p,
                          holdTimestamps: p.holdTimestamps.map((x, xi) =>
                            xi === i ? { ...x, holdTime: e.target.value } : x
                          ),
                        })),
                      style: { ...inpS, flex: 1, fontSize: 10, colorScheme: 'dark' },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                      '\u2192'
                    ),
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'time',
                      step: '1',
                      value: ht.backTime || '',
                      onChange: (e) =>
                        setCallDraft((p) => ({
                          ...p,
                          holdTimestamps: p.holdTimestamps.map((x, xi) =>
                            xi === i ? { ...x, backTime: e.target.value } : x
                          ),
                        })),
                      style: { ...inpS, flex: 1, fontSize: 10, colorScheme: 'dark' },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () =>
                          setCallDraft((p) => ({
                            ...p,
                            holdTimestamps: p.holdTimestamps.filter((_, xi) => xi !== i),
                          })),
                        style: {
                          background: 'none',
                          border: 'none',
                          color: C.mu,
                          cursor: 'pointer',
                          fontSize: 11,
                          width: 18,
                        },
                      },
                      '\u2715'
                    )
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 5 } },
                  'CALL DURATION'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                  ['0-5', '5-10', '10-15', '15-20', '20-25', '25-30', '30+'].map((v) =>
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: v,
                        onClick: () => setCallDraft((p) => ({ ...p, duration: v })),
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 8px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: `1px solid ${callDraft.duration === v ? C.bl : C.bo}`,
                          background: callDraft.duration === v ? C.bl + '22' : C.ca,
                          color: callDraft.duration === v ? C.bl : C.mu,
                        },
                      },
                      v,
                      ' min'
                    )
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 5 } },
                  'DID THEY RESOLVE?'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 6 } },
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setCallDraft((p) => ({ ...p, resolved: true })),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: `1px solid ${callDraft.resolved === true ? C.gr : C.bo}`,
                        background: callDraft.resolved === true ? C.gr + '22' : C.ca,
                        color: callDraft.resolved === true ? C.gr : C.mu,
                      },
                    },
                    '\u2705 Yes'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => setCallDraft((p) => ({ ...p, resolved: false })),
                      style: {
                        fontFamily: MO,
                        fontSize: 11,
                        padding: '4px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        border: `1px solid ${callDraft.resolved === false ? C.rd : C.bo}`,
                        background: callDraft.resolved === false ? C.rd + '22' : C.ca,
                        color: callDraft.resolved === false ? C.rd : C.mu,
                      },
                    },
                    '\u274C No'
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 5 } },
                  ticketUp(callDraft),
                  ' NOTES QUALITY'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                  QUAL.map(([v, l, col]) =>
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: v,
                        onClick: () => setCallDraft((p) => ({ ...p, wintouchQuality: v })),
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 9px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: `1px solid ${callDraft.wintouchQuality === v ? col : C.bo}`,
                          background: callDraft.wintouchQuality === v ? col + '22' : C.ca,
                          color: callDraft.wintouchQuality === v ? col : C.mu,
                        },
                      },
                      l
                    )
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 12 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 5 } },
                  'OVERALL PERFORMANCE'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                  QUAL.map(([v, l, col]) =>
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        key: v,
                        onClick: () => setCallDraft((p) => ({ ...p, overallPerformance: v })),
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '3px 9px',
                          borderRadius: 4,
                          cursor: 'pointer',
                          border: `1px solid ${callDraft.overallPerformance === v ? col : C.bo}`,
                          background: callDraft.overallPerformance === v ? col + '22' : C.ca,
                          color: callDraft.overallPerformance === v ? col : C.mu,
                        },
                      },
                      l
                    )
                  )
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 1, marginBottom: 3 },
                  },
                  '\u2705 DOING WELL'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: callDraft.whatWentWell || '',
                  onChange: (e) => setCallDraft((p) => ({ ...p, whatWentWell: e.target.value })),
                  rows: 3,
                  placeholder: 'What did they do well on this call\u2026',
                  style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 1, marginBottom: 3 },
                  },
                  '\u26A0\uFE0F AREAS TO DEVELOP'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: callDraft.whatToImprove || '',
                  onChange: (e) => setCallDraft((p) => ({ ...p, whatToImprove: e.target.value })),
                  rows: 3,
                  placeholder: 'Areas to develop from this call\u2026',
                  style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 12 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.bl, letterSpacing: 1, marginBottom: 3 },
                  },
                  '\uD83D\uDCCB ',
                  ticketUp(callDraft),
                  ' NOTES FEEDBACK'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: callDraft.wintouchNotesFeedback || '',
                  onChange: (e) => setCallDraft((p) => ({ ...p, wintouchNotesFeedback: e.target.value })),
                  rows: 2,
                  placeholder: 'Feedback on their ' + ticketName(callDraft) + ' documentation…',
                  style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: saveCall, style: { flex: 1 } },
                  '\uD83D\uDCBE Save Call'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: () => {
                      setNewCallOpen(false);
                      setEditingSlotId(null);
                      setInsertAtIndex(null);
                    },
                  },
                  'Cancel'
                )
              )
            ),
          hire.mockCalls.length === 0 &&
            !newCallOpen &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 8,
                  padding: '30px 16px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                },
              },
              'No calls logged yet.'
            ),
          hire.mockCalls.length > 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 12px',
                  marginBottom: 3,
                  gap: 4,
                },
              },
              /*#__PURE__*/ React.createElement('div', { style: { width: 26, flexShrink: 0 } }),
              /*#__PURE__*/ React.createElement('div', { style: { flex: 1 } }),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    width: 70,
                    flexShrink: 0,
                    fontFamily: MO,
                    fontSize: 8,
                    color: C.mu,
                    textAlign: 'right',
                    letterSpacing: 0.5,
                  },
                },
                'DATE'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    width: 70,
                    flexShrink: 0,
                    fontFamily: MO,
                    fontSize: 8,
                    color: C.mu,
                    textAlign: 'right',
                    letterSpacing: 0.5,
                  },
                },
                'DURATION'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    width: 116,
                    flexShrink: 0,
                    fontFamily: MO,
                    fontSize: 8,
                    color: C.mu,
                    textAlign: 'right',
                    letterSpacing: 0.5,
                  },
                },
                'HUBSPOT'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    width: 90,
                    flexShrink: 0,
                    fontFamily: MO,
                    fontSize: 8,
                    color: C.mu,
                    textAlign: 'center',
                    letterSpacing: 0.5,
                  },
                },
                'RESOLVED'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    width: 116,
                    flexShrink: 0,
                    fontFamily: MO,
                    fontSize: 8,
                    color: C.mu,
                    textAlign: 'right',
                    letterSpacing: 0.5,
                  },
                },
                'GRADE'
              ),
              /*#__PURE__*/ React.createElement('div', { style: { width: 62, flexShrink: 0 } })
            ),
          [...hire.mockCalls]
            .sort((a, b) => a.callNum - b.callNum)
            .map((call, idx, arr) => {
              const isExp = expandedCall === call.id;
              const isEditing = editingCall === call.id;
              const upd = function (patch) {
                return onUpdate({
                  ...hire,
                  mockCalls: hire.mockCalls.map(function (c) {
                    return c.id === call.id ? { ...c, ...patch } : c;
                  }),
                });
              };
              const insertDivider = (index) =>
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      margin: idx === 0 ? '0 0 6px' : '2px 0 6px',
                    },
                  },
                  /*#__PURE__*/ React.createElement('div', {
                    style: { flex: 1, height: 1, background: C.bo },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => openInsertCall(index),
                      title: 'Insert a call here',
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 8px',
                        borderRadius: 10,
                        border: '1px dashed ' + C.bo,
                        background: 'transparent',
                        color: C.mu,
                        cursor: 'pointer',
                      },
                    },
                    '+ Insert Call'
                  ),
                  /*#__PURE__*/ React.createElement('div', {
                    style: { flex: 1, height: 1, background: C.bo },
                  })
                );
              return /*#__PURE__*/ React.createElement(
                React.Fragment,
                { key: call.id },
                idx === 0 && insertDivider(0),
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 7,
                      marginBottom: 6,
                      overflow: 'hidden',
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      onClick: () => {
                        if (isExp) {
                          setExpandedCall(null);
                          setEditingCall(null);
                        } else {
                          setExpandedCall(call.id);
                          setEditingCall(null);
                        }
                      },
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        gap: 4,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          fontWeight: 'bold',
                          color: C.or,
                          flexShrink: 0,
                          width: 26,
                        },
                      },
                      '#',
                      call.callNum
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 11,
                            color: C.tx,
                            display: 'block',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          },
                        },
                        call.scenarioNum ? 'Sc.' + call.scenarioNum + ' \u00b7 ' : '',
                        call.callTitle || fmtShortDate(call.date) || ''
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: C.mu,
                          flexShrink: 0,
                          width: 70,
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        },
                      },
                      fmtShortDate(call.date)
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: C.te,
                          flexShrink: 0,
                          width: 70,
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        },
                      },
                      call.duration || '\u2014'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: qualColor(call.wintouchQuality),
                          flexShrink: 0,
                          width: 116,
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        },
                      },
                      qualLabel(call.wintouchQuality)
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: call.resolved === true ? C.gr : call.resolved === false ? C.rd : C.mu,
                          flexShrink: 0,
                          width: 90,
                          textAlign: 'center',
                          whiteSpace: 'nowrap',
                        },
                      },
                      call.resolved === true
                        ? '\u2713 Resolved'
                        : call.resolved === false
                          ? '\u2717 Not Res.'
                          : '\u2014'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          color: qualColor(call.overallPerformance),
                          flexShrink: 0,
                          width: 116,
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                        },
                      },
                      qualLabel(call.overallPerformance)
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          e.stopPropagation();
                          moveCall(call.id, -1);
                        },
                        disabled: idx === 0,
                        title: 'Move up',
                        style: {
                          background: 'none',
                          border: 'none',
                          cursor: idx === 0 ? 'default' : 'pointer',
                          color: C.te,
                          fontSize: 13,
                          flexShrink: 0,
                          width: 16,
                          padding: 0,
                          opacity: idx === 0 ? 0.25 : 1,
                        },
                      },
                      '\u2191'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          e.stopPropagation();
                          moveCall(call.id, 1);
                        },
                        disabled: idx === arr.length - 1,
                        title: 'Move down',
                        style: {
                          background: 'none',
                          border: 'none',
                          cursor: idx === arr.length - 1 ? 'default' : 'pointer',
                          color: C.te,
                          fontSize: 13,
                          flexShrink: 0,
                          width: 16,
                          padding: 0,
                          opacity: idx === arr.length - 1 ? 0.25 : 1,
                        },
                      },
                      '\u2193'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          e.stopPropagation();
                          toggleCallLock(call.id);
                        },
                        title: call.locked ? 'Unlock' : 'Lock (protects from pathway switch)',
                        style: {
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 12,
                          flexShrink: 0,
                          width: 20,
                          opacity: call.locked ? 1 : 0.35,
                        },
                      },
                      call.locked ? '🔒' : '🔓'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          e.stopPropagation();
                          if (window.confirm('Delete Call #' + call.callNum + '? This cannot be undone.'))
                            onUpdate({
                              ...hire,
                              mockCalls: hire.mockCalls.filter((c) => c.id !== call.id),
                            });
                        },
                        style: {
                          background: 'none',
                          border: 'none',
                          color: C.mu,
                          cursor: 'pointer',
                          fontSize: 11,
                          flexShrink: 0,
                          width: 22,
                          textAlign: 'right',
                        },
                      },
                      '\u2715'
                    )
                  ),
                  isExp &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { padding: '10px 12px 14px', borderTop: '1px solid ' + C.bo } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 10 } },
                        isEditing
                          ? /*#__PURE__*/ React.createElement(
                              'button',
                              {
                                onClick: function (e) {
                                  e.stopPropagation();
                                  setEditingCall(null);
                                },
                                style: {
                                  fontFamily: MO,
                                  fontSize: 10,
                                  background: C.gr + '22',
                                  color: C.gr,
                                  border: '1px solid ' + C.gr + '44',
                                  borderRadius: 5,
                                  padding: '4px 12px',
                                  cursor: 'pointer',
                                  letterSpacing: 0.5,
                                },
                              },
                              'DONE'
                            )
                          : /*#__PURE__*/ React.createElement(
                              'button',
                              {
                                onClick: function (e) {
                                  e.stopPropagation();
                                  if (!call.time) upd({ time: nowTime() });
                                  setEditingCall(call.id);
                                },
                                style: {
                                  fontFamily: MO,
                                  fontSize: 10,
                                  background: C.te + '22',
                                  color: C.te,
                                  border: '1px solid ' + C.te + '44',
                                  borderRadius: 5,
                                  padding: '4px 12px',
                                  cursor: 'pointer',
                                  letterSpacing: 0.5,
                                },
                              },
                              'EDIT'
                            )
                      ),
                      isEditing &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 8 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.mu,
                                  letterSpacing: 1,
                                  marginBottom: 3,
                                },
                              },
                              'SCENARIO'
                            ),
                            /*#__PURE__*/ React.createElement(
                              'select',
                              {
                                value: call.scenarioIsCustom
                                  ? '__custom__'
                                  : scenarioNumSet.has(String(call.scenarioNum))
                                    ? String(call.scenarioNum)
                                    : '',
                                onChange: (e) => {
                                  const v = e.target.value;
                                  if (v === '__custom__') upd({ scenarioIsCustom: true });
                                  else if (v === '')
                                    upd({ scenarioNum: '', callTitle: '', scenarioIsCustom: false });
                                  else {
                                    const s = scenarioByNum[v];
                                    upd({
                                      scenarioNum: v,
                                      callTitle: s ? s.callTitle : '',
                                      scenarioIsCustom: false,
                                    });
                                  }
                                },
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              },
                              /*#__PURE__*/ React.createElement(
                                'option',
                                { value: '' },
                                '-- Select Scenario --'
                              ),
                              [...scenarios]
                                .sort((a, b) => a.num - b.num)
                                .map((s) =>
                                  /*#__PURE__*/ React.createElement(
                                    'option',
                                    { key: s.num, value: s.num },
                                    '#',
                                    s.num,
                                    ' \u2014 ',
                                    s.callTitle
                                  )
                                ),
                              /*#__PURE__*/ React.createElement(
                                'option',
                                { value: '__custom__' },
                                'Custom / Not in Library'
                              )
                            ),
                            call.scenarioIsCustom &&
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    display: 'grid',
                                    gridTemplateColumns: '80px 1fr',
                                    gap: 8,
                                    marginTop: 6,
                                  },
                                },
                                /*#__PURE__*/ React.createElement('input', {
                                  value: call.scenarioNum || '',
                                  onChange: (e) => upd({ scenarioNum: e.target.value }),
                                  placeholder: 'Scenario #',
                                  style: { ...inpS, width: '100%', fontSize: 11 },
                                }),
                                /*#__PURE__*/ React.createElement('input', {
                                  value: call.callTitle || '',
                                  onChange: (e) => upd({ callTitle: e.target.value }),
                                  placeholder: 'Call title',
                                  style: { ...inpS, width: '100%', fontSize: 11 },
                                })
                              )
                          ),
                          !call.scenarioIsCustom &&
                            call.scenarioNum &&
                            /*#__PURE__*/ React.createElement(CallerRefPanel, {
                              scenarioNum: call.scenarioNum,
                            }),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 8,
                                marginBottom: 8,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'DATE'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                type: 'date',
                                value: call.date || '',
                                onChange: (e) => upd({ date: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11, colorScheme: 'dark' },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TIME'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                type: 'time',
                                value: call.time || '',
                                onChange: (e) => upd({ time: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11, colorScheme: 'dark' },
                              })
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: 8,
                                marginBottom: 8,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                ticketUp(call),
                                ' QUALITY'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'select',
                                {
                                  value: call.wintouchQuality || '',
                                  onChange: (e) => upd({ wintouchQuality: e.target.value || null }),
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    background: C.ca,
                                    color: qualColor(call.wintouchQuality),
                                    border: '1px solid ' + C.bo,
                                    borderRadius: 5,
                                    padding: '5px 8px',
                                    outline: 'none',
                                    cursor: 'pointer',
                                    width: '100%',
                                    boxSizing: 'border-box',
                                  },
                                },
                                /*#__PURE__*/ React.createElement(
                                  'option',
                                  { value: '' },
                                  '\u2014 Not Set \u2014'
                                ),
                                QUAL.map(function (q) {
                                  return /*#__PURE__*/ React.createElement(
                                    'option',
                                    { key: q[0], value: q[0] },
                                    q[1]
                                  );
                                })
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'RESOLVED'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'select',
                                {
                                  value:
                                    call.resolved === true ? 'yes' : call.resolved === false ? 'no' : '',
                                  onChange: (e) =>
                                    upd({
                                      resolved: e.target.value === '' ? null : e.target.value === 'yes',
                                    }),
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    background: C.ca,
                                    color:
                                      call.resolved === true ? C.gr : call.resolved === false ? C.rd : C.mu,
                                    border: '1px solid ' + C.bo,
                                    borderRadius: 5,
                                    padding: '5px 8px',
                                    outline: 'none',
                                    cursor: 'pointer',
                                    width: '100%',
                                    boxSizing: 'border-box',
                                  },
                                },
                                /*#__PURE__*/ React.createElement(
                                  'option',
                                  { value: '' },
                                  '\u2014 Not Set \u2014'
                                ),
                                /*#__PURE__*/ React.createElement('option', { value: 'yes' }, 'Resolved'),
                                /*#__PURE__*/ React.createElement('option', { value: 'no' }, 'Not Resolved')
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'OVERALL GRADE'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'select',
                                {
                                  value: call.overallPerformance || '',
                                  onChange: (e) => upd({ overallPerformance: e.target.value || null }),
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    background: C.ca,
                                    color: qualColor(call.overallPerformance),
                                    border: '1px solid ' + C.bo,
                                    borderRadius: 5,
                                    padding: '5px 8px',
                                    outline: 'none',
                                    cursor: 'pointer',
                                    width: '100%',
                                    boxSizing: 'border-box',
                                  },
                                },
                                /*#__PURE__*/ React.createElement(
                                  'option',
                                  { value: '' },
                                  '\u2014 Not Set \u2014'
                                ),
                                QUAL.map(function (q) {
                                  return /*#__PURE__*/ React.createElement(
                                    'option',
                                    { key: q[0], value: q[0] },
                                    q[1]
                                  );
                                })
                              )
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 8 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.mu,
                                  letterSpacing: 1,
                                  marginBottom: 3,
                                },
                              },
                              'CALL DETAILS'
                            ),
                            /*#__PURE__*/ React.createElement('textarea', {
                              value: call.details || '',
                              onChange: (e) => upd({ details: e.target.value }),
                              rows: 5,
                              placeholder: 'Panel, problem statement, more info, answer...',
                              style: {
                                ...inpS,
                                width: '100%',
                                resize: 'vertical',
                                fontSize: 10,
                                lineHeight: 1.5,
                                boxSizing: 'border-box',
                              },
                            })
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 8 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  marginBottom: 5,
                                },
                              },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                                'HOLD TIMESTAMPS'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  onClick: () =>
                                    upd({
                                      holdTimestamps: [
                                        ...(call.holdTimestamps || []),
                                        { holdTime: '', backTime: '' },
                                      ],
                                    }),
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    padding: '2px 8px',
                                    borderRadius: 4,
                                    border: '1px solid ' + C.bo,
                                    background: C.ca,
                                    color: C.mu,
                                    cursor: 'pointer',
                                  },
                                },
                                '+ Add Hold'
                              )
                            ),
                            (call.holdTimestamps || []).map((ht, i) =>
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  key: i,
                                  style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 },
                                },
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 9, color: C.mu, width: 14 } },
                                  i + 1
                                ),
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'time',
                                  step: '1',
                                  value: ht.holdTime || '',
                                  onChange: (e) =>
                                    upd({
                                      holdTimestamps: call.holdTimestamps.map((x, xi) =>
                                        xi === i ? { ...x, holdTime: e.target.value } : x
                                      ),
                                    }),
                                  style: { ...inpS, flex: 1, fontSize: 10, colorScheme: 'dark' },
                                }),
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                                  '\u2192'
                                ),
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'time',
                                  step: '1',
                                  value: ht.backTime || '',
                                  onChange: (e) =>
                                    upd({
                                      holdTimestamps: call.holdTimestamps.map((x, xi) =>
                                        xi === i ? { ...x, backTime: e.target.value } : x
                                      ),
                                    }),
                                  style: { ...inpS, flex: 1, fontSize: 10, colorScheme: 'dark' },
                                }),
                                /*#__PURE__*/ React.createElement(
                                  'button',
                                  {
                                    onClick: () =>
                                      upd({
                                        holdTimestamps: call.holdTimestamps.filter((_, xi) => xi !== i),
                                      }),
                                    style: {
                                      background: 'none',
                                      border: 'none',
                                      color: C.mu,
                                      cursor: 'pointer',
                                      fontSize: 11,
                                      width: 18,
                                    },
                                  },
                                  '\u2715'
                                )
                              )
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: 6,
                                marginBottom: 8,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'AGENT'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.agentName || '',
                                onChange: (e) => upd({ agentName: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TRAINER'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.trainerName || '',
                                onChange: (e) => upd({ trainerName: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TOTAL TIME'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.totalCallTime || '',
                                onChange: (e) => upd({ totalCallTime: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'CASE #'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.wintouchCaseNum || '',
                                onChange: (e) => upd({ wintouchCaseNum: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'HOLD COUNT'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.onHoldCount || '',
                                onChange: (e) => upd({ onHoldCount: e.target.value }),
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'DURATION'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.duration || '',
                                onChange: (e) => upd({ duration: e.target.value }),
                                placeholder: 'e.g. 15-20',
                                style: { ...inpS, width: '100%', fontSize: 11 },
                              })
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr 1fr',
                                gap: 6,
                                marginBottom: 8,
                              },
                            },
                            [
                              ['askedCompanyName', 'ASKED COMPANY'],
                              ['askedMyName', 'ASKED NAME'],
                              ['askedPanelType', 'ASKED PANEL'],
                              ['loggedWintouch', ticketUp(call) + ' TICKET'],
                              ['callDropped', 'CALL DROPPED'],
                              ['askedBeforeHold', 'ASKED B/4 HOLD'],
                              ['thankedForHolding', 'THANKED FOR HOLD'],
                              ['pulledPanelProgramming', 'PULLED PROG.'],
                            ].map(function (pair) {
                              return /*#__PURE__*/ React.createElement(
                                'div',
                                { key: pair[0] },
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      fontFamily: MO,
                                      fontSize: 9,
                                      color: C.mu,
                                      letterSpacing: 1,
                                      marginBottom: 3,
                                    },
                                  },
                                  pair[1]
                                ),
                                /*#__PURE__*/ React.createElement(
                                  'select',
                                  {
                                    value: call[pair[0]] || '',
                                    onChange: function (e) {
                                      var p = {};
                                      p[pair[0]] = e.target.value;
                                      upd(p);
                                    },
                                    style: {
                                      fontFamily: MO,
                                      fontSize: 11,
                                      background: C.ca,
                                      color: C.tx,
                                      border: '1px solid ' + C.bo,
                                      borderRadius: 5,
                                      padding: '4px 6px',
                                      outline: 'none',
                                      cursor: 'pointer',
                                      width: '100%',
                                      boxSizing: 'border-box',
                                    },
                                  },
                                  /*#__PURE__*/ React.createElement('option', { value: '' }, '--'),
                                  /*#__PURE__*/ React.createElement('option', { value: 'Yes' }, 'Yes'),
                                  /*#__PURE__*/ React.createElement('option', { value: 'No' }, 'No')
                                )
                              );
                            })
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 6 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.gr,
                                  letterSpacing: 1,
                                  marginBottom: 2,
                                },
                              },
                              'DOING WELL'
                            ),
                            /*#__PURE__*/ React.createElement('textarea', {
                              value: call.whatWentWell || '',
                              onChange: (e) => upd({ whatWentWell: e.target.value }),
                              rows: 2,
                              placeholder: 'Add doing well notes...',
                              style: {
                                ...inpS,
                                width: '100%',
                                resize: 'vertical',
                                fontSize: 11,
                                lineHeight: 1.5,
                                boxSizing: 'border-box',
                              },
                            })
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 6 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.yl,
                                  letterSpacing: 1,
                                  marginBottom: 2,
                                },
                              },
                              'AREAS TO DEVELOP'
                            ),
                            /*#__PURE__*/ React.createElement('textarea', {
                              value: call.whatToImprove || '',
                              onChange: (e) => upd({ whatToImprove: e.target.value }),
                              rows: 2,
                              placeholder: 'Add areas to develop notes...',
                              style: {
                                ...inpS,
                                width: '100%',
                                resize: 'vertical',
                                fontSize: 11,
                                lineHeight: 1.5,
                                boxSizing: 'border-box',
                              },
                            })
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { marginBottom: 6 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.bl,
                                  letterSpacing: 1,
                                  marginBottom: 2,
                                },
                              },
                              ticketUp(call),
                              ' NOTES FEEDBACK'
                            ),
                            /*#__PURE__*/ React.createElement('textarea', {
                              value: call.wintouchNotesFeedback || '',
                              onChange: (e) => upd({ wintouchNotesFeedback: e.target.value }),
                              rows: 2,
                              placeholder: 'Add ' + ticketName(call) + ' notes feedback...',
                              style: {
                                ...inpS,
                                width: '100%',
                                resize: 'vertical',
                                fontSize: 11,
                                lineHeight: 1.5,
                                boxSizing: 'border-box',
                              },
                            })
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            null,
                            /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: C.or,
                                  letterSpacing: 1,
                                  marginBottom: 2,
                                },
                              },
                              'FEEDBACK FROM CALL'
                            ),
                            /*#__PURE__*/ React.createElement('textarea', {
                              value: call.feedbackFromCall || '',
                              onChange: (e) => upd({ feedbackFromCall: e.target.value }),
                              rows: 3,
                              placeholder: 'Add feedback from call...',
                              style: {
                                ...inpS,
                                width: '100%',
                                resize: 'vertical',
                                fontSize: 11,
                                lineHeight: 1.5,
                                boxSizing: 'border-box',
                              },
                            })
                          )
                        ),
                      !isEditing &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '80px 1fr 90px 70px',
                                gap: 8,
                                marginBottom: 10,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'SCENARIO #'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.scenarioNum || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'CALL TITLE'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.callTitle || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'DATE'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                fmtShortDate(call.date) || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TIME'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.time || '\u2014'
                              )
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: 8,
                                marginBottom: 10,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                ticketUp(call),
                                ' QUALITY'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: qualColor(call.wintouchQuality),
                                  },
                                },
                                qualLabel(call.wintouchQuality) || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'RESOLVED'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color:
                                      call.resolved === true ? C.gr : call.resolved === false ? C.rd : C.mu,
                                  },
                                },
                                call.resolved === true
                                  ? '\u2713 Resolved'
                                  : call.resolved === false
                                    ? '\u2717 Not Resolved'
                                    : '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'OVERALL GRADE'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: qualColor(call.overallPerformance),
                                  },
                                },
                                qualLabel(call.overallPerformance) || '\u2014'
                              )
                            )
                          ),
                          call.details &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 10 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'CALL DETAILS'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    color: C.tx,
                                    lineHeight: 1.6,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                call.details
                              )
                            ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: 6,
                                marginBottom: 10,
                              },
                            },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'AGENT'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.agentName || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TRAINER'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.trainerName || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'TOTAL TIME'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.totalCallTime || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'CASE #'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.wintouchCaseNum || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'HOLD COUNT'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                                call.holdTimestamps && call.holdTimestamps.length
                                  ? call.holdTimestamps.length
                                  : call.onHoldCount || '\u2014'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'DURATION'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.te } },
                                call.duration || '\u2014'
                              )
                            )
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr 1fr',
                                gap: 6,
                                marginBottom: 10,
                              },
                            },
                            [
                              ['askedCompanyName', 'ASKED COMPANY'],
                              ['askedMyName', 'ASKED NAME'],
                              ['askedPanelType', 'ASKED PANEL'],
                              ['loggedWintouch', ticketUp(call) + ' TICKET'],
                              ['callDropped', 'CALL DROPPED'],
                              ['askedBeforeHold', 'ASKED B/4 HOLD'],
                              ['thankedForHolding', 'THANKED FOR HOLD'],
                              ['pulledPanelProgramming', 'PULLED PROG.'],
                            ].map(function (pair) {
                              var val = call[pair[0]] || '';
                              var col = val === 'Yes' ? C.gr : val === 'No' ? C.rd : C.mu;
                              return /*#__PURE__*/ React.createElement(
                                'div',
                                { key: pair[0] },
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      fontFamily: MO,
                                      fontSize: 9,
                                      color: C.mu,
                                      letterSpacing: 1,
                                      marginBottom: 3,
                                    },
                                  },
                                  pair[1]
                                ),
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  { style: { fontFamily: MO, fontSize: 11, color: col } },
                                  val || '\u2014'
                                )
                              );
                            })
                          ),
                          call.holdTimestamps &&
                            call.holdTimestamps.length > 0 &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.mu,
                                    letterSpacing: 1,
                                    marginBottom: 3,
                                  },
                                },
                                'HOLD TIMESTAMPS'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 11, color: C.tx, lineHeight: 1.6 } },
                                call.holdTimestamps.map((ht, i) =>
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    { key: i },
                                    i + 1,
                                    '. ',
                                    ht.holdTime || '\u2014',
                                    ' \u2192 ',
                                    ht.backTime || '\u2014'
                                  )
                                )
                              )
                            ),
                          call.whatWentWell &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.gr,
                                    letterSpacing: 1,
                                    marginBottom: 2,
                                  },
                                },
                                'DOING WELL'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: C.tx,
                                    lineHeight: 1.5,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                call.whatWentWell
                              )
                            ),
                          call.whatToImprove &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.yl,
                                    letterSpacing: 1,
                                    marginBottom: 2,
                                  },
                                },
                                'AREAS TO DEVELOP'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: C.tx,
                                    lineHeight: 1.5,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                call.whatToImprove
                              )
                            ),
                          call.wintouchNotesFeedback &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.bl,
                                    letterSpacing: 1,
                                    marginBottom: 2,
                                  },
                                },
                                ticketUp(call),
                                ' NOTES FEEDBACK'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: C.tx,
                                    lineHeight: 1.5,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                call.wintouchNotesFeedback
                              )
                            ),
                          call.feedbackFromCall &&
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 10 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 9,
                                    color: C.or,
                                    letterSpacing: 1,
                                    marginBottom: 2,
                                  },
                                },
                                'FEEDBACK FROM CALL'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: C.tx,
                                    lineHeight: 1.5,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                call.feedbackFromCall
                              )
                            ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { borderTop: '1px solid ' + C.bo, paddingTop: 10, marginTop: 4 } },
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  onClick: (e) => {
                                    e.stopPropagation();
                                    copyCallFeedbackSup(call);
                                  },
                                  title: supervisorEmailLookup() || 'No supervisor email on file',
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    padding: '5px 10px',
                                    background:
                                      copiedCallFeedback === call.id + '-sup' ? C.gr + '22' : C.ca,
                                    border:
                                      '1px solid ' +
                                      (copiedCallFeedback === call.id + '-sup' ? C.gr : C.bl),
                                    borderRadius: 5,
                                    color: copiedCallFeedback === call.id + '-sup' ? C.gr : C.bl,
                                    cursor: 'pointer',
                                  },
                                },
                                copiedCallFeedback === call.id + '-sup'
                                  ? '✓ COPIED'
                                  : '📧 Send Feedback — Supervisor'
                              ),
                              /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  onClick: (e) => {
                                    e.stopPropagation();
                                    copyCallFeedbackAgent(call);
                                  },
                                  title: hire.email || 'No agent email on file',
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    padding: '5px 10px',
                                    background:
                                      copiedCallFeedback === call.id + '-agent' ? C.gr + '22' : C.ca,
                                    border:
                                      '1px solid ' +
                                      (copiedCallFeedback === call.id + '-agent' ? C.gr : C.te),
                                    borderRadius: 5,
                                    color: copiedCallFeedback === call.id + '-agent' ? C.gr : C.te,
                                    cursor: 'pointer',
                                  },
                                },
                                copiedCallFeedback === call.id + '-agent'
                                  ? '✓ COPIED'
                                  : '📧 Send Feedback — Agent'
                              )
                            ),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { display: 'flex', gap: 16, flexWrap: 'wrap' } },
                              /*#__PURE__*/ React.createElement(
                                'label',
                                {
                                  style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    cursor: 'pointer',
                                  },
                                  onClick: (e) => e.stopPropagation(),
                                },
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'checkbox',
                                  checked: !!call.sentSupEmail,
                                  onChange: (e) =>
                                    upd({
                                      sentSupEmail: e.target.checked,
                                      sentSupEmailDate: e.target.checked ? TODAY_T : null,
                                    }),
                                  style: { accentColor: C.gr, cursor: 'pointer', width: 13, height: 13 },
                                }),
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                  'Sup email sent',
                                  call.sentSupEmailDate ? ' ' + fmtShortDate(call.sentSupEmailDate) : ''
                                )
                              ),
                              /*#__PURE__*/ React.createElement(
                                'label',
                                {
                                  style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    cursor: 'pointer',
                                  },
                                  onClick: (e) => e.stopPropagation(),
                                },
                                /*#__PURE__*/ React.createElement('input', {
                                  type: 'checkbox',
                                  checked: !!call.sentAgentEmail,
                                  onChange: (e) =>
                                    upd({
                                      sentAgentEmail: e.target.checked,
                                      sentAgentEmailDate: e.target.checked ? TODAY_T : null,
                                    }),
                                  style: { accentColor: C.gr, cursor: 'pointer', width: 13, height: 13 },
                                }),
                                /*#__PURE__*/ React.createElement(
                                  'span',
                                  { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                  'Agent email sent',
                                  call.sentAgentEmailDate ? ' ' + fmtShortDate(call.sentAgentEmailDate) : ''
                                )
                              )
                            )
                          )
                        )
                    )
                ),
                insertDivider(idx + 1)
              );
            })
        ),
      section === 'buddy' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          (() => {
            const buddyGateOk =
              buddyCalls.length >= 1 &&
              (hire.buddyDoingWell || '').trim() &&
              (hire.buddyAreasOfImprovement || '').trim();
            return /*#__PURE__*/ React.createElement(
              'div',
              { style: { marginBottom: 10 } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8, alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: buddyGateOk
                      ? () =>
                          onUpdate({
                            ...hire,
                            buddyCallsComplete: !hire.buddyCallsComplete,
                            buddyCallsCompleteDate: hire.buddyCallsComplete ? null : localISO(),
                          })
                      : null,
                    style: {
                      flexShrink: 0,
                      width: 16,
                      height: 16,
                      borderRadius: 3,
                      border: `2px solid ${hire.buddyCallsComplete ? C.gr : buddyGateOk ? C.bo : C.mu + '44'}`,
                      background: hire.buddyCallsComplete ? C.gr + '22' : 'transparent',
                      cursor: buddyGateOk ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: buddyGateOk ? 1 : 0.5,
                    },
                  },
                  hire.buddyCallsComplete &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { fontSize: 9, color: C.gr, lineHeight: 1 } },
                      '\u2713'
                    )
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      color: hire.buddyCallsComplete ? C.gr : buddyGateOk ? C.mu : C.mu + '88',
                    },
                  },
                  'Mark this step complete'
                ),
                hire.buddyCallsComplete &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        fontWeight: 'bold',
                        color: C.gr,
                        background: C.gr + '11',
                        border: '1px solid ' + C.gr + '44',
                        borderRadius: 4,
                        padding: '1px 8px',
                      },
                    },
                    '\u2713 Complete',
                    hire.buddyCallsCompleteDate ? ' ' + fmtShortDate(hire.buddyCallsCompleteDate) : ''
                  ),
                hire.buddyCallsComplete &&
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    value: hire.buddyCallsCompleteDate || '',
                    onChange: (e) => onUpdate({ ...hire, buddyCallsCompleteDate: e.target.value || null }),
                    title: 'Buddy calls completion date',
                    style: { ...inpS, fontSize: 10, padding: '1px 6px', width: 112, colorScheme: 'dark' },
                  })
              ),
              !buddyGateOk &&
                !hire.buddyCallsComplete &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: C.mu,
                      marginTop: 4,
                      paddingLeft: 24,
                      lineHeight: 1.7,
                    },
                  },
                  buddyCalls.length < 1 &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { color: C.rd + 'cc' } },
                      '\u2022 Log at least 1 buddy call first'
                    ),
                  !(hire.buddyDoingWell || '').trim() &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { color: C.rd + 'cc' } },
                      '\u2022 Doing well field required'
                    ),
                  !(hire.buddyAreasOfImprovement || '').trim() &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { color: C.rd + 'cc' } },
                      '\u2022 Areas to develop field required'
                    )
                )
            );
          })(),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' },
            },
            /*#__PURE__*/ React.createElement(
              'span',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, flexShrink: 0 } },
              'Buddy Calls Start Date:'
            ),
            /*#__PURE__*/ React.createElement('input', {
              type: 'date',
              value: hire.buddyCallStartDate || '',
              onChange: (e) => onUpdate({ ...hire, buddyCallStartDate: e.target.value || null }),
              style: {
                ...inpS,
                fontSize: 11,
                padding: '3px 8px',
                width: 140,
                colorScheme: 'dark',
                flexShrink: 0,
              },
            }),
            hire.buddyCallStartDate &&
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 11, color: C.bl } },
                (() => {
                  const d = new Date(hire.buddyCallStartDate + 'T12:00:00');
                  return d.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'numeric',
                    day: 'numeric',
                    year: '2-digit',
                  });
                })()
              )
          ),
          /*#__PURE__*/ React.createElement(
            'div',
            { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: '1 1 200px' } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 1, marginBottom: 4 } },
                '\u2705 BUDDY CALLS \u2014 DOING WELL'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: hire.buddyDoingWell || '',
                onChange: (e) => onUpdate({ ...hire, buddyDoingWell: e.target.value }),
                placeholder: 'What are they doing well in buddy calls\u2026',
                rows: 3,
                style: {
                  ...inpS,
                  width: '100%',
                  resize: 'vertical',
                  fontSize: 11,
                  lineHeight: 1.5,
                  boxSizing: 'border-box',
                },
              })
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { flex: '1 1 200px' } },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 9, color: C.yl, letterSpacing: 1, marginBottom: 4 } },
                '\u26A0\uFE0F BUDDY CALLS \u2014 AREAS TO DEVELOP'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: hire.buddyAreasOfImprovement || '',
                onChange: (e) => onUpdate({ ...hire, buddyAreasOfImprovement: e.target.value }),
                placeholder: 'Areas to develop through buddy calls\u2026',
                rows: 3,
                style: {
                  ...inpS,
                  width: '100%',
                  resize: 'vertical',
                  fontSize: 11,
                  lineHeight: 1.5,
                  boxSizing: 'border-box',
                },
              })
            )
          ),
          buddyCalls.length > 0 &&
            (function () {
              var sm = summarizeBuddyObserver(buddyCalls);
              var total = sm.total;
              var both = (sm.v2.count > 0 || sm.v3.count > 0) && sm.v1.count > 0;
              var ckLabels = {
                greetedCorrectly: 'Greeted correctly',
                confirmedIssue: 'Confirmed problem statement',
                identifiedIssue: 'Identified issue',
                pulledProgramming: 'Pulled panel programming',
                loggedWintouch: 'Logged HubSpot ticket',
                askedForHelpApprop: 'Asked for help',
              };
              var pill = function (lbl, count, col) {
                if (!count) return null;
                var muted = col === C.mu;
                return /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    key: lbl,
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      color: col,
                      background: muted ? C.bo : col + '11',
                      border: muted ? 'none' : '1px solid ' + col + '33',
                      borderRadius: 4,
                      padding: '1px 7px',
                    },
                  },
                  lbl,
                  ': ',
                  /*#__PURE__*/ React.createElement('span', { style: { fontWeight: 'bold' } }, count)
                );
              };
              var row = function (title, pills) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { marginBottom: 6 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 0.5,
                        marginBottom: 3,
                      },
                    },
                    title
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                    pills
                  )
                );
              };
              var dim = function (title, n) {
                return row(title, [
                  pill('Needs Work', n[1], C.rd),
                  pill('Good Work', n[2], C.yl),
                  pill('Great Work', n[3], C.gr),
                  pill('Not scored', n.none, C.mu),
                ]);
              };
              var blockLabel = function (text, col) {
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 9,
                      color: col,
                      letterSpacing: 1,
                      fontWeight: 'bold',
                      margin: '4px 0 6px',
                      paddingBottom: 3,
                      borderBottom: '1px solid ' + C.bo,
                    },
                  },
                  text
                );
              };
              var flaggedCk = Object.keys(sm.v1.ck).filter(function (k) {
                return sm.v1.ck[k].misses > 0;
              });
              return /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    background: C.su,
                    border: '1px solid ' + C.bo,
                    borderRadius: 7,
                    padding: '10px 12px',
                    marginBottom: 12,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1, marginBottom: 8 },
                  },
                  '\uD83D\uDCCA OBSERVER SUMMARY \u2014 ',
                  total,
                  ' CALL',
                  total !== 1 ? 'S' : ''
                ),
                sm.v3.count > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginBottom: 10 } },
                    blockLabel(
                      'BUDDY CALL RUBRIC \u00b7 ' + sm.v3.count + ' call' + (sm.v3.count !== 1 ? 's' : ''),
                      C.te
                    ),
                    row('RESULT', [
                      pill('Passed', sm.v3.pass, C.gr),
                      pill('Failed', sm.v3.fail, C.rd),
                      pill('Incomplete', sm.v3.incomplete, C.mu),
                    ]),
                    row('HELP FLAGS', [
                      pill('Buddy directed', sm.v3.directed, C.yl),
                      pill('Buddy took over', sm.v3.tookover, C.yl),
                    ]),
                    row(
                      'MISSED OR PARTIAL',
                      Object.keys(sm.v3.missed).map(function (k) {
                        return pill(k, sm.v3.missed[k], C.rd);
                      })
                    )
                  ),
                sm.v2.count > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginBottom: both ? 10 : 0 } },
                    blockLabel(
                      'CURRENT RATINGS — V2 · ' + sm.v2.count + ' call' + (sm.v2.count !== 1 ? 's' : ''),
                      C.bl
                    ),
                    dim('PROBLEM NAVIGATION', sm.v2.nav),
                    dim('CALL ETIQUETTE', sm.v2.etq),
                    dim('CONFIDENCE IN DELIVERY', sm.v2.del),
                    row('PROGRAMMING REQUIRED', [
                      pill('Yes', sm.v2.prog.yes, C.bl),
                      pill('No', sm.v2.prog.no, C.bl),
                      pill('N/A / Not provided', sm.v2.prog.unknown, C.mu),
                    ])
                  ),
                sm.v1.count > 0 &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    both &&
                      blockLabel(
                        'LEGACY RATINGS — V1 · ' + sm.v1.count + ' call' + (sm.v1.count !== 1 ? 's' : ''),
                        C.mu
                      ),
                    row('INDEPENDENCE', [
                      pill('Needed Guidance', sm.v1.ind.guidance, C.rd),
                      pill('Handled Independently', sm.v1.ind.independent, C.yl),
                      pill('Exceeded Expectations', sm.v1.ind.exceeding, C.gr),
                      pill('Not rated', sm.v1.ind.none, C.mu),
                    ]),
                    row('CONFIDENCE', [
                      pill('Low', sm.v1.conf.low, C.rd),
                      pill('Developing', sm.v1.conf.developing, C.yl),
                      pill('Confident', sm.v1.conf.confident, C.gr),
                      pill('Not rated', sm.v1.conf.none, C.mu),
                    ]),
                    flaggedCk.length > 0 &&
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { marginBottom: 6 } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.mu,
                              letterSpacing: 0.5,
                              marginBottom: 3,
                            },
                          },
                          'CHECKLIST GAPS'
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                          flaggedCk.map(function (k) {
                            var pct = sm.v1.ck[k].pct;
                            var col = pct >= 80 ? C.gr : pct >= 60 ? C.yl : C.rd;
                            return /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                key: k,
                                style: {
                                  fontFamily: MO,
                                  fontSize: 10,
                                  color: col,
                                  background: col + '11',
                                  border: '1px solid ' + col + '33',
                                  borderRadius: 4,
                                  padding: '1px 7px',
                                },
                              },
                              ckLabels[k],
                              ': ',
                              pct,
                              '%'
                            );
                          })
                        )
                      )
                  ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 6 } },
                  'Observer notes on ',
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { color: C.tx, fontWeight: 'bold' } },
                    sm.withNotes
                  ),
                  ' of ',
                  total,
                  ' calls'
                )
              );
            })(),
          hire.buddyCallsComplete &&
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyBuddySupEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedBuddySupEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedBuddySupEmail ? C.gr : C.bl}`,
                    borderRadius: 6,
                    color: copiedBuddySupEmail ? C.gr : C.bl,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedBuddySupEmail ? '✓ COPIED' : '📧 Final Email — Supervisor'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copySubject('buddy', subjectBuddy);
                  },
                  title: 'Copy just the subject line',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 10px',
                    background: copiedSubjectStage === 'buddy' ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedSubjectStage === 'buddy' ? C.gr : C.mu}`,
                    borderRadius: 6,
                    color: copiedSubjectStage === 'buddy' ? C.gr : C.mu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedSubjectStage === 'buddy' ? '✓ COPIED' : '📋 Subject'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyBuddyAgentEmail();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedBuddyAgentEmail ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedBuddyAgentEmail ? C.gr : C.te}`,
                    borderRadius: 6,
                    color: copiedBuddyAgentEmail ? C.gr : C.te,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedBuddyAgentEmail ? '✓ COPIED' : '📧 Final Email — Agent'
              )
            ),
          (function () {
            var calls = buddyCalls;
            if (calls.length === 0) return null;
            var rw = hire.readinessWindow || 5;
            var CK_KEYS = [
              'greetedCorrectly',
              'confirmedIssue',
              'identifiedIssue',
              'pulledProgramming',
              'loggedWintouch',
              'askedForHelpApprop',
            ];
            var isReady = function (c) {
              if (c.schemaVersion === 'v3') return brScore(c).status === 'pass'; // v2 scoring: nav + etq gate only — confidence is weighted but never fails a call
              if (c.schemaVersion === 'v2') {
                if (!c.problemNavigation || !c.callEtiquette) return false;
                return c.problemNavigation >= 2 && c.callEtiquette >= 2;
              } // v1 scoring: independence + confidence + checklist
              var ck = c.checklist || {};
              if (ck.identifiedIssue !== 'na' && ck.identifiedIssue !== true) return false;
              var indOk = c.independence === 'independent' || c.independence === 'exceeding';
              var confOk = c.confidence === 'developing' || c.confidence === 'confident';
              if (!indOk || !confOk) return false;
              var applicable = CK_KEYS.filter(function (k) {
                return ck[k] !== 'na';
              });
              if (applicable.length === 0) return true;
              var denominator = applicable.length + (applicable.indexOf('loggedWintouch') >= 0 ? 1 : 0);
              var numerator =
                applicable.filter(function (k) {
                  return ck[k] === true;
                }).length + (ck.loggedWintouch === true ? 1 : 0);
              return numerator / denominator >= 0.8;
            }; // Gap alignment: identifiedIssue miss rate — v1 calls only
            var v1calls = calls.filter(function (c) {
              return c.schemaVersion !== 'v2' && c.schemaVersion !== 'v3';
            });
            var idIssueMisses = v1calls.filter(function (c) {
              var ck = c.checklist || {};
              return ck.identifiedIssue !== 'na' && ck.identifiedIssue !== true;
            }).length;
            var idIssueApplicable = v1calls.filter(function (c) {
              return (c.checklist || {}).identifiedIssue !== 'na';
            }).length;
            var idIssueMissRate = idIssueApplicable > 0 ? idIssueMisses / idIssueApplicable : 0;
            var gapPenalty = idIssueMissRate >= 0.2;
            var callScore = function (c) {
              if (c.schemaVersion === 'v2') {
                var nav = c.problemNavigation || 0;
                var etq = c.callEtiquette || 0;
                var del = c.confidenceInDelivery || 0;
                return (nav * 0.4 + etq * 0.4 + del * 0.2) / 3.0;
              }
              return isReady(c) ? 1 : 0;
            };
            var isIncomplete = function (c) {
              return c.schemaVersion === 'v3' && brScore(c).status === 'incomplete';
            };
            var scored = calls.filter(function (c) {
              return !isIncomplete(c);
            });
            var readyAll = scored.filter(isReady).length;
            var allScore =
              scored.length > 0
                ? Math.round(
                    (scored.reduce(function (s, c) {
                      return s + callScore(c);
                    }, 0) /
                      scored.length) *
                      100
                  )
                : 0;
            var recent = scored.slice(-rw);
            var readyRecent = recent.filter(isReady).length;
            var recentScore =
              recent.length > 0
                ? Math.round(
                    (recent.reduce(function (s, c) {
                      return s + callScore(c);
                    }, 0) /
                      recent.length) *
                      100
                  )
                : 0;
            var signal =
              recentScore >= 80 && allScore >= 60
                ? 'ready'
                : recentScore >= 60 || recentScore > allScore
                  ? 'trending'
                  : 'not-ready'; // Gap alignment downgrade
            if (gapPenalty) {
              if (signal === 'ready') signal = 'trending';
              else if (signal === 'trending') signal = 'not-ready';
            }
            var sigColor = signal === 'ready' ? C.gr : signal === 'trending' ? C.yl : C.rd;
            var sigLabel = signal === 'ready' ? 'Ready for Solo' : 'Needs More Calls';
            if (signal === 'trending') sigLabel = 'Trending Ready';
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + sigColor + '66',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 8,
                    flexWrap: 'wrap',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, fontWeight: 'bold', color: C.tx, flex: 1 } },
                  'Readiness'
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 4 } },
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'window:'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'number',
                    min: 1,
                    max: 20,
                    value: hire.readinessWindow || 5,
                    onChange: function (e) {
                      var n = parseInt(e.target.value);
                      if (!isNaN(n) && n > 0) onUpdate({ ...hire, readinessWindow: n });
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.su,
                      color: C.tx,
                      border: '1px solid ' + C.bo,
                      borderRadius: 4,
                      padding: '2px 5px',
                      outline: 'none',
                      width: 44,
                      textAlign: 'center',
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'calls'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      fontWeight: 'bold',
                      color: sigColor,
                      border: '1px solid ' + sigColor + '44',
                      borderRadius: 4,
                      padding: '2px 8px',
                      background: sigColor + '11',
                    },
                  },
                  signal === 'ready' ? '🟢' : signal === 'trending' ? '🟡' : '🔴',
                  ' ',
                  sigLabel
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 8 } },
                calls.map(function (c, i) {
                  var ok = isReady(c);
                  var col = isIncomplete(c) ? C.mu : ok ? C.gr : C.rd;
                  var ck = c.checklist || {};
                  var applicable = CK_KEYS.filter(function (k) {
                    return ck[k] !== 'na';
                  });
                  var checked = applicable.filter(function (k) {
                    return ck[k] === true;
                  }).length;
                  var indLabel =
                    c.independence === 'exceeding'
                      ? 'Exceeded Expectations'
                      : c.independence === 'independent'
                        ? 'Handled Independently'
                        : 'Needed Guidance';
                  var ckLabel =
                    applicable.length > 0
                      ? checked + ' of ' + applicable.length + ' checklist items passed'
                      : 'No checklist data';
                  var dimLabel = '';
                  if (c.schemaVersion === 'v3') {
                    dimLabel =
                      '\n' + brLines(c).slice(0, 1).join('') + (brHelpFlag(c) ? '\n' + brHelpFlag(c) : '');
                  } else if (c.schemaVersion === 'v2') {
                    var navL =
                      c.problemNavigation === 3
                        ? 'Problem Navigation: Great Work'
                        : c.problemNavigation === 2
                          ? 'Problem Navigation: Good Work'
                          : 'Problem Navigation: Needs Work';
                    var etqL =
                      c.callEtiquette === 3
                        ? 'Call Etiquette: Great Work'
                        : c.callEtiquette === 2
                          ? 'Call Etiquette: Good Work'
                          : 'Call Etiquette: Needs Work';
                    var delL =
                      c.confidenceInDelivery === 3
                        ? 'Confidence in Delivery: Great Work'
                        : c.confidenceInDelivery === 2
                          ? 'Confidence in Delivery: Good Work'
                          : 'Confidence in Delivery: Needs Work';
                    dimLabel = '\n' + navL + '\n' + etqL + '\n' + delL;
                  } else {
                    var indLabel =
                      c.independence === 'exceeding'
                        ? 'Exceeded Expectations'
                        : c.independence === 'independent'
                          ? 'Handled Independently'
                          : 'Needed Guidance';
                    var confLabel =
                      c.confidence === 'confident'
                        ? 'Confident'
                        : c.confidence === 'developing'
                          ? 'Developing'
                          : 'Low';
                    dimLabel = '\nIndependence: ' + indLabel + '\nConfidence: ' + confLabel;
                  }
                  var flagLabel = '';
                  if (c.situationalFlags && c.situationalFlags.length > 0) {
                    var flagNames = {
                      disconnected: 'Disconnected',
                      hostile: 'Hostile customer',
                      technical: 'Technical issue',
                      calledAway: 'Observer away',
                      observerTookOver: 'Observer took over',
                    };
                    flagLabel =
                      '\nFlags: ' +
                      c.situationalFlags
                        .map(function (f) {
                          return flagNames[f] || f;
                        })
                        .join(', ');
                  }
                  var tip =
                    'Call #' +
                    (i + 1) +
                    ' on ' +
                    fmtShortDate(c.date) +
                    ': ' +
                    (isIncomplete(c) ? 'INCOMPLETE' : ok ? 'PASSED' : 'FAILED') +
                    dimLabel +
                    (c.schemaVersion === 'v2' || c.schemaVersion === 'v3' ? '' : '\n' + ckLabel) +
                    flagLabel;
                  return /*#__PURE__*/ React.createElement('div', {
                    key: c.id || i,
                    title: tip,
                    style: {
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: col,
                      flexShrink: 0,
                      cursor: 'default',
                      opacity: recent.indexOf(c) !== -1 ? 1 : 0.45,
                    },
                  });
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 16, flexWrap: 'wrap' } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'OVERALL '
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: allScore >= 60 ? C.gr : allScore >= 40 ? C.yl : C.rd,
                      },
                    },
                    allScore,
                    '%'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    ' weighted \xB7 ',
                    readyAll,
                    '/',
                    scored.length,
                    ' passed'
                  )
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    'LAST ',
                    rw,
                    ' '
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 12,
                        fontWeight: 'bold',
                        color: recentScore >= 80 ? C.gr : recentScore >= 60 ? C.yl : C.rd,
                      },
                    },
                    recentScore,
                    '%'
                  ),
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                    ' weighted \xB7 ',
                    readyRecent,
                    '/',
                    recent.length,
                    ' passed'
                  )
                ),
                gapPenalty &&
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.rd,
                        border: '1px solid ' + C.rd + '44',
                        borderRadius: 3,
                        padding: '1px 6px',
                        background: C.rd + '11',
                      },
                    },
                    '! Identified Issue gap: ' + Math.round(idIssueMissRate * 100) + '% miss rate'
                  )
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function () {
                    setShowReadinessWhy(function (p) {
                      return !p;
                    });
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 9,
                    background: 'transparent',
                    border: 'none',
                    color: C.mu,
                    cursor: 'pointer',
                    marginTop: 6,
                    padding: 0,
                    textDecoration: 'underline',
                  },
                },
                showReadinessWhy ? 'Hide breakdown' : 'Why these numbers?'
              ),
              showReadinessWhy &&
                (function () {
                  var breakdown = function (pool) {
                    var idFail = pool.filter(function (c) {
                      if (c.schemaVersion === 'v2' || c.schemaVersion === 'v3') return false;
                      var ck = c.checklist || {};
                      return ck.identifiedIssue !== 'na' && ck.identifiedIssue !== true;
                    }).length;
                    var v1dimFail = pool.filter(function (c) {
                      if (c.schemaVersion === 'v2' || c.schemaVersion === 'v3') return false;
                      var indOk = c.independence === 'independent' || c.independence === 'exceeding';
                      var confOk = c.confidence === 'developing' || c.confidence === 'confident';
                      return !indOk || !confOk;
                    }).length;
                    var v2dimFail = pool.filter(function (c) {
                      if (c.schemaVersion !== 'v2') return false;
                      return (
                        c.problemNavigation === 1 || c.callEtiquette === 1 || c.confidenceInDelivery === 1
                      );
                    }).length;
                    var v2navFail = pool.filter(function (c) {
                      return c.schemaVersion === 'v2' && c.problemNavigation === 1;
                    }).length;
                    var v2etqFail = pool.filter(function (c) {
                      return c.schemaVersion === 'v2' && c.callEtiquette === 1;
                    }).length;
                    var v2delFail = pool.filter(function (c) {
                      return c.schemaVersion === 'v2' && c.confidenceInDelivery === 1;
                    }).length;
                    var ckFail = pool.filter(function (c) {
                      if (c.schemaVersion === 'v2' || c.schemaVersion === 'v3') return false;
                      var ck = c.checklist || {};
                      if (ck.identifiedIssue !== 'na' && ck.identifiedIssue !== true) return false;
                      var indOk = c.independence === 'independent' || c.independence === 'exceeding';
                      var confOk = c.confidence === 'developing' || c.confidence === 'confident';
                      if (!indOk || !confOk) return false;
                      var applicable = CK_KEYS.filter(function (k) {
                        return ck[k] !== 'na';
                      });
                      if (applicable.length === 0) return false;
                      var denom = applicable.length + (applicable.indexOf('loggedWintouch') >= 0 ? 1 : 0);
                      var numer =
                        applicable.filter(function (k) {
                          return ck[k] === true;
                        }).length + (ck.loggedWintouch === true ? 1 : 0);
                      return numer / denom < 0.8;
                    }).length;
                    var passed = pool.filter(isReady).length;
                    var v3Fail = pool.filter(function (c) {
                      return c.schemaVersion === 'v3' && !isReady(c);
                    }).length;
                    return {
                      v3Fail: v3Fail,
                      idFail: idFail,
                      v1dimFail: v1dimFail,
                      v2dimFail: v2dimFail,
                      v2navFail: v2navFail,
                      v2etqFail: v2etqFail,
                      v2delFail: v2delFail,
                      ckFail: ckFail,
                      passed: passed,
                      total: pool.length,
                    };
                  };
                  var all = breakdown(scored);
                  var rec = breakdown(recent);
                  var row = function (label, val, col) {
                    return /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 6, alignItems: 'baseline', marginBottom: 2 } },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: col || C.mu, minWidth: 130 } },
                        label
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 10, fontWeight: 'bold', color: col || C.tx } },
                        val
                      )
                    );
                  };
                  return /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { marginTop: 8, display: 'flex', gap: 16, flexWrap: 'wrap' } },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          flex: 1,
                          minWidth: 180,
                          background: C.su,
                          borderRadius: 6,
                          padding: '8px 10px',
                          border: '1px solid ' + C.bo,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.mu,
                            letterSpacing: 2,
                            marginBottom: 6,
                          },
                        },
                        'ALL ' + all.total + ' CALLS'
                      ),
                      row('Passed all criteria:', all.passed + ' calls', C.gr),
                      all.idFail > 0 &&
                        row('Failed — did not identify the issue:', all.idFail + ' calls', C.rd),
                      all.v1dimFail > 0 &&
                        row('Failed — independence or confidence (v1):', all.v1dimFail + ' calls', C.rd),
                      all.v2navFail > 0 &&
                        row('Failed — Problem Navigation: Needs Work:', all.v2navFail + ' calls', C.rd),
                      all.v2etqFail > 0 &&
                        row('Failed — Call Etiquette: Needs Work:', all.v2etqFail + ' calls', C.rd),
                      all.v2delFail > 0 &&
                        row(
                          'Confidence in Delivery: Needs Work (weighted):',
                          all.v2delFail + ' calls',
                          C.yl
                        ),
                      all.v3Fail > 0 &&
                        row('Failed \u2014 rubric score under 75%:', all.v3Fail + ' calls', C.rd),
                      all.ckFail > 0 && row('Failed — checklist below 80%:', all.ckFail + ' calls', C.yl),
                      gapPenalty &&
                        row(
                          'Gap penalty — Identified Issue miss rate:',
                          'Identified Issue ' + Math.round(idIssueMissRate * 100) + '% miss',
                          C.rd
                        )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          flex: 1,
                          minWidth: 180,
                          background: C.su,
                          borderRadius: 6,
                          padding: '8px 10px',
                          border: '1px solid ' + C.bo,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.mu,
                            letterSpacing: 2,
                            marginBottom: 6,
                          },
                        },
                        'LAST ' + rw + ' CALLS'
                      ),
                      row('Passed all criteria:', rec.passed + ' calls', C.gr),
                      rec.idFail > 0 &&
                        row('Failed — did not identify the issue:', rec.idFail + ' calls', C.rd),
                      rec.v1dimFail > 0 &&
                        row('Failed — independence or confidence (v1):', rec.v1dimFail + ' calls', C.rd),
                      rec.v2navFail > 0 &&
                        row('Failed — Problem Navigation: Needs Work:', rec.v2navFail + ' calls', C.rd),
                      rec.v2etqFail > 0 &&
                        row('Failed — Call Etiquette: Needs Work:', rec.v2etqFail + ' calls', C.rd),
                      rec.v2delFail > 0 &&
                        row(
                          'Confidence in Delivery: Needs Work (weighted):',
                          rec.v2delFail + ' calls',
                          C.yl
                        ),
                      rec.v3Fail > 0 &&
                        row('Failed \u2014 rubric score under 75%:', rec.v3Fail + ' calls', C.rd),
                      rec.ckFail > 0 && row('Failed — checklist below 80%:', rec.ckFail + ' calls', C.yl)
                    )
                  );
                })()
            );
          })(),
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                padding: 12,
                marginBottom: 14,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  marginBottom: 10,
                },
              },
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 12, fontWeight: 'bold', color: C.tx } },
                'Buddy Calls'
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                '(Days 20\u201325)'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                  'Goal:'
                ),
                editBuddyGoal
                  ? /*#__PURE__*/ React.createElement(
                      React.Fragment,
                      null,
                      /*#__PURE__*/ React.createElement('input', {
                        autoFocus: true,
                        type: 'number',
                        min: 1,
                        value: buddyGoalDraft,
                        onChange: (e) => setBuddyGoalDraft(e.target.value),
                        onKeyDown: (e) => {
                          if (e.key === 'Enter') saveBuddyGoal();
                          if (e.key === 'Escape') setEditBuddyGoal(false);
                        },
                        style: { ...inpS, width: 60, padding: '2px 6px', fontSize: 11 },
                      }),
                      /*#__PURE__*/ React.createElement(
                        OBtn,
                        { onClick: saveBuddyGoal, style: { fontSize: 10, padding: '2px 8px' } },
                        '\u2713'
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: () => {
                          setBuddyGoalDraft(String(buddyGoal));
                          setEditBuddyGoal(true);
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '2px 10px',
                          background: C.su,
                          border: '1px solid ' + C.bo,
                          borderRadius: 4,
                          color: C.bl,
                          cursor: 'pointer',
                        },
                      },
                      buddyGoal,
                      ' \u270E'
                    )
              ),
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: openBuddy, style: { fontSize: 11, padding: '5px 12px', flexShrink: 0 } },
                '+ Log Call'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: () => {
                    setShowBuddyImport((p) => !p);
                    setBuddyImportError('');
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: `1px solid ${showBuddyImport ? C.pu : C.bo}`,
                    background: showBuddyImport ? C.pu + '22' : C.ca,
                    color: showBuddyImport ? C.pu : C.mu,
                    flexShrink: 0,
                  },
                },
                '\uD83D\uDCE5 Import'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyBuddyReport();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedBuddy ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedBuddy ? C.gr : C.bo}`,
                    borderRadius: 6,
                    color: copiedBuddy ? C.gr : C.tx,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedBuddy ? '✓ COPIED' : '📤 Copy Report'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyBuddyFeedback();
                  },
                  title: 'Copy observer data as a Perplexity prompt',
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedBuddyFeedback ? C.pu + '22' : C.ca,
                    border: `1px solid ${copiedBuddyFeedback ? C.pu : C.pu + '66'}`,
                    borderRadius: 6,
                    color: C.pu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                    flexShrink: 0,
                  },
                },
                copiedBuddyFeedback ? '✓ COPIED' : 'Feedback'
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 8, alignItems: 'center' } },
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    color: buddyPct >= 100 ? C.gr : C.bl,
                    flexShrink: 0,
                  },
                },
                buddyCalls.length,
                '/',
                buddyGoal
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { flex: 1, height: 5, background: C.bo, borderRadius: 3 } },
                /*#__PURE__*/ React.createElement('div', {
                  style: {
                    height: '100%',
                    width: `${buddyPct}%`,
                    background: buddyPct >= 100 ? C.gr : C.bl,
                    borderRadius: 3,
                    transition: 'width .4s',
                  },
                })
              ),
              /*#__PURE__*/ React.createElement(
                'span',
                {
                  style: {
                    fontFamily: MO,
                    fontSize: 13,
                    fontWeight: 'bold',
                    color: buddyPct >= 100 ? C.gr : C.bl,
                    flexShrink: 0,
                  },
                },
                buddyPct,
                '%'
              )
            )
          ),
          showBuddyImport &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.pu,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.pu, letterSpacing: 2, marginBottom: 8 } },
                'IMPORT BUDDY CALL'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 8 } },
                'Paste the full buddy call form email submission below. All available fields will be auto-filled.'
              ),
              /*#__PURE__*/ React.createElement('textarea', {
                value: buddyImportText,
                onChange: (e) => {
                  setBuddyImportText(e.target.value);
                  setBuddyImportError('');
                },
                rows: 8,
                placeholder: 'Paste email text here\u2026',
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  color: C.tx,
                  background: C.su,
                  border: `1px solid ${buddyImportError ? C.rd : C.bo}`,
                  borderRadius: 6,
                  padding: '8px 10px',
                  width: '100%',
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                  lineHeight: 1.5,
                  marginBottom: 6,
                },
              }),
              buddyImportError &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 11, color: C.rd, marginBottom: 6 } },
                  buddyImportError
                ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(
                  OBtn,
                  { onClick: importBuddyCall, style: { background: C.pu } },
                  '\uD83D\uDCE5 Parse & Import'
                ),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: () => {
                      setShowBuddyImport(false);
                      setBuddyImportText('');
                      setBuddyImportError('');
                    },
                  },
                  'Cancel'
                )
              )
            ),
          newBuddyOpen &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bl,
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 14,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: { fontFamily: MO, fontSize: 10, color: C.bl, letterSpacing: 2, marginBottom: 10 },
                },
                'LOG BUDDY CALL'
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 1, minWidth: 140 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'DATE'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    value: buddyDraft.date || '',
                    onChange: function (e) {
                      setBuddyDraft(function (p) {
                        return Object.assign({}, p, { date: e.target.value });
                      });
                    },
                    style: Object.assign({}, inpS, { colorScheme: 'dark', width: '100%' }),
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 2, minWidth: 180 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'OBSERVER NAME'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: buddyDraft.observerName || '',
                    onChange: function (e) {
                      setBuddyDraft(function (p) {
                        return Object.assign({}, p, { observerName: e.target.value });
                      });
                    },
                    placeholder: 'Seasoned agent name...',
                    style: Object.assign({}, inpS, { width: '100%' }),
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { flex: 1, minWidth: 120 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                    'CASE #'
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    value: buddyDraft.wintouchCaseNum || '',
                    onChange: function (e) {
                      setBuddyDraft(function (p) {
                        return Object.assign({}, p, { wintouchCaseNum: e.target.value });
                      });
                    },
                    placeholder: 'Ticket number',
                    style: Object.assign({}, inpS, { width: '100%' }),
                  })
                )
              ),
              String(buddyDraft.date || '') >= BR_FORM_DATE
                ? /*#__PURE__*/ React.createElement(BuddyRubricFields, {
                    call: buddyDraft,
                    onPatch: function (u) {
                      setBuddyDraft(function (p) {
                        return Object.assign({}, p, u);
                      });
                    },
                  })
                : /*#__PURE__*/ React.createElement(
                    'div',
                    null,
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          background: C.su,
                          border: '1px solid ' + C.te + '44',
                          borderRadius: 6,
                          padding: '10px 12px',
                          marginBottom: 8,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.te,
                            letterSpacing: 1,
                            marginBottom: 8,
                          },
                        },
                        'RATINGS'
                      ),
                      [
                        ['problemNavigation', 'Problem Navigation'],
                        ['callEtiquette', 'Call Etiquette'],
                        ['confidenceInDelivery', 'Confidence in Delivery'],
                      ].map(function (pair) {
                        var field = pair[0];
                        var label = pair[1];
                        return /*#__PURE__*/ React.createElement(
                          'div',
                          { key: field, style: { marginBottom: 8 } },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 4 } },
                            label
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { display: 'flex', gap: 5, flexWrap: 'wrap' } },
                            [
                              [1, 'Needs Work', C.rd],
                              [2, 'Good Work', C.yl],
                              [3, 'Great Work', C.gr],
                            ].map(function (t) {
                              var val = t[0];
                              var lbl = t[1];
                              var col = t[2];
                              var active = buddyDraft[field] === val;
                              return /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  key: val,
                                  onClick: function () {
                                    setBuddyDraft(function (p) {
                                      var u = Object.assign({}, p);
                                      u[field] = active ? null : val;
                                      return u;
                                    });
                                  },
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    padding: '3px 10px',
                                    borderRadius: 4,
                                    cursor: 'pointer',
                                    border: '1px solid ' + (active ? col : C.bo),
                                    background: active ? col + '22' : C.ca,
                                    color: active ? col : C.mu,
                                    fontWeight: active ? 'bold' : 'normal',
                                  },
                                },
                                lbl
                              );
                            })
                          )
                        );
                      })
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { marginBottom: 8 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.mu,
                            letterSpacing: 1,
                            marginBottom: 4,
                          },
                        },
                        'NEEDED TO PULL PROGRAMMING?'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 8 } },
                        [
                          ['yes', true, 'Yes', C.gr],
                          ['no', false, 'No', C.rd],
                          ['na', null, 'N/A', C.mu],
                        ].map(function (item) {
                          var bval = item[1];
                          var lbl = item[2];
                          var col = item[3];
                          var isActive = buddyDraft.neededToPullProgramming === bval;
                          return /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              key: item[0],
                              onClick: function () {
                                setBuddyDraft(function (p) {
                                  return Object.assign({}, p, { neededToPullProgramming: bval });
                                });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '3px 10px',
                                borderRadius: 4,
                                border: '1px solid ' + (isActive ? col : C.bo),
                                background: isActive ? col + '22' : 'transparent',
                                color: isActive ? col : C.mu,
                                cursor: 'pointer',
                              },
                            },
                            lbl
                          );
                        })
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { marginBottom: 8 } },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            color: C.yl,
                            letterSpacing: 1,
                            marginBottom: 4,
                          },
                        },
                        'SITUATIONAL FLAGS (optional)'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 5, flexWrap: 'wrap' } },
                        [
                          ['disconnected', 'Call disconnected'],
                          ['hostile', 'Hostile customer'],
                          ['technical', 'Technical issue'],
                          ['calledAway', 'Observer called away'],
                          ['observerTookOver', 'Observer took over'],
                        ].map(function (pair) {
                          var key = pair[0];
                          var lbl = pair[1];
                          var flags = buddyDraft.situationalFlags || [];
                          var on = flags.indexOf(key) !== -1;
                          return /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              key: key,
                              onClick: function () {
                                setBuddyDraft(function (p) {
                                  var f = p.situationalFlags || [];
                                  var nf =
                                    f.indexOf(key) !== -1
                                      ? f.filter(function (x) {
                                          return x !== key;
                                        })
                                      : [...f, key];
                                  return Object.assign({}, p, { situationalFlags: nf });
                                });
                              },
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                padding: '3px 8px',
                                borderRadius: 4,
                                cursor: 'pointer',
                                border: '1px solid ' + (on ? C.yl : C.bo),
                                background: on ? C.yl + '22' : C.ca,
                                color: on ? C.yl : C.mu,
                              },
                            },
                            lbl
                          );
                        })
                      )
                    )
                  ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.gr, letterSpacing: 1, marginBottom: 3 },
                  },
                  String(buddyDraft.date || '') >= BR_FORM_DATE
                    ? 'OBSERVATION NOTES'
                    : 'AGENT NOTES (your observations)'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: buddyDraft.agentNotes || '',
                  onChange: function (e) {
                    setBuddyDraft(function (p) {
                      return Object.assign({}, p, { agentNotes: e.target.value });
                    });
                  },
                  rows: 3,
                  placeholder: 'Your notes from sitting with them...',
                  style: Object.assign({}, inpS, { width: '100%', resize: 'vertical', lineHeight: 1.5 }),
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 12 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { fontFamily: MO, fontSize: 9, color: C.pu, letterSpacing: 1, marginBottom: 3 },
                  },
                  'TRAINEE NOTES (their self-reflection)'
                ),
                /*#__PURE__*/ React.createElement('textarea', {
                  value: buddyDraft.traineeNotes || '',
                  onChange: function (e) {
                    setBuddyDraft(function (p) {
                      return Object.assign({}, p, { traineeNotes: e.target.value });
                    });
                  },
                  rows: 3,
                  placeholder: "Trainee's own notes or reflections...",
                  style: Object.assign({}, inpS, { width: '100%', resize: 'vertical', lineHeight: 1.5 }),
                })
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { display: 'flex', gap: 8 } },
                /*#__PURE__*/ React.createElement(OBtn, { onClick: saveBuddy, style: { flex: 1 } }, 'Save'),
                /*#__PURE__*/ React.createElement(
                  Btn,
                  {
                    onClick: function () {
                      setNewBuddyOpen(false);
                    },
                  },
                  'Cancel'
                )
              )
            ),
          buddyCalls.length === 0 &&
            !newBuddyOpen &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px dashed ' + C.bo,
                  borderRadius: 8,
                  padding: '20px 16px',
                  textAlign: 'center',
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                  marginBottom: 14,
                },
              },
              'No buddy calls logged yet.'
            ),
          buddyCalls.map((call, i) => {
            const isExp = expandedBuddy === call.id;
            const isEditing = editingBuddy === call.id;
            const updBuddy = function (patch) {
              return onUpdate({
                ...hire,
                buddyCalls: buddyCalls.map(function (c) {
                  return c.id === call.id ? { ...c, ...patch } : c;
                }),
              });
            };
            const updCk = function (key) {
              var ck = Object.assign({}, call.checklist);
              var cur = ck[key];
              ck[key] = cur === false ? true : cur === true ? 'na' : false;
              updBuddy({ checklist: ck });
            };
            const INDEP = [
              ['guidance', C.rd, 'Needed Guidance'],
              ['independent', C.yl, 'Handled Independently'],
              ['exceeding', C.gr, 'Exceeded Expectations'],
            ];
            const CONF = [
              ['low', C.rd, 'Low'],
              ['developing', C.yl, 'Developing'],
              ['confident', C.gr, 'Confident'],
            ];
            const CK_ITEMS = [
              ['greetedCorrectly', 'Greeted caller correctly'],
              ['confirmedIssue', 'Confirmed the problem statement with the caller'],
              ['identifiedIssue', 'Identified the issue'],
              ['pulledProgramming', 'Pulled panel programming'],
              ['loggedWintouch', 'Logged HubSpot ticket'],
              ['askedForHelpApprop', 'Asked for help appropriately'],
            ];
            const ntpp = call.neededToPullProgramming;
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                key: call.id,
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 7,
                  marginBottom: 6,
                  overflow: 'hidden',
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  onClick: () => {
                    if (isExp) {
                      setExpandedBuddy(null);
                      setEditingBuddy(null);
                    } else {
                      setExpandedBuddy(call.id);
                      setEditingBuddy(null);
                      setPendingDeleteBuddy(null);
                    }
                  },
                  style: {
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    padding: '8px 12px',
                    cursor: 'pointer',
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  {
                    style: { fontFamily: MO, fontSize: 11, fontWeight: 'bold', color: C.bl, flexShrink: 0 },
                  },
                  '#',
                  i + 1
                ),
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 10, color: C.mu, flexShrink: 0 } },
                  fmtShortDate(call.date)
                ),
                call.newHireName &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 10, color: C.pu, flexShrink: 0 } },
                    call.newHireName
                  ),
                call.wintouchCaseNum &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.te, flexShrink: 0 } },
                    '#' + call.wintouchCaseNum
                  ),
                /*#__PURE__*/ React.createElement('span', { style: { flex: 1 } }),
                call.observerName &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 9, color: C.mu, flexShrink: 0 } },
                    call.observerName
                  ),
                call.schemaVersion === 'v3'
                  ? [
                      [
                        brResultText(call),
                        brScore(call).status === 'pass'
                          ? C.gr
                          : brScore(call).status === 'fail'
                            ? C.rd
                            : C.mu,
                      ],
                      [brHelpFlag(call), C.yl],
                    ].map(function (t) {
                      return t[0]
                        ? /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              key: t[0],
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: t[1],
                                border: '1px solid ' + t[1] + '44',
                                padding: '1px 5px',
                                borderRadius: 3,
                                flexShrink: 0,
                              },
                            },
                            t[0]
                          )
                        : null;
                    })
                  : call.schemaVersion === 'v2'
                    ? [
                        ['Problem Navigation', call.problemNavigation],
                        ['Call Etiquette', call.callEtiquette],
                        ['Confidence in Delivery', call.confidenceInDelivery],
                      ].map(function (pair) {
                        var lbl = pair[0];
                        var val = pair[1];
                        var col = val === 3 ? C.gr : val === 2 ? C.yl : val === 1 ? C.rd : C.mu;
                        var txt =
                          val === 3
                            ? 'Great Work'
                            : val === 2
                              ? 'Good Work'
                              : val === 1
                                ? 'Needs Work'
                                : '?';
                        return val
                          ? /*#__PURE__*/ React.createElement(
                              'span',
                              {
                                key: lbl,
                                style: {
                                  fontFamily: MO,
                                  fontSize: 9,
                                  color: col,
                                  border: '1px solid ' + col + '44',
                                  padding: '1px 5px',
                                  borderRadius: 3,
                                  flexShrink: 0,
                                },
                              },
                              lbl + ': ' + txt
                            )
                          : null;
                      })
                    : [
                        call.independence &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              key: 'ind',
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color:
                                  call.independence === 'exceeding'
                                    ? C.gr
                                    : call.independence === 'independent'
                                      ? C.yl
                                      : C.rd,
                                border:
                                  '1px solid ' +
                                  (call.independence === 'exceeding'
                                    ? C.gr
                                    : call.independence === 'independent'
                                      ? C.yl
                                      : C.rd) +
                                  '44',
                                padding: '1px 5px',
                                borderRadius: 3,
                                flexShrink: 0,
                              },
                            },
                            call.independence === 'exceeding'
                              ? 'Exceeded'
                              : call.independence === 'independent'
                                ? 'Independent'
                                : 'Guided'
                          ),
                        call.confidence &&
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              key: 'conf',
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color:
                                  call.confidence === 'confident'
                                    ? C.gr
                                    : call.confidence === 'developing'
                                      ? C.yl
                                      : C.rd,
                                border:
                                  '1px solid ' +
                                  (call.confidence === 'confident'
                                    ? C.gr
                                    : call.confidence === 'developing'
                                      ? C.yl
                                      : C.rd) +
                                  '44',
                                padding: '1px 5px',
                                borderRadius: 3,
                                flexShrink: 0,
                              },
                            },
                            call.confidence === 'confident'
                              ? 'Confident'
                              : call.confidence === 'developing'
                                ? 'Developing'
                                : 'Low'
                          ),
                      ],
                pendingDeleteBuddy === call.id
                  ? /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: { display: 'flex', gap: 4, flexShrink: 0 },
                        onClick: (e) => e.stopPropagation(),
                      },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: (e) => {
                            e.stopPropagation();
                            deleteBuddy(call.id);
                            setPendingDeleteBuddy(null);
                          },
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            background: C.rd + '22',
                            color: C.rd,
                            border: '1px solid ' + C.rd + '66',
                            borderRadius: 4,
                            padding: '2px 7px',
                            cursor: 'pointer',
                          },
                        },
                        'Delete'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: (e) => {
                            e.stopPropagation();
                            setPendingDeleteBuddy(null);
                          },
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            background: 'transparent',
                            color: C.mu,
                            border: '1px solid ' + C.bo,
                            borderRadius: 4,
                            padding: '2px 7px',
                            cursor: 'pointer',
                          },
                        },
                        'Cancel'
                      )
                    )
                  : /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: (e) => {
                          e.stopPropagation();
                          setPendingDeleteBuddy(call.id);
                        },
                        style: {
                          background: 'none',
                          border: 'none',
                          color: C.mu,
                          cursor: 'pointer',
                          fontSize: 11,
                          flexShrink: 0,
                        },
                      },
                      '\u2715'
                    )
              ),
              isExp &&
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { padding: '10px 12px 12px', borderTop: '1px solid ' + C.bo } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 10 } },
                    isEditing
                      ? /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function (e) {
                              e.stopPropagation();
                              setEditingBuddy(null);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.gr + '22',
                              color: C.gr,
                              border: '1px solid ' + C.gr + '44',
                              borderRadius: 5,
                              padding: '4px 12px',
                              cursor: 'pointer',
                              letterSpacing: 0.5,
                            },
                          },
                          'DONE'
                        )
                      : /*#__PURE__*/ React.createElement(
                          'button',
                          {
                            onClick: function (e) {
                              e.stopPropagation();
                              setEditingBuddy(call.id);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              background: C.te + '22',
                              color: C.te,
                              border: '1px solid ' + C.te + '44',
                              borderRadius: 5,
                              padding: '4px 12px',
                              cursor: 'pointer',
                              letterSpacing: 0.5,
                            },
                          },
                          'EDIT'
                        )
                  ),
                  isEditing &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      null,
                      /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          style: {
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 1fr',
                            gap: 8,
                            marginBottom: 10,
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                marginBottom: 3,
                              },
                            },
                            'DATE'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            type: 'date',
                            value: call.date || '',
                            onChange: (e) => updBuddy({ date: e.target.value }),
                            style: { ...inpS, width: '100%', colorScheme: 'dark' },
                          })
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.pu,
                                letterSpacing: 1,
                                marginBottom: 3,
                              },
                            },
                            'NEW HIRE NAME'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            value: call.newHireName || '',
                            onChange: (e) => updBuddy({ newHireName: e.target.value }),
                            placeholder: 'New hire being observed...',
                            style: { ...inpS, width: '100%' },
                          })
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                marginBottom: 3,
                              },
                            },
                            'OBSERVER NAME'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            value: call.observerName || '',
                            onChange: (e) => updBuddy({ observerName: e.target.value }),
                            placeholder: 'Seasoned agent name...',
                            style: { ...inpS, width: '100%' },
                          })
                        )
                      ),
                      call.schemaVersion === 'v3'
                        ? /*#__PURE__*/ React.createElement(
                            'div',
                            null,
                            /*#__PURE__*/ React.createElement(BuddyRubricFields, {
                              call: call,
                              onPatch: updBuddy,
                            }),
                            /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 8 } },
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { fontFamily: MO, fontSize: 9, color: C.mu, marginBottom: 3 } },
                                'CASE #'
                              ),
                              /*#__PURE__*/ React.createElement('input', {
                                value: call.wintouchCaseNum || '',
                                onChange: (e) => updBuddy({ wintouchCaseNum: e.target.value }),
                                style: { ...inpS, width: 180 },
                              })
                            )
                          )
                        : call.schemaVersion === 'v2'
                          ? /*#__PURE__*/ React.createElement(
                              'div',
                              { style: { marginBottom: 10 } },
                              [
                                ['Problem Navigation', 'problemNavigation'],
                                ['Call Etiquette', 'callEtiquette'],
                                ['Confidence in Delivery', 'confidenceInDelivery'],
                              ].map(function (pair) {
                                var lbl = pair[0];
                                var field = pair[1];
                                var cur = call[field];
                                return /*#__PURE__*/ React.createElement(
                                  'div',
                                  { key: field, style: { marginBottom: 8 } },
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 9,
                                        color: C.mu,
                                        letterSpacing: 1,
                                        marginBottom: 4,
                                      },
                                    },
                                    lbl.toUpperCase()
                                  ),
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                                    [
                                      [1, 'Needs Work', C.rd],
                                      [2, 'Good Work', C.yl],
                                      [3, 'Great Work', C.gr],
                                    ].map(function (t) {
                                      var val = t[0];
                                      var tlbl = t[1];
                                      var col = t[2];
                                      return /*#__PURE__*/ React.createElement(
                                        'button',
                                        {
                                          key: val,
                                          onClick: function () {
                                            var u = {};
                                            u[field] = cur === val ? null : val;
                                            updBuddy(u);
                                          },
                                          style: {
                                            fontFamily: MO,
                                            fontSize: 10,
                                            padding: '3px 8px',
                                            borderRadius: 4,
                                            cursor: 'pointer',
                                            border: '1px solid ' + (cur === val ? col + '99' : C.bo),
                                            background: cur === val ? col + '22' : C.ca,
                                            color: cur === val ? col : C.mu,
                                          },
                                        },
                                        tlbl
                                      );
                                    })
                                  )
                                );
                              })
                            )
                          : /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { marginBottom: 10 } },
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      fontFamily: MO,
                                      fontSize: 9,
                                      color: C.mu,
                                      letterSpacing: 1,
                                      marginBottom: 4,
                                    },
                                  },
                                  'INDEPENDENCE'
                                ),
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                                  INDEP.map(function (t) {
                                    var val = t[0],
                                      col = t[1],
                                      lbl = t[2];
                                    return /*#__PURE__*/ React.createElement(
                                      'button',
                                      {
                                        key: val,
                                        onClick: function () {
                                          updBuddy({
                                            independence: call.independence === val ? null : val,
                                          });
                                        },
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 10,
                                          padding: '3px 8px',
                                          borderRadius: 4,
                                          cursor: 'pointer',
                                          border:
                                            '1px solid ' + (call.independence === val ? col + '99' : C.bo),
                                          background: call.independence === val ? col + '22' : C.ca,
                                          color: call.independence === val ? col : C.mu,
                                        },
                                      },
                                      lbl
                                    );
                                  })
                                )
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                { style: { marginBottom: 10 } },
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      fontFamily: MO,
                                      fontSize: 9,
                                      color: C.mu,
                                      letterSpacing: 1,
                                      marginBottom: 4,
                                    },
                                  },
                                  'CONFIDENCE'
                                ),
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                                  CONF.map(function (t) {
                                    var val = t[0],
                                      col = t[1],
                                      lbl = t[2];
                                    return /*#__PURE__*/ React.createElement(
                                      'button',
                                      {
                                        key: val,
                                        onClick: function () {
                                          updBuddy({ confidence: call.confidence === val ? null : val });
                                        },
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 10,
                                          padding: '3px 8px',
                                          borderRadius: 4,
                                          cursor: 'pointer',
                                          border:
                                            '1px solid ' + (call.confidence === val ? col + '99' : C.bo),
                                          background: call.confidence === val ? col + '22' : C.ca,
                                          color: call.confidence === val ? col : C.mu,
                                        },
                                      },
                                      lbl
                                    );
                                  })
                                )
                              ),
                              /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  style: {
                                    background: C.su,
                                    border: '1px solid ' + C.bo,
                                    borderRadius: 6,
                                    padding: '8px 10px',
                                    marginBottom: 10,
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
                                      marginBottom: 6,
                                    },
                                  },
                                  'CHECKLIST'
                                ),
                                CK_ITEMS.map(function (pair) {
                                  var key = pair[0],
                                    lbl =
                                      key === 'loggedWintouch'
                                        ? 'Logged ' + ticketName(call) + ' ticket'
                                        : pair[1];
                                  var val = call.checklist && call.checklist[key];
                                  var isTrue = val === true;
                                  var isNa = val === 'na';
                                  var boxCol = isTrue ? C.gr : isNa ? C.mu : C.bo;
                                  return /*#__PURE__*/ React.createElement(
                                    'div',
                                    {
                                      key: key,
                                      style: {
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        marginBottom: 6,
                                        cursor: 'pointer',
                                      },
                                      onClick: function () {
                                        updCk(key);
                                      },
                                    },
                                    /*#__PURE__*/ React.createElement(
                                      'div',
                                      {
                                        style: {
                                          width: 14,
                                          height: 14,
                                          borderRadius: 3,
                                          border: '2px solid ' + boxCol,
                                          background: isTrue
                                            ? C.gr + '22'
                                            : isNa
                                              ? C.mu + '22'
                                              : 'transparent',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          flexShrink: 0,
                                        },
                                      },
                                      isTrue &&
                                        /*#__PURE__*/ React.createElement(
                                          'span',
                                          { style: { fontSize: 9, color: C.gr, lineHeight: 1 } },
                                          '\u2713'
                                        ),
                                      isNa &&
                                        /*#__PURE__*/ React.createElement(
                                          'span',
                                          { style: { fontSize: 9, color: C.mu, lineHeight: 1 } },
                                          '\u2014'
                                        )
                                    ),
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      {
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 11,
                                          color: isTrue ? C.tx : C.mu,
                                        },
                                      },
                                      lbl,
                                      isNa &&
                                        /*#__PURE__*/ React.createElement(
                                          'span',
                                          { style: { fontSize: 9, color: C.mu, marginLeft: 5 } },
                                          '(N/A)'
                                        )
                                    )
                                  );
                                }),
                                call.checklist &&
                                  call.checklist.loggedWintouch === true &&
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    { style: { marginTop: 4 } },
                                    /*#__PURE__*/ React.createElement(
                                      'div',
                                      {
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 9,
                                          color: C.mu,
                                          letterSpacing: 1,
                                          marginBottom: 3,
                                        },
                                      },
                                      'CASE #'
                                    ),
                                    /*#__PURE__*/ React.createElement('input', {
                                      value: call.wintouchCaseNum || '',
                                      onChange: (e) => updBuddy({ wintouchCaseNum: e.target.value }),
                                      placeholder: '0000000',
                                      maxLength: 7,
                                      style: { ...inpS, width: 100, fontSize: 11, padding: '2px 6px' },
                                    })
                                  )
                              )
                            ),
                      call.schemaVersion !== 'v3' &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginBottom: 8 } },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                marginBottom: 4,
                              },
                            },
                            'NEEDED TO PULL PROGRAMMING?'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            { style: { display: 'flex', gap: 8 } },
                            [
                              ['yes', true, 'Yes', C.gr],
                              ['no', false, 'No', C.rd],
                              ['na', null, 'N/A', C.mu],
                            ].map(function (item) {
                              var bval = item[1];
                              var lbl = item[2];
                              var col = item[3];
                              var isActive = call.neededToPullProgramming === bval;
                              return /*#__PURE__*/ React.createElement(
                                'button',
                                {
                                  key: lbl,
                                  onClick: function () {
                                    updBuddy({ neededToPullProgramming: bval });
                                  },
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 10,
                                    padding: '3px 10px',
                                    borderRadius: 4,
                                    border: '1px solid ' + (isActive ? col : C.bo),
                                    background: isActive ? col + '22' : 'transparent',
                                    color: isActive ? col : C.mu,
                                    cursor: 'pointer',
                                  },
                                },
                                lbl
                              );
                            })
                          )
                        ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { marginBottom: 8 } },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.gr,
                              letterSpacing: 1,
                              marginBottom: 3,
                            },
                          },
                          'AGENT NOTES'
                        ),
                        /*#__PURE__*/ React.createElement('textarea', {
                          value: call.agentNotes || '',
                          onChange: (e) => updBuddy({ agentNotes: e.target.value }),
                          rows: 3,
                          placeholder: 'Your notes from sitting with them...',
                          style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                        })
                      ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        null,
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              color: C.pu,
                              letterSpacing: 1,
                              marginBottom: 3,
                            },
                          },
                          'TRAINEE NOTES'
                        ),
                        /*#__PURE__*/ React.createElement('textarea', {
                          value: call.traineeNotes || '',
                          onChange: (e) => updBuddy({ traineeNotes: e.target.value }),
                          rows: 3,
                          placeholder: "Trainee's own notes or reflections...",
                          style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5 },
                        })
                      )
                    ),
                  !isEditing &&
                    /*#__PURE__*/ React.createElement(
                      'div',
                      null,
                      call.newHireName &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8 } },
                          'New Hire: ',
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { color: C.pu, fontWeight: 'bold' } },
                            call.newHireName
                          ),
                          call.observerName &&
                            /*#__PURE__*/ React.createElement(
                              'span',
                              { style: { marginLeft: 12 } },
                              'Observer: ',
                              /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { color: C.tx } },
                                call.observerName
                              )
                            )
                        ),
                      !call.newHireName &&
                        call.observerName &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 8 } },
                          'Observer: ',
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { color: C.tx } },
                            call.observerName
                          )
                        ),
                      call.schemaVersion === 'v3'
                        ? /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                background: C.su,
                                border: '1px solid ' + C.bo,
                                borderRadius: 6,
                                padding: '6px 10px',
                                marginBottom: 10,
                              },
                            },
                            brLines(call).map(function (l) {
                              return /*#__PURE__*/ React.createElement(
                                'div',
                                {
                                  key: l,
                                  style: {
                                    fontFamily: MO,
                                    fontSize: 11,
                                    color: C.tx,
                                    marginBottom: 4,
                                    whiteSpace: 'pre-wrap',
                                  },
                                },
                                l
                              );
                            })
                          )
                        : call.schemaVersion === 'v2'
                          ? /*#__PURE__*/ React.createElement(
                              'div',
                              {
                                style: {
                                  background: C.su,
                                  border: '1px solid ' + C.bo,
                                  borderRadius: 6,
                                  padding: '6px 10px',
                                  marginBottom: 10,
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
                                    marginBottom: 6,
                                  },
                                },
                                'RATINGS'
                              ),
                              [
                                ['Problem Navigation', call.problemNavigation],
                                ['Call Etiquette', call.callEtiquette],
                                ['Confidence in Delivery', call.confidenceInDelivery],
                              ].map(function (pair) {
                                var lbl = pair[0];
                                var val = pair[1];
                                var col = val === 3 ? C.gr : val === 2 ? C.yl : val === 1 ? C.rd : C.mu;
                                var txt =
                                  val === 3
                                    ? 'Great Work'
                                    : val === 2
                                      ? 'Good Work'
                                      : val === 1
                                        ? 'Needs Work'
                                        : 'Not scored';
                                return /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    key: lbl,
                                    style: { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 },
                                  },
                                  lbl + ': ',
                                  /*#__PURE__*/ React.createElement(
                                    'span',
                                    { style: { color: col, fontWeight: 'bold' } },
                                    txt
                                  )
                                );
                              }),
                              call.situationalFlags &&
                                call.situationalFlags.length > 0 &&
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  { style: { marginTop: 6 } },
                                  /*#__PURE__*/ React.createElement(
                                    'div',
                                    {
                                      style: {
                                        fontFamily: MO,
                                        fontSize: 9,
                                        color: C.yl,
                                        letterSpacing: 1,
                                        marginBottom: 3,
                                      },
                                    },
                                    'SITUATIONAL FLAGS'
                                  ),
                                  call.situationalFlags.map(function (f) {
                                    var flagNames = {
                                      disconnected: 'Call disconnected before completion',
                                      hostile: 'Customer was hostile or escalated',
                                      technical: 'Technical issue affected call',
                                      calledAway: 'Observer was called away',
                                      observerTookOver: 'Observer took over the call',
                                    };
                                    return /*#__PURE__*/ React.createElement(
                                      'div',
                                      {
                                        key: f,
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 10,
                                          color: C.yl,
                                          marginBottom: 2,
                                        },
                                      },
                                      '! ',
                                      flagNames[f] || f
                                    );
                                  })
                                )
                            )
                          : /*#__PURE__*/ React.createElement(
                              'div',
                              null,
                              (call.independence || call.confidence) &&
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 },
                                  },
                                  call.independence &&
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                      'Independence: ',
                                      /*#__PURE__*/ React.createElement(
                                        'span',
                                        {
                                          style: {
                                            color:
                                              call.independence === 'exceeding'
                                                ? C.gr
                                                : call.independence === 'independent'
                                                  ? C.yl
                                                  : C.rd,
                                            fontWeight: 'bold',
                                          },
                                        },
                                        call.independence === 'exceeding'
                                          ? 'Exceeded Expectations'
                                          : call.independence === 'independent'
                                            ? 'Handled Independently'
                                            : 'Needed Guidance'
                                      )
                                    ),
                                  call.confidence &&
                                    /*#__PURE__*/ React.createElement(
                                      'span',
                                      { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                                      'Confidence: ',
                                      /*#__PURE__*/ React.createElement(
                                        'span',
                                        {
                                          style: {
                                            color:
                                              call.confidence === 'confident'
                                                ? C.gr
                                                : call.confidence === 'developing'
                                                  ? C.yl
                                                  : C.rd,
                                            fontWeight: 'bold',
                                          },
                                        },
                                        call.confidence === 'confident'
                                          ? 'Confident'
                                          : call.confidence === 'developing'
                                            ? 'Developing'
                                            : 'Low'
                                      )
                                    )
                                ),
                              call.checklist &&
                                Object.values(call.checklist).some(Boolean) &&
                                /*#__PURE__*/ React.createElement(
                                  'div',
                                  {
                                    style: {
                                      background: C.su,
                                      border: '1px solid ' + C.bo,
                                      borderRadius: 6,
                                      padding: '6px 10px',
                                      marginBottom: 10,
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
                                        marginBottom: 4,
                                      },
                                    },
                                    'CHECKLIST'
                                  ),
                                  CK_ITEMS.map(function (pair) {
                                    var key = pair[0],
                                      lbl =
                                        key === 'loggedWintouch'
                                          ? 'Logged ' + ticketName(call) + ' ticket'
                                          : pair[1];
                                    var val = call.checklist[key];
                                    if (val === true)
                                      return /*#__PURE__*/ React.createElement(
                                        'div',
                                        {
                                          key: key,
                                          style: {
                                            fontFamily: MO,
                                            fontSize: 10,
                                            color: C.gr,
                                            marginBottom: 2,
                                          },
                                        },
                                        'checkmark' === key ? '' : '',
                                        ' ',
                                        '✓ ' + lbl,
                                        key === 'loggedWintouch' && call.wintouchCaseNum
                                          ? /*#__PURE__*/ React.createElement(
                                              'span',
                                              { style: { color: C.mu } },
                                              ' - Case# ' + call.wintouchCaseNum
                                            )
                                          : null
                                      );
                                    if (val === 'na')
                                      return /*#__PURE__*/ React.createElement(
                                        'div',
                                        {
                                          key: key,
                                          style: {
                                            fontFamily: MO,
                                            fontSize: 10,
                                            color: C.mu,
                                            marginBottom: 2,
                                          },
                                        },
                                        '- ' + lbl + ' (N/A)'
                                      );
                                    return /*#__PURE__*/ React.createElement(
                                      'div',
                                      {
                                        key: key + 'x',
                                        style: {
                                          fontFamily: MO,
                                          fontSize: 10,
                                          color: C.rd,
                                          marginBottom: 2,
                                        },
                                      },
                                      'x ' + lbl
                                    );
                                  })
                                )
                            ),
                      call.agentNotes &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginBottom: call.traineeNotes ? 10 : 0 } },
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.gr,
                                letterSpacing: 1,
                                marginBottom: 4,
                              },
                            },
                            'AGENT NOTES'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                color: C.tx,
                                lineHeight: 1.5,
                                whiteSpace: 'pre-wrap',
                              },
                            },
                            call.agentNotes
                          )
                        ),
                      call.traineeNotes &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          null,
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 9,
                                color: C.pu,
                                letterSpacing: 1,
                                marginBottom: 4,
                              },
                            },
                            'TRAINEE NOTES'
                          ),
                          /*#__PURE__*/ React.createElement(
                            'div',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                color: C.tx,
                                lineHeight: 1.5,
                                whiteSpace: 'pre-wrap',
                              },
                            },
                            call.traineeNotes
                          )
                        ),
                      call.neededToPullProgramming !== null &&
                        call.neededToPullProgramming !== undefined &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginTop: 6 } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                            'NEEDED TO PULL PROGRAMMING: '
                          ),
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontFamily: MO,
                                fontSize: 11,
                                fontWeight: 'bold',
                                color:
                                  call.neededToPullProgramming === true
                                    ? C.mu
                                    : call.neededToPullProgramming === false
                                      ? C.gr
                                      : C.mu,
                              },
                            },
                            call.neededToPullProgramming === true
                              ? 'Yes'
                              : call.neededToPullProgramming === false
                                ? 'No'
                                : 'N/A'
                          )
                        ),
                      call.wintouchCaseNum &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            { style: { fontFamily: MO, fontSize: 9, color: C.mu, letterSpacing: 1 } },
                            'CASE #:'
                          ),
                          /*#__PURE__*/ React.createElement('input', {
                            readOnly: true,
                            value: call.wintouchCaseNum,
                            onClick: function (e) {
                              e.target.select();
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              fontWeight: 'bold',
                              color: C.te,
                              background: C.su,
                              border: '1px solid ' + C.bo,
                              borderRadius: 4,
                              outline: 'none',
                              cursor: 'text',
                              width: 90,
                              padding: '2px 6px',
                            },
                          })
                        ),
                      !call.agentNotes &&
                        !call.traineeNotes &&
                        !call.independence &&
                        !call.confidence &&
                        call.schemaVersion !== 'v2' &&
                        call.schemaVersion !== 'v3' &&
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                          'No notes recorded.'
                        ),
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { marginTop: 10 } },
                        (function () {
                          var dimLbl = function (n) {
                            return n === 3
                              ? 'Great Work'
                              : n === 2
                                ? 'Good Work'
                                : n === 1
                                  ? 'Needs Work'
                                  : 'Not rated';
                          };
                          var pullLbl =
                            call.neededToPullProgramming === true
                              ? 'Yes'
                              : call.neededToPullProgramming === false
                                ? 'No'
                                : 'N/A';
                          var flagNames = {
                            disconnected: 'Call disconnected before completion',
                            hostile: 'Hostile customer',
                            technical: 'Technical issue',
                            calledAway: 'Observer called away',
                            observerTookOver: 'Observer took over',
                          };
                          var exportTxt =
                            call.schemaVersion === 'v3'
                              ? 'Date: ' +
                                fmtShortDate(call.date) +
                                '\nObserver: ' +
                                (call.observerName || '\u2014') +
                                '\nNew Hire: ' +
                                hire.name +
                                '\nCase #: ' +
                                (call.wintouchCaseNum || '\u2014') +
                                '\n\n' +
                                brLines(call).join('\n') +
                                (call.agentNotes ? '\n\nObservation Notes:\n' + call.agentNotes : '') +
                                (call.traineeNotes ? '\n\nTrainee Notes:\n' + call.traineeNotes : '')
                              : call.schemaVersion === 'v2'
                                ? 'Date: ' +
                                  fmtShortDate(call.date) +
                                  '\nObserver: ' +
                                  (call.observerName || '—') +
                                  '\nNew Hire: ' +
                                  hire.name +
                                  '\nCase #: ' +
                                  (call.wintouchCaseNum || '—') +
                                  '\n\nRATINGS\nProblem Navigation: ' +
                                  dimLbl(call.problemNavigation) +
                                  '\nCall Etiquette: ' +
                                  dimLbl(call.callEtiquette) +
                                  '\nConfidence in Delivery: ' +
                                  dimLbl(call.confidenceInDelivery) +
                                  '\n\nNeeded to pull programming: ' +
                                  pullLbl +
                                  (call.situationalFlags && call.situationalFlags.length
                                    ? '\nSituational Flags: ' +
                                      call.situationalFlags
                                        .map(function (f) {
                                          return flagNames[f] || f;
                                        })
                                        .join(', ')
                                    : '') +
                                  (call.agentNotes ? '\n\nObserver Notes:\n' + call.agentNotes : '') +
                                  (call.traineeNotes ? '\n\nTrainee Notes:\n' + call.traineeNotes : '')
                                : 'Date: ' +
                                  fmtShortDate(call.date) +
                                  '\nObserver: ' +
                                  (call.observerName || '—') +
                                  '\nNew Hire: ' +
                                  hire.name +
                                  '\n\nIndependence: ' +
                                  (call.independence === 'exceeding'
                                    ? 'Exceeded Expectations'
                                    : call.independence === 'independent'
                                      ? 'Handled Independently'
                                      : 'Needed Guidance') +
                                  '\nConfidence: ' +
                                  (call.confidence === 'confident'
                                    ? 'Confident'
                                    : call.confidence === 'developing'
                                      ? 'Developing'
                                      : 'Low') +
                                  '\nNeeded to pull programming: ' +
                                  pullLbl +
                                  (call.agentNotes ? '\n\nObserver Notes:\n' + call.agentNotes : '') +
                                  (call.traineeNotes ? '\n\nTrainee Notes:\n' + call.traineeNotes : '');
                          var doExport = function () {
                            navigator.clipboard.writeText(exportTxt).catch(function () {
                              var ta = document.createElement('textarea');
                              ta.value = exportTxt;
                              document.body.appendChild(ta);
                              ta.select();
                              document.execCommand('copy');
                              document.body.removeChild(ta);
                            });
                          };
                          return /*#__PURE__*/ React.createElement(
                            'button',
                            {
                              onClick: doExport,
                              style: {
                                fontFamily: MO,
                                fontSize: 10,
                                padding: '4px 12px',
                                borderRadius: 5,
                                border: '1px solid ' + C.te + '66',
                                background: C.te + '11',
                                color: C.te,
                                cursor: 'pointer',
                              },
                            },
                            '\uD83D\uDCCB Copy Call Summary'
                          );
                        })()
                      )
                    )
                )
            );
          })
        ),
      section === 'eval' &&
        (() => {
          const ev = hire.trainingEval;
          const allRated = evalAllRated();
          const ratingBg = (r) =>
            r === 'needs-work'
              ? C.rd + '22'
              : r === 'good'
                ? C.gr + '22'
                : r === 'great'
                  ? C.bl + '22'
                  : 'transparent';
          const ratingBdr = (r) =>
            r === 'needs-work'
              ? C.rd + '66'
              : r === 'good'
                ? C.gr + '66'
                : r === 'great'
                  ? C.bl + '66'
                  : C.bo;
          const sectionStatus = (group) => {
            const cats = Object.values(ev[group] || {});
            const rated = cats.filter((c) => c.rating != null).length;
            if (rated === 0) return null;
            const needs = cats.filter((c) => c.rating === 'needs-work').length;
            if (needs === 0) return { label: 'On Track', color: C.gr };
            if (needs <= 2) return { label: 'Needs Attention', color: C.yl };
            return { label: 'At Risk', color: C.rd };
          };
          const dmpStatus = sectionStatus('dmpValues');
          const tswpStatus = sectionStatus('tswp');
          const RatingBtn = ({ val, cur, onClick, color, label }) =>
            /*#__PURE__*/ React.createElement(
              'button',
              {
                onClick: onClick,
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '3px 10px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  border: `1px solid ${cur === val ? color + '99' : C.bo}`,
                  background: cur === val ? color + '22' : C.ca,
                  color: cur === val ? color : C.mu,
                  transition: 'all .15s',
                  flexShrink: 0,
                },
              },
              label
            ); // Plain function (not a component) so the notes input is not remounted on every keystroke.
          const renderCategoryRow = (group, catKey, label) => {
            const cat = ev[group][catKey];
            return /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: ratingBg(cat.rating),
                  border: `1px solid ${ratingBdr(cat.rating)}`,
                  borderRadius: 7,
                  padding: '10px 12px',
                  marginBottom: 6,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    marginBottom: cat.rating ? 6 : 0,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'span',
                  { style: { fontFamily: MO, fontSize: 11, color: C.tx, flex: 1, minWidth: 120 } },
                  label
                ),
                /*#__PURE__*/ React.createElement(RatingBtn, {
                  val: 'needs-work',
                  cur: cat.rating,
                  onClick: () => setEvalRating(group, catKey, 'needs-work'),
                  color: C.rd,
                  label: 'Needs Work',
                }),
                /*#__PURE__*/ React.createElement(RatingBtn, {
                  val: 'good',
                  cur: cat.rating,
                  onClick: () => setEvalRating(group, catKey, 'good'),
                  color: C.gr,
                  label: 'Good Work',
                }),
                /*#__PURE__*/ React.createElement(RatingBtn, {
                  val: 'great',
                  cur: cat.rating,
                  onClick: () => setEvalRating(group, catKey, 'great'),
                  color: C.bl,
                  label: 'Great Work',
                })
              ),
              cat.rating &&
                /*#__PURE__*/ React.createElement('input', {
                  value: cat.notes,
                  onChange: (e) => setEvalNotes(group, catKey, e.target.value),
                  placeholder: 'Notes (optional)\u2026',
                  style: {
                    ...inpS,
                    width: '100%',
                    fontSize: 11,
                    padding: '4px 8px',
                    boxSizing: 'border-box',
                  },
                })
            );
          };
          return /*#__PURE__*/ React.createElement(
            'div',
            null,
            ev.signedOff
              ? /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        flex: 1,
                        fontFamily: MO,
                        fontSize: 13,
                        color: C.gr,
                        background: C.gr + '11',
                        border: '1px solid ' + C.gr + '44',
                        borderRadius: 8,
                        padding: '14px 16px',
                        textAlign: 'center',
                      },
                    },
                    '\u2705 TRAINING COMPLETE \u2014 Signed off ',
                    fmtShortDate(ev.signedOffDate)
                  ),
                  /*#__PURE__*/ React.createElement('input', {
                    type: 'date',
                    title: 'Change sign-off date (also updates Programming / Installation Day 1)',
                    value: ev.signedOffDate || '',
                    onChange: function (e) {
                      changeSignOffDate(e.target.value);
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 6,
                      padding: '6px 8px',
                      color: C.tx,
                      outline: 'none',
                      colorScheme: 'dark',
                      flexShrink: 0,
                    },
                  }),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: undoSignOff,
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1px solid ' + C.mu + '55',
                        background: 'transparent',
                        color: C.mu,
                        cursor: 'pointer',
                        flexShrink: 0,
                      },
                    },
                    '\u21A9 Undo'
                  )
                )
              : /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: signOff,
                    disabled: !allRated,
                    style: {
                      width: '100%',
                      fontFamily: MO,
                      fontSize: 13,
                      fontWeight: 'bold',
                      padding: '12px',
                      marginBottom: 14,
                      border: 'none',
                      borderRadius: 8,
                      cursor: allRated ? 'pointer' : 'default',
                      background: allRated ? C.gr : C.bo,
                      color: allRated ? '#fff' : C.mu,
                      opacity: allRated ? 1 : 0.5,
                      transition: 'all .3s',
                    },
                  },
                  '\u2705 CLEAR FOR SOLO \u2014 Sign Off',
                  !allRated ? ' (' + trainingGraduationMissing(hire).join('; ') + ')' : ''
                ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  marginBottom: 10,
                },
              },
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: (e) => {
                    flash(e);
                    copyEvalReport();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedEval ? C.gr + '22' : C.ca,
                    border: `1px solid ${copiedEval ? C.gr : C.bo}`,
                    borderRadius: 6,
                    color: copiedEval ? C.gr : C.tx,
                    cursor: 'pointer',
                    transition: 'all .3s',
                  },
                },
                copiedEval ? '✓ COPIED' : '📤 Copy Report'
              ),
              /*#__PURE__*/ React.createElement(
                'button',
                {
                  onClick: function (e) {
                    flash(e);
                    copyEvalFeedback();
                  },
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 12px',
                    background: copiedEvalFeedback ? C.pu + '22' : C.ca,
                    border: '1px solid ' + (copiedEvalFeedback ? C.pu : C.pu + '66'),
                    borderRadius: 6,
                    color: C.pu,
                    cursor: 'pointer',
                    transition: 'all .3s',
                  },
                },
                copiedEvalFeedback ? '✓ COPIED' : 'Feedback'
              )
            ),
            ev.signedOff &&
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { marginBottom: 14 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 } },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 } },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      id: 'supSent',
                      checked: supEmailSent,
                      onChange: function (e) {
                        setSupEmailSent(e.target.checked);
                      },
                      style: { accentColor: C.gr, cursor: 'pointer', width: 14, height: 14 },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function (e) {
                          flash(e);
                          copyEvalSupEmail();
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '5px 12px',
                          background: copiedEvalSupEmail ? C.gr + '22' : C.ca,
                          border: '1px solid ' + (copiedEvalSupEmail ? C.gr : C.bl),
                          borderRadius: 6,
                          color: copiedEvalSupEmail ? C.gr : C.bl,
                          cursor: 'pointer',
                          transition: 'all .3s',
                        },
                      },
                      copiedEvalSupEmail ? '✓ COPIED' : '📧 Final Email — Supervisor'
                    ),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function (e) {
                          flash(e);
                          copySubject('eval', subjectEval);
                        },
                        title: 'Copy just the subject line',
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '5px 10px',
                          background: copiedSubjectStage === 'eval' ? C.gr + '22' : C.ca,
                          border: '1px solid ' + (copiedSubjectStage === 'eval' ? C.gr : C.mu),
                          borderRadius: 6,
                          color: copiedSubjectStage === 'eval' ? C.gr : C.mu,
                          cursor: 'pointer',
                          transition: 'all .3s',
                        },
                      },
                      copiedSubjectStage === 'eval' ? '✓ COPIED' : '📋 Subject'
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 } },
                    /*#__PURE__*/ React.createElement('input', {
                      type: 'checkbox',
                      id: 'agentSent',
                      checked: agentEmailSent,
                      onChange: function (e) {
                        setAgentEmailSent(e.target.checked);
                      },
                      style: { accentColor: C.gr, cursor: 'pointer', width: 14, height: 14 },
                    }),
                    /*#__PURE__*/ React.createElement(
                      'button',
                      {
                        onClick: function (e) {
                          flash(e);
                          copyEvalAgentEmail();
                        },
                        style: {
                          fontFamily: MO,
                          fontSize: 11,
                          padding: '5px 12px',
                          background: copiedEvalAgentEmail ? C.gr + '22' : C.ca,
                          border: '1px solid ' + (copiedEvalAgentEmail ? C.gr : C.te),
                          borderRadius: 6,
                          color: copiedEvalAgentEmail ? C.gr : C.te,
                          cursor: 'pointer',
                          transition: 'all .3s',
                        },
                      },
                      copiedEvalAgentEmail ? '✓ COPIED' : '📧 Final Email — Agent'
                    )
                  )
                )
              ),
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  background: C.ca,
                  border: '1px solid ' + C.bo,
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 12,
                },
              },
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'flex',
                    gap: 14,
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    marginBottom: 10,
                  },
                },
                quizAvg != null &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                    'Avg Quiz: ',
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          color: quizAvg >= 90 ? C.gr : quizAvg >= 70 ? C.yl : C.rd,
                          fontWeight: 'bold',
                        },
                      },
                      quizAvg,
                      '%'
                    )
                  ),
                finalQuizPct != null &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu } },
                    'Final Quiz: ',
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          color: finalQuizPct >= 90 ? C.gr : finalQuizPct >= 75 ? C.yl : C.rd,
                          fontWeight: 'bold',
                        },
                      },
                      finalQuizPct,
                      '%'
                    )
                  ),
                dmpStatus &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        fontWeight: 'bold',
                        color: dmpStatus.color,
                        background: dmpStatus.color + '22',
                        border: '1px solid ' + dmpStatus.color + '55',
                        borderRadius: 4,
                        padding: '2px 8px',
                      },
                    },
                    'DMP: ',
                    dmpStatus.label
                  ),
                tswpStatus &&
                  /*#__PURE__*/ React.createElement(
                    'span',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 10,
                        fontWeight: 'bold',
                        color: tswpStatus.color,
                        background: tswpStatus.color + '22',
                        border: '1px solid ' + tswpStatus.color + '55',
                        borderRadius: 4,
                        padding: '2px 8px',
                      },
                    },
                    'TSWP: ',
                    tswpStatus.label
                  )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                {
                  style: {
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 8,
                    marginBottom: 10,
                    paddingTop: 8,
                    borderTop: '1px solid ' + C.bo,
                  },
                },
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'OVERALL STRENGTHS'
                  ),
                  /*#__PURE__*/ React.createElement('textarea', {
                    value: hire.evalDoingWell || '',
                    onChange: function (e) {
                      onUpdate({ ...hire, evalDoingWell: e.target.value });
                    },
                    onBlur: function (e) {
                      onUpdate({ ...hire, evalDoingWell: e.target.value.trim() });
                    },
                    placeholder: 'Paste strengths summary here...',
                    rows: 3,
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.bg,
                      border: '1px solid ' + C.bo,
                      borderRadius: 5,
                      padding: '6px 8px',
                      color: C.gr,
                      outline: 'none',
                      width: '100%',
                      resize: 'vertical',
                      lineHeight: 1.5,
                      boxSizing: 'border-box',
                    },
                  })
                ),
                /*#__PURE__*/ React.createElement(
                  'div',
                  null,
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        color: C.mu,
                        letterSpacing: 1,
                        marginBottom: 4,
                      },
                    },
                    'OVERALL AREAS TO DEVELOP'
                  ),
                  /*#__PURE__*/ React.createElement('textarea', {
                    value: hire.evalAreasOfImprovement || '',
                    onChange: function (e) {
                      onUpdate({ ...hire, evalAreasOfImprovement: e.target.value });
                    },
                    onBlur: function (e) {
                      onUpdate({ ...hire, evalAreasOfImprovement: e.target.value.trim() });
                    },
                    placeholder: 'Paste areas to develop here...',
                    rows: 3,
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      background: C.bg,
                      border: '1px solid ' + C.bo,
                      borderRadius: 5,
                      padding: '6px 8px',
                      color: C.yl,
                      outline: 'none',
                      width: '100%',
                      resize: 'vertical',
                      lineHeight: 1.5,
                      boxSizing: 'border-box',
                    },
                  })
                )
              ),
              /*#__PURE__*/ React.createElement(
                'div',
                { style: { paddingTop: 6, borderTop: '1px solid ' + C.bo } },
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: function () {
                      setPhaseNarrativesExpanded(function (v) {
                        return !v;
                      });
                    },
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      background: 'none',
                      border: 'none',
                      color: C.mu,
                      cursor: 'pointer',
                      padding: '2px 0',
                      letterSpacing: 1,
                    },
                  },
                  phaseNarrativesExpanded ? 'Hide Phase Narratives' : 'Show Phase Narratives'
                ),
                phaseNarrativesExpanded &&
                  [
                    {
                      label: 'DAYS',
                      well: hire.doingWell,
                      areas: hire.areasOfImprovement,
                      show: !!(hire.doingWell || hire.areasOfImprovement),
                    },
                    {
                      label: 'MOCK',
                      well: hire.mockDoingWell,
                      areas: hire.mockAreasOfImprovement,
                      show: !!(
                        hire.mockCallsComplete &&
                        (hire.mockDoingWell || hire.mockAreasOfImprovement)
                      ),
                    },
                    {
                      label: 'BUDDY',
                      well: hire.buddyDoingWell,
                      areas: hire.buddyAreasOfImprovement,
                      show: !!(
                        hire.buddyCallsComplete &&
                        (hire.buddyDoingWell || hire.buddyAreasOfImprovement)
                      ),
                    },
                  ]
                    .filter(function (ph) {
                      return ph.show;
                    })
                    .map(function (ph) {
                      return /*#__PURE__*/ React.createElement(
                        'div',
                        {
                          key: ph.label,
                          style: {
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 8,
                            marginTop: 8,
                            paddingTop: 8,
                            borderTop: '1px solid ' + C.bo,
                          },
                        },
                        /*#__PURE__*/ React.createElement(
                          'div',
                          { style: { fontFamily: MO, fontSize: 11, color: C.tx, lineHeight: 1.5 } },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                display: 'block',
                                marginBottom: 2,
                              },
                            },
                            ph.label,
                            ' \u2014 STRENGTHS'
                          ),
                          ph.well
                            ? /*#__PURE__*/ React.createElement('span', { style: { color: C.gr } }, ph.well)
                            : /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { color: C.mu, fontStyle: 'italic' } },
                                '\u2014'
                              )
                        ),
                        /*#__PURE__*/ React.createElement(
                          'div',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              color: C.tx,
                              lineHeight: 1.5,
                              borderLeft: '1px solid ' + C.bo,
                              paddingLeft: 8,
                            },
                          },
                          /*#__PURE__*/ React.createElement(
                            'span',
                            {
                              style: {
                                fontSize: 9,
                                color: C.mu,
                                letterSpacing: 1,
                                display: 'block',
                                marginBottom: 2,
                              },
                            },
                            ph.label,
                            ' \u2014 AREAS TO DEVELOP'
                          ),
                          ph.areas
                            ? /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { color: C.yl } },
                                ph.areas
                              )
                            : /*#__PURE__*/ React.createElement(
                                'span',
                                { style: { color: C.mu, fontStyle: 'italic' } },
                                '\u2014'
                              )
                        )
                      );
                    })
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 0, borderBottom: '1px solid ' + C.bo, marginBottom: 12 } },
              [
                ['dmp', 'DMP Values', dmpStatus],
                ['tswp', 'Tech Support Word Pictures', tswpStatus],
              ].map(([k, l, st]) =>
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    key: k,
                    onClick: () => setEvalSubTab(k),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      padding: '8px 16px',
                      cursor: 'pointer',
                      border: 'none',
                      borderBottom: `2px solid ${evalSubTab === k ? C.or : 'transparent'}`,
                      background: 'transparent',
                      color: evalSubTab === k ? C.or : C.mu,
                      transition: 'all .15s',
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                    },
                  },
                  l,
                  st &&
                    /*#__PURE__*/ React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 9,
                          fontWeight: 'bold',
                          color: st.color,
                          background: st.color + '22',
                          border: '1px solid ' + st.color + '44',
                          borderRadius: 3,
                          padding: '1px 5px',
                        },
                      },
                      st.label
                    )
                )
              )
            ),
            evalSubTab === 'dmp' &&
              /*#__PURE__*/ React.createElement(
                'div',
                null,
                renderCategoryRow('dmpValues', 'honestyIntegrity', 'Honesty and integrity'),
                renderCategoryRow('dmpValues', 'innovationInitiative', 'Innovation and initiative'),
                renderCategoryRow('dmpValues', 'responsiveness', 'Responsiveness'),
                renderCategoryRow('dmpValues', 'kindness', 'Kindness'),
                renderCategoryRow('dmpValues', 'fun', 'Fun!'),
                renderCategoryRow('dmpValues', 'profit', 'Profit'),
                renderCategoryRow('dmpValues', 'teamworkDmp', 'Teamwork'),
                renderCategoryRow('dmpValues', 'generosity', 'Generosity'),
                renderCategoryRow('dmpValues', 'appearance', 'Appearance')
              ),
            evalSubTab === 'tswp' &&
              /*#__PURE__*/ React.createElement(
                'div',
                null,
                renderCategoryRow('tswp', 'resolutionMindset', 'Resolution mindset'),
                renderCategoryRow('tswp', 'phoneEtiquette', 'Phone etiquette'),
                renderCategoryRow('tswp', 'attitude', 'Attitude'),
                renderCategoryRow('tswp', 'initiative', 'Initiative'),
                renderCategoryRow('tswp', 'documentingCalls', 'Documenting calls'),
                renderCategoryRow('tswp', 'responseToCoaching', 'Response to coaching'),
                renderCategoryRow('tswp', 'attendance', 'Attendance'),
                renderCategoryRow('tswp', 'teamworkTswp', 'Teamwork')
              )
          );
        })(),
      section === 'notes' &&
        /*#__PURE__*/ React.createElement(
          'div',
          null,
          /*#__PURE__*/ React.createElement(
            'div',
            {
              style: {
                background: C.ca,
                border: '1px solid ' + C.bo,
                borderRadius: 8,
                padding: 12,
                marginBottom: 14,
              },
            },
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 10, color: C.or, letterSpacing: 2, marginBottom: 8 } },
              noteReplyTo ? 'REPLY TO OBSERVATION' : 'ADD OBSERVATION'
            ),
            noteReplyTo &&
              (() => {
                const parent = hire.notes.find((x) => x.id === noteReplyTo);
                if (!parent) return null;
                return /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: {
                      background: C.bg,
                      border: '1px solid ' + C.bo,
                      borderRadius: 6,
                      padding: '6px 10px',
                      marginBottom: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    { style: { fontFamily: MO, fontSize: 11, color: C.mu, lineHeight: 1.4 } },
                    '\u21A9 Replying to: ',
                    /*#__PURE__*/ React.createElement(
                      'span',
                      { style: { color: C.tx } },
                      parent.body.slice(0, 80),
                      parent.body.length > 80 ? '…' : ''
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'button',
                    {
                      onClick: () => {
                        setNoteReplyTo(null);
                        setNoteTag('positive');
                      },
                      style: {
                        background: 'none',
                        border: 'none',
                        color: C.mu,
                        cursor: 'pointer',
                        fontSize: 11,
                        flexShrink: 0,
                      },
                    },
                    '\u2715'
                  )
                );
              })(),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' } },
              ['positive', 'coaching', 'improvement', 'milestone'].map((k) =>
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    key: k,
                    onClick: () => setNoteTag(k),
                    style: {
                      fontFamily: MO,
                      fontSize: 11,
                      padding: '4px 10px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      border: `1px solid ${noteTag === k ? tagCol(k) : C.bo}`,
                      background: noteTag === k ? tagCol(k) + '22' : C.ca,
                      color: noteTag === k ? tagCol(k) : C.mu,
                    },
                  },
                  tagIcon(k),
                  ' ',
                  tagLabel(k)
                )
              )
            ),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' } },
              /*#__PURE__*/ React.createElement('input', {
                type: 'date',
                value: noteDate,
                onChange: (e) => setNoteDate(e.target.value),
                style: { ...inpS, width: 140, colorScheme: 'dark' },
              }),
              /*#__PURE__*/ React.createElement('input', {
                type: 'time',
                value: noteTime,
                onChange: (e) => setNoteTime(e.target.value),
                style: { ...inpS, width: 110, colorScheme: 'dark' },
              }),
              noteTime &&
                /*#__PURE__*/ React.createElement(
                  'button',
                  {
                    onClick: () => setNoteTime(''),
                    title: 'Clear time (date only)',
                    style: {
                      fontFamily: MO,
                      fontSize: 10,
                      padding: '4px 8px',
                      background: C.ca,
                      border: '1px solid ' + C.bo,
                      borderRadius: 4,
                      color: C.mu,
                      cursor: 'pointer',
                    },
                  },
                  '\u2715 time'
                )
            ),
            /*#__PURE__*/ React.createElement('textarea', {
              value: noteBody,
              onChange: (e) => setNoteBody(e.target.value),
              onKeyDown: (e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) addNote();
              },
              placeholder: noteReplyTo
                ? 'Add a reply… Ctrl+Enter to save'
                : 'Add an observation… Ctrl+Enter to save',
              rows: 3,
              style: { ...inpS, width: '100%', resize: 'vertical', lineHeight: 1.5, marginBottom: 8 },
            }),
            /*#__PURE__*/ React.createElement(
              'div',
              { style: { display: 'flex', justifyContent: 'flex-end' } },
              /*#__PURE__*/ React.createElement(
                OBtn,
                { onClick: addNote, disabled: !noteBody.trim() },
                noteReplyTo ? '+ Add Reply' : '+ Add Observation'
              )
            )
          ),
          hire.notes.length === 0 &&
            /*#__PURE__*/ React.createElement(
              'div',
              {
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  color: C.mu,
                  textAlign: 'center',
                  padding: '20px 0',
                },
              },
              'No observations yet.'
            ),
          [...hire.notes]
            .filter((n) => !n.parentId)
            .sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')))
            .map((n) => {
              const replies = hire.notes
                .filter((x) => x.parentId === n.id)
                .sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')));
              return /*#__PURE__*/ React.createElement(
                'div',
                { key: n.id, style: { marginBottom: 8 } },
                /*#__PURE__*/ React.createElement(
                  'div',
                  {
                    style: { background: C.ca, border: '1px solid ' + C.bo, borderRadius: 7, padding: 12 },
                  },
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                        gap: 8,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                      /*#__PURE__*/ React.createElement(
                        'span',
                        {
                          style: {
                            fontFamily: MO,
                            fontSize: 9,
                            padding: '2px 6px',
                            borderRadius: 3,
                            border: '1px solid ' + tagCol(n.tag) + '55',
                            color: tagCol(n.tag),
                            background: tagCol(n.tag) + '11',
                          },
                        },
                        tagIcon(n.tag),
                        ' ',
                        tagLabel(n.tag)
                      ),
                      /*#__PURE__*/ React.createElement(
                        'span',
                        { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                        fmtShortDate(n.date),
                        n.time ? ' · ' + fmtTime(n.time) : ''
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 8, alignItems: 'center' } },
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () => {
                            setNoteReplyTo(n.id);
                            setNoteTag(n.tag);
                          },
                          style: {
                            background: 'none',
                            border: 'none',
                            color: C.bl,
                            cursor: 'pointer',
                            fontSize: 11,
                            fontFamily: MO,
                          },
                        },
                        '\u21A9 Reply'
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () =>
                            onUpdate({
                              ...hire,
                              notes: hire.notes.filter((x) => x.id !== n.id && x.parentId !== n.id),
                            }),
                          style: {
                            background: 'none',
                            border: 'none',
                            color: C.mu,
                            cursor: 'pointer',
                            fontSize: 11,
                          },
                        },
                        '\u2715'
                      )
                    )
                  ),
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      style: {
                        fontFamily: MO,
                        fontSize: 12,
                        color: C.tx,
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                      },
                    },
                    n.body
                  )
                ),
                replies.map((r) =>
                  /*#__PURE__*/ React.createElement(
                    'div',
                    {
                      key: r.id,
                      style: {
                        background: C.ca + '88',
                        border: '1px solid ' + C.bo,
                        borderRadius: 7,
                        padding: 10,
                        marginTop: 6,
                        marginLeft: 24,
                      },
                    },
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 5,
                          gap: 8,
                        },
                      },
                      /*#__PURE__*/ React.createElement(
                        'div',
                        { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
                        /*#__PURE__*/ React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 9,
                              padding: '2px 6px',
                              borderRadius: 3,
                              border: '1px solid ' + tagCol(r.tag) + '55',
                              color: tagCol(r.tag),
                              background: tagCol(r.tag) + '11',
                            },
                          },
                          tagIcon(r.tag),
                          ' ',
                          tagLabel(r.tag)
                        ),
                        /*#__PURE__*/ React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 9, color: C.mu } },
                          fmtShortDate(r.date),
                          r.time ? ' · ' + fmtTime(r.time) : ''
                        )
                      ),
                      /*#__PURE__*/ React.createElement(
                        'button',
                        {
                          onClick: () =>
                            onUpdate({ ...hire, notes: hire.notes.filter((x) => x.id !== r.id) }),
                          style: {
                            background: 'none',
                            border: 'none',
                            color: C.mu,
                            cursor: 'pointer',
                            fontSize: 11,
                          },
                        },
                        '\u2715'
                      )
                    ),
                    /*#__PURE__*/ React.createElement(
                      'div',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 12,
                          color: C.tx,
                          lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                        },
                      },
                      r.body
                    )
                  )
                )
              );
            })
        ),
      showScenarios &&
        /*#__PURE__*/ React.createElement(ScenarioLibraryModal, {
          scenarios: scenarios,
          onSave: updateScenarios,
          pathways: pathways,
          onSavePathways: updatePathways,
          bankMeta: bankMeta,
          onSaveBankMeta: updateBankMeta,
          onClose: () => setShowScenarios(false),
        })
    )
  );
}

