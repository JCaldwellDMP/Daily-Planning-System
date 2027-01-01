# DPS Capture Protocol (DCP) v1.0 — proposed wire contract
2026-12-30 | DCP 1.0 implementation specification; Phase 4A scope below, later adapters reserved
Companion: DPS-Capture-Inbox-technical-audit-2026-12-30.md
This protocol is provider-neutral. Constantine is the initial producer; future approved assistants can produce the same format. A package carries proposals, never trusted commands. DPS does not contact an AI, website, bot, or server.

## Envelope
One UTF-8 JSON object. Allow leading/trailing whitespace, optional BOM and a single complete JSON-marked or plain code fence if the user copied it; no prose around object, arrays as root, multiple documents, comments, or embedded command text. All object keys must be unique, including nested keys. JSON only; no eval, dynamic code, markdown-to-HTML or automatic network requests.

Required root keys:
- protocol: exact "DCP".
- version: exact string "1.0".
- source: plain descriptive producer label, e.g. "Constantine" (1–64 characters; source does not grant authority).
- package_id: stable unique opaque ID (8–128 characters, letters, digits, underscore, hyphen, colon; prefix pkg- recommended).
- created_at: ISO-8601 timestamp with explicit Z/offset; null if actual timestamp is unavailable. Do not manufacture precision.
- captures: nonempty array, max 100; each element is one proposed operation.

Recommended v1 limits: 256 KiB UTF-8 per pasted package after stripping optional wrapper, JSON depth 12, max string 4000 characters (notes/body), title/hints 240, field-specific counts, no dangerous prototype keys (__proto__, prototype, constructor) at any depth. Reject duplicate keys before trusting parsed object. Parse once per explicit preview/save, not automatically on every keystroke. Use rendering as text (no HTML/href). Reject unknown root/row keys, unknown payload keys, invalid type/action and prohibited operations; never preserve raw rejected text or execute unknown content. Apply strict bounds before canonical comparison. A malformed envelope/oversize/duplicate-key input rejects whole package; well-formed bad rows produce safe error codes so valid independent siblings can still be imported after review.

## Capture object
Required: capture_id, type, action, payload. Optional: group_id, depends_on, corrects_capture_id.
- capture_id: stable globally unique opaque ID, same syntactic bounds as package_id, cap- prefix recommended. Do not regenerate for a retry, re-export or repackaging. Generate new ID for genuinely new proposal or correction. Package ID similarly stable on exact retry; use new package ID if content changes.
- group_id: nullable opaque ID, groups related conversation captures; does not make them one transaction or replace idempotency.
- depends_on: array of distinct capture IDs (max 10); omit or [] when none. Explicit dependency can refer to earlier receipt or earlier/later in same package; reject cycles, own ID and impossible dependency, hold unknown ones for local review. Applied, routed or linked outcomes are not interchangeable: only a resolved native identity of the necessary type satisfies a dependent operation. Never fabricate parent ID.
- corrects_capture_id: nullable original capture ID; must differ from new ID. Original proposal immutable; user reviews supersession or native correction.
- payload: object of permitted fields for type/action below. Optional nullable fields mean unknown/no requested value, NOT erase existing native field. Omit fields not specified. Strictly distinguish requested change vs missing information. Empty string does not silently clear a stored value; native editor can handle deliberate clearing on user confirmation.
- Dates are valid local calendar YYYY-MM-DD; times 24-hour HH:mm, end 24:00 accepted only for an interval ending at midnight with start earlier. Specify absolute dates if known; use null when ambiguous. Date for task list assignment vs due_date are different. Do not infer time zone or round event minutes; if relative date cannot be confidently anchored, capture title/notes with date null and hold for user. Positive integer duration_minutes, 1–1440; exactly equals end minus start where both supplied. Never backdate/current date from app-selected day. Overnight/timezone/DST ambiguity merits local review, not implicit normalization.

## Allowed type/action and payload fields (v1 reserved contract)
Recognized wire operation is not a guarantee of implementation. Phase 4A implements intake and proposed task/create adapter only; other rows can be retained as pending local review until safe adapter built. Every field below is optional/nullable unless marked required for meaningful proposal. A syntactically sound but incomplete proposal can be held for review; invalid typed values rejected. Required-row meaningful content: at least title/body/hint/interval matching operation, otherwise reject as empty. Keys not listed are not accepted. No internal IDs submitted by AI; only locally selected target references.

