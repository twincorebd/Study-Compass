# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Study Compass ("Your Smart Study Space") is a hackathon demo: a client-only React 19 + Vite 7 + TypeScript SPA for students (Grades 5/7/10) and a linked parent view. There is no backend or database; all data is fictional seed data persisted in `localStorage`. The only server code is an optional AI proxy inside `vite.config.ts`.

Note: this folder sits inside a parent git repo (`Default Project/`) whose `AGENTS.md` describes a different app (Friends Club: Next.js/Prisma/Socket.IO). Those conventions do not apply here.

## Commands

```bash
npm run dev        # Vite dev server on http://localhost:5173 (includes /api/assistant)
npm run build      # tsc -b && vite build -> dist/
npm run preview    # serve dist/ on :4173 (AI proxy also works here)
npm run typecheck  # tsc --noEmit
```

There is no test runner and no linter configured. Verification is `npm run typecheck`, `npm run build`, and a manual run-through in the browser (README "Verification performed" and `DEMO.md` list the journeys checked). TypeScript is strict with `noUnusedLocals`/`noUnusedParameters`, so unused imports break the build.

## Architecture

**Entry and providers.** `src/main.tsx` wraps `<App>` in `StoreProvider` (`src/state/store.tsx`) then `QuizProvider` (`src/state/quiz.tsx`). Styles load in order: `tailwind.css` → `base.css` → `pages.css`.

**Routing** is a hand-rolled hash router (`src/app/router.ts`: `useRoute`, `navigate`, `landingPath`). `App.tsx` dispatches on `route.segments` and the active profile's role — student routes are top-level (`#/home`, `#/work`, `#/subjects/:id`, …), parent routes live under `#/parent/...`. Adding a page means: a branch in `App.tsx`, a nav entry in `src/components/Shell.tsx`, and (if it can be a landing page) the allow-list in `landingPath`.

**State** is one `AppState` object (types in `src/types.ts`) held in `StoreProvider` and written to `localStorage` key `study-compass:v1` on every change. All mutations go through the action functions exposed by `useStore()` (`addWork`, `saveAttempt`, `reviewCard`, `updateSettings`, …); several of them also credit daily points via `creditPoints` and append activity entries. `loadState()` migrates/normalizes saved data and falls back to `createSeedState()` (`src/data/seed.ts`) when `version !== STATE_VERSION`. If you change the `AppState` shape, either add normalization in `loadState()` or bump `STATE_VERSION` in `seed.ts` (which discards saved data).

**Profiles and roles.** `activeProfile` is whoever is signed in; `activeStudent` is the student being viewed (self for students, `linkedStudentId` for parents). Parent pages read the student's data through `activeStudent`. Settings are stored per profile and merged with role defaults (`settingsForRole` / `mergeSettings`); parent settings must never overwrite the student's.

**Grade presets** (`src/lib/grade.ts`) only change presentation and sample material (copy, block length, practice length, feature emphasis). Switching grade must never mutate or drop work, attempts, cards or marks.

**Appearance** is applied by `useAppearance` as `data-theme`/`data-accent`/`data-font`/`data-density` attributes on `<html>`; the CSS in `base.css` keys off those plus tokens like `--accent`, `--surface`, `--text`. Tailwind v4 is loaded with theme + utilities only (Preflight deliberately skipped because `base.css` has its own reset). Shared UI primitives are in `src/components/ui.tsx`; icons are inline SVG in `src/components/Icon.tsx`.

**Quizzes** run in a portal owned by `QuizProvider` (`useQuiz()`), which also schedules pop quizzes. Pages start a quiz by passing a `QuizConfig`; results are saved via `saveAttempt` / `recordChallengeResult`. Questions come in four types (`Question.type`: `mcq` default, `blank`, `short`, `long`). Multiple choice lives in `src/data/curriculum.ts`; the written types (one of each per topic) live in `src/data/written-questions.ts` and are merged into `QUESTIONS`. All marking is rule-based in `src/lib/questions.ts` (`markAnswer`, accepted answers, numeric equivalence, key-point matching); use its `correctAnswerText` / `responseText` helpers instead of reading `options[answerIndex]` directly, since written questions have no options. `buildQuestions` interleaves types so every quiz is mixed; pop quizzes exclude long answers; timers scale per type (`secondsFor`). Arena question sets are built in `seed.ts` (`arenaQuestions`), and `refreshChallenges` in `store.tsx` swaps in new question sets for saved data (restarting that board). Pass mark (70%), point values and leaderboard/weighted-grade/weak-topic logic are in `src/lib/scoring.ts`.

**Reminders** (`src/state/reminders.ts`) are polled while the app is open. Fire times are always derived from the test's due date (`reminderFireAt` in `src/lib/date.ts`), never stored, so editing a test moves its reminders. Fired reminders are de-duplicated via `reminderLog`.

**Planner and assistant** are rule-based and offline-first:
- `src/lib/planner.ts` ranks unfinished work (overdue/due-soon, tests, priority, weak topics), turns items into 10–25 min blocks (≤10 for Grade 5), and attaches a plain-language `reason` to each block. Plans are recomputed from current state, not stored.
- `src/lib/assistant.ts` does keyword retrieval over `src/data/curriculum.ts` (the only knowledge source; `answerIndex` is 0-based) for the selected grade + subject via `matchNote`. A specific question with no matching note returns `matched: false` (the UI says it is outside the notes and attaches no unrelated topic); only general requests fall back to the weakest topic. `askLiveAssistant` POSTs to `/api/assistant` and silently falls back to the offline answer on any failure.

**AI proxy.** `assistantPlugin` in `vite.config.ts` mounts `POST /api/assistant` on the dev and preview servers. It reads `OPENAI_API_KEY`/`AI_API_KEY`, `AI_API_URL`, `AI_MODEL`, `AI_REASONING_EFFORT` from `.env` (see `.env.example`; default local setup is Ollama with `qwen3`), calls an OpenAI-compatible chat-completions endpoint, and returns `{ ok, text }` or `{ ok: false, reason }` (503 `no-key` when unconfigured). The key must stay server-side, and only question, grade/subject, a note excerpt and weak-topic summary are sent — no profile name or email. The system prompt demands plain text (no Markdown/LaTeX); `plainText()` in `assistant.ts` cleans responses further. A static deployment of `dist/` has no `/api/assistant`.

## Content

All people, classes, marks and questions are fictional. When adding questions to `curriculum.ts`: exactly one correct option, an explanation, a hint, correct grade/subject/topic tags, and difficulty `core` or `hard`.
