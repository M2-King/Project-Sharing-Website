import type { APIRoute } from 'astro';
import { siteIconPng } from '../lib/og';

export const GET: APIRoute = async () => new Response(new Uint8Array(await siteIconPng(32)), { headers: { 'Content-Type': 'image/png' } });
