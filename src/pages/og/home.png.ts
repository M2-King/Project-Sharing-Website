import type { APIRoute } from 'astro';
import { homeOgImage } from '../../lib/og';

export const GET: APIRoute = async () => new Response(new Uint8Array(await homeOgImage()), { headers: { 'Content-Type': 'image/png' } });
