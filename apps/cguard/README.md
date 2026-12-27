C Guard keeps drive C on your Windows PC from filling up. It cleans safe junk by itself, shows what is using
space, and moves big folders to another drive without breaking anything: a link stays in the old place, so
apps still find their files.

## Cleans by itself

Every hour, without asking. Only junk that Windows and apps make again when they need it.

- Temp files not touched for 3 days
- Broken downloads (`.partial`, `.crdownload`, `.part` …) over 50 MB and older than 3 days
- npm and pip caches once they pass 300 MB
- Crash dumps older than 1 day, Windows error reports older than 7 days
- Shader caches of game versions you no longer run

## Asks before deleting

Listed under **Needs your OK**. Nothing goes until you click.

- Installers, archives and disk images of 500 MB or more, untouched for 7 days
- Temp and build folders inside projects (`node_modules`, `.next`, `target` …) of 500 MB or more
- Your own big folders: desktop folders, screen recordings, AI models, Codex workspaces (Delete or Move)
- The Recycle Bin, once it passes 1 GB

Deleting is for good (the Recycle Bin is on C too, so it would free nothing). After you confirm, a red
window counts down **20 seconds** before anything is touched: **Undo** leaves everything as it was.

## Moves instead of deleting

C Guard copies every file to another fixed drive, checks that each one arrived, then leaves a link in the
old place, so apps keep working. **Move back** undoes it at any time. App data (settings, logins, saves) is
best moved; it can also be deleted after C Guard explains what is lost and you type the folder name.

Folders that hold a Hyper-V virtual machine are handled too: Move takes the VM along with Hyper-V's own
storage move (it keeps working), Delete turns it off and removes it first.

## Duplicate model files

Model files saved twice (`.safetensors`, `.gguf` …) are compared byte for byte with SHA-256. The extra
copies become hard links to the first one: every folder still has the file, and the space comes back.

## Deletes only after you read what it is

Big things that are not junk (1 GB or more): Claude and Codex data, Docker, Rust, Scoop, programs, Microsoft Store
apps, OneDrive and iCloud folders, your code projects, and folders C Guard moved. Before anything goes, C Guard says
what it is, what you lose and whether it comes back (cloud folders in red, code projects with their GitHub address).
Then you type the folder name, then the 20-second window. Agents can't delete these.

## Never deletes

- Windows itself (C:\Windows, boot and recovery files, ProgramData\Microsoft, WindowsApps) and C Guard
- Whole main folders: a drive, your user folder, Documents, Desktop, Downloads, AppData, Program Files, ProgramData.
  Folders inside them can be deleted.

## On your phone

The **Phone & iPad** page shows drive C on a phone on the same Wi‑Fi, or from anywhere through the relay.
The phone only looks. Changes happen on the PC.

## Updates itself, in two languages

It checks for a new version every 6 hours and installs it by itself (you can switch that to manual in
Settings). The window is in English or Chinese, following your system language.
