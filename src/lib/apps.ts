// Loads every apps/<slug>/ folder at build time and checks it.
import fs from 'node:fs';
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { appSchema, formatIssues, type AppJson, type Localized, type Platform, type Release } from './schema';
import { readLocalized, renderReadme, renderInstall, renderChangelog } from './markdown';
import { pick, type Lang } from './i18n';
import { site } from '../site.config';

const ROOT = process.cwd();
export const APPS_DIR = path.join(ROOT, 'apps');

const iconModules = import.meta.glob<{ default: ImageMetadata }>('/apps/*/*.{png,jpg,jpeg,webp}', { eager: true });
const shotModules = import.meta.glob<{ default: ImageMetadata }>('/apps/*/screenshots/*.{png,jpg,jpeg,webp}', { eager: true });

export interface Screenshot {
  image: ImageMetadata;
  file: string;
  caption?: Localized;
}

export interface App extends AppJson {
  slug: string;
  dir: string;
  iconImage: ImageMetadata;
  latest: Release;
  screenshotList: Screenshot[];
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(/[-+]/)[0].split('.').map(Number);
  const pb = b.split(/[-+]/)[0].split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  // 2.0.0 is newer than 2.0.0-beta.1
  const preA = a.includes('-');
  const preB = b.includes('-');
  if (preA !== preB) return preA ? -1 : 1;
  return a.localeCompare(b);
}

const warned = new Set<string>();

/** Reads and checks one app. Returns null for an app with no releases yet (it is left off the site). */
function loadOne(slug: string): App | null {
  const dir = path.join(APPS_DIR, slug);
  const where = `apps/${slug}/app.json`;
  const jsonPath = path.join(dir, 'app.json');
  if (!fs.existsSync(jsonPath)) throw new Error(`${where} is missing.`);

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (e) {
    throw new Error(`${where} is not valid JSON: ${(e as Error).message}`);
  }
  const parsed = appSchema.safeParse(raw);
  if (!parsed.success) throw new Error(formatIssues(where, parsed.error));
  const data = parsed.data;

  // Checks the schema cannot express.
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const r of data.releases) {
    if (seen.has(r.version)) problems.push(`version ${r.version} is listed twice`);
    seen.add(r.version);
    for (const f of r.files) {
      if (!data.platforms.includes(f.platform))
        problems.push(`release ${r.version} has a ${f.platform} file, but "${f.platform}" is not in platforms`);
    }
  }
  const iconKey = `/apps/${slug}/${data.icon}`;
  const icon = iconModules[iconKey]?.default;
  if (!icon) problems.push(`icon "${data.icon}" was not found in apps/${slug}/`);
  if (problems.length) throw new Error(`${where} is not valid:\n${problems.map((p) => `  • ${p}`).join('\n')}`);

  const offsite = data.releases.flatMap((r) => r.files).filter((f) => f.kind === 'download' && !f.url.startsWith(`${site.downloadsHost}/`));
  if (offsite.length && !warned.has(`${slug}:offsite`)) {
    warned.add(`${slug}:offsite`);
    console.warn(`apps/${slug}: ${offsite.length} download(s) are not on ${site.downloadsHost}. Move them with: npm run app:mirror -- ${slug}`);
  }

  if (data.releases.length === 0) {
    if (!warned.has(slug)) {
      warned.add(slug);
      console.warn(`apps/${slug} has no releases yet, so it is not on the site. Run: npm run app:release ${slug} <version> <file>`);
    }
    return null;
  }

  const releases = [...data.releases].sort((a, b) => b.date.localeCompare(a.date) || compareVersions(b.version, a.version));

  // Screenshots: listed in app.json (with captions), or every image in screenshots/ by file name.
  const prefix = `/apps/${slug}/screenshots/`;
  const available = Object.keys(shotModules).filter((k) => k.startsWith(prefix)).sort();
  let screenshotList: Screenshot[];
  if (data.screenshots?.length) {
    screenshotList = data.screenshots.map((s) => {
      const mod = shotModules[prefix + s.file];
      if (!mod) throw new Error(`${where}: screenshot "${s.file}" was not found in apps/${slug}/screenshots/`);
      return { image: mod.default, file: s.file, caption: s.caption };
    });
  } else {
    screenshotList = available.map((k) => ({ image: shotModules[k].default, file: k.slice(prefix.length) }));
  }

  return { ...data, releases, slug, dir, iconImage: icon!, latest: releases[0], screenshotList };
}

let cache: App[] | null = null;

/** All apps, sorted by `order`, then newest release. Hidden and template apps are left out unless asked for. */
export function getApps(opts: { includeHidden?: boolean } = {}): App[] {
  if (!cache || import.meta.env.DEV) {
    if (!fs.existsSync(APPS_DIR)) return [];
    const slugs = fs
      .readdirSync(APPS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
      .map((d) => d.name);
    for (const s of slugs) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) throw new Error(`apps/${s}: folder names must be lowercase letters, digits and dashes (e.g. "c-guard").`);
    }
    cache = slugs
      .map(loadOne)
      .filter((a): a is App => a !== null)
      .sort((a, b) => a.order - b.order || b.latest.date.localeCompare(a.latest.date) || a.name.localeCompare(b.name));
  }
  return opts.includeHidden ? cache : cache.filter((a) => !a.hidden && !a.template);
}

export function getApp(slug: string): App | undefined {
  return getApps({ includeHidden: true }).find((a) => a.slug === slug);
}

export interface ReleaseItem {
  app: App;
  release: Release;
}

/** Newest releases across every app. */
export function latestReleases(limit = 8): ReleaseItem[] {
  return getApps()
    .flatMap((app) => app.releases.map((release) => ({ app, release })))
    .sort((a, b) => b.release.date.localeCompare(a.release.date) || compareVersions(b.release.version, a.release.version))
    .slice(0, limit);
}

export function platformsOf(apps: App[]): Platform[] {
  const order: Platform[] = ['windows', 'macos', 'ios', 'ipados', 'android', 'web', 'linux'];
  const set = new Set(apps.flatMap((a) => a.platforms));
  return order.filter((p) => set.has(p));
}

export function isNew(date: string, days = 30): boolean {
  const ms = Date.now() - new Date(`${date}T00:00:00Z`).getTime();
  return ms < days * 86400000;
}

export function docsFor(app: App, lang: Lang) {
  const readme = readLocalized(app.dir, 'README', lang);
  const install = readLocalized(app.dir, 'INSTALL', lang);
  const changelog = readLocalized(app.dir, 'CHANGELOG', lang);
  return {
    readme: readme ? renderReadme(readme.text, readme.lang, readme.file) : null,
    install: install ? renderInstall(install.text, install.lang, install.file) : null,
    changelog: changelog ? renderChangelog(changelog.text, changelog.lang, changelog.file) : null,
  };
}

export function searchIndex(lang: Lang) {
  return getApps().map((a) => ({
    slug: a.slug,
    name: a.name,
    tagline: pick(a.tagline, lang),
    alt: [pick(a.tagline, 'en'), pick(a.tagline, 'zh'), a.platforms.join(' ')].join(' '),
    platforms: a.platforms,
    version: a.latest.version,
  }));
}
