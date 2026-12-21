// ── Section 18: Training: Critical Thinking ──
// Records critical-thinking sessions and progress as part of the training workflow.

var CT_SCENARIOS = [
  {
    num: 1,
    name: 'The Broken Coffee Machine',
    tests: 'Fact-gathering, Groupthink awareness, Problem definition',
  },
  {
    num: 2,
    name: 'The Missing Package',
    tests: 'Problem definition, Assumption awareness, Adaptive thinking',
  },
  { num: 3, name: "The Car That Won't Start", tests: 'Using evidence, Fastest-test-first, Goal reframing' },
  {
    num: 4,
    name: 'The Unhappy Neighbor',
    tests: 'Perspective awareness, Strong questioning, Confirmation bias',
  },
  {
    num: 5,
    name: 'The Restaurant Wrong Order',
    tests: 'Pattern recognition, Root cause vs symptom, Systemic thinking',
  },
  {
    num: 6,
    name: "The Employee Who's Always Late",
    tests: 'Fact vs assumption, Strong questioning, Solution-focused thinking',
  },
  {
    num: 7,
    name: 'The Leaking Roof',
    tests: 'Sunk time fallacy, Assumption challenging, Problem redefinition',
  },
  {
    num: 8,
    name: 'The Breaker That Keeps Tripping',
    tests: 'Authority bias, Pattern recognition, Usage-condition analysis',
  },
];
var CT_SKILLS = [
  { key: 'factGathering', label: 'Fact Gathering' },
  { key: 'questionQuality', label: 'Question Quality' },
  { key: 'rootCauseDepth', label: 'Root Cause Depth' },
  { key: 'assumptionAwareness', label: 'Assumption Awareness' },
  { key: 'hypothesisBreadth', label: 'Hypothesis Breadth' },
  { key: 'prioritizationLogic', label: 'Prioritization Logic' },
  { key: 'adaptability', label: 'Adaptability' },
  { key: 'biasRecognition', label: 'Bias Recognition' },
];
var CT_SKILL_KEYS = CT_SKILLS.map(function (s) {
  return s.key;
});
/**
 * ctBand — compute a CT performance band label from a raw score.
 * Bands: "Excellent" (≥90%), "Good" (≥75%), "Fair" (≥60%), "Needs Work" (<60%).
 * @param {number} score - Raw score achieved.
 * @param {number} max - Maximum possible score.
 * @returns {string} Band label string.
 */
function ctBand(score, max) {
  if (max === 0) return '';
  var pct = score / max;
  if (pct >= 0.8) return 'Strong';
  if (pct >= 0.5) return 'Developing';
  return 'Needs Coaching';
}
/**
 * ctBandColor — return the UI color for a CT performance band label.
 * @param {string} band - Band label from ctBand().
 * @returns {string} CSS color value from C palette.
 */
function ctBandColor(band) {
  if (band === 'Strong') return C.gr;
  if (band === 'Developing') return C.yl;
  return C.rd;
}
/**
 * CTAgentModal — CT session detail modal for a single agent.
 * Shows all CT sessions with per-skill scores, trends, and band ratings.
 * Allows adding new CT session results via email paste.
 * @param {Object} agent - Agent object with ctSessions array.
 * @param {Function} onClose - Modal close handler.
 * @param {Function} onUpdate - Persist updated agent object.
 */
