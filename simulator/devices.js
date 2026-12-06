// Device catalog. w/h = portrait CSS px, dpr = device pixel ratio,
// frame = CSS frame style (see shared/frames.css), cat = phone | tablet | foldable.
// ponytail: foldables from 2026 use approximate sizes; correct them if you have official specs.
const iosUA = (v, ipad) =>
  `Mozilla/5.0 (${ipad ? "iPad; CPU" : "iPhone; CPU iPhone"} OS ${v} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v.split("_").slice(0, 2).join(".")} Mobile/15E148 Safari/604.1`;
const andUA = (model, tablet) =>
  `Mozilla/5.0 (Linux; Android 14; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 ${tablet ? "" : "Mobile "}Safari/537.36`;

const ios = (id, name, w, h, dpr, v, frame, cat = "phone") =>
  ({ id, name, brand: "Apple", cat, w, h, dpr, platform: "ios", ua: iosUA(v, cat === "tablet"), frame });
const and = (id, name, brand, cat, w, h, dpr, model, frame) =>
  ({ id, name, brand, cat, w, h, dpr, platform: "android", ua: andUA(model, cat === "tablet"), frame,
     hints: { platform: "Android", mobile: cat !== "tablet" } });

const DEVICES = [
  ios("iphone-se", "iPhone SE", 375, 667, 2, "17_5", "iphone-classic"),
  ios("iphone-x", "iPhone X", 375, 812, 3, "16_0", "iphone-notch"),
  ios("iphone-11", "iPhone 11", 414, 896, 2, "16_6", "iphone-notch"),
  ios("iphone-12", "iPhone 12", 390, 844, 3, "17_0", "iphone-notch"),
  ios("iphone-13", "iPhone 13", 390, 844, 3, "17_5", "iphone-notch"),
  ios("iphone-14", "iPhone 14", 390, 844, 3, "17_5", "iphone-notch"),
  ios("iphone-14-pro", "iPhone 14 Pro", 393, 852, 3, "17_5", "iphone-island"),
  ios("iphone-15", "iPhone 15", 393, 852, 3, "17_5", "iphone-island"),
  ios("iphone-15-pro-max", "iPhone 15 Pro Max", 430, 932, 3, "17_5", "iphone-island"),
  ios("iphone-16", "iPhone 16", 393, 852, 3, "18_0", "iphone-island"),
  ios("iphone-16-pro", "iPhone 16 Pro", 402, 874, 3, "18_0", "iphone-island"),
  ios("iphone-16e", "iPhone 16e", 390, 844, 3, "18_3", "iphone-notch"),
  ios("iphone-17", "iPhone 17", 402, 874, 3, "26_0", "iphone-island"),
  ios("iphone-air", "iPhone Air", 420, 912, 3, "26_0", "iphone-island"),
  ios("iphone-17-pro", "iPhone 17 Pro", 402, 874, 3, "26_0", "iphone-island"),
  ios("iphone-17-pro-max", "iPhone 17 Pro Max", 440, 956, 3, "26_0", "iphone-island"),
  ios("iphone-17e", "iPhone 17e", 390, 844, 3, "26_0", "iphone-notch"),
  ios("iphone-18-pro", "iPhone 18 Pro", 402, 874, 3, "26_0", "iphone-island"),
  ios("iphone-18-pro-max", "iPhone 18 Pro Max", 440, 956, 3, "26_0", "iphone-island"),
  ios("iphone-duo", "iPhone Duo (cover)", 360, 800, 3, "26_0", "iphone-island", "foldable"),
  ios("iphone-duo-open", "iPhone Duo (open)", 700, 840, 3, "26_0", "fold-open", "foldable"),

  and("pixel-6", "Pixel 6", "Google", "phone", 412, 915, 2.625, "Pixel 6", "android-punch"),
  and("pixel-7", "Pixel 7", "Google", "phone", 412, 915, 2.625, "Pixel 7", "android-punch"),
  and("pixel-8", "Pixel 8", "Google", "phone", 412, 915, 2.625, "Pixel 8", "android-punch"),
  and("pixel-8-pro", "Pixel 8 Pro", "Google", "phone", 448, 992, 2.625, "Pixel 8 Pro", "android-punch"),
  and("galaxy-s22", "Galaxy S22", "Samsung", "phone", 360, 780, 3, "SM-S901B", "android-punch"),
  and("galaxy-s23", "Galaxy S23", "Samsung", "phone", 360, 780, 3, "SM-S911B", "android-punch"),
  and("galaxy-s24", "Galaxy S24", "Samsung", "phone", 360, 780, 3, "SM-S921B", "android-punch"),
  and("galaxy-s24-ultra", "Galaxy S24 Ultra", "Samsung", "phone", 384, 824, 3.75, "SM-S928B", "android-punch"),
  and("oneplus-11", "OnePlus 11", "OnePlus", "phone", 412, 919, 3, "CPH2449", "android-punch"),
  and("xiaomi-13", "Xiaomi 13", "Xiaomi", "phone", 393, 873, 2.75, "2211133C", "android-punch"),

  and("fold-8", "Galaxy Z Fold8 (cover)", "Samsung", "foldable", 344, 882, 2.625, "SM-F976B", "fold-cover"),
  and("fold-8-open", "Galaxy Z Fold8 (open)", "Samsung", "foldable", 768, 900, 2.6, "SM-F976B", "fold-open"),
  and("flip-8", "Galaxy Z Flip8", "Samsung", "foldable", 360, 780, 3, "SM-F776B", "flip"),
  and("pixel-fold-open", "Pixel 11 Pro Fold (open)", "Google", "foldable", 700, 840, 2.6, "Pixel Fold", "fold-open"),
  and("razr", "Motorola Razr (2026)", "Motorola", "foldable", 412, 914, 2.6, "motorola razr", "flip"),

  ios("ipad", "iPad (A16)", 820, 1180, 2, "26_0", "tablet", "tablet"),
  ios("ipad-mini-2026", "iPad mini (2026)", 756, 1158, 2, "26_0", "tablet", "tablet"),
  ios("ipad-mini", "iPad mini (2021)", 744, 1133, 2, "17_5", "tablet", "tablet"),
  ios("ipad-air-m4-11", "iPad Air 11\" (M4)", 820, 1180, 2, "26_0", "tablet", "tablet"),
  ios("ipad-air-m4-13", "iPad Air 13\" (M4)", 1024, 1366, 2, "26_0", "tablet", "tablet"),
  ios("ipad-air", "iPad Air (2022)", 820, 1180, 2, "17_5", "tablet", "tablet"),
  ios("ipad-pro-m5-11", "iPad Pro 11\" (M5)", 834, 1210, 2, "26_0", "tablet", "tablet"),
  ios("ipad-pro-11", "iPad Pro 11\" (2022)", 834, 1194, 2, "17_5", "tablet", "tablet"),
  ios("ipad-pro-13", "iPad Pro 13\" (M4/M5)", 1032, 1376, 2, "26_0", "tablet", "tablet"),
  and("tab-s9", "Galaxy Tab S9", "Samsung", "tablet", 800, 1280, 2, "SM-X710", "tablet"),
];

