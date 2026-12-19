# Study Compass

**Your Smart Study Space** — a working demo built for the GlenTech Summit I AI Hackathon.

Students have homework, tests and revision across several subjects but often do not know what to study next. Study Compass turns that pile into a clear next step: a study plan, targeted practice, reminders, flashcards, progress and grade tracking. Parents get their own linked view and their own preferences.

All people, classes, marks and study history in the app are fictional demo data.

---

## Quick start

```bash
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

**Create an account** from the login page (`#/signup`): pick student or parent, enter a display name (a nickname is fine), an email and a password (8+ characters with a letter and a number), choose a grade (students) or link to your child's student email (parents), and pass the robot check. Passwords are stored only as a salted PBKDF2-SHA-256 hash in this browser, never as plain text, and a new account then logs in with its own password. Settings → Reset demo removes accounts made this way. This is a demo, so the form says so at the top: use a made-up name and email and a password you do not use anywhere else, and the browser is told not to autofill your real name or email. (With the optional Supabase accounts below, a real email is needed for the confirmation message.)

**Use it from another device on your network.** Run `npm run dev:lan` (and `npm run mail:lan` for reset emails), then open `http://<this PC's IP>:5173` on the laptop or phone; Vite prints the address as "Network". Windows may ask to allow Node through the firewall the first time. Everything works there, including sign-up and password reset: browsers block WebCrypto on plain `http://` addresses, so the app falls back to a built-in JavaScript PBKDF2 that gives the same hashes. Reset links use the address you opened, and the inbox is at `http://<this PC's IP>:8025`. Each device keeps its own accounts and progress, because data is saved in that browser. Anyone on the same network can reach these while they run, so use them on a home network.

**Forgot your password?** The **Forgot password?** link on the login page (`#/reset`) offers two ways. **Email me a link** sends a one-time reset link (valid 30 minutes, works once, in the same browser) through the dev server. Locally it goes to a built-in mail catcher, not the internet: run `npm run mail` in a second terminal and open the inbox at http://localhost:8025 (SMTP on 127.0.0.1:1025; set `SMTP_HOST`, `SMTP_PORT` and `MAIL_FROM` in `.env` to use another server). Email reset needs `npm run dev` or `npm run preview`, not the plain static build. Or use the recovery code: each new account is shown a one-time **recovery code** (like `K7QF-2M9X-PL4D`, with Copy and Download buttons) right after sign-up; **Use recovery code** takes your email, that code and a new password, passes the robot check, and then shows a fresh code (each code works once). Five wrong codes lock that email for 5 minutes. Signed in, **Settings → Password and recovery** lets you change your password or make a new code (both need your current password), and a parent can set a new password for a linked child who lost theirs. Recovery codes are stored only as salted hashes, like passwords. The demo accounts keep the shared demo password.

**Online accounts (optional).** Add a free Supabase project and the accounts people create are stored online: real confirmation and reset emails, the same login on every device, and parents link to a child with the child's email plus a family code from the child's Settings. Without the keys nothing changes. Setup steps: [SUPABASE.md](SUPABASE.md).

**Fastest way in:** on the login page, click **Try the demo student** or **Try the demo parent**. That opens Ava or Mia straight away, with no typing and no robot check.

Accounts you create sign in in two steps: first log in (`ava.reyes@glentech.school` or `mia.reyes@example.com`, password `study123`; the **Fill it in** link enters the demo login), then choose **Student** or **Parent**. Before this login you must pass an **I'm not a robot** check (sign-up and password reset use it too): tick the box and pick every picture that matches (three wrong answers lock it for 30 seconds, a pass lasts 2 minutes, and a failed login asks for the check again). A hidden honeypot field also rejects bots that fill in every input. There is no server, so the password and the robot check are demo front doors, not real security; a real deployment would verify a CAPTCHA such as reCAPTCHA or Turnstile on a server. The landing page and the first visit to the student home show a four-step **How to use Study Compass** guide (add work → get a plan → practise → see progress). Bring it back any time from **Settings → Show guide**.

The active session, all work, quiz attempts, cards and settings survive a refresh in `localStorage` (`study-compass:v1`). Use **Settings → Reset demo** to restore the starting data and sign out.

---

## What is implemented

### One sign-in, two distinct spaces
- Student and Parent demo profiles; the session is remembered on refresh, with a Sign Out control.
- **Student:** today's plan, upcoming tests/homework, recommended practice, weekly progress, leaderboard, recent activity — all adapted to the grade preset.
- **Parent:** linked learner's tests, homework completion, quiz progress, weekly study activity, configurable dashboard cards, appearance, and reminder preferences.
- Tests and work saved by the student appear on the linked parent dashboard, including reminder fire times.

### Grade presets
Students can switch between **Grade 5, Grade 7 and Grade 10** at any time (Settings or the sidebar).
- **Grade 5:** larger controls, brighter surfaces, simpler copy, 10-minute blocks; topic quizzes are 15 questions at every grade.
- **Grade 7:** balanced plan, homework, tests and practice.
- **Grade 10:** O Level exam countdown, revision-first plan, Grade Tracker emphasis.
- The grade only changes presentation and sample material; every task, attempt, flashcard review and mark is preserved.