| type/action | payload fields | ready conditions / permission |
|---|---|---|
| task/create | title (required), date, due_date, priority (low/medium/high), notes, project_hint, parent_hint | title and plan date, resolved optional parent/project; standalone first slice |
| task/update | task_hint (required), date, title, due_date, priority, notes, project_hint | choose authoritative local record and show before/after |
| task/complete | task_hint (required), date, notes | explicit local confirmation |
| master_task/create | title (required), date, due_date, notes | create one master; children separate task/create rows depend on it |
| calendar_event/create | title (required), date, start_time, end_time, duration_minutes, task_hint, notes, timer_requested (boolean), timer_hint | valid exact interval, resolve task, duplicate/overlap; one native event |
| calendar_event/update | event_hint (required), date, target_date, start_time, end_time, duration_minutes, title, notes, timer_requested, timer_hint | choose existing event; before/after and timer-draft impact |
| project/create | title (required), project_kind (personal/department), notes | local review of project kind and potential duplicates |
| project/update | project_hint (required), project_kind, title, notes | native local editor/explicit confirmation |
| project/complete | project_hint (required), project_kind, notes | project completion explicit native sign-off |
| timer_session/create | date, start_time, end_time, duration_minutes, timer_hint (required), title, notes, project_hint, task_hint, related_event_capture_id | native draft only; full interval, local category, links; related event uses same native draft not a duplicate |
| workday_correction/propose | date, clock_in, lunch_start, lunch_end, clock_out, no_lunch (boolean), notes | existing date/actual punches, native before-after proposed correction; never set attendance/payroll approval; null means unspecified not delete punch |
| meeting_note/create | meeting_hint, topic_hint, date, body (required) | local target, append only after explicit review; actions as separate tasks |
| training_session/propose | title (required), date, start_time, end_time, duration_minutes, training_hint, notes | native session review and local attendee selection, no employee IDs/attendance claims/evaluation |
| reflection/create | title, date, body (required), reflection_kind (observation/reflection/improvement/feedback) | local personal-development/notes route; no employee evaluation |
| routine/propose | title (required), routine_hint, date, start_time, end_time, notes, timer_requested, timer_hint | native editor; user chooses occurrence vs series, recurrence never guessed |
| deletion_request/propose | target_kind (task/project/calendar_event/meeting/routine/timer_session), target_hint (required), date, notes | reminder/link to native target only; cannot perform delete |

Unsupported everything else; specifically reject record deletion commands, payroll approvals, timer/clock start-stop, official timer approval, settings changes, export, credential access, employee evaluation, attachments, URLs as actions, automated network access. Treat hint/text as literal, not URL or instruction to DPS. Sensitive text cannot reliably be identified solely from JSON; ask user to avoid it before entering AI and show privacy guidance. Initials/aliases can still identify people; only use permitted minimal alias or keep sensitive association out of package and select locally.

## Examples (fictional)
One conversation can create unrelated captures and connected records. This example is valid proposed wire format; complete task and calendar times illustrate native resolution; other operations need local review.

```json
{
  "protocol": "DCP",
  "version": "1.0",
  "source": "Constantine",
  "package_id": "pkg-example-20261230-001",
  "created_at": "2026-12-30T16:45:00-06:00",
  "captures": [
    {
      "capture_id": "cap-example-20261230-001",
      "type": "task",
      "action": "create",
      "group_id": "grp-example-001",
      "payload": {
        "title": "Prepare practice workshop outline",
        "date": "2026-12-31",
        "due_date": "2027-01-04",
        "priority": "medium"
      }
    },
    {
      "capture_id": "cap-example-20261230-002",
      "type": "calendar_event",
      "action": "create",
      "group_id": "grp-example-001",
      "depends_on": ["cap-example-20261230-001"],
      "payload": {
        "title": "Practice workshop planning",
        "date": "2026-12-31",
        "start_time": "09:00",
        "end_time": "09:30",
        "duration_minutes": 30,
        "timer_requested": true,
        "timer_hint": "Meetings"
      }
    },
    {
      "capture_id": "cap-example-20261230-003",
      "type": "reflection",
      "action": "create",
      "payload": {
        "date": "2026-12-30",
        "body": "Identify one way to make practice instructions clearer.",
        "reflection_kind": "improvement"
      }
    }
  ]
}
```

