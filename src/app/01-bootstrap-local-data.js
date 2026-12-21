
// Source guide. The preceding script blocks contain the bundled dependencies.
//   01–08  Bootstrap, local data, configuration, and shared helpers
//   09–17  Shared controls and daily planner tabs
//   18–23  Training workflows
//   24–30  Department workflows
//   31–33  Planner state, error recovery, and startup

function _extends() {
  _extends = Object.assign
    ? Object.assign.bind()
    : function (target) {
        for (var i = 1; i < arguments.length; i++) {
          var source = arguments[i];
          for (var key in source) {
            if (Object.prototype.hasOwnProperty.call(source, key)) {
              target[key] = source[key];
            }
          }
        }
        return target;
      };
  return _extends.apply(this, arguments);
}

// ── Section 01: Bootstrap and Local Data ──
// Uses the bundled React and Recharts libraries. The store routes records to the approved folder,
// browser preferences, or the temporary sample session. This section also owns validation, file writes,
// backup, and restore.

// These globals are defined by the bundled scripts earlier in this document.
const { useState, useEffect, useLayoutEffect, useRef, useCallback } = React;
const {
  LineChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Cell,
} = window.Recharts;

// Local storage routes
// FolderIO stores private records in data/*.json and snapshots in backups/.
// Browser preferences use localStorage with an in-memory fallback.
// Sample mode routes every key to its own in-memory map before consulting either storage path.
let sampleSession = null;
const _memStore = {};

/**
 * Checks whether browser storage is writable at startup. Uses the in-memory preference store when
 * browser policy prevents access.
 */
const _baseStore = (() => {
  try {
    localStorage.setItem('_dps_test', '1');
    localStorage.removeItem('_dps_test');
    return localStorage;
  } catch (e) {
    return {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(_memStore, k) ? _memStore[k] : null),
      setItem: (k, v) => {
        _memStore[k] = String(v);
      },
      removeItem: (k) => {
        delete _memStore[k];
      },
    };
  }
})(); // Keys that hold private / personal data. These live ONLY in the data folder.
const FOLDER_KEYS = [
  'dps-v2', // daily tasks, notes, stats, history
  'dps-agents',
  'dps-departments',
  'dps-department-coverage',
  'dps-alumni',
  'dps-hires', // roster, DISC profiles, training records
  'dps-absences',
  'dps-dept-log',
  'dps-dept-projects',
  'dps-dept-notes',
  'dps-meetings',
  'dps-meeting-teams',
  'dps-projects',
  'dps-routines',
  'dps-tours',
  'dps-training-campaigns',
  'dps-seat-pos',
  'dps-seat-roles',
  'dps-added-seats',
  'dps-deleted-seats',
  'dps-mock-scenarios',
  'dps-mock-pathways',
  'dps-mock-bank-meta', // v34.6.0: mock call library lives in the folder too
  'dps-inventory', 'dps-inventory-locations', 'dps-inventory-identifiers',
  'dps-training-outline', 'dps-training-templates', 'dps-timer-defs',
]; // Keys that lived only in the browser before they became folder keys. First read with nothing in the
// folder copies the browser value into the folder (one time, browser copy left untouched).
const SEED_FROM_BROWSER_KEYS = ['dps-mock-scenarios', 'dps-mock-pathways', 'dps-mock-bank-meta',
  'dps-inventory', 'dps-inventory-locations', 'dps-inventory-identifiers',
  'dps-training-outline', 'dps-training-templates', 'dps-timer-defs'];
const FOLDER_LUNCH_PREFIX = 'dps-lunch-'; // dps-lunch-<date>, dps-lunch-omit-<date> (all share one folder file)
const RETIRED_STORAGE_KEYS = ['dps-vault-pin', 'dps-gist-token', 'dps-gist-id'];
const NEVER_BACKUP_KEYS = [...RETIRED_STORAGE_KEYS, 'dps-local-ready', 'dps-folder-linked', 'dps-traindocs-migrated-v2'];

/**
 * Classifies private record keys for the store router. Dated lunch keys stay in the folder alongside
 * the named collections.
 */
function isFolderKey(k) {
  k = String(k);
  return FOLDER_KEYS.includes(k) || SAFE_LUNCH_KEY.test(k);
}

/** Maps the storage key to its bundle filename stem. All dated lunch keys share dps-lunch.json. */
function folderFileFor(k) {
  k = String(k);
  return k.indexOf(FOLDER_LUNCH_PREFIX) === 0 ? 'dps-lunch' : k;
}

/**
 * Enumerates the keys visible to the browser-preference store. FolderIO uses this for backups, legacy
 * migration, and diagnostics.
 */
function baseKeys() {
  try {
    if (_baseStore === localStorage) return Object.keys(localStorage);
  } catch (e) {}
  return Object.keys(_memStore);
}
const MAX_IMPORT_BYTES = 64 * 1024 * 1024;
const MAX_FLOOR_PLAN_BYTES = 10 * 1024 * 1024;
const CALL_REVIEW_REFERENCE_LIMIT = 120;
const CALL_REVIEW_TICKET_LIMIT = 30;
const CALL_REVIEW_URL_LIMIT = 4096;
const SAFE_LUNCH_KEY = /^dps-lunch-(?:omit-)?\d{4}-\d{2}-\d{2}$/;
const BACKUP_ARRAY_RECORDS = new Set([
  'dps-agents',
  'dps-hires',
  'dps-alumni',
  'dps-dept-log',
  'dps-dept-notes',
  'dps-meetings',
  'dps-meeting-teams',
  'dps-projects',
  'dps-routines',
  'dps-tours',
  'dps-training-campaigns',
  'dps-mock-scenarios',
  'dps-mock-pathways',
  'dps-training-outline',
  'dps-timer-defs',
  'dps-training-templates',
  'dps-inventory',
  'dps-inventory-identifiers',
  'dps-appt-keywords',
]);
const BACKUP_OBJECTS = new Set([
  'dps-absences',
  'dps-departments',
  'dps-department-coverage',
  'dps-dept-projects',
  'dps-seat-pos',
  'dps-seat-roles',
  'dps-mock-bank-meta',
  'dps-features',
  'dps-queue-minimums',
  'dps-traindocs-checkstate',
]);
const BACKUP_LISTS = new Set([
  'dps-block-defaults',
  'dps-meeting-types',
  'dps-inventory-locations',
  'dps-owner-options',
  'dps-meeting-type-options',
]);
const BACKUP_TEXT = new Set([
  'dps-mode',
  'dps-training-subtab',
  'dps-traindocs-lastsync',
  'dps-traindocs-migrated-v2',
]);
const BACKUP_BOOLEANS = new Set(['dps-collect-showSchedule', 'dps-collect-showLabels']);

/** Recognizes a non-array object for the import and bundle validators. */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

const TECH_SUPPORT_ID = 'tech-support';
const DEFAULT_DEPARTMENT_CONFIG = {
  departments: [{ id: TECH_SUPPORT_ID, name: 'Tech Support' }],
  showTechSupportProducts: false,
};
const departmentNameKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase();

function isDepartmentId(id) {
  return typeof id === 'string' && /^[a-z\d-]{1,80}$/i.test(id);
}

function validDepartmentShift(shift) {
  const isTime = (value) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  return isRecord(shift) && isTime(shift.start) && isTime(shift.end) && shift.start < shift.end;
}

function validDepartmentSeats(seats) {
  return Array.isArray(seats) && seats.every((seat) => isRecord(seat) && isDepartmentId(seat.id) &&
    typeof seat.name === 'string' && seat.name.trim() && seat.name.length <= 80 &&
    (!Object.hasOwn(seat, 'x') || Number.isInteger(seat.x) && seat.x >= 0 && seat.x <= 1064) &&
    (!Object.hasOwn(seat, 'y') || Number.isInteger(seat.y) && seat.y >= 0 && seat.y <= 492) &&
    (!Object.hasOwn(seat, 'role') || ['', 'supervisor', 'adv-tech', 'trainer'].includes(seat.role))) &&
    new Set(seats.map((seat) => seat.id)).size === seats.length &&
    new Set(seats.map((seat) => departmentNameKey(seat.name))).size === seats.length;
}

function isDepartmentConfig(value) {
  if (!isRecord(value) || !Array.isArray(value.departments) ||
    !value.departments.every((department) => isRecord(department) && isDepartmentId(department.id) &&
      typeof department.name === 'string' && department.name.trim() && department.name.length <= 80 &&
      (!Object.hasOwn(department, 'seats') || validDepartmentSeats(department.seats)))) return false;
  return value.departments.some((department) => department.id === TECH_SUPPORT_ID) &&
    new Set(value.departments.map((department) => department.id)).size === value.departments.length &&
    new Set(value.departments.map((department) => departmentNameKey(department.name))).size === value.departments.length &&
    typeof value.showTechSupportProducts === 'boolean';
}

function hasValidDepartmentAssignments(agent) {
  if (Object.hasOwn(agent, 'homeDepartmentId') && !isDepartmentId(agent.homeDepartmentId)) return false;
  if (!Object.hasOwn(agent, 'departmentAssignments')) return true;
  const assignments = agent.departmentAssignments;
  return Array.isArray(assignments) && assignments.every((assignment) =>
    isRecord(assignment) && isDepartmentId(assignment.departmentId) &&
    typeof assignment.supervisor === 'string' && assignment.supervisor.length <= 120 &&
    typeof assignment.role === 'string' && assignment.role.length <= 120 &&
    (!Object.hasOwn(assignment, 'archived') || typeof assignment.archived === 'boolean') &&
    (!Object.hasOwn(assignment, 'seatId') || assignment.seatId === '' || isDepartmentId(assignment.seatId)) &&
    (!Object.hasOwn(assignment, 'leaderTitle') ||
      (typeof assignment.leaderTitle === 'string' && assignment.leaderTitle.length <= 120)) &&
    (!Object.hasOwn(assignment, 'weeklyShifts') || (isRecord(assignment.weeklyShifts) &&
      Object.entries(assignment.weeklyShifts).every(([day, shift]) => /^[0-6]$/.test(day) && validDepartmentShift(shift))))) &&
    new Set(assignments.map((assignment) => assignment.departmentId)).size === assignments.length;
}

/** Defines which stored records and preferences can be included in or restored from a DPS backup. */
function isBackupKey(key) {
  return (
    key === 'dps-v2' ||
    key === 'dps-added-seats' ||
    key === 'dps-deleted-seats' ||
    key === 'dps-fontscale' ||
    SAFE_LUNCH_KEY.test(key) ||
    BACKUP_ARRAY_RECORDS.has(key) ||
    BACKUP_OBJECTS.has(key) ||
    BACKUP_LISTS.has(key) ||
    BACKUP_TEXT.has(key) ||
    BACKUP_BOOLEANS.has(key)
  );
}

