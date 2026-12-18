import type { APIRoute } from 'astro';
import { siteIconSvg } from '../lib/og';

export const GET: APIRoute = async () => new Response(await siteIconSvg(), { headers: { 'Content-Type': 'image/svg+xml' } });
