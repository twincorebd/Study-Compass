import { useEffect, useRef, useState } from "react";
import demo from "../data/demoVideo.json";
import { Icon } from "./Icon";

/** Made by scripts/make-demo-video.mjs, which records the real app. */
const base = import.meta.env.BASE_URL;
const src = base + demo.src;
const poster = base + demo.poster;

const fmt = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Length shown on buttons, e.g. "1:39". */
export const DEMO_LENGTH = fmt(demo.duration);

/** The demo video with chapter buttons that jump to each part of the tour. */
export function DemoVideo({ autoPlay = false }: { autoPlay?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (autoPlay) ref.current?.play().catch(() => {});
  }, [autoPlay]);

  const jump = (at: number) => {
    const video = ref.current;
    if (!video) return;
    video.currentTime = at;
    video.play().catch(() => {});
  };

  const current = demo.chapters.reduce((found, chapter, index) => (time + 0.25 >= chapter.time ? index : found), 0);

  return (
    <div className="demo-video">
      <div className="demo-video-frame">
        <video
          ref={ref}
          controls
          playsInline
          preload="metadata"
          poster={poster}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          aria-label="Study Compass demo video"
        >
          <source src={src} type={demo.type} />
          Your browser can't play this video.
        </video>
      </div>
      <div className="demo-chapters" role="group" aria-label="Jump to a part of the demo">
        {demo.chapters.map((chapter, index) => (
          <button
            key={chapter.label}
            type="button"
            className={`demo-chapter ${index === current && time > 0 ? "is-active" : ""}`}
            onClick={() => jump(chapter.time)}
          >
            <span>{fmt(chapter.time)}</span>
            {chapter.label}
          </button>
        ))}
      </div>
      <p className="demo-note">
        <Icon name="volume" size={13} /> Turn your sound on: a narrator explains each step, with music and the app’s sound effects. Subtitles are always shown.
      </p>
    </div>
  );
}
