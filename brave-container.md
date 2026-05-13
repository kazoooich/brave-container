# Brave Container — Fullscreen Spoof Electron App

## Goal
Build an Electron app on Windows that contains a video streaming website inside a resizable window, tricking the video player into thinking it is fullscreen without taking over the entire OS display.

---

## What We Know

- **Browser must be Brave** — only browser that supports the required video service
- Tested Brave `--app` mode successfully — clean window, no tabs, no address bar
- Clicking fullscreen on the video currently takes over the entire OS screen — this is the problem to solve

---

## The Fix

Inject a `preload.js` script before the page loads that spoofs the browser Fullscreen API, making the video think the Electron window is fullscreen when the user clicks the fullscreen button.

---

## APIs That Need Spoofing

| API | Purpose |
|-----|---------|
| `document.fullscreenElement` | Reports something is fullscreen |
| `document.fullscreenEnabled` | Reports fullscreen is available |
| `fullscreenchange` event | Fires when fullscreen state changes |
| `Element.prototype.requestFullscreen` | Intercepts fullscreen requests |

---

## Project Structure

```
brave-container/
├── package.json    — project config and dependencies
├── main.js         — creates the frameless resizable window
└── preload.js      — fullscreen spoof injected before page loads
```

---

## Window Requirements

- Frameless (no OS window chrome)
- Resizable by the user
- No tabs
- No address bar
- Embeds the video site via BrowserView or WebContentsView

---

## Expected Behaviour

- User clicks fullscreen on video player
- Video fills the Electron window only
- OS display is **not** taken over
- User can still resize the window normally

---

## Stack

- Windows OS
- Node.js
- Electron
- Brave/Chromium engine

---

## Context: What Was Already Tested

The following Brave `--app` command was confirmed working on Windows:

```cmd
"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" --app=https://www.youtube.com/watch?v=dQw4w9WgXcQ --window-size=1280,720 --no-first-run --disable-extensions --disable-infobars
```

This confirmed app mode strips the browser UI correctly. The remaining problem is fullscreen behaviour, which is what this Electron container solves.
