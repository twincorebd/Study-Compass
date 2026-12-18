/**
 * Sound effects and background music, made live with the Web Audio API.
 *
 * Nothing is downloaded: every sound is synthesised from oscillators and
 * filtered noise, so there are no audio files to license or load. Music is a
 * small generative sequencer (chords, bass, drums and a wandering melody) that
 * never repeats exactly.
 *
 * Preferences are per device (not per profile) so they also apply on the
 * sign-in page, and they are saved under their own localStorage key.
 */
import { useSyncExternalStore } from "react";

export type MusicTrack = "lofi" | "calm" | "bright" | "cafe" | "space" | "chip" | "night";

export type SoundEffect =
  // Buttons and menus (the "Button and menu sounds" switch)
  | "tap" | "press" | "iconTap" | "nav" | "tab" | "check" | "uncheck" | "dropdown"
  | "toggleOn" | "toggleOff" | "open" | "close" | "danger"
  // Account
  | "login" | "logout" | "signup" | "verified" | "tile" | "error" | "coin"
  // Work, notes and settings
  | "addWork" | "addSubject" | "addDeck" | "addCard" | "addNote" | "addAssessment" | "addReminder"
  | "trash" | "complete" | "uncomplete" | "gradeChange" | "themeLight" | "themeDark" | "accent"
  | "reset" | "rewind" | "backdrop" | "upload"
  // Quizzes
  | "quizStart" | "select" | "correct" | "partial" | "wrong" | "tick" | "timeUp"
  | "fanfare" | "finish" | "arena" | "popQuiz"
  // Flashcards
  | "flip" | "cardGot" | "cardAgain" | "deckDone"
  // Focus, helper and alerts
  | "focusStart" | "focusPause" | "chime" | "send" | "reply" | "alarm"
  | "success" | "warn" | "pop";

export interface SoundPrefs {
  effects: boolean;
  /** 0–1 */
  effectsVolume: number;
  /** Sounds for buttons, links, tabs, tick boxes, menus and windows (only while effects are on). */
  taps: boolean;
  music: boolean;
  /** 0–1 */
  musicVolume: number;
  track: MusicTrack;
  /** Move to another music style every few minutes. */
  shuffle: boolean;
}

export const SOUND_KEY = "study-compass:sound";

export const MUSIC_TRACKS: { id: MusicTrack; label: string; description: string }[] = [
  { id: "lofi", label: "Lo-fi study", description: "Warm keys, soft drums" },
  { id: "calm", label: "Calm focus", description: "Slow ambient pads" },
  { id: "bright", label: "Bright morning", description: "Upbeat plucks" },
  { id: "cafe", label: "Rainy café", description: "Jazz chords and rain" },
  { id: "space", label: "Space drift", description: "Echoing synth stars" },
  { id: "chip", label: "Pixel quest", description: "Retro 8-bit game" },
  { id: "night", label: "Night drive", description: "Synthwave pulse" },
];

/** Every effect with a name, grouped for the Settings sound library. */
export const SOUND_LIBRARY: { group: string; items: { effect: SoundEffect; label: string }[] }[] = [
  {
    group: "Buttons and menus",
    items: [
      { effect: "tap", label: "Button" },
      { effect: "press", label: "Main button" },
      { effect: "iconTap", label: "Icon button" },
      { effect: "nav", label: "Change page" },
      { effect: "tab", label: "Tab or chip" },
      { effect: "check", label: "Tick a box" },
      { effect: "uncheck", label: "Untick a box" },
      { effect: "dropdown", label: "Dropdown" },
      { effect: "toggleOn", label: "Switch on" },
      { effect: "toggleOff", label: "Switch off" },
      { effect: "open", label: "Window opens" },
      { effect: "close", label: "Window closes" },
      { effect: "danger", label: "Danger button" },
    ],
  },
  {
    group: "Account",
    items: [
      { effect: "login", label: "Log in" },
      { effect: "logout", label: "Log out" },
      { effect: "signup", label: "Account created" },
      { effect: "tile", label: "Robot check picture" },
      { effect: "verified", label: "Robot check passed" },
      { effect: "error", label: "Login problem" },
      { effect: "coin", label: "Daily check-in" },
    ],
  },
  {
    group: "Work and settings",
    items: [
      { effect: "addWork", label: "Work added" },
      { effect: "addSubject", label: "Subject added" },
      { effect: "addNote", label: "Note saved" },
      { effect: "addAssessment", label: "Mark added" },
      { effect: "addReminder", label: "Reminder set" },
      { effect: "complete", label: "Task done" },
      { effect: "uncomplete", label: "Task undone" },
      { effect: "trash", label: "Deleted" },
      { effect: "gradeChange", label: "Grade changed" },
      { effect: "themeLight", label: "Light theme" },
      { effect: "themeDark", label: "Dark theme" },
      { effect: "accent", label: "Accent colour" },
      { effect: "backdrop", label: "Background changed" },
      { effect: "upload", label: "Photo uploaded" },
      { effect: "reset", label: "Settings reset" },
      { effect: "rewind", label: "Demo reset" },
    ],
  },
  {
    group: "Quizzes and Arena",
    items: [
      { effect: "quizStart", label: "Quiz starts" },
      { effect: "select", label: "Pick an answer" },
      { effect: "correct", label: "Right answer" },
      { effect: "partial", label: "Partly right" },
      { effect: "wrong", label: "Wrong answer" },
      { effect: "tick", label: "Last seconds" },
      { effect: "timeUp", label: "Time's up" },
      { effect: "fanfare", label: "Quiz passed" },
      { effect: "finish", label: "Quiz finished" },
      { effect: "arena", label: "Arena result" },
      { effect: "popQuiz", label: "Pop quiz appears" },
    ],
  },
  {
    group: "Flashcards",
    items: [
      { effect: "addDeck", label: "Deck created" },
      { effect: "addCard", label: "Card added" },
      { effect: "flip", label: "Card flip" },
      { effect: "cardGot", label: "Got it" },
      { effect: "cardAgain", label: "Review again" },
      { effect: "deckDone", label: "Deck finished" },
    ],
  },
  {
    group: "Focus, helper and alerts",
    items: [
      { effect: "focusStart", label: "Focus starts" },
      { effect: "focusPause", label: "Focus paused" },
      { effect: "chime", label: "Focus done" },
      { effect: "send", label: "Question sent" },
      { effect: "reply", label: "Answer arrives" },
      { effect: "alarm", label: "Test reminder" },
      { effect: "success", label: "Success message" },
      { effect: "warn", label: "Warning message" },
      { effect: "pop", label: "Info message" },
    ],
  },
];

