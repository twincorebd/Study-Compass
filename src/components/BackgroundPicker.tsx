import { useMemo, useRef, useState, type ChangeEvent } from "react";
import type { BackgroundPreset, BackgroundSetting } from "../types";
import { useStore } from "../state/store";
import { Button, Segmented } from "./ui";
import { Icon } from "./Icon";
import { BackgroundLayer } from "./Backdrop";
import {
  BACKGROUND_GROUPS, loadBackgroundImage, readBackground, removeBackgroundImage, saveBackgroundImage,
} from "../lib/background";
import { playSound } from "../lib/sound";

type View = BackgroundSetting["kind"];

const COLOUR_IDEAS = ["#dfe8ff", "#ffe3ec", "#e2f7ee", "#fff2cc", "#ece6ff", "#d9f3fb", "#1f2438", "#2b1f3d"];
const GRADIENT_IDEAS: [string, string, number][] = [
  ["#c9b8ff", "#9ee6dc", 135],
  ["#ffd1a8", "#ff9fc4", 160],
  ["#a8e4ff", "#c9b8ff", 120],
  ["#fff1a6", "#9fe3b8", 150],
  ["#1e2a5a", "#5a2d6e", 160],
  ["#ffe0e9", "#e0e7ff", 90],
];

function Range({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="sound-slider bg-range">
      <label>
        <span>{label}</span>
        <strong>{Math.round(value)}{suffix}</strong>
      </label>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ ["--fill" as string]: `${fill}%` }}
      />
    </div>
  );
}

