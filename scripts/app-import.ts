// npm run app:import -- <slug>
// For apps whose own release workflow uploads to dl.timking.org (like DayDial): reads the
// release.json it published, adds that version to apps/<slug>/app.json and the changelogs,
// test-builds the site, then commits and pushes. Nothing is uploaded: the files are already there.
import fs from 'node:fs';
import path from 'node:path';
import { formatSize } from '../src/lib/i18n';
import { site } from '../src/site.config';
import { appDir, bold, checkAppJson, cyan, dim, done, fail, parseArgs, readAppJson, VERSION_RE, warn, writeAppJson } from './lib/common';
import { commitAndPush, testBuild } from './lib/publish';

const HELP = `
${bold('npm run app:import -- <slug>')}

Adds the newest version that the app's own release workflow published to
${site.downloadsHost}/<slug>/release.json, then commits and pushes.

Options:
  --url=<address>   read another release.json, e.g. ${site.downloadsHost}/daydial/0.4.7/release.json
  --dry-run         show what would be added, change nothing
  --skip-push       change the files but don't commit or push
`;

interface ImportedFile {
  platform: string;
  arch?: string;
  label: string;
  url: string;
  size: number;
  sha256: string;
}
interface ReleaseJson {
  version: string;
  date: string;
  notes?: string;
  files: ImportedFile[];
}

const { positional, options } = parseArgs(process.argv.slice(2));
const slug = positional[0];
if (!slug || options.help) {
  console.log(HELP);
  process.exit(slug ? 0 : 1);
}
const source = typeof options.url === 'string' ? options.url : `${site.downloadsHost}/${slug}/release.json`;

const app = readAppJson(slug);
console.log(`\n${bold(app.name)} ${dim(`← ${source}`)}\n`);

let rel: ReleaseJson;
try {
  const res = await fetch(source, { cache: 'no-store' });
  if (!res.ok) fail(`Couldn't read ${source} (HTTP ${res.status}). Has the app's release workflow finished?`);
  rel = (await res.json()) as ReleaseJson;
} catch (e) {
  fail(`Couldn't read ${source}: ${(e as Error).message}`);
}

if (!VERSION_RE.test(rel.version || '')) fail(`release.json has no valid version ("${rel.version}").`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(rel.date || '')) fail(`release.json has no valid date ("${rel.date}").`);
if (!Array.isArray(rel.files) || !rel.files.length) fail('release.json lists no files.');
const elsewhere = rel.files.filter((f) => !String(f.url).startsWith(`${site.downloadsHost}/`));
if (elsewhere.length && !options.url) fail(`Some files are not on ${site.downloadsHost}: ${elsewhere.map((f) => f.url).join(', ')}`);

for (const f of rel.files) console.log(`  ${bold(f.label)}  ${f.platform}${f.arch ? ` ${f.arch}` : ''} · ${formatSize(f.size)}`);
console.log(dim(`  ${rel.version} · ${rel.date}${rel.notes ? ` · ${rel.notes}` : ''}\n`));

const existing = (app.releases ?? []).find((r: any) => r.version === rel.version);
if (existing) warn(`${rel.version} is already listed: its files will be replaced with these.`);
if (options['dry-run']) {
  console.log(bold('Dry run: nothing was changed.'));
  process.exit(0);
}

// ── app.json ──
const files = rel.files.map((f) => ({
  platform: f.platform,
  ...(f.arch ? { arch: f.arch } : {}),
  label: f.label,
  url: f.url,
  size: f.size,
  sha256: f.sha256,
}));
app.releases ??= [];
if (existing) {
  existing.files = files;
  existing.date = rel.date;
  if (rel.notes) existing.notes = rel.notes;
} else {
  app.releases.unshift({ version: rel.version, date: rel.date, ...(rel.notes ? { notes: rel.notes } : {}), files });
}
try {
  checkAppJson(slug, app);
} catch (e) {
  fail(`${(e as Error).message}\n  app.json was not changed.`);
}
const before = fs.readFileSync(path.join(appDir(slug), 'app.json'), 'utf8');
writeAppJson(slug, app);
done(`apps/${slug}/app.json now lists ${rel.version}`);

// ── Changelogs: the release notes, one line per sentence part ──
const bullets = (rel.notes || '')
  .split(/[；;]\s*|\n+/)
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => `- ${s}`)
  .join('\n');
for (const name of ['CHANGELOG.md', 'CHANGELOG.zh.md']) {
  const file = path.join(appDir(slug), name);
  if (!fs.existsSync(file) || !bullets) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (new RegExp(`^##\\s+v?${rel.version.replace(/[.+]/g, '\\$&')}(\\s|$)`, 'm').test(text)) continue;
  const heading = `## ${rel.version} — ${rel.date}\n\n${bullets}\n`;
  const at = text.search(/^## /m);
  fs.writeFileSync(file, at === -1 ? `${text.trimEnd()}\n\n${heading}` : `${text.slice(0, at)}${heading}\n${text.slice(at)}`);
  done(`apps/${slug}/${name}: added ${rel.version}`);
}

if (!testBuild()) {
  fs.writeFileSync(path.join(appDir(slug), 'app.json'), before);
  fail('The site did not build, so nothing was committed and app.json was put back.');
}
if (options['skip-push']) {
  done(`Not committed (--skip-push). Commit apps/${slug}/ yourself when ready.`);
  process.exit(0);
}
commitAndPush([`apps/${slug}`], `${app.name} ${rel.version}`);
done(`${app.name} ${rel.version} is on the site in about a minute: ${cyan(`${site.url}/apps/${slug}`)}`);
