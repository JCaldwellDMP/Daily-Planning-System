# Source guide

Generated HTML: `DPS.html`. The entry point and ordering are defined in `src/build-manifest.json`. Source fragments are intentionally concatenated in original order; the file extension `.jsfrag` identifies continuations that may rely on syntax or lexical scope in an adjacent file.

## Dependencies and navigation

- **01–08:** local storage and folder I/O, validation, config, data loaders, call-bank data, utilities, parsing, shared controls, and dialogs. Storage and data integrity code should be changed only with regression coverage.
- **09–14:** To-Do, Schedule, Wrap Up, Notes, Stats, Projects, Meetings. Shared page controls call planner helpers later declared in area 24.
- **15–18:** training, trainer reports and agent details, materials/curriculum, training mode.
- **19–23:** department absence/coverage, seating, management/inventory, department projects and workspace.
- **24–25:** planner core operations, root React state/layout, error boundary, startup and mount. The root owns the top-level state; do not introduce parallel storage systems.

Use exact file names below to locate a change. The original section numbers and comments remain in the source; names describe responsibility, not separate module exports.

### 01-bootstrap-local-data

- `app/01-bootstrap-local-data/01-bootstrap-validation.js`
- `app/01-bootstrap-local-data/02-folder-connection.jsfrag`
- `app/01-bootstrap-local-data/03-folder-writes-backups.jsfrag`
- `app/01-bootstrap-local-data/04-folder-restore-attachments.jsfrag`
- `app/01-bootstrap-local-data/05-folder-cleanup-store.jsfrag`

### 02-core-infrastructure

- `app/02-core-infrastructure/01-constants-version-changelog-current.jsfrag`
- `app/02-core-infrastructure/02-changelog-archive.jsfrag`
- `app/02-core-infrastructure/03-feature-flags.js`

### 03-config-persistence-loaders

- `app/03-config-persistence-loaders.js`

### 04-mock-call-bank

- `app/04-mock-call-bank.js`

### 05-utilities-data-helpers

- `app/05-utilities-data-helpers.js`

### 06-parse-helpers

- `app/06-parse-helpers.js`

### 07-shared-ui

- `app/07-shared-ui.js`

### 08-shared-modals

- `app/08-shared-modals/01-observations-history.js`
- `app/08-shared-modals/02-settings.js`
- `app/08-shared-modals/03-timer-log.js`
- `app/08-shared-modals/04-timer-note-restore.js`
- `app/08-shared-modals/05-tour-routines.js`
- `app/08-shared-modals/06-scenario-library.js`
- `app/08-shared-modals/07-scenario-import-pathways.js`
- `app/08-shared-modals/08-block-defaults-keywords.js`
- `app/08-shared-modals/09-capture-inbox-core.js` (bounded DCP intake, ledger, standalone task adapter)
- `app/08-shared-modals/10-capture-inbox-modal.js` (local Capture Inbox UI)

### 09-todo

- `app/09-todo/01-task-controls-clipboard.js`
- `app/09-todo/02-collect-tab-state-actions.jsfrag`
- `app/09-todo/03-collect-tab-view.jsfrag`

### 10-schedule

- `app/10-schedule/01-block-editor.js`
- `app/10-schedule/02-coverage-alert-panel.js`
- `app/10-schedule/03-schedule-view.js`

### 11-wrapup-notes

- `app/11-wrapup-notes.js`

### 12-stats

- `app/12-stats.js`

### 13-personal-projects

- `app/13-personal-projects/01-project-task-step-controls.js`
- `app/13-personal-projects/02-milestone-view.js`
- `app/13-personal-projects/03-project-link-copy-helpers.js`
- `app/13-personal-projects/04-projects-tab.js`

### 14-meetings

- `app/14-meetings/01-meeting-action-topic-rows.js`
- `app/14-meetings/02-attendees-teams-import.js`
- `app/14-meetings/03-meetings-tab.js`

### 15-critical-thinking-training-timers

- `app/15-critical-thinking-training-timers/01-critical-thinking.js`
- `app/15-critical-thinking-training-timers/02-training-sessions-timers.js`

### 16-agent-detail

