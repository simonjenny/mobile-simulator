# Mobile Simulator

A Chrome extension that shows any website inside realistic phone, foldable and tablet frames, right in the tab you are on. Compare several devices side by side, rotate them, switch to dark mode and take screenshots. Your setup is remembered for each site.

![Mobile Simulator showing a page on an iPhone 17, a Pixel 8 and an iPad mini side by side](docs/screenshot-trustlytics.png)

## Features

- **46 devices:** iPhones up to the iPhone 18 Pro Max and iPhone Air, Pixel, Galaxy, OnePlus and Xiaomi phones, foldables, and iPads up to the M5 iPad Pro. Search by name, brand or size (for example `390x844`).
- **Compare side by side:** add as many devices as you like next to the main one.
- **Per-site profiles:** every host keeps its own setup, so `www.example.ch` and `dev.example.ch` can use different devices. See [Site profiles](#site-profiles).
- **Device identity:** the site sees the device's user agent, client hints, pixel ratio and touch input, so it serves its real mobile version.
- **Real browser identity:** one click sends your true browser instead. Use it when a site keeps asking you to verify that you are human. The device size stays the same.
- **Dark mode:** sets `prefers-color-scheme` for the page.
- **Touch scrolling:** drag with the mouse to scroll, as on a touchscreen.
- **Address bar:** type any URL, including `localhost:3000`. The bar follows links you click inside the main device.
- **Screenshots** of all visible devices, saved as PNG.
- **Presentation mode:** fullscreen without the toolbar.
- **Status bar and browser UI** (Safari or Chrome) can be shown or hidden.

## Install

1. Download the `.zip` file from the [latest release](https://github.com/simonjenny/mobile-simulator/releases/latest) and unzip it. You can also clone this repository instead.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder (or the repository folder).

Requires Chrome 110 or newer.

## Use

Click the extension icon, or press `Alt+Shift+M`, on any web page. The tab turns into the simulator. Click the icon again, or the × in the toolbar, to return to the page you are viewing.

### Site profiles

The simulator remembers your settings for each host. This covers the main device, the compared devices, rotation, dark mode, the status bar and browser UI, zoom and real browser identity.

- A profile belongs to the full host name, including the port. `www.example.ch`, `dev.example.ch`, `localhost:3000` and `localhost:5173` each have their own. All paths on one host share it.
- A host you have not used yet starts with the defaults: iPhone 17, portrait, light mode, zoom to fit.
- When you type an address or follow a link to another host, the simulator switches to that host's profile and shows a short notice.
- Profiles are stored in your browser only. Removing the extension deletes them.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `Alt+Shift+M` | Open or close the simulator (from any tab) |
| `/` | Choose a device |
| `A` | Add a device to compare |
| `R` | Rotate |
| `Shift+R` | Reload |
| `D` | Dark mode |
| `B` | Show or hide the status bar and browser UI |
| `+` `−` `0` | Zoom in, zoom out, fit to window |
| `S` | Screenshot |
| `P` | Presentation mode (`Esc` to exit) |
| `L` | Focus the address bar |

`Ctrl` or `⌘` plus scroll, or a trackpad pinch, also zooms.

## How it works

The simulator page loads the site in an iframe per device. The background service worker:

- removes `X-Frame-Options` and `Content-Security-Policy` response headers for that tab only, so most sites can be framed;
- sets the device's `User-Agent` and client-hint request headers for that tab;
- injects a small script into each device frame that reports the device's user agent, platform, pixel ratio, touch points, `pointer` and `hover` media queries and color scheme to the page.

All header rules are session rules scoped to the simulator tab. They are removed when you close the simulator or the tab.

## Limits

- The HTTP `User-Agent` header can only be set per tab, so only the main (leftmost) device sends it. Extra devices get their identity through JavaScript only. A site that picks its layout on the server shows them the main device's version.
- Screenshots capture only the part of the devices that is visible on screen. Zoom out first for a full shot.
- The address bar follows navigation in the main device only.
- Browser features that need a real phone, such as sensors, haptics or the iOS keyboard, are not simulated.

## Project layout

| Path | Contents |
|---|---|
| `manifest.base.json` | Shared manifest (Manifest V3); `manifest.chrome.json` and `manifest.firefox.json` hold only the differences |
| `scripts/build.mjs` | Builds `dist/chrome` and `dist/firefox` |
| `background.js` | Service worker: header rules, identity injection, navigation reporting |
| `content/touch.js` | Drag-to-scroll inside device frames |
| `simulator/` | The simulator page: toolbar, layout and device catalog (`devices.js`) |
| `shared/frames.css` | CSS device frames |
| `icons/` | Extension icons, with SVG sources in `icons/src/` |

To add a device, add a line to `simulator/devices.js` and its release year to the `YEAR` table, then run `node simulator/devices.js` to check the catalog.

## Build & Firefox

The extension is built from one source for Chrome/Brave and Firefox. `scripts/build.mjs` merges `manifest.base.json` with the browser's override and copies the extension files to `dist/<browser>/`.

```sh
npm run build            # both browsers (or build:chrome / build:firefox)
npm run lint:firefox     # web-ext lint on dist/firefox
npm run run:firefox      # start Firefox with the extension loaded
npm run zip              # dist/chrome.zip and dist/firefox.zip
```

- **Chrome / Brave:** open `chrome://extensions`, turn on Developer mode, **Load unpacked**, choose `dist/chrome`.
- **Firefox 128 or newer:** open `about:debugging#/runtime/this-firefox`, **Load Temporary Add-on**, choose `dist/firefox/manifest.json`. Or use `npm run run:firefox`.
- **Permanent install in Firefox:** sign `dist/firefox.zip` on [addons.mozilla.org](https://addons.mozilla.org/developers/) as an **unlisted** add-on. You get a signed `.xpi` without a public listing.

## License

[MIT](LICENSE)
