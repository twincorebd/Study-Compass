/**
 * Records the narrated Study Compass demo video by driving the real app in Chrome.
 *
 *   1. Start the dev server:  npm run dev -- --host 127.0.0.1
 *   2. Run:                   npm run demo:video
 *
 * How it works:
 *  - The narration lines below are spoken by a built-in Windows voice
 *    (System.Speech, offline) into WAV clips. Set DEMO_VOICE to choose one,
 *    e.g. "Microsoft David Desktop". Off Windows, the video is made without a voice.
 *  - A fresh copy of the demo (seed data) is driven with a visible pointer. Each scene
 *    waits for its line to finish, and large subtitles change in step with the voice.
 *  - Frames come from the Chrome DevTools screencast. They are played back on a canvas
 *    in Chrome with the voice clips and encoded by MediaRecorder, so no ffmpeg is needed.
 *
 * Writes public/demo/study-compass-demo.(mp4|webm), public/demo/poster.jpg and
 * src/data/demoVideo.json (file name, length and chapter times for the player).
 */
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.DEMO_URL ?? "http://127.0.0.1:5173/";
const VOICE = process.env.DEMO_VOICE ?? "Microsoft Zira Desktop";
/** Piper (https://github.com/rhasspy/piper): a natural-sounding offline voice. Used when installed. */
const PIPER_DIR = process.env.PIPER_DIR ?? join(homedir(), ".cache", "piper");
const PIPER_EXE = join(PIPER_DIR, "piper", process.platform === "win32" ? "piper.exe" : "piper");
const PIPER_MODEL = process.env.PIPER_VOICE ?? join(PIPER_DIR, "voices", "en_US-lessac-medium.onnx");
const USE_PIPER = existsSync(PIPER_EXE) && existsSync(PIPER_MODEL);
const W = 1280;
const H = 720;
const STATE_KEY = "study-compass:v1";

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("Chrome or Edge not found. Set CHROME_PATH.");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* --------------------------------- narration --------------------------------- */
const LINES = {
  welcome: "Welcome to Study Compass, your smart study space. In the next two minutes, you'll see how it helps you plan your work, practise, and watch your progress grow.",
  signin: "First, sign in. Tap Try the demo student to jump straight in. Or create your own account, with a quick I'm not a robot check to keep the app safe.",
  home: "This is your Home page. It shows today's plan, your upcoming tests, and your streak. New students also get a simple four step guide, and this video.",
  work: "Step one: add your work. Put in your homework and tests with a due date, like this science poster.",
  reminders: "Tests get reminders, so nothing sneaks up on you. They pop up in the app, and as browser alerts.",
  plan: "Step two: get a plan. Tell Study Compass how many minutes you have. It picks what to do first, and explains why.",
  cards: "Step three: practise. Study notes and flashcards made for your grade. Flip a card, then mark whether you got it.",
  quiz: "Then test yourself with quizzes: multiple choice, fill in the blank, and short and long answers. You get feedback on every question.",
  arena: "In the Arena, you can challenge your classmates to fifteen question rounds, and climb the leaderboard.",
  progress: "Step four: see your progress. Points, streaks, quiz scores and grades all update as you go.",
  parents: "Parents get their own view. Sign out, then tap Try the demo parent. Progress, alerts, and reminders are all at a glance, so they can support you.",
  style: "And you can make it yours, with themes, animated backgrounds, study music, and sound effects.",
  outro: "You're ready! Just follow the four steps on your Home page. Happy studying with Study Compass.",
};

/** Text shown on screen. Same words as the voice, with normal punctuation. */
const SUBTITLE_TEXT = {
  ...LINES,
  signin: "First, sign in. Tap “Try the demo student” to jump straight in. Or create your own account, with a quick “I’m not a robot” check to keep the app safe.",
  parents: "Parents get their own view. Sign out, then tap “Try the demo parent”. Progress, alerts and reminders are all at a glance, so they can support you.",
  home: "This is your Home page. It shows today’s plan, your upcoming tests and your streak. New students also get a simple four-step guide, and this video.",
  arena: "In the Arena, you can challenge your classmates to 15-question rounds, and climb the leaderboard.",
};

