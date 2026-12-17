import type { App } from './apps';
import { formatSize, PLATFORM_LABEL, t, type Lang } from './i18n';
import type { Release, ReleaseFile } from './schema';

/** The file the big button offers before the visitor's OS is known: the first platform listed in app.json. */
export function defaultFile(app: App, release: Release = app.latest): ReleaseFile {
  for (const p of app.platforms) {
    const f = release.files.find((x) => x.platform === p);
    if (f) return f;
  }
  return release.files[0];
}

export function fileTitle(f: ReleaseFile, lang: Lang): string {
  const s = t[lang];
  if (f.kind === 'link') return f.platform === 'web' ? s.openWebApp : `${s.open} — ${PLATFORM_LABEL[f.platform]}`;
  return lang === 'zh' ? `下载 ${PLATFORM_LABEL[f.platform]} 版` : `${s.downloadFor} ${PLATFORM_LABEL[f.platform]}`;
}

export function fileSub(f: ReleaseFile): string {
  if (f.kind === 'link') return new URL(f.url).host;
  return [f.label, f.arch, formatSize(f.size)].filter(Boolean).join(' · ');
}

/** Data for the client script that picks the right file for the visitor's device. */
export function downloadData(app: App, lang: Lang) {
  return app.latest.files.map((f) => ({
    platform: f.platform,
    arch: f.arch ?? '',
    url: f.url,
    title: fileTitle(f, lang),
    sub: fileSub(f),
    kind: f.kind,
  }));
}