- `app/16-agent-detail/01-agent-history-graduation-helpers.js`
- `app/16-agent-detail/02-agent-state-classroom-actions.jsfrag`
- `app/16-agent-detail/03-mock-pathways-call-actions.jsfrag`
- `app/16-agent-detail/04-buddy-eval-profile-actions.jsfrag`
- `app/16-agent-detail/05-training-report-generation.jsfrag`
- `app/16-agent-detail/06-staged-call-feedback.jsfrag`
- `app/16-agent-detail/07-training-feedback-final-emails.jsfrag`
- `app/16-agent-detail/08-profile-header-editor.jsfrag`
- `app/16-agent-detail/09-profile-summary-navigation.jsfrag`
- `app/16-agent-detail/10-classroom-progress-day-headers.jsfrag`
- `app/16-agent-detail/11-classroom-day-checklists-quizzes-materials.jsfrag`
- `app/16-agent-detail/12-mock-progress-pathways-reports.jsfrag`
- `app/16-agent-detail/13-mock-import-entry-form.jsfrag`
- `app/16-agent-detail/14-mock-call-list-edit.jsfrag`
- `app/16-agent-detail/15-mock-call-detail-view.jsfrag`
- `app/16-agent-detail/16-buddy-progress-readiness.jsfrag`
- `app/16-agent-detail/17-buddy-import-entry-list.jsfrag`
- `app/16-agent-detail/18-buddy-detail-editor.jsfrag`
- `app/16-agent-detail/19-buddy-detail-readonly.jsfrag`
- `app/16-agent-detail/20-evaluation-notes.jsfrag`

### 17-department-training

- `app/17-department-training/01-call-reviews.js`
- `app/17-department-training/02-department-training-state-actions.jsfrag`
- `app/17-department-training/03-department-training-roster-campaign-create.jsfrag`
- `app/17-department-training/04-campaign-details-training-overview.jsfrag`
- `app/17-department-training/05-selected-agent-active-training.jsfrag`
- `app/17-department-training/06-completed-training-modals.jsfrag`
- `app/17-department-training/07-material-scan-review.js`
- `app/17-department-training/08-curriculum-outline.js`

### 18-new-hire-training-mode

- `app/18-new-hire-training-mode.js`

### 19-absences-coverage

- `app/19-absences-coverage/01-absence-records-modal.js`
- `app/19-absences-coverage/02-coverage-history-queue-math.js`
- `app/19-absences-coverage/03-coverage-grid-state.jsfrag`
- `app/19-absences-coverage/04-coverage-grid-day-view.jsfrag`
- `app/19-absences-coverage/05-coverage-queue-team-lookahead.jsfrag`

### 20-seating

- `app/20-seating/01-seat-assignment-reference.js`
- `app/20-seating/02-seating-chart.js`
- `app/20-seating/03-seating-print-view.js`

### 21-agent-management-inventory

- `app/21-agent-management-inventory/01-agent-management.js`
- `app/21-agent-management-inventory/02-inventory.js`

### 22-department-projects

- `app/22-department-projects/01-department-project-bucket.js`
- `app/22-department-projects/02-department-project-overview-audit.js`

### 23-department-mode

- `app/23-department-mode/01-department-assignment-workspace.js`
- `app/23-department-mode/02-department-roster-state.jsfrag`
- `app/23-department-mode/03-department-roster-view.jsfrag`
- `app/23-department-mode/04-department-specialists-and-tools.jsfrag`

### 24-daily-planner

- `app/24-daily-planner/01-timer-logic-controls.js`
- `app/24-daily-planner/02-routine-tour-standup-logic.js`
- `app/24-daily-planner/03-task-backlog-deferral-links.js`
- `app/24-daily-planner/04-task-groups-history-schedule-links.js`
- `app/24-daily-planner/05-countdowns-snapshot-digest-logic.js`
- `app/24-daily-planner/06-snapshot-digest-ui.js`
- `app/24-daily-planner/06-growth-snapshot.js` — read-only dashboard, shared notifications and philosophy.
- `app/24-daily-planner/07-planner-state.jsfrag`
- `app/24-daily-planner/08-planner-hydration-actions.jsfrag`
- `app/24-daily-planner/09-planner-layout.jsfrag`

### 25-error-boundary-startup

- `app/25-error-boundary-startup.js`
## Timer draft boundary (v35.8.0+)

`sd.timerDrafts` contains pending records indexed by ID. `sd.timerDraftOutcomes` records approved/discarded source keys; source regeneration checks it before creating a draft. Official totals, workday reconciliation, and time bars continue to consume only `timerLogs-YYYY-MM-DD` and running timer intervals. Session creation and approval use the idempotent confirmed writer. Measured live timers and midnight stops are recorded immediately; linked training remains protected and uses the same confirmed writer with its existing attendance linkage.

Schedule opt-in uses a stable event ID across slots; routine opt-in uses routine ID and occurrence date. Routine catch-up is limited to one year and does not regenerate skipped or reviewed occurrences. Past pending routine times are preserved when its template changes. Explicit overlap review allows keeping distinct concurrent activities; an identical recorded interval can satisfy a pending draft without adding another time entry.

Automatic draft reconciliation (v35.8.1) compares committed source inputs first: schedule blocks, skipped occurrences, task association changes, draft/review maps, routines, date and timer definitions. Unrelated task note and live timer commits do not traverse historical slots or recurrence dates. Reconciliation clones the pending map at most once, returns the original state for a no-op, and preserves the existing persistence schema.
