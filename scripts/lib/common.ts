// Small helpers shared by the app:new and app:release commands.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync, type SpawnSyncOptions } from 'node:child_process';
import { appSchema, formatIssues } from '../../src/lib/schema';

export const ROOT = process.cwd();
export const APPS_DIR = path.join(ROOT, 'apps');
export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const VERSION_RE = /^\d+\.\d+(\.\d+)?([-+][0-9A-Za-z.-]+)?$/;

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: number) => (s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
export const bold = paint(1);
export const dim = paint(2);
export const green = paint(32);
export const yellow = paint(33);
export const red = paint(31);
export const cyan = paint(36);

export function step(msg: string) {
  console.log(`${cyan('›')} ${msg}`);
}
export function done(msg: string) {
  console.log(`${green('✓')} ${msg}`);
}
export function warn(msg: string) {
  console.log(`${yellow('!')} ${msg}`);
}
/** Print a clear error and stop. */
export function fail(msg: string): never {
  console.error(`\n${red('✗')} ${msg}\n`);
  process.exit(1);
}

/** Options that take a value (all others are on/off flags). */
const VALUE_OPTIONS = new Set(['name', 'tagline', 'tagline-zh', 'platforms', 'platform', 'arch', 'accent', 'date', 'notes', 'notes-zh']);
const FLAG_OPTIONS = ['dry-run', 'skip-upload', 'skip-changelog', 'skip-build', 'skip-push', 'help'];

/**
 * Read `--name=value`, `--name value` and `--flag` options; everything else is positional.
 * `npm run x --flag` hands options to npm instead of the script, as npm_config_* variables,
 * so those are read back too.
 */
export function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const options: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [key, inline] = a.slice(2).split(/=(.*)/s, 2);
      if (inline !== undefined) options[key] = inline;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') && VALUE_OPTIONS.has(key)) options[key] = argv[++i];
      else options[key] = true;
    } else {
      positional.push(a);
    }
  }
  if (process.env.npm_lifecycle_event) {
    for (const key of [...VALUE_OPTIONS, ...FLAG_OPTIONS]) {
      const v = process.env[`npm_config_${key.replace(/-/g, '_')}`];
      if (v === undefined || key in options) continue;
      if (VALUE_OPTIONS.has(key)) {
        // npm took "--key" as a switch and left its value among the other words.
        if (v === 'true' || v === '') fail(`Write --${key}=<value> with an "=", for example --${key}=${key === 'platform' ? 'windows' : '...'}`);
        options[key] = v;
      } else if (v === 'true') {
        options[key] = true;
      }
    }
  }
  return { positional, options };
}

export const interactive = Boolean(process.stdin.isTTY);
let rl: readline.Interface | null = null;
/** Ask a question in the terminal. Returns the default when there is no terminal. */
export async function ask(question: string, fallback = ''): Promise<string> {
  if (!interactive) return fallback;
  rl ??= readline.createInterface({ input: process.stdin, output: process.stdout });
  const hint = fallback ? dim(` (${fallback})`) : '';
  const answer = (await rl.question(`${bold('?')} ${question}${hint} `)).trim();
  return answer || fallback;
}
export function closePrompts() {
  rl?.close();
  rl = null;
}

/** Today's date on this computer, as YYYY-MM-DD. */
export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function appDir(slug: string) {
  return path.join(APPS_DIR, slug);
}

export function readAppJson(slug: string): Record<string, any> {
  const file = path.join(appDir(slug), 'app.json');
  if (!fs.existsSync(file)) fail(`apps/${slug}/app.json was not found. Create the app first: npm run app:new ${slug}`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    fail(`apps/${slug}/app.json is not valid JSON: ${(e as Error).message}`);
  }
}

/** Throws with readable lines if the data does not match the app.json rules. */
export function checkAppJson(slug: string, data: unknown) {
  const parsed = appSchema.safeParse(data);
  if (!parsed.success) throw new Error(formatIssues(`apps/${slug}/app.json`, parsed.error));
}

export function writeAppJson(slug: string, data: unknown) {
  fs.writeFileSync(path.join(appDir(slug), 'app.json'), JSON.stringify(data, null, 2) + '\n');
}

/** Run a program and wait. On Windows, npm/npx/git need a shell. */
export function run(cmd: string, args: string[], opts: SpawnSyncOptions = {}) {
  const win = process.platform === 'win32';
  const quote = (a: string) => (/[\s"&|<>^()%!]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
  const result = win
    ? spawnSync([cmd, ...args].map(quote).join(' '), { stdio: 'inherit', shell: true, ...opts })
    : spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  return result.status ?? 1;
}

/** Output of a program, or null if it failed. */
export function capture(cmd: string, args: string[]): string | null {
  const win = process.platform === 'win32';
  const r = win
    ? spawnSync([cmd, ...args].join(' '), { encoding: 'utf8', shell: true })
    : spawnSync(cmd, args, { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}