const DEFAULTS: SoundPrefs = {
  effects: true,
  effectsVolume: 0.6,
  taps: true,
  music: false,
  musicVolume: 0.45,
  track: "lofi",
  shuffle: false,
};

/* ------------------------------- preferences ------------------------------- */

const clamp01 = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

function loadPrefs(): SoundPrefs {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (!raw) return { ...DEFAULTS };
    const saved = JSON.parse(raw) as Partial<SoundPrefs>;
    return {
      effects: bool(saved.effects, DEFAULTS.effects),
      effectsVolume: clamp01(saved.effectsVolume, DEFAULTS.effectsVolume),
      taps: bool(saved.taps, DEFAULTS.taps),
      music: bool(saved.music, DEFAULTS.music),
      musicVolume: clamp01(saved.musicVolume, DEFAULTS.musicVolume),
      track: MUSIC_TRACKS.some((t) => t.id === saved.track) ? (saved.track as MusicTrack) : DEFAULTS.track,
      shuffle: bool(saved.shuffle, DEFAULTS.shuffle),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let prefs: SoundPrefs = typeof window === "undefined" ? { ...DEFAULTS } : loadPrefs();
const listeners = new Set<() => void>();

export function getSoundPrefs(): SoundPrefs {
  return prefs;
}

export function setSoundPrefs(patch: Partial<SoundPrefs>) {
  const before = prefs;
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(SOUND_KEY, JSON.stringify(prefs));
  } catch {
    /* private mode or full storage: keep the in-memory value */
  }
  applyVolumes();
  if (prefs.music && !before.music) startMusic();
  else if (!prefs.music && before.music) stopMusic();
  else if (prefs.music && prefs.track !== before.track) {
    stopMusic();
    startMusic();
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSoundPrefs(): SoundPrefs {
  return useSyncExternalStore(subscribe, getSoundPrefs, getSoundPrefs);
}

/* --------------------------------- engine ---------------------------------- */

interface Engine {
  ctx: AudioContext;
  sfx: GainNode;
  music: GainNode;
  verb: GainNode;
  noise: AudioBuffer;
}

let engine: Engine | null = null;

function impulse(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  return buffer;
}

function getEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  if (!engine) {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(compressor);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(ctx, 2.6);
    const verb = ctx.createGain();
    verb.gain.value = 0.8;
    verb.connect(reverb);
    reverb.connect(master);

    const sfx = ctx.createGain();
    sfx.connect(master);
    const music = ctx.createGain();
    music.connect(master);

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    engine = { ctx, sfx, music, verb, noise };
    applyVolumes();
  }
  if (engine.ctx.state === "suspended") void engine.ctx.resume();
  return engine;
}

function applyVolumes() {
  if (!engine) return;
  const now = engine.ctx.currentTime;
  // Squared so the slider feels even to the ear.
  engine.sfx.gain.setTargetAtTime(prefs.effectsVolume ** 2 * 1.1, now, 0.03);
  engine.music.gain.setTargetAtTime(prefs.musicVolume ** 2 * 0.9, now, 0.08);
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const chance = (p: number) => Math.random() < p;
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

interface VoiceOptions {
  freq: number;
  at: number;
  dur: number;
  gain: number;
  dest: AudioNode;
  type?: OscillatorType;
  attack?: number;
  /** Glide to this frequency over the note. */
  to?: number;
  /** Low-pass cutoff. */
  cutoff?: number;
  /** Sweep the cutoff to this value over the note (a "pluck"). */
  cutoffTo?: number;
  detune?: number;
  /** Amount sent to the reverb. */
  send?: number;
}

function voice(e: Engine, o: VoiceOptions) {
  const { ctx } = e;
  const attack = Math.min(o.attack ?? 0.008, o.dur * 0.5);
  const osc = ctx.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.freq, o.at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, o.at + o.dur);
  if (o.detune) osc.detune.value = o.detune;

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, o.at);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain), o.at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, o.at + o.dur);

  let source: AudioNode = osc;
  if (o.cutoff) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(o.cutoff, o.at);
    if (o.cutoffTo) filter.frequency.exponentialRampToValueAtTime(o.cutoffTo, o.at + o.dur);
    osc.connect(filter);
    source = filter;
  }
  source.connect(amp);
  amp.connect(o.dest);
  if (o.send) {
    const send = ctx.createGain();
    send.gain.value = o.send;
    amp.connect(send);
    send.connect(e.verb);
  }
  osc.start(o.at);
  osc.stop(o.at + o.dur + 0.05);
}

/** A struck bell: a sine with quickly fading overtones. */
function bell(e: Engine, freq: number, at: number, dur: number, gain: number, dest: AudioNode, send = 0.25) {
  voice(e, { freq, at, dur, gain, dest, send, attack: 0.004 });
  voice(e, { freq: freq * 2, at, dur: dur * 0.55, gain: gain * 0.32, dest, send, attack: 0.003 });
  voice(e, { freq: freq * 3.01, at, dur: dur * 0.3, gain: gain * 0.1, dest, attack: 0.002 });
}

/** A plucked string: a bright triangle that quickly darkens. */
function pluck(e: Engine, freq: number, at: number, dur: number, gain: number, dest: AudioNode, send = 0.2) {
  voice(e, { freq, at, dur, gain, dest, send, type: "triangle", cutoff: freq * 8, cutoffTo: freq * 1.2, attack: 0.003 });
}

interface NoiseOptions {
  at: number;
  dur: number;
  gain: number;
  dest: AudioNode;
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
  send?: number;
}

function noiseHit(e: Engine, o: NoiseOptions) {
  const { ctx } = e;
  const src = ctx.createBufferSource();
  src.buffer = e.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = o.filter;
  filter.frequency.setValueAtTime(o.freq, o.at);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, o.at + o.dur);
  filter.Q.value = o.q ?? 0.8;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, o.at);
  amp.gain.exponentialRampToValueAtTime(o.gain, o.at + Math.min(0.01, o.dur * 0.3));
  amp.gain.exponentialRampToValueAtTime(0.0001, o.at + o.dur);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(o.dest);
  if (o.send) {
    const send = ctx.createGain();
    send.gain.value = o.send;
    amp.connect(send);
    send.connect(e.verb);
  }
  src.start(o.at, Math.random() * 1.5);
  src.stop(o.at + o.dur + 0.05);
}

/** Lots of tiny noise ticks: paper, shuffling cards, crumpling. */
function rustle(e: Engine, at: number, span: number, count: number, gain: number, dest: AudioNode, low = 1200, high = 4500) {
  for (let i = 0; i < count; i++) {
    const when = at + Math.random() * span;
    noiseHit(e, { at: when, dur: 0.03 + Math.random() * 0.04, gain: gain * (0.6 + Math.random() * 0.4), dest, filter: "bandpass", freq: low + Math.random() * (high - low), q: 1.5 });
  }
}

