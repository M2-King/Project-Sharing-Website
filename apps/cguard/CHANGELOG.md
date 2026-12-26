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
