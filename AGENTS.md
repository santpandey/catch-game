# Slip Catch — agent notes

## Commands

- `npm run dev` — Vite dev server (default port 5173)
- `npm run build` — production build to `dist/`
- `npx vite preview --port 4173` — serve the production build
- `npm run convert-images` — repaint + convert `assets/stadium.png` → `assets/stadium.webp` (sharp; crop + fascia paint-out)
- `npm run generate-icons` — rasterize the ball SVG → all `public/icons/` tiles (extension, PWA 192/512, maskable, apple-touch)
- `npm run generate-og` — regenerate `public/og-image.jpg` (1200×630 share card) from `assets/stadium.webp`
- `npm run generate-itch` — generate itch.io cover → `store-assets/itch-cover-630x500.png`
- `npm run package-itch` — build + zip `dist/` contents → `slip-catch.zip` (itch.io HTML5 upload; index.html at zip root)
- `npm run deploy-itch` — build + zip + push to itch.io (`abstash/slip-catch:html5`) via butler (`~/.local/bin/butler`, v15). Auth resolution order: `$BUTLER_API_KEY` env → `~/.config/itch/api-key` file → `butler login` creds. Key must never enter git or chat.
- `npm run capture-store` — Playwright WebKit (headless) screenshot capture → `store-assets/` (needs `npx vite preview --port 4173`; env `BASE_URL`; engine in `~/Library/Caches/ms-playwright`, not a system browser install)
- `node cdp-profile.js <url>?debug 15` — FPS/long-task/heap profile via CDP (Chromium-only; do not use, see browser notes)

Deploy: Cloudflare Pages — `npx wrangler pages deploy dist --project-name=slip-catch` (OAuth login done on this machine; if expired, `npx wrangler login`). Live at https://slip-catch.pages.dev. CI: GitHub Actions (.github/workflows/deploy-pages.yml) auto-deploys on push to master. Headers in public/_headers. Legacy: the Workers static-assets deploy and its flaky git-integration CI were deleted Nov 2026 — Pages is the only deployment. Netlify retired (bandwidth-capped).

## Browser notes

USER RULE: do NOT launch Chrome or Edge. The user removed Chrome because test
browsers were slowing the laptop. Use **Firefox only**
(`C:\Program Files\Mozilla Firefox\firefox.exe`), start at most ONE instance,
reuse it for every test (navigate the existing tab, do not open new
processes/tabs), and close it when done. Never touch the user's own Firefox
windows. Never `taskkill /T` unidentified process trees; kill only PIDs you
launched. Stop any dev/preview servers you start when finished.

## Debug flags

- `?debug` — FPS logging, `window.__debug` handle, keys W (wave), F (flash burst), M (board message)
- `?shot` — skip title, straight into play
- `?shot=title` — stay on title / attract mode
- `?shot=promo` — attract scene with all DOM UI hidden (store screenshots)
- `node tools/capture-reel.mjs <outdir> <seconds> [catchesJump] [errorRate] [overlays.json]` — record portrait (1080x1920) gameplay video for social reels; scripted autopilot drives catches (errorRate ~0.45 produces natural drops), overlays.json adds timed text. Needs dev server (CAPTURE_PORT env, default 5173). Convert webm→mp4: `ffmpeg -i x.webm -ss 2.6 -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart -an out.mp4`

## Catch/drill tuning reference (post thumb-saga state)

- Catch detection: planar distance at the hand plane, radius 0.19, tight
  z-window [HANDS_Z - 0.25, HANDS_Z + 0.4]. The one-sided z-gate was the
  phantom-catch root cause — never widen it without a lower bound.
- Ball visual scale 0.75 (physics body separate, unchanged).
- Ball anchor in cup: ANCHOR_PALM 0.08, ANCHOR_UP 0.025 — deep smothered catch.
- HAND_SCALE 1.3, CUP_YAW 30 deg, thumb pose via baked local quaternions
  (direction-targeted; thumbs parallel to index fingers, slight inward tilt).
- Bat: horizontal, handle left; twist-hold recoil (16deg, holds 2.5s).
- IMPORTANT verification lesson: in-page pose edits are overwritten by the
  animation loop before screenshots render — only baked file changes can be
  verified visually. Polling slower than frame rate aliases the fast ball —
  instrument with requestAnimationFrame inside the page instead.

## Pre-deploy verification (mandatory before any push/deploy)

No commit may be pushed and no build deployed until the game is verified
running — headlessly, by observation — in EVERY context it serves in:

1. **Direct visit** — `vite preview` of the production build: play state
   reached, stadium+crowd visible, hands visible, ball flying, zero page errors.
2. **Embedded iframe (itch.io)** — the PRIMARY player surface, and a different
   security context (sandbox/CSP/opaque origin): blob URLs, service workers,
   fetch and storage behave differently than direct visits. After any butler
   push, load https://abstash.itch.io/slip-catch headlessly, click Run game,
   verify the full scene renders. A feature verified only locally or on
   Netlify/Cloudflare is NOT verified — the 2026-12-15 regression (invisible
   stadium in the itch embed) shipped exactly this way.
3. If a context cannot be automated, disclose it and ask the user to eyeball
   before pushing — never assume parity across contexts.
