import { useEffect, useMemo, type CSSProperties } from "react";
import type { BackgroundPreset, BackgroundSetting } from "../types";
import { loadBackgroundImage, readBackground } from "../lib/background";
import { useStore } from "../state/store";

/** Fixed positions so the animated bubbles look random but never jump between renders. */
const BUBBLES = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 7) % 100,
  size: 18 + ((i * 53) % 70),
  duration: 16 + ((i * 29) % 18),
  delay: -((i * 7.3) % 30),
}));

/** How many moving pieces each animated preset draws (a third of that in small previews). */
const PIECES: Partial<Record<BackgroundPreset, number>> = {
  rain: 70, snow: 60, fireflies: 24, twinkle: 50, northern: 3, tide: 3, lava: 6,
};

/** Repeatable pseudo-random number in [0, 1), so pieces keep their places between renders. */
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

function Pieces({ preset, preview }: { preset: BackgroundPreset; preview: boolean }) {
  const total = PIECES[preset] ?? 0;
  const count = preview && total > 10 ? Math.ceil(total / 3) : total;
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`bg-el bg-el-${preset}`}
          style={
            {
              "--i": i,
              "--x": `${(rand(i, 1) * 100).toFixed(1)}%`,
              "--y": `${(rand(i, 2) * 100).toFixed(1)}%`,
              "--s": rand(i, 3).toFixed(3),
              "--d": rand(i, 4).toFixed(3),
            } as CSSProperties
          }
        />
      ))}
    </>
  );
}

/**
 * Draws one background. Used full-screen behind the app, and small inside the
 * picker's preview tiles (`preview`).
 */
export function BackgroundLayer({
  bg,
  image,
  preview = false,
}: {
  bg: BackgroundSetting;
  image?: string | null;
  preview?: boolean;
}) {
  const style: CSSProperties = {};
  let kindClass = "";
  if (bg.kind === "preset") kindClass = `bg-${bg.preset}`;
  else if (bg.kind === "color") style.background = bg.color;
  else if (bg.kind === "gradient") style.background = `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})`;

  const showPhoto = bg.kind === "image" && image;

  return (
    <div className={`bg-layer ${kindClass} ${preview ? "is-preview" : ""}`} style={style} aria-hidden="true">
      {showPhoto ? (
        <div
          className="bg-photo-img"
          style={{ backgroundImage: `url("${image}")`, filter: bg.blur ? `blur(${preview ? bg.blur / 3 : bg.blur}px)` : undefined }}
        />
      ) : null}
      {bg.kind === "preset" && bg.preset === "bubbles"
        ? BUBBLES.map((b, i) => (
            <span
              key={i}
              className="bg-bubble"
              style={{
                left: `${b.left}%`,
                width: preview ? b.size / 3 : b.size,
                height: preview ? b.size / 3 : b.size,
                animationDuration: `${b.duration}s, ${b.duration / 3}s`,
                animationDelay: `${b.delay}s, ${b.delay}s`,
              }}
            />
          ))
        : null}
      {bg.kind === "preset" && bg.preset === "drift" ? (
        <>
          <span className="bg-blob bg-blob-a" />
          <span className="bg-blob bg-blob-b" />
          <span className="bg-blob bg-blob-c" />
        </>
      ) : null}
      {bg.kind === "preset" && PIECES[bg.preset] ? <Pieces preset={bg.preset} preview={preview} /> : null}
      {bg.veil > 0 ? <div className="bg-veil" style={{ opacity: bg.veil }} /> : null}
    </div>
  );
}

/** The signed-in app's background, behind every page. */
export function Backdrop() {
  const { activeProfile } = useStore();
  const bg = readBackground(activeProfile?.settings.background);
  const profileId = activeProfile?.id;
  const imageId = bg.kind === "image" ? bg.imageId : undefined;
  // Read the photo again only when the profile or the saved photo changes.
  const image = useMemo(() => (profileId && imageId ? loadBackgroundImage(profileId) : null), [profileId, imageId]);
  const plain = bg.kind === "preset" && bg.preset === "plain";

  // Lets the CSS add a soft glow behind page headings, which sit straight on the background.
  useEffect(() => {
    const root = document.documentElement;
    if (plain) delete root.dataset.backdrop;
    else root.dataset.backdrop = "on";
    return () => {
      delete root.dataset.backdrop;
    };
  }, [plain]);

  if (plain) return null;
  return <BackgroundLayer bg={bg} image={image} />;
}
