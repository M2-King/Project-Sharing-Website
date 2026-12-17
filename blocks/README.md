# Install blocks

Reusable install steps. Put a line like this in any app's `INSTALL.md` (on its own line):

    {{ block windows-smartscreen }}

and the matching block below is shown there as a step card. `name.zh.md` is used for Chinese pages.

| Block | Use it for |
|---|---|
| `windows-smartscreen` | Windows “Windows protected your PC” → More info → Run anyway |
| `macos-gatekeeper` | macOS “can’t be opened” → Privacy & Security → Open Anyway |
| `ios-sideload` | iPhone/iPad: install an IPA with AllSign and trust the certificate |
| `android-unknown-sources` | Android: allow installs from the browser |
| `web-add-to-home-screen` | Web apps: Add to Home Screen |

Add a new block by adding `blocks/<name>.md` (and `<name>.zh.md`). The first `##` heading becomes the card title.
