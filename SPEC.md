# SPEC.md — QuickTeX Web (`tool-latex-web`)

## 1. Overview & Product Goals
**QuickTeX Web** (`tool-latex-web`) is a zero-install, zero-build, 100% client-side static web utility that converts CSV/TSV datasets into publication-grade LaTeX `booktabs` tables (IEEE and Nature conventions) and cleans, deduplicates, standardizes, and lints messy BibTeX `.bib` files directly in the browser.

### Core Objectives
1. **Immediate Publication Utility**: Eliminate manual LaTeX escaping, decimal alignment, `mean ± sd` formatting, best-metric bolding (`\textbf{}`), and Google Scholar BibTeX cleanup warnings in Overleaf.
2. **Researcher Privacy by Architecture**: Process all manuscript data 100% locally in browser memory—zero backend servers, zero analytics/telemetry uploads, zero external CDN dependencies.
3. **Organic Traffic Funnel**: Provide a non-intrusive, high-trust callout linking power users to [`kit-latex-python`](https://suhyeonkim222.github.io/kit-latex-python/) (Python vector figure CLI + Overleaf manuscript starter kit).
4. **Zero-Cost ($0) Operations**: Deploy directly as static files on GitHub Pages with no build step, no runtime npm dependencies, and deterministic local verification via Node.js (`node --test`) and Python 3 standard library scripts.

### Out of Scope (MVP)
- Backend APIs, databases, or server-side LaTeX/PDF compilation.
- User authentication, accounts, or payment processing.
- Third-party JS/CSS CDN libraries, bundlers, or web fonts.

---

## 2. Constraints: Zero-Cost ($0), Local-First, & Secrets Safety
| Constraint | Requirement | Verification |
| :--- | :--- | :--- |
| **Hosting Cost** | $0 static hosting on GitHub Pages (`index.html` at repository root, `.nojekyll` present). | Static file check; loads cleanly via `python3 -m http.server`. |
| **Zero-Build / Zero-Deps** | Vanilla HTML5, CSS3, and native ES Modules (`.js`). Minimal `package.json` contains only `"type": "module"` and test scripts—zero `dependencies` or `devDependencies`. | `package.json` inspection; tests run with zero `node_modules`. |
| **100% Local-First Privacy** | Zero network requests (`fetch`, `XMLHttpRequest`, `WebSocket`, external `<script>`, external `<link rel="stylesheet">`, external font CDNs). Unpublished CSV/BibTeX data never leaves the browser. | Static audit in `tests/ui-smoke.test.mjs` and `scripts/verify_snapshots.py`. |
| **Secrets Safety** | No API keys, tokens, `.env` files, or credentials anywhere in code, tests, fixtures, or docs. | Automated regex scan in `scripts/verify_snapshots.py`. |
| **Language Policy** | All code, UI copy, SEO guides, commits, and project docs are in English (global STEM audience). | Review gate per phase. |

---

## 3. Architecture & Directory Layout

### Directory Structure
```text
tool-latex-web/
├── .gitignore
├── .nojekyll                           # Disable Jekyll processing on GitHub Pages
├── package.json                        # Zero-dependency ESM marker ("type": "module") + test script
├── BRIEF.md                            # Original project brief
├── SPEC.md                             # This specification
├── TASKS.md                            # Atomic relay-hub task checklist
├── AGENTS.md                           # Autonomous agent operating protocol
├── STATE.md                            # Current relay-hub status & next_task pointer
├── REVIEW.md                           # Phase verification & audit log
├── README.md                           # User & deployment documentation
├── index.html                          # Single-page split-pane UI + SEO/FAQ + JSON-LD
├── assets/
│   ├── styles.css                      # Zero-CDN responsive CSS3 design system
│   └── favicon.svg                     # Minimal vector favicon
├── src/
│   ├── app.js                          # Browser UI controller (tabs, live preview, drag-drop, copy/download)
│   ├── samples.js                      # Built-in ML benchmark CSV & messy BibTeX examples (shared by UI & tests)
│   └── core/
│       ├── index.js                    # Barrel exports for pure conversion engines
│       ├── latex-escape.js             # Context-aware LaTeX text escaping & BibTeX field protection
│       ├── csv-parser.js               # RFC 4180 CSV/TSV/semicolon parser with auto-delimiter detection
│       ├── numeric-cell.js             # Numeric & `mean ± sd` parser, rounding, and column comparison
│       ├── booktabs-generator.js       # IEEE / Nature / Minimal booktabs & siunitx LaTeX table generator
│       ├── bibtex-parser.js            # Balanced-brace/quote BibTeX tokenizer & entry parser
│       └── bibtex-cleaner.js           # Deduplicator, AuthorYearFirstword key normalizer, sorter & linter
├── tests/
│   ├── fixtures/
│   │   ├── ml-benchmark.csv            # Realistic ML paper metrics table (with ±, %, negatives, arrows)
│   │   ├── edge-cases.tsv              # Quoted delimiters, special chars, ties, ragged rows
│   │   ├── messy-refs.bib              # Duplicates (DOI & title), nested braces, unescaped chars, missing fields
│   │   └── snapshots/
│   │       ├── ml-benchmark-ieee.tex
│   │       ├── ml-benchmark-nature-siunitx.tex
│   │       └── messy-refs-cleaned.bib
│   ├── latex-escape.test.mjs           # Unit tests for escaping & BibTeX special-char protection
│   ├── csv-booktabs.test.mjs           # Unit tests for CSV/TSV parsing, numeric cells, highlighting & booktabs
│   ├── bibtex-cleaner.test.mjs         # Unit tests for BibTeX parsing, dedup, key normalization, sorting & linting
│   ├── snapshots.test.mjs              # Golden snapshot regression tests
│   └── ui-smoke.test.mjs               # Static DOM, accessibility, SEO/JSON-LD, funnel link, zero-CDN tests
└── scripts/
    └── verify_snapshots.py             # Python 3 stdlib regression, zero-CDN & secrets safety verifier
```

### Data Flow
```text
[User Input: Paste / File Drag-and-Drop / Sample Button]
                        │
                        ▼
       ┌─────────────────────────────────┐
       │   src/app.js (Browser State)    │
       │  - Active Tab (CSV | BibTeX)    │
       │  - Live Option Controls         │
       └───────────────┬─────────────────┘
                       │ Pure function calls (no I/O, no DOM in core)
          ┌────────────┴────────────┐
          ▼                         ▼
┌───────────────────────┐  ┌────────────────────────────┐
│ CSV/TSV → Booktabs    │  │ BibTeX Cleaner & Formatter │
│ 1. csv-parser.js      │  │ 1. bibtex-parser.js        │
│    (detect delim,     │  │    (nested braces, quotes, │
│     RFC 4180 parse)   │  │     @string, comments)     │
│ 2. numeric-cell.js    │  │ 2. bibtex-cleaner.js       │
│    (numbers, mean±sd, │  │    (DOI/title dedup,       │
│     rounding, extrema)│  │     AuthorYearFirstword,   │
│ 3. latex-escape.js    │  │     char protection, sort, │
│ 4. booktabs-generator │  │     required-field linter) │
│    (IEEE/Nature/      │  └─────────────┬──────────────┘
│     siunitx/bold)     │                │
└───────────┬───────────┘                │
            └────────────┬───────────────┘
                         ▼
       { output: string, stats: object, warnings: Array<Diagnostic> }
                         │
                         ▼
   [Right Pane: Live Code Output + Diagnostics + Copy + Download (.tex/.bib)]
```

---

## 4. Detailed Functional Specification

### 4.1 Pure Core Engine A: CSV/TSV → LaTeX `booktabs` (`src/core/`)
1. **Delimiter Detection & Parsing (`csv-parser.js`)**:
   - Auto-detects delimiter among `,`, `\t`, `;` by scoring column-count consistency across non-empty lines outside quoted strings (defaults to `,` if single column).
   - Supports manual delimiter override (`auto`, `,`, `\t`, `;`).
   - Full RFC 4180 compliance: double-quoted fields containing commas/tabs/newlines, escaped internal quotes (`""` → `"`), UTF-8 BOM stripping, `\r\n`/`\r`/`\n` normalization, ignoring trailing blank lines.
   - Ragged rows (fewer or more cells than header row) are normalized to the maximum column count and emit a structured warning.
2. **LaTeX Escaping (`latex-escape.js`)**:
   - Escapes `\`, `{`, `}`, `&`, `%`, `$`, `#`, `_`, `~`, `^` in deterministic single-pass order so replacement backslashes are never re-escaped (`\` → `\textbackslash{}`, `~` → `\textasciitilde{}`, `^` → `\textasciicircum{}`, others prefixed with `\`).
   - Configurable option `escapeLatex` (default `true`; when `false`, preserves user-authored raw LaTeX in cells).
   - Preserves `\pm` generated by the `mean ± sd` formatter without double-escaping.
3. **Numeric & `mean ± sd` Cell Engine (`numeric-cell.js`)**:
   - Classifies each data cell as:
     - `uncertainty`: matches `<mean> ± <sd>`, `<mean> +/- <sd>`, or `<mean> +- <sd>` with optional leading sign (`+`/`-`) and optional trailing `%` (e.g., `94.23 ± 0.41`, `-1.25 +/- 0.08`, `88.4 ± 1.2%`).
     - `number`: standard signed integer/decimal/scientific number with optional thousands commas or trailing `%` (e.g., `-0.42`, `1,250.5`, `98.2%`).
     - `text`: non-numeric strings (`ResNet-50`, `N/A`, `--`, empty).
   - Rounding: `decimals` option (`keep`, `0`, `1`, `2`, `3`, `4`). When numeric (`0`..`4`), rounds both plain numbers and both mean & sd components consistently using standard half-away-from-zero formatting and avoids `-0.00`.
   - Column extrema detection:
     - Supports `highlightMode`: `'none' | 'max' | 'min' | 'auto'`.
     - In `'auto'` mode, inspects column header hints: headers containing `↓`, `(lower)`, `loss`, `error`, `err`, `mae`, `rmse`, `mse`, `wer`, `latency`, `time`, `perplexity`, `ppl` default to `min`; headers containing `↑` or other numeric columns default to `max`.
     - Supports optional per-column overrides (`columnDirections`: `{ [colIdx]: 'max' | 'min' | 'none' }`).
     - Compares primary numeric value (`mean` for `uncertainty` cells, parsed value for `number` cells); properly handles negative values and ties (all cells tied for best receive bold formatting).
     - Optional `underlineSecondBest` toggle (`\underline{...}`) for ML benchmark tables.
4. **LaTeX Table Generation (`booktabs-generator.js`)**:
   - **Styles**:
     - `ieee`: `\begin{table}[t]` (or `table*` when `twoColumn: true`), `\centering`, `\caption{...}` above `\begin{tabular}`, `\label{tab:...}`, `\toprule` / `\midrule` / `\bottomrule`.
     - `nature`: `\begin{table}[htbp]`, `\centering`, `\caption{\textbf{...}}` above `\begin{tabular}`, `\label{tab:...}`, clean `booktabs` rules and optional footnote comment.
     - `minimal`: bare `\begin{tabular}{...} ... \end{tabular}` with `booktabs` rules.
   - **Formatting Rules (`mean ± sd`, Bold & Underline)**:
     - Standard mode (`useSiunitx: false`): renders `mean ± sd` cells as `<mean> $\pm$ <sd>` (and `<mean> $\pm$ <sd>\%` when percentage). Best-value highlighting wraps the formatted cell with `\textbf{...}` (e.g., `\textbf{94.23 $\pm$ 0.41}` or `\textbf{98.2\%}`), and optional second-best highlighting wraps with `\underline{...}`.
     - `siunitx` mode (`useSiunitx: true`): generates `S[table-format=<int>.<dec>]` (or `S[table-format=<int>.<dec>(<sd>)]` when `±` cells exist, emitting `mean \pm sd` inside `S` columns), wraps column headers and non-numeric cells in `{...}`, and applies `\bfseries ` prefix inside `S` columns (compatible with `\sisetup{detect-weight=true, mode=text, separate-uncertainty=true}`).
   - **Alignment**:
     - Standard mode: `l` for predominantly text columns, `r` for predominantly numeric columns (configurable text/numeric alignment).
   - **Preamble Hint**: Optionally includes a leading LaTeX comment block (`% Required packages: \usepackage{booktabs}` + `\usepackage{siunitx}` and `\sisetup{...}` hint when `siunitx` is enabled).

### 4.2 Pure Core Engine B: BibTeX Cleaner & Formatter (`src/core/`)
1. **Balanced-Brace Parser (`bibtex-parser.js`)**:
   - Tokenizes `.bib` input handling `@type{key, field = value, ...}` and `@type(key, ...)` delimiters.
   - Preserves nested braces (`{BERT}`, `{\"o}`, `{{DNA}}`), double-quoted field values (respecting braces inside quotes), bare numeric/month tokens (`year = 2024`, `month = jan`), and `#` concatenation.
   - Handles `@string`, `@preamble`, and `@comment` blocks without crashing; records malformed/unclosed entry diagnostics cleanly.
2. **Cleaner, Deduplicator, Key Standardizer & Linter (`bibtex-cleaner.js`)**:
   - **Duplicate Detection & Removal**:
     - Normalizes DOI (strips URL prefix `https://doi.org/`, `http://dx.doi.org/`, `doi:`, trims whitespace, lowercases).
     - Normalizes Title (strips `{}` braces, punctuation, collapses whitespace, lowercases).
     - Marks entries duplicate if normalized DOI matches OR (when DOI absent/matching fails) normalized title matches. Keeps the entry with more non-empty fields (first-seen on tie) and logs removed duplicates in diagnostics.
   - **Citation Key Standardization (`AuthorYearFirstword`)**:
     - Extracts first author surname from `Last, First`, `First Last`, or `{Institutional Name}`, transliterating common LaTeX diacritics (`{\"u}` → `u`, `{\'e}` → `e`) and Unicode Latin accents to ASCII letters.
     - Extracts 4-digit year (fallback `nd`).
     - Extracts first non-stopword alphanumeric word from `title` (ignoring `a`, `an`, `the`, `on`, `of`, `in`, `for`, `to`, `and`, `with`, `from`, `by`, `at`, `as`, `towards`, `toward`, `using`, `via`, `into`).
     - Default format: PascalCase `AuthorYearFirstword` (e.g., `Vaswani2017Attention`), with option for lowercase (`vaswani2017attention`) or keeping original keys (`keep`).
     - Deterministic suffixing on key collisions (`a`, `b`, `c`, ...).
   - **Special Character Protection**:
     - Escapes unescaped `&`, `%`, `#`, `_` in prose fields (`title`, `journal`, `booktitle`, `publisher`, `series`, `address`, `note`, `organization`, `institution`, `school`).
     - Never double-escapes already escaped `\&`, `\%`, `\#`, `\_`.
     - Never mutates verbatim/identifier fields (`url`, `doi`, `eprint`, `issn`, `isbn`, `file`).
   - **Sorting & Formatting**:
     - Sort modes: `year-desc`, `year-asc`, `author-asc`, `key-asc`, `original`.
     - Consistent 2-space indentation, aligned lowercase field names in canonical field order (`author`, `editor`, `title`, `journal`, `booktitle`, `year`, `volume`, `number`, `pages`, `publisher`, `doi`, `url`, then remaining fields alphabetically).
   - **Missing Required Fields Linter**:
     - Checks required fields per standard BibTeX entry type (`article`, `inproceedings`/`conference`, `book`, `incollection`, `phdthesis`, `mastersthesis`, `techreport`, `misc`, `unpublished`) and emits actionable warnings referencing the standardized citation key.

### 4.3 Module API Contracts (`src/core/index.js`)
All pure engine functions are synchronous, deterministic, side-effect free, and return structured diagnostics (`{ level: 'info' | 'warning' | 'error', code: string, message: string, line?: number, key?: string }`):
- `escapeLatex(text)` → `string`; `protectBibtexValue(value)` → `string` (`latex-escape.js`).
- `detectDelimiter(rawText)` → `',' | '\t' | ';'`; `parseCsv(rawText, { delimiter?: 'auto' | ',' | '\t' | ';' })` → `{ rows: string[][], delimiter: string, warnings: Diagnostic[] }` (`csv-parser.js`).
- `parseNumericCell(rawCell)` → `{ kind: 'number' | 'uncertainty' | 'text', value: number | null, sd: number | null, suffix: string, raw: string }`; `formatNumericCell(parsed, decimals)` → `string`; `computeColumnExtrema(matrix, headers, options)` → `Array<ColumnExtremum>` (`numeric-cell.js`).
- `convertCsvToBooktabs(rawCsv, options?)` → `{ output: string, stats: { rows: number, cols: number, delimiter: string, boldedCells: number }, warnings: Diagnostic[] }` (`booktabs-generator.js`).
  - Default options: `{ style: 'ieee', delimiter: 'auto', decimals: 'keep', highlightMode: 'auto', underlineSecondBest: false, useSiunitx: false, twoColumn: false, escapeLatex: true, caption: 'Experimental results summary.', label: 'tab:results', includePreambleComment: true, columnDirections: {} }`.
- `parseBibtex(rawBib)` → `{ entries: BibEntry[], passthrough: BibSpecialBlock[], warnings: Diagnostic[] }` (`bibtex-parser.js`).
- `cleanBibtex(rawBib, options?)` → `{ output: string, stats: { inputEntries: number, outputEntries: number, duplicatesRemoved: number, keysRenamed: number, missingFieldWarnings: number }, warnings: Diagnostic[], keyMap: Array<{ from: string, to: string }> }` (`bibtex-cleaner.js`).
  - Default options: `{ deduplicate: true, keyStyle: 'pascal', sortBy: 'year-desc', protectSpecialChars: true, removeAbstract: false, removeUrl: false, preserveComments: false }`.

### 4.4 Interactive Web UI & Funnel (`index.html`, `assets/styles.css`, `src/app.js`)
- **Header**: Brand title ("QuickTeX Web"), concise tagline, and prominent local-privacy badge ("100% Client-Side • Zero Uploads").
- **Mode Switcher**: Accessible ARIA tablist switching between **CSV/TSV → LaTeX Table** and **BibTeX Cleaner**.
- **Options Bar**: Context-sensitive controls per tab (style preset, delimiter, decimals, best-value bolding, `siunitx`, two-column `table*`, caption/label inputs for CSV; dedup toggle, key style, sort order, special-char protection, remove-abstract/url options for BibTeX).
- **Split-Pane Workspace**:
  - Left pane: Input `<textarea>`, drag-and-drop file upload zone (`.csv`, `.tsv`, `.bib`, `.txt`), file picker button, "Load Sample" button, "Clear" button, input stats (rows/cols or entry count).
  - Right pane: Live read-only `<pre><code>` / `<textarea>` LaTeX output, one-click "Copy LaTeX" / "Copy BibTeX" button with toast/aria-live confirmation, "Download `.tex`" / "Download `.bib`" button, and collapsible/inline Diagnostics & Warnings panel (removed duplicates, renamed keys, missing required fields, ragged rows).
- **Funnel Integration**: Non-intrusive banner/card positioned cleanly below the workspace linking to `https://suhyeonkim222.github.io/kit-latex-python/` highlighting Python publication-grade vector plots + Overleaf IEEE/Nature starter templates.
- **SEO & Educational Footer**:
  - Step-by-step guide: "How to convert a Pandas CSV to an IEEE `booktabs` LaTeX table".
  - Step-by-step guide: "How to clean Google Scholar BibTeX for Overleaf".
  - Structured FAQ matching embedded JSON-LD (`SoftwareApplication` and `FAQPage`).

---

## 5. Development Phases & Verification Criteria

### Phase 1: Pure CSV-to-Booktabs & BibTeX Cleaner Engines + Unit Tests
**Goal**: Build and rigorously verify the zero-dependency ES Module conversion engines and regression test harness before building the UI.
- **Deliverables**:
  - `package.json` (`"type": "module"`, zero deps), `.nojekyll`, `src/core/*`, `src/samples.js`, `tests/fixtures/*`, `tests/*.test.mjs` (unit + snapshot tests), `scripts/verify_snapshots.py`.
- **Verification Criteria**:
  1. `node --test tests/latex-escape.test.mjs tests/csv-booktabs.test.mjs tests/bibtex-cleaner.test.mjs tests/snapshots.test.mjs` passes 100% with **>= 25 distinct unit/regression tests**.
  2. Edge cases explicitly pass: quoted commas/tabs/newlines, `mean ± sd` / `+/-`, negative numbers, ties in best-value bolding, LaTeX special characters, `siunitx` headers & alignment, nested BibTeX braces, DOI & title deduplication, `AuthorYearFirstword` key collisions, and missing required fields warnings.
  3. `python3 scripts/verify_snapshots.py` exits `0` (golden snapshots match & secrets check passes).

### Phase 2: Split-Pane Interactive Web App & Funnel Integration
**Goal**: Deliver the full browser-local split-pane web application wired to the Phase 1 engines with the `kit-latex-python` funnel callout.
- **Deliverables**:
  - `index.html` (split-pane interactive workspace), `assets/styles.css`, `assets/favicon.svg`, `src/app.js`, `tests/ui-smoke.test.mjs`.
- **Verification Criteria**:
  1. Static app serves cleanly from repo root with zero console/syntax errors and zero external CDN requests.
  2. Both tabs (CSV/TSV Table and BibTeX Cleaner) support live option updates, drag-and-drop file loading, sample loading, one-click copy, `.tex`/`.bib` download, and warning diagnostics display.
  3. Non-intrusive funnel callout links cleanly to `https://suhyeonkim222.github.io/kit-latex-python/` with `rel="noopener noreferrer"`.
  4. `node --test tests/*.test.mjs` passes all unit, snapshot, and UI/static smoke tests.

### Phase 3: SEO Content, Accessibility, Smoke Tests & GitHub Pages Docs
**Goal**: Complete search-engine-optimized documentation/FAQ/JSON-LD, accessibility & mobile polish, `README.md`, and final release verification.
- **Deliverables**:
  - Updated `index.html` with SEO meta tags, Open Graph, JSON-LD (`SoftwareApplication` + `FAQPage`), Pandas-to-IEEE & BibTeX-for-Overleaf guides, and FAQ section.
  - Responsive mobile & ARIA accessibility refinements in `assets/styles.css` and `src/app.js`.
  - `README.md` with local preview, test commands, GitHub Pages deployment steps, and 2-minute human smoke check checklist.
  - Final `REVIEW.md` audit sign-off.
- **Verification Criteria**:
  1. `node --test tests/*.test.mjs` passes 100% (including JSON-LD JSON parse validation, SEO metadata checks, ARIA tab checks, funnel link check, and zero-external-CDN check).
  2. `python3 scripts/verify_snapshots.py` passes 100% (snapshot regressions + privacy/zero-CDN + zero-secrets checks).
  3. Local HTTP smoke test confirms `index.html`, `assets/styles.css`, `assets/favicon.svg`, `src/app.js`, and all `src/core/*.js` return HTTP `200`.
  4. 2-minute human smoke check criteria from `BRIEF.md` are verified and documented in `README.md` and `REVIEW.md`.
