// Each app gets its own look without any setup:
//  - main colour: app.json "accent", or the strongest colour in the icon
//  - second colour: theme.accent2, or a second colour found in the icon, or the main hue shifted
//  - motif behind the header: theme.mood, or one picked from the app's slug (stable)
//  - title style: theme.title, or "condensed"
// Everything here runs at build time.
import path from 'node:path';
import sharp from 'sharp';
import type { App } from './apps';
import { MOODS, type Mood, type TitleStyle } from './schema';

export interface AppColors {
  /** Deep colour for backgrounds (white text on it). */
  base: string;
  /** Light colour for buttons, glows and highlights. */
  btn: string;
  base2: string;
  btn2: string;
  hue: number;
  hue2: number;
  mood: Mood;
  title: TitleStyle;
  /** CSS custom properties to put on the page. */
  style: string;
  /** The same colours as #rrggbb, for share images. */
  hex: { base: string; btn: string; base2: string; btn2: string };
}

const SITE_HUE = 255;
const cache = new Map<string, Promise<AppColors>>();

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hsl = (h: number, s: number, l: number) => `hsl(${(((h % 360) + 360) % 360).toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;
function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
const hueDist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Stable small number from a string, so an app always gets the same motif. */
function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** The two strongest hues in the icon (saturated pixels only). */
async function iconHues(file: string): Promise<{ hue: number; sat: number }[]> {
  const { data, info } = await sharp(file).resize(32, 32, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const buckets = new Array(24).fill(0).map(() => ({ n: 0, sx: 0, sy: 0, sat: 0 }));
  for (let i = 0; i < info.width * info.height; i++) {
    const [h, s, l] = rgbToHsl(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
    if (s < 0.25 || l < 0.12 || l > 0.9) continue;
    const b = buckets[Math.floor(h / 15) % 24];
    b.n++;
    b.sx += Math.cos((h * Math.PI) / 180);
    b.sy += Math.sin((h * Math.PI) / 180);
    b.sat += s;
  }
  return buckets
    .filter((b) => b.n >= 6)
    .sort((a, b) => b.n - a.n)
    .map((b) => ({ hue: ((Math.atan2(b.sy, b.sx) * 180) / Math.PI + 360) % 360, sat: b.sat / b.n }));
}

function build(h: number, s: number, h2: number, s2: number, mood: Mood, title: TitleStyle): AppColors {
  const sb = clamp(s, 0.35, 0.7);
  const sl = clamp(s, 0.55, 0.9);
  const sb2 = clamp(s2, 0.35, 0.7);
  const sl2 = clamp(s2, 0.55, 0.9);
  const base = hsl(h, sb, 0.34);
  const btn = hsl(h, sl, 0.72);
  const base2 = hsl(h2, sb2, 0.36);
  const btn2 = hsl(h2, sl2, 0.72);
  return {
    hex: { base: hslToHex(h, sb, 0.34), btn: hslToHex(h, sl, 0.72), base2: hslToHex(h2, sb2, 0.36), btn2: hslToHex(h2, sl2, 0.72) },
    base,
    btn,
    base2,
    btn2,
    hue: h,
    hue2: h2,
    mood,
    title,
    style: `--app-base:${base}; --app-btn:${btn}; --app-base2:${base2}; --app-btn2:${btn2}`,
  };
}

/** A theme from explicit colours, for the /themes reference page. */
export function themeFromHex(accent: string, accent2: string, mood: Mood, title: TitleStyle = 'condensed'): AppColors {
  const [h, s] = rgbToHsl(...hexToRgb(accent));
  const [h2, s2] = rgbToHsl(...hexToRgb(accent2));
  return build(h, s, h2, s2, mood, title);
}

export function appColors(app: App): Promise<AppColors> {
  let p = cache.get(app.slug);
  if (!p) {
    p = (async () => {
      const mood: Mood = app.theme.mood ?? MOODS[hash(app.slug) % MOODS.length];
      const title: TitleStyle = app.theme.title ?? 'condensed';
      let hues: { hue: number; sat: number }[] = [];
      try {
        hues = await iconHues(path.join(app.dir, app.icon));
      } catch {}
      // Main colour
      let h = SITE_HUE;
      let s = 0.5;
      if (app.accent) [h, s] = rgbToHsl(...hexToRgb(app.accent));
      else if (hues[0]) ({ hue: h, sat: s } = hues[0]);
      // Second colour
      let h2: number;
      let s2 = s;
      if (app.theme.accent2) [h2, s2] = rgbToHsl(...hexToRgb(app.theme.accent2));
      else {
        const other = hues.find((x) => hueDist(x.hue, h) >= 35);
        h2 = other ? other.hue : h + (hash(app.slug) % 2 ? 40 : -40);
        if (other) s2 = other.sat;
      }
      return build(h, s, h2, s2, mood, title);
    })();
    cache.set(app.slug, p);
  }
  return p;
}
