[README.md](https://github.com/user-attachments/files/36291490/README.md)
# BriefReady

Browser-only static web application that turns one pasted client request into an editable, source-linked project brief. Every extracted point is labeled **Confirmed**, **Unclear**, or **Missing**—never guessed.

## Links

- **Live Demo:** https://briefready-prototype.netlify.app
- **Source Code:** https://github.com/Archit-Kumar-Nayak/briefready-prototype

## Running Locally

Because BriefReady uses ES modules (`type="module"`) and `fetch('./data/...')`, opening `index.html` directly via `file://` will be blocked by browser CORS rules. Serve the folder over HTTP instead:

```bash
# Option 1: Node.js
npx serve .

# Option 2: Python 3
python -m http.server 8000
```

Then open `http://localhost:8000` (or the port printed by `serve`) in your browser.

## Running Tests

```bash
node --test tests/extractor.test.js tests/formatter.test.js
```

Currently **17/17** unit tests pass (covering core examples, client reply round-trips, formatter/export, and messy real-world DM/email edge cases).

---

## Round 2: Three Named Improvements

1. **Client Reply Before/After Diff (`+N newly confirmed` + `Updated` Badges)**
   - Pasting a client reply in the round-trip step highlights which checklist items flipped to `Confirmed` with an `Updated` badge and a `+N newly confirmed` status summary.
2. **Project-Type Checklist Presets (`General Web`, `Mobile App`, `E-commerce`)**
   - A compact preset selector tailors checklist labels and clarifying questions to the project type while preserving the 10-point readiness score.
3. **Print / Save as PDF View + Inline Rule Hints**
   - Added a `@media print` stylesheet and `Print / Save as PDF` button for clean client-ready output, plus inline rule hints (`Matched: "..."` / `Vague term flagged: "..."`) on every review card.

---

## Architecture & Technical Decisions

- **Zero Backend, Zero Runtime AI:** 100% client-side vanilla HTML, CSS, and ES modules (`src/app.js`, `src/extractor.js`, `src/formatter.js`) with static JSON configs (`data/checklist.json`, `data/vague-terms.json`, `data/examples.json`).
- **XSS & Privacy by Design:** All pasted text is rendered via `textContent` (never `innerHTML`), and state is strictly in-memory for the current session.

## Privacy Verification (Zero Network Calls)

1. Open BriefReady in your browser and open **DevTools → Network**.
2. Paste any client request and click **Analyse Request**.
3. Confirm **0 network requests** are made for the pasted text.

## Disclosures (Libraries, AI & Tools)

- **Runtime Dependencies:** None (zero external npm/CDN libraries).
- **Testing:** Node.js built-in test runner (`node --test`).
- **AI Assistance:** `[Add details of AI coding/assistant tools used during development]`

## User Testing & Feedback (Round 2)

- **Tester 1 (Freelance Web Developer):** Pasted a 4-line WhatsApp request. Found the `Missing` list helpful, but wasn't sure which items changed after pasting a client reply. → *Led to adding the `Updated` badge and `+N newly confirmed` summary.*
- **Tester 2 (UI/UX Designer):** Tested the Mobile App preset and Team mode. Liked the source-phrase highlighting; asked for a clean way to share the brief with clients without screenshots. → *Led to adding `Print / Save as PDF` (`@media print`).*

## Team Contributions

- **Archit Kumar Nayak:** Core extraction & formatting engine (`src/extractor.js`, `src/formatter.js`), 10-point decision checklist & vague-term rules (`data/`), client reply round-trip logic, and the 17-test Node.js suite (`tests/`).
- **Harish M:** Frontend UI/UX & accessibility (`index.html`, `styles.css`, `src/app.js`), source-phrase `<mark>` highlighting, Freelancer/Team modes, project-type presets, `@media print` PDF view, and Round 2 documentation & QA (`README.md`, `PROJECT_CONTEXT.md`).