### Work, subjects and reminders
- **My Subjects:** add/edit/delete subjects, colour and icon, subject pages with notes, tasks and topic practice. Students can also write their own personal notes per subject.
- **My Work:** homework, revision and tests with subject, due date/time, estimated effort, priority, topic, notes and completion. Overdue work is called out. A month calendar shows deadlines at a glance.
- **Test Reminders:** any number of reminders per test, on/off per reminder, lead time (on the day to one week before) and an exact local time. Fire times are derived from the test date, so editing a test automatically moves its reminders. In-app reminders, a reminder history, and optional browser notifications are included.

### Learning
- Grade-appropriate notes and practice questions for Mathematics, Science and English at Grades 5, 7 and 10: 27 topics, 405 questions with explanations (15 per topic).
- **Four question types:** multiple choice (216), fill in the blank (81), short answer (81) and long answer (27). Every topic quiz has 15 questions with the types spread evenly through it, and written answers show a model answer and which key points were covered.
- **Flashcards:** create/edit/delete decks and cards; question first, answer on flip; keyboard controls (`Space`/`Enter` flip, `G` got it, `R` review again, arrows navigate); “Review again” cards are prioritised in the next session.
- **Practice quizzes:** 15 questions per topic quiz at every grade; score, per-answer explanations, saved attempts by subject and topic. Pop quizzes and the 3-question quick checks stay short, and pop quizzes skip long answers so they take about two minutes.
- **Pop quizzes:** on/off, frequency, study hours, random timing, skip/snooze, mixing weak and learned topics.
- **Leaderboard:** fictional classmates ranked by distinct quizzes passed this month at a 70% pass mark; the current student's position updates immediately after passing a new quiz.
- **Arena:** a dedicated page with two views. **Global quiz** runs a grade-specific challenge of 15 questions mixing every type (multiple choice, fill in the blank, short answers and a long answer) where every classmate gets the same questions, best score wins and ties go to the fastest time; retries only improve your best. **All students** shows the complete monthly leaderboard, not just the top five.
- **Hard Mode:** harder questions plus a 20-second timer per multiple-choice question; written answers get more time (fill in the blank ×1.2, short ×1.6, long ×4).
- **Focus Mode:** a timer that records sessions into Progress.
- **Music and sound:** seven generated music styles (Lo-fi study, Calm focus, Bright morning, Rainy café with rain, Space drift, Pixel quest 8-bit and Night drive synthwave) with an optional shuffle, plus 60 different sound effects: every kind of action has its own (buttons, links, tabs, tick boxes, windows, log in and out, adding work, subjects, notes, marks, reminders and decks, deleting, quiz start, right, partly right and wrong answers, time's up, quiz pass, Arena result, flashcards, focus sessions, the study helper, test reminders and more). Use the speaker button in the top bar or **Settings → Music and sound** to play or pause, pick or shuffle styles, set each volume, or turn effects and button sounds off. The **Sound library** there plays every effect. Everything is synthesised live with the Web Audio API (no audio files), and the choices are saved per device. Music is off until you press play.

### Ask Study Compass (offline-first AI helper)
- Ask a question, request a hint, see a worked example, start a practice quiz, or turn notes into draft flashcards you can edit before saving.
- Recommendations use recent wrong answers and flashcard “Review again” results, and explain why the topic was suggested.
- **Plan my study time:** enter the available minutes and an optional subject focus. The planner ranks unfinished work by deadline, tests, priority and weak topics, sizes each block from the task's estimated effort, fits the blocks into the time, and recalculates when work is completed or the time changes.
- Works with **no API key**. The offline helper retrieves from the reviewed notes/question bank using the selected grade + subject + question keywords. A specific question the notes do not cover gets an honest "not in your notes" reply; only a general request ("help me study") falls back to the weakest topic. Questions also search the student's own notes for that subject; a matching one is quoted and labelled as their own note, not checked by a teacher.
- If a server-side AI key is configured, the browser calls `/api/assistant`; the key never reaches the client. On failure it silently falls back to the offline helper. Live answers display: *“AI can make mistakes. Check important answers against your notes or with your teacher.”*

### Progress, grades and settings
- **Daily points:** a persistent point log awards check-in (+5), completed tasks (+10), finished quizzes (+10), flashcard reviews (+1), focus sessions (+5) and personal notes (+5). Home and Progress show today's total against a configurable daily goal, the consecutive-day app streak, the best streak and a seven-day history.
- Completed tasks, quiz scores, topic accuracy, study time, streaks and flashcard review history are calculated from saved activity.
- **Grade Tracker:** assessment weights and marks produce a current weighted grade; an expected score for an upcoming assessment produces a separate projection. Rows are editable inline and new assessments can be added.
- **Settings for every role:** Light / Dark / System, five accent colours, text size, density, dashboard cards, default landing page and notification preferences. Students can also choose their daily points goal. Settings are stored per profile. Reset to defaults is available, as is a full demo reset.
- **Backgrounds:** **Settings → Background** offers 25 built-in backgrounds in five types (Plain; gradients: Aurora, Sunset, Ocean, Meadow, Accent glow; patterns: Dots, Graph paper, Notebook, Waves, Confetti; scenes: Mountains, Green hills, Starry sky, Bokeh lights; animated: Colour flow, Bubbles, Drifting blobs, Northern lights, Twinkling stars, Rainy day, Snowfall, Fireflies, Ocean tide, Lava lamp) plus custom ones: any solid colour, a two-colour gradient with its direction, or your own photo with optional blur. A Softness slider lays the page colour over the background so text stays readable, and page headings get a soft halo. Backgrounds adapt to light and dark themes, animations stop when the device asks for reduced motion, and the choice is saved per profile. Photos are shrunk in the browser (to about 1 MB at most) and stored only on this device.
- **Demo video:** a narrated, captioned tour of the real app (sign in, Home, adding work, the study planner, flashcards and quizzes, the Arena, Progress, the parent view and personalising). A voice explains each step, with large subtitles, light lo-fi background music and the app's own sound effects. It plays in the "How to use Study Compass" card on the student Home page, with chapter buttons to jump to each step. After the card is dismissed, **Watch demo** on Home opens it in a window. To record it again after changing the app, start the dev server and run `npm run demo:video`. It uses your installed Chrome or Edge. For the narrator it uses [Piper](https://github.com/rhasspy/piper), a free offline voice, when it is installed in `~/.cache/piper` (`piper/piper.exe` plus `voices/en_US-lessac-medium.onnx` and its `.onnx.json`; set `PIPER_DIR` or `PIPER_VOICE` to use another place or voice). Without Piper it falls back to the built-in Windows voice (`DEMO_VOICE`, e.g. "Microsoft David Desktop").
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
3. **Your own notes too.** In question mode it also scores the student's personal notes for that subject with the same word matching (a question word in the title counts 4, in the body 2; words like "study" or "notes" are skipped). The best one is quoted (its two or three lines that share the most words with the question) under the label *From your own note "…" (not checked by a teacher)*. If a reviewed note also matches, both are shown and the reviewed one is labelled as reviewed. Personal notes are never sent to the live AI.
4. If the question names something the notes do not cover (e.g. "area of a triangle" in Grade 7), it says so instead of guessing and lists the topics the notes do cover. Only a general request ("help me study") falls back to the student's weakest topic. With live AI, an uncovered question gets a plain live answer with no unrelated note attached, plus a reminder to check with a teacher.
5. Draft flashcards are generated from the note's key ideas plus two reviewed questions; the student edits and saves them.
6. “Why this topic?” compares missed answers per topic and counts “Review again” cards.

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
| `src/data/extra-questions.ts` | 9 more questions per topic (5 multiple choice, 2 fill in the blank, 2 short) so every topic has 15. |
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

- `npm test` (Vitest) — 261 automated checks pass:
  - **Question bank** (`src/data/curriculum.test.ts`): 27 topics with exactly 15 questions each (405 in all), unique ids, every multiple-choice question has four different options and a valid answer, and every question has an explanation and a hint.
  - **Marking** (`src/lib/questions.test.ts`): each of the 189 written questions' own model answer is marked correct, plus 23 hand-written right and wrong answers across all four types (`.6` = `0.6`, `15 cm²` counts as `15`, `photosynthsis` is forgiven, "It is 60" counts for `60`, and a too-short long answer fails).
  - **Planner** (`src/lib/planner.test.ts`): overdue work comes first, a test outranks homework due the same day, the plan never goes over the minutes available, Grade 5 blocks are 10 minutes or less, and every block has a reason.
  - **Helper matching** (`src/lib/assistant.test.ts`): a question that names a topic finds that note, a question outside the notes is reported as not matched, and "help me study" picks the weakest topic. With the student's own notes: a matching personal note is quoted and named, a question matching both shows both with the right labels, other subjects' notes are ignored, the answer is unchanged when there are no personal notes, and personal notes never appear in what is sent to the live AI.
- `npm run typecheck` — clean.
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
- **AI helped draft study content.** Notes and questions were drafted with AI help. The rules require the team to check AI-made study content for mistakes before users see it, so every question in `src/data/curriculum.ts`, `src/data/written-questions.ts` and `src/data/extra-questions.ts` must be checked by a team member.
- **AI inside the app.** The planner, offline helper and answer marking are rules we wrote and can explain. The optional live helper is a language model (local Ollama or OpenAI) and always shows "AI can make mistakes".
- **Team contributions:** _[fill in: who did what — design, content review, code, testing, demo]_.

## Credits

- [React](https://react.dev/) and [Vite](https://vite.dev/) — MIT licences.
- [Tailwind CSS v4](https://tailwindcss.com/) — MIT licence, installed via `@tailwindcss/vite`.
- **Plus Jakarta Sans** by Tokotype, served via Google Fonts under the SIL Open Font License.
- All interface icons are hand-drawn inline SVG in `src/components/Icon.tsx`.
- All names, classes, grades, questions and sample learning material were written for this demo. No third-party user data or images are included.

Built for the GlenTech Summit I AI Hackathon challenge **“Your Smart Study Space.”**