/* ------------------------------- sound effects ------------------------------ */

type Play = (e: Engine, t: number, d: AudioNode) => void;

const EFFECTS: Record<SoundEffect, Play> = {
  /* Buttons and menus */
  tap: (e, t, d) => voice(e, { freq: 1500, to: 1050, at: t, dur: 0.045, gain: 0.09, dest: d, attack: 0.002 }),
  press: (e, t, d) => {
    voice(e, { freq: 420, to: 290, at: t, dur: 0.1, gain: 0.15, dest: d, attack: 0.002 });
    voice(e, { freq: 840, at: t, dur: 0.05, gain: 0.05, dest: d, type: "triangle", cutoff: 2500 });
  },
  iconTap: (e, t, d) => voice(e, { freq: 2300, at: t, dur: 0.028, gain: 0.06, dest: d, attack: 0.001 }),
  nav: (e, t, d) => {
    noiseHit(e, { at: t, dur: 0.16, gain: 0.045, dest: d, filter: "bandpass", freq: 600, to: 2600, q: 1 });
    voice(e, { freq: 660, to: 990, at: t + 0.02, dur: 0.12, gain: 0.05, dest: d });
  },
  tab: (e, t, d) => voice(e, { freq: 760, at: t, dur: 0.06, gain: 0.1, dest: d, type: "triangle", cutoff: 1600, attack: 0.001 }),
  check: (e, t, d) => {
    pluck(e, 784, t, 0.12, 0.09, d);
    pluck(e, 1175, t + 0.05, 0.18, 0.09, d);
  },
  uncheck: (e, t, d) => {
    pluck(e, 1175, t, 0.1, 0.07, d);
    pluck(e, 784, t + 0.05, 0.14, 0.07, d);
  },
  dropdown: (e, t, d) => {
    voice(e, { freq: 880, to: 1320, at: t, dur: 0.07, gain: 0.06, dest: d, type: "triangle", cutoff: 3000 });
    voice(e, { freq: 1320, at: t + 0.07, dur: 0.05, gain: 0.05, dest: d });
  },
  toggleOn: (e, t, d) => {
    voice(e, { freq: 660, at: t, dur: 0.07, gain: 0.13, dest: d });
    voice(e, { freq: 990, at: t + 0.06, dur: 0.1, gain: 0.13, dest: d });
  },
  toggleOff: (e, t, d) => {
    voice(e, { freq: 990, at: t, dur: 0.07, gain: 0.11, dest: d });
    voice(e, { freq: 660, at: t + 0.06, dur: 0.1, gain: 0.11, dest: d });
  },
  open: (e, t, d) => {
    voice(e, { freq: 300, to: 620, at: t, dur: 0.18, gain: 0.08, dest: d, attack: 0.03 });
    noiseHit(e, { at: t, dur: 0.18, gain: 0.02, dest: d, filter: "highpass", freq: 2000, to: 6000 });
  },
  close: (e, t, d) => {
    voice(e, { freq: 620, to: 300, at: t, dur: 0.14, gain: 0.07, dest: d, attack: 0.01 });
    noiseHit(e, { at: t, dur: 0.14, gain: 0.018, dest: d, filter: "bandpass", freq: 3000, to: 800 });
  },
  danger: (e, t, d) => {
    voice(e, { freq: 170, to: 110, at: t, dur: 0.22, gain: 0.16, dest: d, type: "triangle", cutoff: 600 });
    noiseHit(e, { at: t, dur: 0.1, gain: 0.05, dest: d, filter: "lowpass", freq: 500 });
  },

  /* Account */
  login: (e, t, d) => [72, 76, 79, 83].forEach((n, i) => bell(e, hz(n), t + i * 0.07, 0.8, 0.1, d, 0.4)),
  logout: (e, t, d) => [83, 79, 76, 72].forEach((n, i) => bell(e, hz(n), t + i * 0.08, 0.7, 0.08, d, 0.35)),
  signup: (e, t, d) => {
    [72, 76, 79, 84, 88].forEach((n, i) => bell(e, hz(n), t + i * 0.06, 0.7, 0.1, d, 0.4));
    [72, 79, 84].forEach((n) => voice(e, { freq: hz(n), at: t + 0.32, dur: 1.4, gain: 0.04, dest: d, type: "triangle", cutoff: 3000, attack: 0.05, send: 0.5 }));
    noiseHit(e, { at: t + 0.3, dur: 0.6, gain: 0.025, dest: d, filter: "highpass", freq: 7000, send: 0.5 });
  },
  verified: (e, t, d) => {
    bell(e, hz(88), t, 0.6, 0.1, d, 0.4);
    bell(e, hz(95), t + 0.08, 0.8, 0.09, d, 0.45);
    voice(e, { freq: 1200, to: 2600, at: t, dur: 0.35, gain: 0.03, dest: d, send: 0.4 });
  },
  tile: (e, t, d) => {
    voice(e, { freq: 1850, at: t, dur: 0.06, gain: 0.06, dest: d, attack: 0.001 });
    voice(e, { freq: 2780, at: t, dur: 0.035, gain: 0.025, dest: d, attack: 0.001 });
  },
  error: (e, t, d) => {
    voice(e, { freq: 233, at: t, dur: 0.09, gain: 0.045, dest: d, type: "square", cutoff: 1100 });
    voice(e, { freq: 220, at: t + 0.12, dur: 0.14, gain: 0.045, dest: d, type: "square", cutoff: 1000 });
  },
  coin: (e, t, d) => {
    voice(e, { freq: 988, at: t, dur: 0.07, gain: 0.045, dest: d, type: "square", cutoff: 4000, attack: 0.002 });
    voice(e, { freq: 1319, at: t + 0.07, dur: 0.3, gain: 0.045, dest: d, type: "square", cutoff: 4000, attack: 0.002 });
  },

  /* Work, notes and settings */
  addWork: (e, t, d) => {
    rustle(e, t, 0.16, 5, 0.03, d, 2500, 5000);
    pluck(e, hz(79), t + 0.18, 0.4, 0.1, d, 0.3);
  },
  addSubject: (e, t, d) => {
    voice(e, { freq: 330, at: t, dur: 0.07, gain: 0.12, dest: d, type: "triangle", cutoff: 1200, attack: 0.001 });
    bell(e, hz(84), t + 0.07, 0.6, 0.09, d, 0.35);
  },
  addDeck: (e, t, d) => {
    rustle(e, t, 0.3, 10, 0.035, d, 1800, 3500);
    pluck(e, hz(81), t + 0.32, 0.4, 0.09, d);
  },
  addCard: (e, t, d) => {
    noiseHit(e, { at: t, dur: 0.05, gain: 0.06, dest: d, filter: "bandpass", freq: 1500, q: 1 });
    voice(e, { freq: 1320, at: t + 0.03, dur: 0.06, gain: 0.05, dest: d });
  },
  addNote: (e, t, d) => {
    noiseHit(e, { at: t, dur: 0.12, gain: 0.025, dest: d, filter: "bandpass", freq: 5000, q: 2 });
    noiseHit(e, { at: t + 0.14, dur: 0.1, gain: 0.025, dest: d, filter: "bandpass", freq: 5500, q: 2 });
    bell(e, hz(86), t + 0.26, 0.4, 0.06, d);
  },
  addAssessment: (e, t, d) => {
    voice(e, { freq: 180, to: 80, at: t, dur: 0.13, gain: 0.18, dest: d, attack: 0.002 });
    noiseHit(e, { at: t, dur: 0.08, gain: 0.06, dest: d, filter: "lowpass", freq: 900 });
    bell(e, hz(91), t + 0.1, 0.5, 0.05, d);
  },
  addReminder: (e, t, d) => {
    bell(e, hz(91), t, 0.35, 0.08, d);
    bell(e, hz(91), t + 0.13, 0.55, 0.08, d, 0.35);
  },
  trash: (e, t, d) => {
    rustle(e, t, 0.22, 10, 0.04, d, 1000, 4000);
    voice(e, { freq: 300, to: 110, at: t + 0.15, dur: 0.22, gain: 0.08, dest: d });
  },
  complete: (e, t, d) => {
    [79, 83, 86, 91].forEach((n, i) => bell(e, hz(n), t + i * 0.055, 0.9, 0.12, d, 0.35));
    noiseHit(e, { at: t + 0.17, dur: 0.3, gain: 0.03, dest: d, filter: "highpass", freq: 6500, send: 0.3 });
  },
  uncomplete: (e, t, d) => voice(e, { freq: 660, to: 440, at: t, dur: 0.14, gain: 0.1, dest: d }),
  gradeChange: (e, t, d) => {
    voice(e, { freq: hz(72), to: hz(76), at: t, dur: 0.09, gain: 0.07, dest: d, type: "triangle", cutoff: 2600 });
    voice(e, { freq: hz(76), to: hz(79), at: t + 0.09, dur: 0.09, gain: 0.07, dest: d, type: "triangle", cutoff: 2600 });
    bell(e, hz(84), t + 0.18, 0.6, 0.09, d, 0.35);
  },
  themeLight: (e, t, d) => {
    voice(e, { freq: 600, to: 1400, at: t, dur: 0.35, gain: 0.04, dest: d, send: 0.4 });
    bell(e, hz(91), t + 0.12, 0.7, 0.07, d, 0.45);
    noiseHit(e, { at: t, dur: 0.4, gain: 0.015, dest: d, filter: "highpass", freq: 7000, send: 0.4 });
  },
  themeDark: (e, t, d) => {
    voice(e, { freq: 700, to: 260, at: t, dur: 0.4, gain: 0.05, dest: d, send: 0.4 });
    bell(e, hz(60), t + 0.12, 0.9, 0.08, d, 0.5);
  },
  accent: (e, t, d) => pluck(e, hz(pick([72, 74, 76, 79, 81, 84])), t, 0.45, 0.1, d, 0.35),
  backdrop: (e, t, d) => {
    noiseHit(e, { at: t, dur: 0.35, gain: 0.03, dest: d, filter: "bandpass", freq: 400, to: 3000, q: 0.8, send: 0.4 });
    [76, 83, 88].forEach((n, i) => voice(e, { freq: hz(n), at: t + 0.06 + i * 0.05, dur: 0.6, gain: 0.04, dest: d, type: "triangle", cutoff: 3000, send: 0.5 }));
  },
  upload: (e, t, d) => {
    voice(e, { freq: 330, to: 990, at: t, dur: 0.3, gain: 0.06, dest: d, attack: 0.02 });
    bell(e, hz(88), t + 0.28, 0.6, 0.08, d, 0.4);
    bell(e, hz(95), t + 0.36, 0.7, 0.06, d, 0.45);
  },
  reset: (e, t, d) => {
    voice(e, { freq: 1200, to: 300, at: t, dur: 0.25, gain: 0.06, dest: d });
    noiseHit(e, { at: t, dur: 0.25, gain: 0.025, dest: d, filter: "bandpass", freq: 3000, to: 500 });
  },
  rewind: (e, t, d) => {
    voice(e, { freq: 1600, to: 180, at: t, dur: 0.6, gain: 0.06, dest: d, type: "triangle", cutoff: 3000 });
    noiseHit(e, { at: t, dur: 0.6, gain: 0.03, dest: d, filter: "bandpass", freq: 4000, to: 400, q: 1.5 });
    [84, 79, 72].forEach((n, i) => pluck(e, hz(n), t + 0.6 + i * 0.08, 0.3, 0.07, d));
  },

  /* Quizzes */
  quizStart: (e, t, d) => {
    voice(e, { freq: 660, at: t, dur: 0.09, gain: 0.08, dest: d });
    voice(e, { freq: 660, at: t + 0.18, dur: 0.09, gain: 0.08, dest: d });
    bell(e, 1320, t + 0.36, 0.5, 0.09, d, 0.3);
  },
  select: (e, t, d) => voice(e, { freq: 880, at: t, dur: 0.09, gain: 0.11, dest: d, type: "triangle", cutoff: 3200 }),
  correct: (e, t, d) => {
    bell(e, hz(84), t, 0.45, 0.15, d, 0.3);
    bell(e, hz(91), t + 0.09, 0.75, 0.15, d, 0.35);
    bell(e, hz(96), t + 0.18, 0.5, 0.05, d, 0.4);
  },
  partial: (e, t, d) => {
    bell(e, hz(79), t, 0.4, 0.13, d);
    bell(e, hz(83), t + 0.1, 0.6, 0.12, d);
  },
  wrong: (e, t, d) => {
    voice(e, { freq: 196, to: 147, at: t, dur: 0.3, gain: 0.17, dest: d, type: "triangle", cutoff: 900, attack: 0.005 });
    voice(e, { freq: 185, to: 139, at: t, dur: 0.3, gain: 0.08, dest: d });
  },
  tick: (e, t, d) => {
    voice(e, { freq: 1760, at: t, dur: 0.03, gain: 0.08, dest: d, attack: 0.001 });
    voice(e, { freq: 880, at: t, dur: 0.05, gain: 0.05, dest: d, attack: 0.001 });
  },
  timeUp: (e, t, d) => {
    voice(e, { freq: 523, to: 392, at: t, dur: 0.4, gain: 0.08, dest: d, type: "triangle", cutoff: 1500 });
    voice(e, { freq: 554, to: 415, at: t, dur: 0.4, gain: 0.05, dest: d, type: "triangle", cutoff: 1500 });
  },
  fanfare: (e, t, d) => {
    [72, 76, 79, 84].forEach((n, i) => bell(e, hz(n), t + i * 0.11, 0.6, 0.12, d, 0.35));
    const hold = t + 0.46;
    [72, 76, 79, 84].forEach((n) =>
      voice(e, { freq: hz(n), at: hold, dur: 1.5, gain: 0.055, dest: d, type: "triangle", cutoff: 2600, attack: 0.03, send: 0.5 }),
    );
    bell(e, hz(96), hold + 0.1, 0.8, 0.05, d, 0.6);
    bell(e, hz(100), hold + 0.22, 0.8, 0.04, d, 0.6);
    noiseHit(e, { at: hold + 0.05, dur: 0.6, gain: 0.025, dest: d, filter: "highpass", freq: 7000, send: 0.5 });
  },
  finish: (e, t, d) => {
    bell(e, hz(67), t, 0.9, 0.12, d, 0.35);
    bell(e, hz(72), t + 0.15, 1.1, 0.12, d, 0.4);
  },
  arena: (e, t, d) => {
    voice(e, { freq: 90, to: 42, at: t, dur: 0.5, gain: 0.22, dest: d, attack: 0.003 });
    [67, 71, 74].forEach((n) => {
      voice(e, { freq: hz(n), at: t, dur: 0.35, gain: 0.03, dest: d, type: "sawtooth", cutoff: 2200, cutoffTo: 700, detune: -6 });
      voice(e, { freq: hz(n), at: t, dur: 0.35, gain: 0.03, dest: d, type: "sawtooth", cutoff: 2200, cutoffTo: 700, detune: 6 });
    });
    [72, 76, 79, 84].forEach((n) => {
      voice(e, { freq: hz(n), at: t + 0.3, dur: 1.2, gain: 0.03, dest: d, type: "sawtooth", cutoff: 2600, cutoffTo: 900, attack: 0.02, detune: -7, send: 0.5 });
      voice(e, { freq: hz(n), at: t + 0.3, dur: 1.2, gain: 0.03, dest: d, type: "sawtooth", cutoff: 2600, cutoffTo: 900, attack: 0.02, detune: 7, send: 0.5 });
    });
    noiseHit(e, { at: t + 0.3, dur: 1, gain: 0.035, dest: d, filter: "highpass", freq: 5000, send: 0.6 });
  },
  popQuiz: (e, t, d) => {
    [79, 83, 86].forEach((n, i) => pluck(e, hz(n), t + i * 0.05, 0.2, 0.08, d));
    voice(e, { freq: 300, to: 700, at: t + 0.18, dur: 0.18, gain: 0.07, dest: d });
  },

  /* Flashcards */
  flip: (e, t, d) => noiseHit(e, { at: t, dur: 0.17, gain: 0.09, dest: d, filter: "bandpass", freq: 700, to: 3600, q: 1.1 }),
  cardGot: (e, t, d) => {
    voice(e, { freq: 1568, at: t, dur: 0.35, gain: 0.08, dest: d, send: 0.3, attack: 0.002 });
    voice(e, { freq: 2352, at: t, dur: 0.25, gain: 0.03, dest: d, attack: 0.002 });
    voice(e, { freq: 3136, at: t, dur: 0.15, gain: 0.015, dest: d, attack: 0.002 });
  },
  cardAgain: (e, t, d) => {
    voice(e, { freq: 260, to: 520, at: t, dur: 0.12, gain: 0.08, dest: d });
    voice(e, { freq: 520, to: 390, at: t + 0.12, dur: 0.16, gain: 0.07, dest: d });
  },
  deckDone: (e, t, d) => [84, 88, 91, 96, 91, 96, 100, 103].forEach((n, i) => bell(e, hz(n), t + i * 0.055, 0.7, 0.06, d, 0.5)),

  /* Focus, helper and alerts */
  focusStart: (e, t, d) => {
    voice(e, { freq: 196, at: t, dur: 2.2, gain: 0.1, dest: d, send: 0.6, attack: 0.004 });
    voice(e, { freq: 196 * 2.01, at: t, dur: 1.3, gain: 0.04, dest: d, send: 0.6 });
    voice(e, { freq: 196 * 2.99, at: t, dur: 0.8, gain: 0.02, dest: d, send: 0.6 });
  },
  focusPause: (e, t, d) => {
    voice(e, { freq: 659, at: t, dur: 0.1, gain: 0.07, dest: d });
    voice(e, { freq: 523, at: t + 0.1, dur: 0.14, gain: 0.07, dest: d });
  },
  chime: (e, t, d) => [79, 84, 88].forEach((n, i) => bell(e, hz(n), t + i * 0.18, 1.4, 0.12, d, 0.5)),
  send: (e, t, d) => {
    noiseHit(e, { at: t, dur: 0.2, gain: 0.04, dest: d, filter: "bandpass", freq: 800, to: 4500, q: 1 });
    voice(e, { freq: 440, to: 880, at: t, dur: 0.15, gain: 0.05, dest: d });
  },
  reply: (e, t, d) => {
    bell(e, hz(88), t, 0.3, 0.07, d);
    bell(e, hz(93), t + 0.09, 0.45, 0.07, d, 0.3);
  },
  alarm: (e, t, d) => {
    for (let i = 0; i < 6; i++) bell(e, hz(i % 2 ? 91 : 93), t + i * 0.09, 0.25, 0.06, d, 0.25);
  },
  success: (e, t, d) => {
    bell(e, hz(81), t, 0.5, 0.12, d);
    bell(e, hz(88), t + 0.08, 0.7, 0.12, d);
  },
  warn: (e, t, d) => {
    voice(e, { freq: 587, at: t, dur: 0.14, gain: 0.1, dest: d, type: "triangle", cutoff: 2200 });
    voice(e, { freq: 440, at: t + 0.13, dur: 0.22, gain: 0.1, dest: d, type: "triangle", cutoff: 2200 });
  },
  pop: (e, t, d) => voice(e, { freq: 520, to: 900, at: t, dur: 0.075, gain: 0.11, dest: d, attack: 0.003 }),
};

