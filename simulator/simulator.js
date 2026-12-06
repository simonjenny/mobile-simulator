const $ = (id) => document.getElementById(id);
const stage = $("stage"), row = $("row"), addr = $("addr");
const DEFAULTS = { deviceId: "iphone-17", landscape: false, dark: false, zoom: "fit", chrome: true, realId: false, extra: [] };
const state = { ...DEFAULTS };
let url = new URLSearchParams(location.search).get("url") || ""; // current page; follows navigation inside the main device
let cards = [], built = "", scale = 1, tabId = null, profileHost = "";
const ids = () => [state.deviceId, ...state.extra];

// ---------- icons ----------
const SVG = {
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 19h2"/></svg>',
  tablet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M11 18h2"/></svg>',
  foldable: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M12 4v16"/></svg>',
  signal: '<svg width="17" height="11" viewBox="0 0 17 11"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>',
  wifi: '<svg width="16" height="11" viewBox="0 0 16 11"><path d="M8 10.5l2.4-2.7a3.6 3.6 0 0 0-4.8 0zM2.6 4.5l1.3 1.4a6 6 0 0 1 8.2 0l1.3-1.4a8 8 0 0 0-10.8 0zM0 1.7l1.3 1.4a10 10 0 0 1 13.4 0L16 1.7a12 12 0 0 0-16 0z"/></svg>',
  battery: '<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="19" height="8" rx="2.2"/><path d="M24 4v4c.8-.3 1.5-1.1 1.5-2S24.8 4.3 24 4z" opacity=".5"/></svg>',
  lock: '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M3 5V4a3 3 0 0 1 6 0v1h.5A1.5 1.5 0 0 1 11 6.5v4A1.5 1.5 0 0 1 9.5 12h-7A1.5 1.5 0 0 1 1 10.5v-4A1.5 1.5 0 0 1 2.5 5zm1.5 0h3V4a1.5 1.5 0 0 0-3 0z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>',
  tabs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="6" y="6" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
};

// ---------- toast ----------
let toastT;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200);
}

// ---------- url ----------
const host = () => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url || "Search or enter website"; } };
const pretty = (u) => u.replace(/^https:\/\//, "").replace(/\/$/, "");
function normalize(v) { // "example.com" -> https://example.com, "localhost:3000" -> http://localhost:3000; null if not a web address
  v = v.trim();
  if (!v) return null;
  if (!/^[a-z][\w+.-]*:\/\//i.test(v)) v = (/^(localhost|127\.|\[::1\]|\d+\.\d+\.\d+\.\d+)/i.test(v) ? "http://" : "https://") + v;
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) && (u.hostname.includes(".") || /^(localhost|\[::1\])$/.test(u.hostname)) ? u.href : null;
  } catch { return null; }
}
function setUrl(u) {
  url = u;
  history.replaceState(null, "", "?url=" + encodeURIComponent(u)); // tab reload and "Close" keep the current page
  if (document.activeElement !== addr) addr.value = pretty(u);
  document.title = `${host()} · Mobile Simulator`;
  renderBars();
}

