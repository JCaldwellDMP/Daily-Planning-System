// ── Section 06: Utility Functions ──
// Provides shared date, time, ID, formatting, and display helpers used by multiple features.

/**
 * useWindowWidth — React hook that returns the current viewport width.
 * Updates on window resize. Used to drive compact/full layout switching.
 * @returns {number} Current window.innerWidth in pixels.
 */
function useWindowWidth() {
  const [w, setW] = useState(window.innerWidth);
  useEffect(() => {
    const h = () => setW(window.innerWidth);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);
  return w;
}
/**
 * nid — generate a short unique ID (timestamp + random base36 suffix).
 * Used for task, tour, and agent IDs. Not cryptographically secure.
 * @returns {string} Unique ~14-char alphanumeric ID string.
 */
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/**
 * deriveDmpEmail — auto-generate a @dmp.com email from a full name using the
 * standard first-initial + last-name convention.
 * Non-letter characters are stripped; only the first and last space-separated
 * tokens are used (middle names ignored). Editable by the caller — this is a
 * starting guess, not a guarantee.
 * @param {string} name - Full name.
 * @returns {string} Derived email, or '' if name is empty/single-word.
 */
const deriveDmpEmail = (name) => {
  if (sampleSession) return '';
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return '';
  const first = parts[0].replace(/[^a-zA-Z]/g, '').toLowerCase();
  const last = parts[parts.length - 1].replace(/[^a-zA-Z]/g, '').toLowerCase();
  if (!first || !last) return '';
  return first[0] + last + '@dmp.com';
};
/**
 * Returns the fallback for null and undefined and preserves false, zero, and empty strings.
 * @param {*} v - Value to check.
 * @param {*} fallback - Value to use if v is null or undefined.
 * @returns {*} v, or fallback if v is null/undefined.
 */
const nz = (v, fallback) => (v === null || v === undefined ? fallback : v);
/**
 * fmtMs — format a millisecond duration to a human-readable h/m/s string.
 * @param {number} ms - Duration in milliseconds.
 * @returns {string} Formatted string, e.g. "1h 23m 45s" or "5m 30s".
 */
const fmtMs = (ms) => {
  const tot = Math.floor(ms / 1000),
    m = Math.floor(tot / 60),
    h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m ${tot % 60}s` : `${m}m ${tot % 60}s`;
};
/**
 * fmtDate — format a YYYY-MM-DD date string to M/D/YYYY display format.
 * @param {string} str - ISO date string (YYYY-MM-DD).
 * @returns {string} Formatted date, e.g. "6/17/2026".
 */
const fmtDate = (str) => {
  const d = new Date(str + 'T12:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
/**
 * fmtDateTime — format an ISO datetime string to locale date+time display.
 * @param {string} iso - ISO 8601 datetime string.
 * @returns {string} Locale-formatted date and time string.
 */
const fmtDateTime = (iso) => {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  );
};
/**
 * inputFmt — convert YYYY-MM-DD to M/D/YYYY for display in the UI.
 * @param {string} str - ISO date string.
 * @returns {string} Display date, e.g. "6/17/2026".
 */
const inputFmt = (str) => {
  const [y, m, d] = str.split('-');
  return `${m}/${d}/${y}`;
};
/**
 * parseFmt — parse M/D/YYYY display date back to YYYY-MM-DD for storage.
 * @param {string} str - Display date string (M/D/YYYY).
 * @returns {string} ISO date string (YYYY-MM-DD).
 */
const parseFmt = (str) => {
  const p = str.split('/');
  if (p.length === 3) {
    const [m, d, y] = p;
    if (y && m && d) return `${y.trim()}-${m.trim().padStart(2, '0')}-${d.trim().padStart(2, '0')}`;
  }
  return null;
};
/**
 * slotToMin — convert a time slot label (e.g. "8:00 AM") to minutes since midnight.
 * @param {string} slot - Time slot label from TIME_SLOTS.
 * @returns {number} Minutes since midnight (0–1439).
 */
const slotToMin = (slot) => {
  const [h, rest] = slot.split(':');
  const [mn, ap] = rest.split(' ');
  let hh = parseInt(h);
  if (ap === 'PM' && hh !== 12) hh += 12;
  if (ap === 'AM' && hh === 12) hh = 0;
  return hh * 60 + parseInt(mn);
};
/**
 * slotArr — normalize a time block value to a non-empty array.
 * Handles null/undefined, existing arrays, and single-item coercion.
 * @param {*} v - Time block value (null, array, or single item).
 * @returns {Array} Normalized array of time block items.
 */
const slotArr = (v) => (!v ? [] : Array.isArray(v) ? v.filter(Boolean) : [v]);
/**
 * toSlot — snap a 24h time string to the nearest 15-minute TIME_SLOTS label.
 * @param {string} time24 - Time in HH:MM 24h format.
 * @returns {string} Matching slot label, e.g. "8:00 AM".
 */
const toSlot = function (time24) {
  var parts = (time24 || '10:00').split(':');
  var h = parseInt(parts[0], 10);
  var m = parts[1] || '00';
  var ap = h >= 12 ? 'PM' : 'AM';
  var h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return h12 + ':' + m + ' ' + ap;
};
/**
 * subtractMins — subtract a number of minutes from a 24h time string.
 * @param {string} time24 - Starting time in HH:MM format.
 * @param {number} mins - Minutes to subtract.
 * @returns {string} Resulting time in HH:MM format.
 */
const subtractMins = function (time24, mins) {
  var parts = (time24 || '10:00').split(':');
  var h = parseInt(parts[0], 10);
  var m = parseInt(parts[1], 10);
  var total = h * 60 + m - mins;
  if (total < 0) total = 0;
  var nh = Math.floor(total / 60);
  var nm = total % 60;
  return (nh < 10 ? '0' + nh : String(nh)) + ':' + (nm < 10 ? '0' + nm : String(nm));
};
/**
 * tourTeamsDate — derive a standardized team date string from a tour date.
 * Used to group tour records by calendar date for display.
 * @param {string} tourDateStr - Tour date string (YYYY-MM-DD or display format).
 * @returns {string} Normalized date key string.
 */
const tourTeamsDate = function (tourDateStr) {
  var d = new Date(tourDateStr + 'T12:00:00');
  var dow = d.getDay();
  var offset = 0;
  if (dow === 4 || dow === 5) {
    offset = -(dow - 1);
  } else if (dow >= 1 && dow <= 3) {
    offset = -(dow + 2);
  } else {
    offset = dow === 0 ? -2 : -3;
  }
  var fd = new Date(d);
  fd.setDate(fd.getDate() + offset);
  return fd.toISOString().split('T')[0];
};
const priOrder = { High: 0, Medium: 1, Low: 2 };
/**
 * priSort — sort comparator for tasks by priority then creation date (desc).
 * Uses priOrder lookup for High > Medium > Low ordering.
 * @returns {number} Negative/zero/positive comparison value.
 */
const priSort = (a, b) => {
  const av =
    a.priority === null || a.priority === undefined
      ? 3
      : priOrder[a.priority] !== undefined
        ? priOrder[a.priority]
        : 3;
  const bv =
    b.priority === null || b.priority === undefined
      ? 3
      : priOrder[b.priority] !== undefined
        ? priOrder[b.priority]
        : 3;
  if (av !== bv) return av - bv;
  return (a.text || '').localeCompare(b.text || '');
};
/**
 * initDay — create an initial daily state object for a given date string.
 * Seeds tasks, done, dismissed, deferDates, timeBlocks, timerLogs, and notes.
 * @param {string} ds - Date string (YYYY-MM-DD).
 * @returns {Object} Fresh daily state object.
 */
const initDay = (ds) => ({
  [`tasks-${ds}`]: [],
  [`dismissed-${ds}`]: [],
  [`time-${ds}`]: {},
  [`done-${ds}`]: [],
  [`deferred-${ds}`]: {},
  [`notes-${ds}`]: [],
  [`timerLogs-${ds}`]: [],
  [`awayRun-${ds}`]: false,
  [`awayMs-${ds}`]: 0,
  [`awayStart-${ds}`]: null,
  [`trainRun-${ds}`]: false,
  [`trainMs-${ds}`]: 0,
  [`trainStart-${ds}`]: null,
  [`watchRun-${ds}`]: false,
  [`watchMs-${ds}`]: 0,
  [`watchStart-${ds}`]: null,
  [`pullRun-${ds}`]: false,
  [`pullMs-${ds}`]: 0,
  [`pullStart-${ds}`]: null,
});

/** Adds defaults when first opening a day while keeping records already saved for that date. */
function openPlannerDay(state, date) {
  return state[`tasks-${date}`] !== undefined ? state : { ...initDay(date), ...state };
}
/**
 * flash — briefly highlight a DOM element with an orange border flash.
 * Used to draw attention after task adds or edits.
 * @param {HTMLElement} e - Target DOM element to flash.
 */
const flash = (e) => {
  const el = e.currentTarget;
  el.classList.remove('dps-flash');
  void el.offsetWidth;
  el.classList.add('dps-flash');
};
/**
 * fmtShortDate — format a date string to short M/D/YY display.
 * @param {string} ds - Date string (YYYY-MM-DD).
 * @returns {string} Short date, e.g. "6/17/26".
 */
const fmtShortDate = (ds) => {
  const d = new Date(ds + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
};
/**
 * fmtTime — format a 24h time string (HH:MM) to 12h AM/PM display.
 * @param {string} t - Time in HH:MM format.
 * @returns {string|null} Formatted time, e.g. "8:30 AM", or null if falsy.
 */
const fmtTime = (t) => {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
/**
 * fmtShift — format a shift start/end pair to a range string.
 * @param {string} s - Shift start in HH:MM format.
 * @param {string} e - Shift end in HH:MM format.
 * @returns {string|null} Range string, e.g. "8:00 AM – 5:00 PM", or null.
 */
const fmtShift = (s, e) => {
  const a = fmtTime(s),
    b = fmtTime(e);
  return a && b ? `${a} – ${b}` : a || b || null;
}; // Parse into an inert template, then rebuild only the formatting used in reports.
// Rebuilding drops resource-loading elements, links, event handlers and arbitrary CSS.
const REPORT_TAGS = new Set(
  'a b br div em h1 h2 h3 h4 h5 h6 hr i li ol p s small span strong table tbody td th thead tr u ul'.split(
    ' '
  )
);
const REPORT_BLOCK_TAGS = new Set('br div h1 h2 h3 h4 h5 h6 hr li ol p table tr ul'.split(' '));
const REPORT_STYLES =
  /^(?:align-items|background(?:-color)?|border(?:-(?:top|right|bottom|left|color|radius|width|style|collapse))?|color|display|flex(?:-shrink|-wrap)?|font-(?:family|size|style|weight)|gap|height|justify-content|letter-spacing|line-height|(?:margin|padding)(?:-(?:top|right|bottom|left))?|(?:max-|min-)?width|text-(?:align|decoration)|vertical-align|white-space)$/;
function formatClipboardReport(html) {
  const parsed = document.createElement('template');
  parsed.innerHTML = html;
  const output = document.createElement('template');
  const plain = [];
  const pending = Array.from(parsed.content.childNodes)
    .reverse()
    .map((node) => ({ node, target: output.content }));
  while (pending.length) {
    const { node, target, lineBreak } = pending.pop();
    if (lineBreak) {
      plain.push('\n');
      continue;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      target.append(document.createTextNode(node.data));
      plain.push(node.data);
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.namespaceURI !== 'http://www.w3.org/1999/xhtml')
      continue;
    const tag = node.localName;
    if ('script style template noscript iframe object embed audio video'.split(' ').includes(tag)) continue;
    let childrenTarget = target;
    if (REPORT_TAGS.has(tag)) {
      const safe = document.createElement(tag === 'a' ? 'span' : tag);
      for (const declaration of (node.getAttribute('style') || '').split(';')) {
        const separator = declaration.indexOf(':');
        if (separator === -1) continue;
        const name = declaration.slice(0, separator).trim().toLowerCase();
        const value = declaration.slice(separator + 1).trim();
        if (REPORT_STYLES.test(name) && /^[a-z0-9#.,% "'+-]+$/i.test(value)) {
          safe.style.setProperty(name, value);
        }
      }
      target.append(safe);
      childrenTarget = safe;
    }
    if (REPORT_BLOCK_TAGS.has(tag)) pending.push({ lineBreak: true });
    for (let child = node.lastChild; child; child = child.previousSibling) {
      pending.push({ node: child, target: childrenTarget });
    }
  }
  return {
    html: output.innerHTML,
    text: plain
      .join('')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  };
}
async function copyClipboardReport(html) {
  const report = formatClipboardReport(html);
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([report.html], { type: 'text/html' }),
        'text/plain': new Blob([report.text], { type: 'text/plain' }),
      }),
    ]);
  } catch (error) {
    return clipboardWriteOrSelect(report.text);
  }
  return true;
}
function redactFeedbackPrompt(prompt, names) {
  const identities = new Set();
  for (const name of names) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const fullName = name.trim();
    identities.add(fullName);
    const firstName = fullName.split(/\s+/)[0];
    if (firstName.length > 1) identities.add(firstName);
  }
  let text = prompt
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email removed]')
    .replace(/https?:\/\/[^\s<>"']+/gi, '[link removed]')
    .replace(/(?<!\w)(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?\d{3}[ .-]?\d{4}(?!\w)/g, '[phone removed]');
  for (const name of [...identities].sort((a, b) => b.length - a.length)) {
    const escaped = name.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    text = text.replace(
      new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'giu'),
      '[name removed]'
    );
  }
  return text;
}

// ── Section 07: Data Helpers ──
// Initializes and normalizes planner and agent records. Also contains shared merge and training-status
// logic used by the planner, training, and department views.

/**
 * defaultStepOrder — generate the default training step sequence for a day.
 * Combines built-in steps (hw, quiz, etc.) with any custom steps for the day.
 * @param {Object} d - Training day outline object.
 * @returns {string[]} Ordered array of step ID strings.
 */
const BUILTIN_STEP_IDS = ['hw', 'quizSent', 'quiz', 'reviewQuiz'];
const defaultStepOrder = function (d) {
  var ids = BUILTIN_STEP_IDS.slice();
  (d.customSteps || []).forEach(function (s) {
    ids.push(s.id);
  });
  return ids;
};
/**
 * sanitizeAgent — normalize an agent object, backfilling any missing fields.
 * Safe to run on legacy data from before schema migrations.
 * @param {Object} h - Raw agent object (possibly incomplete).
 * @returns {Object} Agent object with all required fields present.
 */
const sanitizeAgent = (h) => ({
  ...((h.trainingEval?.signedOff || !h.status || h.status === 'trainee')
    ? pinTrainingOutline(h, 'legacy-current-outline') : h),
  supervisor: h.supervisor || '',
  discProfile: h.discProfile || '',
  status: h.status || 'trainee',
  team: h.team || 'none',
  teamColor:
    h.teamColor ||
    (h.specializedRole === 'supervisor' && h.team !== 'none' && teamHex(h.team) ? h.team : null),
  employmentType: h.employmentType === 'part' ? 'part' : 'full',
  ptPattern: h.ptPattern || {},
  ptDays: h.ptDays || {},
  shiftStart: (() => {
    if (h.shiftStart) return h.shiftStart;
    if (h.shift && typeof h.shift === 'string') {
      const m = h.shift.match(/(\d+):(\d+)/);
      if (m) return `${String(parseInt(m[1])).padStart(2, '0')}:${m[2]}`;
    }
    return null;
  })(),
  shiftEnd: (() => {
    if (h.shiftEnd) return h.shiftEnd;
    if (h.shift && typeof h.shift === 'string') {
      const m = h.shift.match(/-\s*(\d+):(\d+)/);
      if (m) {
        let eh = parseInt(m[1]),
          em = m[2];
        const ss = h.shiftStart || (h.shift.match(/(\d+):(\d+)/) || [])[0];
        const shm = ss ? parseInt(ss.split(':')[0]) * 60 + parseInt(ss.split(':')[1] || 0) : 0;
        if (eh * 60 + parseInt(em) <= shm) eh += 12;
        return `${String(eh).padStart(2, '0')}:${em}`;
      }
    }
    return null;
  })(),
  seatId: h.seatId || null,
  specializedRole: h.specializedRole || '',
  title: h.title || '',
  email: h.email || '',
  schedStart: h.schedStart || null,
  queues: {
    programming: {
      active: (h.queues && h.queues.programming && h.queues.programming.active) || false,
      date: (h.queues && h.queues.programming && h.queues.programming.date) || h.startDate || null,
    },
    dealerAdmin: {
      active: (h.queues && h.queues.dealerAdmin && h.queues.dealerAdmin.active) || false,
      date: (h.queues && h.queues.dealerAdmin && h.queues.dealerAdmin.date) || null,
    },
    accessControl: {
      active: (h.queues && h.queues.accessControl && h.queues.accessControl.active) || false,
      date: (h.queues && h.queues.accessControl && h.queues.accessControl.date) || null,
    },
    communicators: {
      active: (h.queues && h.queues.communicators && h.queues.communicators.active) || false,
      date: (h.queues && h.queues.communicators && h.queues.communicators.date) || null,
    },
    video: {
      active: (h.queues && h.queues.video && h.queues.video.active) || false,
      date: (h.queues && h.queues.video && h.queues.video.date) || null,
    },
    entre: {
      active: (h.queues && h.queues.entre && h.queues.entre.active) || false,
      date: (h.queues && h.queues.entre && h.queues.entre.date) || null,
    },
  },
  additionalRoles: {
    emailManagement: (h.additionalRoles && h.additionalRoles.emailManagement) || false,
    publicBoards: (h.additionalRoles && h.additionalRoles.publicBoards) || false,
    videoBoard: (h.additionalRoles && h.additionalRoles.videoBoard) || false,
    repairScrap: (h.additionalRoles && h.additionalRoles.repairScrap) || false,
    inventory: (h.additionalRoles && h.additionalRoles.inventory) || false,
    wikiEditor: (h.additionalRoles && h.additionalRoles.wikiEditor) || false,
  },
  currentIssues: h.currentIssues || '',
  trainingNeeds: h.trainingNeeds || '',
  scheduledInactiveDate: h.scheduledInactiveDate || null,
  pendingPromotion: h.pendingPromotion || null,
  readinessWindow: h.readinessWindow || 5,
  transferSupervisorTo: h.transferSupervisorTo || null,
  transferTeamDate: h.transferTeamDate || null,
  smeQueues: h.smeQueues || [],
  buddyCalls: h.buddyCalls || [],
  buddyCallsGoal: h.buddyCallsGoal || 25,
  mockCallStartDate: h.mockCallStartDate || null,
  buddyCallStartDate: h.buddyCallStartDate || null,
  mockCalls: h.mockCalls || [],
  mockCallsGoal: h.mockCallsGoal || 15,
  mockCallsPathwayId: h.mockCallsPathwayId || null,
  mockCallsRoute: h.mockCallsRoute || null,
  notes: h.notes || [],
  doingWell: h.doingWell || '',
  areasOfImprovement: h.areasOfImprovement || '',
  mockDoingWell: h.mockDoingWell || '',
  mockAreasOfImprovement: h.mockAreasOfImprovement || '',
  buddyDoingWell: h.buddyDoingWell || '',
  buddyAreasOfImprovement: h.buddyAreasOfImprovement || '',
  evalDoingWell: h.evalDoingWell || '',
  evalAreasOfImprovement: h.evalAreasOfImprovement || '',
  finalQuizCorrect: h.finalQuizCorrect != null ? h.finalQuizCorrect : null,
  finalQuizTotal: h.finalQuizTotal != null ? h.finalQuizTotal : null,
  trainingDaysComplete: h.trainingDaysComplete || false,
  trainingDaysCompleteDate: h.trainingDaysCompleteDate || null,
  mockCallsComplete: h.mockCallsComplete || false,
  mockCallsCompleteDate: h.mockCallsCompleteDate || null,
  buddyCallsComplete: h.buddyCallsComplete || false,
  buddyCallsCompleteDate: h.buddyCallsCompleteDate || null,
  trainingEval: (function () {
    var te = h.trainingEval || {};
    var dv = te.dmpValues || {};
    var ts = te.tswp || {};
    return {
      signedOff: te.signedOff || false,
      signedOffDate: te.signedOffDate || null,
      dmpValues: {
        honestyIntegrity: {
          rating: (dv.honestyIntegrity && dv.honestyIntegrity.rating) || null,
          notes: (dv.honestyIntegrity && dv.honestyIntegrity.notes) || '',
        },
        innovationInitiative: {
          rating: (dv.innovationInitiative && dv.innovationInitiative.rating) || null,
          notes: (dv.innovationInitiative && dv.innovationInitiative.notes) || '',
        },
        responsiveness: {
          rating: (dv.responsiveness && dv.responsiveness.rating) || null,
          notes: (dv.responsiveness && dv.responsiveness.notes) || '',
        },
        kindness: {
          rating: (dv.kindness && dv.kindness.rating) || null,
          notes: (dv.kindness && dv.kindness.notes) || '',
        },
        fun: { rating: (dv.fun && dv.fun.rating) || null, notes: (dv.fun && dv.fun.notes) || '' },
        profit: {
          rating: (dv.profit && dv.profit.rating) || null,
          notes: (dv.profit && dv.profit.notes) || '',
        },
        teamworkDmp: {
          rating: (dv.teamworkDmp && dv.teamworkDmp.rating) || null,
          notes: (dv.teamworkDmp && dv.teamworkDmp.notes) || '',
        },
        generosity: {
          rating: (dv.generosity && dv.generosity.rating) || null,
          notes: (dv.generosity && dv.generosity.notes) || '',
        },
        appearance: {
          rating: (dv.appearance && dv.appearance.rating) || null,
          notes: (dv.appearance && dv.appearance.notes) || '',
        },
      },
      tswp: {
        resolutionMindset: {
          rating: (ts.resolutionMindset && ts.resolutionMindset.rating) || null,
          notes: (ts.resolutionMindset && ts.resolutionMindset.notes) || '',
        },
        phoneEtiquette: {
          rating: (ts.phoneEtiquette && ts.phoneEtiquette.rating) || null,
          notes: (ts.phoneEtiquette && ts.phoneEtiquette.notes) || '',
        },
        attitude: {
          rating: (ts.attitude && ts.attitude.rating) || null,
          notes: (ts.attitude && ts.attitude.notes) || '',
        },
        initiative: {
          rating: (ts.initiative && ts.initiative.rating) || null,
          notes: (ts.initiative && ts.initiative.notes) || '',
        },
        documentingCalls: {
          rating: (ts.documentingCalls && ts.documentingCalls.rating) || null,
          notes: (ts.documentingCalls && ts.documentingCalls.notes) || '',
        },
        responseToCoaching: {
          rating: (ts.responseToCoaching && ts.responseToCoaching.rating) || null,
          notes: (ts.responseToCoaching && ts.responseToCoaching.notes) || '',
        },
        attendance: {
          rating: (ts.attendance && ts.attendance.rating) || null,
          notes: (ts.attendance && ts.attendance.notes) || '',
        },
        teamworkTswp: {
          rating: (ts.teamworkTswp && ts.teamworkTswp.rating) || null,
          notes: (ts.teamworkTswp && ts.teamworkTswp.notes) || '',
        },
      },
    };
  })(),
  shiftHistory: h.shiftHistory || [],
  ctSessions: h.ctSessions || [],
  extTraining: h.extTraining || [],
  days: (function () {
    const ol = trainingOutlineFor(h);
    const src = migrateDaysToIds(h.days, ol);
    const ids = ol.map(function (o) {
      return o.id;
    });
    const extra = Object.keys(src).filter(function (k) {
      return ids.indexOf(k) === -1;
    });
    return Object.fromEntries(
      ids.concat(extra).map((k) => {
        const n = k,
          d = src[k] || {},
          od = ol.find(day=>day.id===k),
          fresh = !Object.hasOwn(src,k);
        return [
          n,
          {
            completed: d.completed || false,
            completedDate: d.completedDate || null,
            manualDate: d.manualDate || null,
            hasHw: d.hasHw === true,
            hwComplete: d.hwComplete || false,
            hwDate: d.hwDate || null,
            hasQuiz: d.hasQuiz !== false,
            quizSent: d.quizSent || false,
            quizComplete: d.quizComplete || false,
            quizCorrect: d.quizCorrect != null ? d.quizCorrect : null,
            quizTotal: d.quizTotal != null ? d.quizTotal : null,
            reviewQuizComplete: d.reviewQuizComplete || false,
            reviewQuizDate: d.reviewQuizDate || null,
            customSteps: Array.isArray(d.customSteps) ? d.customSteps : fresh ? (od?.customSteps || []).map(s=>({...s,complete:false,completeDate:null,quizCorrect:null,quizTotal:null,pairedWith:null})) : [],
            showHwToggle: d.showHwToggle !== undefined ? d.showHwToggle : fresh ? !!od?.showHwToggle : false,
            showQuizToggle: d.showQuizToggle !== undefined ? d.showQuizToggle : fresh ? od?.showQuizToggle !== false : true,
            hasReviewQuiz: d.hasReviewQuiz !== undefined ? d.hasReviewQuiz : fresh ? !!od?.hasReviewQuiz : false,
            stepOrder: Array.isArray(d.stepOrder) ? d.stepOrder : fresh && od ? od.stepOrder || defaultStepOrder(od) : defaultStepOrder(d),
            notes: d.notes || '',
          },
        ];
      })
    );
  })(),
  agentHistory: Array.isArray(h.agentHistory) ? h.agentHistory : [],
});
/** Pin on every transition into trainee status, including prehire promotion and new hire creation. */
function pinTrainingStarts(previous, incoming, outline, date) {
  const prior = new Map(previous.map(a=>[a.id,a]));
  return incoming.map(agent=>{
    const old = prior.get(agent.id);
    if ((!Array.isArray(agent.trainingOutlineSnapshot) || !agent.trainingOutlineSnapshot.length) && old?.trainingOutlineSnapshot?.length) {
      return { ...agent, trainingOutlineSnapshot: old.trainingOutlineSnapshot,
        trainingOutlineCaptureSource: old.trainingOutlineCaptureSource, trainingOutlineCapturedAt: old.trainingOutlineCapturedAt };
    }
    if (agent.status !== 'trainee' || agent.trainingOutlineSnapshot?.length) return agent;
    const pinned=pinTrainingOutline(agent, old?.status === 'trainee' ? 'legacy-current-outline' : 'training-start',outline,date);
    // Prehire records may already have checklist entries. Seed new template steps, but keep all
    // entered scores, dates, per-hire overrides, and previous steps (including off-outline records).
    if (old?.status === 'prehire') {
      const days={...(pinned.days||{})};
      for (const od of pinned.trainingOutlineSnapshot) {
        const day=days[od.id]; if (!day) continue;
        const existing=day.customSteps||[];
        const added=(od.customSteps||[]).filter(s=>!existing.some(x=>x.id===s.id))
          .map(s=>({...s,complete:false,completeDate:null,quizCorrect:null,quizTotal:null,pairedWith:null}));
        if (added.length) days[od.id]={...day,customSteps:[...existing,...added],
          stepOrder:[...(day.stepOrder||defaultStepOrder(day)),...added.map(s=>s.id).filter(id=>!(day.stepOrder||[]).includes(id))]};
      }
      return sanitizeAgent({...pinned,days});
    }
    return sanitizeAgent(pinned);
  });
}
/**
 * initAgent — create a new agent object with full initial training state.
 * Initializes one day record per outline day (keyed by permanent day id) using the current outline and defaultStepOrder.
 * @param {string} name - Agent full name.
 * @param {string} startDate - Training start date (YYYY-MM-DD).
 * @returns {Object} Fully initialized agent object.
 */
const initAgent = (name, startDate) => ({
  id: nid(),
  name,
  startDate,
  schedStart: null,
  supervisor: '',
  discProfile: '',
  status: 'trainee',
  team: 'none',
  shiftStart: null,
  shiftEnd: null,
  shiftHistory: [],
  seatId: null,
  specializedRole: '',
  title: '',
  email: '',
  queues: {
    programming: { active: false, date: null },
    dealerAdmin: { active: false, date: null },
    accessControl: { active: false, date: null },
    communicators: { active: false, date: null },
    video: { active: false, date: null },
    entre: { active: false, date: null },
  },
  additionalRoles: {
    emailManagement: false,
    publicBoards: false,
    videoBoard: false,
    repairScrap: false,
    inventory: false,
    wikiEditor: false,
  },
  currentIssues: '',
  trainingNeeds: '',
  doingWell: '',
  areasOfImprovement: '',
  scheduledInactiveDate: null,
  readinessWindow: 5,
  transferSupervisorTo: null,
  transferTeamDate: null,
  smeQueues: [],
  mockDoingWell: '',
  mockAreasOfImprovement: '',
  buddyDoingWell: '',
  buddyAreasOfImprovement: '',
  evalDoingWell: '',
  evalAreasOfImprovement: '',
  buddyCallStartDate: null,
  days: Object.fromEntries(
    (() => {
      const outline = loadOutline();
      return outline.map((od) => {
        return [
          od.id,
          {
            completed: false,
            completedDate: null,
            manualDate: null,
            hasHw: false,
            hwComplete: false,
            hwDate: null,
            hasQuiz: true,
            quizSent: false,
            quizComplete: false,
            quizCorrect: null,
            quizTotal: null,
            reviewQuizComplete: false,
            reviewQuizDate: null,
            customSteps: (od.customSteps || []).map((s) => ({ ...s, complete: false, completeDate: null })),
            showHwToggle: od.showHwToggle || false,
            showQuizToggle: od.showQuizToggle !== false,
            hasReviewQuiz: od.hasReviewQuiz || false,
            stepOrder: od.stepOrder || defaultStepOrder(od),
          },
        ];
      });
    })()
  ),
  finalQuizCorrect: null,
  finalQuizTotal: null,
  mockCallStartDate: null,
  mockCalls: [],
  mockCallsGoal: 15,
  mockCallsPathwayId: null,
  mockCallsRoute: null,
  buddyCalls: [],
  buddyCallsGoal: 25,
  trainingDaysComplete: false,
  trainingDaysCompleteDate: null,
  mockCallsComplete: false,
  mockCallsCompleteDate: null,
  buddyCallsComplete: false,
  buddyCallsCompleteDate: null,
  trainingEval: {
    signedOff: false,
    signedOffDate: null,
    dmpValues: {
      honestyIntegrity: { rating: null, notes: '' },
      innovationInitiative: { rating: null, notes: '' },
      responsiveness: { rating: null, notes: '' },
      kindness: { rating: null, notes: '' },
      fun: { rating: null, notes: '' },
      profit: { rating: null, notes: '' },
      teamworkDmp: { rating: null, notes: '' },
      generosity: { rating: null, notes: '' },
      appearance: { rating: null, notes: '' },
    },
    tswp: {
      resolutionMindset: { rating: null, notes: '' },
      phoneEtiquette: { rating: null, notes: '' },
      attitude: { rating: null, notes: '' },
      initiative: { rating: null, notes: '' },
      documentingCalls: { rating: null, notes: '' },
      responseToCoaching: { rating: null, notes: '' },
      attendance: { rating: null, notes: '' },
      teamworkTswp: { rating: null, notes: '' },
    },
  },
  extTraining: [],
  ctSessions: [],
  notes: [],
  hireType: 'dmp',
  penmacHireDate: null,
  penmacGraduatedDate: null,
  penmacEligibleHours: 480,
  dmpHireDate: null,
  agentHistory: [],
});
/**
 * evalAllRatedGlobal — check if all evaluation ratings are complete for an agent.
 * Requires DMP values, TSWP, mock calls, and buddy calls all complete.
 * @param {Object} hire - Agent object.
 * @returns {boolean} True if all ratings have been submitted.
 */
function trainingQuizScore(correct, total) {
  if (correct == null || total == null || String(correct).trim() === '' || String(total).trim() === '') return null;
  const c = Number(correct), t = Number(total);
  return Number.isFinite(c) && Number.isFinite(t) && c >= 0 && t > 0 && c <= t ? Math.round(c / t * 100) : null;
}
/** Stable quiz identities never depend on display day numbers or editable titles. */
function trainingQuizKey(day, step) {
  const supplied = step ? step.quizHistoryKey : day.quizHistoryKey;
  return typeof supplied === 'string' && /^(day|step):.+/.test(supplied) ? supplied :
    step ? 'step:'+String(day.id)+':'+String(step.id) : 'day:'+String(day.id);
}
function trainingOutlineQuizzes(outline) {
  return (outline||[]).flatMap(day=>{
    const rows=[];
    if (day.showQuizToggle!==false && !day.isFinalQuiz) rows.push({key:trainingQuizKey(day),dayId:day.id,stepId:null,label:'Day '+day.day+' · '+day.title+' · regular quiz'});
    for (const step of Array.isArray(day.customSteps)?day.customSteps:[]) if(step?.isQuiz) rows.push({key:trainingQuizKey(day,step),dayId:day.id,stepId:step.id,label:'Day '+day.day+' · '+day.title+' · '+step.label});
    return rows;
  });
}
/** Read scored records (including off-outline days) without interpreting an old record using a new draft. */
function trainingQuizEntries(agent) {
  const snapshot=Array.isArray(agent.trainingOutlineSnapshot)?agent.trainingOutlineSnapshot:[];
  const rows=[];
  const add=(key,correct,total,label,assigned)=>{
    const pct=trainingQuizScore(correct,total); if(pct!==null) rows.push({key,correct,total,pct,label,assigned});
  };
  for(const [id,rec] of Object.entries(agent.days||{})) {
    if(!rec||typeof rec!=='object') continue;
    const od=snapshot.find(d=>d.id===id);
    const day=od||{id,quizHistoryKey:rec.quizHistoryKey};
    const label=od?'Day '+od.day+' · '+od.title:'Historical day '+id;
    add(trainingQuizKey(day),rec.quizCorrect,rec.quizTotal,label+' · regular quiz',!!od&&!od.isFinalQuiz&&od.showQuizToggle!==false);
    for(const step of Array.isArray(rec.customSteps)?rec.customSteps:[]) {
      if(!step||typeof step!=='object'||!step.id)continue;
      const def=(Array.isArray(od?.customSteps)?od.customSteps:[]).find(s=>s?.id===step.id);
      if(!step.isQuiz&&!def?.isQuiz&&step.quizCorrect==null)continue;
      add(trainingQuizKey(day,def||step),step.quizCorrect,step.quizTotal,label+' · '+(def?.label||step.label||'quiz'),!!def?.isQuiz);
    }
  }
  add('final',agent.finalQuizCorrect,agent.finalQuizTotal,'Final Quiz',true);
  return rows;
}
/** One score per trainee per identity; ambiguous duplicate historical records are not silently guessed. */
function trainingQuizEntry(agent,key) {
  const rows=trainingQuizEntries(agent).filter(r=>r.key===key);
  if(rows.length<=1)return rows[0]||null;
  const assigned=rows.filter(r=>r.assigned);
  return assigned.length===1?assigned[0]:null;
}
function trainingQuizRecency(agent) {
  return [agent.startDate,agent.schedStart,agent.trainingEval?.signedOffDate].find(isPlannerDate)||null;
}
/** Recent earlier scored trainees for this quiz. Same-start cohorts, future trainees, missing scores and duplicates are excluded. */
function recentTrainingQuizBenchmark(agents, subject, key, limit, scoreFor) {
  const size=limit===6?6:10;
  const cutoff=subject?trainingQuizRecency(subject):null;
  if(subject&&!cutoff)return {avg:null,count:0,size};
  const rows=(agents||[]).filter(a=>a&&(!subject||a.id!==subject.id))
    .map(a=>({agent:a,date:trainingQuizRecency(a)}))
    .filter(r=>r.date&&(!cutoff||r.date<cutoff))
    .sort((a,b)=>b.date.localeCompare(a.date)||String(a.agent.id).localeCompare(String(b.agent.id)));
  const seen=new Set(), scores=[];
  for(const row of rows){
    if(seen.has(row.agent.id))continue;seen.add(row.agent.id);
    const score=scoreFor?scoreFor(row.agent):trainingQuizEntry(row.agent,key)?.pct;
    if(score!=null&&Number.isFinite(score)&&score>=0&&score<=100)scores.push(score);
    if(scores.length===size)break;
  }
  return {avg:scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):null,count:scores.length,size};
}
function loadQuizBenchmarkLimit() {
  return store.getItem('dps-quiz-benchmark-limit')==='6'?6:10;
}
function trainingQuizHistoryCatalog(agents,saved,current) {
  const catalog=new Map();
  const append=rows=>rows.forEach(r=>{if(r.key!=='final'&&!catalog.has(r.key))catalog.set(r.key,r.label);});
  // Prefer saved/historical context to an edited draft when displaying a historical identity.
  for(const v of saved||[])append(trainingOutlineQuizzes(v.outline));
  for(const a of agents||[]) {append(trainingOutlineQuizzes(a.trainingOutlineSnapshot));append(trainingQuizEntries(a));}
  append(trainingOutlineQuizzes(current));
  return [...catalog].map(([key,label])=>({key,label}));
}
function trainingGraduationMissing(hire, outline) {
  const ol = trainingOutlineFor(hire, outline);
  const missing = [];
  const unfinished = ol.filter(d => !hire.days?.[d.id]?.completed);
  if (unfinished.length) missing.push('complete ' + unfinished.length + ' remaining classroom day(s)');
  if (!hire.trainingDaysComplete) missing.push('mark classroom training complete');
  if (ol.some(d => d.isFinalQuiz) && trainingQuizScore(hire.finalQuizCorrect, hire.finalQuizTotal) == null)
    missing.push('record a valid final quiz score');
  if (!hire.mockCallsComplete) missing.push('complete mock calls');
  if (!hire.buddyCallsComplete) missing.push('complete buddy calls');
  const groups = {
    dmpValues: ['honestyIntegrity','innovationInitiative','responsiveness','kindness','fun','profit','teamworkDmp','generosity','appearance'],
    tswp: ['resolutionMindset','phoneEtiquette','attitude','initiative','documentingCalls','responseToCoaching','attendance','teamworkTswp']
  };
  const unrated = Object.entries(groups).reduce((n,[group,keys]) => n + keys.filter(key => !['needs-work','good','great'].includes(hire.trainingEval?.[group]?.[key]?.rating)).length,0);
  if (unrated) missing.push('rate all evaluation categories (' + unrated + ' remaining)');
  return missing;
}
const evalAllRatedGlobal = (hire) => trainingGraduationMissing(hire).length === 0;
/**
 * mockCallsDoneCount — count of mock calls that are actually done = graded (see mockCallIsGraded).
 * Excludes pending pathway slots AND blank calls added with + Insert Call that have no grade yet.
 * Use this instead of hire.mockCalls.length anywhere the count represents "calls completed"
 * rather than "slots that exist" — progress bars, pills, the Mark Complete gate.
 * @param {Object} hire - Agent object.
 * @returns {number} Number of graded mock calls.
 */
const mockCallsDoneCount = (hire) => (hire.mockCalls || []).filter(mockCallIsGraded).length;
/**
 * mockCallIsGraded — true only for a mock call that has been done AND graded (overallPerformance
 * is great / good / needs-work). Pending pathway slots and any logged call with no grade are
 * excluded. Reports and feedback use this so unfinished calls never skew the numbers.
 * @param {Object} c - Mock call object.
 * @returns {boolean}
 */
const mockCallIsGraded = (c) =>
  !!c &&
  c.status !== 'pending' &&
  (c.overallPerformance === 'great' ||
    c.overallPerformance === 'good' ||
    c.overallPerformance === 'needs-work');
/**
 * mockCallsGraded — the graded mock calls for an agent, in stored order.
 * @param {Object} hire - Agent object.
 * @returns {Array} Graded mock call objects.
 */
const mockCallsGraded = (hire) => (hire.mockCalls || []).filter(mockCallIsGraded);
/** Count only observed resolution outcomes among graded mock calls. */
function mockResolutionStats(calls) {
  const graded = calls.filter(mockCallIsGraded);
  const known = graded.filter(c => c.resolved === true || c.resolved === false);
  const resolved = known.filter(c => c.resolved === true).length;
  return { resolved, observed: known.length, unobserved: graded.length - known.length,
    pct: known.length ? Math.round(resolved / known.length * 100) : null };
}
function mockResolutionRateText(stats) {
  if (stats.pct === null) return 'not recorded';
  return stats.pct + '%' + (stats.unobserved ? ' (' + stats.observed + ' observed; ' + stats.unobserved + ' unrecorded)' : '');
}
function mockResolvedLabel(call) {
  return call.resolved === true ? 'Yes' : call.resolved === false ? 'No' : 'Not recorded';
}
/**
 * phaseLabel — return the current training phase label for an agent.
 * Phases: "Pre-Training", "In Training", "Mock Calls", "Buddy Calls", "Complete".
 * @param {Object} hire - Agent object.
 * @returns {string} Current phase label string.
 */
const phaseLabel = (hire) => {
  const ol = trainingOutlineFor(hire);
  const totalDays = ol.length;
  const comp = countCompletedDays(hire, ol);
  if ((hire.trainingEval || {}).signedOff) return 'Training Complete ✓';
  if (comp >= totalDays) {
    const allRated = evalAllRatedGlobal(hire);
    if (allRated) return 'Ready for Sign-Off';
    const bLen = (hire.buddyCalls || []).length,
      bGoal = hire.buddyCallsGoal || 25;
    const mGoal = hire.mockCallsGoal || 15;
    if (!hire.trainingDaysComplete) return 'Mark classroom training complete';
    if (!hire.mockCallsComplete) return `Mock Calls (${mockCallsDoneCount(hire)}/${mGoal})`;
    if (!hire.buddyCallsComplete) return `Buddy Calls (${bLen}/${bGoal})`;
    return 'Final evaluation';
  }
  return `Training Day ${comp + 1} of ${totalDays}`;
};

