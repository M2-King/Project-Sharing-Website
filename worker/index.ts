// The site's server side. Cloudflare serves every page and file straight from dist/; only
// /api/* runs this code (see "run_worker_first" in wrangler.jsonc).
//
// POST /api/feedback       the "Send feedback" form: checks the message, then pushes it with Bark
//                          (https://bark.day.app) to Tim's devices.
// GET  /api/status         is feedback set up? Variable names and a device count, never key values.
// GET  /api/status?test=1  also sends a test notification and shows Bark's answer for each device.
//
// The Bark key is a Cloudflare secret named BARK_KEY (set with `npx wrangler secret put BARK_KEY`),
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

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** Read the Bark key(s). Accepts "key", "key1,key2", "iPhone: key1, iPad: key2" (labels are ignored)
 *  and full Bark addresses such as https://api.day.app/key/… — then that address's server is used,
 *  so devices on different Bark servers work. One entry per comma, semicolon or line. */
function barkDevices(value = ''): { key: string; server?: string }[] {
  return value
    .split(/[,;，；\n]+/)
    .map((entry) => {
      const url = entry.match(/(https?:\/\/[^/\s'"]+)\/([A-Za-z0-9_-]+)/);
      if (url) return { key: url[2], server: url[1] };
      return { key: entry.split(/[:：\s]+/).filter(Boolean).pop() ?? '' };
    })
    .filter((d) => /^[A-Za-z0-9_-]{8,}$/.test(d.key));
}
const barkKeys = (value = '') => barkDevices(value).map((d) => d.key);

interface PushResult {
  device: number;
  delivered: boolean;
  /** Which Bark server was used for this device. */
  server: string;
  /** Bark's own answer, e.g. "success" or why it refused. */
  bark: string;
}

/** Send one notification to every device. Bark answers {"code":200,"message":"success"} when it worked. */
async function pushAll(env: Env, payload: Record<string, unknown>): Promise<PushResult[]> {
  const fallback = (env.BARK_SERVER || 'https://api.day.app').replace(/\/+$/, '');
  return Promise.all(
    barkDevices(env.BARK_KEY).map(async ({ key, server = fallback }, i): Promise<PushResult> => {
      const device = i + 1;
      try {
        const res = await fetch(`${server}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({ device_key: key, ...payload }),
        });
        const text = await res.text();
        let code = res.status;
        let message = text.slice(0, 200);
        try {
          const body = JSON.parse(text) as { code?: number; message?: string };
          code = body.code ?? code;
          message = body.message ?? message;
        } catch {
          // not JSON: keep the raw text
        }
        // Bark repeats the key or token in its error messages: never pass that on.
        message = message.split(key).join('•••').replace(/\[[^\]]*\]/g, '[•••]').replace(/[A-Za-z0-9]{20,}/g, '•••');
        const delivered = res.ok && code === 200;
        // Shown in Cloudflare › Worker › Observability › Logs. Never logs the key.
        console.log(`Bark device ${device}: HTTP ${res.status}, code ${code}, ${message}`);
        return { device, delivered, server: new URL(server).host, bark: `HTTP ${res.status}: ${message}` };
      } catch (e) {
        console.log(`Bark device ${device}: request failed, ${(e as Error).message}`);
        return { device, delivered: false, server: new URL(server).host, bark: `request failed: ${(e as Error).message}` };
      }
    }),
  );
}

async function limited(request: Request, env: Env, scope: string): Promise<boolean> {
  if (!env.FEEDBACK_LIMIT) return false;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const { success } = await env.FEEDBACK_LIMIT.limit({ key: `${scope}:${ip}` });
  return !success;
}

async function status(request: Request, env: Env): Promise<Response> {
  const keys = barkKeys(env.BARK_KEY);
  const devices = keys.length;
  const body: Record<string, unknown> = {
    feedback: devices ? `on (${devices} device${devices > 1 ? 's' : ''})` : 'off: no BARK_KEY found',
    // A 64-character hex code is the Bark app's "Device Token", not the key Bark's server needs.
    ...(keys.some((k) => /^[0-9a-f]{64}$/i.test(k))
      ? { hint: 'BARK_KEY looks like a Device Token (64 characters). Use the Key instead: the part after https://api.day.app/ in the Bark app (about 20 letters and digits).' }
      : {}),
    variables: Object.keys(env).filter((k) => !['ASSETS', 'FEEDBACK_LIMIT', 'CF_VERSION_METADATA'].includes(k)),
    deployed: env.CF_VERSION_METADATA?.timestamp ?? 'unknown',
  };
  if (new URL(request.url).searchParams.has('test') && devices) {
    if (await limited(request, env, 'test')) return json(429, { ...body, test: 'too many tests, wait a minute' });
    body.test = await pushAll(env, {
      title: 'timking.org',
      body: '测试通知：如果你看到这条，反馈推送正常。',
      group: 'timking.org',
    });
  }
  return json(200, body);
}

async function feedback(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'method' });

  // Only the site's own pages may send (stops other websites posting through visitors' browsers).
  const origin = request.headers.get('Origin');
  const self = new URL(request.url).origin;
  if (origin && origin !== self) return json(403, { error: 'origin' });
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

  // Bots fill the hidden field, or send faster than a person can type. Pretend it worked.
  if (clip(data.hp, 200) || Number(data.t) < 800) {
    console.log('Feedback dropped as a bot (hidden field filled or sent too fast)');
    return json(200, { ok: true });
  }
  if (message.length < 2) return json(400, { error: 'short' });
  if (await limited(request, env, 'feedback')) return json(429, { error: 'rate' });
  if (!barkKeys(env.BARK_KEY).length) return json(503, { error: 'off' });

  const zh = lang.startsWith('zh');
  const lines = [message];
  if (contact) lines.push('', `${zh ? '联系：' : 'Contact: '}${contact}`);
  if (page) lines.push(`${zh ? '页面：' : 'Page: '}${page}`);

  const results = await pushAll(env, {
    title: `${zh ? '反馈' : 'Feedback'} · ${app || 'timking.org'}`,
    body: lines.join('\n'),
    group: 'timking.org',
    icon: `${self}/apple-touch-icon.png`,
    ...(page.startsWith(self) ? { url: page } : {}),
  });
  // Counts as sent if at least one device got it.
  if (!results.some((r) => r.delivered)) return json(502, { error: 'bark', results });
  return json(200, { ok: true, delivered: results.filter((r) => r.delivered).length });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/feedback') return feedback(request, env);
    if (pathname === '/api/status') return status(request, env);
    if (pathname.startsWith('/api/')) return json(404, { error: 'not found' });
    return env.ASSETS.fetch(request);
  },
};
