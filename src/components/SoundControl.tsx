import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Toggle } from "./ui";
import { MUSIC_TRACKS, playSound, setSoundPrefs, useSoundPrefs } from "../lib/sound";

function Slider({
  label,
  value,
  onChange,
  disabled,
  onRelease,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  onRelease?: () => void;
}) {
  const id = useId();
  return (
    <div className={`sound-slider ${disabled ? "is-disabled" : ""}`}>
      <label htmlFor={id}>
        <span>{label}</span>
        <strong>{Math.round(value * 100)}%</strong>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        onPointerUp={onRelease}
        onKeyUp={onRelease}
        style={{ ["--fill" as string]: `${Math.round(value * 100)}%` }}
      />
    </div>
  );
}

/** Music and sound-effect controls, used in the top bar pop-over and in Settings. */
export function SoundPanel({ compact = false }: { compact?: boolean }) {
  const prefs = useSoundPrefs();
  const playing = prefs.music;

  return (
    <div className={`sound-panel ${compact ? "is-compact" : ""}`}>
      <section className="sound-section">
        <div className="sound-now">
          <button
            type="button"
            className={`sound-play ${playing ? "is-playing" : ""}`}
            data-sound="own"
            onClick={() => setSoundPrefs({ music: !playing })}
            aria-label={playing ? "Pause music" : "Play music"}
            aria-pressed={playing}
          >
            <Icon name={playing ? "pause" : "play"} size={18} />
          </button>
          <div className="sound-now-copy">
            <strong>{playing ? (prefs.shuffle ? "Now playing · shuffle" : "Now playing") : "Music is off"}</strong>
            <span>{MUSIC_TRACKS.find((t) => t.id === prefs.track)?.label}</span>
          </div>
          {playing ? (
            <span className="sound-eq" aria-hidden="true">
              <i /><i /><i /><i />
            </span>
          ) : null}
        </div>

        <div className="sound-tracks" role="radiogroup" aria-label="Music style">
          {MUSIC_TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              role="radio"
              aria-checked={prefs.track === track.id}
              className={`sound-track ${prefs.track === track.id ? "is-active" : ""}`}
              onClick={() => setSoundPrefs({ track: track.id, music: true })}
            >
              <strong>{track.label}</strong>
              {!compact ? <span>{track.description}</span> : null}
            </button>
          ))}
        </div>

        <Slider label="Music volume" value={prefs.musicVolume} onChange={(musicVolume) => setSoundPrefs({ musicVolume })} />
        <Toggle
          checked={prefs.shuffle}
          onChange={(shuffle) => setSoundPrefs({ shuffle })}
          label="Shuffle styles"
          description={compact ? undefined : "Move to a different music style every few minutes."}
        />
      </section>

      <section className="sound-section">
        <Toggle
          checked={prefs.effects}
          onChange={(effects) => {
            setSoundPrefs({ effects });
            if (effects) playSound("toggleOn");
          }}
          label="Sound effects"
          description={compact ? undefined : "Chimes for right answers, finished tasks and quiz results."}
        />
        <Slider
          label="Effects volume"
          value={prefs.effectsVolume}
          disabled={!prefs.effects}
          onChange={(effectsVolume) => setSoundPrefs({ effectsVolume })}
          onRelease={() => playSound("correct")}
        />
        <Toggle
          checked={prefs.taps}
          disabled={!prefs.effects}
          onChange={(taps) => setSoundPrefs({ taps })}
          label="Button and menu sounds"
          description={compact ? undefined : "Each kind of control has its own sound: buttons, links, tabs, tick boxes, dropdowns and windows."}
        />
      </section>
    </div>
  );
}

/** Top-bar button that opens the sound pop-over. */
export function SoundButton({ settingsPath = "/settings" }: { settingsPath?: string }) {
  const prefs = useSoundPrefs();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const icon = prefs.music ? "music" : prefs.effects ? "volume" : "volume-x";
  const label = prefs.music ? "Music and sound (music playing)" : "Music and sound";

  return (
    <div className="sound-wrap" ref={wrap}>
      <button
        type="button"
        className={`sound-trigger ${prefs.music ? "is-playing" : ""} ${open ? "is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Icon name={icon} size={16} />
        {prefs.music ? (
          <span className="sound-eq sound-eq-sm" aria-hidden="true">
            <i /><i /><i />
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="sound-popover" role="dialog" aria-label="Music and sound">
          <div className="sound-popover-head">
            <strong>Music and sound</strong>
            <a href={`#${settingsPath}`} onClick={() => setOpen(false)}>All settings</a>
          </div>
          <SoundPanel compact />
        </div>
      ) : null}
    </div>
  );
}
