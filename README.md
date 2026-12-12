# Study Compass

**Your Smart Study Space** — a working demo built for the GlenTech Summit I AI Hackathon.

Students have homework, tests and revision across several subjects but often do not know what to study next. Study Compass turns that pile into a clear next step: a study plan, targeted practice, reminders, flashcards, progress and grade tracking. Parents get their own linked view and their own preferences.

All people, classes, marks and study history in the app are fictional demo data.

---

## Quick start

```bash
cd study-compass
npm install
npm run dev
```

Open <http://localhost:5173>.

```bash
npm run build      # type-check + production build
npm run preview    # serve the production build (AI proxy also works here)
npm run typecheck  # TypeScript only
```

Tested with Node 24, React 19 and Vite 7. No database or account is required.

### Demo profiles

| Role | Profile | What to try |
| --- | --- | --- |
| Student | Ava Reyes — Grade 7 | Plan, work, reminders, flashcards, quizzes, assistant, progress, grades |
| Parent | Mia Reyes — parent of Ava | Upcoming tests, weekly activity, progress cards, reminder preferences |

Sign in from the landing page. The landing page and the first visit to the student home show a four-step **How to use Study Compass** guide (add work → get a plan → practise → see progress). Bring it back any time from **Settings → Show guide**.

The active session, all work, quiz attempts, cards and settings survive a refresh in `localStorage` (`study-compass:v1`). Use **Settings → Reset demo** to restore the starting data and sign out.

---

## What is implemented

### One sign-in, three distinct spaces
- Student and Parent demo profiles; the session is remembered on refresh, with a Sign Out control.
- **Student:** today's plan, upcoming tests/homework, recommended practice, weekly progress, leaderboard, recent activity — all adapted to the grade preset.
- **Parent:** linked learner's tests, homework completion, quiz progress, weekly study activity, configurable dashboard cards, appearance, and reminder preferences.
- Tests and work saved by the student appear on the linked parent dashboard, including reminder fire times.

### Grade presets
Students can switch between **Grade 5, Grade 7 and Grade 10** at any time (Settings or the sidebar).
- **Grade 5:** larger controls, brighter surfaces, simpler copy, 10-minute blocks, 3-question practice.
- **Grade 7:** balanced plan, homework, tests and practice.
- **Grade 10:** O Level exam countdown, revision-first plan, Grade Tracker emphasis.
- The grade only changes presentation and sample material; every task, attempt, flashcard review and mark is preserved.

### Work, subjects and reminders
- **My Subjects:** add/edit/delete subjects, colour and icon, subject pages with notes, tasks and topic practice. Students can also write their own personal notes per subject.
- **My Work:** homework, revision and tests with subject, due date/time, estimated effort, priority, topic, notes and completion. Overdue work is called out. A month calendar shows deadlines at a glance.
- **Test Reminders:** any number of reminders per test, on/off per reminder, lead time (on the day to one week before) and an exact local time. Fire times are derived from the test date, so editing a test automatically moves its reminders. In-app reminders, a reminder history, and optional browser notifications are included.

### Learning
- Grade-appropriate notes and practice questions for Mathematics, Science and English at Grades 5, 7 and 10: 27 topics, 162 questions with explanations.
- **Four question types:** multiple choice (81), fill in the blank (27), short answer (27) and long answer (27). Every quiz mixes the types, and written answers show a model answer and which key points were covered.
- **Flashcards:** create/edit/delete decks and cards; question first, answer on flip; keyboard controls (`Space`/`Enter` flip, `G` got it, `R` review again, arrows navigate); “Review again” cards are prioritised in the next session.
- **Practice quizzes:** score, per-answer explanations, saved attempts by subject and topic. Pop quizzes skip long answers so they stay at about two minutes.
- **Pop quizzes:** on/off, frequency, study hours, random timing, skip/snooze, mixing weak and learned topics.
- **Leaderboard:** fictional classmates ranked by distinct quizzes passed this month at a 70% pass mark; the current student's position updates immediately after passing a new quiz.
- **Arena:** a dedicated page with two views. **Global quiz** runs a grade-specific challenge of six questions mixing every type (multiple choice, fill in the blank, a short answer and a long answer) where every classmate gets the same questions, best score wins and ties go to the fastest time; retries only improve your best. **All students** shows the complete monthly leaderboard, not just the top five.
- **Hard Mode:** harder questions plus a 20-second timer per multiple-choice question; written answers get more time (fill in the blank ×1.2, short ×1.6, long ×4).
- **Focus Mode:** a timer that records sessions into Progress.