/** Sounds for ordinary controls; the "Button and menu sounds" switch covers these. */
const UI_SOUNDS: SoundEffect[] = [
  "tap", "press", "iconTap", "nav", "tab", "check", "uncheck", "dropdown",
  "toggleOn", "toggleOff", "open", "close", "danger",
];
/** Small sounds that never stop a message pop-up from playing its own sound. */
const SMALL: SoundEffect[] = [...UI_SOUNDS, "select", "tick", "tile"];

const lastPlayed = new Map<SoundEffect, number>();
let lastBig = -10000;

/** Plays a short effect if sound effects are on. Safe to call anywhere. */
export function playSound(effect: SoundEffect, options: { preview?: boolean } = {}) {
  if (!prefs.effects || prefs.effectsVolume <= 0) return;
  if (!options.preview && UI_SOUNDS.includes(effect) && !prefs.taps) return;
  const nowMs = performance.now();
  if (nowMs - (lastPlayed.get(effect) ?? -1000) < 45) return;

  const e = getEngine();
  if (!e) return;
  // Before the first click the browser keeps audio paused. A sound asked for
  // then would play late, on that click, so skip it instead.
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (e.ctx.state !== "running" && activation && !activation.hasBeenActive) return;

  lastPlayed.set(effect, nowMs);
  if (!SMALL.includes(effect)) lastBig = nowMs;
  EFFECTS[effect](e, e.ctx.currentTime + 0.01, e.sfx);
}

