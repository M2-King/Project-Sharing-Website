// /og/<slug>.png: share image for each app, made at build time.
import type { APIRoute } from 'astro';
import { getApps, type App } from '../../lib/apps';
import { appOgImage } from '../../lib/og';

export function getStaticPaths() {
  return getApps({ includeHidden: true }).map((app) => ({ params: { slug: app.slug }, props: { app } }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await appOgImage((props as { app: App }).app)), { headers: { 'Content-Type': 'image/png' } });
