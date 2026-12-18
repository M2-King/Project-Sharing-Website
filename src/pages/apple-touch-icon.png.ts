import type { APIRoute } from 'astro';
import { siteIconPng } from '../lib/og';

// iOS rounds the corners itself, so this one is square.
export const GET: APIRoute = async () => new Response(new Uint8Array(await siteIconPng(180, false)), { headers: { 'Content-Type': 'image/png' } });
