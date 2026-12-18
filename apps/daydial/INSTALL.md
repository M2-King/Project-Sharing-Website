Works on iPhone and iPad (iOS 17 or later), Mac (macOS 11 or later, Apple silicon or Intel) and Windows (64-bit).

## iOS

iPhone and iPad use the same **.ipa**. It isn't signed, so you install it with your own signing tool.

{{ block ios-sideload }}

**Get updates automatically:** if your signing tool supports sources (AltStore, SideStore, ESign, Feather and others), add this address and it will tell you about new versions. Re-signing a new version keeps your data.

```
https://github.com/M2-King/daydial-releases/releases/latest/download/source.json
```

## macOS

1. Download the **.dmg** and open it.
2. Drag **DayDial** to **Applications**.

{{ block macos-gatekeeper }}

Or open **Terminal**, run this line, then open the app normally:

```bash
xattr -cr /Applications/DayDial.app
```

**Updates:** when a new version is out, the app shows **更新并重启** (update and restart). Click it.

## Windows

1. Download **Setup.exe** and run it. The installer is in Chinese.
2. It installs for your user only, needs no admin rights, and adds Start menu and desktop shortcuts.

{{ block windows-smartscreen }}

**Updates:** when a new version is out, the app shows **更新并重启** (update and restart). Click it.
