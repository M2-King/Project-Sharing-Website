# C Guard

C Guard keeps drive C on your Windows PC from filling up. It cleans safe junk by itself, shows you what is
using space, and moves big folders to another drive without breaking anything: a link stays in place, so
every app still finds its files.

## What it does

- **Cleans by itself, every hour.** Temp files, broken downloads, old crash dumps, npm and pip caches, stale
  shader caches. Only junk that Windows and apps make again when they need it.
- **Shows what is using space.** Big installers, archives, build folders inside projects, AI model folders,
  screen recordings. You decide what happens to each one.
- **Moves folders safely.** C Guard copies every file to another fixed drive, checks that everything
  arrived, then leaves a link behind. Apps open the same path as before. You can move it back at any time.
- **Frees space from duplicate model files.** Identical model files (checked byte for byte with SHA-256)
  become hard links to one copy. Every folder still has the file.
- **Watch from your phone.** Open the Phone & iPad view on the same Wi‑Fi, or from anywhere through the relay.

## What it never touches

Windows, Program Files and ProgramData (apart from the safe junk above), your main folders as a whole
(Documents, Desktop, Downloads…), anything that is already a link, your code (only temp and build folders
inside projects), OneDrive and iCloud, SSH keys, Docker, and Hyper-V virtual machines.

## Requirements

- Windows 10 or Windows 11, 64-bit
- Administrator rights to install
- Microsoft Edge WebView2 (Setup installs it if it is missing)
