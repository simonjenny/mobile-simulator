// Icon click turns the current tab into the simulator; clicking again (or "Close") restores the page.
// Per-tab config {device, opts} lives in storage.session so the worker can sleep.
const SIM = chrome.runtime.getURL("simulator/simulator.html");
const isSim = (u) => typeof u === "string" && u.startsWith(SIM);
const FRAMING = ["x-frame-options", "frame-options", "content-security-policy", "content-security-policy-report-only"];
const ALL_TYPES = ["main_frame", "sub_frame", "script", "xmlhttprequest", "image", "stylesheet", "font", "media", "other"];
const key = (t) => `tab:${t}`;

chrome.action.setBadgeBackgroundColor({ color: "#22c55e" });

async function setRules(tabId, device, opts) {
  const old = (await chrome.declarativeNetRequest.getSessionRules()).filter((r) => r.condition.tabIds?.includes(tabId)).map((r) => r.id);
  const rules = [{
    id: tabId * 2, priority: 1,
    action: { type: "modifyHeaders", responseHeaders: FRAMING.map((header) => ({ header, operation: "remove" })) },
    condition: { tabIds: [tabId], resourceTypes: ["sub_frame"] },
  }];
  if (!opts.realIdentity) {
    const h = [{ header: "user-agent", operation: "set", value: device.ua }];
    if (device.platform === "ios") {
      for (const n of ["sec-ch-ua", "sec-ch-ua-mobile", "sec-ch-ua-platform", "sec-ch-ua-platform-version", "sec-ch-ua-full-version-list"])
        h.push({ header: n, operation: "remove" });
    } else if (device.hints) {
      h.push({ header: "sec-ch-ua-mobile", operation: "set", value: device.hints.mobile ? "?1" : "?0" });
      h.push({ header: "sec-ch-ua-platform", operation: "set", value: `"${device.hints.platform}"` });
    }
    h.push({ header: "sec-ch-prefers-color-scheme", operation: "set", value: opts.dark ? "dark" : "light" });
    rules.push({ id: tabId * 2 + 1, priority: 1, action: { type: "modifyHeaders", requestHeaders: h }, condition: { tabIds: [tabId], resourceTypes: ALL_TYPES } });
  }
  await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old, addRules: rules });
}

async function clearRules(tabId) {
  const ids = (await chrome.declarativeNetRequest.getSessionRules()).filter((r) => r.condition.tabIds?.includes(tabId)).map((r) => r.id);
  if (ids.length) await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: ids });
}

// Return to the page currently shown in the simulator (its ?url=), else the page it was opened on.
async function restore(tabId, simUrl) {
  const k = `orig:${tabId}`;
  let url = null;
  try { url = new URL(simUrl).searchParams.get("url"); } catch {}
  url ||= (await chrome.storage.session.get(k))[k];
  await chrome.storage.session.remove([k, key(tabId)]);
  await clearRules(tabId);
  chrome.tabs.update(tabId, { url: url || "about:blank" }).catch(() => {});
}

chrome.action.onClicked.addListener(async (tab) => {
  if (tab?.id == null) return;
  if (isSim(tab.url)) return restore(tab.id, tab.url);
  await chrome.storage.session.set({ [`orig:${tab.id}`]: tab.url || "" });
  const q = /^https?:/i.test(tab.url || "") ? "?url=" + encodeURIComponent(tab.url) : "";
  chrome.tabs.update(tab.id, { url: SIM + q });
});

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status || info.url !== undefined) {
    const on = isSim(tab?.url);
    chrome.action.setBadgeText({ tabId, text: on ? "ON" : "" }).catch(() => {});
    chrome.action.setTitle({ tabId, title: on ? "Close the Mobile Simulator" : "Open in Mobile Simulator" }).catch(() => {});
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await chrome.storage.session.remove([key(tabId), `orig:${tabId}`]);
  await clearRules(tabId);
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tabId = msg.tabId ?? sender.tab?.id;
  (async () => {
    switch (msg?.type) {
      case "sim:set": // start or update: install header rules, remember config for frame injection
        await chrome.storage.session.set({ [key(tabId)]: { device: msg.device, devices: msg.devices || [msg.device], opts: msg.opts } });
        await setRules(tabId, msg.device, msg.opts);
        return { ok: true };
      case "sim:close": await restore(tabId, sender.tab?.url); return { ok: true };
      case "sim:capture":
        return { dataUrl: await chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }) };
    }
  })().then(reply, (e) => reply({ error: String(e) }));
  return true;
});

