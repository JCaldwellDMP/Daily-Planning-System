# DPS modular development — v35.0.0

DPS remains a React application distributed as **one standalone `DPS.html`**. The source tree is now divided into 25 numbered feature areas, with 93 implementation files. The source manifest defines the build order; no ES module imports or extra runtime files are required.

## Quick start

1. Locate the feature area in `src/app/` (see the [source guide](src/ARCHITECTURE.md)).
2. Edit the appropriate source file. Do not hand-edit the generated `DPS.html`.
3. Run `node tools/build-dps.mjs` to regenerate HTML and all six inline script CSP hashes.
4. Run `node tools/build-dps.mjs --check` to verify every application file is included exactly once, validate script syntax, and reject stale generated output.
5. Run `node DPS-regression.mjs DPS.html dps-fake-test-data.json`.
6. Commit source and generated output together. GitHub Actions validates the build, regressions and an isolated Chromium smoke test.

For troubleshooting a generated HTML line number, run `node tools/build-dps.mjs --map` to print the corresponding source file ranges. Node is required for development only; running DPS does not require Node, npm, a build tool, or a local server.

## Source organization and boundaries

- `src/app/`: independently parseable classic JavaScript files (`.js`) and clearly named ordered continuation fragments (`.jsfrag`). A continuation fragment preserves the original surrounding function, closure, data literal or React render expression. It is **not** executable on its own.
- `src/build-manifest.json`: authoritative script and fragment order. The app's fragments concatenate into a **single** classic script, preserving original scope and evaluation order. Do not reorder them or try to import them individually.
- `src/styles.css`, `src/template.html`: styles and HTML shell. Vendor bundles under `src/vendor/` are unchanged; the small early error handler remains separate.
- `tools/`: reproducible assembly, migration parity proof and smoke testing.
- `DPS.html` and `index.html`: distribution artifacts. Existing data folders, saved handles, backup formats, and storage keys are unmodified.

## Migration verification and future work

The v35 release is a mechanical source separation, **not a logic rewrite**. Run `node tools/verify-v35-migration.mjs` with the baseline commit available to verify that generated output differs only in version, changelog and its CSP hash. The largest app source file is 1508 lines. The original large AgentDetail component now has named classroom, mock, buddy, evaluation and profile fragments; its runtime state and closures are unchanged. Extracting those pieces into independent React components or ES modules is a separate, incremental refactor, not part of v35.0.0.

Baseline: v34.24.4, commit `24a877df8ebb4e4818e76a238e6d521e9d2c6f39`.

## v35.14.2 maintenance checkpoint (2027-01-01)

- Timer-versus-punch discrepancies remain visible and may be acknowledged per date before marking the personal timecard submitted/approved. Acknowledgments are optional pay-period metadata and are invalidated by a change to the relevant punches or discrepancy intervals; no punch or timer history is changed by acknowledgment.
- Missing, open, invalid, midnight-review and unconfirmed past leave records require correction. Other reconciliation warnings retain the explicit review confirmation. Official employer payroll is separate.
- Discrepancy detail shows measured intervals and outside durations (including Away as non-work). Safe trimming is explicit and retains the original interval on the corrected timer record. Whole-outside, uncertain, running, reviewed, training-linked, split or conflicting records cannot be automatically trimmed.
- Planner date selector stays open when changing days. Workday Log and Timecard follow the selected date; Stats preset ranges anchor to the selected historical day (future dates cap at today). Live clock/actions, timer controls and date reminders retain real-time semantics.
- The selected date's first clock-in, last clock-out and net are displayed under the live Workday Clock. Away cannot start while clocked out. The existing stop-all-timers behavior at clock-out is retained.
- No new data migration required; previous pay-period records without acknowledgment metadata remain valid. No data deletion, automatic trim, or modification of a real user backup was performed.
- Broader Timecard workflow/PTO management and terminology library redesign remain separate.
- Local build verification and all 248 regression tests pass including expanded synthetic assertions; actual browser smoke pending because the local Chromium binary is missing. Do not publish until review-branch browser verification and separate release approval.

## v35.15.0 — terminology library development
- Capture Inbox → Terminology Library: add, edit, search, flag deletion, approve archive, restore, and inspect audit history. Local reference terms are matched using normalized whole phrases and aliases. No external transmission.
- Reviewed DCP and quick-capture terminology proposals; no autonomous record deletion. Full library import is non-destructive and rejects conflicting identities/aliases. Existing planner sessions without a library remain compatible.
- The library is part of the planner snapshot; task clearing and legacy restore retain terminology. Conflicting restore data is blocked rather than overwriting history.
- Local regression: 254/254. Browser review required before publication. Main remains v35.14.2.

## v35.16.0 — timecard workflow development
- View: 14-day period table and five key metrics. Edit: day punches and deadline exceptions. Review & approve: existing warnings, discrepancy acknowledgment, deadlines and explicit submission/approval status. PTO / holidays: period-wide leave list, date selection and native add/edit/remove (including classification and label).
- Existing workday validation, timer reconciliation, pay-period status rules, punches and leave calculation remain authoritative; editing uses the existing guarded workday editor.
- Browser acceptance cases cover both normal desktop viewports, narrow screen fallback, submission after discrepancy review, return to timecard and leave center add/edit/remove.

## v35.17.0 — existing-project Capture updates
- Review exact existing project title, milestone, task or subtask paths with before/after preview; reject ambiguous names and duplicate siblings.
- Explicit completion is limited to records whose required descendants are already complete. Completing the final milestone step follows native progress rules; subtask completion does not infer a parent completion.
- Stable capture markers recover already-saved operations after project rename. Existing project-first / ledger-second durable commit rules apply. No bulk overwrite or deletion.
- Local regression 258/258. Review-only candidate; separate browser and release approval required.

## v35.18.0 — guided resolution and workflow reliability (review candidate)
- Historical copy/restore conflicts display saved and current exact identities; current records can be reviewed on their own date. Explicit independent copying may detach only missing master links from new copies, not original tasks or historical snapshots. Restore still fails closed.
- Cross-date timer reset opens the running date rather than mutating either date; reset remains separately confirmed. Batch workday conflicts allow refreshing an individual row or explicitly retaining its proposed values for validation and save. Unrelated rows stay intact.
- Absence, inventory and deadline-exception drafts receive discard protection; selected form validation is inline. Failed planner save/backup offers a retry of the folder operation only, without duplicate downloads. Existing file conflict/restore guards remain.
- Reviewed report and clipboard paths: retain rich-to-plain-to-manual fallback; prevent stacked manual copy dialogs and distinguish report preparation failures. No new storage migration or external transfer.
- Testing is exclusively synthetic; never request or use personal data or backups. Publication requires separate approval.
