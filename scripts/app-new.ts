// npm run app:new <slug>
// Makes apps/<slug>/ with app.json, a stand-in icon and starter README / INSTALL / CHANGELOG files.
// The app appears on the site after its first `npm run app:release`.
import fs from 'node:fs';
import path from 'node:path';
import { PLATFORMS, type Platform } from '../src/lib/schema';
import { PLATFORM_LABEL } from '../src/lib/i18n';
import { placeholderIcon } from '../src/lib/og';
import {
  appDir, ask, bold, checkAppJson, closePrompts, cyan, dim, done, fail, interactive, parseArgs, SLUG_RE, step, writeAppJson,
} from './lib/common';

const HELP = `
${bold('npm run app:new <slug>')}

Creates the folder apps/<slug>/ for a new app and asks for its name, tagline and platforms.
<slug> is the web address of the app: lowercase letters, digits and dashes, e.g. ${cyan('photo-tidy')}
→ https://timking.org/apps/photo-tidy

Options, to skip the questions (write values with "="):
  --name="Photo Tidy"          the app's name
  --tagline="..."              one short sentence in English
  --tagline-zh="..."           the same in Chinese (optional)
  --platforms=windows,macos    any of: ${PLATFORMS.join(', ')}
  --accent="#3B82F6"           main colour (optional; taken from the icon when left out)
`;

const { positional, options } = parseArgs(process.argv.slice(2));
if (options.help || options.h) {
  console.log(HELP);
  process.exit(0);
}
const slug = positional[0];
if (!slug) fail(`Give the app a short name for its web address.\n  Example: npm run app:new photo-tidy\n${HELP}`);
if (!SLUG_RE.test(slug)) fail(`"${slug}" can't be used. Use lowercase letters, digits and dashes only, e.g. photo-tidy`);
const dir = appDir(slug);
if (fs.existsSync(dir)) fail(`apps/${slug}/ already exists. Pick another name, or add a version with: npm run app:release ${slug} <version> <file>`);

const opt = (k: string) => (typeof options[k] === 'string' ? (options[k] as string) : '');
const titleCase = slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

console.log(`\n${bold('New app')} ${dim(`apps/${slug}/`)}\n`);

const name = opt('name') || (await ask('Name of the app?', titleCase));

let tagline = opt('tagline');
while (!tagline) {
  if (!interactive) fail('Add a tagline: --tagline="One short sentence about the app."');
  tagline = await ask('One short sentence about it (English)?');
}
const taglineZh = opt('tagline-zh') || (options.tagline ? '' : await ask('The same sentence in Chinese? Press Enter to skip.'));

function parsePlatforms(input: string): Platform[] | null {
  const parts = input.split(/[\s,]+/).filter(Boolean);
  const out: Platform[] = [];
  for (const p of parts) {
    const n = Number(p);
    const found = Number.isInteger(n) && n >= 1 && n <= PLATFORMS.length ? PLATFORMS[n - 1] : PLATFORMS.find((x) => x === p.toLowerCase());
    if (!found) return null;
    if (!out.includes(found)) out.push(found);
  }
  return out.length ? out : null;
}
let platforms = opt('platforms') ? parsePlatforms(opt('platforms')) : null;
if (opt('platforms') && !platforms) fail(`--platforms must be a list like --platforms=windows,macos (any of: ${PLATFORMS.join(', ')})`);
while (!platforms) {
  if (!interactive) fail(`Add the platforms: --platforms=windows,macos (any of: ${PLATFORMS.join(', ')})`);
  console.log(dim(`  ${PLATFORMS.map((p, i) => `${i + 1} ${PLATFORM_LABEL[p]}`).join('   ')}`));
  platforms = parsePlatforms(await ask('Which platforms? Type numbers or names, e.g. 1,2'));
}

let accent = opt('accent') || (options.platforms ? '' : await ask('Main colour as hex, e.g. #3B82F6? Press Enter to take it from the icon.'));
if (accent && !accent.startsWith('#')) accent = `#${accent}`;
if (accent && !/^#[0-9a-fA-F]{6}$/.test(accent)) fail(`"${accent}" is not a hex colour. Use six digits like #3B82F6.`);
closePrompts();

// ── app.json ──
const app: Record<string, unknown> = {
  $schema: '../../app.schema.json',
  name,
  tagline: taglineZh ? { en: tagline, zh: taglineZh } : tagline,
  ...(accent ? { accent: accent.toUpperCase() } : {}),
  platforms,
  status: 'stable',
  releases: [],
};
try {
  checkAppJson(slug, app);
} catch (e) {
  fail((e as Error).message);
}

// ── Starter text ──
const INSTALL_STEPS: Record<Platform, { en: string; zh: string }> = {
  windows: {
    en: `1. Download the file for Windows.\n2. Open it and follow the steps.\n\n{{ block windows-smartscreen }}`,
    zh: `1. 下载 Windows 版文件。\n2. 打开它，按提示操作。\n\n{{ block windows-smartscreen }}`,
  },
  macos: {
    en: `1. Download the **.dmg** and open it.\n2. Drag **${name}** to **Applications**.\n\n{{ block macos-gatekeeper }}`,
    zh: `1. 下载 **.dmg** 并打开。\n2. 把 **${name}** 拖到 **应用程序** 文件夹。\n\n{{ block macos-gatekeeper }}`,
  },
  ios: { en: '{{ block ios-sideload }}', zh: '{{ block ios-sideload }}' },
  ipados: { en: '{{ block ios-sideload }}', zh: '{{ block ios-sideload }}' },
  android: { en: '{{ block android-unknown-sources }}', zh: '{{ block android-unknown-sources }}' },
  web: { en: '{{ block web-add-to-home-screen }}', zh: '{{ block web-add-to-home-screen }}' },
  linux: {
    en: '1. Download the file for Linux.\n2. Make it runnable with `chmod +x <file>`, then open it.',
    zh: '1. 下载 Linux 版文件。\n2. 用 `chmod +x <文件>` 让它可以运行，然后打开。',
  },
};
const install = (lang: 'en' | 'zh') =>
  platforms!.map((p) => `## ${PLATFORM_LABEL[p]}\n\n${INSTALL_STEPS[p][lang]}\n`).join('\n');

const files: Record<string, string> = {
  'README.md': `${tagline}

## What it does

- Write the main things ${name} does, one per line.
- Keep each line short.

## What you need

- Which devices or system versions it runs on.
`,
  'INSTALL.md': install('en'),
  'INSTALL.zh.md': install('zh'),
  'CHANGELOG.md': '',
};

fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
fs.writeFileSync(path.join(dir, 'screenshots', '.gitkeep'), '');
writeAppJson(slug, app);
for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, file), text);
step('Drawing a stand-in icon…');
const hue = [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
fs.writeFileSync(path.join(dir, 'icon.png'), await placeholderIcon(name, (accent || hslHex(hue, 70, 52)).toUpperCase()));

done(`Created apps/${slug}/`);
console.log(`
${bold('Next:')}
  1. Put the real icon at ${cyan(`apps/${slug}/icon.png`)} (square PNG, 512×512 or bigger).
  2. Write ${cyan('README.md')} in plain words. Add ${cyan('README.zh.md')} for Chinese (optional).
  3. Check ${cyan('INSTALL.md')}. Put screenshots in ${cyan('screenshots/')} (optional).
  4. Publish the first version:
     ${bold(`npm run app:release ${slug} 1.0.0 path/to/file`)}

${dim('The app shows up on the site after step 4. Preview with: npm run dev')}
`);

function hslHex(h: number, s: number, l: number) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
