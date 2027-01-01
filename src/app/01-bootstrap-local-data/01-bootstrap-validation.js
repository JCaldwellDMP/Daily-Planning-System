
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
  'dps-training-outline', 'dps-training-outline-versions', 'dps-training-templates', 'dps-timer-defs',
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
  'dps-training-outline-versions',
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
  'dps-quiz-benchmark-limit',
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
// Optional objective metadata. Existing flat projects remain valid without migration.
function validProjectObjectives(project) {
  const objectives = Object.hasOwn(project, 'objectives') ? project.objectives : [];
  if (!Array.isArray(objectives) || !objectives.every(o => isRecord(o) &&
    isTaskId(o.id) && typeof o.title === 'string' && o.title.trim() &&
    (!Object.hasOwn(o, 'description') || typeof o.description === 'string'))) return false;
  const ids = new Set(objectives.map(o => String(o.id)));
  if (ids.size !== objectives.length) return false;
  return Array.isArray(project.items) && project.items.every(item => isRecord(item) &&
    (!Object.hasOwn(item, 'objectiveId') || (item.type === 'milestone' &&
      (item.objectiveId === null || (isTaskId(item.objectiveId) && ids.has(String(item.objectiveId)))))));
}

// Add missing optional fields only; preserve IDs, links, order and existing metadata.
// Migration is lazy: reading does not write to the user's storage.
function migrateProjectObjectives(projects) {
  if (!Array.isArray(projects)) return projects;
  return projects.map(project => {
    if (!isRecord(project) || !Array.isArray(project.items)) return project;
    return {
      ...project,
      objectives: Object.hasOwn(project, 'objectives') ? project.objectives : [],
      items: project.items.map(item => isRecord(item) && item.type === 'milestone' &&
        !Object.hasOwn(item, 'objectiveId') ? {...item, objectiveId: null} : item)
    };
  });
}