/** Speaks every line into a WAV clip (Piper if installed, else the Windows voice). Returns {key: {file, seconds}}. */
function makeVoice() {
  if (USE_PIPER) return makePiperVoice();
  if (process.platform !== "win32") {
    console.warn("No Windows voice here: the video will be made without narration.");
    return {};
  }
  const dir = join(tmpdir(), "study-compass-voice");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "lines.json"), JSON.stringify(Object.entries(LINES).map(([key, text]) => ({ key, text }))), "utf8");
  const ps1 = `
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$dir = "${dir.replace(/\\/g, "\\\\")}"
$lines = Get-Content -Raw -Encoding UTF8 (Join-Path $dir "lines.json") | ConvertFrom-Json
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
try { $s.SelectVoice("${VOICE}") } catch { Write-Host "Voice not found, using the default voice." }
$s.Rate = 0
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(24000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($line in $lines) {
  $s.SetOutputToWaveFile((Join-Path $dir ($line.key + ".wav")), $fmt)
  $s.Speak($line.text)
}
$s.SetOutputToNull()
`;
  writeFileSync(join(dir, "speak.ps1"), ps1, "utf8");
  execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(dir, "speak.ps1")], { stdio: "inherit" });
  return readClips(dir);
}

function makePiperVoice() {
  const dir = join(tmpdir(), "study-compass-voice");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [key, text] of Object.entries(LINES)) {
    execFileSync(PIPER_EXE, [
      "--model", PIPER_MODEL,
      "--output_file", join(dir, `${key}.wav`),
      "--length_scale", "1.06", // a touch slower than default, easier to follow
      "--noise_scale", "0.6",
      "--noise_w", "0.75",
      "--sentence_silence", "0.32",
    ], { input: text, stdio: ["pipe", "ignore", "ignore"] });
  }
  return readClips(dir);
}

function readClips(dir) {
  const clips = {};
  for (const key of Object.keys(LINES)) {
    const file = join(dir, `${key}.wav`);
    const buf = readFileSync(file);
    const byteRate = buf.readUInt32LE(28);
    let offset = 12;
    let dataBytes = 0;
    while (offset < buf.length - 8) {
      const id = buf.toString("ascii", offset, offset + 4);
      const size = buf.readUInt32LE(offset + 4);
      if (id === "data") { dataBytes = size; break; }
      offset += 8 + size;
    }
    clips[key] = { file, seconds: dataBytes / byteRate };
  }
  return clips;
}

/** Splits a line into short subtitle chunks (about two lines each on screen). */
function chunks(text, max = 78) {
  const out = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (sentence.length <= max) { out.push(sentence); continue; }
    const parts = sentence.split(/(?<=[,:])\s+/);
    let current = "";
    for (const part of parts) {
      if (current && (current + " " + part).length > max) { out.push(current); current = part; }
      else current = current ? current + " " + part : part;
    }
    if (current) out.push(current);
  }
  return out;
}

