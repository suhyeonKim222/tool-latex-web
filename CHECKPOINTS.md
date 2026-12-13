# CHECKPOINTS.md — 단계별(Phase) 비차단 점검 기록 (`tool-latex-web`)

> 에이전트가 각 Phase의 마지막 태스크를 완료할 때마다 실행을 멈추지 않고 자동 기록하는 스냅샷입니다.

## Phase 1: Pure CSV-to-Booktabs & BibTeX Cleaner Engines + Unit Tests 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T02:53:21-05:00`
- **Git 태그**: `checkpoint/tool-latex-web-phase-1-20261213-0253`
- **해당 Phase 완료 태스크 (`10개`)**:
  - [x] Create zero-dependency package.json ("type": "module", test script), .nojekyll, and base directory structure (src/core, assets, tests/fixtures/snapshots, scripts) and verify package.json validity and scaffold via node.
  - [x] Implement src/core/latex-escape.js with deterministic single-pass LaTeX text escaping and idempotent BibTeX field special-character protection (preserving URLs/DOIs and existing escapes), plus unit tests in tests/latex-escape.test.mjs.
  - [x] Implement src/core/csv-parser.js (RFC 4180 quoted fields, escaped quotes, auto-delimiter detection for comma/tab/semicolon, BOM/CRLF handling, ragged-row diagnostics) and src/core/numeric-cell.js (numeric/percentage/negative and mean ± sd / +/- parsing, consistent decimal rounding, tie-aware best/worst extrema detection).
  - [x] Implement src/core/booktabs-generator.js supporting IEEE, Nature, and Minimal styles, per-column best/worst \textbf{} and optional second-best \underline{} highlighting, siunitx S-column formatting with braced headers, two-column table* toggle, and preamble package comments.
  - [x] Implement src/core/bibtex-parser.js with a balanced-brace and quoted-value tokenizer supporting nested braces, multiline values, # concatenation, @string/@preamble/@comment blocks, and malformed-entry diagnostics.
  - [x] Implement src/core/bibtex-cleaner.js (DOI and normalized-title deduplication keeping richest entry, AuthorYearFirstword key standardization with diacritic transliteration and collision suffixes, special-character protection, multi-mode sorting, canonical field ordering, and missing-required-field linter) and barrel exports in src/core/index.js.
  - [x] Create realistic sample data in src/samples.js and test fixtures in tests/fixtures/ (ml-benchmark.csv, edge-cases.tsv, messy-refs.bib) covering quoted commas, mean ± sd, negative numbers, ties, nested BibTeX braces, duplicates, and missing fields.
  - [x] Write comprehensive unit tests in tests/csv-booktabs.test.mjs and tests/bibtex-cleaner.test.mjs (>= 25 total unit tests across Phase 1 covering all edge cases) and verify 100% pass via node --test.
  - [x] Create golden snapshots in tests/fixtures/snapshots/ (ml-benchmark-ieee.tex, ml-benchmark-nature-siunitx.tex, messy-refs-cleaned.bib), tests/snapshots.test.mjs, and scripts/verify_snapshots.py (snapshot regression + secrets safety check), and verify both node --test and python3 scripts/verify_snapshots.py pass.
  - [x] Conduct Phase 1 audit against SPEC.md verification criteria and record test results and sign-off in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - `92f2a8d Clean, deduplicate and lint BibTeX references and export the core engines`
  - `ca8d208 Parse balanced BibTeX values and special blocks with malformed-entry diagnostics`
  - `9b18fc0 Generate IEEE, Nature and Minimal booktabs tables with metric highlighting and siunitx support`
  - `8433396 Parse delimited tables and rank numeric cells with tie-aware extrema`