A correction gets new package/capture ID and corrects_capture_id. For example, if the earlier workshop task date was wrong, propose task/update with a task_hint and new date. DPS finds original resolved native target locally, compares current state, and requires explicit review; if original still pending, offer replacing proposal without creating two tasks. Repeating the exact prior package must not create any records.

## Receipt (optional, user-mediated)
DPS can copy minimal DCP receipt text only on user action. No record titles, notes, native IDs, file path, employee names, project data or timecard values. Shape:
```json
{
  "protocol": "DCP-RECEIPT",
  "version": "1.0",
  "package_id": "pkg-example-20261230-001",
  "received_at": "2026-12-30T16:48:00-06:00",
  "captures": [
    {"capture_id": "cap-example-20261230-001", "status": "applied"},
    {"capture_id": "cap-example-20261230-002", "status": "pending_review", "code": "ADAPTER_PENDING"},
    {"capture_id": "cap-example-20261230-003", "status": "pending_review", "code": "LOCAL_DESTINATION"}
  ]
}
```
Proposed fixed status/code vocabulary: pending_ready, pending_review, pending_local, routed_native, applied, linked_existing, dismissed, rejected, conflict, save_pending. Reason codes: INVALID_ROW, UNSUPPORTED_OPERATION, MISSING_FIELD, LOCAL_DESTINATION, ADAPTER_PENDING, DUPLICATE_ID, ID_CONTENT_CONFLICT, POSSIBLE_DUPLICATE, STALE_TARGET, DEPENDENCY_PENDING, SAVE_PENDING. No free-text errors in receipt. Pending means DPS received it, NOT applied. Routed native means destination draft/proposal exists, NOT approved official record. Receipt generated only from verified persisted ledger state; sample mode clearly temporary/no durable receipt. Assistant may mark transport acknowledged only upon user confirmation/receipt, never assume import worked. If receipt absent, preserve same IDs when re-exporting. Repeated receipt is safe. Never need user to export DPS database to assistant.

## v35.11.0 implementation scope
Phase 4A intake, history, local Quick Capture, standalone task creation, duplicate review and minimal saved receipts. Other recognized proposals remain pending local review and native navigation, with no automated schedule/timer/project/workday/training changes. Configurable opt-in shortcut choices Alt+Shift+I or Alt+Shift+C; Ctrl+Enter saves Quick Capture. Limits: 5,000 captures, 2,000 packages, 8 MiB serialized ledger; 25 batch selections and first 200 matching rows, searchable. No auto-expiration. An explicit task clear retains the ledger; older full restores can roll it back. The assistant instructions are not installed by DPS.

## v35.12.0 development checkpoint (not final)
Reviewed master_task/create and child task/create use stable native IDs. Exact parent hints require local selection. A dependency must resolve to the native master. No project or meeting is created or inferred.

For task/update and task/complete, the plan date filters the exact task hint. Choose the dated native ID after reviewing before and after values. Updates use the native linked-task helpers for title, priority, due date and notes. Completion uses native completion history at confirmation time. Completion notes remain on the proposal. Null fields never clear data.

Calendar creation accepts an exact start with end or duration on the native quarter-hour grid. Choose an exact eligible task by source date and ID, or supply a resolved task dependency. Calendar updates require a contiguous, consistent event with a stable dcpEventId. The date identifies the source and target_date specifies a move. Linked task titles remain authoritative. Confirm distinct overlaps explicitly. Matching occupied entries block duplicate writes.

Each decision is checked again before the native record and ledger outcome are saved together. Replaying a completed capture does not apply it again. Missing or conflicting destinations, fragmented or unidentified events, unsupported times, timer-linked edits, timer requests, corrections and cross-bundle operations stay pending for native review.

### Phase 4B dependency and save checks