/* ---------------------- overlay drawn inside the app page ---------------------- */
const OVERLAY = () => {
  const install = () => {
    if (document.getElementById("demo-style")) return;
    const style = document.createElement("style");
    style.id = "demo-style";
    style.textContent = `
      #demo-cap { position: fixed; left: 50%; bottom: 22px; transform: translate(-50%, 10px); z-index: 2147483003;
        display: grid; justify-items: center; gap: 8px; width: max-content; max-width: 1180px;
        opacity: 0; transition: opacity .3s, transform .3s; pointer-events: none; }
      #demo-cap.on { opacity: 1; transform: translate(-50%, 0); }
      #demo-cap b { font: 800 15px/1 "Plus Jakarta Sans", system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase;
        color: #fff; padding: 7px 14px; border-radius: 999px; background: linear-gradient(135deg, #7a63ff, #3fb8b4);
        box-shadow: 0 6px 18px rgba(20, 16, 60, .35); }
      #demo-cap b:empty { display: none; }
      #demo-cap span { display: block; text-align: center; max-width: 1180px; padding: 14px 28px 16px; border-radius: 16px;
        background: rgba(8, 10, 26, .9); color: #fff; box-shadow: 0 16px 44px rgba(5, 5, 20, .45);
        font: 700 33px/1.32 "Plus Jakarta Sans", system-ui, sans-serif; letter-spacing: -.005em;
        text-shadow: 0 2px 3px rgba(0, 0, 0, .6); text-wrap: balance; }
      #demo-title { position: fixed; inset: 0; z-index: 2147483001; display: grid; place-items: center; text-align: center;
        background: radial-gradient(60% 60% at 15% 10%, #8b7bf0 0, transparent 70%), radial-gradient(60% 60% at 90% 90%, #3fc8c0 0, transparent 70%), #2b2370;
        color: #fff; font-family: "Plus Jakarta Sans", system-ui, sans-serif; opacity: 0; transition: opacity .6s; pointer-events: none; }
      #demo-title.on { opacity: 1; }
      #demo-title > div { transform: translateY(-60px); }
      #demo-title .logo { width: 96px; height: 96px; margin: 0 auto 22px; border-radius: 28px; display: grid; place-items: center;
        background: rgba(255,255,255,.16); box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); font-size: 52px; }
      #demo-title h1 { font-size: 64px; letter-spacing: -.02em; margin: 0 0 12px; }
      #demo-title p { font-size: 26px; opacity: .92; margin: 0 auto; max-width: 900px; font-weight: 500; }
      #demo-title small { display: block; margin-top: 22px; font-size: 18px; opacity: .75; }
      #demo-cursor { position: fixed; left: 0; top: 0; z-index: 2147483002; width: 30px; height: 30px; pointer-events: none;
        transition: left .75s cubic-bezier(.4,0,.2,1), top .75s cubic-bezier(.4,0,.2,1); filter: drop-shadow(0 3px 4px rgba(0,0,0,.35)); }
      .demo-ripple { position: fixed; z-index: 2147483001; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
        border: 3px solid #7a63ff; pointer-events: none; animation: demo-ripple .6s ease-out forwards; }
      @keyframes demo-ripple { to { transform: scale(3.6); opacity: 0; } }
    `;
    document.head.appendChild(style);
    const cap = document.createElement("div");
    cap.id = "demo-cap";
    cap.innerHTML = "<b></b><span></span>";
    const title = document.createElement("div");
    title.id = "demo-title";
    title.innerHTML = `<div><div class="logo">🧭</div><h1></h1><p></p><small></small></div>`;
    const cursor = document.createElement("div");
    cursor.id = "demo-cursor";
    cursor.innerHTML = `<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 9.5-6.6 1.4L16 20l-2.8 1.4-3.6-7.2L4 19z" fill="#fff" stroke="#1d1b3a" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    const pos = window.__demoPos ?? { x: 640, y: 420 };
    cursor.style.left = pos.x + "px";
    cursor.style.top = pos.y + "px";
    document.body.append(cap, title, cursor);
  };
  let timers = [];
  window.__demo = {
    install,
    /** Shows subtitle chunks one after another: [[text, startSeconds], ...]. */
    subtitles(step, parts) {
      install();
      timers.forEach(clearTimeout);
      timers = [];
      const cap = document.getElementById("demo-cap");
      cap.querySelector("b").textContent = step || "";
      if (!parts.length) return cap.classList.remove("on");
      parts.forEach(([text, at]) => {
        timers.push(setTimeout(() => {
          cap.querySelector("span").textContent = text;
          cap.classList.add("on");
        }, at * 1000));
      });
    },
    hideSubtitles() {
      timers.forEach(clearTimeout);
      document.getElementById("demo-cap")?.classList.remove("on");
    },
    title(h, p, small) {
      install();
      const t = document.getElementById("demo-title");
      if (!h) return t.classList.remove("on");
      t.querySelector("h1").textContent = h;
      t.querySelector("p").textContent = p || "";
      t.querySelector("small").textContent = small || "";
      t.classList.add("on");
    },
    move(x, y) {
      install();
      window.__demoPos = { x, y };
      const c = document.getElementById("demo-cursor");
      c.style.left = x + "px";
      c.style.top = y + "px";
    },
    ripple(x, y) {
      const r = document.createElement("div");
      r.className = "demo-ripple";
      r.style.left = x + "px";
      r.style.top = y + "px";
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 700);
    },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install);
  else install();
};

/* ------------------------------------ setup ------------------------------------ */
console.log(`Making the voice (${USE_PIPER ? "Piper, " + PIPER_MODEL.split(/[\\/]/).pop() : VOICE})…`);
const clips = makeVoice();
const spoken = Object.values(clips).reduce((sum, c) => sum + c.seconds, 0);
if (spoken) console.log(`  ${Object.keys(clips).length} lines, ${spoken.toFixed(1)} s of speech`);

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
// Keep the recorded app silent: nothing should come out of the speakers while recording.
// (Its music and effects are mixed into the file later, in the encode step.)
await context.addInitScript(() => {
  try {
    localStorage.setItem("study-compass:sound", JSON.stringify({ effects: false, effectsVolume: 0, taps: false, music: false, musicVolume: 0, track: "lofi", shuffle: false }));
  } catch { /* ignore */ }
});
await context.addInitScript(OVERLAY);
const page = await context.newPage();
page.setDefaultTimeout(5000);

// Fresh demo data, nothing signed in yet.
await page.goto(BASE, { waitUntil: "networkidle" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "networkidle" });
await sleep(800);

const title = (h, p, small) => page.evaluate(([a, b, c]) => window.__demo.title(a, b, c), [h, p, small]);

/* Narration timing: say() starts a line; anything that changes the page waits for it to end first. */
let start = 0;
let speechEnds = 0;
const cues = [];
/** App sound effects to play in the video: {effect, at}. */
const sfxCues = [];
const sfx = (effect, delay = 0) => { if (start) sfxCues.push({ effect, at: Date.now() / 1000 - start + delay }); };
async function speechDone(gap = 0.35) {
  const left = speechEnds + gap - Date.now() / 1000;
  if (left > 0) await sleep(left * 1000);
}
let lastSubs = null;
/** After a page reload, shows the rest of the current line's subtitles again. */
async function resumeSubtitles() {
  if (!lastSubs) return;
  const elapsed = Date.now() / 1000 - lastSubs.at;
  const shown = lastSubs.timed.filter(([, at]) => at <= elapsed).pop();
  const rest = lastSubs.timed.filter(([, at]) => at > elapsed).map(([t, at]) => [t, at - elapsed]);
  const parts = shown ? [[shown[0], 0], ...rest] : rest;
  await page.evaluate(([s, t]) => window.__demo.subtitles(s, t), [lastSubs.step, parts]);
}
async function say(step, key) {
  await speechDone();
  const now = Date.now() / 1000;
  const seconds = clips[key]?.seconds ?? Math.max(3, LINES[key].split(" ").length / 2.6);
  const parts = chunks(SUBTITLE_TEXT[key]);
  const totalChars = parts.reduce((n, p) => n + p.length, 0);
  let at = 0;
  const timed = parts.map((text) => {
    const item = [text, at];
    at += (text.length / totalChars) * seconds;
    return item;
  });
  await page.evaluate(([s, t]) => window.__demo.subtitles(s, t), [step, timed]);
  lastSubs = { step, timed, at: now };
  if (clips[key]) cues.push({ key, at: now - start });
  speechEnds = now + seconds;
}

/** Moves the visible pointer to an element, then clicks it for real. */
async function click(locator, { pause = 450, sound = "tap" } = {}) {
  const target = locator.first();
  await target.scrollIntoViewIfNeeded();
  await sleep(250);
  const box = await target.boundingBox();
  if (!box) throw new Error("no box");
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.evaluate(([px, py]) => window.__demo.move(px, py), [x, y]);
  await sleep(800);
  await page.evaluate(([px, py]) => window.__demo.ripple(px, py), [x, y]);
  if (sound) sfx(sound);
  await page.mouse.click(x, y);
  await sleep(pause);
}
async function point(locator) {
  const box = await locator.first().boundingBox();
  if (box) await page.evaluate(([px, py]) => window.__demo.move(px, py), [Math.round(box.x + box.width * 0.6), Math.round(box.y + box.height / 2)]);
  await sleep(800);
}
async function tryStep(name, fn) {
  try {
    await fn();
  } catch (error) {
    console.warn(`  (skipped part of "${name}": ${error.message.split("\n")[0]})`);
  }
}
async function smoothScroll(dy, steps = 30) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps);
    await sleep(28);
  }
}
async function signInAs(profileId) {
  await speechDone(0.2);
  await page.evaluate(([key, id]) => {
    const state = JSON.parse(localStorage.getItem(key));
    state.activeProfileId = id;
    localStorage.setItem(key, JSON.stringify(state));
  }, [STATE_KEY, profileId]);
  await page.reload({ waitUntil: "networkidle" });
  sfx("login");
  await sleep(700);
}
async function go(path) {
  await speechDone(0.2);
  sfx("nav");
  await page.evaluate((p) => { location.hash = "#" + p; }, path);
  await sleep(700);
  await page.mouse.move(5, 5);
}

/* ---- screen capture ---- */
const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  frames.push({ t: metadata.timestamp, data });
  try { await cdp.send("Page.screencastFrameAck", { sessionId }); } catch { /* closed */ }
});
const chapters = [];
const chapter = (label) => chapters.push({ label, at: Date.now() / 1000 });

/* ------------------------------------ tour ------------------------------------ */
console.log("Recording…");
await page.evaluate(() => window.__demo.install());
await title("Study Compass", "Your smart study space: plan your work, practise, and see your progress grow.", "A two-minute tour");
await sleep(900);
mkdirSync(join(ROOT, "public/demo"), { recursive: true });
await page.screenshot({ path: join(ROOT, "public/demo/poster.jpg"), type: "jpeg", quality: 82 });
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 78, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
start = Date.now() / 1000;
await sleep(600);
chapter("Welcome");
sfx("chime", -0.3);
await say("", "welcome");
await speechDone(0.5);

// Sign in
await title("");
await sleep(500);
chapter("Sign in");
await say("Start", "signin");
let signedIn = false;
await tryStep("sign in", async () => {
  await point(page.getByRole("button", { name: "Try the demo student" }));
  await sleep(2600);
  await point(page.locator("#login-email"));
  await sleep(2200);
  await speechDone(0.2);
  await click(page.getByRole("button", { name: "Try the demo student" }), { pause: 700, sound: "login" });
  signedIn = (await page.evaluate(() => location.hash)).includes("home");
});

// Home
if (!signedIn) await signInAs("stu-ava");
chapter("Home");
await say("Home", "home");
await sleep(1500);
await tryStep("home", async () => {
  await point(page.locator(".how-steps-card"));
  await sleep(1200);
  await smoothScroll(420);
  await sleep(1500);
  await smoothScroll(-420);
});

// Step 1: add work
await go("/work");
chapter("1 · Add work");
await say("Step 1", "work");
await tryStep("add work", async () => {
  await click(page.getByRole("button", { name: "Add task", exact: true }), { pause: 600, sound: "open" });
  await click(page.locator("#work-title"), { pause: 200 });
  await page.locator("#work-title").pressSequentially("Science: Volcano poster", { delay: 50 });
  await sleep(300);
  await page.locator("#work-subject").selectOption({ label: "Science" }).catch(() => {});
  await sleep(500);
  await click(page.getByRole("dialog").getByRole("button", { name: "Add work" }), { pause: 800, sound: "addWork" });
});
await say("Step 1", "reminders");
await tryStep("reminders", async () => point(page.getByRole("button", { name: /Manage reminders/ })));

// Step 2: plan
await go("/assistant?minutes=30");
chapter("2 · Get a plan");
await say("Step 2", "plan");
await tryStep("plan", async () => {
  await click(page.getByRole("button", { name: "45 min", exact: true }), { pause: 500, sound: "tab" });
  await click(page.getByRole("button", { name: "Make my plan", exact: true }), { pause: 900, sound: "success" });
  await page.locator(".plan-summary-bar").scrollIntoViewIfNeeded();
  await sleep(600);
  await smoothScroll(-160, 12);
});

// Step 3: practise
await go("/learning");
chapter("3 · Practise");
await say("Step 3", "cards");
await tryStep("flashcards", async () => {
  await click(page.getByRole("tab", { name: "Flashcards", exact: true }), { pause: 600, sound: "tab" });
  await click(page.getByRole("button", { name: "Study", exact: true }), { pause: 900, sound: "open" });
  await click(page.locator("button.flashcard"), { pause: 1500, sound: "flip" });
  await click(page.getByRole("button", { name: /^Got it/ }), { pause: 900, sound: "cardGot" });
  await click(page.locator("button.flashcard"), { pause: 1300, sound: "flip" });
  await speechDone(0);
  await click(page.getByRole("button", { name: "Close flashcards" }), { pause: 400, sound: "close" });
});
if (await page.getByRole("dialog").count()) await page.keyboard.press("Escape");
await say("Step 3", "quiz");
await tryStep("quiz", async () => {
  await click(page.getByRole("tab", { name: "Practice quizzes", exact: true }), { pause: 600, sound: "tab" });
  await click(page.getByRole("button", { name: "Practise again", exact: true }), { pause: 1000, sound: "quizStart" });
  // Pick the right answer for the first question so the demo shows a correct result.
  const answer = await page.evaluate(async () => {
    const prompt = document.querySelector("[role=dialog] h2, [role=dialog] h3, [role=dialog] legend")?.textContent?.trim();
    const mod = await import("/src/data/curriculum.ts");
    const q = mod.QUESTIONS.find((item) => item.prompt === prompt);
    return q && Array.isArray(q.options) ? q.options[q.answerIndex] : null;
  });
  const dialog = page.getByRole("dialog");
  if (answer) await click(dialog.locator("label").filter({ hasText: answer }), { pause: 500, sound: "select" });
  else await click(dialog.locator("label").first(), { pause: 500, sound: "select" });
  await click(dialog.getByRole("button", { name: "Check answer" }), { pause: 1500, sound: answer ? "correct" : "press" });
  await speechDone(0.3);
  await click(dialog.getByRole("button", { name: "Exit quiz" }), { pause: 400, sound: "close" });
  if (await page.getByRole("dialog").count()) await page.keyboard.press("Escape");
});

// Arena
await go("/arena");
chapter("Arena");
await say("Arena", "arena");
await sleep(1500);
await smoothScroll(300);

// Step 4: progress
await go("/progress");
chapter("4 · Progress");
await say("Step 4", "progress");
await sleep(1400);
await smoothScroll(480);
await sleep(1600);
await smoothScroll(420);

// Parents: the line is spoken while the pointer signs out and taps the demo parent button.
await speechDone(0.2);
chapter("Parents");
await say("Parents", "parents");
await page.evaluate((key) => {
  const state = JSON.parse(localStorage.getItem(key));
  state.activeProfileId = null;
  localStorage.setItem(key, JSON.stringify(state));
}, STATE_KEY);
await page.reload({ waitUntil: "networkidle" });
await resumeSubtitles();
let parentIn = false;
await tryStep("parent sign in", async () => {
  await sleep(1200);
  await click(page.getByRole("button", { name: "Try the demo parent" }), { pause: 700, sound: "login" });
  parentIn = (await page.evaluate(() => location.hash)).includes("parent");
});
if (!parentIn) await signInAs("par-mia");
await sleep(1600);
await smoothScroll(460);

// Make it yours
await signInAs("stu-ava");
await go("/settings");
chapter("Make it yours");
await say("Make it yours", "style");
await tryStep("background", async () => {
  await page.locator(".bg-picker").scrollIntoViewIfNeeded();
  await sleep(400);
  await click(page.locator(".bg-swatch").filter({ hasText: "Northern lights" }), { pause: 800, sound: "backdrop" });
});
await go("/home");
await sleep(800);

// Outro
await speechDone(0.2);
chapter("Get started");
sfx("fanfare", 0.4);
await title("You’re ready!", "Follow the four steps on your Home page: add work, get a plan, practise, see your progress.", "Study Compass");
await sleep(500);
await say("", "outro");
await speechDone(1.2);
await page.evaluate(() => window.__demo.hideSubtitles());
await sleep(600);

await cdp.send("Page.stopScreencast");
await sleep(300);
const end = Date.now() / 1000;
console.log(`Captured ${frames.length} frames over ${(end - start).toFixed(1)} s`);

/* --------------------------------- encode --------------------------------- */
console.log("Encoding with the voice (plays the recording back in real time)…");
const enc = await context.newPage();
// Same origin as the dev server, so the app's sound engine can be imported.
await enc.goto(BASE + "src/lib/sound.ts", { waitUntil: "domcontentloaded" });
await enc.setContent(`<canvas id="c" width="${W}" height="${H}"></canvas>`);
const usable = frames.filter((f) => f.t >= start - 0.05);
for (let i = 0; i < usable.length; i += 60) {
  const batch = usable.slice(i, i + 60).map((f) => [f.t - start, f.data]);
  await enc.evaluate((b) => { (window.__frames ??= []).push(...b); }, batch);
}
const audio = cues.map((c) => [c.at, readFileSync(clips[c.key].file).toString("base64")]);
const result = await enc.evaluate(async ([total, audioCues, effectCues]) => {
  const frames = window.__frames;
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const types = true
    ? ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4;codecs=avc1,opus", "video/webm;codecs=vp9,opus", "video/webm"]
    : ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  const mimeType = types.find((t) => MediaRecorder.isTypeSupported(t));
  const decode = async (b64) => createImageBitmap(await (await fetch("data:image/jpeg;base64," + b64)).blob());

  // Voice clips go through Web Audio into the same stream as the canvas.
  const ac = new AudioContext({ sampleRate: 48000 });
  await ac.resume();
  const dest = ac.createMediaStreamDestination();
  // A limiter on the final mix, so loud words never clip.
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  limiter.connect(dest);
  const voice = ac.createGain();
  voice.gain.value = 0.62;
  voice.connect(limiter);

  // The app's music and effects: hand its engine this same context, with its
  // "speakers" being a bus that feeds the recording. The bus dips under the voice.
  const appBus = ac.createGain();
  appBus.gain.value = 1;
  appBus.connect(limiter);
  Object.defineProperty(ac, "destination", { value: appBus });
  window.AudioContext = function SharedContext() { return ac; };
  const sound = await import("/src/lib/sound.ts");
  sound.setSoundPrefs({ effects: true, effectsVolume: 0.55, taps: true, music: false, musicVolume: 0.45, track: "lofi", shuffle: false });
  const buffers = [];
  for (const [at, b64] of audioCues) {
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    buffers.push([at, await ac.decodeAudioData(bytes.buffer)]);
  }

  const first = await decode(frames[0][1]);
  ctx.drawImage(first, 0, 0, canvas.width, canvas.height);
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_400_000, audioBitsPerSecond: 96_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (recorder.onstop = r));
  recorder.start(1000);
  const t0 = performance.now();
  const a0 = ac.currentTime;
  for (const [at, buffer] of buffers) {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(voice);
    src.start(a0 + at);
    // Duck the music and effects while the narrator talks.
    appBus.gain.setTargetAtTime(0.55, a0 + at - 0.15, 0.12);
    appBus.gain.setTargetAtTime(1, a0 + at + buffer.duration + 0.1, 0.3);
  }
  sound.setSoundPrefs({ music: true });
  for (const { effect, at } of effectCues) {
    setTimeout(() => sound.playSound(effect), Math.max(0, at * 1000 - (performance.now() - t0)));
  }
  // Fade the music out at the end.
  setTimeout(() => sound.setSoundPrefs({ music: false }), Math.max(0, total * 1000 - 2600));
  let next = frames.length > 1 ? decode(frames[1][1]) : null;
  for (let i = 1; i < frames.length; i++) {
    const bitmap = await next;
    next = i + 1 < frames.length ? decode(frames[i + 1][1]) : null;
    const wait = frames[i][0] * 1000 - (performance.now() - t0);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
  }
  // Keep the canvas "changing" so the last frame is held until the end.
  const holdUntil = t0 + Math.max(total * 1000, performance.now() - t0 + 400);
  while (performance.now() < holdUntil) {
    ctx.fillStyle = "rgba(0,0,0,0.001)";
    ctx.fillRect(0, 0, 1, 1);
    await new Promise((r) => setTimeout(r, 1000 / 30));
  }
  recorder.stop();
  await done;
  const blob = new Blob(chunks, { type: mimeType });
  const dataUrl = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  return { mimeType, dataUrl, audioState: ac.state };
}, [end - start, audio, sfxCues]);

const ext = result.mimeType.startsWith("video/mp4") ? "mp4" : "webm";
const outDir = join(ROOT, "public/demo");
for (const f of readdirSync(outDir)) if (f.startsWith("study-compass-demo.")) rmSync(join(outDir, f));
const file = `study-compass-demo.${ext}`;
const bytes = Buffer.from(result.dataUrl.slice(result.dataUrl.indexOf(";base64,") + 8), "base64");
writeFileSync(join(outDir, file), bytes);

const meta = {
  src: `demo/${file}`,
  poster: "demo/poster.jpg",
  type: result.mimeType.split(";")[0],
  duration: Math.round(end - start),
  narrated: cues.length > 0,
  music: true,
  chapters: chapters.map((c) => ({ label: c.label, time: Math.max(0, Math.round((c.at - start) * 10) / 10) })),
};
writeFileSync(join(ROOT, "src/data/demoVideo.json"), JSON.stringify(meta, null, 2) + "\n");
console.log(`Saved public/${meta.src} (${(bytes.length / 1024 / 1024).toFixed(1)} MB, ${meta.duration} s, ${result.mimeType}, audio ${result.audioState})`);
console.log(meta.chapters.map((c) => `  ${c.time.toFixed(1).padStart(5)}s  ${c.label}`).join("\n"));

await browser.close();