// ---------- device bars ----------
const clock = () => { const d = new Date(); return (d.getHours() % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0"); };
function bars(d) {
  const open = d.frame === "fold-open";
  if (d.platform === "ios") return d.cat === "tablet" || open ? { status: "ios", top: "safari-top" } : { status: "ios", bottom: "safari-bottom" };
  return { status: "android", top: "chrome-top" };
}
const fill = (el, style, html) => { el.dataset.style = style || ""; el.innerHTML = html || ""; };
function renderBars() {
  for (const c of cards) {
    const d = deviceById(c.id), b = bars(d), q = (x) => c.el.querySelector(x);
    fill(q(".device__statusbar"), b.status, `<span>${clock()}</span><span class="sb-right">${SVG.signal}${SVG.wifi}${SVG.battery}</span>`);
    fill(q(".device__chrome--top"), b.top,
      b.top === "chrome-top" ? `<span class="cr-omni"><span class="lock">${SVG.lock}</span><span class="h"></span></span><span class="cr-tabs">1</span><span class="ic">${SVG.dots}</span>`
      : b.top === "safari-top" ? `<span class="ic">${SVG.back}</span><span class="ic dis">${SVG.fwd}</span><span class="sf-url"><span class="lock">${SVG.lock}</span><span class="h"></span></span><span class="ic">${SVG.share}</span><span class="ic">${SVG.tabs}</span>` : "");
    fill(q(".device__chrome--bottom"), b.bottom,
      b.bottom ? `<div class="sf-urlrow"><span>AA</span><span class="sf-url"><span class="lock">${SVG.lock}</span><span class="h"></span></span></div><div class="sf-toolrow"><span class="ic">${SVG.back}</span><span class="ic dis">${SVG.fwd}</span><span class="ic">${SVG.share}</span><span class="ic">${SVG.tabs}</span></div>` : "");
  }
  document.querySelectorAll(".device .h").forEach((e) => (e.textContent = host())); // textContent: never inject the URL as HTML
}

// ---------- layout ----------
const progress = () => $("progress").classList.toggle("on", cards.some((c) => c.loading));
function build() { // one card per device; rebuilt only when the device list changes
  if (built === ids().join()) return;
  built = ids().join();
  row.innerHTML = "";
  cards = ids().map((id) => {
    const el = $("tpl").content.firstElementChild.cloneNode(true), q = (x) => el.querySelector(x);
    const c = { id, el, dev: q(".device"), frameEl: q(".device__frame"), view: q(".device__viewport"), cap: q(".device-cap"), loading: false };
    c.view.name = "sim:" + id; // background.js reads this to pick the right spoof per frame
    c.view.onload = () => { c.loading = false; progress(); };
    row.append(el);
    return c;
  });
}
function layout() {
  build();
  const GAP = 40;
  cards.forEach((c) => {
    const d = deviceById(c.id), [w, h] = state.landscape ? [d.h, d.w] : [d.w, d.h];
    Object.assign(c.dev.dataset, { frame: d.frame, landscape: String(state.landscape), dark: state.dark ? "on" : "off", chrome: state.chrome ? "on" : "off" });
    c.dev.style.setProperty("--screen-w", w + "px");
    c.dev.style.setProperty("--screen-h", h + "px");
    c.view.style.colorScheme = state.dark ? "dark" : "light";
    c.w = w; c.h = h; c.d = d;
    c.dev.classList.toggle("is-empty", !url);
  });
  const fws = cards.map((c) => c.frameEl.offsetWidth), fhs = cards.map((c) => c.frameEl.offsetHeight); // unscaled, incl. bezel
  const totW = fws.reduce((a, b) => a + b, 0) + GAP * (cards.length - 1), maxH = Math.max(...fhs);
  const present = document.body.classList.contains("present");
  scale = state.zoom === "fit"
    ? Math.max(0.15, Math.min(1, (stage.clientWidth - 48) / totW, (stage.clientHeight - (present ? 56 : 112)) / maxH))
    : state.zoom / 100;
  row.style.gap = GAP * scale + "px";
  cards.forEach((c, i) => {
    c.dev.style.setProperty("--scale", scale);
    c.el.style.width = fws[i] * scale + "px";
    c.el.style.height = fhs[i] * scale + "px";
    c.cap.innerHTML = "<b></b><span></span>";
    c.cap.firstChild.textContent = c.d.name;
    c.cap.lastChild.textContent = `${c.w}×${c.h} · @${c.d.dpr}x`;
    if (i > 0) { // extra devices can be removed again
      const x = document.createElement("button");
      x.className = "cap-x"; x.type = "button"; x.title = "Remove from comparison"; x.setAttribute("aria-label", `Remove ${c.d.name}`); x.textContent = "×";
      x.onclick = () => change({ extra: state.extra.filter((_, j) => j !== i - 1) }, { reload: true });
      c.cap.append(x);
    }
  });
  const d0 = cards[0];
  $("dims").textContent = `${d0.w}×${d0.h}`;
  $("device-label").textContent = d0.d.name;
  $("device-ico").innerHTML = SVG[d0.d.cat];
  for (const [id, on] of [["rotate", state.landscape], ["dark", state.dark], ["chrome", state.chrome], ["real-id", state.realId]]) $(id).setAttribute("aria-pressed", on);
  const z = $("zoom");
  if (state.zoom === "fit" || [...z.options].some((o) => o.value === String(state.zoom))) z.value = state.zoom;
  else { z.options[0].textContent = state.zoom + "%"; z.value = "custom"; }
  renderBars();
}

// ---------- network rules + navigation ----------
const send = (m) => chrome.runtime.sendMessage(m);
async function apply({ reload }) {
  // ponytail: the HTTP User-Agent header rule is per tab, so only the first device gets it; extras are spoofed in JS only
  await send({ type: "sim:set", device: deviceById(state.deviceId), devices: ids().map(deviceById), opts: { dark: state.dark, realIdentity: state.realId } });
  if (reload && url) { for (const c of cards) { c.loading = true; c.view.src = url; } progress(); }
}
// ---------- per-host profiles ----------
// one storage key per host ("www.x.ch", "dev.x.ch" and "localhost:3000" are separate); unknown hosts start from DEFAULTS
// ponytail: profiles are never pruned (~200 bytes each); add a reset/manage UI if they pile up
const hostOf = (u) => { try { return new URL(u).host; } catch { return ""; } };
const save = () => profileHost && chrome.storage.local.set({ ["p:" + profileHost]: state });
const change = (patch, { reload = false } = {}) => { Object.assign(state, patch); layout(); save(); return apply({ reload }); };
async function loadProfile(u) { // switches to u's host profile; resolves to a toast message if the settings changed
  const h = hostOf(u);
  if (h === profileHost) return null;
  profileHost = h;
  const before = JSON.stringify(state), saved = h && (await chrome.storage.local.get("p:" + h))["p:" + h];
  Object.assign(state, DEFAULTS, saved);
  if (!DEVICES.some((d) => d.id === state.deviceId)) state.deviceId = DEFAULTS.deviceId;
  state.extra = state.extra.filter((id, i, a) => id !== state.deviceId && a.indexOf(id) === i && DEVICES.some((d) => d.id === id));
  return JSON.stringify(state) === before ? null : (saved ? "Profile for " : "Default settings for ") + h;
}

// background.js reports navigations inside the main device so the address bar, device bars, reloads and profile follow along
chrome.runtime.onMessage.addListener(async (m) => {
  if (m?.type !== "sim:nav" || m.tabId !== tabId || m.device !== state.deviceId || m.url === url) return;
  setUrl(m.url);
  const msg = await loadProfile(m.url);
  if (msg) { layout(); apply({ reload: true }); toast(msg); }
});

// ---------- address bar ----------
$("addr-form").onsubmit = async (e) => {
  e.preventDefault();
  const u = normalize(addr.value);
  if (!u) { addr.classList.add("bad"); toast("That doesn't look like a web address."); return; }
  addr.blur();
  const msg = await loadProfile(u);
  if (msg) toast(msg);
  setUrl(u);
  layout();
  apply({ reload: true });
};
addr.oninput = () => addr.classList.remove("bad");
addr.onfocus = () => { addr.value = url; addr.select(); };
addr.onblur = () => { addr.classList.remove("bad"); addr.value = pretty(url); };
addr.onkeydown = (e) => { if (e.key === "Escape") addr.blur(); };

// ---------- device dropdown ----------
const panel = $("device-panel"), trigger = $("device-trigger"), list = $("dd-list"), search = $("dd-search");
const LABELS = { phone: "Phones", foldable: "Foldables", tablet: "Tablets" };
let adding = false;
function renderList() {
  const q = search.value.trim().toLowerCase().replace(/\s*[x×]\s*(?=\d)/g, "×");
  const hit = (d) => !q || `${d.name} ${d.brand} ${LABELS[d.cat]} ${d.w}×${d.h}`.toLowerCase().includes(q);
  list.innerHTML = "";
  for (const brand of [...new Set(DEVICES.map((d) => d.brand))]) for (const cat of Object.keys(LABELS)) { // DEVICES is newest first
    const group = DEVICES.filter((d) => d.brand === brand && d.cat === cat && hit(d));
    if (!group.length) continue;
    const g = document.createElement("div"); g.className = "dd-group"; g.textContent = `${brand} · ${LABELS[cat]}`; list.append(g);
    for (const d of group) {
      const b = document.createElement("button");
      b.className = "dd-item"; b.type = "button"; b.role = "option"; b.dataset.id = d.id;
      b.innerHTML = `<span class="dd-ico">${SVG[d.cat]}</span><span class="n"></span><small>${d.w}×${d.h}</small>`;
      b.querySelector(".n").textContent = d.name;
      b.setAttribute("aria-selected", adding ? "false" : String(d.id === state.deviceId));
      b.disabled = adding && ids().includes(d.id);
      if (b.disabled) b.title = "Already shown";
      b.onclick = () => pick(d.id);
      list.append(b);
    }
  }
  if (!list.childElementCount) list.innerHTML = '<div class="dd-none">No device matches.</div>';
}
function pick(id) {
  const add = adding;
  setOpen(false);
  trigger.focus();
  if (add) change({ extra: [...state.extra, id] }, { reload: true });
  else if (id !== state.deviceId) change({ deviceId: id, extra: state.extra.filter((x) => x !== id) }, { reload: true });
}
function setOpen(o, add = false) {
  panel.hidden = !o;
  adding = o && add;
  trigger.setAttribute("aria-expanded", o);
  if (!o) return;
  $("dd-title").textContent = adding ? "Add a device to compare" : "Choose a device";
  search.value = "";
  renderList();
  search.focus();
  list.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "center" });
}
const items = () => [...list.querySelectorAll(".dd-item:not(:disabled)")];
search.oninput = renderList;
search.onkeydown = (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); items()[0]?.focus(); }
  if (e.key === "Enter") { e.preventDefault(); const first = items()[0]; if (first) pick(first.dataset.id); }
};
list.onkeydown = (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const all = items(), i = all.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
  (i < 0 ? search : all[Math.min(i, all.length - 1)]).focus();
};
trigger.onclick = (e) => { e.stopPropagation(); setOpen(panel.hidden || adding); };
$("add").onclick = (e) => { e.stopPropagation(); setOpen(panel.hidden || !adding, true); };
document.addEventListener("click", (e) => { if (!panel.hidden && !panel.contains(e.target)) setOpen(false); });