### Ask Study Compass (offline-first AI helper)
- Ask a question, request a hint, see a worked example, start a practice quiz, or turn notes into draft flashcards you can edit before saving.
- Recommendations use recent wrong answers and flashcard “Review again” results, and explain why the topic was suggested.
- **Plan my study time:** enter the available minutes and an optional subject focus. The planner ranks unfinished work by deadline, priority, estimated effort and weak topics, fits short blocks into the time, and recalculates when work is completed or the time changes.
- Works with **no API key**. The offline helper retrieves from the reviewed notes/question bank using the selected grade + subject + question keywords, then falls back to the weakest topic.
- If a server-side AI key is configured, the browser calls `/api/assistant`; the key never reaches the client. On failure it silently falls back to the offline helper. Live answers display: *“AI can make mistakes. Check important answers against your notes or with your teacher.”*

### Progress, grades and settings
- **Daily points:** a persistent point log awards check-in (+5), completed tasks (+10), finished quizzes (+10), flashcard reviews (+1), focus sessions (+5) and personal notes (+5). Home and Progress show today's total against a configurable daily goal, the consecutive-day app streak, the best streak and a seven-day history.
- Completed tasks, quiz scores, topic accuracy, study time, streaks and flashcard review history are calculated from saved activity.
- **Grade Tracker:** assessment weights and marks produce a current weighted grade; an expected score for an upcoming assessment produces a separate projection. Rows are editable inline and new assessments can be added.
- **Settings for every role:** Light / Dark / System, five accent colours, text size, density, dashboard cards, default landing page and notification preferences. Students can also choose their daily points goal. Settings are stored per profile. Reset to defaults is available, as is a full demo reset.
- Responsive down to phone widths, with a keyboard-accessible drawer, focus-visible states, modal focus trapping, labelled controls and keyboard quiz/flashcard controls.

---

## How the planner and assistant make decisions

### Planner (rule-based)
`src/lib/planner.ts`

1. Collects unfinished work (optionally limited to the chosen subject).
2. Scores each item: overdue > due today > due in 2 days > due this week; tests weigh more; high priority adds more; matching a weak topic adds a bonus.
3. Turns each item into a short block (10–25 minutes, capped at 10 for Grade 5). Weak topics without matching work become practice blocks; decks with “Review again” cards become a flashcard block.
4. Fills the available minutes highest-score first and adds a short recap if time remains.
5. Every block carries a plain-language `reason`. The plan is recomputed from current state, so marking work done or changing the minutes recalculates it.

### Marking written answers (rule-based)
`src/lib/questions.ts`

1. **Multiple choice:** the chosen option must be the correct one.
2. **Fill in the blank:** the typed answer must match an accepted answer. Numbers are compared by value (`.6` = `0.6`; `15 cm²` counts as `15`) unless the question is marked `exact`. One or two letter slips in longer words are forgiven (`photosynthsis`).
3. **Short answer:** one of the accepted answers must appear in what was typed (`It is 60` counts for `60`), or enough key points must be mentioned.
4. **Long answer:** each question lists key points, each with phrases that count (word stems like `evaporat` match evaporate and evaporation; very short words must be whole words). The answer is correct when it is long enough and covers the required number of points. The student sees which points they covered and the model answer.
5. This is a keyword check, not real understanding: a good answer that uses different words can be marked wrong. The model answer and key points are always shown so the student can judge for themselves.

### Offline assistant
`src/lib/assistant.ts`

1. Tokenises the question (stop words removed) and scores each note for the selected grade/subject using topic, title, summary, key ideas and example.
2. Uses the best note to answer with its summary and matching key ideas; `hint` and `worked example` modes pick the relevant question or note example.
3. If the question names something the notes do not cover (e.g. "area of a triangle" in Grade 7), it says so instead of guessing and lists the topics the notes do cover. Only a general request ("help me study") falls back to the student's weakest topic. With live AI, an uncovered question gets a plain live answer with no unrelated note attached, plus a reminder to check with a teacher.
4. Draft flashcards are generated from the note's key ideas plus two reviewed questions; the student edits and saves them.
5. “Why this topic?” compares missed answers per topic and counts “Review again” cards.

### Local live AI with Ollama
`vite.config.ts` exposes `POST /api/assistant` from the Vite dev/preview server. It reads `OPENAI_API_KEY` (or `AI_API_KEY`) on the server and calls the configured model. The helper works offline when no model is available.

Ollama is the simplest local option. Install it, pull a model that fits your GPU, and keep it running:

```bash
ollama pull qwen3:14b

# 16K-context variant that fits a 12 GB GPU
# Modelfile:
# FROM qwen3:14b
# PARAMETER num_ctx 16384
ollama create qwen3-code:14b -f Modelfile

# FlashAttention + quantized KV cache keeps the 16K model on the GPU
OLLAMA_FLASH_ATTENTION=1 OLLAMA_KV_CACHE_TYPE=q8_0 ollama serve
```

Then set `study-compass/.env`:

```env
OPENAI_API_KEY=ollama-local
AI_MODEL=qwen3-code:14b
AI_API_URL=http://127.0.0.1:11434/v1/chat/completions
AI_REASONING_EFFORT=none
```

`AI_REASONING_EFFORT=none` stops Qwen3 from spending the whole answer budget on hidden reasoning. Remove it for a cloud model, or use a normal OpenAI key:

