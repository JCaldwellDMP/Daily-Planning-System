// ── Section 03: Configuration Constants ──
// Defines shifts, queues, role and team labels, schedule slots, and the default training outline used
// across the app.

const APPT_KEYWORDS_DEFAULT = [
  { match: 'meeting:', icon: '📋', label: 'NEXT MEETING IN' },
  { match: 'class:', icon: '🎓', label: 'NEXT CLASS IN' },
  { match: 'tour:', icon: '🗺', label: 'NEXT TOUR IN' },
  { match: 'dept. training:', icon: '🏫', label: 'NEXT DEPT. TRAINING IN' },
];
const SHIFTS = [
  { id: '7:00-3:30', label: '7:00 – 3:30', lunch: '11:00' },
  { id: '8:00-4:30', label: '8:00 – 4:30', lunch: '12:00' },
  { id: '8:30-5:00', label: '8:30 – 5:00', lunch: '12:30' },
  { id: '9:00-5:30', label: '9:00 – 5:30', lunch: '1:00' },
  { id: '9:30-6:00', label: '9:30 – 6:00', lunch: '1:30' },
  { id: '10:30-7:00', label: '10:30 – 7:00', lunch: '2:30' },
];
const QUEUES = [
  { id: 'programming', label: 'Programming / Installation' },
  { id: 'dealerAdmin', label: 'Dealer Admin / Virtual Keypad' },
  { id: 'accessControl', label: 'Access Control' },
  { id: 'communicators', label: 'Communicators / Takeover Modules' },
  { id: 'video', label: 'Video' },
  { id: 'entre', label: "Entre' / VR" },
];
const PT_DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ADDITIONAL_ROLES = [
  { id: 'emailManagement', label: 'Email Management Team' },
  { id: 'publicBoards', label: 'Managing Public Boards' },
  { id: 'videoBoard', label: 'Managing Video Board' },
  { id: 'repairScrap', label: 'Managing Repair & Scrap' },
  { id: 'inventory', label: 'Managing Inventory' },
  { id: 'wikiEditor', label: 'Wiki Editor' },
];
const TEAM_COLORS = {
  'blue': '#3b82f6',
  'dark-green': '#16a34a',
  'light-green': '#86efac',
  'red': '#ef4444',
  'none': '#52566a',
};
/** teamHex — resolve a team value (named key OR custom #rrggbb) to a hex color, or null. */
function teamHex(
  k
) {
  if (!k) return null;
  if (Object.hasOwn(TEAM_COLORS, k)) return TEAM_COLORS[k];
  return /^#[0-9a-fA-F]{6}$/.test(k) ? k : null;
}
/** syncSupColors — rebuild the supervisor-name -> color registry from the agent list. */
function syncSupColors(
  agents
) {
  const savedTeamColors = new Map();
  const assignedColors = new Map();
  const hasColor = (color) => color !== 'none' && Boolean(teamHex(color));
  for (const agent of agents) {
    if (agent.status === 'inactive') continue;
    if (agent.supervisor && hasColor(agent.team)) {
      const colors = savedTeamColors.get(agent.supervisor) || new Set();
      colors.add(agent.team);
      savedTeamColors.set(agent.supervisor, colors);
    }
    if (agent.name && agent.specializedRole === 'supervisor' && hasColor(agent.teamColor)) {
      assignedColors.set(agent.name, agent.teamColor);
    }
  }
  for (const [supervisor, colors] of savedTeamColors) {
    if (!assignedColors.has(supervisor) && colors.size === 1) {
      assignedColors.set(supervisor, colors.values().next().value);
    }
  }
  supervisorColors = assignedColors;
}
/** promoteAgentRecord — apply a (pending) promotion object to an agent record and return the promoted copy. */
function promoteAgentRecord(
  a,
  p
) {
  return {
    ...a,
    specializedRole: p.role,
    specializedDate: p.date,
    shiftStart: p.shiftStart || a.shiftStart,
    shiftEnd: p.shiftEnd || a.shiftEnd,
    seatId: p.seatId || a.seatId || null,
    team: p.role === 'supervisor' ? p.teamColor || a.team : a.team || 'none',
    teamColor: p.role === 'supervisor' ? p.teamColor || a.teamColor || null : a.teamColor || null,
    pendingPromotion: null,
  };
}
const SEAT_ROLES = {
  'main-12': { label: 'Open Supervisor Seat', color: '#ef4444' },
  'adv-1': { label: 'Open Adv Tech Seat', color: '#ef4444' },
  'adv-2': { label: 'Open Adv Tech Seat', color: '#ef4444' },
  'adv-3': { label: 'Open Adv Tech Seat', color: '#ef4444' },
  'adv-4': { label: 'Open Adv Tech Seat', color: '#ef4444' },
};
const EXT_TRAINING_TEMPLATES_SEED = [
  {
    id: 'single-track',
    label: 'Single Queue Track',
    steps: [
      { label: 'Training Session', type: 'session' },
      { label: 'Homework', type: 'homework' },
      { label: 'Quiz', type: 'quiz' },
    ],
  },
  {
    id: 'advanced-track',
    label: 'Advanced Queue Track',
    steps: [
      { label: 'Training Session 1', type: 'session' },
      { label: 'Homework', type: 'homework' },
      { label: 'Practice Period', type: 'practice' },
      { label: 'Training Session 2', type: 'session' },
      { label: 'Quiz', type: 'quiz' },
    ],
  },
  {
    id: 'product',
    label: 'Product Knowledge',
    steps: [
      { label: 'Training Session', type: 'session' },
      { label: 'Quiz', type: 'quiz' },
    ],
  },
];
const isDirector = (agent) => agent?.specializedRole === 'directorCX';
const getDirectors = (agents) =>
  new Set(
    agents
      .filter(isDirector)
      .map((agent) => agent.name)
      .filter(Boolean)
  );