// ---------- controls ----------
const setZoom = (zoom) => { state.zoom = zoom; layout(); save(); }; // zoom needs no header-rule update
const STEPS = [25, 33, 50, 67, 75, 90, 100, 110, 125, 150, 175, 200];
const zoomBy = (dir) => { const cur = Math.round(scale * 100); setZoom(dir > 0 ? STEPS.find((s) => s > cur) ?? 200 : STEPS.findLast((s) => s < cur) ?? 25); };
const actions = {
  rotate: () => change({ landscape: !state.landscape }),
  dark: () => change({ dark: !state.dark }, { reload: true }),
  chrome: () => change({ chrome: !state.chrome }),
  realId: () => { change({ realId: !state.realId }, { reload: true }); toast(state.realId ? "Sending your real browser identity" : "Sending the device identity"); },
  reload: () => apply({ reload: true }),
  present: async () => {
    setOpen(false);
    document.body.classList.add("present");
    await document.documentElement.requestFullscreen().catch(() => {});
    layout();
  },
};
const exitPresent = () => {
  if (!document.body.classList.contains("present")) return;
  document.body.classList.remove("present");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  layout();
};
$("rotate").onclick = actions.rotate;
$("dark").onclick = actions.dark;
$("chrome").onclick = actions.chrome;
$("real-id").onclick = actions.realId;
$("reload").onclick = actions.reload;
$("present").onclick = actions.present;
$("present-exit").onclick = exitPresent;
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) exitPresent(); });
$("zoom").onchange = (e) => setZoom(e.target.value === "fit" ? "fit" : +e.target.value);
$("close").onclick = () => send({ type: "sim:close" });
$("ext").onclick = () => url && chrome.tabs.create({ url });
addEventListener("resize", () => state.zoom === "fit" && layout());

addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!panel.hidden) { setOpen(false); trigger.focus(); } else exitPresent(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, select, textarea")) return;
  const run = {
    r: e.shiftKey ? actions.reload : actions.rotate, d: actions.dark, b: actions.chrome, s: shot, p: actions.present,
    "+": () => zoomBy(1), "=": () => zoomBy(1), "-": () => zoomBy(-1), "0": () => setZoom("fit"),
    l: () => addr.focus(), "/": () => setOpen(true), a: () => setOpen(true, true),
  }[e.key.toLowerCase()];
  if (run) { e.preventDefault(); run(); }
});

// ctrl/cmd + wheel (and trackpad pinch, which sends ctrlKey) zooms the device; plain wheel scrolls normally
stage.addEventListener("wheel", (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  setZoom(Math.round(Math.min(200, Math.max(15, scale * 100 * (e.deltaY < 0 ? 1.08 : 1 / 1.08)))));
}, { passive: false });

// Screenshot of the visible devices, cropped from a tab capture (ceiling: only the on-screen part).
async function shot() {
  if (!url) return toast("Load a page first.");
  setOpen(false);
  const r = await send({ type: "sim:capture" });
  if (!r?.dataUrl) return toast("Screenshot failed. " + (r?.error || ""));
  const img = await createImageBitmap(await (await fetch(r.dataUrl)).blob());
  const rs = cards.map((c) => c.frameEl.getBoundingClientRect()), k = img.width / innerWidth;
  const x = Math.max(0, Math.min(...rs.map((b) => b.left))), y = Math.max(0, Math.min(...rs.map((b) => b.top)));
  const w = Math.min(innerWidth, Math.max(...rs.map((b) => b.right))) - x, h = Math.min(innerHeight, Math.max(...rs.map((b) => b.bottom))) - y;
  const c = new OffscreenCanvas(w * k, h * k);
  c.getContext("2d").drawImage(img, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await c.convertToBlob({ type: "image/png" }));
  a.download = `${host()}-${ids().join("+")}${state.landscape ? "-landscape" : ""}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Screenshot saved to Downloads");
}
$("shot").onclick = shot;

// ---------- init ----------
(async () => {
  chrome.storage.local.remove("sim2"); // old global settings (≤ 0.3.0), replaced by per-host profiles
  if (url) await loadProfile(url);
  tabId = (await chrome.tabs.getCurrent())?.id ?? null;
  if (url) setUrl(url); else addr.focus();
  layout();
  await apply({ reload: true });
  setInterval(renderBars, 30000);
})();
