// /apps/<slug>/icon.png: the app icon at 512 × 512, at a fixed address (used by the iOS source).
import path from 'node:path';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import { getApps, type App } from '../../../lib/apps';

export function getStaticPaths() {
  return getApps({ includeHidden: true }).map((app) => ({ params: { slug: app.slug }, props: { app } }));
}

export const GET: APIRoute = async ({ props }) => {
  const app = (props as { app: App }).app;
  const png = await sharp(path.join(app.dir, app.icon)).resize(512, 512).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
