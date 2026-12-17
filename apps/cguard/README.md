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
- The Recycle Bin, once it passes 1 GB

## Moves instead of deleting

For things an app still uses: AI model folders, big folders in AppData, screen recordings. C Guard copies
every file to another fixed drive, checks that each one arrived, then leaves a link in the old place.
**Move back** undoes it at any time.

## Duplicate model files

Model files saved twice (`.safetensors`, `.gguf` …) are compared byte for byte with SHA-256. The extra
copies become hard links to the first one: every folder still has the file, and the space comes back.

## Never touches

- Windows, Program Files and ProgramData
- Your main folders as a whole: Documents, Desktop, Downloads, AppData
- Anything that is already a link
- Your code. Only temp and build folders inside projects
- OneDrive, iCloud, `.ssh`, Docker and Hyper-V virtual machines

## On your phone

The **Phone & iPad** page shows drive C on a phone on the same Wi‑Fi, or from anywhere through the relay.
The phone only looks. Changes happen on the PC.