/**
 * Walks structured imports and rejects prototype-related keys or nesting deeper than 60 levels before
 * callers merge or copy the data.
 */
function checkSafeData(value) {
  const pending = [[value, 0]];
  while (pending.length) {
    const [entry, depth] = pending.pop();
    if (!entry || typeof entry !== 'object') continue;
    if (depth > 60) throw new Error('DPS data is nested too deeply.');
    for (const key of Object.keys(entry)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        throw new Error('DPS data contains an unsupported field.');
      }
      pending.push([entry[key], depth + 1]);
    }
  }
}


/**
 * Requires a real calendar date in YYYY-MM-DD form. Day History imports and date-range repairs use
 * the same check.
 */
function isPlannerDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Accepts HTTPS call links to Dialpad and returns the normalized address for display. */
function dialpadReviewUrl(value) {
  if (typeof value !== 'string' || value.length > CALL_REVIEW_URL_LIMIT || !/^https:\/\//i.test(value)) {
    return null;
  }
  try {
    const url = new URL(value);
    const host = url.hostname;
    if (url.username || url.password || url.port || (host !== 'dialpad.com' && !host.endsWith('.dialpad.com'))) {
      return null;
    }
    return url.href;
  } catch (error) {
    return null;
  }
}

/** Validates the ticket as an identifier so long numbers and leading zeros survive a save. */
function isCallReviewTicket(value) {
  return typeof value === 'string' && value.length <= CALL_REVIEW_TICKET_LIMIT && /^[0-9]+$/.test(value);
}

/** Validates optional Call Reviews fields on private roster records during load and restore. */
function hasValidCallReviews(agent) {
  if (agent.callReviewPriority !== undefined && typeof agent.callReviewPriority !== 'boolean') return false;
  if (agent.callReviews === undefined) return true;
  return (
    Array.isArray(agent.callReviews) &&
    agent.callReviews.every(
      (review) =>
        isRecord(review) &&
        typeof review.id === 'string' &&
        review.id.length > 0 &&
        isPlannerDate(review.date) &&
        Number.isFinite(review.score) &&
        review.score >= 0 &&
        review.score <= 100 &&
        (review.hubspotTicket === undefined || isCallReviewTicket(review.hubspotTicket)) &&
        (review.dialpadUrl === undefined || dialpadReviewUrl(review.dialpadUrl) !== null) &&
        (review.reference === undefined ||
          (typeof review.reference === 'string' && review.reference.length <= CALL_REVIEW_REFERENCE_LIMIT))
    ) &&
    new Set(agent.callReviews.map((review) => review.id)).size === agent.callReviews.length
  );
}

/** Accepts the string and numeric identifiers used by current and older task snapshots. */
function isTaskId(value) {
  return (typeof value === 'string' && value.length > 0) || Number.isFinite(value);
}

/**
 * Checks the Day History export and reconciles its date index with the summary map. The history
 * dialog passes the validated result to the planner for merging.
 */
function validateHistoryImport(value) {
  if (!isRecord(value) || !isRecord(value.summaries)) {
    throw new Error('Choose a JSON file exported from Day History.');
  }
  checkSafeData(value);
  const dates = Object.keys(value.summaries);
  if (!dates.length || !dates.every(isPlannerDate)) {
    throw new Error('Day History must contain at least one saved day with a valid date.');
  }
  const index = value.idx === undefined ? dates : value.idx;
  if (
    !Array.isArray(index) ||
    index.length !== dates.length ||
    new Set(index).size !== index.length ||
    !index.every((date) => isPlannerDate(date) && Object.hasOwn(value.summaries, date))
  ) {
    throw new Error('The Day History date list does not match the saved days.');
  }
  const summaries = {};
  for (const date of dates) summaries[date] = validateHistorySummary(date, value.summaries[date]);
  return { summaries, idx: index };
}

/**
 * Checks one saved summary and its optional task, timer, and schedule snapshot. Converts older text
 * and single-object time blocks to the array shape the schedule view expects.
 */
function validateHistorySummary(date, summary) {
  const error = new Error('Day History has an invalid record for ' + date + '.');
  const tasksAreValid = (items, requireId = false) =>
    Array.isArray(items) &&
    items.every(
      (item) =>
        isRecord(item) &&
        typeof item.text === 'string' &&
        ((!requireId && item.id === undefined) || isTaskId(item.id)) &&
        (item.priority == null || typeof item.priority === 'string') &&
        (item.dueDate == null || isPlannerDate(item.dueDate))
    );
  const validMs = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
  if (
    !isRecord(summary) ||
    (summary.dateKey !== undefined && summary.dateKey !== date) ||
    (summary.dateLabel != null && typeof summary.dateLabel !== 'string') ||
    (summary.savedAt != null &&
      ((typeof summary.savedAt !== 'string' && typeof summary.savedAt !== 'number') ||
        !Number.isFinite(new Date(summary.savedAt).getTime()))) ||
    (summary.autoSaved !== undefined && typeof summary.autoSaved !== 'boolean') ||
    !['completed', 'undone', 'timerTotals', 'snapshot'].some((key) => summary[key] != null)
  )
    throw error;
  for (const field of ['completed', 'undone']) {
    if (summary[field] != null && !tasksAreValid(summary[field])) throw error;
  }
  const timers = summary.timerTotals;
  if (timers != null) {
    if (
      !isRecord(timers) ||
      !['away', 'training', 'watching', 'pulling'].every(
        (key) => timers[key] == null || validMs(timers[key])
      )
    )
      throw error;
    if (
      timers.custom != null &&
      (!isRecord(timers.custom) ||
        !Object.values(timers.custom).every(
          (timer) =>
            isRecord(timer) &&
            validMs(timer.ms) &&
            (timer.label == null || typeof timer.label === 'string') &&
            (timer.color == null || typeof timer.color === 'string')
        ))
    )
      throw error;
  }
  const snapshot = summary.snapshot;
  if (snapshot == null) return summary;
  if (
    !isRecord(snapshot) ||
    !tasksAreValid(snapshot.tasks, true) ||
    (snapshot.done != null && (!Array.isArray(snapshot.done) || !snapshot.done.every(isTaskId))) ||
    (snapshot.deferred != null && (!isRecord(snapshot.deferred)||!Object.values(snapshot.deferred).every(isPlannerDate))) ||
    (snapshot.notes != null && (!Array.isArray(snapshot.notes)||!snapshot.notes.every(isRecord))) ||
    (snapshot.timerLogs != null && (!Array.isArray(snapshot.timerLogs)||!snapshot.timerLogs.every(isRecord))) ||
    (snapshot.dismissed != null && (!Array.isArray(snapshot.dismissed)||!snapshot.dismissed.every(isTaskId))) ||
    (snapshot.timerValues != null && (!isRecord(snapshot.timerValues)||!Object.entries(snapshot.timerValues).every(([key,ms])=>/^[A-Za-z0-9_-]+$/.test(key)&&validMs(ms))))
  )
    throw error;
  if (snapshot.timeBlocks == null) return summary;
  if (!isRecord(snapshot.timeBlocks)) throw error;
  const timeBlocks = {};
  for (const [slot, value] of Object.entries(snapshot.timeBlocks)) {
    const items = Array.isArray(value) ? value : [value];
    timeBlocks[slot] = items
      .filter((item) => item != null)
      .map((item) => {
        // Earlier exports could store the block as plain text or a single object.
        if (typeof item === 'string') return { text: item };
        if (!isRecord(item) || typeof item.text !== 'string') throw error;
        return item;
      });
  }
  return { ...summary, snapshot: { ...snapshot, timeBlocks } };
}


/**
 * Builds the removal preview or applies the confirmed removal plan to a copy of planner state. The
 * Settings repair handler saves a recovery snapshot before using the new state.
 */
function stripUndoneTasks(state, from, to, summaries, planned = null) {
  let next = state;
  let count = 0;
  const removedByDate = new Map();
  for (const [key, tasks] of Object.entries(state)) {
    if (!key.startsWith('tasks-') || !Array.isArray(tasks)) continue;
    const date = key.slice(6);
    if (!isPlannerDate(date) || date < from || date > to) continue;
    const eligibleIds = planned?.get(date);
    if (planned && !eligibleIds) continue;
    const doneKey = 'done-' + date;
    const done = new Set((Array.isArray(state[doneKey]) ? state[doneKey] : []).map(String));
    const removed = new Set();
    const carrySources = new Set();
    const remaining = tasks.filter((task) => {
      if (!task || !isTaskId(task.id) || task.isMainTask) return true;
      const id = String(task.id);
      if (done.has(id) || (eligibleIds && !eligibleIds.has(id))) return true;
      removed.add(id);
      if (isTaskId(task.carrySrcId)) carrySources.add(String(task.carrySrcId));
      return false;
    });
    if (!removed.size) continue;
    if (next === state) next = { ...state };
    next[key] = remaining;
    count += tasks.length - remaining.length;
    removedByDate.set(date, removed);
    const deferredKey = 'deferred-' + date;
    if (isRecord(state[deferredKey])) {
      next[deferredKey] = Object.fromEntries(
        Object.entries(state[deferredKey]).filter(([id]) => !removed.has(id))
      );
    }
    const dismissedKey = 'dismissed-' + date;
    if (Array.isArray(state[dismissedKey])) {
      next[dismissedKey] = state[dismissedKey].filter((id) => !removed.has(String(id)));
    }
    if (carrySources.size) {
      const rejectedKey = 'rejectedCarries-' + date;
      const rejected = Array.isArray(state[rejectedKey]) ? state[rejectedKey] : [];
      next[rejectedKey] = [...new Set([...rejected, ...carrySources])];
    }
    if (Object.hasOwn(summaries, date)) next['historyPinned-' + date] = true;
  }
  return { next, count, removedByDate };
}


/**
 * Checks the planner session shape, supported version, and daily record types. Used by session
 * restore and when a folder bundle or backup contains dps-v2. Returns the validated session.
 */
