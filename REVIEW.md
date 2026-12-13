# REVIEW.md — Phase Gate Audits & Verification Log (`tool-latex-web`)

## Release Gate Summary
| Phase | Scope | Status | Automated Verification | Reviewer Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | Pure CSV-to-Booktabs & BibTeX Cleaner Engines + Unit Tests | `PENDING` | Not yet run | Awaiting Phase 1 implementation |
| **Phase 2** | Split-Pane Interactive Web App & Funnel Integration | `PENDING` | Not yet run | Awaiting Phase 2 implementation |
| **Phase 3** | SEO Content, Accessibility, Smoke Tests & GitHub Pages Docs | `PENDING` | Not yet run | Awaiting Phase 3 implementation |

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
- [ ] Split-pane UI works for both CSV/TSV Table and BibTeX Cleaner tabs with real-time updates.
- [ ] Drag-and-drop file upload, Load Sample, Clear, one-click Copy, and `.tex`/`.bib` downloads wired cleanly.
- [ ] Local-first privacy badge ("100% Client-Side • Zero Uploads") prominently displayed.
- [ ] Funnel callout links to `https://suhyeonkim222.github.io/kit-latex-python/` with `target="_blank" rel="noopener noreferrer"`.
- [ ] Zero external CDN requests, zero `fetch`/`XMLHttpRequest` calls in application code.
- [ ] `node --test tests/*.test.mjs` (including `tests/ui-smoke.test.mjs`) exits `0`.

### Phase 2 Audit Log
_Pending execution._

---

## Phase 3 Review Checklist (SEO, Accessibility, Docs & Release)
- [ ] SEO meta tags, Open Graph/Twitter tags, and valid JSON-LD (`SoftwareApplication`, `FAQPage`) embedded in `index.html`.
- [ ] Educational guides ("Pandas CSV to IEEE booktabs table", "Clean Google Scholar BibTeX for Overleaf") and FAQ published.
- [ ] ARIA tablist, accessible form labels, keyboard navigation, and mobile responsive layout verified.
- [ ] `README.md` includes local preview, test commands, GitHub Pages deployment steps, and 2-minute human smoke check guide.
- [ ] `node --test tests/*.test.mjs` and `python3 scripts/verify_snapshots.py` (including HTTP 200 asset check, zero-CDN, zero-secrets) exit `0`.
- [ ] `git status` clean of temporary/untracked scratch files.

### Phase 3 Audit Log
_Pending execution._