Conflicting bodies for one capture ID cannot supply a destination. Keep the original history if present, retain only conflict metadata for competing new bodies, and leave dependent proposals pending. Independent proposals remain available. A cycle (including a self-reference), unknown dependency, or incompatible target never authorizes a write. Resolve conflicts with new, distinct IDs and reviewed references. Retry an unchanged package with the original IDs.

A save checks the ledger and every changed planner collection, including removed keys and completion history, before and after flushing the shared bundle. After a failed write, use **Retry saving current data**. The in-memory change may already be visible. A saved receipt requires a successful flush.

## v35.13.0 hierarchy extension (reviewed application)

DCP 1.0 remains the envelope version. The following additional operations are accepted in v35.13.0; older builds reject them. All require exact project_hint and project_kind (personal or department). No internal IDs.

| Operation | Additional payload fields |
|---|---|
| objective/create | title (required), notes |
| objective/update | objective_hint (required), title and/or notes |
| milestone/create | title (required), objective_hint (optional), notes |
| milestone/assign | milestone_hint (required), objective_hint OR unassign: true |
| task/create_in_project | title (required), milestone_hint, objective_hint, parent_hint, notes |

For project tasks, objective_hint and parent_hint require milestone_hint. Omit objective_hint for unassigned milestones. These proposals require explicit confirmation in Capture Inbox. Exact unique active project, objective and milestone hints are required. Duplicate titles, corrections, ambiguous destinations, completed milestones receiving new steps, remain pending. A parent_hint identifies an exact unique open milestone task for nested subtask creation. A single applied objective, milestone or milestone task dependency may narrow an exact destination. Project changes are flushed before the capture ledger is acknowledged; a fingerprint-bound project marker supports recovery if the ledger save is interrupted. Receipts require a successful flush and a visible native target. Browser and failure-injection verification remain required before release.

## v35.14.0 Checkpoint 1: opt-in new-project package contract (development only)

DCP 1.0 remains the envelope version. Legacy packages, including advisory `group_id`
and reserved standalone `project/create`, retain their v35.13.0 behavior.

A dedicated new-project package opts in with **one** `project/create` root containing
`import_mode: "hierarchy"`, a nonempty `title`, explicit `project_kind`, and
`group_id`. The root has no dependency or correction. Do not put the marker on
individual child captures. All other captures in that package must participate in
this same project graph; keep independent work and other projects in separate
packages. The existing 1–100 capture and 256 KiB limits still apply.

Each child uses exactly one `depends_on` entry: the immediate parent's capture ID
from this package. All rows share the root's group ID, and each child repeats the
root's exact `project_hint` and `project_kind`. Exact hints are case- and
whitespace-normalized as in v35.13.0; IDs, not titles, establish parentage.

| Child | Required immediate parent | Hint requirements |
|---|---|---|
| objective/create | project | project hint |
| milestone/create | project or objective | objective hint only for objective parent |
| task/create_in_project (standalone task) | project | no milestone/objective/parent hint |
| task/create_in_project (milestone task) | milestone | milestone hint and objective hint only if milestone is assigned |
| task/create_in_project (nested subtask) | milestone task | parent task, milestone, and objective hints where applicable |

The pure plan builder validates the graph and produces parent-first, depth-first
nodes with stable sibling order from the package, including capture ID, parent ID,
kind, depth, title, notes, objective/milestone/task ancestor capture IDs where
applicable, and each row's fingerprint. These are proposal identities, not native
DPS record IDs. A department bucket is **not** specified by the producer: a local
reviewer will select the destination in a later checkpoint. Standalone task
subtasks are outside this release's scope.

Whole-package opt-in validation fails closed for invalid rows, multiple roots,
mixed groups/unrelated operations, missing or multiple dependencies, cycles,
wrong parent kind, contradictory hints and duplicate normalized titles (same
kind/parent; milestone names unique across the proposed project). It never falls
back to partially accepting an invalid opt-in package. Ordinary non-opt-in DCP
packages keep their existing per-row handling.

A valid plan can enter the existing Capture Inbox ledger as pending review.
**Checkpoint 1 does not create or update any native project records, apply an
entire package, select a department bucket, or issue applied receipts.** The root
remains unsupported for native execution and all child dependencies remain
unresolved. The existing ledger remains schema version 1; the computed plan is
derived from proposals and is not a new native persistence format. Future
checkpoints will implement locally reviewed creation, data fields for historical
work, full preview and batch confirmation, persistence/reconciliation and
durable receipts. Do not use this development contract in production.

