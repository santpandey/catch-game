// Post-build preload injection: the heavy assets (stadium texture, hand
// GLBs) are discovered only when the JS bundle executes — a serialized
// waterfall that costs seconds on slow connections. Injecting preload
// links makes them download in parallel with the bundle. Runs after vite
// build because the hashed filenames only exist then. Idempotent.
import fs from "node:fs";
import path from "node:path";

const DIST = "dist";
const htmlPath = path.join(DIST, "index.html");
if (!fs.existsSync(htmlPath)) {
  console.error("dist/index.html missing — run vite build first");
  process.exit(1);
}

const pick = (dir, re) => {
  const full = path.join(DIST, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => re.test(f));
};

const webps = pick("assets/images", /^stadium-.*\.webp$/);
const glbs = pick("assets/models", /^xr-hand-.*\.glb$/);

// Boot prefetch with handoff: link-rel-preload was tried and REJECTED
// (consumer requests fired ~70ms later failed matching and everything
// downloaded twice — verified 1,115KB for 556KB of assets), and plain
// duplicate fetch+img was REJECTED too (in-flight coalescing does not
// happen even with immutable cache headers — same 1,115KB). What works
// in every browser: fetch each heavy asset ONCE here, hand the game a
// blob: URL via window.__bootAssets promises, and the game's own loaders
// consume the blob URL — zero second network request, deterministic.
const entries = [];
for (const f of webps) entries.push(["stadium", `./assets/images/${f}`]);
const glbL = glbs.find((f) => f.includes("left"));
const glbR = glbs.find((f) => f.includes("right"));
if (glbL) entries.push(["glbLeft", `./assets/models/${glbL}`]);
if (glbR) entries.push(["glbRight", `./assets/models/${glbR}`]);

const lines = entries
  .map(
    ([k, u]) =>
      `window.__bootAssets.${k}=fetch("${u}").then(r=>r.blob()).then(b=>URL.createObjectURL(b)).catch(()=>undefined);`,
  )
  .join("");
const tags = [`<script>window.__bootAssets={};${lines}</script>`];

let html = fs.readFileSync(htmlPath, "utf8");
if (html.includes("__bootAssets")) {
  console.log("preload tags already present — skipping");
  process.exit(0);
}
if (!tags.length) {
  console.log("no preload targets found — skipping");
  process.exit(0);
}
html = html.replace("<canvas", `    ${tags.join("\n    ")}\n    <canvas`);
fs.writeFileSync(htmlPath, html);
console.log(`injected ${tags.length} preload tags`);