/**
 * Plays an effect only if no bigger effect played just before. Used for message
 * pop-ups, so a "Task done" chime is not followed by a second sound.
 */
export function playSoundIfQuiet(effect: SoundEffect) {
  if (performance.now() - lastBig < 700) return;
  playSound(effect);
}

/* ---------------------------------- music ---------------------------------- */

interface Track {
  bpm: number;
  /** Delay of every second eighth note, as a share of an eighth. */
  swing: number;
  /** Eighth notes per chord. */
  stepsPerChord: number;
  chords: number[][];
  /** Plays one eighth-note step. `s` is the step within the current chord. */
  play: (e: Engine, s: number, at: number, step: number, chord: number[], out: AudioNode) => void;
  /** A sound that runs for as long as the track plays (rain). Returns a stop function. */
  bed?: (e: Engine, out: AudioNode) => (when: number) => void;
}

function kick(e: Engine, at: number, out: AudioNode, gain = 0.32) {
  voice(e, { freq: 140, to: 45, at, dur: 0.22, gain, dest: out, attack: 0.002 });
}
function snare(e: Engine, at: number, out: AudioNode, gain = 0.09, send = 0.25) {
  noiseHit(e, { at, dur: 0.16, gain, dest: out, filter: "bandpass", freq: 1800, q: 0.7, send });
  voice(e, { freq: 190, at, dur: 0.08, gain: gain * 0.45, dest: out, attack: 0.002 });
}
function hat(e: Engine, at: number, out: AudioNode, gain = 0.025, dur = 0.035) {
  noiseHit(e, { at, dur, gain, dest: out, filter: "highpass", freq: 7800 });
}
/** Soft electric-piano note. */
function keys(e: Engine, midi: number, at: number, dur: number, gain: number, out: AudioNode, cutoff = 2000) {
  voice(e, { freq: hz(midi), at, dur, gain, dest: out, cutoff, attack: 0.012, send: 0.3 });
  voice(e, { freq: hz(midi) * 2, at, dur: dur * 0.4, gain: gain * 0.18, dest: out, type: "triangle", cutoff: cutoff * 1.2 });
}
/** A note plus fading echoes, for a spacious delay effect. */
function echo(e: Engine, midi: number, at: number, step: number, gain: number, out: AudioNode, type: OscillatorType = "triangle") {
  for (let i = 0; i < 4; i++) {
    voice(e, { freq: hz(midi), at: at + i * step * 3, dur: 0.5, gain: gain * Math.pow(0.45, i), dest: out, type, cutoff: 2400 - i * 400, attack: 0.004, send: 0.5 });
  }
}

