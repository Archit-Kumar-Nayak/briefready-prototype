# PROJECT_CONTEXT.md — BriefReady

> **Central Project Reference**
> Source of Truth: *BriefReady - Round 1: The Plan* (Dec 9, 2026, 11 pages)
> Current Status: **All Phases Completed — Ready for Static Deployment**

---

## 1. Project Overview
**BriefReady** is a browser-only static web application that turns one pasted project request into an editable, source-linked project brief. Every extracted point is labeled **Confirmed**, **Unclear**, or **Missing**, and the tool never presents an assumption as a fact. It is built for **freelancers** and **small teams** (2–15 people) who receive vague project requests via chat or email and have no formal intake process.


### Core Principles
- **One request in, one honest brief out.**
- **Zero hallucination / zero gap-filling:** Unstated details remain marked `Missing` or `To be confirmed`.
- **Source-linked traceability:** Every `Confirmed` or `Unclear` item quotes the exact phrase from the client's original text.
- **100% browser-only:** No backend, no database, no accounts, no analytics on pasted text, and no persistent storage beyond the current session.

---

## 2. Project Objectives
1. Help freelancers and small teams identify missing decisions and vague terms in a client request in **under a minute**.
2. Separate stated facts (`Confirmed`), risky/ambiguous wording (`Unclear`), and unstated decisions (`Missing`) against a **10-point decision checklist**.
3. Produce a **structured, editable brief** and **prioritised, ready-to-send client questions** (blocking questions first).
4. Support a **client reply round-trip** within the session so the brief updates as the client answers.
5. Maintain strict privacy and security: all pasted text is treated as untrusted plain text and never leaves the browser.

---

## 3. Functional Requirements (from THE Plan)

### Must-Have Features (Features 1–9)
1. **Paste & Side-by-Side View:** Paste one client request and view the original text beside the structured review.
2. **Confirmed / Unclear / Missing Labels:** Label every point and quote the exact source phrase for `Confirmed` and `Unclear` items.
3. **Source-Linked Highlighting:** Click any point in the review to highlight its source phrase in the original pasted text *(fallback: show quoted phrase inline next to each item)*.
4. **Vague-Term Flagging:** Flag vague words (e.g., `"modern"`, `"quickly"`, `"simple"`, `"ASAP"`, `"clean"`, `"around"`) from a fixed JSON list, each with a risk note and a suggested clarifying question.
5. **Standard 10-Point Decision Checklist:** Evaluate the request against 10 decisions (loaded from JSON) and mark unsettled ones as `Missing`:
   - Deliverable type
   - Pages or screens
   - Features / function
   - Content provider
   - Deadline
   - Budget
   - Design direction
   - Devices or platform
   - Decision-maker / approval
   - Definition of done
6. **Structured, Editable Brief:** Fixed sections (`Project Goals`, `Scope and Deliverables`, `Timeline and Constraints`, `Roles and Responsibilities`, `Open Questions`, `To be confirmed`), with unresolved fields marked `"To be confirmed"` and all items editable by the user.
7. **Prioritised Questions & Ready-to-Send Message:** Blocking questions first, formatted into a short, polite, ready-to-send client message.
8. **Export:** Copy to clipboard and download as Markdown (`.md`) or plain text (`.txt`).
9. **Browser-Only Processing & Privacy Notice:** Display notice: *"Your request is processed in your browser. Nothing you paste is sent to our servers. Nothing is saved after you close the page."*

### Should-Have Features (Features 10–13)
10. **Client Reply Round-Trip (Session-Only):** Paste a client's reply; matching items move from `Unclear` or `Missing` to `Confirmed` and the brief updates for the rest of the session.
11. **Readiness Score:** `Confirmed items / 10` (e.g., `10%` for 1/10), explicitly labelled as **completeness, not quality**.
12. **Example Gallery:** Pre-loaded invented before/after requests on the homepage so first-time users see value in seconds.
13. **Freelancer / Team Mode Switch:**
    - **Freelancer mode:** Compact brief + ready-to-send client message.
    - **Team mode:** Adds `decision owner`, `approved-by`, and `sign-off` fields.

---

## 4. Non-Functional Requirements
- **Privacy & Security:**
  - Zero network calls for pasted text; verifiable via browser DevTools Network tab.
  - All pasted text rendered as plain text (never `innerHTML` / raw HTML) to prevent XSS/script injection.
  - Minimal external libraries, pinned to specific versions, licence-checked.
  - In-memory, session-only state (nothing persisted to `localStorage`, `sessionStorage`, cookies, or IndexedDB).
- **Accessibility:** Keyboard navigable, sufficient colour contrast, and labels that do not rely on colour alone (text labels for `Confirmed`, `Unclear`, `Missing`).
- **Honesty & Human Oversight:** Interface explicitly states that rules-based extraction catches common patterns and may miss unusual wording; user remains in control via inline editing.
- **No AI at Runtime:** Extraction is 100% rules/regex/keyword-based.

---

## 5. Technology Stack & Architecture
- **Frontend:** Vanilla HTML, CSS, and JavaScript (ES modules), zero build step, zero external runtime dependencies.
- **Testing:** Node.js built-in test runner (`node --test`) for pure JS extraction/scoring modules.
- **Extraction Engine:** Pure client-side rules, regular expressions, and keyword lists.
- **Data Files:**
  - `checklist.json` (10-point decision checklist, extensible by project type)
  - `vague-terms.json` (vague terms, risk notes, suggested questions)
  - `examples.json` (invented example requests for the gallery)
