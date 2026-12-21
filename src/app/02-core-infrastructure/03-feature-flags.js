// ── Feature Flags — visibility only; never gates data, storage, or sync ──────
/** FEATURE_DEFS — registry of user-toggleable UI visibility flags (Settings > Features). */
const FEATURE_DEFS =
  [
    { key: 'notes', label: 'Notes pill', desc: 'Notes tab pill on the main screen' },
    { key: 'stats', label: 'Stats pill', desc: 'Stats tab pill on the main screen' },
    { key: 'observationLog', label: 'Log Observation', desc: 'Show the Log Observation button in the header' },
    {
      key: 'timers',
      label: 'Timers (master)',
      desc: 'Timer controls, Timer Log pill, Schedule timer bars and legend, training group-time button',
    },
    { key: 'routines', label: 'Routines', desc: 'Show routine and tour management in To-Do' },
    { key: 'wrapup', label: 'Wrap Up pill', desc: 'Wrap Up workflow tab pill' },
    { key: 'projects', label: 'Personal projects', desc: 'Show personal projects in Projects' },
    { key: 'meetings', label: 'Standup & Meetings', desc: 'Show the Standup & Meetings tab' },
    { key: 'deptProjects', label: 'Department projects', desc: 'Show department projects in Projects' },
    { key: 'deptCoverage', label: 'Dept Coverage box', desc: 'Coverage alert panel on the Schedule tab' },
  ];
/** loadFeatures — merge saved dps-features overrides over all-ON defaults. Visibility only. */
function loadFeatures() {
  var f = {};
  FEATURE_DEFS.forEach(function (d) {
    f[d.key] = true;
  });
  try {
    var raw = store.getItem('dps-features');
    if (raw) {
      var saved = JSON.parse(raw);
      Object.keys(saved).forEach(function (k) {
        if (k in f) f[k] = !!saved[k];
      });
    }
  } catch (e) {}
  return f;
}
/** saveFeatures — persist feature visibility overrides to the dps-features localStorage key. */
function saveFeatures(
  f
) {
  try {
    store.setItem('dps-features', JSON.stringify(f));
  } catch (e) {}
} // Remove obsolete browser credentials left by earlier installations.
for (const key of RETIRED_STORAGE_KEYS) {
  try {
    store.removeItem(key);
  } catch (error) {}
}
/**
 * supervisorColor — map a supervisor name to its TEAM_COLORS key.
 * Drives the team-color accent throughout the UI for that supervisor's agents.
 * @param {string} sup - Supervisor full name.
 * @returns {string} TEAM_COLORS key ('blue', 'green', 'red', etc.) or 'none'.
 */
let supervisorColors = new Map();
const supervisorColor = (supervisor) => supervisorColors.get(supervisor) || 'none';