const isLeadershipAgent = (agent, directors) =>
  Boolean(agent.specializedRole || directors.has(agent.supervisor));
const BEFORE8_SLOTS = ['7:00 AM', '7:15 AM', '7:30 AM', '7:45 AM'];
const AFTER5_SLOTS = (() => {
  const s = [];
  for (let h = 17; h <= 21; h++)
    for (let m = 0; m < 60; m += 15) {
      if (h === 21 && m > 0) break;
      const hd = h > 12 ? h - 12 : h;
      s.push(`${hd}:${m === 0 ? '00' : m} PM`);
    }
  return s;
})();
const TIME_SLOTS = (() => {
  const s = [];
  for (let h = 8; h <= 16; h++)
    for (let m = 0; m < 60; m += 15) {
      if (h === 16 && m > 45) break;
      const ap = h >= 12 ? 'PM' : 'AM';
      const hd = h > 12 ? h - 12 : h === 0 ? 12 : h;
      s.push(`${hd}:${m === 0 ? '00' : m} ${ap}`);
    }
  return s;
})();
const ALL_TIME_SLOTS = [...BEFORE8_SLOTS, ...TIME_SLOTS, ...AFTER5_SLOTS];
const SCHEDULE_GRID_END = '6:00 PM';
const SCHEDULE_GRID_SLOTS = ALL_TIME_SLOTS.slice(
  ALL_TIME_SLOTS.indexOf('7:45 AM'), ALL_TIME_SLOTS.indexOf(SCHEDULE_GRID_END)
);

// ── Flash animation style injection ──────────────────────────────────────────
if (!document.getElementById('dps-flash-style')) {
  const s = document.createElement('style');
  s.id = 'dps-flash-style';
  s.textContent = `
    @keyframes dps-flash {
      0%   { box-shadow: 0 0 0px 0px rgba(249,115,22,0.2); filter: brightness(1); }
      35%  { box-shadow: 0 0 14px 5px rgba(249,115,22,0.7); filter: brightness(1.35); }
      100% { box-shadow: 0 0 0px 0px rgba(249,115,22,0); filter: brightness(1); }
    }
    .dps-flash { animation: dps-flash 0.4s ease-out; }
  `;
  document.head.appendChild(s);
}

