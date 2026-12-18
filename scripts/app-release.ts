// npm run app:release <slug> <version> <file...>
// Uploads the files to Cloudflare R2, writes their size and SHA-256 into app.json,
// opens the CHANGELOG for you to fill in, then commits and pushes (which deploys the site).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { PLATFORMS, type Platform } from '../src/lib/schema';
import { formatSize, PLATFORM_LABEL } from '../src/lib/i18n';
import { site } from '../src/site.config';
import {
  appDir, ask, bold, capture, checkAppJson, closePrompts, cyan, dim, done, fail, interactive, parseArgs, readAppJson, ROOT, run,
  step, today, VERSION_RE, warn, writeAppJson, yellow,
} from './lib/common';

const HELP = `
${bold('npm run app:release <slug> <version> <file...>')}

Publishes a version of an app. Example:
  ${cyan('npm run app:release cguard 1.6.2 C:\\Builds\\CGuardSetup.zip')}

It uploads each file to ${site.downloadsHost}/<slug>/<version>/<file>, adds the version to
apps/<slug>/app.json with each file's size and SHA-256, opens CHANGELOG.md for you to write
what changed, then commits and pushes. Running it again for the same version replaces files
with the same name.

Options (write values with "="):
  --platform=windows   which platform the files are for (asked when it can't be guessed)
  --arch=x64           processor type (guessed from the file name: x64, arm64, x86, universal)
  --notes="..."        one line about this version, shown on the home page (optional)
  --notes-zh="..."     the same in Chinese (optional)
  --date=2026-12-18    release date (default: today)
  --dry-run            show what would happen, change nothing
  --skip-upload        the files are already in R2; only record them
  --skip-changelog     don't open the CHANGELOG
  --skip-build         don't test-build the site before committing
  --skip-push          change the files but don't commit or push
`;

const { positional, options } = parseArgs(process.argv.slice(2));
if (options.help || options.h) {
  console.log(HELP);
  process.exit(0);
}
const [slug, version, ...filePaths] = positional;
if (!slug || !version || filePaths.length === 0) fail(`Missing something.\n${HELP}`);
if (!VERSION_RE.test(version)) fail(`"${version}" is not a version number. Use something like 1.6.2 or 2.0.0-beta.1`);
const opt = (k: string) => (typeof options[k] === 'string' ? (options[k] as string) : '');
const dryRun = Boolean(options['dry-run']);
const date = opt('date') || today();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`--date must look like --date=2026-12-18`);

const app = readAppJson(slug);
const appPlatforms: Platform[] = app.platforms ?? [];
const forcedPlatform = opt('platform');
if (forcedPlatform && !PLATFORMS.includes(forcedPlatform as Platform)) fail(`--platform must be one of: ${PLATFORMS.join(', ')}`);
if (forcedPlatform && !appPlatforms.includes(forcedPlatform as Platform))
  fail(`${app.name} is not set up for ${forcedPlatform}. Add "${forcedPlatform}" to "platforms" in apps/${slug}/app.json first.`);

// ── Look at each file ──
const MAX_UPLOAD = 300 * 1024 * 1024; // wrangler's upload limit
const BY_EXT: [RegExp, Platform[]][] = [
  [/\.(exe|msi|msix|msixbundle|appx|appxbundle|appinstaller)$/i, ['windows']],
  [/\.(dmg|pkg)$/i, ['macos']],
  [/\.ipa$/i, ['ios', 'ipados']],
  [/\.(apk|aab|xapk)$/i, ['android']],
  [/\.(deb|rpm|appimage|flatpak|snap)$/i, ['linux']],
];
const BY_NAME: [RegExp, Platform][] = [
  [/ipad/i, 'ipados'],
  [/(^|[^a-z])(ios|iphone)([^a-z]|$)/i, 'ios'],
  [/(mac|osx|darwin)/i, 'macos'],
  [/(^|[^a-z])(win|win32|win64|windows|setup)([^a-z]|$)/i, 'windows'],
  [/android/i, 'android'],
  [/linux/i, 'linux'],
];
const ARCH: [RegExp, string][] = [
  [/(arm64|aarch64)/i, 'arm64'],
  [/(x64|amd64|x86_64|x86-64|win64)/i, 'x64'],
  [/(^|[^a-z0-9])(x86|ia32|i386|win32)([^a-z0-9]|$)/i, 'x86'],
  [/universal/i, 'universal'],
];
const CONTENT_TYPE: [RegExp, string][] = [
  [/\.zip$/i, 'application/zip'],
  [/\.exe$/i, 'application/vnd.microsoft.portable-executable'],
  [/\.msi$/i, 'application/x-msi'],
  [/\.(msix|msixbundle|appx|appxbundle)$/i, 'application/msix'],
  [/\.dmg$/i, 'application/x-apple-diskimage'],
  [/\.apk$/i, 'application/vnd.android.package-archive'],
  [/\.7z$/i, 'application/x-7z-compressed'],
  [/\.(tar\.gz|tgz)$/i, 'application/gzip'],
  [/\.deb$/i, 'application/vnd.debian.binary-package'],
];

