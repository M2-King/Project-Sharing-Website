## 1.7.8 — 2027-01-01

Checked on a real Windows PC: 63 automated checks.

- New big things no longer go unseen. C Guard scans again by itself when drive C has lost 5 GB since the last scan,
  and every 6 hours (was once a day). Needs your OK shows when the last scan was, with Scan now next to it.
- Folders that fit no known kind are listed when they are big (10 GB or more, like C:\Projects or Documents\Renders)
  or grew fast (3 GB or more since the last scan, marked with how much). Move keeps them working; Delete explains
  itself and needs the folder name typed; Open folder shows what is inside.
- A big Temp folder (5 GB or more) gets Clean now: every temporary file not in use right now is removed.
- Edge / WebView2 (C Guard's own window needs it) and Windows' installer cache (Package Cache) are never deleted.
- Phone & iPad: pair with a 6-character code at timking.org/pair. Phones go through Cloudflare, so they open even
  when their network can't find the C Guard server.

## 1.7.7 — 2026-12-27

Checked on a real Windows PC: 57 automated checks.

- App data (folders of 2 GB or more in AppData, like CapCut or your own apps) can now be deleted too. Move still
  keeps the app working; Delete says what is lost, needs the folder name typed, then the 20-second window.

## 1.7.6 — 2026-12-27

Checked on a real Windows PC: 56 automated checks, from install to uninstall.

- Big things that used to be "never touched" can now be deleted (1 GB or more, listed in Needs your OK): Claude and
  Codex data, Docker, Rust, Scoop, programs in Program Files, shared data in ProgramData, Microsoft Store apps,
  OneDrive and iCloud folders, your code projects, and folders C Guard moved.
- Before anything goes, C Guard says what it is, what you lose and whether it comes back. Cloud folders are marked
  in red (deleting there deletes in the cloud too), code projects show their GitHub address or warn when there is
  no other copy. Then you type the folder name, then the 20-second window. Agents can't delete these.
- Still never deleted: Windows itself, C Guard, and whole main folders (a drive, your user folder, Documents,
  Desktop, AppData, Program Files, ProgramData…). Folders inside them can be deleted.

## 1.7.5 — 2026-12-27

Every change below was checked on a real Windows PC (45 automated checks, from install to uninstall).

- Folders with junctions or symbolic links inside can be moved; the links stay links and keep working.
- Delete works with very long paths, read-only files and folders. If an app holds a file open, it says which
  file and why, keeps the item in the list, and works once the app is closed.
- Moving a folder an app has open waits for the app instead of failing.
- A move cut off by a restart, a crash or a power cut is put back by itself (or finished, if it was almost done).
- Updates and Setup wait until a move or delete is finished, so nothing is cut off halfway.

## 1.7.4 — 2026-12-26

- Updates itself again: it checks every 6 hours and installs new versions by itself (Settings › Updates).
- Chinese and English. It follows the system language; switch at the bottom left or in Settings.
- Delete for your own big files too: desktop folders, screen recordings, AI models and Codex workspaces.
  You type `delete` to confirm, then a red window counts down 20 seconds before anything is touched. Undo
  leaves everything as it was.
- App data can't be deleted (the app could break): Move it, or Open folder to look inside.
- Hyper-V virtual machines inside a folder are handled for you: Move takes the VM along with Hyper-V's own
  storage move, Delete turns it off and removes it.
- Scans again right after an update, so new buttons show up at once.
- Clearer "Nothing to clean" labels on Cleans by itself.

## 1.6.1 — 2026-12-17

- Updates now come from this site: download the new CGuardSetup and run it.
- Removed the built-in update channel and in-app updater.

## 1.6.0 — 2026-12-17

- Engine, tray app and installer in one package.
- Phone & iPad view, on your Wi‑Fi or from anywhere through the relay.
- Agent API, so scripts and AI agents can read the status and start a scan.