```env
OPENAI_API_KEY=sk-...
AI_MODEL=gpt-4o-mini
AI_API_URL=https://api.openai.com/v1/chat/completions
```

Without a reachable model the endpoint returns an error and the client falls back to the offline helper. The only context sent is the question, selected grade/subject, a short excerpt from the matching reviewed note and the student's weak-topic summary. No profile name or email is sent. For a static host, run the same endpoint behind your own server; the rest of the app is static.

GPU note: `qwen3:14b` is 9.3 GB at Q4. With FlashAttention and a q8 KV cache, the 16K-context variant uses about 10.3 GB of a 12 GB card and stays fully on the GPU. Without those two settings it spills partly onto the CPU. If the GPU is shared with a game or another model, close it or switch to `qwen3:8b`.

---

## Where to edit content

| File | Purpose |
| --- | --- |
| `src/data/curriculum.ts` | Notes and the multiple-choice bank, answers and explanations — the offline helper's only knowledge source. `answerIndex` is 0-based. |
| `src/data/written-questions.ts` | Fill-in-the-blank, short-answer and long-answer questions: accepted answers, key points and model answers. |
| `src/lib/questions.ts` | Marking rules for every question type. |
| `src/data/seed.ts` | Fictional profiles, subjects, work, decks, attempts, marks, class data and default settings. |
| `src/lib/grade.ts` | Grade presets, copy, practice length and feature emphasis. |
| `src/lib/scoring.ts` | Leaderboard, weighted grade, weak topics, class summary. |
| `src/lib/planner.ts` | Planner ranking and block construction. |
| `src/lib/assistant.ts` | Retrieval, draft cards, weakness insight, live AI client. |
| `src/styles/base.css`, `src/styles/pages.css` | Theme tokens, layout and page styles. |
| `src/styles/tailwind.css` | Tailwind CSS v4 entry point. Theme + utility layers are enabled; Preflight is intentionally skipped so the existing design system is untouched. |

### Styling with Tailwind

Tailwind CSS v4 is installed with `@tailwindcss/vite` and loaded in `vite.config.ts`. `src/styles/tailwind.css` exposes Tailwind's theme and utility layers. Preflight is skipped because Study Compass already has a complete reset in `base.css`; add utility classes to new markup as needed, and keep using the existing `--accent`, `--surface`, `--text` tokens for theme-aware colour.

Question bank review checklist: one correct option, a useful explanation, a hint, the right grade/subject/topic tags, and difficulty `core` or `hard`. For written questions, also check that every reasonable correct answer is in `accept`, that the key points match the model answer, and that the model answer itself passes.

---

## Verification performed

- `npx tsc --noEmit` — clean.
- Marking checks: 40 sample right and wrong answers across all question types are marked as expected, and every model answer passes its own marking.
- `npm run build` — succeeds (Vite production bundle).
- Student journey: sign in → Dark mode → add a test with a reminder → review a flashcard with keyboard → pass a topic quiz → see the leaderboard move → refresh and confirm persistence.
- Parent: appearance/accent and dashboard cards save to the parent profile without changing the student profile.
- Grade switching 5 → 7 → 10 keeps every seeded work item and attempt, changes font size/nav/practice length, and shows the exam countdown at Grade 10.
- Assistant offline answer cites the matching note; planner recalculates after marking work done; draft cards save into a deck.
- Focus Mode records a session; in-app reminder fires into history and shows a toast.

---

## How we built this (AI use)

The AI Hackathon rules welcome AI tools but ask teams to be honest about them, so:

- **AI coding assistants helped write the code.** We used AI tools (including Claude) to generate, explain and debug parts of the app, including the question marking and the first-run guide. Every team member should be able to explain how the planner (`src/lib/planner.ts`), the offline assistant (`src/lib/assistant.ts`) and the marking (`src/lib/questions.ts`) work.
- **AI helped draft study content.** Notes and questions were drafted with AI help. The rules require the team to check AI-made study content for mistakes before users see it, so every question in `src/data/curriculum.ts` and `src/data/written-questions.ts` must be checked by a team member.
- **AI inside the app.** The planner, offline helper and answer marking are rules we wrote and can explain. The optional live helper is a language model (local Ollama or OpenAI) and always shows "AI can make mistakes".
- **Team contributions:** _[fill in: who did what — design, content review, code, testing, demo]_.

## Credits

- [React](https://react.dev/) and [Vite](https://vite.dev/) — MIT licences.
- [Tailwind CSS v4](https://tailwindcss.com/) — MIT licence, installed via `@tailwindcss/vite`.
- **Plus Jakarta Sans** by Tokotype, served via Google Fonts under the SIL Open Font License.
- All interface icons are hand-drawn inline SVG in `src/components/Icon.tsx`.
- All names, classes, grades, questions and sample learning material were written for this demo. No third-party user data or images are included.

Built for the GlenTech Summit I AI Hackathon challenge **“Your Smart Study Space.”**
