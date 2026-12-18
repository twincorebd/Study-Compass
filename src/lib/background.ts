/**
 * App backgrounds: built-in presets plus custom colour, gradient and photo.
 *
 * The choice lives in each profile's settings. An uploaded photo is resized in
 * the browser and kept under its own localStorage key per profile, so the main
 * app state stays small and fast to save.
 */
import type { BackgroundPreset, BackgroundSetting } from "../types";

export const BG_IMAGE_PREFIX = "study-compass:bg:";

export const BACKGROUND_GROUPS: { group: string; items: { id: BackgroundPreset; label: string }[] }[] = [
  { group: "Simple", items: [{ id: "plain", label: "Plain" }] },
  {
    group: "Gradients",
    items: [
      { id: "aurora", label: "Aurora" },
      { id: "sunset", label: "Sunset" },
      { id: "ocean", label: "Ocean" },
      { id: "meadow", label: "Meadow" },
      { id: "glow", label: "Accent glow" },
    ],
  },
  {
    group: "Patterns",
    items: [
      { id: "dots", label: "Dots" },
      { id: "grid", label: "Graph paper" },
      { id: "notebook", label: "Notebook" },
      { id: "waves", label: "Waves" },
      { id: "confetti", label: "Confetti" },
    ],
  },
  {
    group: "Scenes",
    items: [
      { id: "mountains", label: "Mountains" },
      { id: "hills", label: "Green hills" },
      { id: "stars", label: "Starry sky" },
      { id: "bokeh", label: "Bokeh lights" },
    ],
  },
  {
    group: "Animated",
    items: [
      { id: "flow", label: "Colour flow" },
      { id: "bubbles", label: "Bubbles" },
      { id: "drift", label: "Drifting blobs" },
      { id: "northern", label: "Northern lights" },
      { id: "twinkle", label: "Twinkling stars" },
      { id: "rain", label: "Rainy day" },
      { id: "snow", label: "Snowfall" },
      { id: "fireflies", label: "Fireflies" },
      { id: "tide", label: "Ocean tide" },
      { id: "lava", label: "Lava lamp" },
    ],
  },
];

const PRESET_IDS = BACKGROUND_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export const DEFAULT_BACKGROUND: BackgroundSetting = {
  kind: "preset",
  preset: "plain",
  color: "#dfe8ff",
  from: "#c9b8ff",
  to: "#9ee6dc",
  angle: 135,
  veil: 0,
  blur: 0,
};

const HEX = /^#[0-9a-f]{6}$/i;
const num = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** Reads a saved background safely, filling in anything missing or invalid. */
export function readBackground(saved: Partial<BackgroundSetting> | undefined): BackgroundSetting {
  if (!saved) return DEFAULT_BACKGROUND;
  return {
    kind: ["preset", "color", "gradient", "image"].includes(saved.kind ?? "") ? (saved.kind as BackgroundSetting["kind"]) : "preset",
    preset: PRESET_IDS.includes(saved.preset as BackgroundPreset) ? (saved.preset as BackgroundPreset) : "plain",
    color: HEX.test(saved.color ?? "") ? (saved.color as string) : DEFAULT_BACKGROUND.color,
    from: HEX.test(saved.from ?? "") ? (saved.from as string) : DEFAULT_BACKGROUND.from,
    to: HEX.test(saved.to ?? "") ? (saved.to as string) : DEFAULT_BACKGROUND.to,
    angle: num(saved.angle, 0, 360, DEFAULT_BACKGROUND.angle),
    veil: num(saved.veil, 0, 0.85, 0),
    blur: num(saved.blur, 0, 12, 0),
    imageId: typeof saved.imageId === "string" ? saved.imageId : undefined,
  };
}

/* ---------------------------------- photos ---------------------------------- */

export function loadBackgroundImage(profileId: string): string | null {
  try {
    return localStorage.getItem(BG_IMAGE_PREFIX + profileId);
  } catch {
    return null;
  }
}

export function removeBackgroundImage(profileId: string) {
  try {
    localStorage.removeItem(BG_IMAGE_PREFIX + profileId);
  } catch {
    /* ignore */
  }
}

/** Removes every saved photo (used by "Reset demo"). */
export function removeAllBackgroundImages() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(BG_IMAGE_PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_STORED_CHARS = 1_400_000; // about 1 MB of JPEG

function readImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    image.src = url;
  });
}

function shrink(image: HTMLImageElement, longEdge: number, quality: number): string {
  const scale = Math.min(1, longEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Resizes a photo and saves it for this profile.
 * Returns an error message the page can show, or null on success.
 */
export async function saveBackgroundImage(profileId: string, file: File): Promise<string | null> {
  if (!file.type.startsWith("image/")) return "Choose an image file, such as a JPG or PNG.";
  if (file.size > MAX_FILE_BYTES) return "That image is over 15 MB. Choose a smaller one.";
  let image: HTMLImageElement;
  try {
    image = await readImage(file);
  } catch {
    return "That image couldn't be opened. Try a JPG or PNG.";
  }
  let data = "";
  for (const [edge, quality] of [[1920, 0.82], [1600, 0.72], [1280, 0.62], [960, 0.55]] as const) {
    data = shrink(image, edge, quality);
    if (data.length <= MAX_STORED_CHARS) break;
  }
  try {
    localStorage.setItem(BG_IMAGE_PREFIX + profileId, data);
    return null;
  } catch {
    return "There isn't enough browser storage for that photo. Try a smaller image or remove another profile's photo.";
  }
}
