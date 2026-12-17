// Page colours for an app: taken from app.json "accent", or else from the icon's dominant colour.
// "base" fills the top of the app page (dark enough for white text); "btn" is the round button.
import path from 'node:path';
import sharp from 'sharp';
import type { App } from './apps';

export interface AppColors {
  base: string;
  btn: string;
  hue: number;
}

const SITE_HUE = 220;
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
const hsl = (h: number, s: number, l: number) => `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% ${(l * 100).toFixed(0)}%)`;

export function colorsFromRgb(r: number, g: number, b: number): AppColors {
  let [h, s] = rgbToHsl(r, g, b);
  if (s < 0.12) {
    // A grey icon: use the site's blue so the page still has a colour.
    h = SITE_HUE;
    s = 0.32;
  }
  return {
    hue: h,
    base: hsl(h, clamp(s, 0.32, 0.68), 0.36),
    btn: hsl(h, clamp(s, 0.55, 0.9), 0.7),
  };
}

export function appColors(app: App): Promise<AppColors> {
  let p = cache.get(app.slug);
  if (!p) {
    p = (async () => {
      if (app.accent) return colorsFromRgb(...hexToRgb(app.accent));
      try {
        const { dominant } = await sharp(path.join(app.dir, app.icon)).stats();
        return colorsFromRgb(dominant.r, dominant.g, dominant.b);
      } catch {
        return colorsFromRgb(90, 110, 160);
      }
    })();
    cache.set(app.slug, p);
  }
  return p;
}
