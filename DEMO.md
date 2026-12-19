# 90-second judging demo

A tight script for the GlenTech Summit I AI Hackathon. Rehearse once, then reset the demo from **Settings → Reset demo** before going on stage. Run the app with `npm run dev` (with no Supabase keys in `.env`), so the live AI proxy is there and the login page shows the demo buttons.

---

### 0:00–0:08 — Intro

> “We're **Team TwinCore**: Aazan and Ayyat. We are in **[GRADE LEVELS — fill in]**. Study Compass is our smart study space, with sample Grade 5, 7 and 10 material. It is built with **React 19, TypeScript, Vite 7 and Tailwind CSS 4**, and everything is saved in the browser.”

*(The login page is open.)*

### 0:08–0:18 — Student sign-in + personalisation

1. Click **Try the demo student**. Ava Reyes (Grade 7) opens straight on **Home**. Say: “For the demo there's no typing. Accounts people create log in with a password and an ‘I'm not a robot’ check.”
2. Open **Settings**, click **Dark**.
3. Say: “Theme, accent, text size, density and dashboard cards save to each profile independently.”
4. Click **Home** in the sidebar and point at **Daily points**: “The check-in keeps the streak alive; the goal is editable in Settings.”

### 0:18–0:36 — Add a test with a reminder + practice loop

1. **My Work → Add task → Test**.
2. Type “Science: Ecosystems Test”, due in 5 days; leave **Add a reminder** on; choose **1 day before, 6:00 PM**; **Add work**.
3. Say: “The reminder is scheduled from the test date — change the date and the reminder moves with it.”
4. **Learning → Flashcards → Study**. Press **Space** to flip, **G** for got it. Point out “Review again” cards are first next session.
5. **Practice quizzes** → under **Practice by topic**, **Fractions & decimals → Practise again**. The quiz mixes multiple choice, fill in the blank (type `0.6`), a short answer (`5/6`) and a long answer. After the long answer, point at the ticks for the key points covered and the model answer: "Written answers are marked by rules we can explain: key points and accepted answers."
6. Open **Arena**: show the **Fractions Face-off** challenge (15 questions, every type, same for everyone) and full class standings. Switch to **All students** to show the complete monthly leaderboard.

### 0:36–0:52 — Ask Study Compass + planner

1. Open **Ask Compass**, ask: *“Why is 2/3 the same as 8/12?”* → show the cited note, then **Make flashcards** → **Review & save**.
2. Scroll to **Plan my study time**, set **30 minutes**, click **Make my plan**.
3. Point at the **Why** line on each block. Mark the overdue item **Done** → “The plan recalculates automatically.”
4. Say: “This works with no API key. The key, if configured, stays on the server.”

### 0:52–1:10 — Calendar + personal notes

1. Open **My Work** and switch to **Calendar**. Select the test day and show the agenda.
2. Open **Subjects → Mathematics**, **Add note**: title “My percent tricks”, note “To find 10 percent, divide by 10. To find 5 percent, halve the 10 percent.”
3. Open **Ask Compass** (Mathematics) and ask *“How do I find 5 percent of a number?”* Point at **From your own note “My percent tricks” (not checked by a teacher)**. Say: “The helper searches the student's own notes too, and labels them as not checked by a teacher.”

### 1:10–1:28 — Parent view

1. Click **Sign out**, then **Try the demo parent** (Mia Reyes).
2. Point at **Upcoming tests** — the test added by Ava is there.
3. Show **Weekly study summary**, homework completion and subject progress.
4. Open **Settings** → toggle a dashboard card, change the accent colour, show reminder preferences. Say: “Parent choices never overwrite the student's settings.”

### 1:28–1:30 — Close

> “Plan what to study, practise what is tricky, and see it add up — Study Compass.”

---

## Reset / backup plan

- Before the demo: **Settings → Reset demo** (either profile). It also signs out.
- If the browser is offline, the font falls back to a system font; all functionality still works.
- If live AI is configured and fails, the offline helper answers automatically — say “we fall back to the reviewed notes and question bank.”
- Keep a second browser window with the app already on the login page as a backup.
