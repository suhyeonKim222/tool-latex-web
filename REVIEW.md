# REVIEW.md — Phase Gate Audits & Verification Log (`tool-latex-web`)

## Release Gate Summary
| Phase | Scope | Status | Automated Verification | Reviewer Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | Pure CSV-to-Booktabs & BibTeX Cleaner Engines + Unit Tests | `PENDING` | Not yet run | Awaiting Phase 1 implementation |
| **Phase 2** | Split-Pane Interactive Web App & Funnel Integration | `PASS` | 49/49 Node tests, snapshots, loopback HTTP, and Chrome smoke checks | Signed off against SPEC.md §5 |
| **Phase 3** | SEO Content, Accessibility, Smoke Tests & GitHub Pages Docs | `BLOCKED` | 50/50 Node tests, three snapshots, secrets and privacy scans, and 13 HTTP 200 routes passed in the working tree | The committed tree lacks release files |

---

## Phase 1 Review Checklist (Pure Core Engines & Tests)
- [ ] Zero-dependency `package.json` (`"type": "module"`) and `.nojekyll` verified.
- [ ] `src/core/` modules have zero DOM/browser global dependencies and zero external imports.
- [ ] `node --test tests/*.test.mjs` passes 100% with `>= 25` distinct tests.
- [ ] Edge cases verified: quoted commas/tabs/newlines, `mean ± sd` / `+/-`, negative numbers, tied extrema, LaTeX special-character escaping, `siunitx` alignment/headers, nested BibTeX braces, DOI/title deduplication, `AuthorYearFirstword` key collisions, and missing required fields warnings.
- [ ] `python3 scripts/verify_snapshots.py` exits `0` (golden snapshots match & zero secrets detected).

### Phase 1 Audit Log
_Pending execution._

---

## Phase 2 Review Checklist (Interactive Web App & Funnel)
- [x] Split-pane UI works for both CSV/TSV Table and BibTeX Cleaner tabs with real-time updates.
- [x] Drag-and-drop file upload, Load Sample, Clear, one-click Copy, and `.tex`/`.bib` downloads wired cleanly.
- [x] Local-first privacy badge ("100% Client-Side • Zero Uploads") prominently displayed.
- [x] Funnel callout links to `https://suhyeonkim222.github.io/kit-latex-python/` with `target="_blank" rel="noopener noreferrer"`.
- [x] Zero external CDN requests, zero `fetch`/`XMLHttpRequest` calls in application code.
- [x] `node --test tests/*.test.mjs` (including `tests/ui-smoke.test.mjs`) exits `0`.

### Phase 2 Audit Log
**2026-12-13T08:06:10Z UTC audit — PASS.** The Phase 2 criteria in SPEC.md §5 passed against the working tree.

| Criterion | Result |
| :--- | :--- |
| Local HTTP assets | A Python HTTP server bound to loopback returned HTTP 200, the expected content type, and byte-for-byte matching content for 13 URLs. The check covered the root page, explicit HTML path, CSS, SVG, controller, samples, and all seven core modules. |
| Browser interactions | Headless Chrome 158.0.8127.108 verified split panes, keyboard tab switching, and sample loading. In both modes it exercised live edits and option changes, dropped a synthetic file, displayed warnings, checked clipboard contents and downloaded file contents, and cleared the workspace. The dropped TSV had a ragged row and the BibTeX entry lacked required fields. |
| Privacy and funnel | The privacy badge was visible. Static smoke checks found no external assets or network APIs. Chrome recorded 13 requests, all local, with zero console or request errors. The served page contained the exact destination `https://suhyeonkim222.github.io/kit-latex-python/` with `target="_blank" rel="noopener noreferrer"`. The destination was checked in the served markup without navigating to it. |
| Automated verification | `node --test tests/*.test.mjs` exited 0 with 49 passes, including five UI smoke tests, and zero failures or skips. `python3 scripts/verify_snapshots.py` exited 0 with three matching snapshots and a passing secrets scan. |

---

## Phase 3 Review Checklist (SEO, Accessibility, Docs & Release)
- [x] SEO meta tags, Open Graph/Twitter tags, and valid JSON-LD (`SoftwareApplication`, `FAQPage`) embedded in `index.html`.
- [x] Educational guides ("Pandas CSV to IEEE booktabs table", "Clean Google Scholar BibTeX for Overleaf") and FAQ published.
- [ ] ARIA tablist, accessible form labels, keyboard navigation, and mobile responsive layout verified.
- [x] `README.md` includes local preview, test commands, GitHub Pages deployment steps, and 2-minute human smoke check guide.
- [x] `node --test tests/*.test.mjs` and `python3 scripts/verify_snapshots.py` (including HTTP 200 asset check, zero-CDN, zero-secrets) exit `0`.
- [ ] `git status` clean of temporary/untracked scratch files.

### Phase 3 Audit Log
**2026-12-13T08:18:57Z UTC audit — BLOCKED.** The automated checks passed in the working tree. The release gate remains open because the branch cannot reproduce those results from its committed files.

| Criterion | Result |
| :--- | :--- |
| Node suite | `node --test tests/*.test.mjs` exited 0 with 50 passes and zero failures or skips. Coverage included quoted and ragged input, tied negative values, BibTeX duplicate recovery and required fields, SEO and JSON-LD, ARIA labels and keyboard tabs, the funnel link, and local-only assets. |
| Python verifier | `python3 scripts/verify_snapshots.py` exited 0 with three matching snapshots, a passing secrets scan, a passing external resource and network API scan across 12 site files, and 13 local routes returning HTTP 200. |
| Smoke checklist | `README.md` documents local preview, both test commands, static GitHub Pages deployment, and the two-minute checklist. Sample assertions verified `\toprule`, `\bottomrule`, three bolded table cells, removal of one duplicate BibTeX entry, and the exact toolkit link and attributes. The mobile CSS defines a one-column workspace at 760 px and below. Live mobile layout and external link navigation remain unverified in this audit. |
| Git hygiene | The index was empty of staged changes and `git diff --check` passed. The starting worktree had three modified tracked files and 17 untracked project files, including `index.html`, `.nojekyll`, the module package marker, application modules, tests, and fixtures. The ignored `scripts/__pycache__/` is generated Python cache. Running the Python verifier on an archive of `12db164` exited 1 because `index.html` was missing. |

**2026-12-13T08:20:11Z release recheck — BLOCKED.** Sign-off remains pending.

- `node --test tests/*.test.mjs` passed 50 tests with zero failures or skips, including quoted newlines, tied negative means, malformed BibTeX recovery, SEO metadata and keyboard navigation.
- `python3 scripts/verify_snapshots.py` passed with loopback access. All three snapshots matched, the secrets scan and 12-file privacy scan passed, and all 13 routes returned HTTP 200.
- `git diff --check` passed and the index was clean. The same three modified files and 17 untracked project files remained. An archive of `0ca0be6` contained no tests, and the verifier exited 1 with `index.html: expected a local project file`. A checkout cannot reproduce the working-tree results.
