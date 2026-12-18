import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { Button } from "./ui";
import { playSound } from "../lib/sound";

/**
 * "I'm not a robot" check for the login form.
 *
 * Tick the box, then pick every tile that shows the named picture. Three wrong
 * answers lock the check for 30 seconds, and a pass expires after 2 minutes.
 * Everything runs in the browser (the app has no server), so this slows down
 * scripted guessing in the demo; it is not a substitute for a server-side
 * CAPTCHA such as reCAPTCHA or Turnstile.
 */

/** Only icons that read clearly at a glance. */
const PICTURES: { icon: IconName; one: string; many: string }[] = [
  { icon: "trophy", one: "trophy", many: "trophies" },
  { icon: "globe", one: "globe", many: "globes" },
  { icon: "lightbulb", one: "light bulb", many: "light bulbs" },
  { icon: "bell", one: "bell", many: "bells" },
  { icon: "sun", one: "sun", many: "suns" },
  { icon: "moon", one: "moon", many: "moons" },
  { icon: "star", one: "star", many: "stars" },
  { icon: "clock", one: "clock", many: "clocks" },
  { icon: "mail", one: "envelope", many: "envelopes" },
  { icon: "lock", one: "padlock", many: "padlocks" },
];

const TILE_COUNT = 9;
const MAX_FAILURES = 3;
const LOCK_MS = 30_000;
const VALID_MS = 120_000;

interface Challenge {
  target: number;
  tiles: number[];
}

function randomInt(max: number): number {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] % max;
}

function newChallenge(): Challenge {
  const target = randomInt(PICTURES.length);
  const matches = 2 + randomInt(3); // 2–4 matching tiles
  const others = PICTURES.map((_, i) => i).filter((i) => i !== target);
  const tiles = [
    ...Array.from({ length: matches }, () => target),
    ...Array.from({ length: TILE_COUNT - matches }, () => others[randomInt(others.length)]),
  ];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return { target, tiles };
}

export function HumanCheck({ verified, onChange }: { verified: boolean; onChange: (verified: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [challenge, setChallenge] = useState<Challenge>(newChallenge);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const locked = lockedUntil > now;
  const secondsLeft = Math.ceil((lockedUntil - now) / 1000);

  // Count down while locked.
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= lockedUntil) {
        setLockedUntil(0);
        setFailures(0);
        setMessage(null);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  // A pass only lasts a short while.
  useEffect(() => {
    if (!verified) return;
    const timer = window.setTimeout(() => {
      onChange(false);
      setMessage("The check expired. Tick the box again.");
    }, VALID_MS);
    return () => window.clearTimeout(timer);
  }, [verified, onChange]);

  // The login form clears `verified` after a failed attempt: close the challenge.
  useEffect(() => {
    if (!verified) setOpen(false);
  }, [verified]);

  const reset = () => {
    setChallenge(newChallenge());
    setPicked(new Set());
  };

  const start = () => {
    if (verified || locked) return;
    reset();
    setMessage(null);
    setOpen(true);
  };

  const toggle = (index: number) => {
    playSound("tile");
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const verify = () => {
    const correct =
      challenge.tiles.every((tile, i) => (tile === challenge.target) === picked.has(i));
    if (correct) {
      setOpen(false);
      setFailures(0);
      setMessage(null);
      playSound("verified");
      onChange(true);
      return;
    }
    playSound("wrong");
    const total = failures + 1;
    setFailures(total);
    if (total >= MAX_FAILURES) {
      const until = Date.now() + LOCK_MS;
      setNow(Date.now());
      setLockedUntil(until);
      setOpen(false);
      setMessage(null);
      return;
    }
    setMessage(`Not quite. Try these new pictures (${MAX_FAILURES - total} ${MAX_FAILURES - total === 1 ? "try" : "tries"} left).`);
    reset();
  };

  const target = PICTURES[challenge.target];

  return (
    <div className={`human-check ${verified ? "is-verified" : ""}`}>
      <div className="human-row">
        <button
          type="button"
          role="checkbox"
          aria-checked={verified}
          aria-label="I'm not a robot"
          className="human-box"
          onClick={start}
          disabled={locked}
        >
          {verified ? <Icon name="check" size={18} /> : null}
        </button>
        <span className="human-label">{verified ? "Verified, you're not a robot" : "I'm not a robot"}</span>
        <span className="human-brand" aria-hidden="true">
          <Icon name="compass" size={18} />
          <small>Study Compass<br />check</small>
        </span>
      </div>

      {locked ? (
        <p className="human-note" role="status">Too many wrong answers. Try again in {secondsLeft}s.</p>
      ) : message && !open ? (
        <p className="human-note" role="status">{message}</p>
      ) : null}

      {open && !verified ? (
        <div className="human-challenge" role="group" aria-label="Picture check">
          <p className="human-prompt">
            Select all the <strong>{target.many}</strong>
          </p>
          <div className="human-grid">
            {challenge.tiles.map((tile, index) => {
              const isPicked = picked.has(index);
              return (
                <button
                  type="button"
                  key={index}
                  className={`human-tile ${isPicked ? "is-picked" : ""}`}
                  aria-pressed={isPicked}
                  aria-label={`Picture ${index + 1}: ${PICTURES[tile].one}`}
                  onClick={() => toggle(index)}
                >
                  <Icon name={PICTURES[tile].icon} size={26} />
                  {isPicked ? <span className="human-tick"><Icon name="check" size={12} /></span> : null}
                </button>
              );
            })}
          </div>
          {message ? <p className="human-note" role="status">{message}</p> : null}
          <div className="human-actions">
            <button type="button" className="human-refresh" onClick={reset} aria-label="Show new pictures">
              <Icon name="refresh" size={16} />
            </button>
            <Button size="sm" onClick={verify} disabled={!picked.size}>Verify</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
