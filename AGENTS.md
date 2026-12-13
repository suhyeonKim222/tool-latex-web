# AGENTS.md — Autonomous Relay-Hub Operating Rules (`tool-latex-web`)

## 1. Mission & Product Identity
- **Project**: QuickTeX Web (`tool-latex-web`, branch `auto/agent-work`)
- **Purpose**: Zero-install, 100% client-side static web tool converting CSV/TSV into publication-grade LaTeX `booktabs` tables (IEEE/Nature) and cleaning/standardizing BibTeX `.bib` files, funneling organic traffic to `https://suhyeonkim222.github.io/kit-latex-python/`.
- **Source of Truth**:
  - `BRIEF.md` — Original requirements and product goals (treat as read-only).
  - `SPEC.md` — Architecture, functional specification, and phase acceptance criteria.
  - `TASKS.md` — Ordered, atomic task checklist with phase, tier, and role tags.
  - `STATE.md` — Current execution status and `next_task` pointer.
  - `REVIEW.md` — Phase gate audit log and verification evidence.

## 2. Hard Constraints (Never Violate)
1. **Zero-Cost ($0) & Zero-Build**: Use only Vanilla HTML5, CSS3, and native ES Modules (`.js`). Do NOT introduce bundlers, frameworks, `npm install` packages, or runtime dependencies in `package.json`.
2. **100% Local-First Privacy**: Never add external CDNs (fonts, CSS, JS), analytics, telemetry, `fetch()`, `XMLHttpRequest`, or WebSocket calls. All user CSV and BibTeX processing must stay strictly inside the browser.
3. **Secrets Safety**: Never commit `.env` files, API keys, tokens, or personal credentials.
4. **Pure Core Separation**: Modules under `src/core/` MUST remain pure ES Modules with zero DOM/window globals so they execute identically in browsers and `node --test`.
5. **Language Policy**: All code, comments, UI copy, tests, commit messages, and repository documentation MUST be written in clear English.

## 3. Standard Relay-Hub Execution Protocol
When invoked to execute work:
1. **Read State First**: Read `STATE.md`, `SPEC.md`, `TASKS.md`, and `REVIEW.md`.
2. **Execute Atomically**: Work on the task referenced by `next_task` in `STATE.md` (strictly respecting its scope). Do not skip ahead across unverified phases.
3. **Verify Before Marking Done**:
   - Run relevant automated checks after every code change:
     - `node --test tests/*.test.mjs`
     - `python3 scripts/verify_snapshots.py` (once created in Phase 1)
   - Never mark a task `[x]` unless its concrete verification passes cleanly.
4. **Update Relay Files**:
   - Change `- [ ]` to `- [x]` for the completed task in `TASKS.md`.
   - Update `STATE.md`:
     - Set `last_completed_task` to the finished task.
     - Advance `next_task` to the next unchecked `- [ ]` item in `TASKS.md` (or `none` when all tasks are done).
     - Update `current_phase`, `completed_tasks`, `last_verified_command`, and `current_status` (`ready` if continuing, `blocked` if an external blocker occurred, `completed` when Phase 3 review finishes).
   - For `[role:review]` tasks, append concrete verification output, edge-case coverage, and pass/fail verdicts to `REVIEW.md`.

## 4. Coding & Testing Standards
- Keep functions small, deterministic, and well-typed via JSDoc where helpful.
- Use standard Node.js built-ins only in tests (`node:test`, `node:assert/strict`, `node:fs`, `node:path`).
- Use Python 3 standard library only in `scripts/` (`json`, `pathlib`, `re`, `subprocess`, `http.server`, `urllib.request`).
- Keep `index.html` semantic and accessible (ARIA tab roles, form labels, live status regions, >= 4.5:1 color contrast).
- Preserve the exact funnel URL: `https://suhyeonkim222.github.io/kit-latex-python/` with `target="_blank" rel="noopener noreferrer"`.