function validatePlannerSession(value) {
  if (
    !isRecord(value) ||
    (value.version !== undefined && value.version !== 2) ||
    !isRecord(value.sd) ||
    (value.sums !== undefined && (!isRecord(value.sums) || !Object.values(value.sums).every(isRecord))) ||
    (value.summaryIndex !== undefined &&
      (!Array.isArray(value.summaryIndex) ||
        !value.summaryIndex.every((date) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))))
  ) {
    throw new Error('The planner snapshot has an invalid structure.');
  }
  for (const [key, records] of Object.entries(value.sd)) {
    const match = /^(tasks|brain|capture|notes|timerLogs|done|dismissed|rejectedCarries|skippedRoutines|time|deferred)-(\d{4}-\d{2}-\d{2})$/.exec(key);
    if (!match) continue;
    const kind = match[1];
    const invalid = () => { throw new Error('Invalid planner record: ' + key + '.'); };
    if (!isPlannerDate(match[2])) invalid();
    if (['tasks', 'brain', 'capture'].includes(kind)) {
      if (!Array.isArray(records) || !records.every((task) =>
        isRecord(task) && isTaskId(task.id) && typeof task.text === 'string')) invalid();
    } else if (['notes', 'timerLogs'].includes(kind)) {
      if (!Array.isArray(records) || !records.every(isRecord)) invalid();
    } else if (['done', 'dismissed', 'rejectedCarries', 'skippedRoutines'].includes(kind)) {
      if (!Array.isArray(records) || !records.every(isTaskId)) invalid();
    } else if (kind === 'deferred') {
      if (!isRecord(records) || !Object.values(records).every(isPlannerDate)) invalid();
    } else if (kind === 'time') {
      // Keep legacy text/single-object slots, but reject malformed containers or entries.
      if (!isRecord(records) || !Object.values(records).every((slot) =>
        (Array.isArray(slot) ? slot : [slot]).every((item) =>
          item == null || typeof item === 'string' || (isRecord(item) && typeof item.text === 'string')))) invalid();
    }
  }
  checkSafeData(value);
  return value;
}

/**
 * Validates one serialized value against the schema for its storage key. Bundle loading and backup
 * restore preserve the original string after validation.
 */
function validateStoredValue(key, raw) {
  if (typeof raw !== 'string' || raw.length > MAX_IMPORT_BYTES)
    throw new Error('Invalid DPS data for ' + key + '.');
  if (BACKUP_TEXT.has(key)) {
    if (raw.length > 200) throw new Error('Invalid DPS setting for ' + key + '.');
    return raw;
  }
  let value;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    throw new Error('Invalid JSON for ' + key + '.');
  }
  if (key === 'dps-v2') {
    validatePlannerSession(value);
    return raw;
  }
  let valid = false;
  if (BACKUP_ARRAY_RECORDS.has(key)) {
    valid = Array.isArray(value) && value.every(isRecord);
    if (valid && key === 'dps-projects') {
      valid = value.every((project) => isTaskId(project.id) && typeof project.title === 'string' &&
        Array.isArray(project.items) && project.items.every((item) => isRecord(item) && isTaskId(item.id) &&
          (item.type === 'milestone' ? typeof item.title === 'string' &&
            (item.steps == null || (Array.isArray(item.steps) && item.steps.every((step) =>
              isRecord(step) && isTaskId(step.id) && typeof step.text === 'string')))
            : typeof item.text === 'string')));
    }
    if (valid && key === 'dps-meetings') {
      valid = value.every((meeting) => isTaskId(meeting.id) && (meeting.cancelled === true
        ? isTaskId(meeting.routineId) && isPlannerDate(meeting.routineDate)
        : typeof meeting.type === 'string' && Number.isFinite(Date.parse(meeting.timestamp)) &&
          (meeting.topics == null || (Array.isArray(meeting.topics) && meeting.topics.every(isRecord))) &&
          (meeting.notes == null || typeof meeting.notes === 'string')));
    }
    if (valid && key === 'dps-meeting-teams') {
      valid = value.every((team) => isTaskId(team.id) && typeof team.name === 'string' && team.name.trim() &&
        Array.isArray(team.memberIds) && team.memberIds.every(isTaskId) &&
        (!Object.hasOwn(team, 'guestNames') ||
          (Array.isArray(team.guestNames) && team.guestNames.every((name) => typeof name === 'string' && name.trim()))));
    }
    if (valid && ['dps-agents', 'dps-hires', 'dps-alumni'].includes(key)) {
      valid = value.every(
        (agent) =>
          typeof agent.name === 'string' &&
          agent.name.trim() &&
          ['string', 'number'].includes(typeof agent.id) &&
          hasValidCallReviews(agent) &&
          hasValidDepartmentAssignments(agent)
      );
    }
  } else if (key === 'dps-departments') {
    valid = isDepartmentConfig(value);
  } else if (key === 'dps-department-coverage') {
    valid = isRecord(value) && Object.entries(value).every(([id, records]) =>
      isDepartmentId(id) && isRecord(records) && Object.entries(records).every(([recordKey, record]) =>
        (recordKey === 'dps-absences' || SAFE_LUNCH_KEY.test(recordKey)) && isRecord(record)));
  } else if (BACKUP_OBJECTS.has(key) || SAFE_LUNCH_KEY.test(key)) {
    valid = isRecord(value);
  } else if (BACKUP_LISTS.has(key)) {
    valid = Array.isArray(value) && value.every((item) => typeof item === 'string' || isRecord(item));
  } else if (key === 'dps-added-seats') {
    valid =
      Array.isArray(value) &&
      value.every(
        (seat) =>
          Array.isArray(seat) &&
          seat.length >= 3 &&
          typeof seat[0] === 'string' &&
          Number.isFinite(seat[1]) &&
          Number.isFinite(seat[2])
      );
  } else if (key === 'dps-deleted-seats') {
    valid = Array.isArray(value) && value.every((seat) => typeof seat === 'string');
  } else if (key === 'dps-fontscale') {
    valid = Number.isFinite(value) && value >= 0.8 && value <= 1.6;
  } else if (BACKUP_BOOLEANS.has(key)) {
    valid = typeof value === 'boolean';
  }
  if (!valid) throw new Error('Invalid DPS data for ' + key + '.');
  checkSafeData(value);
  return raw;
}

/**
 * Reads and parses a selected JSON file after enforcing the file size limit. Used by folder bundles,
 * backups, and Day History file import.
 */
async function readDpsJson(file) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('DPS JSON files must be 64 MB or smaller.');
  try {
    return JSON.parse(await file.text());
  } catch (error) {
    throw new Error('The DPS file could not be read as JSON.');
  }
}

/**
 * Builds the validated backup record map. Skips retired and device-specific fields, rejects
 * unsupported keys, and checks each value plus the combined size before restore.
 */
function validateBackupItems(items) {
  if (!isRecord(items)) throw new Error('The backup contains an invalid data section.');
  const validated = Object.create(null);
  let length = 0;
  for (const [key, raw] of Object.entries(items)) {
    if (NEVER_BACKUP_KEYS.includes(key)) continue;
    if (!isBackupKey(key)) throw new Error('The backup contains an unsupported DPS field.');
    validated[key] = validateStoredValue(key, raw);
    length += raw.length;
    if (length > MAX_IMPORT_BYTES) throw new Error('DPS JSON files must be 64 MB or smaller.');
  }
  if (!Object.keys(validated).length) throw new Error('The backup contains no restorable DPS records.');
  return validated;
}


/**
 * Owns the active folder handle, the validated in-memory cache, pending bundle writes, and backup
 * files. The store wrapper reads the cache. FolderGate and the status UI manage connection,
 * permission, and conflict states.
 */
