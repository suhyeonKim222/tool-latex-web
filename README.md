# QuickTeX Web

QuickTeX Web is a zero-build, browser-only tool for researchers. Convert CSV or TSV data into publication-ready LaTeX `booktabs` tables, or clean and standardize BibTeX references. It runs as static HTML, CSS, and native JavaScript modules.

## Features

- Convert comma-, tab-, or semicolon-delimited data into IEEE, Nature, or minimal LaTeX tables.
- Format numeric columns, round values, align with `siunitx`, and highlight best or second-best results.
- Parse and clean BibTeX, remove duplicate references, standardize citation keys, sort entries, protect special characters, and report missing required fields.
- Work in a split-pane editor with live previews, sample data, file drop or selection, copy, and `.tex` / `.bib` downloads.
- Use the keyboard-accessible tabs and responsive layout on desktop or mobile.

## Privacy by architecture

Input is processed in browser memory by the local JavaScript modules. The project has no application server, upload endpoint, analytics, telemetry, external CDN, or network API calls. CSV, TSV, and BibTeX contents are not sent off-device by the app. The page includes an optional link to the related toolkit; opening it navigates to that external site, but does not transmit the editor contents.

## Run locally

No install or build step is needed. From the repository root, start Python's standard-library static server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/>. Stop the server with Ctrl+C. Serving over HTTP supports native ES module loading in the browser.

## Automated checks

Node.js and Python 3 are used for local verification; there are no npm dependencies.

```sh
node --test tests/*.test.mjs
python3 scripts/verify_snapshots.py
```

The Node suite covers the pure conversion engines, edge cases, snapshots, and UI markup. The Python verifier checks golden snapshots and secret safety, scans the site for external resources and prohibited network APIs, and serves local files briefly to confirm their HTTP 200 responses.

## Deploy on GitHub Pages

The repository is already structured for static hosting: `index.html` is at the root, `.nojekyll` is present, and the app uses relative local assets. There is no build command or deployment workflow to configure.

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select the deployment branch and **/(root)** as the folder, then save.
5. Wait for Pages to publish the site and open the URL shown in the Pages settings.

For a project site, GitHub Pages serves the repository root at its project URL; the relative asset paths work under that URL. Re-run the automated checks after changes before publishing.

## Related toolkit

For publication-grade vector figures and Overleaf manuscript starter templates, visit [`kit-latex-python`](https://suhyeonkim222.github.io/kit-latex-python/).

## Two-minute human smoke check

After opening the local preview or deployed site:

1. **0:00–0:20** — Confirm the page loads, the privacy badge is visible, and both CSV/TSV and BibTeX tabs are available.
2. **0:20–0:50** — In the table tab, load the sample. Check that a LaTeX table appears; change a style or option and confirm the preview updates.
3. **0:50–1:20** — Copy the table output and download the `.tex` file. Confirm the copy status appears and the downloaded file contains LaTeX.
4. **1:20–1:50** — Switch to BibTeX, load its sample, and confirm formatted references and any diagnostics appear. Download the `.bib` output.
5. **1:50–2:00** — Resize to a narrow/mobile viewport, check that the workspace remains usable, then confirm the toolkit link points to the expected destination.

This is a quick manual usability check; it complements the automated tests and does not replace them.