### Minimal fictional package example
```json
{
  "protocol": "DCP",
  "version": "1.0",
  "source": "Constantine",
  "package_id": "pkg-fictional-project",
  "created_at": null,
  "captures": [
    {
      "capture_id": "cap-fictional-project",
      "type": "project",
      "action": "create",
      "group_id": "grp-fictional-project",
      "payload": {
        "title": "Fictional project",
        "project_kind": "personal",
        "import_mode": "hierarchy"
      }
    },
    {
      "capture_id": "cap-fictional-objective",
      "type": "objective",
      "action": "create",
      "group_id": "grp-fictional-project",
      "depends_on": ["cap-fictional-project"],
      "payload": {
        "project_hint": "Fictional project",
        "project_kind": "personal",
        "title": "Fictional objective"
      }
    }
  ]
}
```

## v35.14.0 dedicated new project packages
One package may explicitly opt into hierarchical new-project creation by using
one project/create root with import_mode: "hierarchy", project_kind (personal
or department), title, optional notes and created_date. Give every capture
the same non-null group_id, and every child exactly one depends_on pointing
to its immediate parent. Every child supplies the same project_kind and
project_hint matching the root title. Objectives are optional. Milestones
belong to the root or an objective (include objective_hint); milestone tasks
use task/create_in_project with milestone_hint and any objective_hint;
subtasks use the same action with the parent_hint as well. A direct project
task does not have a milestone_hint; direct project task subtasks are not
supported. Do not supply internal DPS IDs or department bucket IDs.
Milestone and project-task/step/subtask rows can provide created_date,
due_date, completed (boolean), completed_date (date only), completed_at
(actual ISO timestamp with offset). Dates must not contradict one another;
completion dates require completed: true. Unknown completion times are not
invented. Objective progress is derived. Project is created active; no merge
or overwrite. Dates/notes are preserved as explicitly supplied. Duplicate
normalized titles in a native sibling scope (milestones project-wide) are
rejected. The whole package is reviewed in Capture Inbox, with the local
department bucket selected by the user and one confirmation. A native
project is saved first; only then are all its capture ledger rows applied.
Exact saved graphs with matching fingerprints are recoverable. Edited or
partial graphs and reused/conflicting IDs are blocked. The ordinary
v35.13.0 DCP adapters and advisory grouping are unchanged.

## v35.15.0 terminology proposals
The existing DCP 1.0 envelope supports these reviewed operations:
- `terminology/create`: required `term`, `definition`; optional `aliases` (array), `category`.
- `terminology/update`: required `term_hint` (exact active term, alias or ID); at least one of `term`, `definition`, `aliases`, `category`.
- `terminology/request_delete`: required `term_hint`; optional `notes` (reason).
- `deletion_request/propose`: `target_kind: "terminology"`, exact `target_hint`, optional notes.
All operations enter review. No groups, dependency links or corrections. No delete/approve/archive operation is exposed in DCP. The library owner separately approves an archive; history and restoration remain available. An active reference export contains only terms, definitions, aliases and categories. It is never sent automatically.

## v35.17.0 existing-project reviewed operations
- `project/update`: exact `project_hint` and `project_kind`; `title` and/or `notes` (description).
- `project/complete`: exact project; requires completed items and descendants before explicit sign-off.
- `milestone/update`: exact project, `milestone_hint`, assigned `objective_hint` when applicable; title, notes and/or due_date.
- `milestone/complete`: same exact path; requires completed steps and descendants.
- `task/update_in_project`: exact project and task_hint, with milestone_hint, objective_hint and parent_hint where applicable; title and/or notes.
- `task/complete_in_project`: same exact path; requires completed direct children before explicit completion. Completing the final milestone step updates the milestone completion, consistent with native rules.
Unsupported groups, corrections or dependencies, ambiguous matches, duplicate sibling names, incomplete descendants and stale previews stay unapplied. A durable capture marker supports receipt recovery even after rename. No bulk or automatic update/overwrite.
