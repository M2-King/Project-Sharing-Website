// npm run app:mirror -- <slug>
// Moves an app's downloads onto dl.timking.org: every file that is still hosted somewhere else
// (for example on GitHub) is downloaded, checked against its SHA-256, uploaded to R2, and its link
// in app.json is changed to dl.timking.org. Then the site is test-built, committed and pushed.
// Safe to run again: files already on dl.timking.org are skipped, and progress is saved after each file.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { formatSize } from '../src/lib/i18n';
import { site } from '../src/site.config';
import { bold, checkAppJson, cyan, dim, done, fail, parseArgs, readAppJson, step, writeAppJson } from './lib/common';
import { commitAndPush, downloadKey, downloadUrl, MAX_UPLOAD, sha256, testBuild, uploadToR2 } from './lib/publish';

const HELP = `
${bold('npm run app:mirror -- <slug>')}

Copies every download of an app that is not yet on ${site.downloadsHost} to it, checks each
file's SHA-256, updates the links in apps/<slug>/app.json, then commits and pushes.

Options:
  --dry-run      list what would be copied, change nothing
  --skip-push    change app.json but don't commit or push
`;

const { positional, options } = parseArgs(process.argv.slice(2));
const slug = positional[0];
if (!slug || options.help) {
  console.log(HELP);
  process.exit(slug ? 0 : 1);
}
const local = Boolean(options['local']); // for testing: upload to wrangler's local storage instead of Cloudflare

const app = readAppJson(slug);
const host = `${site.downloadsHost}/`;
type Job = { release: any; file: any; name: string };
const jobs: Job[] = [];
for (const release of app.releases ?? []) {
  for (const file of release.files ?? []) {
    if ((file.kind ?? 'download') !== 'download' || String(file.url).startsWith(host)) continue;
    const name = decodeURIComponent(new URL(file.url).pathname.split('/').pop() || file.label);
    jobs.push({ release, file, name });
  }
}

console.log(`\n${bold(app.name)} ${dim(`· apps/${slug}`)}\n`);
if (!jobs.length) {
  done(`All downloads are already on ${site.downloadsHost}. Nothing to do.`);
  process.exit(0);
}
const total = jobs.reduce((n, j) => n + (j.file.size ?? 0), 0);
console.log(`${jobs.length} file(s) to copy to ${site.downloadsHost} (${formatSize(total)}):`);
for (const j of jobs) console.log(dim(`  ${j.release.version}  ${j.name}  ${formatSize(j.file.size)}`));
console.log('');
if (options['dry-run']) {
  console.log(bold('Dry run: nothing was downloaded, uploaded or changed.'));
  process.exit(0);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'timking-mirror-'));
const cleanup = () => fs.rmSync(tmp, { recursive: true, force: true });
process.on('exit', cleanup);

let n = 0;
for (const { release, file, name } of jobs) {
  n++;
  const tag = `[${n}/${jobs.length}]`;
  const localFile = path.join(tmp, name);
  if (file.size > MAX_UPLOAD) fail(`${name} is larger than 300 MB, too big for this upload tool. Upload it in the Cloudflare dashboard instead.`);

  step(`${tag} Downloading ${name} (${formatSize(file.size)})…`);
  let res: Response;
  try {
    res = await fetch(file.url, { redirect: 'follow' });
  } catch (e) {
    fail(`Couldn't download ${file.url}: ${(e as Error).message}\n  Check your internet connection and run the same command again; finished files are kept.`);
  }
  if (!res.ok || !res.body) fail(`Couldn't download ${file.url} (HTTP ${res.status}). Run the same command again later; finished files are kept.`);
  await pipeline(Readable.fromWeb(res.body as any), fs.createWriteStream(localFile));

  const size = fs.statSync(localFile).size;
  const hash = await sha256(localFile);
  if ((file.size && size !== file.size) || (file.sha256 && hash !== file.sha256))
    fail(`${name} doesn't match the size or SHA-256 recorded in app.json, so it was not uploaded.
  Recorded: ${file.size} bytes, ${file.sha256}
  Downloaded: ${size} bytes, ${hash}`);

  step(`${tag} Uploading to ${site.downloadsHost}…`);
  if (!uploadToR2(downloadKey(slug, release.version, name), localFile, name, local))
    fail(`Upload of ${name} failed. If it says you are not logged in, run ${bold('npx wrangler login')} once, then run the same command again (finished files are kept).`);
  fs.rmSync(localFile, { force: true });

  file.url = downloadUrl(slug, release.version, name);
  file.size = size;
  file.sha256 = hash;
  writeAppJson(slug, app); // save progress after every file
  done(`${tag} ${file.url}`);
}

try {
  checkAppJson(slug, app);
} catch (e) {
  fail((e as Error).message);
}
console.log('');
done(`All ${jobs.length} file(s) are on ${site.downloadsHost}.`);

if (!testBuild()) fail('The site did not build, so nothing was committed. Fix the error above, then run the same command again.');
if (options['skip-push']) {
  done(`Not committed (--skip-push). Commit apps/${slug}/ yourself when ready.`);
  process.exit(0);
}
commitAndPush([`apps/${slug}`], `${app.name}: downloads moved to ${new URL(site.downloadsHost).host}`);
done(`Done. The site updates in about a minute: ${cyan(`${site.url}/apps/${slug}`)}`);