function rainBed(e: Engine, out: AudioNode) {
  const { ctx } = e;
  const src = ctx.createBufferSource();
  src.buffer = e.noise;
  src.loop = true;
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 500;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 4200;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.022, ctx.currentTime + 3);
  src.connect(high);
  high.connect(low);
  low.connect(amp);
  amp.connect(out);
  src.start();
  return (when: number) => src.stop(when);
}

const TRACKS: Record<MusicTrack, Track> = {
  lofi: {
    bpm: 76,
    swing: 0.14,
    stepsPerChord: 8,
    // Fmaj7 · Em7 · Dm7 · Cmaj7
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    play(e, s, at, step, chord, out) {
      if (s === 0) chord.forEach((n, i) => keys(e, n, at + i * 0.012, step * 6, 0.045, out));
      if (s === 3) chord.slice(1).forEach((n) => keys(e, n, at, step * 2, 0.028, out));
      if (s === 0 || s === 5) voice(e, { freq: hz(chord[0] - 12), at, dur: step * 2.6, gain: 0.15, dest: out, cutoff: 380, attack: 0.02 });
      if (s === 0 || s === 5) kick(e, at, out);
      if (s === 2 || s === 6) snare(e, at, out);
      hat(e, at, out, s % 2 ? 0.014 : 0.022, s === 7 ? 0.12 : 0.035);
      if (s % 2 === 0 && chance(0.32)) bell(e, hz(pick([72, 74, 76, 79, 81, ...chord.map((n) => n + 12)])), at, 1.1, 0.035, out, 0.45);
    },
  },
  calm: {
    bpm: 58,
    swing: 0,
    stepsPerChord: 16,
    // Am7 · Fmaj7 · Cmaj7 · G6
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 64]],
    play(e, s, at, step, chord, out) {
      if (s === 0) {
        const dur = step * 16 + 1.2;
        chord.forEach((n) => {
          voice(e, { freq: hz(n), at, dur, gain: 0.018, dest: out, type: "sawtooth", cutoff: 750, attack: 1.6, detune: -7, send: 0.6 });
          voice(e, { freq: hz(n), at, dur, gain: 0.018, dest: out, type: "sawtooth", cutoff: 750, attack: 1.6, detune: 7, send: 0.6 });
        });
        voice(e, { freq: hz(chord[0] - 12), at, dur: step * 15, gain: 0.08, dest: out, cutoff: 300, attack: 0.9 });
      }
      if (chance(0.17)) bell(e, hz(pick([69, 72, 74, 76, 79, 81, 84])), at, 2.6, 0.032, out, 0.75);
    },
  },
  bright: {
    bpm: 100,
    swing: 0,
    stepsPerChord: 8,
    // D · A · Bm · G
    chords: [[62, 66, 69, 74], [61, 64, 69, 73], [59, 62, 66, 71], [59, 62, 67, 71]],
    play(e, s, at, step, chord, out) {
      const pattern = [0, 1, 2, 3, 2, 1, 2, 3];
      voice(e, { freq: hz(chord[pattern[s]] + 12), at, dur: 0.32, gain: 0.04, dest: out, type: "triangle", cutoff: 3200, attack: 0.004, send: 0.25 });
      if (s === 0) chord.forEach((n) => voice(e, { freq: hz(n), at, dur: step * 7, gain: 0.02, dest: out, cutoff: 1800, attack: 0.05, send: 0.3 }));
      if ([0, 3, 4, 6].includes(s)) voice(e, { freq: hz(chord[0] - 24), at, dur: step * 1.4, gain: 0.14, dest: out, type: "triangle", cutoff: 520, attack: 0.01 });
      if (s === 0 || s === 4) kick(e, at, out, 0.28);
      if (s === 2 || s === 6) snare(e, at, out, 0.07);
      hat(e, at, out, s % 2 ? 0.022 : 0.012, 0.03);
      if (s === 7 && chance(0.5)) bell(e, hz(pick(chord) + 24), at, 0.7, 0.03, out, 0.4);
    },
  },
  cafe: {
    bpm: 84,
    swing: 0.2,
    stepsPerChord: 8,
    // Dm9 · G9 · Cmaj9 · A7
    chords: [[50, 53, 57, 60, 64], [43, 53, 57, 59, 62], [48, 52, 55, 59, 62], [45, 55, 57, 61, 64]],
    play(e, s, at, step, chord, out) {
      // Rhodes-style comping: on 1 and the "and" of 2.
      if (s === 0) chord.slice(1).forEach((n, i) => keys(e, n, at + i * 0.018, step * 3.5, 0.034, out, 1500));
      if (s === 3 && chance(0.7)) chord.slice(1).forEach((n) => keys(e, n, at, step * 1.5, 0.024, out, 1400));
      // Walking upright bass on every beat.
      if (s % 2 === 0) {
        const walk = [chord[0], chord[0] + 4, chord[0] + 7, chord[0] + 5];
        voice(e, { freq: hz(walk[s / 2] - 12), at, dur: step * 1.8, gain: 0.13, dest: out, type: "triangle", cutoff: 420, attack: 0.01 });
      }
      // Brushes and ride.
      noiseHit(e, { at, dur: step * 0.9, gain: s % 2 ? 0.008 : 0.013, dest: out, filter: "bandpass", freq: 3500, q: 0.6 });
      if (s === 0 || s === 2 || s === 3 || s === 4 || s === 6 || s === 7) hat(e, at, out, s % 2 ? 0.01 : 0.016, 0.12);
      if (s === 0) voice(e, { freq: 90, to: 50, at, dur: 0.25, gain: 0.12, dest: out });
      // Rain drops.
      if (chance(0.5)) noiseHit(e, { at: at + Math.random() * step, dur: 0.02, gain: 0.012, dest: out, filter: "bandpass", freq: 2500 + Math.random() * 3000, q: 3 });
      if (s % 2 === 1 && chance(0.25)) keys(e, pick([74, 76, 77, 79, 81, 84]), at, step * 2, 0.025, out, 2200);
    },
    bed: rainBed,
  },
  space: {
    bpm: 70,
    swing: 0,
    stepsPerChord: 16,
    // Cmaj7(#11) · Am9 · Fmaj7 · G6/9
    chords: [[48, 55, 59, 64, 66], [45, 55, 59, 60, 64], [41, 57, 60, 64, 67], [43, 57, 59, 62, 64]],
    play(e, s, at, step, chord, out) {
      if (s === 0) {
        const dur = step * 16 + 1.5;
        chord.slice(1).forEach((n) => {
          voice(e, { freq: hz(n), at, dur, gain: 0.014, dest: out, type: "sawtooth", cutoff: 1100, cutoffTo: 500, attack: 2, detune: -9, send: 0.7 });
          voice(e, { freq: hz(n + 12), at, dur, gain: 0.007, dest: out, type: "triangle", cutoff: 1500, attack: 2.5, detune: 9, send: 0.7 });
        });
        voice(e, { freq: hz(chord[0] - 12), at, dur: step * 15, gain: 0.09, dest: out, cutoff: 250, attack: 1.2 });
      }
      // Slow arpeggio with echoes.
      if (s % 4 === 0) echo(e, chord[1 + ((s / 4) % (chord.length - 1))] + 12, at, step, 0.03, out);
      if (chance(0.08)) echo(e, pick([79, 83, 86, 88, 91]), at, step, 0.022, out, "sine");
      // A distant "star" shimmer now and then.
      if (s === 8 && chance(0.4)) noiseHit(e, { at, dur: 2.5, gain: 0.008, dest: out, filter: "bandpass", freq: 6000, to: 9000, q: 4, send: 0.8 });
    },
  },
  chip: {
    bpm: 132,
    swing: 0,
    stepsPerChord: 8,
    // Am · F · C · G
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    play(e, s, at, step, chord, out) {
      // Fast arpeggio: two notes per eighth.
      const arp = [0, 1, 2, 1];
      for (let half = 0; half < 2; half++) {
        const n = chord[arp[(s * 2 + half) % 4]] + 12;
        voice(e, { freq: hz(n), at: at + half * step / 2, dur: step / 2.2, gain: 0.016, dest: out, type: "square", cutoff: 5000, attack: 0.002 });
      }
      // Bass line, octave bouncing.
      voice(e, { freq: hz(chord[0] - 12 + (s % 2 ? 12 : 0)), at, dur: step * 0.8, gain: 0.04, dest: out, type: "triangle", attack: 0.002 });
      // Lead melody on some beats.
      if (s % 2 === 0 && chance(0.55)) {
        voice(e, { freq: hz(pick([69, 72, 74, 76, 79, 81]) + (chance(0.3) ? 12 : 0)), at, dur: step * 1.6, gain: 0.018, dest: out, type: "square", cutoff: 4000, attack: 0.004, send: 0.15 });
      }
      // Noise drums, 8-bit style.
      if (s === 0 || s === 4) voice(e, { freq: 160, to: 50, at, dur: 0.12, gain: 0.2, dest: out, type: "square", cutoff: 800, attack: 0.001 });
      if (s === 2 || s === 6) noiseHit(e, { at, dur: 0.09, gain: 0.05, dest: out, filter: "highpass", freq: 1500 });
      if (s % 2 === 1) noiseHit(e, { at, dur: 0.025, gain: 0.02, dest: out, filter: "highpass", freq: 8000 });
    },
  },
  night: {
    bpm: 96,
    swing: 0,
    stepsPerChord: 8,
    // Am · F · C · G (synthwave staple)
    chords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]],
    play(e, s, at, step, chord, out) {
      // Driving octave bass on every eighth.
      voice(e, { freq: hz(chord[0] - 24 + (s % 2 ? 12 : 0)), at, dur: step * 0.9, gain: 0.07, dest: out, type: "sawtooth", cutoff: 700, cutoffTo: 250, attack: 0.003 });
      // Wide pad chord.
      if (s === 0) chord.forEach((n) => {
        voice(e, { freq: hz(n), at, dur: step * 8.2, gain: 0.013, dest: out, type: "sawtooth", cutoff: 1600, cutoffTo: 900, attack: 0.25, detune: -10, send: 0.5 });
        voice(e, { freq: hz(n), at, dur: step * 8.2, gain: 0.013, dest: out, type: "sawtooth", cutoff: 1600, cutoffTo: 900, attack: 0.25, detune: 10, send: 0.5 });
      });
      // Big gated snare on 2 and 4.
      if (s === 0 || s === 4) kick(e, at, out, 0.3);
      if (s === 2 || s === 6) snare(e, at, out, 0.11, 0.6);
      hat(e, at, out, s % 2 ? 0.02 : 0.01, 0.03);
      // Glassy lead echoes.
      if (s % 4 === 1 && chance(0.6)) echo(e, pick(chord) + 12, at, step, 0.03, out, "square");
    },
  },
};

