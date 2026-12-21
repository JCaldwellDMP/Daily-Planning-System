# DPS modular development (v35 architecture migration candidate)

This is a mechanical extraction of the published v34.24.4 HTML. **No application logic, storage format, security policy, appearance, or runtime behavior has changed.** The generated release file stays at v34.24.4 until the architectural release is approved.

## Develop
- Edit the corresponding source file in `src/app/`, `src/styles.css` or `src/template.html`. The v34.24.4 section headings are retained.
- `src/build-manifest.json` defines the exact original script order. The 25 app fragments form **one classic script** at build time, sharing existing lexical scope. Do not load them individually or reorder them casually. Vendor scripts are copied as-is, in their original order.
- `node tools/build-dps.mjs` generates `DPS.html` and automatically recomputes all six inline script CSP hashes.
- `node tools/build-dps.mjs --check` rejects drift between source and generated HTML.
- `node DPS-regression.mjs DPS.html dps-fake-test-data.json` runs regression checks.

## Distribute
Only `DPS.html` (and existing hosting redirect `index.html` where applicable) is needed by the deployed application. No Node, npm, server, or source files are needed on the user's computer.

## Migration constraints
The first extraction intentionally keeps the original dependency order rather than imposing ES module boundaries. Agent Detail is still a large component; reducing it requires later focused refactoring with tests. A source map/section guide is represented by the numbered file names and original section headings. Source files are authoritative; do not hand-edit generated DPS.html.

## Baseline
Published commit 24a877df8ebb4e4818e76a238e6d521e9d2c6f39; DPS.html blob e20674f754c7e92dfc27a8ed8569c64b83231b50. The extracted sources reconstruct the exact baseline bytes. Regression and browser test results should be reviewed before a version bump/publish.
