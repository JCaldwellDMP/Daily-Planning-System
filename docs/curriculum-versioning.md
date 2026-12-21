# Curriculum versions and assignments (v35.3.0)

The outline editor is the mutable current curriculum for future trainees. A trainee assigned an outline gets a deep copy of its day and step definitions inside their existing roster record. A prehire is not pinned until training starts. Existing trainee records without a snapshot capture the current outline when loaded by the new release; this cannot reconstruct a previously edited historical outline, and the UI identifies this capture source. Existing signed-off snapshots remain untouched.

## Save and reuse

Training → Outline → Saved outlines & templates:

- Name the current outline and save an immutable historical version or reusable template. Names must be unique (case-insensitive). A saved version is not changed by editing the current curriculum.
- To rebuild from scratch, enter a unique name and click **Archive & Start New**. DPS confirms the historical copy is saved before replacing the current outline with one blank Day 1, with a new stable ID and no inherited custom steps, active quizzes, or materials. Finish the new current outline before starting another trainee. A failed archive save never replaces the current outline; if the reset cannot be verified, the historical copy remains available. Existing trainee snapshots and scores stay unchanged.
- Load a saved version as the editable current outline after a confirmation. Save the outgoing draft first if its content matters. Undo remains available in the editor until leaving it.
- Select a saved day to reuse it at the end of the current outline. Day numbers are recalculated, while the stable day ID and step IDs are retained for linkage. A duplicate day ID is rejected; edit or move the existing day instead.
- Assigned trainee outlines remain unchanged by normal current-outline edits. Push to Agent explicitly modifies the selected unfinished trainee's assigned outline after confirmation. Push All can adopt the current outline, retaining off-outline records; a one-day push can update a day already in the assigned outline. Completed classroom curricula and graduated snapshots are protected from this bulk update.

## Data and rollback considerations

Named copies are stored as `dps-training-outline-versions` in the private data folder, not browser-only storage or a remote service. The usual folder save, backup, restore and conflict safeguards apply. Roster snapshots use the existing roster record properties (`trainingOutlineSnapshot`, `trainingOutlineCapturedAt`, `trainingOutlineCaptureSource`). Grades, completed dates and notes are not retroactively changed. Existing prehire custom steps are kept and new missing assigned steps are seeded at activation.

This saves outline/step definitions, not separate binary copies of teaching materials. Materials retain the existing stable day-ID links; editing a shared attachment can affect every outline version that references that day. For immutable attachment content, take a complete data-folder backup before changing those files. Avoid downgrading to a version that does not understand the new saved-outline collection after writing named copies; retain a verified backup before a release. No real records were used in the regression checks.

## Not automatic

The three-week target (13 classroom days, one mock day, one buddy day, Programming & Installation and DA/VK readiness) does not trigger graduation automatically. Trainer-confirmed readiness and actual completion remain required. v35.2.0 adds explicit quiz-history links and recent benchmark windows; see `quiz-history.md`. The training holiday calendar is separate planned work.