function migrateDepartmentProjectObjectives(buckets) {
  if (!isRecord(buckets)) return buckets;
  return Object.fromEntries(Object.entries(buckets).map(([key, projects]) =>
    [key, migrateProjectObjectives(projects)]));
}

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
    if(key.startsWith('payperiod-')){
      const date=key.slice(10),day=Date.parse(date+'T00:00:00Z'),anchor=Date.parse('2026-12-20T00:00:00Z');
      const time=v=>typeof v==='string'&&(/^([01]\d|2[0-3]):[0-5]\d$/.test(v)||v==='24:00');
      if(!isPlannerDate(date)||(day-anchor)%1209600000!==0||!isRecord(records)||!['pending','submitted','approved'].includes(records.status)||['targetDate','deadlineDate','payday'].some(k=>records[k]!==undefined&&!isPlannerDate(records[k]))||['targetTime','deadlineTime'].some(k=>records[k]!==undefined&&!time(records[k]))||records.statusAt!==undefined&&!Number.isFinite(records.statusAt))throw new Error('Invalid pay period record: '+key);
      if(records.timerAcknowledgments!==undefined&&(!isRecord(records.timerAcknowledgments)||!Object.entries(records.timerAcknowledgments).every(([d,a])=>isPlannerDate(d)&&Date.parse(d+'T00:00:00Z')>=day&&Date.parse(d+'T00:00:00Z')<day+1209600000&&isRecord(a)&&typeof a.signature==='string'&&a.signature.length>0&&Number.isFinite(a.at))))throw new Error('Invalid timer acknowledgments: '+key);
      if(records.targetDate&&records.deadlineDate&&(records.targetDate>records.deadlineDate||records.targetDate===records.deadlineDate&&records.targetTime&&records.deadlineTime&&records.targetTime>records.deadlineTime))throw new Error('Invalid pay period deadline sequence: '+key);
      continue;
    }
    if(key==='terminologyLibrary'){termsValidate(records);continue;}
    if(key==='captureInbox'){dcpValidateLedger(records);continue;}
    if(key==='timerDrafts'){if(!isRecord(records)||!Object.entries(records).every(([id,row])=>id===String(row?.id)&&timerDraftValid(row)))throw new Error('Invalid timer drafts.');continue;}
    if(key==='timerDraftOutcomes'){if(!isRecord(records)||!Object.values(records).every(v=>v==='approved'||v==='discarded'))throw new Error('Invalid timer draft outcomes.');continue;}
    if(key==='accountabilityTarget'){if(!Number.isInteger(records)||records<0||records>100)throw new Error('Invalid accountability baseline.');continue;}
    if(key==='notificationSnoozes'){if(!isRecord(records)||!Object.values(records).every(isPlannerDate))throw new Error('Invalid notification snoozes.');continue;}
    if(key==='workdaySettings'){
      if(!isRecord(records)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(records.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(records.end)||records.start>=records.end||!Number.isInteger(records.lunch)||records.lunch<0||records.lunch>1440||!Array.isArray(records.days)||!records.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)||!Array.isArray(records.classes)||!records.classes.every(c=>typeof c==='string'&&c.trim()))throw new Error('Invalid Workday Clock settings.');
      continue;
    }
    if(key.startsWith('workday-')){
      const day=key.slice(8),p=records?.plan;
      const time=t=>typeof t==='string'&&(/^([01]\d|2[0-3]):[0-5]\d$/.test(t)||t==='24:00');
      if(!isPlannerDate(day)||!isRecord(records)||records.version!==1||!isRecord(p)||!time(p.start)||!time(p.end)||p.start>=p.end||!Number.isInteger(p.lunch)||p.lunch<0||p.lunch>1440||typeof p.working!=='boolean'||!Array.isArray(records.punches)||!records.punches.every(x=>isRecord(x)&&['in','out','lunch-start','lunch-end'].includes(x.type)&&Number.isFinite(x.at))||!Array.isArray(records.leave)||!records.leave.every(x=>isRecord(x)&&isTaskId(x.id)&&['pto','sick','holiday','day-off','other','unpaid-personal','paid-personal'].includes(x.kind)&&typeof x.label==='string'&&time(x.start)&&time(x.end)&&x.start<x.end&&typeof x.confirmed==='boolean'))throw new Error('Invalid Workday Clock record: '+key);
      if(records.lunchBeforeSkip!==undefined&&(!Number.isInteger(records.lunchBeforeSkip)||records.lunchBeforeSkip<=0||records.lunchBeforeSkip>1440||p.lunch!==0||records.punches.some(x=>x.type==='lunch-start'||x.type==='lunch-end')))throw new Error('Invalid skipped lunch allowance: '+key);
      let status='off',last=-Infinity;
      for(const punch of records.punches){
        const next=punch.type==='in'&&status==='off'?'work':punch.type==='lunch-start'&&status==='work'?'lunch':punch.type==='lunch-end'&&status==='lunch'?'work':punch.type==='out'&&status==='work'?'off':null;
        if(next===null||punch.at<last)throw new Error('Invalid Workday Clock punch sequence: '+key);
        status=next;last=punch.at;
      }
      if(new Set(records.leave.map(x=>String(x.id))).size!==records.leave.length||records.leave.some((x,i)=>records.leave.slice(i+1).some(y=>x.start<y.end&&y.start<x.end)))throw new Error('Overlapping or duplicate Workday Clock leave: '+key);
      continue;
    }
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
    if (key === 'dps-quiz-benchmark-limit' && raw !== '6' && raw !== '10') throw new Error('Invalid quiz benchmark size.');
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
    if (valid && key === 'dps-training-outline-versions') {
      valid = value.every(v => typeof v.id === 'string' && v.id.length > 0 &&
        typeof v.name === 'string' && v.name.trim() && v.name.length <= 80 &&
        ['version','template'].includes(v.kind) && isPlannerDate(v.savedDate) &&
        Array.isArray(v.outline) && v.outline.length > 0 && v.outline.every(d =>
          isRecord(d) && typeof d.id === 'string' && d.id.length > 0 && typeof d.title === 'string' &&
          Number.isInteger(d.day) && d.day >= 0 && (!Object.hasOwn(d,'customSteps') ||
            Array.isArray(d.customSteps) && d.customSteps.every(s => isRecord(s) && typeof s.id === 'string' && typeof s.label === 'string'))) &&
        new Set(v.outline.map(d=>d.id)).size === v.outline.length) &&
        new Set(value.map(v=>v.id)).size === value.length &&
        new Set(value.map(v=>v.name.trim().toLowerCase())).size === value.length;
    }
    if (valid && key === 'dps-projects') {
      valid = value.every((project) => isTaskId(project.id) && typeof project.title === 'string' && validProjectObjectives(project) &&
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