- **주요 생성/수정 파일**:
  - `M STATE.md`
  - `M TASKS.md`
  - `A src/core/bibtex-cleaner.js`
  - `A src/core/bibtex-parser.js`
  - `A src/core/booktabs-generator.js`
  - `A src/core/csv-parser.js`
  - `A src/core/index.js`
  - `A src/core/numeric-cell.js`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-latex-web show --stat checkpoint/tool-latex-web-phase-1-20261213-0253`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-latex-web && pytest`
  3. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-latex-web/STATE.md` · `/Users/suhyeonkim/AI_task/tool-latex-web/REVIEW.md`

---

## Phase 2: Split-Pane Interactive Web App & Funnel Integration 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T03:06:31-05:00`
- **Git 태그**: `checkpoint/tool-latex-web-phase-2-20261213-0306`
- **해당 Phase 완료 태스크 (`5개`)**:
  - [x] Create assets/favicon.svg and responsive zero-CDN design system in assets/styles.css (split-pane desktop layout, stacked mobile layout, high-contrast academic typography, monospace editors, focus indicators, and diagnostic badge styles).
  - [x] Build semantic split-pane HTML5 workspace in index.html with privacy trust badge, ARIA tablist (CSV/TSV Table and BibTeX Cleaner), live option controls, drag-and-drop file input zone, output pane with Copy/Download actions, diagnostics panel, and non-intrusive kit-latex-python funnel callout.
  - [x] Implement src/app.js ES Module UI controller wiring real-time CSV/BibTeX conversion, tab switching with keyboard arrow support, drag-and-drop & file picker upload, Load Sample and Clear buttons, clipboard copy with status feedback, .tex/.bib downloads, and live warning rendering.
  - [x] Add tests/ui-smoke.test.mjs verifying index.html structure, all referenced local ES module/asset paths, ARIA tab attributes, kit-latex-python funnel link attributes, zero external CDN/fetch calls, and end-to-end sample conversion integrity, and run node --test tests/*.test.mjs.
  - [x] Conduct Phase 2 audit (local HTTP server asset check + automated smoke test verification + funnel link check) and record results in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - `097b683 Record Phase 2 QuickTeX audit`
  - `75040db Add responsive QuickTeX design system`
- **주요 생성/수정 파일**:
  - `M REVIEW.md`
  - `M STATE.md`
  - `M TASKS.md`
  - `A assets/favicon.svg`
  - `A assets/styles.css`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-latex-web show --stat checkpoint/tool-latex-web-phase-2-20261213-0306`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-latex-web && pytest`
  3. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-latex-web/STATE.md` · `/Users/suhyeonkim/AI_task/tool-latex-web/REVIEW.md`

---

## Phase 3: SEO Content, Accessibility, Smoke Tests & GitHub Pages Docs 완료 체크포인트

- **완료 시각 (America/Lima)**: `2026-12-13T03:23:07-05:00`
- **Git 태그**: `checkpoint/tool-latex-web-phase-3-20261213-0323`
- **해당 Phase 완료 태스크 (`5개`)**:
  - [x] Add SEO metadata (description, canonical, Open Graph, Twitter Card), embedded JSON-LD structured data (SoftwareApplication and FAQPage), and practical educational sections ("How to convert a Pandas CSV to an IEEE booktabs LaTeX table", "Clean Google Scholar BibTeX for Overleaf", and FAQ) to index.html and style them in assets/styles.css.
  - [x] Polish accessibility and responsive mobile UX across index.html, assets/styles.css, and src/app.js (ARIA live regions, accessible form labels, keyboard navigation, narrow-viewport layout) and extend tests/ui-smoke.test.mjs to validate JSON-LD JSON parsing, SEO tags, and accessibility attributes.
  - [x] Extend scripts/verify_snapshots.py with strict zero-external-CDN, zero-network-API, and local HTTP 200 smoke checks across index.html, assets, and src modules, and verify both node --test tests/*.test.mjs and python3 scripts/verify_snapshots.py exit 0.
  - [x] Write comprehensive README.md documenting features, privacy architecture, local preview commands, automated tests, GitHub Pages zero-config deployment, kit-latex-python ecosystem link, and the 2-minute human smoke check checklist.
  - [x] Run final end-to-end verification suite (node --test tests/*.test.mjs and python3 scripts/verify_snapshots.py), verify git status hygiene, and record final Phase 3 release sign-off in REVIEW.md.
- **해당 Phase 커밋 내역**:
  - `e1048b0 review: record final Phase 3 release verification and sign-off`
  - `ca5ad4a chore: commit verified Phase 1-3 release files from prior blocked runs`
  - `7ae8e85 Record Phase 3 recheck and missing release files`
  - `0ca0be6 Record blocked Phase 3 release audit`
  - `12db164 Document QuickTeX Web usage and deployment`
  - `8ec09ae Verify static site privacy and local HTTP delivery`
- **주요 생성/수정 파일**:
  - `A .nojekyll`
  - `A README.md`
  - `M REVIEW.md`
  - `M SPEC.md`
  - `M STATE.md`
  - `M TASKS.md`
  - `M assets/styles.css`
  - `A index.html`
  - `A package.json`
  - `A scripts/verify_snapshots.py`
  - `A src/app.js`
  - `A src/core/latex-escape.js`
  - `A src/samples.js`
  - `A tests/bibtex-cleaner.test.mjs`
  - `A tests/csv-booktabs.test.mjs`
  - `A tests/fixtures/edge-cases.tsv`
  - `A tests/fixtures/messy-refs.bib`
  - `A tests/fixtures/ml-benchmark.csv`
  - `A tests/fixtures/snapshots/messy-refs-cleaned.bib`
  - `A tests/fixtures/snapshots/ml-benchmark-ieee.tex`
- **2분 수동 점검 체크리스트**:
  1. [ ] Git 스냅샷 비교: `git -C /Users/suhyeonkim/AI_task/tool-latex-web show --stat checkpoint/tool-latex-web-phase-3-20261213-0323`
  2. [ ] 단위 테스트 빠른 검증: `cd /Users/suhyeonkim/AI_task/tool-latex-web && pytest`
  3. [ ] 정적 페이지/문서 시각 확인: `/Users/suhyeonkim/AI_task/tool-latex-web` 내 생성된 `.html` 또는 `docs/` 파일 열기
  4. [ ] 기획·문서 정합성 점검: `/Users/suhyeonkim/AI_task/tool-latex-web/SPEC.md` 및 `README.md` 확인
  5. [ ] 진행 상태 및 리뷰 로그 확인: `/Users/suhyeonkim/AI_task/tool-latex-web/STATE.md` · `/Users/suhyeonkim/AI_task/tool-latex-web/REVIEW.md`
