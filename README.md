# timking.org

The site where I share my apps with friends: one page per app with downloads, install steps,
changelog, screenshots and every older version. English and Simplified Chinese.

**To add an app or a version, read [HOW-TO.md](HOW-TO.md).** First-time hosting setup is in
[CLOUDFLARE-SETUP.md](CLOUDFLARE-SETUP.md). Adding apps is two commands:

```bash
npm run app:new <name>
npm run app:release <name> <version> <file...>
```

## How it fits together

| Part | Where |
|---|---|
| Apps (details, text, icon, screenshots) | `apps/<name>/` |
| Reusable install steps | `blocks/` |
| About page text | `content/about.md` |
| Site settings (address, contact) | `src/site.config.ts` |
| Pages, layout and styles | `src/` (Astro) |
| The two commands | `scripts/` |

- **Site:** static pages built with [Astro](https://astro.build), served by Cloudflare as a Worker
  with static files (settings in `wrangler.jsonc`). A push to `main` rebuilds and publishes it.
- **Downloads:** stored in the Cloudflare R2 bucket `timking-downloads`, served from
  `https://dl.timking.org/<app>/<version>/<file>`. All downloads come from there.
- **Feedback:** the Feedback form posts to `/api/feedback` (`worker/index.ts`), which pushes the
  message to Bark. The Bark key is a Cloudflare secret, `BARK_KEY`.
- **Checks:** every `app.json` is checked against `src/lib/schema.ts` when the site builds, so a
  mistake stops the build with a clear message instead of publishing a broken page.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the site on your computer at http://localhost:4321 |
| `npm run build` | Build the site into `dist/` (Cloudflare runs this) |
| `npm run preview` | Serve the built site from `dist/` |
| `npm run check` | Type-check the code |
| `npm run app:new` | Add an app (see HOW-TO.md) |
| `npm run app:release` | Publish a version (see HOW-TO.md) |
| `npm run app:mirror` | Move an app's downloads onto dl.timking.org (see HOW-TO.md) |
| `npm run app:import` | Add a version an app's own workflow published (DayDial; see HOW-TO.md) |
| `npm run schema` | Rebuild `app.schema.json` after changing `src/lib/schema.ts` |

Needs Node.js 22 or newer.

Fonts: Figtree, Anton and Mr Dafoe, all under the SIL Open Font License (see `public/fonts/`).
