# Sample App

This is a **template app**. It exists so you can see every part of an app page with real-looking content,
and copy the pieces you need. Nothing here is a real download.

## What an app folder holds

| File | What it is for |
|---|---|
| `app.json` | Name, tagline, platforms, status and every release with its files |
| `icon.png` | 1024 × 1024 app icon. The site rounds the corners for you |
| `README.md` | This overview. Add `README.zh.md` for Chinese |
| `INSTALL.md` | Install steps, one `## Platform` section per platform |
| `CHANGELOG.md` | One `## 1.2.0 — 2026-10-03` section per version |
| `screenshots/` | PNG or JPG files, shown in file-name order |

## Your app's look

Every app gets its own colours and background automatically: the colours come from `icon.png`, the
background is picked from the folder name. To choose them yourself, add to `app.json` (all optional):

```json
"accent": "#FF7A59",
"theme": { "accent2": "#FFC857", "mood": "waves", "title": "script" }
```

`mood` is one of `glow`, `grid`, `waves`, `stars`, `rings`; `title` is one of `condensed`, `script`,
`heavy`. The page `/themes` on the site shows all of them.

## Writing tips

- Keep the first paragraph short: it is what people read first.
- Use **bold** for things people click, like **Install** or **Run anyway**.
- Code and commands get a copy button:

```powershell
Get-FileHash .\SampleSetup-2.0.0-beta.2-x64.exe -Algorithm SHA256
```

> Screenshots look best at the same size within one app, for example all 2560 × 1600 for desktop and
> 1179 × 2556 for iPhone.