// Spoof the page-visible device identity inside every frame of the simulator tab.
function spoof(cfg) {
  const def = (o, p, v) => { try { Object.defineProperty(o, p, { configurable: true, get: () => v }); } catch {} };
  const touch = cfg.platform !== "desktop";
  if (!cfg.real) {
    def(navigator, "userAgent", cfg.ua);
    def(navigator, "appVersion", cfg.ua.replace(/^Mozilla\//, ""));
    def(navigator, "vendor", cfg.platform === "ios" ? "Apple Computer, Inc." : "Google Inc.");
    def(navigator, "platform", cfg.platform === "ios" ? (cfg.tablet ? "iPad" : "iPhone") : "Linux armv8l");
    def(navigator, "userAgentData", cfg.platform === "ios" ? undefined : { mobile: !!cfg.hints?.mobile, platform: cfg.hints?.platform, brands: [], getHighEntropyValues: async () => ({ platform: cfg.hints?.platform, mobile: !!cfg.hints?.mobile }) });
  }
  def(navigator, "maxTouchPoints", touch ? 5 : 0);
  if (touch && !("ontouchstart" in window)) window.ontouchstart = null;
  def(window, "devicePixelRatio", cfg.dpr);
  if (touch) { // hide scrollbars and horizontal overflow like a phone
    const css = "html{overflow-x:hidden!important}body{overflow-x:clip!important}*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}";
    try { const s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; } catch {}
  }
  try { document.documentElement.style.colorScheme = cfg.dark ? "dark" : "light"; } catch {}
  const mm = window.matchMedia.bind(window);
  const fake = (q, m) => ({ media: q, matches: m, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false });
  window.matchMedia = (q) => {
    q = String(q);
    if (/prefers-color-scheme/i.test(q)) return fake(q, cfg.dark ? /dark/i.test(q) : !/dark/i.test(q));
    if (touch && /(any-)?pointer\s*:\s*coarse/i.test(q)) return fake(q, true);
    if (touch && /(any-)?pointer\s*:\s*fine/i.test(q)) return fake(q, false);
    if (touch && /(any-)?hover\s*:\s*none/i.test(q)) return fake(q, true);
    if (touch && /(any-)?hover\s*:\s*hover/i.test(q)) return fake(q, false);
    return mm(q);
  };
}

// Each simulated device lives in an iframe named "sim:<id>"; nested frames inherit their parent's device.
const fk = (t, f) => `frm:${t}:${f}`;
async function deviceIdFor(d, fallback) {
  let id;
  if (d.parentFrameId === 0) {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: d.tabId, frameIds: [d.frameId] }, world: "MAIN", injectImmediately: true, func: () => window.name });
    id = String(r?.result || "").replace(/^sim:/, "") || fallback;
  } else id = (await chrome.storage.session.get(fk(d.tabId, d.parentFrameId)))[fk(d.tabId, d.parentFrameId)] || fallback;
  await chrome.storage.session.set({ [fk(d.tabId, d.frameId)]: id });
  return id;
}

chrome.webNavigation.onCommitted.addListener(async (d) => {
  if (d.frameId === 0) return;
  const c = (await chrome.storage.session.get(key(d.tabId)))[key(d.tabId)];
  if (!c) return;
  const { opts } = c;
  const id = await deviceIdFor(d, c.device.id).catch(() => c.device.id);
  if (d.parentFrameId === 0) reportNav(d.tabId, id, d.url);
  const device = (c.devices || []).find((x) => x.id === id) || c.device;
  const cfg = { ua: device.ua, dpr: device.dpr, platform: device.platform, tablet: device.cat === "tablet", hints: device.hints || null, dark: !!opts.dark, real: !!opts.realIdentity };
  const target = { tabId: d.tabId, frameIds: [d.frameId] };
  chrome.scripting.executeScript({ target, world: "MAIN", injectImmediately: true, func: spoof, args: [cfg] }).catch(() => {});
  chrome.scripting.executeScript({ target, injectImmediately: true, files: ["content/touch.js"] }).catch(() => {});
});

// Tell the simulator page where its device frames went (address bar, device bars, reloads follow).
function reportNav(tabId, device, url) {
  if (/^https?:/i.test(url)) chrome.runtime.sendMessage({ type: "sim:nav", tabId, device, url }).catch(() => {});
}
chrome.webNavigation.onHistoryStateUpdated.addListener(async (d) => { // SPA route changes
  if (d.parentFrameId !== 0) return;
  const id = (await chrome.storage.session.get(fk(d.tabId, d.frameId)))[fk(d.tabId, d.frameId)];
  if (id) reportNav(d.tabId, id, d.url);
});

// After a browser restart the simulator pages reload with a fresh session store: nothing else to do.