- **Storage:** In-memory only (session-only).
- **Export:** Browser Clipboard API + Blob file download (`.md`, `.txt`).
- **Hosting:** Static host (GitHub Pages or Netlify).
- **Backend / Database / External APIs / Auth:** None.

---

## 6. User Roles & Workflows
- **User Roles:** Single unauthenticated browser user operating in either **Freelancer Mode** or **Team Mode**.
- **Core Workflow (9 steps, 1 loop):**
  1. Paste request & select mode (Freelancer / Team)
  2. Analyse in browser (rules/regex/keywords)
  3. Label (`Confirmed`, `Unclear`, `Missing`) + flag vague terms
  4. Check 10-point decision checklist
  5. Review side-by-side (click point to highlight source phrase)
  6. Edit brief in fixed sections
  7. Generate prioritised questions + ready-to-send message
  8. Paste client reply → update brief (loop)
  9. Export (copy / download `.md` or `.txt`)

---

## 7. Development Roadmap (Proposed — Pending Approval)

| Phase | Name | Objective | Complexity | Status |
|---|---|---|---|---|
| **Phase 1** | Project Initialization & Static Shell | Set up static project structure, pinned dependencies, and base accessible layout | Low | **Completed** |
| **Phase 2** | Data Schemas & Rules-Based Extraction Engine | Implement `checklist.json`, `vague-terms.json`, `examples.json`, and pure JS extraction/scoring engine + unit tests | Medium | **Completed** |
| **Phase 3** | Core UI: Paste, Side-by-Side Review & Editable Brief | Build paste input, 10-point review, inline editing, source-linked highlighting, and privacy notice | Medium | **Completed** |
| **Phase 4** | Questions, Export & Mode Switch | Build prioritised questions, ready-to-send message, Markdown/TXT export, and Freelancer/Team mode switch | Medium | **Completed** |
| **Phase 5** | Client Reply Round-Trip & Example Gallery | Implement session-only reply parsing/manual mapping and homepage example gallery | Medium | **Completed** |
| **Phase 6** | QA, Accessibility, Security & Final Verification | End-to-end testing on all 3 invented requests + varied test cases, XSS/network/a11y checks, final docs | Low–Medium | **Completed** |

---

## 8. Confirmed Decisions & Remaining Notes
1. **Tech stack:** Vanilla HTML/CSS/JS with ES modules (zero build step, zero external dependencies, `node --test` for unit tests).
2. **Canonical checklist:** The 10-point list in Section 4 is the canonical MVP checklist (`confirmed / 10` readiness score).
3. **Client reply round-trip:** 2-step hybrid flow — rules-based auto-match first, with a manual "Assign to…" fallback for unmatched reply snippets.
4. **Team metadata:** Hackathon name, team name, and member names/roles remain `[To be filled]` in THE Plan (can be added to documentation/footer later).

---

## 9. Change Log
- **2026-12-12 (Visual Redesign):** Applied CyberEthic-inspired dark obsidian/glassmorphic editorial design (`index.html`, `styles.css`) with sticky frosted header, hero section, numbered workspace panels (`01`–`04`), pill CTAs, and `prefers-reduced-motion` support while preserving 100% of THE Plan's functionality. Verified `node --test` (9/9 passed) and XSS/storage audit (0 matches).
- **2026-12-12 (Phase 6):** Completed security/XSS/storage audit (0 matches for `innerHTML`, `eval`, `localStorage`, `sessionStorage`, `document.cookie`), syntax checks on all JS modules, and full `node --test` suite (9/9 passed). Project ready for static hosting.
- **2026-12-12 (Phase 5):** Added `applyClientReply()` and `assignReplyToItem()` to `src/extractor.js`, wired Example Gallery and 2-step hybrid Client Reply Round-Trip into UI. All 9 unit tests passed via `node --test`.
- **2026-12-12 (Phase 4):** Created `src/formatter.js` and `tests/formatter.test.js`; wired prioritised questions, ready-to-send client message, Copy Brief, Download `.md`/`.txt`, and Team Sign-off fields into UI. All 7 unit tests passed via `node --test`.
- **2026-12-12 (Phase 3):** Wired `src/app.js` to `src/extractor.js` and JSON data; added side-by-side review cards, readiness score badge, click/keyboard source-linked highlighting (`<mark>`), and editable brief sections. Verified `node --check src/app.js` and `node --test` (4/4 passed).
- **2026-12-12 (Phase 2):** Created `data/checklist.json`, `data/vague-terms.json`, `data/examples.json`, `src/extractor.js`, and `tests/extractor.test.js`. All 4 unit tests passed via `node --test`.
- **2026-12-12 (Phase 1):** Completed static shell (`index.html`, `styles.css`, `src/app.js`) with Freelancer/Team mode toggle, privacy banner, honesty footer, and plain-text (`textContent`) rendering. Verified JS syntax via `node --check src/app.js` (exit code 0).
- **2026-12-12:** Created `PROJECT_CONTEXT.md` from *BriefReady - Round 1: The Plan* (Dec 9, 2026). No application code written yet.