function CTAgentModal({ agent, onClose, onUpdate }) {
  var initScores = {};
  var initActive = {};
  CT_SKILL_KEYS.forEach(function (k) {
    initScores[k] = null;
    initActive[k] = true;
  });
  var initNotes = { q1: '', q2: '', q3: '', q4: '', q5: '' };
  var [view, setView] = useState('history');
  var [scenarioNum, setScNum] = useState('1');
  var [activeSkills, setActive] = useState(initActive);
  var [scores, setScores] = useState(initScores);
  var [notes, setNotes] = useState(initNotes);
  var [importText, setImport] = useState('');
  var [importMode, setImportMode] = useState(false);
  var [expandedIdx, setExpandedIdx] = useState(null);
  var sessions = agent.ctSessions || [];
  var resetForm = function () {
    var a = {};
    CT_SKILL_KEYS.forEach(function (k) {
      a[k] = true;
    });
    setActive(a);
    var s = {};
    CT_SKILL_KEYS.forEach(function (k) {
      s[k] = null;
    });
    setScores(s);
    setNotes({ q1: '', q2: '', q3: '', q4: '', q5: '' });
    setScNum('1');
    setImport('');
    setImportMode(false);
  };
  var handleImport = function () {
    var p = parseCTSessionEmail(importText);
    var sn = String(parseInt(p.scenarioNum) || 1);
    setScNum(sn);
    var a = {};
    CT_SKILL_KEYS.forEach(function (k) {
      a[k] = p.activeSkills[k] === true;
    });
    setActive(a);
    var s = {};
    CT_SKILL_KEYS.forEach(function (k) {
      s[k] = p.scores[k];
    });
    setScores(s);
    setNotes({
      q1: p.notes.q1 || '',
      q2: p.notes.q2 || '',
      q3: p.notes.q3 || '',
      q4: p.notes.q4 || '',
      q5: p.notes.q5 || '',
    });
    setImportMode(false);
  };
  var handleSave = function () {
    var total = 0,
      maxSc = 0;
    CT_SKILL_KEYS.forEach(function (k) {
      if (activeSkills[k]) {
        maxSc += 2;
        if (scores[k] != null) total += scores[k];
      }
    });
    var band = ctBand(total, maxSc);
    var newSession = {
      id: nid(),
      date: localISO(),
      scenarioNum: scenarioNum,
      scenarioName:
        (
          CT_SCENARIOS.find(function (s) {
            return String(s.num) === String(scenarioNum);
          }) || {}
        ).name || '',
      sessionNum: sessions.length + 1,
      activeSkills: Object.assign({}, activeSkills),
      scores: Object.assign({}, scores),
      notes: Object.assign({}, notes),
      totalScore: total,
      maxScore: maxSc,
      band: band,
    };
    onUpdate(Object.assign({}, agent, { ctSessions: sessions.concat([newSession]) }));
    resetForm();
    setView('history');
  };
  var handleDelete = function (sid) {
    if (!window.confirm('Delete this CT session? This cannot be undone.')) return;
    onUpdate(
      Object.assign({}, agent, {
        ctSessions: sessions.filter(function (s) {
          return s.id !== sid;
        }),
      })
    );
  };
  var scenario =
    CT_SCENARIOS.find(function (s) {
      return String(s.num) === String(scenarioNum);
    }) || CT_SCENARIOS[0];
  return React.createElement(
    'div',
    {
      style: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.7)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
    },
    React.createElement(
      'div',
      {
        style: {
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 10,
          padding: 20,
          width: 'min(700px,96vw)',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative',
        },
      },
      React.createElement(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          },
        },
        React.createElement(
          'div',
          null,
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 14, color: C.pu, fontWeight: 'bold' } },
            'Critical Thinking — ' + agent.name
          ),
          React.createElement(
            'div',
            { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginTop: 2 } },
            sessions.length + ' session' + (sessions.length !== 1 ? 's' : '') + ' recorded'
          )
        ),
        React.createElement(
          'button',
          {
            onClick: onClose,
            style: {
              fontFamily: MO,
              fontSize: 12,
              padding: '4px 10px',
              border: '1px solid ' + C.bo,
              borderRadius: 5,
              background: 'transparent',
              color: C.mu,
              cursor: 'pointer',
            },
          },
          '✕ Close'
        )
      ),
      React.createElement(
        'div',
        { style: { display: 'flex', gap: 8, marginBottom: 16 } },
        React.createElement(
          'button',
          {
            onClick: function () {
              setView('history');
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 14px',
              borderRadius: 5,
              border: '1px solid ' + (view === 'history' ? C.pu : C.bo),
              background: view === 'history' ? C.pu + '22' : C.ca,
              color: view === 'history' ? C.pu : C.mu,
              cursor: 'pointer',
            },
          },
          'History (' + sessions.length + ')'
        ),
        React.createElement(
          'button',
          {
            onClick: function () {
              setView('new');
              resetForm();
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '5px 14px',
              borderRadius: 5,
              border: '1px solid ' + (view === 'new' ? C.pu : C.bo),
              background: view === 'new' ? C.pu + '22' : C.ca,
              color: view === 'new' ? C.pu : C.mu,
              cursor: 'pointer',
            },
          },
          '+ New Session'
        )
      ),
      view === 'history' &&
        (sessions.length === 0
          ? React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 12, color: C.mu, textAlign: 'center', padding: 32 } },
              'No CT sessions recorded yet.'
            )
          : React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              sessions
                .slice()
                .reverse()
                .map(function (s, ri) {
                  var idx = sessions.length - 1 - ri;
                  var expanded = expandedIdx === idx;
                  var bColor = ctBandColor(s.band);
                  return React.createElement(
                    'div',
                    {
                      key: s.id,
                      style: {
                        background: C.ca,
                        border: '1px solid ' + C.bo,
                        borderRadius: 6,
                        overflow: 'hidden',
                      },
                    },
                    React.createElement(
                      'div',
                      {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          cursor: 'pointer',
                        },
                        onClick: function () {
                          setExpandedIdx(expanded ? null : idx);
                        },
                      },
                      React.createElement(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: 10 } },
                        React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                          s.date
                        ),
                        React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                          '#' + s.scenarioNum + ' ' + s.scenarioName
                        ),
                        React.createElement(
                          'span',
                          {
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '2px 7px',
                              borderRadius: 10,
                              border: '1px solid ' + bColor,
                              color: bColor,
                            },
                          },
                          s.band
                        )
                      ),
                      React.createElement(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                        React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 11, color: C.tx } },
                          (s.totalScore || 0) + '/' + s.maxScore
                        ),
                        React.createElement(
                          'span',
                          { style: { fontFamily: MO, fontSize: 10, color: C.mu } },
                          expanded ? '▲' : '▼'
                        )
                      )
                    ),
                    expanded &&
                      React.createElement(
                        'div',
                        { style: { padding: '0 12px 12px' } },
                        React.createElement(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 } },
                          CT_SKILLS.map(function (sk) {
                            if (!s.activeSkills[sk.key]) return null;
                            var sc = s.scores[sk.key];
                            var col = sc === 2 ? C.gr : sc === 1 ? C.yl : sc === 0 ? C.rd : C.mu;
                            return React.createElement(
                              'div',
                              {
                                key: sk.key,
                                style: {
                                  fontFamily: MO,
                                  fontSize: 10,
                                  padding: '3px 8px',
                                  borderRadius: 4,
                                  border: '1px solid ' + col + '55',
                                  color: col,
                                  background: col + '11',
                                },
                              },
                              sk.label + ': ' + (sc != null ? sc : '—')
                            );
                          })
                        ),
                        [1, 2, 3, 4, 5].map(function (q) {
                          var n = s.notes && s.notes['q' + q];
                          if (!n) return null;
                          return React.createElement(
                            'div',
                            { key: q, style: { marginBottom: 6 } },
                            React.createElement(
                              'div',
                              { style: { fontFamily: MO, fontSize: 10, color: C.pu, marginBottom: 2 } },
                              'Q' + q + ' Notes:'
                            ),
                            React.createElement(
                              'div',
                              {
                                style: {
                                  fontFamily: MO,
                                  fontSize: 11,
                                  color: C.tx,
                                  whiteSpace: 'pre-wrap',
                                },
                              },
                              n
                            )
                          );
                        }),
                        React.createElement(
                          'button',
                          {
                            onClick: function () {
                              handleDelete(s.id);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 10,
                              padding: '3px 8px',
                              border: '1px solid ' + C.rd + '44',
                              borderRadius: 4,
                              background: 'transparent',
                              color: C.rd,
                              cursor: 'pointer',
                              marginTop: 6,
                            },
                          },
                          '🗑 Delete Session'
                        )
                      )
                  );
                })
            )),
      view === 'new' &&
        React.createElement(
          'div',
          null,
          React.createElement(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 10 } },
            React.createElement(
              'button',
              {
                onClick: function () {
                  setImportMode(!importMode);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 10,
                  padding: '4px 10px',
                  border: '1px solid ' + C.bl,
                  borderRadius: 5,
                  background: importMode ? C.bl + '22' : 'transparent',
                  color: C.bl,
                  cursor: 'pointer',
                },
              },
              '📥 Import from Email'
            )
          ),
          importMode &&
            React.createElement(
              'div',
              { style: { marginBottom: 14 } },
              React.createElement('textarea', {
                value: importText,
                onChange: function (e) {
                  setImport(e.target.value);
                },
                placeholder: 'Paste Machform email content here...',
                style: {
                  width: '100%',
                  minHeight: 100,
                  fontFamily: MO,
                  fontSize: 11,
                  background: C.bg,
                  color: C.tx,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  padding: 8,
                  boxSizing: 'border-box',
                  resize: 'vertical',
                },
              }),
              React.createElement(
                'button',
                {
                  onClick: handleImport,
                  style: {
                    fontFamily: MO,
                    fontSize: 11,
                    padding: '5px 14px',
                    border: '1px solid ' + C.gr,
                    borderRadius: 5,
                    background: C.gr + '22',
                    color: C.gr,
                    cursor: 'pointer',
                    marginTop: 6,
                  },
                },
                'Parse Import'
              )
            ),
          React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 4 } },
              'Scenario'
            ),
            React.createElement(
              'select',
              {
                value: scenarioNum,
                onChange: function (e) {
                  setScNum(e.target.value);
                },
                style: {
                  fontFamily: MO,
                  fontSize: 11,
                  background: C.bg,
                  color: C.tx,
                  border: '1px solid ' + C.bo,
                  borderRadius: 5,
                  padding: '5px 8px',
                  width: '100%',
                },
              },
              CT_SCENARIOS.map(function (s) {
                return React.createElement(
                  'option',
                  { key: s.num, value: String(s.num) },
                  'Scenario ' + s.num + ': ' + s.name
                );
              })
            ),
            scenario &&
              React.createElement(
                'div',
                { style: { fontFamily: MO, fontSize: 10, color: C.mu, marginTop: 4 } },
                scenario.tests
              )
          ),
          React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 6 } },
              'Skills — toggle off any not scored this session'
            ),
            React.createElement(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
              CT_SKILLS.map(function (sk) {
                var isOn = activeSkills[sk.key];
                var sc = scores[sk.key];
                return React.createElement(
                  'div',
                  {
                    key: sk.key,
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 10px',
                      background: C.bg,
                      borderRadius: 5,
                      border: '1px solid ' + (isOn ? C.bo : C.bo + '44'),
                      opacity: isOn ? 1 : 0.4,
                    },
                  },
                  React.createElement(
                    'button',
                    {
                      onClick: function () {
                        var a = Object.assign({}, activeSkills);
                        a[sk.key] = !isOn;
                        setActive(a);
                      },
                      style: {
                        fontFamily: MO,
                        fontSize: 9,
                        padding: '2px 7px',
                        borderRadius: 3,
                        border: '1px solid ' + (isOn ? C.gr : C.mu),
                        background: 'transparent',
                        color: isOn ? C.gr : C.mu,
                        cursor: 'pointer',
                        flexShrink: 0,
                      },
                    },
                    isOn ? 'ON' : 'OFF'
                  ),
                  React.createElement(
                    'span',
                    { style: { fontFamily: MO, fontSize: 11, color: C.tx, flex: 1 } },
                    sk.label
                  ),
                  isOn &&
                    React.createElement(
                      'div',
                      { style: { display: 'flex', gap: 4 } },
                      [0, 1, 2].map(function (v) {
                        return React.createElement(
                          'button',
                          {
                            key: v,
                            onClick: function () {
                              var s = Object.assign({}, scores);
                              s[sk.key] = v;
                              setScores(s);
                            },
                            style: {
                              fontFamily: MO,
                              fontSize: 11,
                              padding: '3px 10px',
                              borderRadius: 4,
                              border:
                                '1px solid ' + (sc === v ? (v === 2 ? C.gr : v === 1 ? C.yl : C.rd) : C.bo),
                              background:
                                sc === v
                                  ? v === 2
                                    ? C.gr + '22'
                                    : v === 1
                                      ? C.yl + '22'
                                      : C.rd + '22'
                                  : 'transparent',
                              color: sc === v ? (v === 2 ? C.gr : v === 1 ? C.yl : C.rd) : C.mu,
                              cursor: 'pointer',
                            },
                          },
                          String(v)
                        );
                      })
                    )
                );
              })
            )
          ),
          React.createElement(
            'div',
            { style: { marginBottom: 12 } },
            React.createElement(
              'div',
              { style: { fontFamily: MO, fontSize: 11, color: C.mu, marginBottom: 6 } },
              'Question Notes'
            ),
            [1, 2, 3, 4, 5].map(function (q) {
              return React.createElement(
                'div',
                { key: q, style: { marginBottom: 8 } },
                React.createElement(
                  'div',
                  { style: { fontFamily: MO, fontSize: 10, color: C.pu, marginBottom: 3 } },
                  'Q' + q
                ),
                React.createElement('textarea', {
                  value: notes['q' + q],
                  onChange: function (e) {
                    var n = Object.assign({}, notes);
                    n['q' + q] = e.target.value;
                    setNotes(n);
                  },
                  placeholder: 'Notes for question ' + q + '...',
                  style: {
                    width: '100%',
                    minHeight: 56,
                    fontFamily: MO,
                    fontSize: 11,
                    background: C.bg,
                    color: C.tx,
                    border: '1px solid ' + C.bo,
                    borderRadius: 5,
                    padding: 6,
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  },
                })
              );
            })
          ),
          React.createElement(
            'div',
            { style: { display: 'flex', gap: 8 } },
            React.createElement(
              'button',
              {
                onClick: handleSave,
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 20px',
                  border: '1px solid ' + C.pu,
                  borderRadius: 6,
                  background: C.pu + '22',
                  color: C.pu,
                  cursor: 'pointer',
                },
              },
              'Save Session'
            ),
            React.createElement(
              'button',
              {
                onClick: function () {
                  resetForm();
                  setView('history');
                },
                style: {
                  fontFamily: MO,
                  fontSize: 12,
                  padding: '7px 16px',
                  border: '1px solid ' + C.bo,
                  borderRadius: 6,
                  background: 'transparent',
                  color: C.mu,
                  cursor: 'pointer',
                },
              },
              'Cancel'
            )
          )
        )
    )
  );
}
/**
 * CTOverview — CT performance overview grid for all active training agents.
 * Displays per-agent CT band scores across all skills with drill-down to CTAgentModal.
 * @param {Object[]} agents - Full agent roster array.
 * @param {Function} onUpdateAgent - Persist updates to a single agent.
 */
