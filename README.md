# Emoji Picker

New emoji for Macs that Apple stopped updating.

Older versions of macOS show newer emoji like 🫩 🫨 🐦‍🔥 as empty boxes, and leave them out of the emoji picker. This app fixes both:

- **Shows them.** It can fetch a newer Apple Color Emoji font from Apple's own servers and add it to your user account. No SIP changes, no password.
- **Lets you type them.** It's a full emoji picker with everything up to Emoji 17. Press **Ctrl + Cmd + Space** in any app.

It also has search in English and Arabic, recently used emoji, and skin tones.

> **Beta.** So far this has been used on one Mac: a 2015 MacBook Pro on macOS Monterey 12.7.6. Please open an issue to say how it goes on yours.

## Install

You need macOS 12 Monterey or later.

1. Download the `.dmg` for your Mac from **Releases**: `Intel`, or `Apple-Silicon` for M1 and newer. Not sure which? Look at the Apple menu > **About This Mac**.
2. Open it and drag **Emoji Picker** onto **Applications**.
3. The app isn't signed by a registered Apple developer, so macOS will warn you. The first time, right-click it and choose **Open**. On macOS 15 and later, go to **System Settings > Privacy & Security** and click **Open Anyway**.
4. Click **Get the emoji your Mac is missing…**, then restart your Mac.

Optional:
- Click **Insert automatically…** and allow Accessibility, so emoji are typed for you instead of copied.
- Right-click the menu bar smiley and tick **Open at login**.

## Remove

Right-click the menu bar smiley, choose **Remove the newer Apple emoji…**, then quit the app, move it to the Trash and restart.

## Good to know

- Some apps, Safari in particular, may keep using the built-in emoji.
- Picking an emoji replaces whatever you last copied.
- The app goes online only when you ask for the font. It collects nothing.
- It's about 300 MB because it's built on Electron.

## About the font

**This project does not contain or distribute Apple's font.** When you ask for it, the app downloads the part of Apple's public macOS 26.7.5 installer that holds the font (about 190 MB), checks it, and installs it for you. It stores mirrored emoji as normal images, because older macOS may not support Apple's newer way of storing them.

Apple Color Emoji belongs to Apple. Whether your macOS licence covers using it on an older version is for you to check. This project is not affiliated with Apple.

## Build it yourself

```bash
npm ci
npm start
```

`npm test` runs the tests, and `node scripts/package.js x64` (or `arm64`) builds the app on a Mac.

## Licence

[MIT](LICENSE). Third-party parts are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
