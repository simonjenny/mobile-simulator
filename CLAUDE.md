# Mobile Simulator

Browser extension (Manifest V3) for Chrome, Brave and Firefox, plain JavaScript without a framework. Features and project layout: `README.md`.

## Commands

```sh
npm run build                  # dist/chrome and dist/firefox
npm run lint:firefox           # web-ext lint, after a build
node simulator/devices.js      # checks the device catalog
```

There are no automated UI tests. Load `dist/chrome` as an unpacked extension and check changes by hand.

## Rules

1. One source for all browsers. Shared manifest fields go in `manifest.base.json`, only differences in `manifest.chrome.json` and `manifest.firefox.json`.
2. Never edit `dist/` by hand.
3. Header rules stay session rules scoped to the simulator tab and are removed when it closes.
4. A new device needs a line in `simulator/devices.js` and its release year in the `YEAR` table.
5. Settings are stored per host in the browser only. No data leaves the browser.
6. Raise the version in `package.json` and `manifest.base.json` together.