/** Settings card content: built-in backgrounds plus custom colour, gradient and photo. */
export function BackgroundPicker() {
  const { activeProfile, updateSettings } = useStore();
  const bg = readBackground(activeProfile?.settings.background);
  const [view, setView] = useState<View>(bg.kind);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const profileId = activeProfile?.id ?? "";
  const image = useMemo(() => (profileId && bg.imageId ? loadBackgroundImage(profileId) : null), [profileId, bg.imageId]);

  if (!activeProfile) return null;

  const save = (patch: Partial<BackgroundSetting>) => updateSettings({ background: { ...bg, ...patch } });

  const choosePreset = (preset: BackgroundPreset) => {
    playSound("backdrop");
    save({ kind: "preset", preset, veil: 0 });
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    const problem = await saveBackgroundImage(profileId, file);
    setBusy(false);
    if (problem) {
      playSound("error");
      setError(problem);
      return;
    }
    playSound("upload");
    save({ kind: "image", imageId: String(Date.now()), veil: bg.kind === "image" ? bg.veil : 0.35 });
  };

  const removePhoto = () => {
    removeBackgroundImage(profileId);
    playSound("trash");
    save({ kind: "preset", preset: "plain", imageId: undefined, veil: 0 });
  };

  const switchView = (next: View) => {
    setView(next);
    setError(null);
    // Colour and gradient apply straight away; a photo waits for an upload.
    if (next === "color" && bg.kind !== "color") save({ kind: "color", veil: 0.2 });
    if (next === "gradient" && bg.kind !== "gradient") save({ kind: "gradient", veil: 0.2 });
    if (next === "image" && image && bg.kind !== "image") save({ kind: "image" });
    if (next === "preset" && bg.kind !== "preset") save({ kind: "preset" });
  };

  const isPlain = bg.kind === "preset" && bg.preset === "plain";

  return (
    <div className="bg-picker">
      <div className="bg-preview-big">
        <BackgroundLayer bg={bg} image={image} preview />
        <div className="bg-preview-card">
          <strong>Preview</strong>
          <span>Cards keep their own colour, so they stay easy to read.</span>
        </div>
      </div>

      <Segmented<View>
        label="Background type"
        value={view}
        onChange={switchView}
        options={[
          { value: "preset", label: "Built-in", icon: "grid" },
          { value: "color", label: "Colour", icon: "palette" },
          { value: "gradient", label: "Gradient", icon: "sparkles" },
          { value: "image", label: "Photo", icon: "eye" },
        ]}
      />

      {view === "preset" ? (
        <div className="bg-groups">
          {BACKGROUND_GROUPS.map((group) => (
            <div key={group.group} className="bg-group">
              <h4>{group.group}</h4>
              <div className="bg-swatches">
                {group.items.map((item) => {
                  const active = bg.kind === "preset" && bg.preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-sound="own"
                      className={`bg-swatch ${active ? "is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => choosePreset(item.id)}
                    >
                      <span className="bg-swatch-art">
                        <BackgroundLayer bg={{ ...bg, kind: "preset", preset: item.id, veil: 0 }} preview />
                        {active ? <span className="bg-swatch-check"><Icon name="check" size={13} /></span> : null}
                      </span>
                      <span className="bg-swatch-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {view === "color" ? (
        <div className="bg-custom">
          <label className="bg-colour-field">
            <input type="color" value={bg.color} onChange={(event) => save({ kind: "color", color: event.target.value })} />
            <span>
              <strong>Pick any colour</strong>
              <em>{bg.color.toUpperCase()}</em>
            </span>
          </label>
          <div className="bg-ideas" role="group" aria-label="Colour ideas">
            {COLOUR_IDEAS.map((colour) => (
              <button
                key={colour}
                type="button"
                data-sound="own"
                className={`bg-idea ${bg.kind === "color" && bg.color === colour ? "is-active" : ""}`}
                style={{ background: colour }}
                aria-label={`Use colour ${colour}`}
                onClick={() => {
                  playSound("backdrop");
                  save({ kind: "color", color: colour });
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {view === "gradient" ? (
        <div className="bg-custom">
          <div className="bg-gradient-row">
            <label className="bg-colour-field">
              <input type="color" value={bg.from} onChange={(event) => save({ kind: "gradient", from: event.target.value })} />
              <span><strong>From</strong><em>{bg.from.toUpperCase()}</em></span>
            </label>
            <button
              type="button"
              className="icon-btn icon-btn-secondary icon-btn-md"
              aria-label="Swap the two colours"
              title="Swap the two colours"
              onClick={() => save({ kind: "gradient", from: bg.to, to: bg.from })}
            >
              <Icon name="refresh" size={17} />
            </button>
            <label className="bg-colour-field">
              <input type="color" value={bg.to} onChange={(event) => save({ kind: "gradient", to: event.target.value })} />
              <span><strong>To</strong><em>{bg.to.toUpperCase()}</em></span>
            </label>
          </div>
          <Range label="Direction" value={bg.angle} min={0} max={360} step={5} suffix="°" onChange={(angle) => save({ kind: "gradient", angle })} />
          <div className="bg-ideas" role="group" aria-label="Gradient ideas">
            {GRADIENT_IDEAS.map(([from, to, angle]) => (
              <button
                key={from + to}
                type="button"
                data-sound="own"
                className={`bg-idea ${bg.kind === "gradient" && bg.from === from && bg.to === to ? "is-active" : ""}`}
                style={{ background: `linear-gradient(${angle}deg, ${from}, ${to})` }}
                aria-label={`Use gradient from ${from} to ${to}`}
                onClick={() => {
                  playSound("backdrop");
                  save({ kind: "gradient", from, to, angle });
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {view === "image" ? (
        <div className="bg-custom">
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden="true" />
          <div className="bg-photo-row">
            <Button icon="plus" onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? "Preparing photo…" : image ? "Choose another photo" : "Upload a photo"}
            </Button>
            {image ? (
              <Button variant="ghost" icon="trash" onClick={removePhoto}>Remove photo</Button>
            ) : null}
          </div>
          <p className="field-hint">
            JPG, PNG or WebP. The photo is shrunk and saved only in this browser, for this profile. It is never uploaded anywhere.
          </p>
          {error ? <p className="bg-error" role="alert">{error}</p> : null}
          {bg.kind === "image" && image ? (
            <Range label="Blur" value={bg.blur} min={0} max={12} step={1} suffix="px" onChange={(blur) => save({ blur })} />
          ) : null}
        </div>
      ) : null}

      {!isPlain && (view === bg.kind) ? (
        <Range
          label="Softness (makes text easier to read)"
          value={bg.veil * 100}
          min={0}
          max={85}
          step={5}
          suffix="%"
          onChange={(value) => save({ veil: value / 100 })}
        />
      ) : null}
    </div>
  );
}
