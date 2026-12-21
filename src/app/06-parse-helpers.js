// ── Section 08: Parse Helpers ──
// Converts pasted training and call text into structured records. The training views use these helpers
// before showing or saving parsed details.

/**
 * parseMockCallEmail — extract mock call session data from a pasted email string.
 * Parses agent name, date, call count, scores, and evaluator notes.
 * @param {string} txt - Raw pasted email text.
 * @returns {Object|null} Parsed mock call record, or null if parse fails.
 */
function parseMockCallEmail(txt) {
  const out = {
    date: '',
    time: '',
    trainerName: '',
    agentName: '',
    agentEmail: '',
    supervisorEmail: '',
    scenarioNum: '',
    callTitle: '',
    askedCompanyName: '',
    askedMyName: '',
    askedPanelType: '',
    callDropped: '',
    triedCallBack: '',
    onHoldCount: '',
    askedBeforeHold: '',
    thankedForHolding: '',
    pulledPanelProgramming: '',
    whatWentWell: '',
    whatToImprove: '',
    loggedWintouch: '',
    wintouchCaseNum: '',
    wintouchQuality: null,
    wintouchNotesFeedback: '',
    totalCallTime: '',
    resolved: null,
    overallPerformance: null,
    feedbackFromCall: '',
    details: '',
    duration: null,
  };
  const lines = txt.split('\n');
  let i = 0,
    lastAnchor = '';
  // A missing or unfamiliar answer is unobserved, never an implied passing grade.
  const ratingMap = (r) => {
    const value = r.trim().replace(/^[-–—]\s*/, '').trim();
    const match = value.match(/^(great(?:\s+(?:work|job))?|good(?:\s+(?:work|job))?|needs[-\s]+(?:work|improvement))\s*(?:[.!]*$|[:–—(]|-\s)/i);
    return match ? (match[1].toLowerCase().startsWith('great') ? 'great' : match[1].toLowerCase().startsWith('good') ? 'good' : 'needs-work') : null;
  };
  const boolStr = (v) => {
    const answer = v.trim().toLowerCase();
    return answer === 'yes' ? true : answer === 'no' ? false : null;
  };
  const parseD = (s) => {
    try {
      const d = new Date(s);
      return isNaN(d) ? '' : d.toISOString().split('T')[0];
    } catch (e) {
      return '';
    }
  };
  const parseT = (s) => {
    try {
      const d = new Date('2000-01-01 ' + s);
      return isNaN(d)
        ? s
        : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch (e) {
      return s;
    }
  };
  const parseDur = (s) => s.replace(/ min.*/i, '').trim();
  const tabMap = {
    'Date': (v) => {
      out.date = parseD(v);
    },
    'Time': (v) => {
      out.time = parseT(v);
    },
    'Mock Call Scenario #': (v) => {
      var m = String(v).match(/\d+/);
      out.scenarioNum = m ? m[0] : v;
    },
    'Mock Call#': (v) => {
      var m = String(v).match(/\d+/);
      if (m) out.scenarioNum = m[0];
    },
    'Mock Call #': (v) => {
      var m = String(v).match(/\d+/);
      if (m) out.scenarioNum = m[0];
    },
    'Call Title': (v) => {
      out.callTitle = v;
    },
    'Mock Call Trainer Name': (v) => {
      out.trainerName = v;
    },
    'Agent Name': (v) => {
      out.agentName = v;
    },
    'Agent Email': (v) => {
      out.agentEmail = v;
    },
    'Supervisor Email': (v) => {
      out.supervisorEmail = v;
    },
    'Did the Agent ask for my company name?': (v) => {
      out.askedCompanyName = v;
    },
    'Did the Agent ask for my name?': (v) => {
      out.askedMyName = v;
    },
    'Did the Agent ask what panel I was using?': (v) => {
      out.askedPanelType = v;
    },
    'Did the call Drop?': (v) => {
      out.callDropped = v;
    },
    'Did the Agent try and call them back?': (v) => {
      out.triedCallBack = v;
    },
    'How many times did they place me on hold?': (v) => {
      out.onHoldCount = v;
    },
    'On Hold: Did they ask to place me on hold?': (v) => {
      out.askedBeforeHold = v;
    },
    'On Hold: Did they thank me for holding?': (v) => {
      out.thankedForHolding = v;
    },
    'Did the Agent try to pull the panel programming in Remote Link or Dealer Admin?': (v) => {
      out.pulledPanelProgramming = v;
    },
    'Did they log a Wintouch Ticket?': (v) => {
      out.loggedWintouch = v;
      lastAnchor = 'wt';
    },
    'Wintouch Case#': (v) => {
      out.wintouchCaseNum = v;
      lastAnchor = 'wtcase';
    },
    'How long was the call?': (v) => {
      out.duration = parseDur(v);
    },
    'Total Call Time': (v) => {
      out.totalCallTime = v;
    },
    'Did they resolve the call?': (v) => {
      out.resolved = boolStr(v);
      lastAnchor = 'resolved';
    },
  };
  const secMap = {
    'What went well on the call?': 'whatWentWell',
    'What went well on the call? (Doing Well)': 'whatWentWell',
    'What can they improve?': 'whatToImprove',
    'What can they improve? (Areas to Develop)': 'whatToImprove',
    'Wintouch Case Notes Feedback': 'wintouchNotesFeedback',
    'Feedback from the call': 'feedbackFromCall',
  };
  const allHdrs = [
    ...Object.keys(tabMap),
    ...Object.keys(secMap),
    'Mock Call Details',
    'On Hold',
    'Review of the Call',
    'On Hold Time',
  ]; // Collect Mock Call Details block — works with or without the "Mock Call Details" header line
  const di = lines.findIndex((l) => l.trim() === 'Mock Call Details');
  var detStart = di >= 0 ? di + 1 : 0;
  var dl = [];
  for (var _di = detStart; _di < lines.length; _di++) {
    if (lines[_di].includes('\t') || lines[_di].trim() === 'Date') break;
    dl.push(lines[_di].trim());
  }
  out.details = dl.filter(Boolean).join('\n').trim(); // Pre-scan for plain-text "Mock Call# X" at top of email
  for (var _pi = 0; _pi < Math.min(20, lines.length); _pi++) {
    var _pm = lines[_pi].match(/mock call\s*#\s*#?\s*(\d+)/i);
    if (_pm) {
      out.scenarioNum = _pm[1];
      break;
    }
  }
  while (i < lines.length) {
    const raw = lines[i],
      tr = raw.trim().replace(/hubspot/ig, 'Wintouch');
    if (raw.includes('\t')) {
      const ti = raw.indexOf('\t'),
        label = raw
          .slice(0, ti)
          .trim()
          .replace(/hubspot/ig, 'Wintouch'),
        value = raw.slice(ti + 1).trim();
      if (label && tabMap[label]) {
        lastAnchor = '';
        tabMap[label](value);
      }
      else if (!label && value.startsWith('-')) {
        if (lastAnchor === 'wtcase') out.wintouchQuality = ratingMap(value);
        else if (lastAnchor === 'resolved') out.overallPerformance = ratingMap(value);
        lastAnchor = '';
      }
      else if (label) lastAnchor = '';
      i++;
      continue;
    }
    if (secMap[tr]) {
      lastAnchor = '';
      const key = secMap[tr];
      i++;
      const bl = [];
      while (i < lines.length) {
        const nx = lines[i].trim();
        if (lines[i].includes('\t') || allHdrs.includes(nx.replace(/hubspot/ig, 'Wintouch'))) break;
        bl.push(nx);
        i++;
      }
      out[key] = bl.filter(Boolean).join('\n').trim();
      continue;
    }
    if (tr.startsWith('-') && (lastAnchor === 'wtcase' || lastAnchor === 'resolved')) {
      if (lastAnchor === 'wtcase') out.wintouchQuality = ratingMap(tr);
      else if (lastAnchor === 'resolved') out.overallPerformance = ratingMap(tr);
      lastAnchor = '';
    }
    else if (tr) lastAnchor = '';
    i++;
  }
  return out;
}

// ── Critical Thinking ─────────────────────────────────────────────────────────
/**
 * parseCTSessionEmail — extract CT session results from a pasted email string.
 * Parses agent name, date, scenario count, and per-skill scores.
 * @param {string} txt - Raw pasted email text.
 * @returns {Object|null} Parsed CT session record, or null if parse fails.
 */
function parseCTSessionEmail(txt) {
  var out = {
    date: '',
    trainerName: '',
    agentName: '',
    scenarioNum: '',
    activeSkills: {},
    scores: {},
    notes: { q1: '', q2: '', q3: '', q4: '', q5: '' },
  };
  CT_SKILL_KEYS.forEach(function (k) {
    out.activeSkills[k] = false;
    out.scores[k] = null;
  });
  var lines = txt.split('\n');
  var i = 0;
  var tabMap = {
    'Date': function (v) {
      try {
        var d = new Date(v);
        out.date = isNaN(d) ? '' : d.toISOString().split('T')[0];
      } catch (e) {}
    },
    'Trainer Name': function (v) {
      out.trainerName = v;
    },
    'Agent Name': function (v) {
      out.agentName = v;
    },
    'Scenario Number': function (v) {
      out.scenarioNum = v.trim();
    },
  };
  CT_SKILLS.forEach(function (sk) {
    tabMap[sk.label + ' Active'] = function (v) {
      out.activeSkills[sk.key] = v.trim().toLowerCase() === 'yes';
    };
    tabMap[sk.label + ' Score'] = function (v) {
      var n = parseInt(v);
      out.scores[sk.key] = isNaN(n) ? null : Math.min(2, Math.max(0, n));
    };
  });
  var noteMap = {
    'Q1 Notes': 'q1',
    'Q2 Notes': 'q2',
    'Q3 Notes': 'q3',
    'Q4 Notes': 'q4',
    'Q5 Notes': 'q5',
  };
  var allHdrs = Object.keys(tabMap).concat(Object.keys(noteMap));
  while (i < lines.length) {
    var raw = lines[i],
      tr = raw.trim();
    if (raw.indexOf('\t') !== -1) {
      var ti = raw.indexOf('\t');
      var label = raw.slice(0, ti).trim();
      var value = raw.slice(ti + 1).trim();
      if (label && tabMap[label]) tabMap[label](value);
      i++;
      continue;
    }
    if (noteMap[tr]) {
      var key = noteMap[tr];
      i++;
      var bl = [];
      while (i < lines.length) {
        var nx = lines[i].trim();
        if (lines[i].indexOf('\t') !== -1 || allHdrs.indexOf(nx) !== -1) break;
        bl.push(nx);
        i++;
      }
      out.notes[key] = bl.filter(Boolean).join('\n').trim();
      continue;
    }
    i++;
  }
  return out;
}

// ── Buddy Call Rubric (schema v3, v34.7.0) ─────────────────────────────────────
// 13 scored questions, 115 points. N/A leaves the possible points. "Not observed" or a blank answer makes the
// call Incomplete (not zero): it counts toward the call goal but not toward readiness. Pass = 75% or higher.
// The score is always computed from the stored answers; it is never saved.
const BR_PASS_PCT = 75;
const BR_FORM_DATE = '2026-12-03'; // manual entries dated on/after this use the rubric form
const BR_Q = [
  ['q1', 'Used the approved opening script', 5, false, false],
  ['q2', 'Acknowledged or restated the issue', 10, false, false],
  ['q3', 'Confirmed the product instead of assuming', 10, false, false],
  ['q4', 'Understood the issue', 10, true, false],
  ['q5', 'Asked the troubleshooting questions', 10, true, false],
  ['q6', 'Friendly tone and willingness to help', 5, false, false],
  ['q7', 'Used appropriate resources', 10, true, true],
  ['q8', 'Followed the hold procedure', 10, false, true],
  ['q9', 'Gave the correct resolution or next step', 15, false, false],
  ['q10', 'Attempted to reconnect a dropped call', 10, false, true],
  ['q11', 'Confirmed the outcome', 5, false, true],
  ['q12', 'Documented on the correct HubSpot ticket', 10, true, false],
  ['q13', 'Ended the call kindly and professionally', 5, false, false],
].map(function (a) {
  return { key: a[0], label: a[1], pts: a[2], partial: a[3], na: a[4] };
});
const BR_ANS = { yes: 'Yes', partial: 'Partial', no: 'No', na: 'N/A', unseen: 'Not observed' };
const BR_OUTCOME = {
  resolved: 'Resolved and verified on the call',
  provided: 'Solution or next step provided; not yet verified',
  transferred: 'Transferred to another queue or agent',
  open: 'Still open; awaiting information, testing, or follow-up',
};
const BR_DELIVERY = {
  clear: 'Clear and confident',
  developing: 'Developing',
  unclear: 'Unclear or unsupported',
  unseen: 'Not observed',
};
const BR_HELP = {
  independent: 'Independent',
  prompted: 'Prompted',
  directed: 'Directed',
  tookover: 'Buddy took over',
  unseen: 'Not observed',
};
const BR_ASKED = {
  yes: 'Yes',
  no: 'No, continued without help when it was needed',
  na: 'N/A, help wasn’t needed',
  unseen: 'Not observed',
};
const BR_FLAGS = {
  disconnected: 'Call disconnected before completion',
  escalated: 'Caller requested a supervisor or the call escalated',
  equipment: 'Equipment or system issue limited what could be tested',
  missed: 'Observer missed part of the call',
};
const brOptions = function (q) {
  return ['yes'].concat(q.partial ? ['partial'] : [], ['no'], q.na ? ['na'] : [], ['unseen']);
};
const brScore = function (c) {
  const r = (c && c.rubric) || {};
  let earned = 0,
    possible = 0,
    missing = 0;
  BR_Q.forEach(function (q) {
    const a = r[q.key];
    if (a === 'na') return;
    if (a !== 'yes' && a !== 'partial' && a !== 'no') {
      missing++;
      return;
    }
    possible += q.pts;
    earned += a === 'yes' ? q.pts : a === 'partial' ? q.pts / 2 : 0;
  });
  const pct = possible ? Math.round((earned / possible) * 100) : 0;
  const status =
    missing || !possible ? 'incomplete' : earned * 100 >= possible * BR_PASS_PCT ? 'pass' : 'fail';
  return { earned: earned, possible: possible, pct: pct, missing: missing, status: status };
};
const brResultText = function (c) {
  const x = brScore(c);
  if (x.status === 'incomplete')
    return 'Incomplete' + (x.missing ? ' (' + x.missing + ' not observed or blank)' : '');
  return (x.status === 'pass' ? 'Passed ' : 'Failed ') + x.earned + '/' + x.possible + ' (' + x.pct + '%)';
};
const brHelpFlag = function (c) {
  return c.helpLevel === 'tookover'
    ? 'Buddy took over'
    : c.helpLevel === 'directed'
      ? 'Buddy directed'
      : '';
};
const brMissed = function (c) {
  return BR_Q.filter(function (q) {
    const a = (c.rubric || {})[q.key];
    return a === 'no' || a === 'partial';
  }).map(function (q) {
    return q.label + ((c.rubric || {})[q.key] === 'partial' ? ' (Partial)' : '');
  });
}; // Plain-text lines shared by the call summary export and the Feedback prompt.
const brLines = function (c) {
  const L = ['Score: ' + brResultText(c)];
  if (c.callOutcome) L.push('Call Outcome: ' + BR_OUTCOME[c.callOutcome]);
  const m = brMissed(c);
  if (m.length) L.push('Missed or partial: ' + m.join('; '));
  const u = BR_Q.filter(function (q) {
    return (c.rubric || {})[q.key] === 'unseen';
  });
  if (u.length)
    L.push(
      'Not observed: ' +
        u
          .map(function (q) {
            return q.label;
          })
          .join('; ')
    );
  if (c.delivery) L.push('Confidence in Delivery: ' + BR_DELIVERY[c.delivery]);
  if (c.helpLevel) L.push('Level of help: ' + BR_HELP[c.helpLevel]);
  if (c.askedHelp) L.push('Asked for help at their limit: ' + BR_ASKED[c.askedHelp]);
  if (c.rubricFlags && c.rubricFlags.length)
    L.push(
      'Situational Flags: ' +
        c.rubricFlags
          .map(function (f) {
            return BR_FLAGS[f] || f;
          })
          .join(', ')
    );
  if (c.keepBehavior) L.push('Behaviors to Keep: ' + c.keepBehavior);
  if (c.coachNext) L.push('Areas to Improve: ' + c.coachNext);
  return L;
}; // Importer for the MachForm "Buddy Call Rubric" email (tab separated label/value rows).
const parseBuddyRubricEmail = function (txt) {
  const out = {
    schemaVersion: 'v3',
    date: '',
    observerName: '',
    newHireName: '',
    wintouchCaseNum: '',
    agentNotes: '',
    traineeNotes: '',
    rubric: {},
    callOutcome: null,
    delivery: null,
    helpLevel: null,
    askedHelp: null,
    rubricFlags: [],
    keepBehavior: '',
    coachNext: '',
  };
  const ans = function (v) {
    const l = v.trim().toLowerCase();
    if (l.indexOf('not observed') === 0) return 'unseen';
    if (l.indexOf('n/a') === 0) return 'na';
    if (l.indexOf('partial') === 0) return 'partial';
    if (/^yes\b/.test(l)) return 'yes';
    if (/^no\b/.test(l)) return 'no';
    return null;
  };
  const pick = function (v, pairs) {
    const l = v.trim().toLowerCase();
    const hit = pairs.filter(function (p) {
      return l.indexOf(p[0]) === 0;
    })[0];
    return hit ? hit[1] : null;
  };
  const flag = function (v) {
    const l = v.toLowerCase();
    [
      ['disconnect', 'disconnected'],
      ['supervisor', 'escalated'],
      ['equipment', 'equipment'],
      ['missed part', 'missed'],
    ].forEach(function (p) {
      if (l.indexOf(p[0]) !== -1 && out.rubricFlags.indexOf(p[1]) === -1) out.rubricFlags.push(p[1]);
    });
  };
  const sections = {
    'observation notes': 'agentNotes',
    'behaviors to keep': 'keepBehavior',
    'one behavior to keep': 'keepBehavior',
    'areas to improve': 'coachNext',
    'one next coaching action': 'coachNext',
    'situational flags': 'flags',
  };
  const buf = { agentNotes: [], keepBehavior: [], coachNext: [] };
  let sec = null;
  txt.split(/\r?\n/).forEach(function (raw) {
    const ti = raw.indexOf('\t');
    const label = (ti >= 0 ? raw.slice(0, ti) : raw).trim().replace(/:$/, '').toLowerCase();
    const value = ti >= 0 ? raw.slice(ti + 1).trim() : '';
    if (sections[label]) {
      sec = sections[label];
      if (value) {
        if (sec === 'flags') flag(value);
        else buf[sec].push(value);
      }
      return;
    }
    const num = label.match(/^(\d{1,2})\)/);
    if (ti >= 0 && num) {
      sec = null;
      const n = parseInt(num[1], 10);
      if (n >= 1 && n <= 13) {
        const a = ans(value);
        if (a) out.rubric['q' + n] = a;
      } else if (n === 14)
        out.delivery = pick(value, [
          ['clear', 'clear'],
          ['developing', 'developing'],
          ['unclear', 'unclear'],
          ['not observed', 'unseen'],
        ]);
      else if (n === 15)
        out.helpLevel = pick(value, [
          ['independent', 'independent'],
          ['prompted', 'prompted'],
          ['directed', 'directed'],
          ['buddy took over', 'tookover'],
          ['not observed', 'unseen'],
        ]);
      else if (n === 16) out.askedHelp = ans(value);
      return;
    }
    if (ti >= 0 && !sec) {
      if (label === 'date') {
        const d = new Date(value);
        if (!isNaN(d)) out.date = d.toISOString().split('T')[0];
      } else if (label === 'observer name') out.observerName = value;
      else if (label === 'new hire name') out.newHireName = value;
      else if (label === 'case#' || label === 'case #') out.wintouchCaseNum = value;
      else if (label === 'call outcome')
        out.callOutcome = pick(value, [
          ['resolved', 'resolved'],
          ['solution', 'provided'],
          ['transferred', 'transferred'],
          ['still open', 'open'],
        ]);
      return;
    }
    if (sec === 'flags') flag(raw);
    else if (sec && raw.trim()) buf[sec].push(raw.trim());
  });
  out.agentNotes = buf.agentNotes.join('\n');
  out.keepBehavior = buf.keepBehavior.join('\n');
  out.coachNext = buf.coachNext.join('\n');
  return out;
};
const isBuddyRubricEmail = function (txt) {
  return /(^|\n)\s*1\)[^\n\t]*opening script[^\n]*\t/i.test(txt);
};
/**
 * summarizeBuddyObserver — schema-aware tallies for the Buddy Calls Observer Summary.
 * V2 calls (schemaVersion 'v2') are counted on the three V2 ratings (1 Needs Work, 2 Good Work, 3 Great Work) and on
 * neededToPullProgramming (true / false / unknown). Everything else is a V1 call, counted on independence, confidence
 * and the checklist. A field a form never asked is never treated as a miss: V2 calls stay out of V1 numbers entirely,
 * and V1 checklist items marked 'na' are left out of both numerator and denominator.
 * @param {Object[]} calls - hire.buddyCalls.
 * @returns {Object} { total, v2:{count, nav, etq, del, prog}, v1:{count, ind, conf, ck}, withNotes }
 */
const summarizeBuddyObserver = (calls) => {
  const list = Array.isArray(calls) ? calls : [];
  const v2calls = list.filter((c) => c && c.schemaVersion === 'v2');
  const v1calls = list.filter((c) => c && c.schemaVersion !== 'v2' && c.schemaVersion !== 'v3');
  const v3calls = list.filter((c) => c && c.schemaVersion === 'v3');
  const v3 = {
    count: v3calls.length,
    pass: 0,
    fail: 0,
    incomplete: 0,
    directed: 0,
    tookover: 0,
    clear: 0,
    missed: {},
  };
  v3calls.forEach((c) => {
    v3[brScore(c).status]++;
    if (c.helpLevel === 'directed') v3.directed++;
    if (c.helpLevel === 'tookover') v3.tookover++;
    if (c.delivery === 'clear') v3.clear++;
    BR_Q.forEach((q) => {
      const a = (c.rubric || {})[q.key];
      if (a === 'no' || a === 'partial') v3.missed[q.label] = (v3.missed[q.label] || 0) + 1;
    });
  });
  const level = (field) => {
    const n = { 1: 0, 2: 0, 3: 0, none: 0 };
    v2calls.forEach((c) => {
      const v = c[field];
      if (v === 1 || v === 2 || v === 3) n[v]++;
      else n.none++;
    });
    return n;
  };
  const prog = { yes: 0, no: 0, unknown: 0 };
  v2calls.forEach((c) => {
    if (c.neededToPullProgramming === true) prog.yes++;
    else if (c.neededToPullProgramming === false) prog.no++;
    else prog.unknown++;
  });
  const ind = { guidance: 0, independent: 0, exceeding: 0, none: 0 };
  const conf = { low: 0, developing: 0, confident: 0, none: 0 };
  v1calls.forEach((c) => {
    if (c.independence && ind[c.independence] !== undefined) ind[c.independence]++;
    else ind.none++;
    if (c.confidence && conf[c.confidence] !== undefined) conf[c.confidence]++;
    else conf.none++;
  });
  const CK = [
    'greetedCorrectly',
    'confirmedIssue',
    'identifiedIssue',
    'pulledProgramming',
    'loggedWintouch',
    'askedForHelpApprop',
  ];
  const ck = {};
  CK.forEach((k) => {
    const applicable = v1calls.filter((c) => (c.checklist || {})[k] !== 'na');
    const misses = applicable.filter((c) => !(c.checklist || {})[k]).length;
    ck[k] = {
      applicable: applicable.length,
      misses,
      pct: applicable.length ? Math.round(((applicable.length - misses) / applicable.length) * 100) : null,
    };
  });
  const withNotes = list.filter((c) => c && c.agentNotes && String(c.agentNotes).trim()).length;
  return {
    total: list.length,
    v2: {
      count: v2calls.length,
      nav: level('problemNavigation'),
      etq: level('callEtiquette'),
      del: level('confidenceInDelivery'),
      prog,
    },
    v1: { count: v1calls.length, ind, conf, ck },
    v3,
    withNotes,
  };
};
/**
 * parseBuddyCallEmail — extract buddy call session data from a pasted email string.
 * Parses trainee name, buddy name, date, call count, and evaluator notes.
 * @param {string} txt - Raw pasted email text.
 * @returns {Object|null} Parsed buddy call record, or null if parse fails.
 */
function parseBuddyCallEmail(txt) {
  const out = {
    date: '',
    observerName: '',
    observerEmail: '',
    newHireName: '',
    agentNotes: '',
    traineeNotes: '',
    independence: null,
    confidence: null,
    wintouchCaseNum: '',
    checklist: {
      greetedCorrectly: false,
      confirmedIssue: false,
      identifiedIssue: false,
      pulledProgramming: false,
      loggedWintouch: false,
      askedForHelpApprop: false,
    },
    neededToPullProgramming: null,
    schemaVersion: 'v1',
    problemNavigation: null,
    callEtiquette: null,
    confidenceInDelivery: null,
    situationalFlags: [],
  };
  const lines = txt.split('\n');
  let i = 0,
    lastAnchor = '';
  const parseD = (s) => {
    try {
      const d = new Date(s);
      return isNaN(d) ? '' : d.toISOString().split('T')[0];
    } catch (e) {
      return '';
    }
  };
  const indepMap = (v) => {
    const lv = v.toLowerCase();
    if (lv.includes('guid')) return 'guidance';
    if (lv.includes('exceed')) return 'exceeding';
    if (lv.includes('independ')) return 'independent';
    return null;
  };
  const confMap = (v) => {
    const lv = v.toLowerCase();
    if (lv.includes('low')) return 'low';
    if (lv.includes('develop') || lv.includes('develp') || lv.includes('devlop')) return 'developing';
    if (lv.includes('confid')) return 'confident';
    return null;
  };
  const navMap = (v) => {
    const lv = v.toLowerCase();
    if (lv.includes('didn') || lv.includes('told') || lv.includes('directed')) return 1;
    if (lv.includes('let the customer') || lv.includes('looking into') || lv.includes('asked for help'))
      return 2;
    if (lv.includes('figured') || lv.includes('stayed calm') || lv.includes('without prompting')) return 3;
    return null;
  };
  const etiqMap = (v) => {
    const lv = v.toLowerCase();
    if (lv.includes('missed')) return 1;
    if (lv.includes('hit the main') || lv.includes('working on making')) return 2;
    if (lv.includes('greeted') && lv.includes('every time')) return 3;
    return null;
  };
  const delivMap = (v) => {
    const lv = v.toLowerCase();
    if (lv.includes('unsure') || lv.includes('likely noticed')) return 1;
    if (lv.includes('shaky')) return 2;
    if (lv.includes('start to finish')) return 3;
    return null;
  };
  const flagMap = (v) => {
    const lv = v.toLowerCase().replace(/^-\s*/, '');
    if (!lv) return;
    if (lv.includes('disconnect')) {
      out.situationalFlags.push('disconnected');
    } else if (lv.includes('hostile') || lv.includes('escalat')) {
      out.situationalFlags.push('hostile');
    } else if (lv.includes('technical')) {
      out.situationalFlags.push('technical');
    } else if (lv.includes('called away')) {
      out.situationalFlags.push('calledAway');
    } else if (lv.includes('took over')) {
      out.situationalFlags.push('observerTookOver');
    }
  };
  const ckMap = function (v) {
    const lv = v.toLowerCase().replace(/^-\s*/, '');
    if (lv.includes('greet')) {
      out.checklist.greetedCorrectly = true;
    } else if (lv.includes('confirm')) {
      out.checklist.confirmedIssue = true;
    } else if (lv.includes('identif')) {
      out.checklist.identifiedIssue = true;
    } else if (lv.includes('pull') || lv.includes('panel') || lv.includes('program')) {
      out.checklist.pulledProgramming = true;
    } else if (lv.includes('log') || lv.includes('wintouch') || lv.includes('hubspot')) {
      out.checklist.loggedWintouch = true;
    } else if (lv.includes('ask') || lv.includes('help')) {
      out.checklist.askedForHelpApprop = true;
    }
  };
  const tabMap = {
    'Date': (v) => {
      out.date = parseD(v);
      lastAnchor = '';
    },
    'New Hire Name': (v) => {
      out.newHireName = v;
      lastAnchor = '';
    },
    'Observer Name': (v) => {
      out.observerName = v;
      lastAnchor = '';
    },
    'Observer Email (Your Email)': (v) => {
      out.observerEmail = v;
      lastAnchor = '';
    },
    'Case#': (v) => {
      out.wintouchCaseNum = v;
      lastAnchor = '';
    },
    'Wintouch Case#': (v) => {
      out.wintouchCaseNum = v;
      lastAnchor = '';
    },
    'Important Observations': (v) => {
      lastAnchor = 'importantObs';
      if (v) ckMap(v);
    },
    'Situational Flags': (v) => {
      lastAnchor = 'situationalFlags';
      out.schemaVersion = 'v2';
      if (v) flagMap(v);
    },
    'Problem Navigation': (v) => {
      var n = navMap(v);
      if (n) {
        out.problemNavigation = n;
        out.schemaVersion = 'v2';
      }
      lastAnchor = '';
    },
    'Call Etiquette': (v) => {
      var n = etiqMap(v);
      if (n) {
        out.callEtiquette = n;
        out.schemaVersion = 'v2';
      }
      lastAnchor = '';
    },
    'Confidence in Delivery': (v) => {
      var n = delivMap(v);
      if (n) {
        out.confidenceInDelivery = n;
        out.schemaVersion = 'v2';
      }
      lastAnchor = '';
    },
    'Greeted caller correctly': (v) => {
      out.checklist.greetedCorrectly = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Confirmed the issue with the caller': (v) => {
      out.checklist.confirmedIssue = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Confirmed the problem statement with the caller': (v) => {
      out.checklist.confirmedIssue = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Identified the issue': (v) => {
      out.checklist.identifiedIssue = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Pulled panel programming': (v) => {
      out.checklist.pulledProgramming = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Logged Wintouch ticket': (v) => {
      out.checklist.loggedWintouch = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Asked for help appropriately': (v) => {
      out.checklist.askedForHelpApprop = v.trim().toLowerCase() === 'yes';
      lastAnchor = '';
    },
    'Did they need to pull programming for this call?': (v) => {
      out.neededToPullProgramming =
        v.trim().toLowerCase() === 'yes' ? true : v.trim().toLowerCase() === 'no' ? false : null;
      lastAnchor = '';
    },
    'Independence': (v) => {
      out.independence = indepMap(v);
      lastAnchor = '';
    },
    'Confidence': (v) => {
      out.confidence = confMap(v);
      lastAnchor = '';
    },
  };
  const secMap = {
    'Observer Notes': 'agentNotes',
    'Agent Notes': 'agentNotes',
    'Trainee Notes': 'traineeNotes',
    'Self-Reflection': 'traineeNotes',
    'Trainee Self-Reflection': 'traineeNotes',
  };
  const allHdrs = [...Object.keys(tabMap), ...Object.keys(secMap)];
  while (i < lines.length) {
    const raw = lines[i],
      tr = raw.trim().replace(/hubspot/ig, 'Wintouch');
    if (raw.includes('\t')) {
      const ti = raw.indexOf('\t'),
        label = raw
          .slice(0, ti)
          .trim()
          .replace(/hubspot/ig, 'Wintouch'),
        value = raw.slice(ti + 1).trim();
      if (label && tabMap[label]) {
        tabMap[label](value);
      } else if (!label && lastAnchor === 'importantObs' && value) {
        ckMap(value);
      } else if (label) {
        lastAnchor = '';
      }
      i++;
      continue;
    }
    if (secMap[tr]) {
      const key = secMap[tr];
      lastAnchor = '';
      i++;
      const bl = [];
      while (i < lines.length) {
        const nx = lines[i].trim();
        if (lines[i].includes('\t') || allHdrs.includes(nx.replace(/hubspot/ig, 'Wintouch'))) break;
        bl.push(nx);
        i++;
      }
      out[key] = bl.filter(Boolean).join('\n').trim();
      continue;
    } // Continuation lines for multi-select fields
    if (lastAnchor === 'importantObs' && tr.startsWith('-')) {
      ckMap(tr);
    } else if (lastAnchor === 'situationalFlags' && tr.startsWith('-')) {
      flagMap(tr);
    } else if (tr && !tr.startsWith('-')) {
      lastAnchor = '';
    }
    i++;
  }
  return out;
}
/**
 * BuddyRubricFields — rubric (v3) inputs, shared by Log Buddy Call and Edit.
 * @param {Object} call - draft or saved call. @param {Function} onPatch - receives changed fields only.
 */
function BuddyRubricFields({ call, onPatch }) {
  const lab = { fontFamily: MO, fontSize: 10, color: C.mu, marginBottom: 4 };
  const chips = function (opts, cur, set) {
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 } },
      opts.map(function (o) {
        const on = cur === o[0];
        return /*#__PURE__*/ React.createElement(
          'button',
          {
            key: o[0],
            onClick: function () {
              set(on ? null : o[0]);
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '3px 10px',
              borderRadius: 4,
              cursor: 'pointer',
              border: '1px solid ' + (on ? C.te : C.bo),
              background: on ? C.te + '22' : C.ca,
              color: on ? C.te : C.mu,
              fontWeight: on ? 'bold' : 'normal',
            },
          },
          o[1]
        );
      })
    );
  };
  const list = function (map) {
    return Object.keys(map).map(function (k) {
      return [k, map[k]];
    });
  };
  const r = call.rubric || {},
    flags = call.rubricFlags || [];
  const area = function (field, title) {
    return /*#__PURE__*/ React.createElement(
      'div',
      { style: { marginBottom: 8 } },
      /*#__PURE__*/ React.createElement('div', { style: lab }, title),
      /*#__PURE__*/ React.createElement('textarea', {
        value: call[field] || '',
        onChange: function (e) {
          const u = {};
          u[field] = e.target.value;
          onPatch(u);
        },
        rows: 2,
        style: {
          fontFamily: MO,
          fontSize: 11,
          color: C.tx,
          background: C.su,
          border: '1px solid ' + C.bo,
          borderRadius: 6,
          padding: '6px 8px',
          width: '100%',
          resize: 'vertical',
          boxSizing: 'border-box',
        },
      })
    );
  };
  return /*#__PURE__*/ React.createElement(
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
      { style: { fontFamily: MO, fontSize: 11, fontWeight: 'bold', color: C.te, marginBottom: 8 } },
      'BUDDY CALL RUBRIC \u2014 ',
      brResultText(call)
    ),
    /*#__PURE__*/ React.createElement('div', { style: lab }, 'CALL OUTCOME'),
    chips(list(BR_OUTCOME), call.callOutcome, function (v) {
      onPatch({ callOutcome: v });
    }),
    BR_Q.map(function (q, i) {
      return /*#__PURE__*/ React.createElement(
        'div',
        { key: q.key },
        /*#__PURE__*/ React.createElement(
          'div',
          { style: lab },
          i + 1 + ') ' + q.label + ' (' + q.pts + ')'
        ),
        chips(
          brOptions(q).map(function (k) {
            return [k, BR_ANS[k]];
          }),
          r[q.key],
          function (v) {
            const n = Object.assign({}, r);
            if (v) n[q.key] = v;
            else delete n[q.key];
            onPatch({ rubric: n });
          }
        )
      );
    }),
    /*#__PURE__*/ React.createElement('div', { style: lab }, '14) CONFIDENCE IN DELIVERY (not scored)'),
    chips(list(BR_DELIVERY), call.delivery, function (v) {
      onPatch({ delivery: v });
    }),
    /*#__PURE__*/ React.createElement('div', { style: lab }, '15) HIGHEST LEVEL OF HELP'),
    chips(list(BR_HELP), call.helpLevel, function (v) {
      onPatch({ helpLevel: v });
    }),
    /*#__PURE__*/ React.createElement('div', { style: lab }, '16) ASKED FOR HELP AT THEIR LIMIT?'),
    chips(list(BR_ASKED), call.askedHelp, function (v) {
      onPatch({ askedHelp: v });
    }),
    /*#__PURE__*/ React.createElement('div', { style: lab }, 'SITUATIONAL FLAGS'),
    /*#__PURE__*/ React.createElement(
      'div',
      { style: { display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 } },
      list(BR_FLAGS).map(function (f) {
        const on = flags.indexOf(f[0]) !== -1;
        return /*#__PURE__*/ React.createElement(
          'button',
          {
            key: f[0],
            onClick: function () {
              onPatch({
                rubricFlags: on
                  ? flags.filter(function (x) {
                      return x !== f[0];
                    })
                  : flags.concat([f[0]]),
              });
            },
            style: {
              fontFamily: MO,
              fontSize: 11,
              padding: '3px 8px',
              borderRadius: 4,
              cursor: 'pointer',
              border: '1px solid ' + (on ? C.yl : C.bo),
              background: on ? C.yl + '22' : C.ca,
              color: on ? C.yl : C.mu,
            },
          },
          f[1]
        );
      })
    ),
    area('keepBehavior', 'BEHAVIORS TO KEEP'),
    area('coachNext', 'AREAS TO IMPROVE')
  );
}

// ── RoutineEditModal ───────────────────────────────────────────────────────────
