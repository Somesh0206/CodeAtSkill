# BriefReady — Evidence-Backed Project Scoping Without Silent Assumptions

**BriefReady** is a local-first web application that converts unstructured client chats, DMs, and emails into verifiable, editable project briefs, deliverables checklists, and prioritised clarification questions—quoting verbatim source phrases for every finding and marking unresolved decisions clearly as **`To be confirmed`**.

## Why BriefReady?

General-purpose AI chatbots often fabricate plausible pages, deadlines, and deliverables to sound helpful. BriefReady enforces an **anti-assumption contract**:

1. **Bidirectional Phrase Citation Linking** — Clicking any `Confirmed` or `Unclear` finding scrolls to and highlights the exact verbatim substring (with character offsets `[start:end]`) inside the immutable original request—and vice versa.
2. **Deterministic Ambiguity Radar & Explainable Scope Clarity Score (0–100)** — A rule-based lexicon detects subjective modifiers (`modern`, `clean`, `simple`, `basic`, `quickly`, `ASAP`, `affordable`, `working properly`) and computes an explainable clarity score with its exact formula visible.
3. **Zero-Guess Brief Lock & Interactive Checklist** — Every one of the 8 mandatory scoping dimensions lacking verified evidence renders an unmistakable `To be confirmed` marker. Users can edit inline or explicitly record offline/verbal confirmations.
4. **Tone-Adaptive Client Question Exporter** — Generates a short, prioritised list of 5–7 clarification questions ranked by blocker severity (`High` / `Medium` / `Low`), quoting the client's exact words with one-click copy formatting for **Chat Mode** or **Professional Email Mode**.
5. **Siri / Google Assistant–Style Voice AI Orb (`Alt+Space`)** — Local-first browser Speech Recognition + Text-to-Speech copilot with morphing iridescent orb, live audio waveforms, voice dictation of new client requests, spoken summaries, and voice-triggered offline confirmations.
6. **Editorial Glassmorphism, Dark Mode & Micro-Animations** — Clean segmented Navbar (`Workspace`, `Revision Diff`, `History`), collapsible Menu & mobile drawer, ambient aurora backdrop, animated radial Clarity Score gauge, interactive 8-dimension coverage heatmap, and zero-flash Light/Dark mode.
7. **Side-by-Side Revision Diff, Out-of-Scope Exclusions & Project History** — Paste a client's follow-up reply to auto-upgrade `Missing` / `Unclear` items to `Confirmed` with Clarity Score delta, auto-generate Out-of-Scope exclusion clauses to block scope creep, and track recurring vague buzzwords across locally archived projects.
8. **No Quote, No Confirmation Guardrail & Local-Only Privacy** — All parsing runs 100% locally in the browser (zero external API calls, zero accounts, strict XSS prevention via escaped React text nodes). Every `Confirmed` or `Unclear` item must pass a strict verbatim substring check against `rawText`, or it is automatically downgraded to `Missing`.

## Tech Stack

- **Frontend:** React 19 + TypeScript + Tailwind CSS v4 (Vite)
- **Core Parsing Engine:** Deterministic 4-Pass Rule & Regex NLP Pipeline (`src/engine/extractor.ts`)
- **Testing:** Vitest (`src/engine/extractor.test.ts`)
- **Persistence:** Browser `localStorage` with one-click **Clear All**

## Getting Started

```bash
npm install
npm run dev
```

### Run Tests & Production Build

```bash
npm test
npm run build
```

## Built-In Demo Scenarios

1. **Vague Website (Benchmark):** `"Build a modern website quickly."` — 1 Confirmed, 2 Unclear, 5 Missing (Clarity Score: 18/100).
2. **Partial Mobile App:** Mixed-scope WhatsApp/Slack request for a local yoga studio mobile app.
3. **Detailed Landing Page:** High-clarity B2B SaaS launch email with concrete pages, Figma assets, Vercel hosting, deadline, and budget.