function CTOverview({ agents, onUpdateAgent }) {
  var [ctAgent, setCtAgent] = useState(null);
  var activeAgents = agents.filter(function (a) {
    return a.status !== 'inactive';
  });
  var handleUpdate = function (updated) {
    onUpdateAgent(updated);
    setCtAgent(updated);
  };
  return React.createElement(
    'div',
    { style: { padding: '0 4px' } },
    React.createElement(
      'div',
      { style: { fontFamily: MO, fontSize: 13, color: C.pu, fontWeight: 'bold', marginBottom: 12 } },
      'Critical Thinking Training — Session Tracker'
    ),
    React.createElement(
      'div',
      { style: { overflowX: 'auto' } },
      React.createElement(
        'table',
        { style: { width: '100%', borderCollapse: 'collapse', fontFamily: MO, fontSize: 11 } },
        React.createElement(
          'thead',
          null,
          React.createElement(
            'tr',
            { style: { borderBottom: '1px solid ' + C.bo } },
            ['Agent', 'Supervisor', 'Sessions', 'Last Scenario', 'Last Score', 'Band'].map(function (h) {
              return React.createElement(
                'th',
                {
                  key: h,
                  style: { padding: '6px 10px', textAlign: 'left', color: C.mu, fontWeight: 'normal' },
                },
                h
              );
            })
          )
        ),
        React.createElement(
          'tbody',
          null,
          activeAgents.map(function (a) {
            var sessions = a.ctSessions || [];
            var last = sessions.length > 0 ? sessions[sessions.length - 1] : null;
            var bColor = last ? ctBandColor(last.band) : C.mu;
            return React.createElement(
              'tr',
              {
                key: a.id,
                style: { borderBottom: '1px solid ' + C.bo + '44', cursor: 'pointer' },
                onClick: function () {
                  setCtAgent(a);
                },
              },
              React.createElement('td', { style: { padding: '7px 10px', color: C.tx } }, a.name),
              React.createElement(
                'td',
                { style: { padding: '7px 10px', color: C.mu } },
                a.supervisorName || '—'
              ),
              React.createElement(
                'td',
                { style: { padding: '7px 10px', color: sessions.length > 0 ? C.tx : C.mu } },
                sessions.length > 0 ? sessions.length : '—'
              ),
              React.createElement(
                'td',
                { style: { padding: '7px 10px', color: C.mu } },
                last ? '#' + last.scenarioNum + ' ' + last.scenarioName : '—'
              ),
              React.createElement(
                'td',
                { style: { padding: '7px 10px', color: last ? C.tx : C.mu } },
                last ? last.totalScore + '/' + last.maxScore : '—'
              ),
              React.createElement(
                'td',
                { style: { padding: '7px 10px' } },
                last
                  ? React.createElement(
                      'span',
                      {
                        style: {
                          fontFamily: MO,
                          fontSize: 10,
                          padding: '2px 7px',
                          borderRadius: 10,
                          border: '1px solid ' + bColor,
                          color: bColor,
                        },
                      },
                      last.band
                    )
                  : React.createElement('span', { style: { color: C.mu } }, '—')
              )
            );
          })
        )
      )
    ),
    ctAgent &&
      React.createElement(CTAgentModal, {
        agent: ctAgent,
        onClose: function () {
          setCtAgent(null);
        },
        onUpdate: handleUpdate,
      })
  );
}

