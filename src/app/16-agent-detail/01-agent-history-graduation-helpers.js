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