// Release year per device; the list is sorted newest first (stable, so ties keep the order above).
const YEAR = {
  "iphone-se": 2022, "iphone-x": 2017, "iphone-11": 2019, "iphone-12": 2020, "iphone-13": 2021, "iphone-14": 2022,
  "iphone-14-pro": 2022, "iphone-15": 2023, "iphone-15-pro-max": 2023, "iphone-16": 2024, "iphone-16-pro": 2024,
  "iphone-16e": 2025, "iphone-17": 2025, "iphone-air": 2025, "iphone-17-pro": 2025, "iphone-17-pro-max": 2025,
  "iphone-17e": 2026, "iphone-18-pro": 2026, "iphone-18-pro-max": 2026, "iphone-duo": 2026, "iphone-duo-open": 2026,
  "pixel-6": 2021, "pixel-7": 2022, "pixel-8": 2023, "pixel-8-pro": 2023, "galaxy-s22": 2022, "galaxy-s23": 2023,
  "galaxy-s24": 2024, "galaxy-s24-ultra": 2024, "oneplus-11": 2023, "xiaomi-13": 2023,
  "fold-8": 2026, "fold-8-open": 2026, "flip-8": 2026, "pixel-fold-open": 2026, "razr": 2026,
  "ipad-mini": 2021, "ipad-air": 2022, "ipad-pro-11": 2022, "ipad-pro-13": 2025,
  "ipad": 2025, "ipad-mini-2026": 2026, "ipad-air-m4-11": 2026, "ipad-air-m4-13": 2026, "ipad-pro-m5-11": 2025, "tab-s9": 2023,
};
DEVICES.forEach((d) => (d.year = YEAR[d.id]));
DEVICES.sort((a, b) => b.year - a.year);

const deviceById = (id) => DEVICES.find((d) => d.id === id) || DEVICES.find((d) => d.id === "iphone-17");

// ponytail: self-check, run `node simulator/devices.js`
if (typeof require !== "undefined" && require.main === module) {
  const seen = new Set();
  for (const d of DEVICES) {
    console.assert(d.w > 0 && d.h > 0 && d.dpr > 0 && d.ua && d.frame && d.year, d.id);
    console.assert(!seen.has(d.id), "duplicate " + d.id);
    seen.add(d.id);
  }
  console.log(DEVICES.length + " devices ok");
}
