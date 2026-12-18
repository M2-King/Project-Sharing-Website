# How to use timking.org

Everything here is done with two commands. You never need to edit HTML.

- `npm run app:new <name>`: add a new app
- `npm run app:release <name> <version> <file>`: publish a version of an app

When you push to GitHub (the release command does this for you), Cloudflare rebuilds the site.
It is live about one minute later.

---

## 1. One-time setup on your computer

1. Install **Node.js 22** or newer (the LTS version from nodejs.org) and **Git**.
2. Get the site's files and install what it needs:

   ```bash
   git clone --branch main https://github.com/M2-King/Project-Sharing-Website.git
   cd Project-Sharing-Website
   npm ci
   ```

   (`npm ci` installs exactly the versions the project was tested with. Run it again after a
   `git pull` if `package.json` changed.)

3. Log in to Cloudflare once, so the release command can upload files:

   ```bash
   npx wrangler login
   ```

   A browser window opens. Click **Allow**.

On Windows, if PowerShell says **running scripts is disabled on this system**, run this once, then
try again:

```bash
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Work on the `main` branch. A push to `main` is what updates the live site.

## 2. See the site on your computer

```bash
npm run dev
```

Open http://localhost:4321. The page reloads when you save a file. Press `Ctrl + C` to stop.

---

## 3. Add a new app

```bash
npm run app:new photo-tidy
```

`photo-tidy` becomes the web address: `timking.org/apps/photo-tidy`. Use lowercase letters, digits
and dashes only.

It asks for:

- the app's **name** (for example "Photo Tidy")
- **one short sentence** about it, in English, and the same in Chinese if you want
- the **platforms**: Windows, macOS, iOS, iPadOS, Android, Web, Linux
- a **main colour** (optional: press Enter and the colour is taken from the icon)

This makes the folder `apps/photo-tidy/`:

| File | What to do with it |
|---|---|
| `icon.png` | Replace it with your icon: a square PNG, 512 × 512 or bigger. Don't round the corners, the site does that. |
| `README.md` | Say what the app does, in plain words. The first paragraph is shown big; each `## Heading` becomes a card. |
| `INSTALL.md` | Install steps, one `## Windows` / `## macOS` / … section per platform. Already filled in; check it. |
| `CHANGELOG.md` | Filled in for you when you release. |
| `screenshots/` | Put PNG or JPG screenshots here (optional). They are shown in file-name order. |
| `app.json` | The app's details. You rarely need to touch it. |

The app is **not on the site yet**. It appears when you publish its first version (next section).

## 4. Publish a version

```bash
npm run app:release photo-tidy 1.0.0 C:\Builds\PhotoTidySetup.exe
```

Several files at once (for example one per platform):

```bash
npm run app:release photo-tidy 1.0.0 PhotoTidy-x64.exe PhotoTidy-arm64.exe PhotoTidy.dmg
```

What happens, step by step:

1. It reads each file and works out its **size** and **SHA-256** (the checksum people can use to
   check their download).
2. It works out the **platform** from the file name (`.exe` = Windows, `.dmg` = macOS, `.apk` =
   Android, `.ipa` = iPhone/iPad …). If it can't tell, for example for a `.zip`, it asks you.
3. It **uploads** each file to `https://dl.timking.org/photo-tidy/1.0.0/<file>`.
4. It adds the version to `app.json`.
5. It opens **CHANGELOG.md** with a new heading for this version. Write what changed, one line
   each, save, and press Enter in the terminal.
6. It checks that the site still builds.
7. It **commits and pushes**. The site is updated about one minute later.

Useful options:

| Option | What it does |
|---|---|
| `--dry-run` | Shows what would happen. Changes and uploads nothing. Good for a first try. |
| `--platform=windows` | Says which platform the files are for, so it doesn't ask. |
| `--notes="Faster scans."` | One line about the version, shown under "Latest releases" on the home page. |
| `--skip-upload` | The files are already uploaded. Only record them. |
| `--skip-push` | Change the files but don't commit or push. |
| `--date=2026-12-18` | Use another release date. Today is the default. |

When you add options, put `--` right after the command name, and write values with an `=`:

```bash
npm run app:release -- photo-tidy 1.0.0 PhotoTidy.zip --platform=windows --notes="Faster scans."
```

Run `npm run app:release` with nothing after it to see all options.

**Same version again?** Running the command again with a file of the same name replaces that file
(new size and checksum). Use this to fix a broken upload.

**File bigger than 300 MB?** The upload tool can't send it. Upload it in the Cloudflare dashboard
(R2 › `timking-downloads`, into the folder `photo-tidy/1.0.0/`), then run the command with
`--skip-upload`.