// ── Utility hooks & helpers ───────────────────────────────────────────────────
// TRAINING_DAYS (legacy hardcoded 15-day list) retired in v33.0.0 — the live outline (loadOutline) is the single source of truth.
const REVIEW_QUIZ_DAYS = new Set([2, 3, 6, 7, 8, 11, 12, 13, 14]);
const DEFAULTS = [
  'Lunch',
  'PTO',
  'Clean Out Inbox',
  'New Hire: Next Day Tasks',
  'Plan for the Day',
  'New Dealer Webinar',
  'Clinic',
  'Watch the Department',
];
const DEFAULT_OUTLINE = [
  {
    id: 'd_01',
    day: 1,
    title: 'Intro to Alarms, Troubleshooting Basics, XTL Series, DMP 900 Mhz Wireless',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: false,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_02',
    day: 2,
    title: 'XT Series Part 1, Address Conflicts, Zone States',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_03',
    day: 3,
    title: 'XT Series Part 2, Panel Communications, Master & Standard Users',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_04',
    day: 4,
    title: 'Review Day',
    showHwToggle: false,
    showQuizToggle: false,
    hasReviewQuiz: false,
    isReviewDay: true,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_05',
    day: 5,
    title: "XR Series Part 1, 6653 Menu's, Users & Profiles, Schedules, 8860 Keypad",
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: false,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_06',
    day: 6,
    title:
      'XR Series Part 2, Outputs (860 & 716), Networking & Network Modules, Net & Cell Communications to Central Station',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_07',
    day: 7,
    title:
      'Remote Link, how to add a panel in Link, Connection types (Direct, Net, Cell), Confluence Wiki, 401',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_08',
    day: 8,
    title: 'Dealer Admin & Virtual Keypad, Adding a panel to Dealer Admin, Tunnel, Web Services, SCWOPS',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_09',
    day: 9,
    title: 'Review Day',
    showHwToggle: false,
    showQuizToggle: false,
    hasReviewQuiz: false,
    isReviewDay: true,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_10',
    day: 10,
    title: 'TM Sentry, XT75, differences of XT75 vs other panels',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: false,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_11',
    day: 11,
    title: 'XF6, NACS, Fire Systems',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_12',
    day: 12,
    title:
      'Advanced Troubleshooting — DMP 900mhz wireless, Z-Wave, Communicators (Cellcom, Dualcom), Takeover modules (736V, 736P, 738A, 1100T)',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_13',
    day: 13,
    title:
      "Advanced Troubleshooting — Remote Link & Dealer Admin, Wintouch, Dialpad, What calls we Do & Don't handle, when to transfer",
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_14',
    day: 14,
    title: 'Troubleshooting, Critical Thinking',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: true,
    isReviewDay: false,
    isFinalQuiz: false,
    customSteps: [],
  },
  {
    id: 'd_15',
    day: 15,
    title: 'Review Day & Final Quiz',
    showHwToggle: false,
    showQuizToggle: true,
    hasReviewQuiz: false,
    isReviewDay: true,
    isFinalQuiz: true,
    customSteps: [],
  },
];

// ── Section 04: Persistence Loaders ──
// Reads and saves app collections through store. Each loader translates persisted values into the
// defaults or record shapes its feature expects.

/**
 * loadApptKeywords — load appointment keyword config from localStorage.
 * Returns a fresh copy of APPT_KEYWORDS_DEFAULT if no saved config exists.
 * @returns {Object[]} Array of keyword config objects {id, label, color, match}.
 */
const loadApptKeywords = () => {
  try {
    var raw = store.getItem('dps-appt-keywords');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return APPT_KEYWORDS_DEFAULT.map(function (k) {
    return { ...k };
  });
};
/** saveApptKeywords — persist appointment keyword config to localStorage.
 * @param {Object[]} kws - Keyword config array to save.
 */
const saveApptKeywords = (kws) => {
  try {
    store.setItem('dps-appt-keywords', JSON.stringify(kws));
  } catch (e) {}
};
/** loadTemplates — load training extension templates from localStorage. Returns EXT_TRAINING_TEMPLATES_SEED if unset. */
const loadTemplates =
  () => {
    try {
      const s = store.getItem('dps-training-templates');
      if (s) return JSON.parse(s);
    } catch (e) {}
    return EXT_TRAINING_TEMPLATES_SEED;
  };
/** saveTemplates — persist training extension templates to localStorage. */
const saveTemplates = (t) => {
  try {
    store.setItem('dps-training-templates', JSON.stringify(t));
  } catch (e) {}
};
/** loadCampaigns — load training campaigns from localStorage. Returns [] if unset. */
const loadCampaigns =
  () => {
    try {
      const s = store.getItem('dps-training-campaigns');
      if (s) return JSON.parse(s);
    } catch (e) {}
    return [];
  };
/** saveCampaigns — persist training campaigns to localStorage. */
const saveCampaigns = (c) => {
  try {
    store.setItem('dps-training-campaigns', JSON.stringify(c));
  } catch (e) {}
};
/** loadTours — load daily tour entries from localStorage, backfilling missing IDs. Returns [] if unset. */
const loadTours =
  function () {
    try {
      var s = store.getItem('dps-tours');
      if (s) {
        var arr = JSON.parse(s);
        return arr.map(function (t) {
          return t.id ? t : Object.assign({}, t, { id: nid() });
        });
      }
    } catch (e) {}
    return [];
  };
/** saveTours — persist daily tour entries to localStorage. */
const saveTours = function (t) {
  try {
    store.setItem('dps-tours', JSON.stringify(t));
  } catch (e) {}
};
/** loadScenarios — load mock call scenario library from localStorage. Returns [] if unset. */
const loadScenarios =
  function () {
    try {
      var s = store.getItem('dps-mock-scenarios');
      if (s) return JSON.parse(s);
    } catch (e) {}
    return [];
  };
/** saveScenarios — persist mock call scenario library to localStorage. */
const saveScenarios = function (
  s
) {
  try {
    store.setItem('dps-mock-scenarios', JSON.stringify(s));
  } catch (e) {}
};