let musicTimer: number | null = null;
let musicOut: GainNode | null = null;
let stopBed: ((when: number) => void) | null = null;
let nextTime = 0;
let stepIndex = 0;
let trackStartedAt = 0;
const SHUFFLE_SECONDS = 150;

function scheduleMusic() {
  const e = engine;
  if (!e || !musicOut) return;
  const track = TRACKS[prefs.track];
  const step = 60 / track.bpm / 2;
  const now = e.ctx.currentTime;
  // Background tabs only run timers about once a second, so plan further ahead.
  const ahead = document.hidden ? 1.6 : 0.2;
  if (nextTime < now - 0.05) nextTime = now + 0.05; // skip notes we missed instead of bunching them
  while (nextTime < now + ahead) {
    const s = stepIndex % track.stepsPerChord;
    const progression = track.stepsPerChord * track.chords.length;
    // Shuffle moves on at the end of a chord progression, so the change sounds musical.
    if (prefs.shuffle && stepIndex > 0 && stepIndex % progression === 0 && now - trackStartedAt > SHUFFLE_SECONDS) {
      const others = MUSIC_TRACKS.filter((t) => t.id !== prefs.track);
      window.setTimeout(() => setSoundPrefs({ track: pick(others).id }), 0);
      return;
    }
    const chord = track.chords[Math.floor(stepIndex / track.stepsPerChord) % track.chords.length];
    const at = nextTime + (stepIndex % 2 === 1 ? track.swing * step : 0);
    track.play(e, s, at, step, chord, musicOut);
    nextTime += step;
    stepIndex += 1;
  }
}