### All downloads come from dl.timking.org

Every download link should point to `https://dl.timking.org/…`. `app:release` always does this.
If an app's `app.json` still has links somewhere else (for example to GitHub, like DayDial at
first), copy them over with one command:

```bash
npm run app:mirror -- daydial
```

It downloads each file, checks it matches the recorded SHA-256, uploads it to dl.timking.org,
changes the link, then commits and pushes. If it stops halfway, run it again: finished files are
kept. `npm run build` prints a warning when a link is not on dl.timking.org.

### Apps that publish themselves (DayDial)

DayDial's own release workflow (in the DayDial repo) uploads its installers and update feeds to
`https://dl.timking.org/daydial/` and writes `release.json`. To put that new version on the site:

```bash
npm run app:import -- daydial
```

It reads `https://dl.timking.org/daydial/release.json`, adds the version to `app.json` and the
changelogs, test-builds, commits and pushes. Edit the changelog afterwards if you want nicer words.

### iPhone / iPad apps: update source

For an app with `"ios": { "bundleId": "…", "minVersion": "17.0" }` in its `app.json`, the site
publishes an AltStore / SideStore source at `https://timking.org/apps/<name>/source.json`. Signing
tools that support sources use it to offer new versions. It updates by itself with every release.

---

## 5. Change things

### Text

Edit the `.md` files in the app's folder and push. For Chinese, add a file with `.zh` before
`.md`, for example `README.zh.md`. If a Chinese file is missing, the English one is shown.

Inside `INSTALL.md` you can reuse ready-made steps with a line like `{{ block windows-smartscreen }}`.
The list is in `blocks/README.md`.

### The About page

The text is in `content/about.md` (and `content/about.zh.md` for Chinese). Your GitHub link and
email are in `src/site.config.ts`. Leave the email empty (`''`) to hide it.

### An app's colours and look

Each app gets its own colours and background automatically. To choose them yourself, add any of
these to its `app.json`:

```json
"accent": "#FF7A59",
"theme": { "accent2": "#FFC857", "mood": "waves", "title": "script" }
```

- `mood` (the background): `glow`, `grid`, `waves`, `stars` or `rings`
- `title` (how the name is drawn): `condensed`, `script` or `heavy`

Open http://localhost:4321/themes while `npm run dev` is running to see all of them side by side.

### Order, beta and hiding

In `app.json`:

- `"order": 1` puts an app first on the home page (lower number = earlier).
- `"status": "beta"` or `"experimental"` shows a label on the app.
- `"hidden": true` takes an app off the home page and search. Its page still works for people who
  have the link.

### A web app or a link instead of a file

Add a file entry by hand in `app.json`, with `"kind": "link"`:

```json
{ "platform": "web", "label": "Open in browser", "url": "https://example.com", "kind": "link" }
```

### Remove a version

Delete it from `releases` in `app.json` and push. The file stays in R2. Delete it in the Cloudflare
dashboard too if you want it gone.

---

### Feedback (Bark)

The **Feedback** button on the site sends friends' messages to your phone with
[Bark](https://bark.day.app). The Bark key is stored in Cloudflare, not in this project. To set or
change it, run this in the project folder and paste the key when asked:

```bash
npx wrangler secret put BARK_KEY
```

For several devices (iPhone and iPad), paste all keys separated by commas: `iphoneKey,ipadKey`.
It takes effect right away. Check it at https://timking.org/api/status: it should say
`"feedback":"on (2 devices)"`. (Don't use the **Build** variables in the dashboard: those only exist
while the site is being built.)

Each visitor can send at most 5 messages a minute. The code is in `worker/index.ts`.

---

## 6. If something goes wrong

- **"is not valid" with a list of lines**: `app.json` has a mistake. Each line says the field and
  what is wrong. Fix it and run the command again.
- **Upload failed / not logged in**: run `npx wrangler login` and try again. Nothing was changed.
- **The site did not build**: the error is shown above the message. `app.json` was put back, so
  fix the problem and run the same command again with `--skip-upload`.
- **The window was closed halfway**: if the upload already finished, run the same command again
  with `--skip-upload --skip-changelog` added. It records the file and publishes.
- **git push failed**: the commit is saved. Run `git push` when you are online.
- **A new app is not on the site**: it has no version yet. Publish one with `npm run app:release`.

Your editor can also check `app.json` while you type: it uses `app.schema.json`. If you change
the rules in `src/lib/schema.ts`, run `npm run schema` to update that file.
