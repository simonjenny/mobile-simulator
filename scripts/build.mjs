// node scripts/build.mjs [chrome|firefox|all]  ->  dist/<target>/ (extension files + merged manifest.json)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const FILES = ["background.js", "content", "simulator", "shared", "icons"]; // icons/src (SVG sources) is skipped below
const TARGETS = ["chrome", "firefox"];

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
// Objects merge recursively; arrays and scalars from the override replace.
const merge = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) =>
  [k, k in b ? (isObj(a[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k]) : a[k]]));
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

const arg = process.argv[2] || "all";
const targets = arg === "all" ? TARGETS : [arg];
if (!targets.every((t) => TARGETS.includes(t))) {
  console.error("Usage: node scripts/build.mjs [chrome|firefox|all]");
  process.exit(1);
}

for (const t of targets) {
  const out = `dist/${t}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of FILES) cpSync(f, `${out}/${f}`, { recursive: true, filter: (s) => !s.replaceAll("\\", "/").includes("icons/src") });
  writeFileSync(`${out}/manifest.json`, JSON.stringify(merge(json("manifest.base.json"), json(`manifest.${t}.json`)), null, 2) + "\n");
  console.log(`built ${out}`);
}
