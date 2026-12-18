// /apps/<slug>/source.json: an AltStore / SideStore source for iPhone/iPad apps (those with "ios" in
// app.json). Signing tools that support sources read it to offer new versions. Made from app.json at
// build time, so it always lists the same files as the app page.
import type { APIRoute } from 'astro';
import { getApps, type App } from '../../../lib/apps';
import { pick } from '../../../lib/i18n';
import { site } from '../../../site.config';

const isIpa = (f: App['releases'][number]['files'][number]) => (f.platform === 'ios' || f.platform === 'ipados') && f.kind === 'download';

export function getStaticPaths() {
  return getApps({ includeHidden: true })
    .filter((app) => app.ios && app.releases.some((r) => r.files.some(isIpa)))
    .map((app) => ({ params: { slug: app.slug }, props: { app } }));
}

export const GET: APIRoute = ({ props }) => {
  const app = (props as { app: App }).app;
  const ios = app.ios!;
  const page = `${site.url}/apps/${app.slug}`;
  const icon = `${page}/icon.png`;
  const versions = app.releases.flatMap((r) => {
    const f = r.files.find(isIpa);
    if (!f) return [];
    return [
      {
        version: r.version,
        date: r.date,
        localizedDescription: pick(r.notes, 'zh'),
        downloadURL: f.url,
        size: f.size,
        ...(ios.minVersion ? { minOSVersion: ios.minVersion } : {}),
      },
    ];
  });
  const latest = versions[0];
  const source = {
    name: `${app.name} · ${new URL(site.url).host}`,
    identifier: `${new URL(site.url).host.split('.').reverse().join('.')}.${app.slug}`,
    subtitle: pick(app.tagline, 'zh'),
    sourceURL: `${page}/source.json`,
    iconURL: icon,
    website: page,
    apps: [
      {
        name: app.name,
        bundleIdentifier: ios.bundleId,
        developerName: site.owner,
        subtitle: pick(app.tagline, 'zh'),
        localizedDescription: pick(app.description ?? app.tagline, 'zh'),
        iconURL: icon,
        tintColor: (app.accent ?? '#7C5CFF').replace('#', ''),
        versions,
        // Older signing tools read the newest version from these fields instead of "versions".
        version: latest.version,
        versionDate: latest.date,
        versionDescription: latest.localizedDescription,
        downloadURL: latest.downloadURL,
        size: latest.size,
        appPermissions: { entitlements: [], privacy: {} },
      },
    ],
    news: [],
  };
  return new Response(JSON.stringify(source, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
