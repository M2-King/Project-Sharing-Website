// Shared by app:release and app:mirror: file types, checksums, uploads to R2, test build, commit and push.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { site } from '../../src/site.config';
import { bold, capture, done, fail, run, step } from './common';

/** wrangler's upload limit */
export const MAX_UPLOAD = 300 * 1024 * 1024;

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
export const contentTypeFor = (name: string) => CONTENT_TYPE.find(([re]) => re.test(name))?.[1] ?? 'application/octet-stream';

/** Where a file lives on the downloads site: https://dl.timking.org/<slug>/<version>/<name> */
export const downloadKey = (slug: string, version: string, name: string) => `${slug}/${version}/${name}`;
export const downloadUrl = (slug: string, version: string, name: string) =>
  `${site.downloadsHost}/${slug}/${version}/${encodeURIComponent(name)}`;

export function sha256(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(file)
      .on('data', (d) => hash.update(d))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject);
  });
}

/** Arguments for `npx …` that upload one file to the R2 bucket. `local` writes to wrangler's local test storage. */
export function wranglerPutArgs(key: string, file: string, name: string, local = false) {
  return [
    '--yes', 'wrangler@4', 'r2', 'object', 'put', `${site.r2Bucket}/${key}`,
    '--file', file,
    '--content-type', contentTypeFor(name),
    '--content-disposition', 'attachment',
    '--cache-control', 'public, max-age=31536000, immutable',
    local ? '--local' : '--remote',
  ];
}

/** Upload one file; true when it worked. */
export function uploadToR2(key: string, file: string, name: string, local = false): boolean {
  return run('npx', wranglerPutArgs(key, file, name, local)) === 0;
}

/** Build the site quietly; on failure show the end of the log and return false. */
export function testBuild(): boolean {
  step('Test-building the site…');
  const build = process.platform === 'win32'
    ? spawnSync('npm run build', { encoding: 'utf8', shell: true })
    : spawnSync('npm', ['run', 'build'], { encoding: 'utf8' });
  if (build.status !== 0) {
    console.log(`${build.stdout ?? ''}${build.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n'));
    return false;
  }
  done('Site builds');
  return true;
}

/** Commit the given paths and push. Stops with a clear message if either fails. */
export function commitAndPush(paths: string[], message: string) {
  if (capture('git', ['rev-parse', '--is-inside-work-tree']) !== 'true') fail('This folder is not a git repository, so nothing was committed.');
  run('git', ['add', '--', ...paths]);
  if (run('git', ['commit', '-m', message, '--', ...paths]) !== 0) fail('git commit failed (see above).');
  step('Pushing…');
  if (run('git', ['push']) !== 0) fail(`The commit was made but git push failed. Run ${bold('git push')} again when you're online.`);
}
