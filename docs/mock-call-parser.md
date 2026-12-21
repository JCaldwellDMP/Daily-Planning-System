# DPS mock-call Markdown import contract (v35.0.1)

Reconstructed from `src/app/04-mock-call-bank.js` and the regression checks, not the historical handoff. The import preview reports errors and warnings; verify the preview before applying it. Do not invent missing technical facts or overwrite an existing scenario without reviewing the proposed merge.

## File format

Use UTF-8 Markdown. A full bank may have one optional level-one title and metadata:

```markdown
# DMP Mock Call Bank
**Version:** 1.0
**Date:** YYYY-MM-DD
**Target Queue:** Programming & Installation

## Mock Call #1 - Scenario Title
**Difficulty:** Basic
**Training Source Day(s):** 1
**Panel / Product:** [product]
**Caller Persona:** P1 - Open Book
**Continuity Group:** [optional shared identifier]

### Opening Statement
> [caller opening]

### Fault Setup
[verified setup]

### Expected Solution / Acceptable Outcome
[verified resolution]

### Evaluation Intent
[skills to observe]

### Technical Verification Status
[verification status]
```

Each scenario requires its own exact `## Mock Call #N - Title` heading; the number is 1–30 and unique. Difficulty, Panel / Product, Caller Persona, Opening Statement, Fault Setup, Expected Solution / Acceptable Outcome, Evaluation Intent, and Technical Verification Status are required. Training Source Day(s) is supported; Continuity Group is optional (the parser warns if #13 is not linked to #3). The header metadata is optional; bank metadata is retained when the title and Version are supplied.

All recognized level-three headings (exact spelling):

- Opening Statement
- How the Seasoned Caller Should Play It
- Volunteer Initially
- Only If Asked / Properly Discovered
- Do Not Volunteer
- Misleading / Incorrect Caller Information
- Tests Available
- Required Hardware / Capabilities
- Fault Setup
- Expected Solution / Acceptable Outcome
- Evaluation Intent
- HubSpot Expectation (also accepts Hubspot Expectation and WinTouch Expectation)
- Reset / Reuse
- Technical Verification Status

Personas P1–P10 map to the in-app persona library. Join codes with `+` (for example `P1 - Open Book + P3 - New to DMP`). Unrecognized personas or headings and Needs Verification produce warnings. Hardware text is retained; recognized DA, RL, Network, Cellular, Prior HubSpot/WinTouch, Pictures and live testing phrases may also populate normalized capability flags. Unrecognized fields are not guessed.

## Pathway block

Optional, after all scenario blocks; may also be imported alone:

```markdown
# Approved Pathway Variants
- **Developing A:** 3 → 1 → 5 → 29 → 30
```

Use level Developing, Typical, or Strong and variant A, B, or C. A complete set has nine lines. Numbers may be separated by `→`, `->`, or commas. The example illustrates syntax only, not an approved full route. `STANDARD_PATHWAYS` contains the actual routes; existing variant edits are not automatically replaced. All standard routes end #29, #30. #28 is optional practice; a legacy Write-Off difficulty label on a non-final call is retained as source text but generates a warning and does not set its write-off flag. Pathway warnings include missing final pair, duplicate or out-of-range numbers, #13 preceding #3, invalid level and incomplete variant count.

## MachForm mock evaluation email import

Paste the original plain-text email including tab-separated labels and values. Both WinTouch and HubSpot ticket labels are accepted; display wording follows call date before/on December 2, 2026. Ratings are read from explicit grade lines associated with ticket case number or call resolution (Great Work, Good Work, Needs Work, including supported short forms). Missing/unrecognized grades, resolution or duration remain unrecorded. An explicitly graded logged call counts toward reports; an ungraded call or pending pathway slot does not. A matching pending slot may be populated by import; a logged record is not silently overwritten. Existing saved records are not modified by the parser correction.

Run `node DPS-regression.mjs` after any syntax or grading change. Use only fictional inputs and review the preview before applying a bank to real data.