async function guessPlatform(name: string): Promise<Platform> {
  if (forcedPlatform) return forcedPlatform as Platform;
  let options: Platform[] = appPlatforms.filter((p) => p !== 'web');
  const byExt = BY_EXT.find(([re]) => re.test(name))?.[1];
  if (byExt) options = options.filter((p) => byExt.includes(p));
  const hinted = BY_NAME.filter(([re]) => re.test(name)).map(([, p]) => p).find((p) => options.includes(p));
  if (hinted) return hinted;
  if (options.length === 1) return options[0];
  const choices = options.length ? options : appPlatforms;
  if (!interactive) fail(`Can't tell which platform ${name} is for. Add --platform=<one of: ${choices.join(', ')}>`);
  console.log(dim(`  ${choices.map((p, i) => `${i + 1} ${PLATFORM_LABEL[p]}`).join('   ')}`));
  for (;;) {
    const a = (await ask(`Which platform is ${bold(name)} for?`)).toLowerCase();
    const n = Number(a);
    const pick = Number.isInteger(n) && n >= 1 && n <= choices.length ? choices[n - 1] : choices.find((p) => p === a);
    if (pick) return pick;
  }
}

function sha256(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(file)
      .on('data', (d) => hash.update(d))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject);
  });
}

interface Planned {
  local: string;
  name: string;
  key: string;
  url: string;
  size: number;
  sha256: string;
  platform: Platform;
  arch?: string;
  contentType: string;
}

console.log(`\n${bold(`${app.name} ${version}`)} ${dim(`· ${date}`)}\n`);
const planned: Planned[] = [];
for (const p of filePaths) {
  const local = path.resolve(p);
  if (!fs.existsSync(local) || !fs.statSync(local).isFile()) fail(`File not found: ${p}`);
  const name = path.basename(local);
  if (/[^A-Za-z0-9._()+-]/.test(name)) warn(`"${name}" has spaces or unusual characters. It works, but a plain name like ${name.replace(/[^A-Za-z0-9._()+-]+/g, '-')} makes a cleaner link.`);
  if (planned.some((f) => f.name === name)) fail(`Two files are called ${name}. Each file in a version needs its own name.`);
  const size = fs.statSync(local).size;
  if (size === 0) fail(`${name} is empty.`);
  step(`Reading ${name} (${formatSize(size)})…`);
  const platform = await guessPlatform(name);
  const arch = opt('arch') || ARCH.find(([re]) => re.test(name))?.[1];
  planned.push({
    local,
    name,
    key: `${slug}/${version}/${name}`,
    url: `${site.downloadsHost}/${slug}/${version}/${encodeURIComponent(name)}`,
    size,
    sha256: await sha256(local),
    platform,
    arch,
    contentType: CONTENT_TYPE.find(([re]) => re.test(name))?.[1] ?? 'application/octet-stream',
  });
}

console.log('');
for (const f of planned) {
  console.log(`  ${bold(f.name)}  ${PLATFORM_LABEL[f.platform]}${f.arch ? ` ${f.arch}` : ''} · ${formatSize(f.size)}`);
  console.log(dim(`    ${f.url}\n    sha256 ${f.sha256}`));
}
console.log('');

// ── Upload ──
const skipUpload = Boolean(options['skip-upload']);
const wrangler = (f: Planned) => [
  '--yes', 'wrangler@4', 'r2', 'object', 'put', `${site.r2Bucket}/${f.key}`,
  '--file', f.local,
  '--content-type', f.contentType,
  '--content-disposition', 'attachment',
  '--cache-control', 'public, max-age=31536000, immutable',
  '--remote',
];
if (dryRun) {
  console.log(bold('Dry run: nothing was uploaded or changed. These commands would run:'));
  if (!skipUpload) for (const f of planned) console.log(dim(`  npx ${wrangler(f).map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`));
  console.log(dim(`  then update apps/${slug}/app.json and CHANGELOG.md, test-build, git commit and git push`));
  closePrompts();
  process.exit(0);
}
if (!skipUpload) {
  const tooBig = planned.find((f) => f.size > MAX_UPLOAD);
  if (tooBig)
    fail(`${tooBig.name} is larger than 300 MB, which is too big for this upload tool.
  Upload it in the Cloudflare dashboard (R2 › ${site.r2Bucket}) into the folder ${slug}/${version}/,
  then run this command again with --skip-upload.`);
  for (const f of planned) {
    step(`Uploading ${f.name} to R2…`);
    const code = run('npx', wrangler(f));
    if (code !== 0)
      fail(`Upload of ${f.name} failed, so nothing was changed.
  If it says you are not logged in, run ${bold('npx wrangler login')} once, then try again.`);
    done(`Uploaded ${f.url}`);
  }
}

