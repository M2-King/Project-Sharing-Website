// The site's server side. Cloudflare serves every page and file straight from dist/; only
// /api/* runs this code (see "run_worker_first" in wrangler.jsonc).
//
// POST /api/feedback: the "Send feedback" form. Checks the message, then pushes it to Bark
// (https://bark.day.app) on Tim's iPhone. The Bark key is a Cloudflare secret named BARK_KEY,
// never part of the website's code.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Bark device key(s): the part after https://api.day.app/ in the Bark app. Secret.
   *  Several devices (e.g. iPhone and iPad): separate the keys with commas. */
  BARK_KEY?: string;
  /** Only for a self-hosted Bark server. Default: https://api.day.app */
  BARK_SERVER?: string;
  /** Cloudflare rate limiter: a few messages per minute per visitor. */
  FEEDBACK_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** When this version was deployed (shown on /api/status). */
  CF_VERSION_METADATA?: { id: string; tag?: string; timestamp?: string };
}

/** GET /api/status: is feedback set up? Shows variable NAMES and a device count, never key values. */
function status(env: Env): Response {
  const devices = barkKeys(env.BARK_KEY).length;
  return json(200, {
    feedback: devices ? `on (${devices} device${devices > 1 ? 's' : ''})` : 'off: no BARK_KEY found',
    variables: Object.keys(env).filter((k) => !['ASSETS', 'FEEDBACK_LIMIT', 'CF_VERSION_METADATA'].includes(k)),
    deployed: env.CF_VERSION_METADATA?.timestamp ?? 'unknown',
  });
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** Read the Bark key(s). Accepts "key", "key1,key2", "iPhone: key1, iPad: key2" (labels are ignored)
 *  and full Bark URLs such as https://api.day.app/key/. One entry per comma, semicolon or line. */
function barkKeys(value = ''): string[] {
  return value
    .split(/[,;，；\n]+/)
    .map((entry) => {
      const url = entry.match(/\/\/[^/\s]+\/([A-Za-z0-9_-]+)/);
      if (url) return url[1];
      return entry.split(/[:：\s]+/).filter(Boolean).pop() ?? '';
    })
    .filter((key) => /^[A-Za-z0-9_-]{8,}$/.test(key));
}

async function feedback(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method' });

  // Only the site's own pages may send (stops other websites posting through visitors' browsers).
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { error: 'origin' });
  if (Number(request.headers.get('Content-Length') || 0) > 16_000) return json(413, { error: 'size' });

  let data: Record<string, unknown>;
  try {
    data = (await request.json()) as Record<string, unknown>;
  } catch {
    return json(400, { error: 'json' });
  }

  const message = clip(data.message, 2000);
  const contact = clip(data.contact, 200);
  const app = clip(data.app, 80);
  const page = clip(data.page, 300);
  const lang = clip(data.lang, 10);

  // Bots: they fill the hidden field, or send within moments of loading. Pretend it worked.
  if (clip(data.website, 200) || Number(data.t) < 2500) return json(200, { ok: true });
  if (message.length < 2) return json(400, { error: 'short' });

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (env.FEEDBACK_LIMIT) {
    const { success } = await env.FEEDBACK_LIMIT.limit({ key: ip });
    if (!success) return json(429, { error: 'rate' });
  }
  const keys = barkKeys(env.BARK_KEY);
  if (!keys.length) return json(503, { error: 'off' });

  const zh = lang.startsWith('zh');
  const lines = [message];
  if (contact) lines.push('', `${zh ? '联系：' : 'Contact: '}${contact}`);
  if (page) lines.push(`${zh ? '页面：' : 'Page: '}${page}`);
  const server = (env.BARK_SERVER || 'https://api.day.app').replace(/\/+$/, '');
  const origin_ = new URL(request.url).origin;

  const payload = {
    title: `${zh ? '反馈' : 'Feedback'} · ${app || 'timking.org'}`,
    body: lines.join('\n'),
    group: 'timking.org',
    icon: `${origin_}/apple-touch-icon.png`,
    ...(page.startsWith(origin_) ? { url: page } : {}),
  };
  // One push per device, all at once. It counts as sent if at least one device got it.
  const results = await Promise.allSettled(
    keys.map((key) =>
      fetch(`${server}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ device_key: key, ...payload }),
      }),
    ),
  );
  if (!results.some((r) => r.status === 'fulfilled' && r.value.ok)) return json(502, { error: 'bark' });
  return json(200, { ok: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/feedback') return feedback(request, env);
    if (pathname === '/api/status') return status(env);
    if (pathname.startsWith('/api/')) return json(404, { error: 'not found' });
    return env.ASSETS.fetch(request);
  },
};
