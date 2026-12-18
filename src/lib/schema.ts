// The shape of apps/<slug>/app.json. Used by the site build and by the scripts,
// so a wrong field fails early with a clear message.
import { z } from 'zod';

export const PLATFORMS = ['windows', 'macos', 'ios', 'ipados', 'android', 'web', 'linux'] as const;
/** Background motif behind an app's header. Picked automatically from the app's name when not set. */
export const MOODS = ['glow', 'grid', 'waves', 'stars', 'rings'] as const;
/** How the app's name is set in big headings. */
export const TITLE_STYLES = ['condensed', 'script', 'heavy'] as const;
export const STATUSES = ['stable', 'beta', 'experimental'] as const;

const localized = z.union([
  z.string().min(1),
  z.object({ en: z.string().min(1), zh: z.string().min(1).optional() }).strict(),
]);

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'use the form YYYY-MM-DD, e.g. 2026-12-17');

const file = z
  .object({
    platform: z.enum(PLATFORMS),
    arch: z.string().min(1).optional(),
    label: z.string().min(1),
    url: z.url('must be a full URL, e.g. https://dl.timking.org/<slug>/<version>/<file>'),
    kind: z.enum(['download', 'link']).default('download'),
    size: z.number().int().positive().optional(),
    sha256: z
      .string()
      .regex(/^[a-f0-9]{64}$/, 'must be 64 lowercase hex characters (the SHA-256 of the file)')
      .optional(),
  })
  .strict()
  .superRefine((f, ctx) => {
    if (f.kind === 'download') {
      if (f.size === undefined)
        ctx.addIssue({ code: 'custom', path: ['size'], message: 'a download needs its size in bytes' });
      if (f.sha256 === undefined)
        ctx.addIssue({ code: 'custom', path: ['sha256'], message: 'a download needs its SHA-256' });
    }
  });

const release = z
  .object({
    version: z.string().regex(/^\d+\.\d+(\.\d+)?([-+][0-9A-Za-z.-]+)?$/, 'use a version like 1.6.1 or 2.0.0-beta.1'),
    date: isoDate,
    notes: localized.optional(),
    files: z.array(file).min(1, 'a release needs at least one file'),
  })
  .strict();

const screenshot = z
  .object({ file: z.string().min(1), caption: localized.optional() })
  .strict();

export const appSchema = z
  .object({
    $schema: z.string().optional(),
    name: z.string().min(1),
    tagline: localized,
    description: localized.optional(),
    /** Short system requirement shown in the spec bar, e.g. "Windows 10 / 11, 64-bit". */
    requires: localized.optional(),
    icon: z.string().default('icon.png'),
    /** Main colour of the app's pages. Leave out to take it from the icon. */
    accent: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'use a hex color like #1673D6')
      .optional(),
    /** Optional look-and-feel tweaks. Everything has an automatic default. */
    theme: z
      .object({
        accent2: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/, 'use a hex color like #7C4DFF')
          .optional(),
        mood: z.enum(MOODS).optional(),
        title: z.enum(TITLE_STYLES).optional(),
      })
      .strict()
      .default({}),
    /** For iPhone/iPad apps installed with a signing tool: the site then publishes an AltStore / SideStore
     *  source at /apps/<slug>/source.json, so the tool can offer updates. */
    ios: z
      .object({
        bundleId: z.string().regex(/^[A-Za-z0-9.-]+$/, 'use the app\'s bundle identifier, e.g. com.example.app'),
        minVersion: z.string().regex(/^\d+(\.\d+)*$/, 'use a version like 17.0').optional(),
      })
      .strict()
      .optional(),
    platforms: z.array(z.enum(PLATFORMS)).min(1),
    status: z.enum(STATUSES),
    order: z.number().int().default(100),
    template: z.boolean().default(false),
    hidden: z.boolean().default(false),
    links: z
      .array(z.object({ label: z.string().min(1), url: z.url() }).strict())
      .default([]),
    screenshots: z.array(screenshot).optional(),
    /** Empty for a new app: it stays off the site until its first `npm run app:release`. */
    releases: z.array(release).default([]),
  })
  .strict();

export type AppJson = z.output<typeof appSchema>;
export type Release = AppJson['releases'][number];
export type ReleaseFile = Release['files'][number];
export type Platform = (typeof PLATFORMS)[number];
export type Status = (typeof STATUSES)[number];
export type Localized = z.output<typeof localized>;
export type Mood = (typeof MOODS)[number];
export type TitleStyle = (typeof TITLE_STYLES)[number];

/** Turn zod issues into lines a person can act on. */
export function formatIssues(where: string, error: z.ZodError): string {
  const lines = error.issues.map((i) => {
    const path = i.path.length ? i.path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('').replace(/^\./, '') : '(top level)';
    return `  • ${path}: ${i.message}`;
  });
  return `${where} is not valid:\n${lines.join('\n')}`;
}