// ── app.json ──
const before = fs.readFileSync(path.join(appDir(slug), 'app.json'), 'utf8');
app.releases ??= [];
let release = app.releases.find((r: any) => r.version === version);
const notesEn = opt('notes');
const notesZh = opt('notes-zh');
const notes = notesEn ? (notesZh ? { en: notesEn, zh: notesZh } : notesEn) : undefined;
if (release) {
  step(`Version ${version} is already listed: updating its files.`);
  if (opt('date')) release.date = date;
  if (notes) release.notes = notes;
} else {
  release = { version, date, ...(notes ? { notes } : {}), files: [] };
  app.releases.unshift(release);
}
for (const f of planned) {
  const entry = {
    platform: f.platform,
    ...(f.arch ? { arch: f.arch } : {}),
    label: f.name,
    url: f.url,
    size: f.size,
    sha256: f.sha256,
  };
  const i = release.files.findIndex((x: any) => x.label === f.name || x.url === f.url);
  if (i >= 0) release.files[i] = { ...release.files[i], ...entry };
  else release.files.push(entry);
}
try {
  checkAppJson(slug, app);
} catch (e) {
  fail(`${(e as Error).message}\n  app.json was not changed.`);
}
writeAppJson(slug, app);
done(`apps/${slug}/app.json now lists ${version}`);

// ── CHANGELOG ──
const PLACEHOLDER = { en: '- Write what changed.', zh: '- 写下这次更新了什么。' };
const changelogs: string[] = [];
for (const lang of ['en', 'zh'] as const) {
  const file = path.join(appDir(slug), lang === 'en' ? 'CHANGELOG.md' : 'CHANGELOG.zh.md');
  if (lang === 'zh' && !fs.existsSync(file)) continue;
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const has = new RegExp(`^##\\s+v?${version.replace(/[.+]/g, '\\$&')}(\\s|$)`, 'm').test(text);
  if (!has) {
    const heading = `## ${version} — ${date}\n\n${PLACEHOLDER[lang]}\n`;
    const at = text.search(/^## /m);
    const next = at === -1 ? `${text.trimEnd()}${text.trim() ? '\n\n' : ''}${heading}` : `${text.slice(0, at)}${heading}\n${text.slice(at)}`;
    fs.writeFileSync(file, next);
  }
  changelogs.push(file);
}

if (!options['skip-changelog'] && interactive) {
  for (const file of changelogs) openInEditor(file);
  console.log(`\n${bold('Write what changed')} in ${changelogs.map((f) => cyan(path.relative(ROOT, f))).join(' and ')}, save, then come back here.`);
  await ask('Press Enter when done.');
}
for (const file of changelogs) {
  if (fs.readFileSync(file, 'utf8').includes(PLACEHOLDER.en) || fs.readFileSync(file, 'utf8').includes(PLACEHOLDER.zh)) {
    warn(`${path.relative(ROOT, file)} still says "${PLACEHOLDER.en.slice(2)}" under ${version}.`);
    if (interactive && !/^y/i.test(await ask('Publish anyway? y/N', 'N'))) {
      closePrompts();
      fail(`Stopped before committing. Edit the CHANGELOG, then run the same command again with --skip-upload.`);
    }
  }
}
closePrompts();

// ── Test build, commit, push ──
if (!options['skip-build']) {
  step('Test-building the site…');
  const build = process.platform === 'win32'
    ? spawnSync('npm run build', { encoding: 'utf8', shell: true })
    : spawnSync('npm', ['run', 'build'], { encoding: 'utf8' });
  if (build.status !== 0) {
    console.log(`${build.stdout ?? ''}${build.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n'));
    fs.writeFileSync(path.join(appDir(slug), 'app.json'), before);
    fail(`The site did not build, so nothing was committed and app.json was put back. Fix the error above, then run the same command again with --skip-upload.`);
  }
  done('Site builds');
}
if (options['skip-push']) {
  done(`Done. Not committed (--skip-push). Commit apps/${slug}/ yourself when ready.`);
  process.exit(0);
}
if (capture('git', ['rev-parse', '--is-inside-work-tree']) !== 'true') fail('This folder is not a git repository, so nothing was committed.');
run('git', ['add', '--', `apps/${slug}`]);
if (run('git', ['commit', '-m', `${app.name} ${version}`, '--', `apps/${slug}`]) !== 0) fail('git commit failed (see above).');
step('Pushing…');
if (run('git', ['push']) !== 0) fail(`The commit was made but git push failed. Run ${bold('git push')} again when you're online.`);
done(`${app.name} ${version} is published. The site updates in about a minute:`);
console.log(`  ${cyan(`${site.url}/apps/${slug}`)}\n`);

function openInEditor(file: string) {
  const editor = process.env.VISUAL || process.env.EDITOR;
  if (editor) {
    spawnSync(`${editor} "${file}"`, { stdio: 'inherit', shell: true });
    return;
  }
  const opener = process.platform === 'win32' ? ['notepad', [file]] : process.platform === 'darwin' ? ['open', ['-t', file]] : ['xdg-open', [file]];
  try {
    spawn(opener[0] as string, opener[1] as string[], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
  } catch {
    console.log(yellow(`  Open ${file} in your editor.`));
  }
}