const FolderIO = (function () {
  var DEBOUNCE_MS = 1200; // bounded delay from first dirty write, not from the last edit
  var KEEP_DAYS = 30; // Only automatic dated backups are eligible for pruning.
  var RESTORE_JOURNAL = 'dps-restore-journal.json';
  var restoring = false, dailyTimer = null, dailyJob = null, lastDailyCheck = '', dailyRetryAt = 0;
  var restoreWrites = new Map();
  var dirHandle = null;
  var active = false;
  var cache = {}; // folder-backed key -> string value (the live copy)
  var knownMod = {}, knownRaw = {}; // modification time and exact content last read/written
  var dirty = {}; // file base names waiting to be written
  var timer = null,
    flushing = null,
    retryTimer = null,
    suppressUnload = false;
  var st = { state: 'off', folderName: '', lastSavedAt: null, lastBackupAt: null, backupError: '', error: '', pending: 0, conflicts: [] };
  var listeners = [];

  /** Counts bundle files waiting to be saved. Multiple changed keys can share one bundle. */
  function pendingCount() {
    return Object.keys(dirty).length;
  }

  /** Publishes a snapshot of folder state to the status UI and other subscribers. */
  function emit() {
    st.pending = pendingCount();
    var snap = Object.assign({}, st, { saving: Boolean(flushing), restoring: restoring, conflicts: st.conflicts.slice() });
    listeners.slice().forEach(function (fn) {
      try {
        fn(snap);
      } catch (e) {}
    });
  }

  /** Registers a folder status listener and returns the cleanup callback used when the UI unmounts. */
  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (x) {
        return x !== fn;
      });
    };
  }

  /** Returns the folder status and a separate conflict list for the status bar and Settings. */
  function getStatus() {
    return Object.assign({}, st, { pending: pendingCount(), saving: Boolean(flushing), restoring: restoring, conflicts: st.conflicts.slice() });
  }

  /** Formats a two-digit date or time component for backup filenames. */
  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  /** Formats a Date as the local calendar day used for backup filenames and retention. */
  function localDay(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /** Formats a local time for manual backup and pre-restore filenames. */
  function localTime(d) {
    return pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }

  /** Converts a folder or file error into status text for the caller. */
  function errMsg(e) {
    return e && e.message ? e.message : String(e);
  }

  /**
   * Checks whether the browser exposes the folder picker. FolderGate uses this to choose the
   * available startup options.
   */
  function supported() {
    return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
  }
  /**
   * Bounds operations that can stall in browser storage. Callers decide whether to show a recovery
   * option or continue without a remembered handle.
   */
  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        reject(new Error('timeout'));
      }, ms);
      p.then(
        function (v) {
          clearTimeout(t);
          resolve(v);
        },
        function (e) {
          clearTimeout(t);
          reject(e);
        }
      );
    });
  }
  /**
   * Deletes the dedicated IndexedDB database that stores the remembered folder handle. FolderGate
   * uses the result to decide whether it can offer a fresh folder choice.
   */
  function resetHandleDB() {
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) {
        if (!done) {
          done = true;
          resolve(v);
        }
      }
      try {
        var rq = indexedDB.deleteDatabase('dps-folder-handle');
        rq.onsuccess = function () {
          fin(true);
        };
        rq.onerror = function () {
          fin(false);
        };
      } catch (e) {
        fin(false);
      }
      setTimeout(function () {
        fin(false);
      }, 4000);
    });
  }

  // ── remembered folder handle (separate IndexedDB; device-specific, never part of a backup) ──
  /**
   * Opens the IndexedDB database for the browser-specific folder handle. Folder bundles and backup
   * contents are stored on disk.
   */
  function openHandleDB() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('dps-folder-handle', 1);
      req.onupgradeneeded = function () {
        req.result.createObjectStore('h');
      };
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        reject(req.error);
      };
      req.onblocked = function () {
        reject(new Error('blocked'));
      };
    });
  }

  /**
   * Persists the selected handle for later startup checks. Folder activation treats a failure here as
   * a preference issue after the folder has loaded.
   */
  async function saveHandle(h) {
    var db = await openHandleDB();
    await new Promise(function (res, rej) {
      var tx = db.transaction('h', 'readwrite');
      tx.objectStore('h').put(h, 'dir');
      tx.oncomplete = res;
      tx.onerror = function () {
        rej(tx.error);
      };
    });
    db.close();
  }

  /**
   * Returns the remembered handle, null when unavailable, or a timeout marker when startup should
   * offer recovery.
   */
  async function loadSavedHandle() {
    try {
      return await withTimeout(loadSavedHandleRaw(), 6000);
    } catch (e) {
      return e && e.message === 'timeout' ? 'timeout' : null;
    }
  }

  /** Reads the saved directory handle from IndexedDB for the bounded startup lookup. */
  async function loadSavedHandleRaw() {
    try {
      var db = await openHandleDB();
      var h = await new Promise(function (res, rej) {
        var rq = db.transaction('h', 'readonly').objectStore('h').get('dir');
        rq.onsuccess = function () {
          res(rq.result || null);
        };
        rq.onerror = function () {
          rej(rq.error);
        };
      });
      db.close();
      return h;
    } catch (e) {
      return null;
    }
  }

  /**
   * Removes the remembered handle when the user chooses a different folder. FolderIO flushes pending
   * writes before calling it.
   */
  async function clearSavedHandle() {
    try {
      var db = await openHandleDB();
      await new Promise(function (res, rej) {
        var tx = db.transaction('h', 'readwrite');
        tx.objectStore('h').delete('dir');
        tx.oncomplete = res;
        tx.onerror = function () {
          rej(tx.error);
        };
      });
      db.close();
    } catch (e) {}
  }

  /** Checks current read/write permission for a previously selected folder during startup. */
  async function permissionState(h) {
    try {
      if (h && h.queryPermission) return await h.queryPermission({ mode: 'readwrite' });
      return 'granted';
    } catch (e) {
      return 'prompt';
    }
  }

  /**
   * Requests read/write permission after the user chooses to reconnect. The folder gate and save
   * status bar use the result.
   */
  async function requestPermission(h) {
    try {
      if (h && h.requestPermission) return await h.requestPermission({ mode: 'readwrite' });
      return 'granted';
    } catch (e) {
      return 'denied';
    }
  }

  /** Opens the browser directory picker for a user-initiated read/write folder selection. */
  async function pickFolder() {
    return window.showDirectoryPicker({ id: 'dps-data', mode: 'readwrite' });
  }

  // ── data files: data/<base>.json = { schema, file, appVersion, savedAt, items: { storageKey: "exact string" } } ──
  /** Returns the connected folder’s data subdirectory. Load and write paths can request creation. */
  async function dataDirHandle(create) {
    return dirHandle.getDirectoryHandle('data', { create: !!create });
  }
  // Serialize writers in tabs of the same browser origin. Timestamp checks still protect against
  // outside changes; different devices/browser profiles cannot share Web Locks.
  function withWriterLock(fn) {
    if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request)
      return navigator.locks.request('dps-private-folder-writer', { mode: 'exclusive' }, fn);
    return Promise.resolve().then(fn);
  }
  async function optionalFile(dir, name) {
    try { return await (await dir.getFileHandle(name)).getFile(); }
    catch (error) { if (error?.name === 'NotFoundError') return null; throw error; }
  }
  async function verifiedText(dir, name, text) {
    if (new Blob([text]).size > MAX_IMPORT_BYTES) throw new Error('DPS backup/journal exceeds 64 MB.');
    await writeDataFile(dir, name, text);
    const file = await optionalFile(dir, name);
    if (!file || await file.text() !== text) throw new Error('Read-back verification failed for ' + name + '.');
    return file.lastModified;
  }
  function canonicalItems(items) {
    return JSON.stringify(Object.keys(items).sort().map(key => [key, items[key]]));
  }
  async function fingerprintText(text) {
    if (typeof crypto === 'undefined' || !crypto.subtle) throw new Error('Secure checksum support is required for restore and attachments.');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
      byte => byte.toString(16).padStart(2, '0')).join('');
  }
  function groupedItems(map, base) {
    return Object.fromEntries(Object.entries(map).filter(([key]) => isFolderKey(key) && folderFileFor(key) === base));
  }
  async function journalFile(dir) {
    return optionalFile(dir, RESTORE_JOURNAL);
  }
  async function requireNoJournal(dir) {
    if (await journalFile(dir)) throw new Error('An interrupted restore needs recovery. Reopen DPS to recover the verified safety copy before editing.');
  }

  /**
   * Enumerates matching files in a folder. Bundle discovery and backup retention supply their own
   * filename patterns.
   */
  async function listNames(dir, re) {
    var names = [],
      it = dir.values();
    while (true) {
      var n = await it.next();
      if (n.done) break;
      if (n.value.kind === 'file' && re.test(n.value.name)) names.push(n.value.name);
    }
    return names;
  }

  /**
   * Recognizes the supported JSON bundle filenames. Folder inspection and loading use the same file
   * list.
   */
  function isDataBundleName(name) {
    return name === 'dps-lunch.json' || FOLDER_KEYS.some((key) => name === key + '.json');
  }

  /**
   * Validates a bundle header, checks that each key belongs in that file, and returns the validated
   * records and modification time. Loading and legacy-copy verification use this reader.
   */
  async function readBundle(dir, name) {
    const file = await (await dir.getFileHandle(name)).getFile();
    if (file.size > MAX_IMPORT_BYTES) throw new Error('DPS JSON files must be 64 MB or smaller.');
    const raw = await file.text();
    let bundle;
    try { bundle = JSON.parse(raw); } catch (error) { throw new Error('The DPS bundle could not be read as JSON.'); }
    const base = name.slice(0, -5);
    if (
      !isDataBundleName(name) ||
      !isRecord(bundle) ||
      bundle.schema !== 1 ||
      bundle.file !== base ||
      !isRecord(bundle.items)
    ) {
      throw new Error('A DPS data file has an invalid header. No records were applied.');
    }
    const items = Object.create(null);
    for (const [key, raw] of Object.entries(bundle.items)) {
      if (!isFolderKey(key) || folderFileFor(key) !== base) {
        throw new Error('A DPS data file contains records for another file. No records were applied.');
      }
      items[key] = validateStoredValue(key, raw);
    }
    return { items, mod: file.lastModified, raw };
  }

  /** Derives a private filename from a stable department ID, including the original Tech Support PNG. */
  function seatingFilename(departmentId, base, extension) {
    if (!isDepartmentId(departmentId)) throw new Error('Choose a valid department.');
    const suffix = departmentId === TECH_SUPPORT_ID ? '' : '-' + departmentId;
    return base + suffix + '.' + extension;
  }

  /** Reads a local seating file from the private folder, or from memory in the sample preview. */
  async function readSeatingFile(filename) {
    if (sampleSession) return sampleSession.get(filename) || null;
    if (!active) throw new Error('Connect your private data folder to load seating files.');
    try {
      const dir = await dataDirHandle(false);
      return await (await dir.getFileHandle(filename)).getFile();
    } catch (error) {
      if (error.name === 'NotFoundError') return null;
      throw new Error('DPS could not read this seating file. Check folder permissions.');
    }
  }

  /** Returns a PNG data URL for the active seating chart, or null when no image exists. */
  async function readFloorPlan(departmentId = TECH_SUPPORT_ID) {
    const file = await readSeatingFile(seatingFilename(departmentId, 'floorplan', 'png'));
    return file ? floorPlanDataURL(file) : null;
  }

  async function floorPlanDataURL(file) {
    if (file.size < 24 || file.size > MAX_FLOOR_PLAN_BYTES)
      throw new Error('Use a valid PNG floor plan up to 10 MB.');
    const header = new Uint8Array(await file.slice(0, 24).arrayBuffer());
    const png = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];
    const dimensions = new DataView(header.buffer);
    const width = dimensions.getUint32(16);
    const height = dimensions.getUint32(20);
    if (
      !png.every((byte, index) => byte === header[index]) ||
      !width ||
      !height ||
      width * height > 25000000
    ) {
      throw new Error('Use a valid PNG floor plan with no more than 25 million pixels.');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('DPS could not read the private floor plan.'));
      reader.readAsDataURL(new Blob([file], { type: 'image/png' }));
    });
  }

  /** Imports a verified raster image into the active private folder for this department. */
  async function saveFloorPlan(departmentId, file) {
    const filename = seatingFilename(departmentId, 'floorplan', 'png');
    const sample = sampleSession;
    if (!sample && !active) throw new Error('Connect your private data folder to add a floor plan.');
    const directory = sample ? null : await dataDirHandle(true);
    const image = await floorPlanDataURL(file);
    const preview = new Image();
    preview.src = image;
    try {
      await preview.decode();
    } catch (error) {
      throw new Error('DPS could not open this PNG. Choose a different image.');
    }
    if (sample) sample.set(filename, file);
    else await withWriterLock(async () => { await requireNoJournal(directory); await writeDataFile(directory, filename, file); });
    return image;
  }

  async function validateSeatingReference(file) {
    if (file.size < 8 || file.size > MAX_IMPORT_BYTES ||
        !/^%PDF-[12]\.\d$/.test(await file.slice(0, 8).text())) {
      throw new Error('Choose a PDF file up to 64 MB.');
    }
    return file;
  }

  /** Loads the optional original PDF for download from the department's Seating view. */
  async function readSeatingReference(departmentId) {
    const file = await readSeatingFile(seatingFilename(departmentId, 'seating-reference', 'pdf'));
    return file ? validateSeatingReference(file) : null;
  }

  /** Stores the original reference document as a private file alongside the optional PNG. */
  async function saveSeatingReference(departmentId, file) {
    const filename = seatingFilename(departmentId, 'seating-reference', 'pdf');
    const sample = sampleSession;
    if (!sample && !active) throw new Error('Connect your private data folder to add a PDF reference.');
    const directory = sample ? null : await dataDirHandle(true);
    await validateSeatingReference(file);
    if (sample) sample.set(filename, file);
    else await withWriterLock(async () => { await requireNoJournal(directory); await writeDataFile(directory, filename, file); });
    return file;
  }

  /**
   * Writes a file through the browser’s writable handle, aborts the write on failure, and
   * returns the saved file’s modification time for conflict tracking.
   */
  async function writeDataFile(dir, name, data) {
    var fh = await dir.getFileHandle(name, { create: true });
    var w = await fh.createWritable(); // written to a temp copy; the real file is replaced only on close()
    try {
      await w.write(data);
      await w.close();
    } catch (e) {
      try {
        await w.abort();
      } catch (e2) {}
      throw e;
    }
    var f = await fh.getFile();
    return f.lastModified;
  }

  /**
   * Serializes the schema, filename stem, release version, timestamp, and record strings used by
   * folder data files.
   */
  function bundleText(base, items) {
    return JSON.stringify({
      schema: 1,
      file: base,
      appVersion: typeof DPS_VERSION !== 'undefined' ? DPS_VERSION : '',
      savedAt: new Date().toISOString(),
      items: items,
    });
  }

  /** Collects the current cached records for one bundle so the save loop writes the complete file. */
  function itemsFor(base) {
    var out = {};
    Object.keys(cache).forEach(function (k) {
      if (folderFileFor(k) === base) out[k] = cache[k];
    });
    return out;
  }

  /**
   * Loads and validates every recognized data bundle before replacing the active cache. Also records
   * each file’s modification time for later stale-write checks.
   */
  async function loadAll() {
    var dir = await dataDirHandle(true);
    var names = (await listNames(dir, /\.json$/)).filter(isDataBundleName);
    var next = {}, mods = {}, rawFiles = {};
    for (var i = 0; i < names.length; i++) {
      var b = await readBundle(dir, names[i]);
      Object.keys(b.items).forEach(function (k) {
        next[k] = String(b.items[k]);
      });
      mods[names[i].replace(/\.json$/, '')] = b.mod;
      rawFiles[names[i].replace(/\.json$/, '')] = b.raw;
    }
    cache = next;
    knownMod = mods;
    knownRaw = rawFiles;
    dirty = {};
    return names.length;
  }

  // ── folder inspection / first-connect helpers ──
  /**
   * Counts recognized bundles and backups for the folder gate. The counts guide the existing-data,
   * migration, restore, and start-fresh choices.
   */
  async function inspectFolder(h) {
    var out = { hasData: false, fileCount: 0, backupCount: 0 };
    try {
      var d = await h.getDirectoryHandle('data');
      var names = (await listNames(d, /\.json$/)).filter(isDataBundleName);
      out.fileCount = names.length;
      out.hasData = names.length > 0;
    } catch (e) {
      if (!e || e.name !== 'NotFoundError') throw e;
    }
    try {
      var b = await h.getDirectoryHandle('backups');
      out.backupCount = (await listNames(b, /^dps-(backup|prerestore)-.*\.json$/)).length;
    } catch (e) {
      if (!e || e.name !== 'NotFoundError') throw e;
    }
    return out;
  }

  /**
   * Lists private records left in browser storage by earlier releases. The folder gate uses the list
   * to offer migration.
   */
  function browserFolderKeys() {
    return baseKeys().filter(function (k) {
      return isFolderKey(k) && _baseStore.getItem(k) != null;
    });
  }
  /**
   * Copies legacy browser records into their folder bundles and verifies each saved value by reading
   * it back. The browser copy is retained for separate verification and removal.
   */
  async function migrateFromBrowser(h) {
    return withWriterLock(() => migrateFromBrowserUnlocked(h));
  }
  async function migrateFromBrowserUnlocked(h) {
    var keys = browserFolderKeys();
    if (!keys.length) return { keys: 0, files: 0 };
    var groups = {};
    keys.forEach(function (k) {
      var b = folderFileFor(k);
      if (!groups[b]) groups[b] = {};
      groups[b][k] = validateStoredValue(k, String(_baseStore.getItem(k)));
    });
    var dir = await h.getDirectoryHandle('data', { create: true });
    await requireNoJournal(dir);
    var bases = Object.keys(groups), i;
    // A retry can reuse identical bundles; never overwrite another folder's data.
    for (i = 0; i < bases.length; i++) {
      const base = bases[i];
      const existing = await optionalFile(dir, base + '.json');
      if (existing && canonicalItems((await readBundle(dir, base + '.json')).items) !== canonicalItems(groups[base]))
        throw new Error('Migration paused: ' + base + ' already contains different records. Browser data was kept.');
    }
    for (i = 0; i < bases.length; i++)
      await verifiedText(dir, bases[i] + '.json', bundleText(bases[i], groups[bases[i]]));
    var bad = [];
    for (i = 0; i < bases.length; i++) {
      var back = await readBundle(dir, bases[i] + '.json');
      Object.keys(groups[bases[i]]).forEach(function (k) {
        if (back.items[k] !== groups[bases[i]][k]) bad.push(k);
      });
    }
    if (bad.length)
      throw new Error('Verification failed for: ' + bad.join(', ') + '. The browser data was not touched.');
    return { keys: keys.length, files: bases.length };
  }

  /**
   * Loads a folder before enabling the store’s private-record access and background saves. Remembers
   * the folder handle for later sessions when browser storage allows it.
   */
  async function activate(h, seedFromBrowser = true) {
    dirHandle = h;
    st.folderName = h.name || 'data folder';
    active = false;
    await withWriterLock(async function () {
      const dir = await dataDirHandle(true);
      await recoverInterruptedRestore(dir);
      await loadAll();
      // Seed only genuinely absent bundles. An empty bundle is a deliberate removal, not a missing
      // migration. Keep the browser copy unchanged until separately verified and removed.
      const seeds = {};
      for (const key of SEED_FROM_BROWSER_KEYS) {
        if (Object.hasOwn(knownMod, folderFileFor(key))) continue;
        const raw = seedFromBrowser ? _baseStore.getItem(key) : null;
        if (raw !== null) seeds[key] = validateStoredValue(key, raw);
        else if (!seedFromBrowser) seeds[key] = null; // explicit fresh/replace: record absence
      }
      for (const [key, raw] of Object.entries(seeds)) {
        const base = folderFileFor(key);
        if (await staleCheck(dir, base)) throw new Error('The folder changed during migration. Reopen and try again.');
        const text = bundleText(base, raw === null ? {} : { [key]: raw });
        knownMod[base] = await verifiedText(dir, base + '.json', text);
        knownRaw[base] = text;
        if (raw !== null) cache[key] = raw;
      }
    });
    active = true;
    st.state = 'ok';
    st.error = '';
    st.conflicts = [];
    emit();
    try {
      await withTimeout(saveHandle(h), 4000);
    } catch (e) {}
    return true;
  }

  // ── reads / writes used by the store wrapper ──
  /**
   * Reads the cached string for a private record key. Called by the store wrapper after folder
   * activation.
   */
  function get(k) {
    return Object.prototype.hasOwnProperty.call(cache, k) ? cache[k] : null;
  }

  /**
   * Updates a private record in the cache and queues its bundle for saving. The store routes sample
   * and preference writes separately.
   */
  function set(k, v) {
    if (!active) {
      try {
        console.warn('[DPS] write to "' + k + '" ignored: no data folder connected');
      } catch (e) {}
      return;
    }
    var s = String(v);
    if (restoring) { if (cache[k] !== s) restoreWrites.set(k, s); return; }
    if (cache[k] === s) return; // unchanged: no write
    cache[k] = s;
    dirty[folderFileFor(k)] = true;
    emit();
    schedule();
  }

  /**
   * Removes a private key from the cache and queues its bundle so the deletion reaches disk on the
   * next successful save.
   */
  function remove(k) {
    if (!active || !Object.prototype.hasOwnProperty.call(cache, k)) return;
    if (restoring) { restoreWrites.set(k, null); return; }
    delete cache[k];
    dirty[folderFileFor(k)] = true;
    emit();
    schedule();
  }

  /** Coalesces changes for a bounded window; continuous edits cannot postpone the first write. */
  function schedule() {
    if (!active || timer !== null || flushing || restoring || st.state === 'recovery') return;
    if (st.state === 'conflict' || st.state === 'needs-permission') return;
    timer = setTimeout(function () {
      timer = null;
      flushNow();
    }, DEBOUNCE_MS);
  }
  /**
   * Checks whether a data file appeared, disappeared, or changed since FolderIO last saw it. A
   * positive result pauses writes for conflict resolution.
   */
  async function staleCheck(dir, base) {
    var exists = true,
      f = null;
    try {
      var fh = await dir.getFileHandle(base + '.json');
      f = await fh.getFile();
    } catch (e) {
      if (e && e.name === 'NotFoundError') exists = false;
      else throw e;
    }
    var known = knownMod[base];
    if (known === undefined) return exists;
    if (!exists) return true;
    if (f.lastModified !== known) return true;
    return await f.text() !== knownRaw[base];
  }

  /**
   * Writes pending bundles after checking each file for outside changes. Stops on conflict or error
   * and leaves the affected work pending.
   */
  function runFlush() { return withWriterLock(runFlushUnlocked); }
  async function runFlushUnlocked() {
    if (st.state === 'conflict' || st.state === 'needs-permission' || st.state === 'recovery' || restoring) return false;
    var dir = await dataDirHandle(true);
    if (await journalFile(dir)) {
      st.state = 'recovery';
      st.error = 'An interrupted restore needs recovery. Reopen DPS before making more changes.';
      emit();
      return false;
    }
    var guard = 0;
    while (pendingCount() && guard++ < 100) {
      var bases = Object.keys(dirty);
      for (var i = 0; i < bases.length; i++) {
        var base = bases[i];
        delete dirty[base]; // anything changed while writing re-marks it dirty
        try {
          if (await staleCheck(dir, base)) {
            dirty[base] = true;
            if (st.conflicts.indexOf(base) === -1) st.conflicts.push(base);
            st.state = 'conflict';
            emit();
            return false;
          }
          const text = bundleText(base, itemsFor(base));
          knownMod[base] = await writeDataFile(dir, base + '.json', text);
          knownRaw[base] = text;
        } catch (e) {
          dirty[base] = true;
          throw e;
        }
      }
    }
    st.state = 'ok';
    st.error = '';
    if (guard > 0 && !pendingCount()) st.lastSavedAt = new Date();
    return pendingCount() === 0;
  }

  /**
   * Records a save failure for the status bar. Permission errors wait for reconnect; other errors
   * schedule another attempt.
   */
  function handleFlushError(e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) {
      st.state = 'needs-permission';
      st.error = 'Access to the data folder was paused by the browser.';
    } else {
      st.state = 'error';
      st.error = errMsg(e);
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(function () {
        retryTimer = null;
        if (st.state === 'error') flushNow();
      }, 5000);
    }
    emit();
    return false;
  }

  /**
   * Cancels the save timer and starts or joins the current flush. Used by background saves, explicit
   * saves, and restore or folder-change workflows.
   */
  function flushNow() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (!active || restoring || st.state === 'recovery') return Promise.resolve(false);
    if (!flushing) {
      flushing = runFlush()
        .catch(handleFlushError)
        .then(function (r) {
          flushing = null;
          emit();
          if (pendingCount() && st.state === 'ok') schedule();
          return r;
        });
      emit(); // an in-flight write is not the same as a durable save
    }
    return flushing;
  }
  /**
   * Flushes pending edits and reloads the app after successful saves. Preserves the page and shows an
   * error while saves remain pending.
   */
  async function reloadNow() {
    await flushNow();
    if (flushing) await flushing;
    if (st.state !== 'ok' || pendingCount() > 0) {
      alert(
        'Some changes could not be saved to the data folder yet, so the page was NOT reloaded (nothing was lost). See the folder status at the bottom-left, fix it, and try again.'
      );
      return false;
    }
    suppressUnload = true;
    window.location.reload();
    return true;
  }

  /**
   * Handles the status bar’s explicit choice between reloading the folder and overwriting the changed
   * files. Overwrite refreshes the file timestamps before retrying pending saves.
   */
  async function resolveConflict(choice) {
    try {
      if (flushing) await flushing;
      if (restoring) return false;
      if (choice === 'reload') {
        // The checkpoint captures all pending bundles, not just conflicting ones.
        const name = await writeBackup('prerestore');
        alert('Unsaved edits were preserved in backups/' + name + '. Reopening the folder.');
        dirty = {};
        suppressUnload = true;
        window.location.reload();
        return true;
      }
      return await withWriterLock(async function () {
        const dir = await dataDirHandle(true);
        await requireNoJournal(dir);
        const onDisk = buildSnapshot();
        for (const key of Object.keys(onDisk.data)) if (isFolderKey(key)) delete onDisk.data[key];
        const baseMods = {}, baseRaw = {};
        for (const name of (await listNames(dir, /\.json$/)).filter(isDataBundleName)) {
          const bundle = await readBundle(dir, name);
          Object.assign(onDisk.data, bundle.items);
          baseMods[name.slice(0, -5)] = bundle.mod;
          baseRaw[name.slice(0, -5)] = bundle.raw;
        }
        // Existing folder data receives its own verified checkpoint before an explicit overwrite.
        if (Object.keys(onDisk.data).length) validateBackupItems(onDisk.data);
        await writeSnapshotRecord(backupName('prerestore'), onDisk);
        for (const base of st.conflicts) {
          if (Object.hasOwn(baseMods, base)) { knownMod[base] = baseMods[base]; knownRaw[base] = baseRaw[base]; }
          else { delete knownMod[base]; delete knownRaw[base]; }
        }
        st.conflicts = [];
        st.state = 'ok';
        emit();
        const ok = await runFlushUnlocked();
        emit();
        return ok;
      });
    } catch (error) {
      alert('Conflict resolution stopped. Pending edits were retained: ' + errMsg(error));
      return false;
    }
  }

  /**
   * Requests folder permission again and retries writes that were paused while permission was
   * unavailable.
   */
  async function reconnect() {
    var p = await requestPermission(dirHandle);
    if (p !== 'granted') return false;
    st.state = 'ok';
    st.error = '';
    emit();
    return flushNow();
  }

  // ── backups (folder/backups/) ──
  /**
   * Creates a full-backup-2 object from the active folder cache and allowed browser preferences.
   * FolderIO writes this snapshot for daily, manual, and pre-restore copies.
   */
  function buildSnapshot() {
    var data = {};
    Object.keys(cache).forEach(function (k) {
      data[k] = cache[k];
    });
    baseKeys().forEach(function (k) {
      if (isBackupKey(k) && !isFolderKey(k) && !NEVER_BACKUP_KEYS.includes(k)) {
        var v = _baseStore.getItem(k);
        if (v != null) data[k] = v;
      }
    });
    return {
      version: 'full-backup-2',
      exportedAt: new Date().toISOString(),
      appVersion: typeof DPS_VERSION !== 'undefined' ? DPS_VERSION : '',
      data: data,
    };
  }

  /** Opens or creates the backups directory for the supplied folder or the active folder. */
  async function backupsDir(h) {
    return (h || dirHandle).getDirectoryHandle('backups', { create: true });
  }

  /**
   * Applies rolling retention to recognized dated backup and pre-restore files. Called after a
   * successful backup write.
   */
  async function pruneBackups(dir) {
    var cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - KEEP_DAYS);
    var cutDay = localDay(cutoff),
      names = await listNames(dir, /^dps-backup-\d{4}-\d{2}-\d{2}\.json$/),
      del = [];
    names.forEach(function (n) {
      var m = /^dps-backup-(\d{4}-\d{2}-\d{2})\.json$/.exec(n);
      if (m && m[1] < cutDay) del.push(n);
    });
    for (var i = 0; i < del.length; i++) {
      try {
        await dir.removeEntry(del[i]);
      } catch (e) {}
    }
  }
  /**
   * Writes a daily, manual, or pre-restore snapshot and returns its filename. The repair workflow can
   * supply the exact planner snapshot it is about to change.
   */
  function backupName(kind, now = new Date()) {
    if (kind === 'auto') return 'dps-backup-' + localDay(now) + '.json';
    const prefix = kind === 'prerestore' ? 'dps-prerestore-' : 'dps-backup-';
    return prefix + localDay(now) + '-' + localTime(now) + '-' + now.getMilliseconds().toString().padStart(3, '0') + '-' + Math.random().toString(36).slice(2, 9) + '.json';
  }
  async function writeSnapshotRecord(name, backup) {
    const dir = await backupsDir();
    await verifiedText(dir, name, JSON.stringify(backup));
    return name;
  }
  async function writeBackup(kind, plannerSnapshot) {
    if (!active) throw new Error('No data folder is connected.');
    if (restoring) throw new Error('Wait for the restore to finish.');
    return withWriterLock(async function () {
      const name = backupName(kind);
      const backup = buildSnapshot();
      if (plannerSnapshot !== undefined) backup.data['dps-v2'] = plannerSnapshot;
      if (Object.keys(backup.data).length) validateBackupItems(backup.data);
      await writeSnapshotRecord(name, backup);
      // Never prune manual, pre-restore or attachment backups.
      if (kind === 'auto') { try { await pruneBackups(await backupsDir()); } catch (error) {} }
      return name;
    });
  }

  function scheduleDailyCheck() {
    if (dailyTimer !== null || !active) return;
    dailyTimer = setTimeout(function () {
      dailyTimer = null;
      autoDailyBackup();
    }, 60000);
  }
  async function autoDailyBackup() {
    scheduleDailyCheck();
    if (!active || restoring || !Object.keys(cache).length) return null;
    const day = localDay(new Date());
    if (lastDailyCheck === day || Date.now() < dailyRetryAt) return null;
    if (dailyJob) return dailyJob;
    dailyJob = (async function () {
      try {
        if (!(await flushNow()) || st.state !== 'ok' || pendingCount()) throw new Error('Current folder changes are not yet saved.');
        const name = await withWriterLock(async function () {
          const dir = await backupsDir();
          await requireNoJournal(await dataDirHandle(true));
          const filename = 'dps-backup-' + day + '.json';
          const existing = await optionalFile(dir, filename);
          if (existing) {
            const backup = await readDpsJson(existing);
            if (!normalizeBackup(backup)) throw new Error('Today’s existing automatic backup is invalid.');
            st.lastBackupAt = new Date(existing.lastModified);
            return null;
          }
          const backup = buildSnapshot();
          // Verify it can be restored before writing it.
          normalizeBackup(backup);
          await writeSnapshotRecord(filename, backup);
          st.lastBackupAt = new Date();
          try { await pruneBackups(dir); } catch (error) {}
          return filename;
        });
        lastDailyCheck = day;
        dailyRetryAt = 0;
        st.backupError = '';
        emit();
        return name;
      } catch (error) {
        st.backupError = errMsg(error);
        dailyRetryAt = Date.now() + 5 * 60000;
        emit();
        return null;
      } finally { dailyJob = null; }
    })();
    return dailyJob;
  }

  /**
   * Returns saved backup metadata, newest first. The folder gate and restore dialog use it to display
   * available recovery copies.
   */
  async function listBackups(h) {
    var dir;
    try {
      dir = await (h || dirHandle).getDirectoryHandle('backups');
    } catch (e) {
      return [];
    }
    var names = await listNames(dir, /^dps-(backup|prerestore)-.*\.json$/),
      out = [];
    for (var i = 0; i < names.length; i++) {
      var f = await (await dir.getFileHandle(names[i])).getFile();
      out.push({
        name: names[i],
        size: f.size,
        modified: f.lastModified,
        kind:
          names[i].indexOf('prerestore') !== -1
            ? 'Safety copy (before a restore)'
            : /^dps-backup-\d{4}-\d{2}-\d{2}\.json$/.test(names[i])
              ? 'Daily (records only; automatic)'
              : 'Manual (protected records)',
      });
    }
    out.sort(function (a, b) {
      return b.modified - a.modified;
    });
    return out;
  }

  /**
   * Checks the requested backup filename and reads its JSON from the backups directory. Restore
   * normalizes and validates the content separately.
   */
  async function readBackup(name) {
    if (!/^dps-(?:backup|prerestore)-[^\\/]+\.json$/.test(name))
      throw new Error('Choose a DPS backup file.');
    const dir = await backupsDir();
    return readDpsJson(await (await dir.getFileHandle(name)).getFile());
  }

  /**
   * Recognizes the current nested backup format and the older flat format. Returns a validated record
   * map or null for an unsupported format.
   */
  function normalizeBackup(obj) {
    if (!isRecord(obj)) return null;
    if (obj.version === 'full-backup-2') return validateBackupItems(obj.data);
    if (obj.version !== 'full-backup-1') return null;
    const { version, exportedAt, appVersion, ...items } = obj;
    return validateBackupItems(items);
  }

  /**
   * Validates the incoming records and makes a pre-restore copy for a populated folder. Saves
   * supplied folder keys first, then applies supplied browser preferences after the folder flush
   * succeeds.
   */
  // A durable safety checkpoint and a write-ahead journal make restore recoverable after reload
  // or interruption. The journal is removed only after all target bundles and preferences verify.
  // Every touched bundle must still be either the old or intended new value before rollback.
  async function currentBundleFingerprint(dir, base, allowEmpty) {
    const file = await optionalFile(dir, base + '.json');
    if (!file) return null;
    if (allowEmpty && file.size === 0) return null;
    const bundle = await readBundle(dir, base + '.json');
    return fingerprintText(canonicalItems(bundle.items));
  }
  async function recoverInterruptedRestore(dir) {
    const file = await journalFile(dir);
    if (!file) return false;
    const journal = await readDpsJson(file);
    checkSafeData(journal);
    const isHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
    if (!isRecord(journal) || journal.schema !== 1 || !/^dps-prerestore-[^\\/]+\.json$/.test(journal.backup) ||
      !Array.isArray(journal.changes) || !Array.isArray(journal.preferences) ||
      !journal.changes.every(change => isRecord(change) && typeof change.base === 'string' &&
        isDataBundleName(change.base + '.json') && (change.before === null || isHash(change.before)) && isHash(change.after)) ||
      new Set(journal.changes.map(change => change.base)).size !== journal.changes.length ||
      !journal.preferences.every(pref => isRecord(pref) && !isFolderKey(pref.key) && isBackupKey(pref.key) &&
        !NEVER_BACKUP_KEYS.includes(pref.key) && (pref.before === null || isHash(pref.before)) && isHash(pref.after)))
      throw new Error('Restore journal is invalid. Keep the entire folder and contact support before making changes.');
    const prior = await readBackup(journal.backup);
    if (!isRecord(prior) || prior.version !== 'full-backup-2' || !isRecord(prior.data))
      throw new Error('The restore safety checkpoint is invalid.');
    const previous = Object.keys(prior.data).length ? validateBackupItems(prior.data) : {};
    // Verify all inputs and detect unexpected/newer edits before any rollback writes.
    for (const change of journal.changes) {
      const old = groupedItems(previous, change.base);
      if (change.before !== null && await fingerprintText(canonicalItems(old)) !== change.before)
        throw new Error('The restore safety checkpoint no longer matches its journal.');
      if (change.before === null && Object.keys(old).length) throw new Error('Invalid restore safety checkpoint.');
      const current = await currentBundleFingerprint(dir, change.base, change.before === null);
      if (current !== change.before && current !== change.after)
        throw new Error('Restore recovery paused: ' + change.base + ' was changed outside this transaction. Keep the journal and safety checkpoint ' + journal.backup + '.');
    }
    for (const pref of journal.preferences) {
      const before = Object.hasOwn(previous, pref.key) ? await fingerprintText(previous[pref.key]) : null;
      if (before !== pref.before) throw new Error('Invalid preference safety checkpoint.');
      const value = _baseStore.getItem(pref.key);
      const current = value === null ? null : await fingerprintText(value);
      if (current !== pref.before && current !== pref.after)
        throw new Error('Restore recovery paused: a browser preference changed outside this transaction.');
    }
    for (const change of journal.changes) {
      const filename = change.base + '.json';
      if (change.before === null) {
        if (await optionalFile(dir, filename)) await dir.removeEntry(filename);
      } else {
        const items = groupedItems(previous, change.base);
        if (await currentBundleFingerprint(dir, change.base, false) !== change.before)
          await verifiedText(dir, filename, bundleText(change.base, items));
      }
      if (await currentBundleFingerprint(dir, change.base, false) !== change.before)
        throw new Error('Could not verify restore rollback for ' + change.base + '.');
    }
    for (const pref of journal.preferences) {
      if (Object.hasOwn(previous, pref.key)) _baseStore.setItem(pref.key, previous[pref.key]);
      else _baseStore.removeItem(pref.key);
      if (_baseStore.getItem(pref.key) !== (previous[pref.key] ?? null)) throw new Error('Could not verify restored preference.');
    }
    await dir.removeEntry(RESTORE_JOURNAL);
    if (await journalFile(dir)) throw new Error('Could not finish restore recovery.');
    return true;
  }

  async function applySnapshot(input, mode = 'merge') {
    const map = validateBackupItems(input);
    if (!active || restoring) throw new Error('Connect the private data folder and wait for other restores.');
    if (mode !== 'merge' && mode !== 'replace') throw new Error('Choose Merge or Replace.');
    if (!(await flushNow()) || st.state !== 'ok' || pendingCount())
      throw new Error('Save outstanding changes and resolve folder conflicts before restoring.');
    restoring = true;
    restoreWrites.clear();
    emit();
    let recoveryRequired = false;
    try {
      await withWriterLock(async function () {
        const dir = await dataDirHandle(true);
        await requireNoJournal(dir);
        const previous = buildSnapshot();
        if (Object.keys(previous.data).length) validateBackupItems(previous.data);
        const next = mode === 'replace' ? {} : { ...cache };
        for (const [key, value] of Object.entries(map)) if (isFolderKey(key)) next[key] = value;
        const diskBases = (await listNames(dir, /\.json$/)).filter(isDataBundleName).map(name => name.slice(0, -5));
        if (diskBases.some(base => !Object.hasOwn(knownMod, base))) throw new Error('A new folder collection appeared before restore. Reopen DPS first.');
        const bases = new Set([...Object.keys(knownMod), ...Object.keys(next).map(folderFileFor),
          ...(mode === 'replace' ? SEED_FROM_BROWSER_KEYS.map(folderFileFor) : [])]);
        const changes = [];
        for (const base of bases) {
          if (await staleCheck(dir, base)) throw new Error('Folder changed before restore: ' + base + '. Reopen or resolve the conflict first.');
          const beforeItems = groupedItems(cache, base), afterItems = groupedItems(next, base);
          const before = Object.hasOwn(knownMod, base) ? await fingerprintText(canonicalItems(beforeItems)) : null;
          const after = await fingerprintText(canonicalItems(afterItems));
          if (before !== after) changes.push({ base, before, after });
        }
        const preferences = [];
        for (const [key, value] of Object.entries(map)) {
          if (isFolderKey(key)) continue;
          const old = _baseStore.getItem(key);
          if (old !== value) preferences.push({ key, before: old === null ? null : await fingerprintText(old), after: await fingerprintText(value) });
        }
        const backup = backupName('prerestore');
        await writeSnapshotRecord(backup, previous);
        const journal = { schema: 1, backup, changes, preferences };
        let journalReady = false;
        try {
          await verifiedText(dir, RESTORE_JOURNAL, JSON.stringify(journal));
          journalReady = true;
          for (const change of changes) {
            if (await staleCheck(dir, change.base)) throw new Error('Folder changed during restore: ' + change.base);
            const items = groupedItems(next, change.base);
            await verifiedText(dir, change.base + '.json', bundleText(change.base, items));
            if (await currentBundleFingerprint(dir, change.base, false) !== change.after)
              throw new Error('Restore verification failed: ' + change.base);
          }
          for (const pref of preferences) {
            const old = _baseStore.getItem(pref.key);
            if ((old === null ? null : await fingerprintText(old)) !== pref.before) throw new Error('Browser setting changed during restore.');
            _baseStore.setItem(pref.key, map[pref.key]);
            if (_baseStore.getItem(pref.key) !== map[pref.key]) throw new Error('Browser preference restore verification failed.');
          }
          // Check all touched bundles again immediately before the commit.
          for (const change of changes)
            if (await currentBundleFingerprint(dir, change.base, false) !== change.after)
              throw new Error('Folder changed before restore committed: ' + change.base);
          const finalBases = (await listNames(dir, /\.json$/)).filter(isDataBundleName).map(name => name.slice(0, -5));
          if (finalBases.some(base => !bases.has(base))) throw new Error('A new folder collection appeared during restore.');
          await loadAll();
          await dir.removeEntry(RESTORE_JOURNAL);
          if (await journalFile(dir)) throw new Error('Could not complete the restore journal.');
          st.lastSavedAt = new Date();
          st.state = 'ok';
          st.error = '';
        } catch (error) {
          // If the journal itself could not verify, no target writes were attempted. Keep any
          // journal which cannot be removed rather than risking a subsequent edit.
          try {
            if (journalReady && await journalFile(dir)) await recoverInterruptedRestore(dir);
            else if (!journalReady && await journalFile(dir)) await dir.removeEntry(RESTORE_JOURNAL);
            await loadAll();
          } catch (rollbackError) {
            recoveryRequired = true;
            st.state = 'recovery';
            st.error = 'Restore interrupted; recovery checkpoint: backups/' + backup + '. ' + errMsg(rollbackError);
            throw new Error(st.error);
          }
          throw new Error('Restore did not finish. The verified pre-restore data was retained or recovered: ' + errMsg(error));
        }
      });
      restoreWrites.clear(); // previous UI state is superseded by the user-approved restore
      return true;
    } catch (error) {
      // Preserve any independently queued changes if restore did not commit.
      for (const [key, value] of restoreWrites) {
        if (value === null) delete cache[key]; else cache[key] = value;
        dirty[folderFileFor(key)] = true;
      }
      restoreWrites.clear();
      if (recoveryRequired) st.state = 'recovery';
      throw error;
    } finally {
      restoring = false;
      emit();
      if (st.state === 'ok' && pendingCount()) schedule();
    }
  }
  // Attachment packages use ordinary files rather than inflating a 64 MB JSON backup.
  // The manifest is written last, with SHA-256 for every payload. Restore is additive only.
  const MAX_ATTACHMENT_BYTES = 128 * 1024 * 1024;
  const SEATING_ATTACHMENT = /^(?:floorplan(?:-[a-z\d-]{1,80})?\.png|seating-reference(?:-[a-z\d-]{1,80})?\.pdf)$/;
  async function attachmentHash(file) {
    if (!file || !Number.isSafeInteger(file.size) || file.size < 0 || file.size > MAX_ATTACHMENT_BYTES)
      throw new Error('Attachment is missing or exceeds the 128 MB per-file backup limit.');
    if (typeof crypto === 'undefined' || !crypto.subtle) throw new Error('Secure checksum support is required.');
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer())),
      byte => byte.toString(16).padStart(2, '0')).join('');
  }
  function validateAttachmentManifest(manifest) {
    checkSafeData(manifest);
    if (!isRecord(manifest) || manifest.schema !== 'dps-attachments-1' || !Array.isArray(manifest.entries))
      throw new Error('Choose a valid DPS attachment package.');
    const seen = new Set();
    for (const entry of manifest.entries) {
      if (!isRecord(entry) || typeof entry.stored !== 'string' || !/^attachment-\d{1,9}\.bin$/.test(entry.stored) ||
        seen.has(entry.stored) || typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256) ||
        !Number.isSafeInteger(entry.size) || entry.size < 0 || entry.size > MAX_ATTACHMENT_BYTES)
        throw new Error('Invalid or duplicate attachment manifest entry.');
      seen.add(entry.stored);
      if (entry.kind === 'seating') {
        if (typeof entry.filename !== 'string' || !SEATING_ATTACHMENT.test(entry.filename) || seen.has('seating:' + entry.filename))
          throw new Error('Invalid or duplicate seating file name.');
        seen.add('seating:' + entry.filename);
      } else if (entry.kind === 'training' || entry.kind === 'legacy-training') {
        if (typeof entry.dayId !== 'string' || !entry.dayId || entry.dayId.length > 240 ||
          typeof entry.id !== 'string' || !entry.id || entry.id.length > 1000 ||
          typeof entry.name !== 'string' || !entry.name || entry.name.length > 1000 ||
          typeof entry.path !== 'string' || entry.path.length > 4000 ||
          !['pdf', 'docx'].includes(entry.ext)) throw new Error('Invalid training attachment metadata.');
      } else throw new Error('Unsupported attachment kind.');
    }
    return manifest;
  }
  async function writeAttachmentPackage(directory, snapshotName) {
    const dataDir = await dataDirHandle(true);
    const manifest = { schema: 'dps-attachments-1', exportedAt: new Date().toISOString(), recordsBackup: snapshotName, entries: [] };
    async function add(metadata, blob) {
      const stored = 'attachment-' + (manifest.entries.length + 1) + '.bin';
      const sha256 = await attachmentHash(blob);
      const entry = { ...metadata, stored, size: blob.size, sha256 };
      validateAttachmentManifest({ schema: manifest.schema, entries: [entry] });
      await writeDataFile(directory, stored, blob);
      const saved = await optionalFile(directory, stored);
      if (!saved || saved.size !== blob.size || await attachmentHash(saved) !== sha256)
        throw new Error('Attachment read-back verification failed: ' + (metadata.name || metadata.filename));
      manifest.entries.push(entry);
    }
    for (const filename of await listNames(dataDir, SEATING_ATTACHMENT)) {
      const file = await optionalFile(dataDir, filename);
      if (filename.endsWith('.png')) await floorPlanDataURL(file);
      else await validateSeatingReference(file);
      await add({ kind: 'seating', filename }, file);
    }
    const training = await readTrainDocsForBackup();
    for (const { dayId, files, legacy } of training) {
      for (const item of files) {
        await add({ kind: legacy ? 'legacy-training' : 'training', dayId: String(dayId),
          id: String(item.id ?? ('legacy-' + manifest.entries.length)), name: String(item.name ?? ''), ext: String(item.ext ?? String(item.name || '').split('.').pop()).toLowerCase(),
          path: String(item.path ?? item.name ?? '') }, item.blob);
      }
    }
    validateAttachmentManifest(manifest);
    await verifiedText(directory, 'manifest.json', JSON.stringify(manifest, null, 2));
    return manifest.entries.length;
  }
  async function writeCompleteBackup() {
    if (!active || restoring) throw new Error('Connect your folder and wait for other operations.');
    if (!(await flushNow()) || pendingCount() || st.state !== 'ok') throw new Error('Save all changes before the complete backup.');
    return withWriterLock(async function () {
      await requireNoJournal(await dataDirHandle(true));
      const name = backupName('manual');
      const snapshot = buildSnapshot();
      if (Object.keys(snapshot.data).length) validateBackupItems(snapshot.data);
      const dir = await backupsDir();
      const packageName = name.slice(0, -5) + '-attachments';
      const packageDir = await dir.getDirectoryHandle(packageName, { create: true });
      const attachmentCount = await writeAttachmentPackage(packageDir, name);
      snapshot.attachmentPackage = { directory: packageName, count: attachmentCount };
      await writeSnapshotRecord(name, snapshot);
      return { name, packageName, attachmentCount };
    });
  }
  async function readAttachmentPackage(directory) {
    const file = await optionalFile(directory, 'manifest.json');
    if (!file) throw new Error('This folder does not have a completed DPS attachment manifest.');
    const manifest = validateAttachmentManifest(await readDpsJson(file));
    const files = [];
    // Validate every payload before restoring any of them, including the legacy archive.
    for (const entry of manifest.entries) {
      const blob = await optionalFile(directory, entry.stored);
      if (!blob || blob.size !== entry.size || await attachmentHash(blob) !== entry.sha256)
        throw new Error('Missing or damaged backup attachment: ' + (entry.name || entry.filename));
      if (entry.kind === 'seating') {
        if (entry.filename.endsWith('.png')) await floorPlanDataURL(blob);
        else await validateSeatingReference(blob);
      }
      files.push({ entry, blob });
    }
    return files;
  }
  async function restoreAttachmentPackage(directory) {
    if (!active || restoring) throw new Error('Connect your data folder before restoring attachments.');
    return withWriterLock(async function () {
      const files = await readAttachmentPackage(directory);
      const destination = await dataDirHandle(true);
      await requireNoJournal(destination);
      let added = 0, existing = 0, legacy = 0;
      for (const { entry, blob } of files) {
        if (entry.kind === 'legacy-training') { legacy++; continue; }
        if (entry.kind !== 'seating') continue;
        const present = await optionalFile(destination, entry.filename);
        if (present) { existing++; continue; } // never overwrite a user's current image/reference
        if (await attachmentHash(blob) !== entry.sha256) throw new Error('Backup changed during restore.');
        await writeDataFile(destination, entry.filename, blob);
        const saved = await optionalFile(destination, entry.filename);
        if (!saved || await attachmentHash(saved) !== entry.sha256)
          throw new Error('Attachment restore verification failed. Existing files were not overwritten; retry missing files.');
        added++;
      }
      const result = await restoreMissingTrainDocs(files.filter(item => item.entry.kind === 'training'));
      return { added: added + result.added, existing: existing + result.existing, legacy };
    });
  }

  // ── clean-up helpers for the old browser copy ──
  /**
   * Compares legacy browser records with their current folder copies. Settings uses the list of exact
   * matches to offer selective removal.
   */
  async function verifyBrowserCopy() {
    const keys = browserFolderKeys();
    const verified = [];
    const bundles = new Map();
    const dir = await dataDirHandle(false);
    for (const key of keys) {
      const base = folderFileFor(key);
      if (!bundles.has(base)) {
        try {
          bundles.set(base, (await readBundle(dir, base + '.json')).items);
        } catch (error) {
          bundles.set(base, {});
        }
      }
      const value = _baseStore.getItem(key);
      const items = bundles.get(base);
      if (value !== null && Object.prototype.hasOwnProperty.call(items, key) && items[key] === value) {
        verified.push({ key, value });
      }
    }
    return { verified, remaining: keys.length - verified.length };
  }

  /**
   * Removes each approved legacy browser record after rechecking its value. Settings performs a fresh
   * comparison with the folder before calling this function.
   */
  function removeBrowserCopy(entries) {
    let removed = 0;
    for (const { key, value } of entries) {
      if (_baseStore.getItem(key) !== value) continue;
      _baseStore.removeItem(key);
      removed++;
    }
    return removed;
  }

  /**
   * Finishes pending writes, forgets the remembered folder, and reloads into the picker. Settings
   * uses this when the user changes data folders.
   */
  async function forgetFolder() {
    await flushNow();
    if (st.state !== 'ok' || pendingCount() > 0) {
      alert(
        'Unsaved changes are still waiting for the data folder. Fix the folder status first, then try again.'
      );
      return false;
    }
    try {
      await withTimeout(clearSavedHandle(), 4000);
    } catch (e) {}
    suppressUnload = true;
    window.location.reload();
    return true;
  }

  /** Returns storage key names, size estimates, and storage location for Settings diagnostics. */
  function describeKeys() {
    var rows = [];
    Object.keys(cache).forEach(function (k) {
      rows.push({ key: k, size: (cache[k].length / 1024).toFixed(1) + ' KB', where: 'folder' });
    });
    baseKeys()
      .filter(function (k) {
        return k.indexOf('dps') === 0 && !isFolderKey(k);
      })
      .forEach(function (k) {
        rows.push({
          key: k,
          size: ((_baseStore.getItem(k) || '').length / 1024).toFixed(1) + ' KB',
          where: 'browser',
        });
      });
    return rows;
  }

  // ── safety nets ──
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', function (e) {
      if (suppressUnload || !active) return;
      if (pendingCount() > 0 || flushing || restoring || st.state === 'recovery') {
        e.preventDefault();
        e.returnValue = 'Changes are still being saved to the data folder.';
        return e.returnValue;
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && active && pendingCount() > 0) flushNow();
      if (document.visibilityState === 'visible' && active && !restoring) autoDailyBackup();
    });
  }
  return {
    supported: supported,
    isActive: function () {
      return active;
    },
    subscribe: subscribe,
    getStatus: getStatus,
    get: get,
    set: set,
    remove: remove,
    flushNow: flushNow,
    reloadNow: reloadNow,
    resolveConflict: resolveConflict,
    reconnect: reconnect,
    loadSavedHandle: loadSavedHandle,
    resetHandleDB: resetHandleDB,
    permissionState: permissionState,
    requestPermission: requestPermission,
    pickFolder: pickFolder,
    inspectFolder: inspectFolder,
    browserFolderKeys: browserFolderKeys,
    migrateFromBrowser: migrateFromBrowser,
    activate: activate,
    writeBackup: writeBackup,
    writeCompleteBackup: writeCompleteBackup,
    restoreAttachmentPackage: restoreAttachmentPackage,
    autoDailyBackup: autoDailyBackup,
    listBackups: listBackups,
    readBackup: readBackup,
    readFloorPlan: readFloorPlan,
    saveFloorPlan: saveFloorPlan,
    readSeatingReference: readSeatingReference,
    saveSeatingReference: saveSeatingReference,
    normalizeBackup: normalizeBackup,
    previewRestore: function (map) {
      const privateKeys = Object.keys(map).filter(isFolderKey);
      return { supplied: privateKeys.length, omitted: Object.keys(cache).filter(key => !Object.hasOwn(map, key) && !NEVER_BACKUP_KEYS.includes(key)), preferences: Object.keys(map).length - privateKeys.length };
    },
    applySnapshot: applySnapshot,
    reopenForRecovery: async function () {
      try {
        const permission = await requestPermission(dirHandle);
        if (permission !== 'granted') throw new Error('Reconnect permission was not granted.');
        const name = await writeBackup('prerestore');
        alert('Current in-memory records saved in backups/' + name + '. DPS will now reopen for recovery.');
        suppressUnload = true;
        window.location.reload();
      } catch (error) { alert('Reopening cancelled. Current records were retained: ' + errMsg(error)); }
    },
    verifyBrowserCopy: verifyBrowserCopy,
    removeBrowserCopy: removeBrowserCopy,
    forgetFolder: forgetFolder,
    describeKeys: describeKeys,
  };
})();

/**
 * Provides the storage API used by planner, training, and department features. Routes preview data to
 * memory, private records to FolderIO, and browser preferences to the browser store.
 */
const store = {
  getItem: function (k) {
    if (sampleSession) return sampleSession.get(k) ?? null;
    if (isFolderKey(k)) {
      if (!FolderIO.isActive()) return null;
      var fv = FolderIO.get(k);
      return fv;
    }
    return _baseStore.getItem(k);
  },
  setItem: function (k, v) {
    if (sampleSession) {
      sampleSession.set(k, String(v));
      return;
    }
    if (isFolderKey(k)) {
      FolderIO.set(k, v);
      return;
    }
    _baseStore.setItem(k, v);
  },
  removeItem: function (k) {
    if (sampleSession) {
      sampleSession.delete(k);
      return;
    }
    if (isFolderKey(k)) {
      FolderIO.remove(k);
      return;
    }
    _baseStore.removeItem(k);
  },
};

