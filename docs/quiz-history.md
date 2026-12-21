# Quiz-history linkage and recent benchmarks (v35.2.0)

## Benchmark rules

- Default is up to the 10 most recent **earlier scored trainees**, selectable to 6 in the classroom tracker and Quiz Score History. The non-private size preference is included in backup/restore.
- Recency is the recorded start date, fallback scheduled start date, then signed-off date. For an individual's historical comparison, the cohort must start strictly earlier than that trainee; equal-start cohorts and later trainees are not used. Missing/invalid dates and missing/impossible scores are excluded; a real zero is included. If fewer valid earlier quiz scores exist, use those available. An unknown start date or no valid prior score means no benchmark badge.
- Each distinct quiz has a history identity; the dedicated Final Quiz is its own identity. The same trainee is counted at most once per identity. If there are multiple recorded attempts under a linked identity, a single score in their assigned active outline takes precedence over an off-outline historical attempt. Ambiguous duplicate scores are not guessed or counted.
- Badge thresholds remain the existing ±3 percentage-point band around the rounded peer average. The overview panel lists history by quiz identity, including scores on older and off-outline days, not just current display numbers. Each row's badge uses earlier peers; the header reports the latest available reference average.

## Moving quizzes when combining lessons

Training → Outline → expand the destination day → Quiz history links. For a quiz step that is genuinely the same content as an earlier quiz, select that historic identity. New quizzes default to their own independent identity. Do not link unrelated assessments.

Example: after combining lessons 7 and 8, make two quiz steps (or a regular quiz plus a custom quiz) and explicitly choose the original Day 7 regular quiz identity for one and Day 8 regular quiz identity for the other. Historical labels come from saved outlines, assigned snapshots and stored grades; older records without an outline use stable legacy day IDs, typically `day:d_07` / `day:d_08` for the old positional day IDs. Confirm the labels/IDs before assigning. Remove or disable the superseded duplicate quiz in the current template before linking; DPS refuses two current quizzes sharing a history identity. Old grades stay in the original trainee records; nothing is migrated or renamed. Saved versions and existing pinned trainees are not edited.

Only current definitions and future assignments are affected by ordinary link edits. Push to Agent is an explicit assignment change; completed curriculum history remains protected. A saved version does not duplicate binary attachments. No real data was used in validation.