function startMusic() {
  if (musicTimer !== null) return;
  const e = getEngine();
  if (!e) return;
  // A browser only lets audio start after the person clicks or types.
  // Until then the context stays suspended; initSound() starts us later.
  if (e.ctx.state !== "running") {
    void e.ctx.resume().then(() => {
      if (prefs.music && musicTimer === null && e.ctx.state === "running") startMusic();
    });
    return;
  }
  const now = e.ctx.currentTime;
  musicOut = e.ctx.createGain();
  musicOut.gain.setValueAtTime(0.0001, now);
  musicOut.gain.exponentialRampToValueAtTime(1, now + 1.5);
  musicOut.connect(e.music);
  const track = TRACKS[prefs.track];
  stopBed = track.bed ? track.bed(e, musicOut) : null;
  stepIndex = 0;
  nextTime = now + 0.1;
  trackStartedAt = now;
  scheduleMusic();
  musicTimer = window.setInterval(scheduleMusic, 50);
}

function stopMusic() {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
  const out = musicOut;
  musicOut = null;
  if (out && engine) {
    const now = engine.ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), now);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    stopBed?.(now + 1);
    window.setTimeout(() => out.disconnect(), 3500);
  }
  stopBed = null;
}

/* ------------------------------ page wiring -------------------------------- */

const CONTROL = "button, a[href], [role='button'], summary";

/** Picks a sound for a clicked control from what kind of control it is. */
function controlSound(el: Element): SoundEffect {
  const label = (el.getAttribute("aria-label") ?? "").toLowerCase();
  if (el.matches(".nav-item, a[href^='#/']")) return "nav";
  if (el.closest(".btn-danger, .icon-btn-danger")) return "danger";
  if (/\b(close|dismiss|cancel)\b/.test(label) || el.matches(".modal-close")) return "close";
  if (el.matches("[role='tab'], [role='radio'], .segmented-item, .prompt-chip, .sound-track")) return "tab";
  if (el.matches(".btn-primary")) return "press";
  if (el.matches(".icon-btn")) return "iconTap";
  return "tap";
}

/**
 * Call once at start-up. Starts saved music on the first click or key press
 * (browsers block audio before that) and gives buttons, links, tabs, tick
 * boxes and dropdowns their own sounds.
 */
export function initSound() {
  if (typeof window === "undefined") return;
  const unlock = () => {
    getEngine();
    if (prefs.music) startMusic();
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target instanceof Element ? event.target.closest(CONTROL) : null;
      if (!target) return;
      // Switches, task ticks, flashcards and sound previews play their own sounds.
      if (target.closest("[role='switch'], [data-sound='own'], .task-check, .plan-check")) return;
      if (target instanceof HTMLButtonElement && target.disabled) return;
      playSound(controlSound(target));
    },
    true,
  );

  document.addEventListener(
    "change",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || target.closest("[data-sound='own']")) return;
      if (target instanceof HTMLInputElement && target.type === "checkbox") playSound(target.checked ? "check" : "uncheck");
      else if (target instanceof HTMLSelectElement) playSound("dropdown");
    },
    true,
  );

  // Another tab changed the settings.
  window.addEventListener("storage", (event) => {
    if (event.key === SOUND_KEY) setSoundPrefs(loadPrefs());
  });
}
