// ── Section 02: Core Infrastructure ──
// Defines shared colors, feature switches, and the version and changelog displayed in Settings.

const C = {
  bg: '#111318',
  su: '#181b24',
  ca: '#1c1f2b',
  bo: '#252836',
  or: '#f97316',
  gr: '#22c55e',
  rd: '#ef4444',
  yl: '#eab308',
  pu: '#a855f7',
  bl: '#3b82f6',
  tx: '#e8ebf4',
  mu: '#8b90a8',
  te: '#14b8a6',
};
const MO = "'Courier New', Courier, monospace"; // Ticket system name: calls dated before the Dec 2, 2026 HubSpot changeover keep the old Wintouch wording; newer or undated calls say HubSpot.
const TICKET_SWITCH_DATE = '2026-12-02';
const ticketName = function (c) {
  return !c || !c.date || String(c.date) >= TICKET_SWITCH_DATE ? 'HubSpot' : 'Wintouch';
};
const ticketUp = function (c) {
  return ticketName(c).toUpperCase();
};
const PD = { High: C.rd, Medium: C.yl, Low: C.gr };
const DPS_VERSION = 'v34.24.4';
const DPS_CHANGELOG = [
  {v:'34.24.4',d:'2026-12-20',items:[
    'Use the same project status colors in personal and department projects, including archived cards and selected rows; reserve purple on the main navigation for training.',
    'Use shared named confirmations for destructive task, note, step and topic deletion; do not log a cancelled milestone deletion.',
    'Explain Snapshot priority qualification with accessible row labels and shared task tag rendering.'
  ]},
  {v:'34.24.3',d:'2026-12-20',items:[
    'Stats shows weighted task completion, excludes taskless days from completion charts, distinguishes carry appearances from unique tasks, and breaks streaks on missing weekdays.',
    'Stats tags use the same prefix parser as To-Do, including numeric tags.',
    'Snapshot and digest retain distinct scheduled dates and due dates; memoize Snapshot calculation between unchanged renders.'
  ]},
  {v:'34.24.2',d:'2026-12-20',items:[
    'Require recorded classroom completion, configured final quiz and all evaluation categories before graduation; retain trainer judgment without fixed score or call-count thresholds.',
    'Preserve graduated trainee outline snapshots and identify actual unfinished classroom days.',
    'Training materials scans isolate checkbox state by full folder path, skip ambiguous day numbers and merge selected documents atomically without deleting existing files.'
  ]},
  {v:'34.24.1',d:'2026-12-20',items:[
    'Share time-aware coverage rules across Schedule, Department and queue lookahead, including partial absences, swaps and temporary shifts.',
    'Distinguish scheduled, expected present and estimated available staff; subtract planned lunch and recorded training sessions from available staffing.',
    'Respect dated queue qualification and staffing status history, recording future roster changes without fabricating missing legacy history.',
    'Prevent redundant lunch queue updates and label coverage estimates and time samples.'
  ]},
  { v: '34.24.0', d: '2026-12-20', items: [
    'Show master tasks in the Schedule Block Editor without counting them as standalone To-Do work.',
    'Highlight the full tag before the first colon, including numeric and multi-word tags.',
    'Support configurable weekly and monthly recurrence intervals, anchored to the routine start date.',
    'Enlarge the shift countdown during the final 30 minutes and show a large red negative overtime counter.',
    'Copy selected To-Do masters, subtasks and standalone tasks into meeting topics and action items without changing the original planner tasks.',
    'Use shared task priority, link, due-date, note keyboard behavior, rapid entry and completed sections across projects and meetings.',
  ] },
  { v: '34.23.6', d: '2026-12-20', items: ['Separate active, deferred and completed To-Do members into distinct sections; restore individual or grouped deferred tasks to the selected day while retaining task history.'] },
  {
    v: '34.23.5', d: '2026-12-18',
    items: [
      'Expire unclosed timers at the local calendar-day boundary and discard stale running flags without logging elapsed time; preserve existing timer logs.',
      'Apply the Detailed, Simple and Completed clipboard formats to each master task and its subtasks, using the same rules as the full To-Do list.',
    ],
  },
  {
    v: '34.23.4', d: '2026-12-18',
    items: ['Replace To-Do copy scopes with Detailed, Simple and Completed formats; preserve the task hierarchy in all three formats and label completed dates in Detailed.'],
  },
  {
    v: '34.23.3', d: '2026-12-18',
    items: [
      'Recover older unfinished To-Do items from a dedicated backlog without duplicating linked tasks or rewriting completed history.',
      'Support monthly dates through the 31st, repair missing routine and tour components by occurrence identity, and preserve touched and completed records when routines are archived or deleted.',
      'Persist only the next scheduled stand-up draft (plus today), keep held meetings, and expire untouched empty drafts after three days.',
      'Use appointment start/end intervals and overlap-aware countdowns; keep running timers visible when navigating dates and attribute stopped timers to their start date.',
      'Separate history restoration from copying unfinished tasks, preserve date snapshots including timer-only days, and honor manual history deletion.',
      'Prevent duplicate linked project and meeting sends, retain task metadata, and clarify To-Do clipboard scope and task status.',
    ],
  },
  {
    v: '34.23.2', d: '2026-12-18',
    items: [
      'Make record restore explicit (Merge or Replace), verify a safety checkpoint and recover interrupted restores using a write-ahead journal.',
      'Migrate inventory, training outline/templates and timer definitions into the private folder without deleting browser originals.',
      'Create verified complete backups with a separate attachment package; restore missing training and seating files without overwriting existing attachments.',
      'Check daily backup eligibility while the app remains open, show backup status, and protect manual and pre-restore checkpoints from automatic pruning.',
      'Serialize same-browser folder writes, detect same-timestamp content changes, and keep recovery copies before resolving conflicts.',
    ],
  },
  {
    v: '34.23.1',
    d: '2026-12-18',
    items: [
      'Queue planner changes before paint, bound folder-save delay, and report in-flight versus completed saves accurately.',
      'Run timers from stored wall-clock checkpoints; adjustments are included in the recorded duration without per-second folder writes.',
      'Resolve deferrals and carryovers by linked task identity rather than title. Recover explicit stale deferrals and expose orphaned grouped members for safe restoration.',
      'Reject malformed planner, project, and meeting imports before applying records. Reconcile linked completed carryovers without merging independent tasks or rewriting history.',
    ],
  },
  {
    v: '34.23.0',
    d: '2026-12-18',
    items: [
      'Show only the next scheduled stand-up draft; remove untouched drafts after three days and retain meeting history when a recurring routine is deleted.',
      'Show all enabled views directly in the navigation and wrap tabs on narrower screens.',
      'Use distinct Active, On Hold, Complete, and Archived project colors; keep purple reserved for training.',
      'Keep pinned projects above unpinned projects while preserving the selected project sort.',
      'Rename Make Sub-task to Move as a Sub-task.',
      'Keep Add Step open for rapid entry and close it when focus moves away.',
      'Copy the complete To-Do list, including grouped tasks, subtasks, and notes.',
      'Keep the enlarged meeting countdown only before a meeting starts; return to normal size once it begins.'
    ],
  },
  {
    v: '34.21.4',
    d: '2026-12-17',
    items: ['Add a Restore to this day action for a stuck grouped subtask on its deferred date. Preserve task details and completion history.'],
  },
  {
    v: '34.21.3',
    d: '2026-12-17',
    items: [
      'Keep hover tooltips aligned at larger text sizes on the remaining Stats charts.',
      'Keep Save and Clear All in the Block Editor header and move Custom and Defaults above the task list.',
      'Copy project milestones, steps, and tasks into a new or existing project, with optional dates and completion status.',
    ],
  },
  {
    v: '34.21.2',
    d: '2026-12-17',
    items: ['Keep Completion Trend hover dates aligned with the chart when the DPS text size changes.'],
  },
  {
    v: '34.21.1',
    d: '2026-12-16',
    items: [
      'Use Save next to Settings to back up the data folder and download the planner export in one click.',
      'Open Personal and Department projects from one Projects view. On the wide row, keep Projects and Standup & Meetings after Schedule, center Training and Department, and align Stats to the right.',
    ],
  },
  {
    v: '34.21.0',
    d: '2026-12-16',
    items: [
      'Use one navigation bar for planning, Training, and Department, with secondary views under More on smaller windows.',
      'Start the stalled-training clock on the planned start date when no steps have been completed. Future training stays out of Stalled.',
      'Open Need to Schedule in Snapshot by default and remember its expanded or collapsed state.',
    ],
  },
  {
    v: '34.20.0',
    d: '2026-12-16',
    items: [
      'Jump from Department Training to the linked To-Do task on its current work date.',
      'Focus Snapshot Priorities on High-priority tasks and deadlines due today. The Past Due badge still opens the full overdue list.',
      'Browse elapsed schedule blocks under Earlier today and find undated assignments under Need to Schedule in Snapshot.',
    ],
  },
  {
    v: '34.19.3',
    d: '2026-12-16',
    items: [
      'Create or move a linked To-Do task from a department training record. New tasks default to the planned start date or today.',
      'Keep the existing linked task when editing a training plan, including its notes, priority, deadline, and history.',
    ],
  },
  {
    v: '34.19.2',
    d: '2026-12-16',
    items: [
      'Hide empty auto-created stand-ups after five workdays. Show them again from the meeting list without changing their records.',
    ],
  },
  {
    v: '34.19.1',
    d: '2026-12-16',
    items: [
      'Select reusable teams and individual attendees when editing a stand-up or meeting.',
      'Show recent and upcoming meetings directly and collapse older meetings by week.',
    ],
  },
  {
    v: '34.19.0',
    d: '2026-12-16',
    items: [
      'Group previously sent Personal Project steps by milestone on a chosen To-Do date, preserving notes, deadlines, and completion history.',
      'Default to today when sending project work, adding a tour, or marking inventory as loaned. Prefill the selected work date when adding a To-Do task.',
      'Remember the Active Training Only filter and list open, undated assignments under Need to Schedule in Training Overview.',
      'Rename timers while keeping their history and training links. Add new timers with preset colors or a custom color.',
      'Collapse finished subtasks behind a count within each main task so unfinished work is easier to scan.',
      'Default Stats to the last seven calendar days through today, exclude future days from every range, and show task counts with the other task metrics.',
      'Hide retired timers without recorded time in the selected Stats range from the breakdown, tooltips, and totals.',
    ],
  },
  {
    v: '34.18.0',
    d: '2026-12-16',
    items: [
      'Send Personal Project steps to To-Do under their milestone. Repeated sends to the same date reuse the existing step, and Today’s Digest shows the same grouping.',
      'Choose a default priority for the new tasks a routine creates.',
      'Attach a stopped Training timer to a training session with one or more attendees. The existing Timer Log entry is linked in place.',
      'Change task, subtask, or main-task priority directly from its priority badge.',
      'Make saved task links easier to select with a larger pill and a chain-link icon.',
    ],
  },
  {
    v: '34.17.0',
    d: '2026-12-16',
    items: [
      'Use one Log Training Session form for one or more attendees. Time is recorded once in the planner and once on each attendee’s training record.',
      'Shorten task due-date badges and the routine Skip action.',
    ],
  },
  {
    v: '34.16.3',
    d: '2026-12-16',
    items: [
      'Individual and group training sessions update the Timer Log on the session date and remove old entries when moved or deleted.',
      'Timer Log Reset clears live and manual entries for the chosen timer while preserving linked training sessions.',
      'Opening a planner date for the first time preserves entries already saved on that date.',
    ],
  },
  {
    v: '34.16.2',
    d: '2026-12-16',
    items: [
      'Today’s Digest includes saved notes under the schedule blocks, tasks, project steps, and training items it already shares.',
      'The Schedule grid shows 7:45 AM through 6:00 PM and keeps blocks outside those hours saved.',
      'Edit a main task’s optional priority independently of its subtasks. Main tasks sort by due date first, then priority.',
    ],
  },
  {
    v: '34.16.1',
    d: '2026-12-15',
    items: [
      'Save an optional clickable web link on any To-Do task, including main tasks and subtasks.',
      'Set a due date for a main task independently of its subtasks, with support for sorting and the Past Due filter.',
    ],
  },
  {
    v: '34.16.0',
    d: '2026-12-15',
    items: [
      'Defer a main task to move all unfinished subtasks to one date while keeping completed subtasks in the group with their recorded dates.',
      'Edit a To-Do task’s recorded completion date independently of its planner day.',
      'Center the Schedule, Training, and Department controls in the shared header.',
      'Show or hide Log Observation from Settings → Features.',
      'Keep Task Labels in the right sidebar in laptop and wide layouts.',
    ],
  },
  {
    v: '34.15.5',
    d: '2026-12-15',
    items: [
      'Daily Planning automatically reflows Snapshot, To-Do, Schedule, and their controls to fit the available window.',
      'Short windows keep the planner scrollable and the Block Editor controls visible.',
    ],
  },
  {
    v: '34.15.4',
    d: '2026-12-15',
    items: [
      'Today’s Digest includes up to three unfinished steps per active personal project.',
      'Project Outlook shows planned To-Do dates and deadlines separately using the existing Send to Date action.',
    ],
  },
  {
    v: '34.15.3',
    d: '2026-12-15',
    items: [
      'Upcoming combines a task’s linked schedule blocks and deadline in one row.',
      'Completed subtasks appear below the unfinished work within their main task.',
    ],
  },
  {
    v: '34.15.2',
    d: '2026-12-15',
    items: [
      'Snapshot ranks tasks by assigned priority, then due date, and shows deadline status separately.',
      'Snapshot cards show more rows on larger screens and scroll independently to show the full lists.',
    ],
  },
  {
    v: '34.15.1',
    d: '2026-12-14',
    items: [
      'To-Do moves a group to Prioritized once all its unfinished subtasks have priorities.',
    ],
  },
  {
    v: '34.15.0',
    d: '2026-12-14',
    items: [
      'Custom departments use the same visual seating chart as Tech Support, with their existing desks and occupants.',
      'Add or replace an optional private PNG floor plan from Seating. Each department keeps its own image, layout, and seat assignments.',
      'Save and download an original PDF layout as a private seating reference for each department.',
    ],
  },
  {
    v: '34.14.3',
    d: '2026-12-14',
    items: [
      'All department rosters use the same split roster and profile view, with name search and a department-specific supervisor filter.',
      'Custom department profiles show their own supervisor, role, shift, and seat. Queue filters and SME tools stay in the built-in department.',
    ],
  },
  {
    v: '34.14.2',
    d: '2026-12-14',
    items: [
      'Manage Departments stays open after adding or renaming a department. Press Enter to save the name.',
      'Rename the built-in department and delete custom departments with a separate confirmation step.',
      'Department deletion lets you choose a replacement home and preserves each person’s profile and training records.',
    ],
  },
  {
    v: '34.14.1',
    d: '2026-12-14',
    items: [
      'Training Mode can show all departments or the selected department, using each person’s home and shared assignments.',
      'Department filters apply to trainee progress, department training, campaigns, call reviews, and Outline’s roster picks. Edits use the same training record across departments.',
    ],
  },
  {
    v: '34.14.0',
    d: '2026-12-14',
    items: [
      'Seating, Schedule, and Specialized follow the selected department. Custom departments can create named seats and assign their own weekly shifts.',
      'Specialized lets you set department leaders using existing roster profiles.',
      'Custom departments have separate staffing, absence, and lunch records. Tech Support keeps its existing floor plan and queue tools.',
    ],
  },
  {
    v: '34.13.0',
    d: '2026-12-14',
    items: [
      'Department Mode has a department selector and department rosters with names and supervisor filters.',
      'Each person has one home department and can be shared with others using the same profile and training history.',
      'Active Queue and the SME roster filter stay in Tech Support. Department Products can be enabled for Tech Support in Manage Departments.',
    ],
  },
  {
    v: '34.12.1',
    d: '2026-12-14',
    items: [
      'Diagnostics shows the live To-Do count for today and removes the stray character after task counts.',
      'Manage Teams can save guests alongside roster members for recurring and one-off meetings.',
      'Schedule crosses out all time blocks linked to completed tasks, including Stand-ups.',
      'The Block Editor fits below the countdowns and keeps Close and Save visible while scrolling.',
      'One-time tours created on their tour date appear in active To-Do instead of being deferred to the same day.',
      'New tour and routine tasks are due on their scheduled dates. Tour prep tasks use their own effective dates.',
    ],
  },
  {
    v: '34.12.0',
    d: '2026-12-14',
    items: [
      'Stand-up routines add schedule blocks and create one meeting record per occurrence. Recurring and one-off stand-ups share a badge.',
      'Manage reusable teams for meetings and stand-up routines. Combine teams with individual attendees or guests.',
      'To-Do titles are easier to scan, and main task groups remember their expanded or collapsed state when you navigate.',
    ],
  },
  {
    v: '34.11.2',
    d: '2026-12-11',
    items: ['Today’s Digest opens with first names and last initials. Use aliases is available for a more private copy.'],
  },
  {
    v: '34.11.1',
    d: '2026-12-11',
    items: [
      'Today’s Digest starts with staff aliases and can show first names and last initials before copying.',
      'Schedule task blocks use muted red, yellow, or green backgrounds based on their current priority.',
    ],
  },
  {
    v: '34.11.0',
    d: '2026-12-11',
    items: [
      'Added Snapshot before To-Do with today’s priorities, schedule, training, and the next 14 days of upcoming work.',
      'Today’s Digest previews and copies an editable planning snapshot with task notes, graduation steps, and all open department trainings.',
      'Expanded the Schedule Block Editor to show more tasks at once and kept Save visible while scrolling.',
      'Press Enter to save and close task notes, or Shift+Enter to add a line.',
      'The Schedule grid and blocks use neutral dark backgrounds throughout the day.',
      'To-Do flags active carry-forward copies that share a recorded source and lets you review them side by side.',
    ],
  },
  {
    v: '34.10.4',
    d: '2026-12-10',
    items: [
      'Expanded main tasks show the subtasks counted in their progress, including deferred and completed work on other dates.',
      'Delete a main task while keeping its subtasks as separate tasks on their existing dates.',
    ],
  },
  {
    v: '34.10.3',
    d: '2026-12-10',
    items: [
      'Deferred tasks stay deferred on their original day when you browse future dates.',
      'Click the To-Do Past Due badge to show overdue tasks, including subtasks inside collapsed groups.',
      'Added 6 PM and 7 PM quick picks to the shift-end countdown.',
    ],
  },
  {
    v: '34.10.2',
    d: '2026-12-10',
    items: [
      'To-Do and main task cards show how many unfinished tasks are past due, including deferred tasks.',
      'Opening + Due fills in today’s date. Press Enter to save the due date.',
    ],
  },
  {
    v: '34.10.1',
    d: '2026-12-10',
    items: ['Batch Group moves selected open tasks under one main task, with a shortcut to select by label.'],
  },
  {
    v: '34.10.0',
    d: '2026-12-10',
    items: [
      'Create a sub-task under any To-Do task, or move an existing task under another from the task menu.',
      'Main tasks track completion across dates while each sub-task keeps its own due date, priority, and deferral.',
    ],
  },
  {
    v: '34.9.6',
    d: '2026-12-10',
    items: [
      'Batch Defer moves selected To-Do tasks to one date, with a shortcut to select all open tasks under a label.',
      'Renaming a linked task in To-Do or the Schedule block editor updates it in both views.',
      'The Next Meeting In card prefixes both titles with their start times and removes duplicate times from the display.',
    ],
  },
  {
    v: '34.9.5',
    d: '2026-12-09',
    items: ['The Next Meeting In card now shows the second upcoming meeting title beside its countdown.'],
  },
  {
    v: '34.9.4',
    d: '2026-12-09',
    items: [
      'Unprioritized tasks appear in New – Assign Priority above Prioritized. Each section sorts by due date.',
    ],
  },
  {
    v: '34.9.3',
    d: '2026-12-09',
    items: [
      'Add, change, or clear a task due date in To-Do. Linked carryovers and deferred copies share the deadline.',
      'To-Do lists dated tasks earliest first and uses priority to break ties. Undated tasks follow.',
      'Next Meeting, Lunch, and Shift End stay on the current day while browsing other dates.',
    ],
  },
  {
    v: '34.9.2',
    d: '2026-12-09',
    items: [
      'Checking off a task on an earlier date clears its open carryovers, including copies already saved.',
      'Carry-forward and Re-pull skip completed source tasks and preserve completed entries.',
    ],
  },
  {
    v: '34.9.1',
    d: '2026-12-08',
    items: [
      'Call Reviews now save HubSpot ticket numbers and clickable Dialpad call links.',
      'Edit or delete individual reviews from an agent’s history. Older reference text is preserved.',
      'Count reviews per agent for the last 7 days, last 30 days, or a custom date range.',
    ],
  },
  {
    v: '34.9.0',
    d: '2026-12-08',
    items: [
      'Combined routine and tour management under To-Do → Routines.',
      'Added recurring tours with time blocks, optional advance Teams reminders, and DND timing.',
      'Added Archive and Restore for routines and tours. Existing planner entries stay available.',
    ],
  },
  {
    v: '34.8.0',
    d: '2026-12-07',
    items: [
      'Added Call Reviews under Dept. Training to log Dialpad scores and see which agents are next.',
      'Checked priorities stay at the top. Within each group, agents are ordered by longest since review.',
      'Review dates, percentages, and optional Dialpad references are included in private roster backups.',
    ],
  },
  {
    v: '34.7.7',
    d: '2026-12-04',
    items: [
      'Reformatted the application source and updated the section guide.',
      'Documented local storage, validation, save conflicts, backup, restore, and startup.',
    ],
  },
  {
    'v': '34.7.6',
    'd': '2026-12-04',
    'items': [
      'Added a welcome screen and a folder-free preview with fictional schedule, training, and department records. Settings can clear the preview and start an empty session.',
      'Personal Projects and Standup & Meetings can now be turned on or off in Settings without removing their records.',
    ],
  },
  {
    'v': '34.7.5',
    'd': '2026-12-04',
    'items': [
      'Strip Undone Tasks previews the count, saves a recovery copy, and removes only unfinished tasks. Completed tasks and saved day history are preserved.',
      'Day History validates file size, dates, and saved records before importing them.',
      'Restored the Back Up Now action in Settings.',
    ],
  },
  {
    'v': '34.7.4',
    'd': '2026-12-04',
    'items': [
      'Removed dormant remote sync controls and routines. Planner and department data continue to use the connected local folder.',
    ],
  },
  {
    'v': '34.7.3',
    'd': '2026-12-04',
    'items': ['Removed internal identifiers and obsolete sync details from the changelog.'],
  },
  {
    'v': '34.7.2',
    'd': '2026-12-03',
    'items': [
      'The seating and print views load floorplan.png from the connected private data folder.',
      'Folder files, full backups, and planner snapshots are checked before data can be applied.',
    ],
  },
  {
    'v': '34.7.1',
    'd': '2026-12-03',
    'items': [
      'Bundled startup scripts locally, added a restrictive browser policy, and removed legacy remote sync.',
      'Sanitized rich clipboard reports and added review and redaction for AI feedback prompts.',
      'Removed hardcoded staff names. Team colors and seating groups now use the private roster.',
      'Old browser records are eligible for removal only when they match the private folder copies.',
    ],
  },
  {
    'v': '34.7.0',
    'd': '2026-12-03',
    'items': [
      'New: Buddy Call Rubric (13 scored questions, 115 points, 75% passes; N/A is removed from possible points). Email import and manual entry for calls dated 12/3/2026 on.',
      'New: Not observed makes a call Incomplete: it counts toward the call goal but not readiness. Buddy directed / took over are flagged and never fail a call by themselves.',
      'Older buddy calls are unchanged and keep their original grading.',
    ],
  },
  {
    'v': '34.6.2',
    'd': '2026-12-02',
    'items': [
      'Change: Mock Calls, Buddy Calls and the Scenario Library now say HubSpot instead of Wintouch (ticket, case #, notes quality, notes feedback, scenario labels, checklist, reports, emails and the AI feedback prompt). Calls dated before Dec 2, 2026 keep the old Wintouch wording; newer and undated calls show HubSpot. Summaries across calls say HubSpot.',
      'Change: imports accept both HubSpot and Wintouch labels (ticket question, case #, case notes feedback, checklist, Prior and Expectation fields).',
      'No data model or storage changes; saved field names are unchanged.',
    ],
  },
  {
    'v': '34.6.1',
    'd': '2026-11-25',
    'items': [
      'Fix: reports and supervisor emails with the Buddy Calls section (including the solo sign-off email) now show the Buddy Calls “Doing Well” and “Areas to Develop” boxes, matching Mock Calls.',
      'Buddy Calls complete supervisor email: removed the two intro sentences that repeated that same text.',
    ],
  },
  {
    'v': '34.6.0',
    'd': '2026-11-25',
    'items': [
      'The Scenario Library, Mock Call Pathways, and Mock Call Bank info now live in your data folder and are included in manual backups, automatic backups, and full restores.',
      'First load after this update: if the data folder does not have these yet, the app copies them from the browser automatically (one time). The browser copy is left untouched. If the folder already has them, the folder wins.',
      'Settings → Backup & Export: “Export Today’s Session” renamed “Export planner day (download only)” with a hover note. It still downloads a file to your Downloads folder and only covers the daily planner state, not trainees or mock calls. Back Up Now is the real backup.',
    ],
  },
  {
    'v': '34.5.6',
    'd': '2026-11-25',
    'items': [
      'Fix: a blank call added with + Insert Call (no date, no grade) was counted as a completed call. It turned its pill green, raised the Mock Calls progress bar / count (e.g. 8/11 when only 5 were graded), and counted toward the phase label, tab count, dashboard card and training-progress percentage. Mock calls now count as done only when they have a grade (Great / Good / Needs Work). Blank slots show ○ until graded.',
      'Fix: importing a Mock Call feedback email now also fills a blank inserted call for the same scenario (before, only Not Started pathway slots were filled, so the import added a duplicate call).',
      'Note: no stored data is changed. Existing blank inserted calls simply stop counting.',
    ],
  },
  {
    'v': '34.5.5',
    'd': '2026-11-23',
    'items': [
      'New: Scenario Library → Edit now has a “Wintouch ticket optional” checkbox (next to Write-off call). Tick it for calls where a ticket is preferred but not required (e.g. Sc.21 transfer). Existing scenarios stay “ticket required” until you tick the box.',
      'Reports: on an optional-ticket call, a logged ticket still counts as a Yes, but no ticket is left out of the “Logged Wintouch ticket” percentage instead of counting as a miss, and the Wintouch grade is hidden for that call in the call log. Applies to Copy Report (and the Buddy / Eval / header reports that include Mock Calls).',
      'Feedback prompt: an optional call with no ticket is tagged so the AI does not treat the missing ticket as a miss, and its Wintouch rating is left out.',
      'Re-importing the Mock Call Bank keeps a scenario’s “Wintouch ticket optional” setting. On-screen numbers unchanged.',
      'Note: after deploying, open Scenario Library, select Sc.21, click Edit, tick the box and Save (one time).',
    ],
  },
  {
    'v': '34.5.4',
    'd': '2026-11-23',
    'items': [
      'Fix: Mock Calls Copy Report, Feedback, and the Final Supervisor / Agent emails now count only calls that have a grade. Not Started / ungraded slots from the pathway (and any logged call with no grade) are left out of the call count, resolution rate, checklist percentages, performance trend dots, call log, and the feedback prompt. Example: a trainee with 9 graded calls out of 14 slots now reports 9, not 14. Previously every slot was counted, so empty slots showed as red dots and pulled the percentages down, and the Feedback prompt labeled them “Good Work”.',
      'Applies everywhere the Mock Calls section is included in a report (Mock, Buddy, Eval, header Copy Report and the supervisor emails). On-screen progress numbers are unchanged.',
      'Note: calls in the report are now labeled with their real call number (matches the screen) instead of their position in the filtered list.',
    ],
  },
  {
    'v': '34.5.3',
    'd': '2026-11-23',
    'items': [
      'Fix: importing a Mock Call feedback email added a new call at the bottom instead of filling the matching Not Started slot. The new form labels the scenario field “Mock Call#” with a value like “#1”, which the importer did not recognize, so no scenario number was read. It now reads “Mock Call#” / “Mock Call #” / “Mock Call Scenario #”, keeps just the number (“#1” → 1), and fills the pathway slot for that scenario.',
      'Note: a call that is already logged is not updated by re-importing; only a Not Started slot is filled.',
    ],
  },
  {
    'v': '34.5.2',
    'd': '2026-11-23',
    'items': [
      'Fix: a trainee whose saved pathway no longer exists in the pathway list (list emptied or re-imported) showed no pathway tag and no Select Pathway dropdown. Now the Mock Calls header shows “⚠ Pathway link lost” with a 🔗 Re-link button (pre-matched to the trainee’s saved route) and a Re-link to… dropdown.',
      'New: when the pathway list is empty the Mock Calls header says so and points to Scenarios → 🗺 Pathways → ↻ Apply New Standard.',
      'Note: Re-link changes only the pathway link (and fills in the route if blank). Existing calls, dates, grades and the goal are not changed, and it asks before it does anything.',
    ],
  },
  {
    'v': '34.5.1',
    'd': '2026-11-23',
    'items': [
      'Fix: the 📥 Import now accepts a pathways-only paste. Before, a paste with only the "# Approved Pathway Variants" section failed with "No Mock Call headings found". Scenarios and pathways can be imported together or separately through the same Import.',
      'Fix: importing pathways keeps each variant’s existing ID, so trainees already linked to a pathway stay linked (before, a re-import gave every variant a new ID).',
      'Change: pathway lines accept “->”, “→” or commas between call numbers. The old warning that every pathway must end in 28, 29, 30 is replaced by a check that it ends 29, 30 (the new standard); new warnings flag duplicate calls inside a variant, unknown level names, and a variant count other than 9.',
    ],
  },
  {
    'v': '34.5.0',
    'd': '2026-11-23',
    'items': [
      'New: reorder a trainee’s Mock Calls. Each call row has ↑ ↓ buttons that move it up or down one place (↑ is greyed on the first call, ↓ on the last). Every tap saves immediately and renumbers all calls #1…#N in order, the same way + Insert Call does.',
      'Note: only position and call number change — scenario, date, duration, grades, notes and lock stay with each call. Locked calls can be moved (the lock only protects against a pathway switch). Feedback emails use the new call number going forward; emails already sent are not changed.',
    ],
  },
  {
    'v': '34.4.1',
    'd': '2026-11-23',
    'items': [
      'Fix: DPS could hang forever on “Opening your data folder…” when the browser’s remembered-folder storage stopped answering (seen after a restart). Now the browser-storage lookup gives up after 6 seconds, and the opening screen shows a recovery screen after 10 seconds.',
      'New: recovery screen with Keep waiting (when the folder is just slow), Try again, Choose data folder, and Reset remembered folder. Reset forgets only which folder this browser remembers, then asks you to pick the folder again — it never touches the data folder or your data.',
      'Change: saving or clearing the remembered folder is also time-limited so it can no longer freeze the app.',
    ],
  },
  {
    'v': '34.4.0',
    'd': '2026-11-20',
    'items': [
      'New: Pathway variants are now editable. In Scenario Library → 🗺 Pathways, every variant (Developing / Typical / Strong, A–C) has an ✏️ Edit button: reorder scenarios with ↑ ↓, remove with ✕, or add a scenario number (must exist in the Library, no repeats within a variant). Save / Cancel per variant; a variant needs at least 1 scenario.',
      'Change: new standard pathway set (Routes A–I, every route ends 29 → 30, #28 optional) is built in. Use ↻ Apply New Standard in the Pathways viewer to load it; existing variant IDs are kept so hires already linked to a pathway stay linked.',
      'Note: editing or applying pathways only affects pathways started afterward; call slots already created for a hire are not changed. Re-importing a bank document still overwrites a variant.',
    ],
  },
  {
    'v': '34.3.0',
    'd': '2026-11-12',
    'items': [
      'New: Quiz Scores by Day. On the New Hire Training tab, the 📊 Quiz Scores by Day button opens a read-only panel listing every agent with a score on record for each training day (name, correct/total, percent, highest first), with the day average, agent count and green/red/yellow flags against that average. Review quizzes show under their day and the Final Quiz is its own block. Filter: All or Trainees only.',
      'Change: the final supervisor email (Training Progress and Next Steps) no longer repeats the Subject line and the “Here is the progress report for” tagline above the NEW HIRE PROGRESS REPORT block.',
      'New: training day lists in reports now show “| No Quiz” on completed days whose quiz is switched off, so a missing score is explained.',
      'Data: none. No stored fields were added or changed; the panel only reads existing hire records.',
    ],
  },
  {
    'v': '34.2.1',
    'd': '2026-11-03',
    'items': [
      'Fix: DPS now uses the local date for the day planner, schedules, training and department views, and new dates recorded by those features.',
      'No data is changed. Dates already saved stay as they are; only new stamps and defaults are affected.',
      'Not changed on purpose: real timestamps (saved-at, backup and export times) stay in UTC, and the places that already build their dates from noon local time were already correct.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '34.2.0',
    'd': '2026-11-03',
    'items': [
      'New: expected dates for training days. Enter a First day of training at the top of the Training Days tab and every day gets a pre-filled expected date, Monday to Friday only (no weekends; holidays are handled by changing a date by hand). The top also shows the projected finish of the training days, which moves as days are checked off.',
      'Check-off stamps today’s date on the day (even if it is earlier or later than expected) and every later day flows forward from it. Un-checking a day puts its date back to the expected date. A completed date can still be changed by hand.',
      'Changing the date on a day that is not complete locks it (shown with a lock); Auto puts it back to the expected date. Days that share a day number (for example two Day 1 rows) share one date. Days checked off out of order do not move the days around them.',
      'New trainees added from Agent Roster start with the schedule on, using their hire date. Existing trainees are unchanged: their dates stay hidden until a first day of training is entered.',
      'Data: one new optional field per trainee (schedStart) and one per training day (manualDate). Nothing existing is changed or removed; older backups load with the schedule off.',
      'Fix: checking off a training day now records the current local date.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '34.1.0',
    'd': '2026-10-29',
    'items': [
      'Change: New Hires (Trainee) and Pre-Hires no longer appear anywhere on the Schedule: the Department 📊 Schedule grid (roster rows, coverage and queue counts, absences, lunch queue) and the day-planner coverage alerts. They still show in Agent Roster, Seating, Training and Department Training. An agent appears on the Schedule starting on their sign-off (graduation) date; agents with no sign-off date, such as long-time Active agents, always appear.',
      "New: 🟢 Active Queue sub-tab in Department. A grid with agent names down the left (in Schedule order, by shift start) and the six queues across the top (Program & Installation, DA & VK, Access Control, 3rd Party & Comm, Video, Entre'). A dot marks each queue an agent is active in, with a total per queue at the bottom.",
    ],
  },
  {
    'v': '34.0.0',
    'd': '2026-10-28',
    'items': [
      'Big change: your private data (roster, DISC profiles, schedules, absences, tasks, notes, meetings, projects, seating, lunch records) now lives in a data folder you choose (Chrome or Edge on desktop), not in the browser. Settings, templates and the training outline stay in the browser.',
      'New: first launch asks you to pick the data folder. It can move this browser’s existing data into the folder (copied, then read back and checked; the browser copy is NOT deleted), restore from a folder backup, or start fresh.',
      'New: changes are saved to the folder a moment after you make them. A small chip at the bottom-left shows the last save time. If the folder can’t be reached, changes stay in memory with a warning and DPS keeps retrying; closing the tab with unsaved changes asks first. If something else changed the folder, saving pauses and asks before overwriting.',
      'Change: backups and restores now use the folder (backups/). One automatic backup per day plus Back Up Now; the last 30 days are kept. Restore lists the folder’s backups and saves a safety copy of the current data first. Full backups now also include the lunch records. Older downloaded backup files can still be imported.',
      'Change: Download Full Backup no longer creates a download file, and pasting backup JSON was removed.',
      'Change: Diagnostics shows whether each item is in the folder or the browser. Settings > Data has a Data Folder panel (change folder; check and remove the old private data left in the browser).',
      'Data files and backup files are kept in separate subfolders of the selected DPS folder. Lunch records share a data file.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.10.0',
    'd': '2026-10-21',
    'items': [
      'Change: every Department setting (Full/Part Time, shifts, shift changes, part-time pattern, queues, SME, roles, issues, needs) is now editable for Pre-Hire and Trainee, not just Active. Department Info now shows for Pre-Hire.',
      'New: full-time agents can have day-specific times (weekly pattern and specific dates, including OFF days) on top of their regular shift, same as part-time.',
      'Change: Pre-Hire and Trainee agents stay on the schedule grid and in the on-site count, but no longer count toward coverage, queue or team numbers. Only Active agents do.',
    ],
  },
  {
    'v': '33.9.1',
    'd': '2026-10-21',
    'items': [
      "Fix: opening ✎ Profile now re-reads the agent's current values. Previously, after using the 🎓 Training toggle (or an Eval sign-off) and then saving the profile without edits, the agent could revert to Trainee and lose newly posted queues.",
    ],
  },
  {
    'v': '33.9.0',
    'd': '2026-10-19',
    'items': [
      'New: agents in New Hire training now show in the Department Training tab with a 🎓 New Hire badge, so you can run a New Q training with them before they graduate.',
      'Change: a New Q signed off while someone is still a trainee is held. It keeps its real sign-off date, but the queue does not post until graduation. On graduation every held queue goes active on the graduation date, the same day as Programming / Installation. Changing the sign-off date later moves the held queues with it, and removing the sign-off puts them back on hold.',
      'Change: the 🎓 Training toggle now starts Programming / Installation on the day it moves someone to Active, the same as Sign Off.',
      'New: Department Training sign-off has an editable sign-off date. The Training Days, Mock Calls and Buddy Calls complete dates are now editable, and a custom step’s completed date can always be edited.',
      'Data: two new optional fields on Dept Training records (queueHeld, queueGradLinked). Nothing removed or renamed; older records behave exactly as before.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.8.0',
    'd': '2026-10-15',
    'items': [
      'New: timers you add now show in Wrap-Up (a total card, and a line in every Copy report format), in the Stats tab (stacked day chart, filter button and a Total row), and in the day History totals.',
      'New: a saved day now also stores the custom timers’ totals (with each timer’s name and color) so history reads correctly even after you retire a timer.',
      'Change: a retired timer (like Pull Calls) no longer shows a zero card or a zero line on Wrap-Up, History, Stats or in reports on days after it was retired. It still shows, with its time, on any day or range where it has time. In Copy reports the Time breakdown lines now line up from one shared rule, so “Pull Calls:” gets a space after the colon.',
      'Data: one additive field, timerTotals.custom, written only on days that have custom timer time. Away, Training, Watching and Pull Calls totals and every existing saved day are unchanged.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.7.0',
    'd': '2026-10-15',
    'items': [
      'New: timers you add show on the Schedule tab. Their sessions are drawn as colored bars in the timer’s own color, and the legend lists every timer that is active that day or has a session that day (retired timers still appear on days they were used).',
      'Change: the Schedule legend now follows your timer order (set in Timer Log → ⚙ Timers) instead of a fixed order.',
      'Phase 2 scope: Schedule only. Wrap-Up totals and Copy report, Stats charts and the day history totals still only know Away, Training, Watching and Pull Calls.',
      'Data: display only. No saved field or data shape changed.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.6.0',
    'd': '2026-10-15',
    'items': [
      'New: add, retire and reorder timers. Open the Timer Log and click ⚙ Timers. Add a timer with a name and color; Retire removes a timer from the timer bar starting today; ▲ ▼ set the order of the timer bar (and the totals in the Timer Log).',
      'History is never deleted: a retired timer keeps all of its time and logs, and still shows on every past day it existed. A new timer only appears from the day it was added. A timer with time on a day is always shown on that day.',
      'Phase 1: Away, Training, Watching and Pull Calls are the starting list and keep their existing data. Brand-new timers appear on the timer bar and in the Timer Log. Wrap-Up totals, Schedule colors and reports still only know the original four (Phase 2).',
      'The custom timer list is included in full backups and restores. Existing timer history is preserved.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.5.1',
    'd': '2026-10-15',
    'items': [
      'Fix: opening a Pre-Hire profile and clicking Save with no changes no longer graduates them to Active. A Pre-Hire now stays Pre-Hire on Save (unless Inactive is checked) and only moves to Trainee when you click Move to Trainee or the hire date arrives.',
      'Data: status logic only. No saved field, key or data shape changed.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.5.0',
    'd': '2026-10-12',
    'items': [
      'Fix: a promotion with an effective date of today (or earlier) now applies immediately when you click Confirm, instead of waiting for the next page load. Future dates still schedule as before.',
      'Fix: promoting someone to supervisor now actually assigns the agents you picked to their team (previously the assignment step ran after the pending promotion was cleared and never fired, for scheduled promotions too).',
      'New: team colors are no longer limited to blue / dark green / light green / red. The Promote modal has a color picker + hex box, and each supervisor (Specialized tab) has a Team Color control. Applying a new color recolors that supervisor and all of their agents.',
      'Supervisors now store their own team color (existing supervisors keep their current colors). Seating chart, print legend, Coverage Grid team rows and the supervisor filter are built from the actual supervisors instead of a hard-coded list of three names.',
    ],
  },
  {
    'v': '33.4.0',
    'd': '2026-10-12',
    'items': [
      'DPS moved to local-only operation. Existing browser data could be saved in a manual full backup.',
      'On first use with an empty browser, DPS offered to restore from a backup or start fresh.',
      'Legacy remote-sync controls were retired and saved sync settings were cleared.',
      'The legacy mobile version stopped receiving updates.',
    ],
  },
  {
    'v': '33.3.0',
    'd': '2026-10-06',
    'items': [
      'New: Full Time / Part Time toggle in Edit Profile (Department section).',
      'New: part-time schedules are set by day. Optional weekly default (per weekday) plus specific-date overrides (set hours or mark OFF; past dates editable). Any day with no entry is OFF. 14-day preview shown while editing.',
      'Part-time agents get no lunch slot. Coverage Grid, alerts and lookahead read the per-day shift through getShiftFor.',
    ],
  },
  {
    'v': '33.2.0',
    'd': '2026-10-05',
    'items': [
      'Sign Off now graduates the trainee: status becomes Active (Training tag removed) and Programming / Installation Day 1 is stamped with the sign-off date. The separate Graduate button is gone.',
      'New: the sign-off date on the Eval tab is editable; Programming / Installation Day 1 follows it. Undo returns the agent to Trainee and clears Programming / Installation.',
      'Fix: Eval category notes accept typing again (the field was remounting after every character).',
    ],
  },
  {
    'v': '33.1.4',
    'd': '2026-09-29',
    'items': [
      'Fix: Copy Report (and every report that includes the buddy section) no longer counts current-form (V2) buddy calls as missed checklist items. Checklist Compliance now uses older-form (V1) calls only, leaves out items marked N/A, and is hidden when there are no V1 calls. Current-form calls get Problem Navigation, Call Etiquette and Confidence in Delivery trend lines instead.',
      'Fix: the buddy supervisor email and the buddy agent email now count top ratings from both forms: Exceeded Expectations for independence and Confident handling on V1 calls, and Great Work for Problem Navigation and Confidence in Delivery on V2 calls.',
      'Fix: Buddy Feedback (AI prompt) now includes each V2 call’s three ratings, programming answer and situational flags, and no longer lists all six checklist items as missed on V2 calls. Its instructions mention both rating scales.',
      'Data: display and copy text only. No saved call is changed and Readiness scoring is unchanged.',
    ],
  },
  {
    'v': '33.1.3',
    'd': '2026-09-29',
    'items': [
      'Fix: the Buddy Calls Observer Summary now reads each call by its own form version. Current (V2) calls are summarized by Problem Navigation, Call Etiquette, Confidence in Delivery and Programming Required (Yes / No / Not provided); older (V1) calls keep Independence, Confidence and Checklist Gaps. Before, V2 calls were counted as “Not rated” and as missed checklist items because the V2 form never asks those questions.',
      'Change: when a trainee has both kinds of calls, the summary shows two labeled blocks (Current ratings and Legacy ratings) with a call count on each, and legacy checklist percentages use V1 calls only. A V1 checklist item marked N/A is left out of that percentage.',
      'Data: display-only. No saved buddy call is changed, and Readiness scoring is unchanged.',
    ],
  },
  {
    'v': '33.1.2',
    'd': '2026-09-29',
    'items': [
      'New: the Training Outline now supports Day 0 and shared day numbers. Each day has an optional number override (DAY NUMBER field in the expanded day); a day without one is numbered automatically (previous row + 1, first row = 1), so with no overrides the numbering is exactly as before. Two rows can both show the same number (e.g. two Day 7 rows); each keeps its own checklist row, completion date, quiz and steps.',
      'New: ▲ ▼ buttons on every day row move it up or down, so you choose which of two same-number days comes first. Drag still works.',
      'Change: the DAY NUMBER field now sets that day’s number override instead of moving the day (use ▲ ▼ or drag to move). New Auto button clears the override.',
      'Change: + Add Day inserts the new day after the last row whose number is at or below the Day # you type (0 goes to the top). Every row, including Day 0, counts toward training progress.',
      'Change: Training Materials folder import accepts “Day 0” folders; “Day N” goes to the first row showing that number.',
      'Fix: the New Hire checklist now keys each day (and its notes panel) by day ID instead of day number, so shared numbers cannot collide.',
      'The outline stores the optional day number. Update older installations before relying on shared day numbers.',
    ],
  },
  {
    'v': '33.1.1',
    'd': '2026-09-28',
    'items': [
      'Change: you now choose which day number a training day is. + Add Day has a Day # box beside it (prefilled with the next number); the new day is inserted at that position and every day after it shifts down and renumbers. Each expanded day also has a DAY NUMBER field: type a new number and press Enter (or click away) to move that day to that position. Numbers stay 1 to N with no gaps or duplicates, a number past the end is placed last, and an invalid entry reverts. Drag-to-reorder still works. Only the outline template changes: trainee records are keyed by permanent day ID, so nothing already saved moves or is lost.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.1.0',
    'd': '2026-09-28',
    'items': [
      'New: the Training Outline editor can now add and remove training days. The + Add Day button at the bottom of the list always appends a new day at the end (drag it to move it). Remove Day (inside each expanded day, disabled when only one day is left) asks for confirmation and changes only the outline: no trainee record is edited, so anything already saved for that day stays in the record, but the day no longer counts toward progress. Existing trainees, including finished ones, keep their status; a newly added day simply shows unchecked in their checklist.',
      'New: Add Step in the outline editor now offers presets: Checkbox, Quiz (scored), Homework (dated), Review Quiz (scored). Each creates a normal custom step with the matching Q or D flag already switched on (a blank label falls back to a default name). Only the built-in Homework slot counts in the Homework x/y report summary, as before. Remove Step (the red X on a step) still works the same.',
      'Structural: the outline editor (edit, reorder, step order, flags, Push Day, Push All) now identifies days by permanent ID instead of display number, so adding or removing days can never send an edit to the wrong day.',
      'Imported training materials now follow their training day when the outline is reordered. Folder imports still match folders named Day N to the outline.',
      'Fix: after a day is added, every trainee record immediately gets its blank record for that day (the same normalization a page load does), so their checklist for the new day works right away without a reload.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.0.1',
    'd': '2026-09-28',
    'items': [
      'Fix: the Copy Report buttons on New Hire Training (the header 📤 Copy Report, plus the Days, Mock, Buddy and Eval report copies) showed ✓ COPIED but pasted nothing in some destinations. Cause: only a formatted-HTML version was put on the clipboard, with no plain-text version, so any paste target that doesn’t accept HTML received nothing. The clipboard now carries both versions via one shared helper (htmlToPlainText); the formatted HTML itself is byte-for-byte unchanged, so pasting into email still gives the same formatted report.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '33.0.0',
    'd': '2026-09-28',
    'items': [
      'Training days now have permanent identifiers so existing trainee records remain attached to the correct days when the outline changes.',
      'Every hardcoded ‘15’ / ‘Day 15’ / ‘day − 1’ assumption now reads the live outline: Review Quiz ‘previous day’ lookup uses array order; Final Quiz lines in reports/feedback key off the day’s Final Quiz flag; training-folder import validates against the live day count; progress %, phase labels, ‘N/15 days’ counters, the Days-complete gate and the final-email wording use the live day count. Legacy TRAINING_DAYS constant removed. Outline still has exactly 15 days and behaves identically.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.48.0',
    'd': '2026-09-15',
    'items': [
      'Fix: pushing the outline (per-day ⬆ or the new ⬆ Push All) only ever added steps a hire didn’t already have — editing an existing checkbox’s label, or adding a Q/D/P flag to it, never reached hires who already had that step, since it was matched and skipped by id. Now a matched existing step has its definition (label text, and whether Q/D/P are enabled) synced from the current outline on every push, while its entered data — checked state, completed date, quiz score, who they sat with — is left exactly as-is, same as day-level flags already worked. Push result message now also reports step count updated, not just added.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.47.0',
    'd': '2026-09-15',
    'items': [
      'New: ⬆ Push All button on the Training Outline’s agent-selector row, next to the existing agent dropdown. Wires up an ‘all days’ mode that was already built into executePushTo() (confirm dialog and result message were already there) but never had a button to trigger it — previously the only way to push outline changes was one day at a time via each day’s own ⬆ Push Day N button. Same additive-only merge as the per-day push: adds any custom steps missing from the selected agent’s record (matched by id) and syncs each day’s HW/Quiz/Review-Quiz toggles and step order to the current outline; never touches an already-completed step or its saved data.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.46.0',
    'd': '2026-09-15',
    'items': [
      'New: Training Days feedback split into two distinct prompts instead of one function shared by both buttons. The per-day 💬 button now covers only that single day (previously cumulative through that day) and adds a peer comparison — that day’s quiz score vs. the average of every other trainee with a score on file for that same day, banded Above/Below/= Avg using the same threshold already shown elsewhere in the app. Day 15’s 💬 additionally includes the Final Quiz score (with its own peer comparison), each Review Quiz custom step individually, and a new combined Review Quiz average compared against the same average computed for previous trainees.',
      'New: the top-level 📋 Feedback button (all-training overview) now automatically skips any day not yet marked complete, instead of including empty “no quiz / no notes” placeholders for days that haven’t happened yet.',
      'Fix: the Final Quiz “Above/Below Avg” badge was comparing against peers’ Day 15 regular quiz field, which is always empty (Day 15 has no regular quiz — Final Quiz is a separate field). Added a dedicated Final Quiz peer average so the badge now compares against what it’s supposed to.',
      'New: Outline Editor — custom checkboxes can now be flagged as a Person Picker (new “P” toggle next to the existing Q/D toggles) in addition to a quiz or a date. On a hire’s actual training day, a Person Picker step shows a dropdown of every active agent so the operator can log who the trainee sat with (e.g. buddy-call listening) — combinable with Q and D on the same step, same as Q and D already are with each other.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.45.0',
    'd': '2026-09-14',
    'items': [
      'Fix: Per-hire per-day training Notes field (New Hire Training → 📝 on any day) was completely untypeable — field showed a blinking cursor and accepted focus, but every keystroke (including Backspace/Enter) had no visible effect. Root cause: sanitizeAgent() rebuilds each training day object from a fixed field whitelist on every save, and `notes` was missing from that whitelist — so each keystroke’s update was silently stripped back out on the very next render, faster than it could be seen. Added `notes` to the day-object whitelist in sanitizeAgent(); no other day fields or the backup/localStorage schema were touched.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.44.0',
    'd': '2026-09-10',
    'items': [
      'Fix: Seating Chart Print View was STILL splitting to 2 pages after three prior attempts (v32.39.0–v32.42.0), now with page 1 mostly blank and the floor plan dumped entirely to page 2. Root cause found: the whole page (header/legend AND floor plan together) was being shrunk to one computed width, but the header/legend’s own height depends on that same width (its legend text re-wraps narrower) — and that width was itself computed FROM the header’s measured height. A circular dependency that only ever got measured once, so the committed width never matched what the page actually rendered at.',
      'Rebuilt the fit logic to remove the loop: the page and its header/legend are now a fixed full page width always (their height never depends on anything computed). Only the floor plan is sized dynamically, computed from the header’s now-stable height — a one-way dependency instead of a circular one — and centered if narrower than the page.',
      'Also switched the measurement from useEffect+beforeprint to useLayoutEffect, removing a possible async race where window.print() could fire before React finished committing a freshly computed width.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.43.0',
    'd': '2026-09-09',
    'items': [
      'Fix: Mock Calls "Import from Email" (the old MachForm-paste workflow) always appended a brand-new call, ignoring any pathway-created "Not Started" slot for that same scenario \\u2014 so using the old MachForm process on a pathway-based hire created a duplicate/orphaned entry instead of completing the intended slot. Import now checks for a pending slot matching the pasted email\\u2019s scenario number and fills it in place (same result as manually clicking that slot); falls back to appending a new call as before when there\\u2019s no matching pending slot (e.g. no pathway selected). Lets the operator keep using MachForm for the paper-trail email while staying compatible with the new Pathway system.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.42.0',
    'd': '2026-09-09',
    'items': [
      'Fix: Seating Chart Print View was STILL landing on 2 pages after v32.41.0’s width fix, even with a plenty of blank space left on page 1 — root cause was the floor plan’s old "padding-bottom percentage" aspect-ratio hack. Chrome’s print engine can’t always resolve a percentage-based height cleanly before deciding page breaks, so it was conservatively pushing the whole floor plan block to a fresh page rather than risk splitting it wrong — even though the math said it fit. Replaced with the real CSS `aspect-ratio` property, which gives Chrome a definite height to paginate against instead of an ambiguous one.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.41.0',
    'd': '2026-09-09',
    'items': [
      'Fix: Seating Chart Print View was still splitting onto 2 pages even after v32.39.0’s auto-fit attempt — confirmed via testing that the CSS transform:scale() approach from that fix is silently ignored by Chrome’s actual print rendering (works fine on screen, not honored when printing/saving as PDF, a known Chromium print limitation). Replaced it with a transform-free fix: measures the header+legend block’s real rendered height, then sets the floor plan section’s actual width (a real layout property print always respects) so the total height is guaranteed to fit the 10.5in printable height — no transform involved anywhere in the print path this time.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.40.0',
    'd': '2026-09-09',
    'items': [
      'Added Director of Customer Experience as a specialized role.',
      'Tech Support Trainers and Supervisors can now select a Director of Customer Experience as their Supervisor in their own profile’s supervisor dropdown — that picker previously only listed people with the Supervisor role.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.39.0',
    'd': '2026-09-09',
    'items': [
      'Fix: Seating Chart Print View was splitting onto 2 pages again — growing the Leadership Team legend column (more names now land there since the supervisor recolor rework) pushed total content past one page’s height, and the fixed 13in-wide box from the last fix had no margin left to absorb that growth. Replaced the hand-picked fixed width with an auto-fit: the page now renders at a wider, more comfortable 15in design width, measures its own actual rendered size, and scales itself down just enough to fit the real 16.5x10.5in printable area (17x11 tabloid landscape minus margins) — always one page, regardless of how many names end up in any legend column in the future.',
      'Also addresses the requested left-right stretch — design width increased from 13in to 15in now that the auto-fit scale is the safety net instead of a fixed number.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.38.0',
    'd': '2026-09-09',
    'items': ['The training materials review remembers which files you selected across imports.'],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.37.0',
    'd': '2026-09-08',
    'items': [
      'New: 📁 Upload .md / .txt File button on the Scenario Library 📥 Import screen — pick a converted mock-call bank Markdown file directly instead of copy/pasting its contents into the text box. Reads the file client-side (FileReader), feeds the same parser and review screen as paste — no data-model or parser changes.',
      'Mock call bank uploads accept Markdown or text. Convert PDF source material to a supported format before importing.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.36.0',
    'd': '2026-09-08',
    'items': [
      'New: 📋 Caller Reference collapsible panel in both the New Call Log form and the inline call editor — appears once a Library scenario is selected (not shown for Custom/Not-in-Library calls). Read-only: Opening Statement, Caller Role, Tell Them Up Front, Don’t Volunteer, Tests Available, and Fault Setup, pulled straight from the Scenario Library.',
      'Deliberately separate from the Call Details field — does not prefill or touch call.details, so caller-script content never risks ending up in a Send Feedback email to the trainee or supervisor.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.35.0',
    'd': '2026-09-08',
    'items': [
      'New: TIME field added to Mock Call entries, alongside DATE, in the inline call editor and view-mode display.',
      'Clicking EDIT on a call with no time set auto-fills the current time — never overwrites an existing time.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.37.0',
    'd': '2026-09-09',
    'items': [
      'New: Print/Download buttons for imported Training Materials are now also available directly in the New Hire Training day checklist (AgentDetail), not just the Training Outline editor — a 🖨 icon next to 📝 Notes on each day row (lit green when that day has materials, dim when it doesn’t) opens the same Print/Download chips inline. Reads from the same local IndexedDB store the Training Outline’s Connect Folder imports into, so anything synced there shows up here too with no separate import step.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.36.1',
    'd': '2026-09-09',
    'items': [
      'Fix: Training Materials Print/Download buttons were undiscoverable — they only live inside each day’s expanded editor, and a collapsed day row gave no hint that files were attached. Added a 📎<count> badge to the collapsed row (next to the custom-steps count) so it’s obvious at a glance which days have materials without expanding each one.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.36.0',
    'd': '2026-09-09',
    'items': [
      'New: Training Materials in the Training Outline editor — a “🔗 Connect / Re-sync Training Folder” button lets you choose a local training materials folder (Chrome/Edge desktop only — the File System Access API isn’t supported elsewhere). DPS recursively scans every top-level “Day N” subfolder (matching folders 1-15), collects nested .pdf/.docx files at any depth, and skips “Old Materials” subfolders, Thumbs.db, and Office ~$ lock files automatically. A review screen lists everything found (checkbox per file) before anything is imported — nothing is saved without confirmation.',
      'Training materials are saved in the current browser and remain separate from full data backups.',
      'Re-syncing a day replaces that day’s stored files outright (not a merge); days not found in a given scan are left alone.',
      'Each Training Day now shows its attached materials with a Print button for PDFs (renders in a hidden frame and opens the print dialog directly) or a Download button for .docx (browsers can’t render Word docs inline, so this saves the file for the operator to open in Word and print from there) — plus a per-file ✘ to remove one without a full re-sync. pptx files are intentionally not imported (trainer-facing slide decks, not handout material).',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.35.1',
    'd': '2026-09-09',
    'items': [
      'Fix: Seating Chart Print View was still pushing the entire chart (header included) onto a 2nd page — v32.35.0’s content was still a hair taller than one printable page, and browsers push a block to the next page as a whole rather than splitting it, leaving page 1 blank. Shrunk the print box further (13in wide, tighter header/legend spacing, 0.25in page margin) so it fits on one page with headroom to spare. Seat tiles are correspondingly a bit smaller than the v32.35.0 attempt.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.35.0',
    'd': '2026-09-09',
    'items': [
      'Fix: Seating Chart Export Print View no longer duplicates onto a 2nd page or gets clipped on the right/top/bottom edges. Root cause: the print overlay was inline-styled position:fixed, which the old @media print CSS tried (and failed) to override to absolute — inline styles beat stylesheet rules, so the fixed element kept getting repeated by Chrome on every page once content overflowed one sheet. Now forced to static position on print, and the printable content is sized to actually fit the 17x11in tabloid-landscape page (was overflowing by ~1in in both directions).',
      'Fix: seat box background colors (and the print-view color key) now actually print — browsers strip background colors on print by default unless print-color-adjust: exact is set; text color was unaffected by this, which is why names looked fine but boxes didn’t.',
      'Change: updated the seating colors for supervisor teams and leadership roles in the interactive and print views.',
      'Fix: corrected the seating color for a team that uses its supervisor color.',
      'Fix: removed a leftover generic red “Supervisor” row from the in-app Configure Seats key that didn’t track any real data; replaced with a Gold “Leadership Team” row matching the new scheme.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.34.0',
    'd': '2026-09-08',
    'items': [
      'New: + Insert Call dividers between every call in the Mock Calls list (and before the first / after the last) — lets the operator add a call at any position in the process, not just at the end. Opens the same New Call Log form (Scenario dropdown included); saving splices it in at that spot and renumbers every call after it.',
      'Goal auto-increments by 1 on insert, so inserted calls extend the run instead of eating into the existing completion count — e.g. adding practice calls before the final write-off trio without disturbing anything already logged.',
      'Inserting renumbers 🔒 locked calls too (their data is untouched, only callNum shifts) — same renumbering approach already used for pathway switches.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.33.0',
    'd': '2026-09-08',
    'items': [
      'Fix: the Mock Calls progress bar, header count, dashboard card %, overall NHT progress %, and ‘Mark this step complete’ gate all now count only actually-logged calls — selecting a pathway pre-creates 15 ‘Not Started’ slots, and those were being counted as done everywhere, showing 100% and unlocking the complete-step checkbox before a single real call happened. Same fix applied to the resolved-rate math in the Mock Calls supervisor/agent emails.',
      'New: 🗑 Clear All button on Mock Calls — deletes every call, resets the pathway/route/goal back to defaults, and un-checks Mark Complete, with a confirm dialog first. Lets the operator start a hire’s mock calls over from scratch.',
      'New: pathway selection now shows its matching Seasoned-Agent Route (Route A–I) everywhere a pathway appears — the Select/Switch dropdowns and the active-pathway badge — per the locked Pathway↔Route mapping from the Phase 2 Mock Calls caller guide. Stored as hire.mockCallsRoute for tracking/reporting, set automatically whenever a pathway is chosen or switched.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.32.0',
    'd': '2026-09-08',
    'items': [
      'New: 🔒/🔓 lock toggle on every Mock Call (outline strip dot + full call row) — purely a protection flag, independent of logged status.',
      'New: 🔄 Change Pathway link next to the pathway badge — pathway selection is no longer permanently locked. Switching pathways replaces every unlocked call with the new pathway’s fresh slots; any 🔒 locked call is kept exactly as-is and appended after, renumbered to continue the sequence. Confirmation dialog spells out exactly what’s kept vs. replaced before committing — doesn’t touch the Scenario Library itself.',
      'New: Scenario is now a dropdown of every scenario in the Library (#N — Title), with a Custom / Not in Library option that reveals manual Scenario #/Call Title fields — replaces free-text entry in both the New Call Log form and the inline call editor. Picking a scenario auto-fills Call Title from the Library.',
      'This also lifts the read-only lock Phase 2 put on Scenario #/Title for pathway slots — any call’s scenario can now be corrected directly.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.31.1',
    'd': '2026-09-08',
    'items': [
      'Fix: pathway-created pending call slots no longer pre-fill Wintouch Quality, Resolved, Overall Grade, or Duration as ‘good’/‘yes’/‘5-10 min’ — those looked already-evaluated before anyone touched the slot. All four now start genuinely unset (a — Not Set — option added to the two dropdowns in the inline call editor) and stay neutral until explicitly picked, in the New Call Log form, the inline editor, and both the outline strip and full call list’s Resolved indicator.',
      'Only Scenario # and Call Title are pre-filled on a new pathway slot, from the Scenario Library, as intended.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.31.0',
    'd': '2026-09-08',
    'items': [
      'New: per-call Mock Call feedback emails — each logged call now has 📧 Send Feedback — Supervisor (rich HTML, copy-to-clipboard for Outlook) and 📧 Send Feedback — Agent (plain text, Subject as line 1) buttons, covering the same fields MachForm’s Mock Call feedback form captured (asked-company-name, asked-my-name, panel type, call dropped, tried callback, hold info, pulled panel programming, Wintouch ticket/case/quality, doing well, areas to develop, feedback narrative, duration, resolved, overall performance).',
      'New: recipients auto-resolved — Agent email pulls from the trainee’s own hire.email (Phase 1), Supervisor email cross-references the live agent roster by hire.supervisor name match. Hover either button to see the resolved address; shows a warning if none is on file.',
      'New: per-call Sent tracking — separate Sup/Agent “email sent” checkboxes with auto-stamped date, since copy-paste can’t confirm an actual send.',
      'New: Hold Timestamps — an uncapped add/remove list of On Hold / Back From Hold time pairs per call (replaces the old single onHoldCount for anything logged going forward; older/imported calls with only onHoldCount still display correctly). Editable from both the New Call Log form and the existing inline call editor.',
      'Phase 3 of 3 for the Mock Call feedback-email workflow — MachForm is no longer needed for mock calls once this is in use; Phase 1 (agent email field) and Phase 2 (pathway pre-fill) shipped in v32.29.0/v32.30.0.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.30.0',
    'd': '2026-09-08',
    'items': [
      'New: Mock Calls pathway selection — Days 16–20 now has a 🗺 Select Pathway dropdown sourced from the approved pathway variants (Developing/Typical/Strong × A/B/C, from the Mock Call Bank). Selecting a pathway bulk-creates all its call slots up front (status ‘Not Started’), pre-filled with scenario # and title from the Scenario Library, and sets the Mock Calls goal to match the pathway’s call count.',
      'New: compact outline strip — a row of dots (✓ logged / ○ not started) per call in the active pathway, so the operator can see the whole run at a glance and jump straight to any slot.',
      'New: clicking a ‘Not Started’ slot in the outline strip opens the existing New Call Log form pre-filled with that slot’s scenario # / title (read-only) — filling it out and saving marks the slot ‘logged’ in place instead of creating a new entry.',
      'Pathway selection locks once made (no mid-run switching) — shown as a 🗺 badge next to Mock Calls once active. Hires who don’t select a pathway keep the existing manual +Log Call / Import flow unchanged.',
      'New data fields: hire.mockCallsPathwayId, and a status field (‘pending’/‘logged’) on each mock call entry — additive only, existing calls with no status behave as logged.',
      'Phase 2 of 3 for the Mock Call feedback-email workflow. Phase 3 (hold-timestamp list, per-call Send Feedback emails, Sent tracking, MachForm retirement) is next.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.29.0',
    'd': '2026-09-08',
    'items': [
      'Added an editable email field to agent profiles. New records can prefill the address.',
      'Email now shows in the profile header summary line alongside Supervisor when set.',
      'Phase 1 of 3 for the Mock Call feedback-email workflow (replacing MachForm for mock calls) — pathway pre-fill and per-call Send Feedback are next.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.28.2',
    'd': '2026-09-03',
    'items': [
      'Fix: new agents now get the correct team color at the moment they\\u2019re added, in both the Dept \\u2192 Agent Roster "Add New Agent" form and the Trainee "Add New Agent" form. Previously, team color was only computed when a profile was saved while status was already \\u2018active\\u2019 or \\u2018trainee\\u2019 \\u2014 new agents (created as \\u2018prehire\\u2019) were stuck gray until edited a second time after their status changed.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.28.1',
    'd': '2026-09-03',
    'items': [
      'Fix: Pre-hire agents (Dept \\u2192 Agent Roster) now show their full profile panel. The panel was gated to only render for status \\u2018active\\u2019 or \\u2018trainee\\u2019, so selecting a pre-hire showed an empty right-side panel with no editable fields.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.28.0',
    'd': '2026-09-03',
    'items': [
      'New: the "ADD NEW AGENT" supervisor field (Dept → Agent Roster) is now a dropdown listing every active agent whose specializedRole is Supervisor, instead of a free-text field — eliminates the risk of a misspelled supervisor name silently breaking supervisor-based filters and the Seating Chart print legend (v32.27.0). Falls back to a text input only if no one currently holds the Supervisor role.',
      'Note: the existing "All Supervisors" roster filter dropdown is unchanged — it intentionally still lists every distinct supervisor value already present on agent records (including any historical/typo’d ones) so agents assigned to them remain filterable and visible.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.27.1',
    'd': '2026-09-03',
    'items': [
      'Fix: seat chip text on the Print View now auto-detects background luminance and switches between white and dark (#111) text for readability — fixes white-on-light-green being hard to read, and applies the same auto-contrast logic to every seat color (blue/red/gold/gray) rather than hardcoding white.',
      'Open seats retain their Open label in the print view.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.27.0',
    'd': '2026-09-03',
    'items': [
      'Added a tabloid-landscape print view that uses the same seat positions as Configure Seats.',
      'Top legend groups staff by supervisor and leadership roles.',
      '“Last Updated” date stamps automatically at export time.',
      "Print via the browser's native Print dialog (🖨 Print / Save as PDF button) — choose Tabloid/11x17 paper size and Save as PDF. New @media print rules added to isolate the print layout from the rest of the app.",
      'Check supervisor assignments if an agent is missing from the print legend.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.26.0',
    'd': '2026-09-03',
    'items': [
      'New: 🗺 Pathways button in Scenario Library opens a read-only reference view of all 9 approved pathway variants (Developing/Typical/Strong × A/B/C), each shown as a chip sequence of call numbers cross-referenced against the scenario library for title (tooltip) and difficulty color.',
      'Chips flag calls missing from the library (⚠, red) and highlight write-off calls (28/29/30) distinctly.',
      'Note: continuity/pathway validation (Call 13→3 link, write-off ordering, out-of-range references) already surfaces as warnings on the Import review screen since v32.24.0 — no separate validation UI was needed here.',
      'This closes out the phased Mock Call Bank build (v32.24.0 data model + parser, v32.25.0 role-separated views, v32.26.0 pathway viewer).',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.25.0',
    'd': '2026-09-03',
    'items': [
      "New: Scenario Library detail view is now role-separated — a Quick Header (call #, difficulty badge, write-off badge, Needs Verification badge, panel, persona, training days, continuity group) sits above three tabs: 👤 Seasoned Caller, 🔧 Trainer Setup, ✅ Evaluation. Each tab only shows its own fields, so a seasoned mock caller working the Caller tab can't accidentally see Expected Outcome/Evaluation Intent while acting the role.",
      'New: full edit form for every field from the v32.24.0 data model — difficulty (select), training days, persona code/name, continuity group, write-off checkbox, all 7 seasoned-caller fields, hardware capabilities raw text + 7 normalized capability selects (Dealer Admin/Remote Link/Network/Cellular/Prior WinTouch/Pictures/Live Testing), fault setup, reset/reuse, verification status, and all 3 evaluation fields.',
      'New: scenario list (left panel) now shows a small difficulty-colored dot next to each call number (green Basic, yellow Intermediate, orange Advanced, red Write-Off).',
      "+ New Scenario now seeds the full field set (was the old 6-field-only shape) so manually-created scenarios don't need a re-edit pass to reach parity with imported ones.",
      'Retired: the old flat PROBLEM STATEMENT / MORE INFORMATION / ANSWER view — those fields still exist on the record for backward compatibility but are no longer shown; Opening Statement / Caller Instructions / Expected Outcome are now the canonical fields.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.24.0',
    'd': '2026-09-03',
    'items': [
      'The Scenario Library can import full mock call banks or individual scenarios. Existing entries are updated by scenario number, and pathways are updated by level and variant.',
      'The scenario library includes reusable caller personas. Pathways and bank details are included in full backups and restores.',
      'New scenario fields from the parser spec: difficultyBand, trainingDays, personaCode/personaName/personaRaw, continuityGroup, openingStatement, callerInstructions, volunteerInitially, onlyIfAsked, doNotVolunteer, misleadingInfo, testsAvailable, hardwareCapabilities (+ 7 best-effort normalized capability flags), faultSetup, expectedOutcome, evaluationIntent, winTouchExpectation, resetReuse, verificationStatus, isWriteOff, bankVersion.',
      'Import review screen shows parsed scenario/pathway counts, blocking errors (must fix before import is allowed), and non-blocking warnings (e.g. Needs Verification status, missing Call 13→3 continuity link, pathway ordering issues) before any data is written.',
      'Compat bridge: imported scenarios also populate the old problemStatement/moreInfo/answer fields so the pre-existing scenario detail/edit view still shows content until the dedicated role-separated view (Quick Header / Seasoned Caller / Trainer Setup / Evaluation) ships in v32.25.0.',
      'Scope note: this delivery is data model + parser only, per the phased plan. Role-separated scenario views and the pathway reference viewer are still to come.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.23.0',
    'd': '2026-09-03',
    'items': [
      'New: standardized the Progress/Mock/Buddy/Eval supervisor+agent email pairs. All four now share one canonical subject per stage (same text for both the agent and supervisor version). Fixed 2 of 4 supervisor emails (Progress, Buddy) that had no subject line at all, and 1 (Mock) that had a malformed subject with no ‘Subject:’ label. Added a dedicated 📋 Subject button to all 4 supervisor emails that copies just the subject as plain text — previously only available implicitly on agent emails (plain text, subject as line 1); supervisor emails copy as rich HTML so the subject was unreachable as a separate copyable line.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.22.4',
    'd': '2026-09-03',
    'items': [
      "Fix: New Hire training — the 'Mark this step complete' gate incorrectly checked Day 15's regular quizCorrect/quizTotal fields, which are never populated because Day 15 (isFinalQuiz) replaces the normal per-day quiz input with the dedicated Final Quiz box entirely. This made 'Day 15 quiz score missing' a permanent false positive once all 15 days and the Final Quiz score were actually complete. Gate now skips the per-day quiz check for the final-quiz day, deferring to the existing (and correct) separate Final Quiz Score check.",
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.22.3',
    'd': '2026-09-03',
    'items': [
      'New: Collect tab — completed tasks with notes now show a notes icon (same footprint as the checkmark); hovering it after a short delay previews the note without un-completing the task first. Icon only appears when the task actually has a note. Completed-row rendering extracted from inline JSX into a new CompletedTaskRow component to support the hover state.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.22.2',
    'd': '2026-09-03',
    'items': [
      'Style: added a descriptive purpose paragraph under every section banner (33 sections) per app-modularization-playbook Phase 1C — explains why each section exists, not just what it contains. No logic changes.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.22.0',
    'd': '2026-09-02',
    'items': [
      "Fix: Pre-Hire — consolidated Hire Date and Start Date into a single field (startDate). They were always the same date; the separate hireDate field added in v32.21.0 has been removed. Add-Agent form still labeled 'Hire Date' but now writes to startDate directly. Auto-transition sweep and detail-panel header updated to match.",
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.22.1',
    'd': '2026-09-02',
    'items': [
      'Updated JavaScript syntax for compatibility with the browser versions supported at the time.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.21.0',
    'd': '2026-09-02',
    'items': [
      "New: Pre-Hire roster status. New agents added via Department Mode → Agent Roster now default to Pre-Hire (was Trainee) with a Hire Date field replacing the old Start Date field. Pre-Hire agents appear in the roster list with a badge but are excluded from all active-roster calculations (queues, coverage, scheduling, group training sessions) until their status changes. Auto-transitions to Trainee on the hire date, or can be moved on demand any time via the new 'Move to Trainee' button on their detail panel — Training Start Date is set automatically at that point. Removed the old 3-active-trainee cap entirely — no limit on concurrent trainees. Trainee badge in the roster list renamed to 'Trainee' for consistency with the new Pre-Hire badge.",
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.20.0',
    'd': '2026-09-02',
    'items': [
      'New: Timer Log — 📝 notes button on each manually-added session row, opens a small modal to record a reason/comment for that timer. Defaults to empty. Not available on Dept.-Log-linked rows (read-only, source of truth is the Dept Training tab).',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.19.0',
    'd': '2026-09-02',
    'items': [
      "New: Standup & Meetings — always-visible master Notes field per meeting, sitting above the Topics list. Free-text, for general info that doesn't belong under a specific topic. Additive-only field on the meeting object; existing meetings default to an empty note.",
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.18.0',
    'd': '2026-09-01',
    'items': [
      "New: Training Days tab — Feedback button (copyTrainingProgressFeedback) generates an AI-refinement prompt from per-day topics/quiz scores/notes, same pattern as existing Mock/Buddy/Eval Feedback. Available two ways: a per-day 💬 button next to each day's notes icon (cumulative through that day) and a top-level Feedback button always visible near the progress bar (always covers all 15 days)",
      'New: Training Days tab — Copy Report button (copyDaysReport) generates a clipboard-ready HTML snapshot for email, reusing the existing daysSectionHtml() report block plus per-day notes text',
      'daysSectionHtml() gained an optional includeNotes parameter (default false) so the new Days Copy Report can show notes text without changing the 3 existing callers (Report, Mock Report, Buddy Report), which keep their current output unchanged',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.17.4',
    'd': '2026-08-31',
    'items': [
      'Bug fix: the current-time indicator line on the Schedule tab assumed every 15-min slot was exactly 40px tall — if the current slot had scheduled items in it (making it taller than 40px), the line rendered at the wrong position within that slot. Now uses the actual measured slot height instead of a hardcoded assumption',
      'Partial investigation of Bug #7 (schedule color spacing) — this was the one confirmed height-assumption bug found; the timer overlay bars and department Coverage Grid were checked and use real DOM measurement / CSS Grid respectively, so they were ruled out as the source of the reported cumulative drift. Root cause of the broader afternoon-drift symptom still unconfirmed',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.17.3',
    'd': '2026-08-31',
    'items': [
      'Bug fix: Full Backup (Settings > Data > Download Full Backup) was missing 3 active storage keys — Dept Projects data, the Department Observation Log, and floorplan seat positions were silently excluded from every backup and would not survive a full restore',
      'All 3 keys now included in both export and restore — no data model or existing key behavior changed',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.17.2',
    'd': '2026-08-25',
    'items': [
      'New: optional free-text Title field on specialized agents (Department > Specialized) — shows under the role badge in the roster list and is editable at the top of the detail view (e.g. "Director of Customer Experience")',
      'New agent field defaults to blank and is additive only — no existing data touched',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.17.1',
    'd': '2026-08-25',
    'items': [
      'Fixed meeting timestamps to use local time when creating or editing a meeting.',
      'New: Attendees is now a tag input — type a name and press Enter to add it as an individual chip (autocompletes from roster), click × to remove; old comma-string entries still display correctly',
      'New: Action items now have a 📝 comments/notes button, matching the Personal Projects step pattern (topics already had this)',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.17.0',
    'd': '2026-08-25',
    'items': [
      'New: Standup & Meetings tab (desktop) — log standups, 1:1s, and other meetings with editable/backdatable timestamp, an editable predefined meeting-type list (or type your own), and optional attendees',
      'Meetings contain Topics, and Topics contain Action Items — same accordion pattern as Personal Projects milestones/steps, including reorder, notes, and progress bar',
      'Action items support an owner field (free text with roster + specialized-role autocomplete, blank by default) and reuse the existing "→ Date" picker to push a copy onto that day\'s To-Do list',
      'Full backups and restores include meetings and their type settings.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.16.0',
    'd': '2026-08-20',
    'items': [
      'New: per-hire, per-day notes on the new hire training checklist (Days 1-15) - 📝 button on each day opens an inline notes field scoped to that specific trainee and day; collapsed preview shown when populated. Kept separate from the training summary/report generation and from the existing hire-level Observations thread.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.15.0',
    'd': '2026-08-19',
    'items': [
      'New: next-two-events countdown - the header appointment box now shows the primary event title beside its countdown (was stacked), with a divider and a compact secondary row showing the countdown to whatever event comes after it',
      'New: per-task notes on the Collect tab - every task type (manual, routine, tour, carried-over) now has a 📝 notes button matching the existing Projects tab pattern (inline expandable textarea, dimmed icon when empty); notes ride along automatically on carry-forward',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.14.1',
    'd': '2026-08-15',
    'items': [
      "Bug fix: Set Inactive with immediate team transfer now correctly reassigns affected agents' supervisor field (was calling an out-of-scope setAgents, silently throwing and leaving the transfer applied to no one)",
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.14.0',
    'd': '2026-08-11',
    'items': [
      'New: Team Observation Log - always-visible "LOG OBSERVATION" pill in the header opens a quick-capture modal for logging timestamped observations on any active/trainee agent (habit coached, weakness, learning need, positive interaction, etc)',
      'Observations support threaded replies to track follow-up on a specific observation over time',
      '4 tags: Positive, Coaching, Growth Area (renamed from Improvement), Milestone - replies inherit the parent tag by default but can be changed',
      'Agent Detail > Notes tab upgraded to match: optional time-of-day, editable/backdatable date, reply threading, and the new 4-tag scheme - same underlying data as the new global pill, so both stay in sync',
      'Observation entries follow the associated agent record.',
      'Note: no attribution field yet (who logged it) - deferred pending a dedicated Active Profile / logged-in-user feature, tracked separately',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.13.0',
    'd': '2026-08-11',
    'items': [
      'Bug fix: Save Session Now button (Settings > Data) now shows a visible "✓ Saved" confirmation - the save itself was always working, but the savedFlash state that was meant to confirm it was never rendered anywhere',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.12.0',
    'd': '2026-08-11',
    'items': [
      'UX: universal button-press feedback - all buttons now scale down and dim slightly on press (CSS :active), app-wide, no per-button changes needed',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.11.0',
    'd': '2026-08-01',
    'items': [
      'Added Settings → Features to show or hide optional tools. Feature preferences are included in full backups.',
      'Carry-forward now updates when earlier tasks are refreshed.',
      'Bug fix: Schedule tab timer overlay bars re-measure when slot contents change - bars stay accurate as items are added to the day',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.9.2',
    'd': '2026-06-26',
    'items': [
      'Coverage deficit fix: scheduledCoverage now uses original base shift instead of adjusted effective shift — early/late partial absences now correctly counted as missing for affected slots',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.9.1',
    'd': '2026-06-26',
    'items': [
      'Coverage row: active count now stacked above red negative deficit (e.g. -2) showing agents missing per slot — only shown when absences reduce coverage',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.9.0',
    'd': '2026-06-22',
    'items': [
      'Historical update: the old sync feature refreshed absence and lunch changes.',
      'Historical update: the old coverage grid refreshed when synced data changed.',
      'Added a sync status indicator to the old schedule view.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.8.2',
    'd': '2026-06-19',
    'items': ['The schedule shows the present and total headcount and accounts for full-day absences.'],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.8.1',
    'd': '2026-06-18',
    'items': [
      'Bug fix: Training modal no longer crashes when template lookup returns undefined (saveNewTraining guard added)',
      'Bug fix: Agents marked Arrived Late no longer show as OPENER OUT or CLOSER OUT in coverage panel',
      'New: Late arrivals now display as distinct blue LATE IN panel in coverage alerts showing arrival time',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.8.0',
    'd': '2026-06-17',
    'items': [
      'JSDoc comments added to all functions and components in Sections 19–32 (33 documented) — full 3-pass JSDoc coverage complete',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.7.0',
    'd': '2026-06-17',
    'items': ['JSDoc comments added to all functions and components in Sections 01–18 (95 documented)'],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.6.0',
    'd': '2026-06-17',
    'items': [
      'Full structural reorg: all 32 sections in correct order — Phase A correctness moves (fmtTime/fmtShortDate/fmtShift, loaders, DEFAULT_OUTLINE, TrainingOutline, DEFAULTS, loadBlockDefaults, BlockDefaultsEditorModal, KeywordEditorModal, DeptBucketTab group), Phase B grouping (supervisorColor, mergeNotes, sanitizeAgent, initAgent, HireCard, AddForm, AgentHistoryModal, DISC_MATRIX, parse helpers, CT data), all 32 section header banners added',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.5.4',
    'd': '2026-06-17',
    'items': [
      'Expanded changelog history back to v31.41 (Buddy Call Schema v2, Shift History, parallel training pathway, date format audit)',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.5.3',
    'd': '2026-06-17',
    'items': [
      'Record Absence: renamed Cancel to Close (semantically accurate — never undoes a saved record)',
      'Moved legacy sync controls to Settings.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.5.2',
    'd': '2026-06-17',
    'items': [
      'Hidden source badges (Teams/Email/Dump/Capture) from task input and task items — re-enable by uncommenting',
      'Dept Products: removed Sort dropdown (filters by Dept and Status already work correctly)',
      'Schedule team filter now shows supervisor names instead of color names',
      'Agent profile Edit mode: Save/Cancel buttons now appear at top AND bottom',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.5.1',
    'd': '2026-06-17',
    'items': [
      'Moved SAVE to Settings → Data tab',
      'Removed source badges from task input and tasks',
      'Strip Undone now DELETES tasks entirely (not mark-done)',
      'Removed keyboard navigation shortcuts and hint bar',
      'Removed Daily Operational Guide from Schedule (Timer Types kept)',
      'The legacy sign-in prompt displayed the app version.',
      'Supervisor full name no longer truncated in schedule',
      'Next Lunch names 50% larger font',
      'Added success and failure indicators for legacy sync.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '32.5.0',
    'd': '2026-06-17',
    'items': [
      'Combined data management, diagnostics, and changelog in one Settings screen.',
      'Removed scattered data buttons from header — replaced with single ⚙ SETTINGS pill',
    ],
  },
  {
    'v': '32.4.1',
    'd': '2026-06-17',
    'items': [
      'Deferred resolution: 30-day lookback limit prevents historical task re-injection',
      'Deferred entries consumed after inject — prevents reload re-fire',
    ],
  },
  {
    'v': '32.4.0',
    'd': '2026-06-17',
    'items': ['Retired the old periodic sync timer.', 'Restored all June features on clean v32.01 base'],
  },
  {
    'v': '32.3.0',
    'd': '2026-06-16',
    'items': [
      'Corrected how the old sync feature merged planner changes.',
      'Carry-forward max-age 7 days added',
      'Deferred resolution: deferDate <= ds (overdue tasks surface)',
      'Strip Undone by Date Range tool added',
      'Day-7 carry badge + Extend button',
    ],
  },
  {
    'v': '32.2.7',
    'd': '2026-06-16',
    'items': ['Added a restore history browser for the legacy sync feature.'],
  },
  {
    'v': '32.2.4',
    'd': '2026-06-11',
    'items': [
      'Carry-forward dedup switched to text-based (ID-based caused exponential accumulation)',
      'Cross-day done-status propagation',
    ],
  },
  {
    'v': '32.01',
    'd': '2026-06-04',
    'items': ['Last confirmed clean baseline before carry-forward corruption'],
  },
  {
    'v': '31.96',
    'd': '2026-05-29',
    'items': [
      'American date format audit: 8 raw ISO date instances replaced with fmtShortDate() (M/D/YY)',
      'Fixed in: dept training signed-off badge, upcoming hires start date, roster inactive and transfer panels, dept mode inactive and transfer dates, timer session dates in training email reports',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '31.95',
    'd': '2026-05-29',
    'items': [
      'Added a parallel new-hire training pathway.',
      'Added hire, graduation, eligibility, and hire-type fields for the parallel pathway.',
      'Added an evaluation-period badge and eligibility countdown for the parallel pathway.',
      'AgentDetail: graduation banner and Graduate to Standard Training button with confirm dialog',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '31.92',
    'd': '2026-05-20',
    'items': [
      'Baseline at DPS Master Handoff creation',
      'Full training workflow: 15-day outline, mock calls, buddy calls, eval, clear for solo',
      'Department Mode: schedule grid, coverage alerts, absence tracking, seating chart',
      'Added the Department Projects tab and audit log.',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '31.86',
    'd': '2026-05-01',
    'items': [
      'Shift History System: getShiftFor() returns effective shift from shiftHistory array',
      'Future-dated shift changes schedulable in AgentDetail (yellow SCHEDULED SHIFT CHANGES section)',
      'CoverageGrid, CoverageAlertPanel, and 7-Day Lookahead all use getShiftFor instead of direct shiftStart/shiftEnd',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
  {
    'v': '31.41',
    'd': '2026-04-01',
    'items': [
      'Buddy Call Schema v2: three behavioral dimensions scored 1-3 (Problem Navigation, Call Etiquette, Confidence in Delivery)',
      'schemaVersion field on all new buddy calls',
      'Gap penalty (issue miss rate 20%+) excluded from v2 calls',
      'v1 calls preserved and rendered separately for backwards compatibility',
    ],
    '_clSectionOpen': false,
    '_clOpen': false,
  },
];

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
