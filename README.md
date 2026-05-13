# brave-container

A lightweight Electron app that wraps a video streaming website in a clean, resizable window — and tricks the video player into thinking it is fullscreen without taking over your entire screen.

---

## The Problem

When you click fullscreen on a video inside a normal browser, it takes over your whole display. This app intercepts that behaviour so the video fills the app window only, leaving the rest of your desktop untouched.

---

## How It Works

1. Electron creates a frameless, resizable window (no tabs, no address bar)
2. A `preload.js` script is injected before the page loads
3. The script spoofs the browser Fullscreen API
4. The video player thinks it is fullscreen — but it is only filling the Electron window

---

## Requirements

- Windows OS
- [Node.js LTS](https://nodejs.org)
- Brave Browser installed at the default path:
  ```
  C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe
  ```

---

## Installation

```cmd
git clone https://github.com/yourname/brave-container.git
cd brave-container
npm install
```

---

## Usage

```cmd
npm start
```

The app will open a clean window loading your video site. Click fullscreen on any video and it will fill the window, not your entire screen.

---

## Project Structure

```
brave-container/
├── main.js         — Creates the Electron window
├── preload.js      — Spoofs the Fullscreen API before page load
├── package.json    — Dependencies and start script
└── README.md       — This file
```

---

## Fullscreen API Spoofing

The following browser APIs are intercepted in `preload.js`:

| API | What it does |
|-----|-------------|
| `document.fullscreenElement` | Always returns the video element |
| `document.fullscreenEnabled` | Always returns `true` |
| `fullscreenchange` event | Fires correctly when video requests fullscreen |
| `Element.prototype.requestFullscreen` | Redirects to window-level fullscreen only |

---

## Background

Brave is required because it is the only browser that supports the target video service. Brave was first tested in `--app` mode which confirmed a clean, tab-free window was achievable. The remaining gap — OS-level fullscreen takeover — is solved by this Electron container.

### App mode test that was confirmed working:
```cmd
"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe" ^
  --app=https://yourvideosite.com ^
  --window-size=1280,720 ^
  --no-first-run ^
  --disable-extensions ^
  --disable-infobars
```

---

## Roadmap

- [x] Confirm Brave `--app` mode strips browser UI
- [ ] Build Electron container with frameless window
- [ ] Inject `preload.js` fullscreen spoof
- [ ] Test fullscreen stays within window
- [ ] Add draggable title bar
- [ ] Add resizable window edges
- [ ] Package as a standalone `.exe`

---

## License

MIT
