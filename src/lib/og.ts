// Share images (Open Graph, 1200×630) and the site icon, drawn at build time with satori
// (text becomes vector paths) and turned into PNG with sharp. New apps get theirs automatically.
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import type { App } from './apps';
import { appColors } from './color';
import { pick, PLATFORM_LABEL, t } from './i18n';

const FONT_DIR = path.join(process.cwd(), 'src/assets/og-fonts');
let fonts: Parameters<typeof satori>[1]['fonts'] | null = null;
function loadFonts() {
  fonts ??= [
    { name: 'Anton', data: fs.readFileSync(path.join(FONT_DIR, 'anton-400.woff')), weight: 400, style: 'normal' },
    { name: 'Figtree', data: fs.readFileSync(path.join(FONT_DIR, 'figtree-500.woff')), weight: 500, style: 'normal' },
    { name: 'Figtree', data: fs.readFileSync(path.join(FONT_DIR, 'figtree-800.woff')), weight: 800, style: 'normal' },
    { name: 'Dafoe', data: fs.readFileSync(path.join(FONT_DIR, 'mr-dafoe-400.woff')), weight: 400, style: 'normal' },
  ];
  return fonts;
}

type Node = { type: string; props: Record<string, unknown> };
function h(type: string, style: Record<string, unknown>, ...children: (Node | string | null | false)[]): Node {
  const kids = children.filter((c) => c !== null && c !== false);
  return { type, props: { style, children: kids.length === 1 ? kids[0] : kids } };
}

const NEON = '0 0 6px rgba(255,255,255,0.9), 0 0 22px rgba(214,196,255,0.9), 0 0 48px rgba(150,110,255,0.8)';

async function png(node: Node, width: number, height: number): Promise<Buffer> {
  const svg = await satori(node as any, { width, height, fonts: loadFonts() });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

async function iconDataUrl(app: App, size: number): Promise<string> {
  const buf = await sharp(path.join(app.dir, app.icon)).resize(size, size).png().toBuffer();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

export async function appOgImage(app: App): Promise<Buffer> {
  const c = (await appColors(app)).hex;
  const s = t.en;
  const icon = await iconDataUrl(app, 440);
  const nameSize = app.name.length > 12 ? 104 : app.name.length > 8 ? 128 : 150;
  const node = h(
    'div',
    {
      width: 1200,
      height: 630,
      display: 'flex',
      position: 'relative',
      backgroundColor: '#0b0619',
      backgroundImage: `radial-gradient(circle at 78% 18%, ${c.btn}66 0%, transparent 45%), radial-gradient(circle at 10% 100%, ${c.btn2}44 0%, transparent 45%), linear-gradient(135deg, ${c.base} 0%, #110a28 70%)`,
      color: '#fff',
      fontFamily: 'Figtree',
    },
    // satori sizes boxes without their padding, so the layout uses explicit widths and margins.
    h(
      'div',
      { display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 716, height: 630, marginLeft: 72, marginRight: 40, flexShrink: 0 },
      h('div', { fontSize: 22, fontWeight: 800, letterSpacing: 4, color: 'rgba(255,255,255,0.7)' }, `TIMKING.ORG · ${s.navApps.toUpperCase()}`),
      h('div', { fontFamily: 'Anton', fontSize: nameSize, lineHeight: 1, marginTop: 18, textTransform: 'uppercase' }, app.name.toUpperCase()),
      h('div', { fontSize: 38, fontWeight: 500, marginTop: 18, color: 'rgba(255,255,255,0.9)', lineHeight: 1.25 }, pick(app.tagline, 'en').replace(/(\w)-(\w)/g, '$1-\u2060$2')),
      h(
        'div',
        { display: 'flex', marginTop: 34, fontSize: 24, fontWeight: 800, color: c.btn },
        `v${app.latest.version} · ${app.platforms.map((p) => PLATFORM_LABEL[p]).join(' / ')}`,
      ),
    ),
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 300, height: 630, flexShrink: 0 },
      { type: 'img', props: { src: icon, width: 260, height: 260, style: { borderRadius: 58, boxShadow: `0 30px 80px ${c.btn}88` } } },
    ),
    // The script font draws past its measured width, hence the larger right offset.
    h('div', { position: 'absolute', right: 110, bottom: 26, fontFamily: 'Dafoe', fontSize: 60, textShadow: NEON }, 'Tim King'),
  );
  return png(node, 1200, 630);
}

export async function homeOgImage(): Promise<Buffer> {
  const s = t.en;
  const node = h(
    'div',
    {
      width: 1200,
      height: 630,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#07040f',
      backgroundImage: 'radial-gradient(circle at 50% 110%, #2a1766 0%, transparent 60%), radial-gradient(circle at 85% 0%, #6c4cff55 0%, transparent 40%)',
      color: '#fff',
    },
    h('div', { fontFamily: 'Dafoe', fontSize: 230, lineHeight: 1, textShadow: NEON, paddingBottom: 10 }, 'Tim King'),
    h('div', { fontFamily: 'Anton', fontSize: 48, marginTop: 24, textAlign: 'center', maxWidth: 1080, lineHeight: 1.05 }, s.statement.toUpperCase()),
    h('div', { fontFamily: 'Figtree', fontSize: 24, fontWeight: 800, letterSpacing: 4, marginTop: 30, color: 'rgba(255,255,255,0.65)' }, 'TIMKING.ORG'),
  );
  return png(node, 1200, 630);
}

/** The site icon: "TK" on a violet glow. */
export async function siteIconSvg(radius = 14): Promise<string> {
  const node = h(
    'div',
    {
      width: 64,
      height: 64,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius,
      backgroundColor: '#110a28',
      backgroundImage: 'radial-gradient(circle at 70% 20%, #8a6cff 0%, transparent 70%)',
      color: '#fff',
      fontFamily: 'Anton',
      fontSize: 34,
      letterSpacing: 1,
    },
    'TK',
  );
  return satori(node as any, { width: 64, height: 64, fonts: loadFonts() });
}

export async function siteIconPng(size: number, rounded = true): Promise<Buffer> {
  const svg = await siteIconSvg(rounded ? 14 : 0);
  return sharp(Buffer.from(svg), { density: 72 * (size / 64) * 2 })
    .resize(size, size)
    .png()
    .toBuffer();
}

/** A stand-in icon for a new app: its first letter on a gradient in the given colour. Replace it with the real icon. */
export async function placeholderIcon(name: string, hex: string, size = 1024): Promise<Buffer> {
  const letter = ([...name.trim()][0] ?? '?').toUpperCase();
  const node = h(
    'div',
    {
      width: 256,
      height: 256,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: hex,
      backgroundImage: `radial-gradient(circle at 30% 20%, rgba(255,255,255,0.45) 0%, transparent 60%), linear-gradient(160deg, ${hex} 0%, #0b0619 140%)`,
      color: '#fff',
      fontFamily: 'Anton',
      fontSize: 150,
    },
    letter,
  );
  const svg = await satori(node as any, { width: 256, height: 256, fonts: loadFonts() });
  return sharp(Buffer.from(svg), { density: 72 * (size / 256) }).resize(size, size).png().toBuffer();
}
