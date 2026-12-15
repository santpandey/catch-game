# Slip Catch — growth campaign (living document)

Goal: raise itch.io browser plays ≥20% over baseline, in verified steps.
Baseline (16/11–15/12/2026, from owner analytics screenshot): 33 views,
12 browser plays, 0 ratings/collections/comments, 62 impressions/7d, CTR 3.23%.

## Funnel diagnosis (2026-12-15)

impressions(62/7d) → views(33/30d) → plays(12/30d). CTR and view→play (~36%)
are healthy; **impression volume is the bottleneck**. Both historical traffic
spikes (Nov 22–26, Dec 5–9) coincide with updates/devlogs — update cadence is
the proven lever. Engagement signals (ratings/comments/collections) are all
zero — they feed itch ranking; zero engagement caps browse visibility.

## Levers, ranked

1. **Update cadence** — every butler push lands in "recently updated" feeds.
   Weekly meaningful pushes. Channel: `abstash/slip-catch:html5`.
2. **Store page conversion+metadata** — cover GIF, ≥3 screenshots, description,
   genre+tags (index-queue requirements). Dashboard-only: draft paste-ready copy.
3. **Devlogs per release** — write ready-to-paste post with each push.
4. **Game jams** — largest single free traffic source; user submits.
5. **External portals** — GameDistribution/CrazyGames/Kongregate/Newgrounds;
   prepare submission packages (already the agreed strategy).
6. **In-game retention/sharing** — share-score card, onboarding clarity,
   best-score surface: converts zero-engagement into signals + repeat plays.
7. **Measurement** — first-party anonymous beacon (Netlify function): plays,
   session length, catch counts. No fingerprinting, no third-party tracker.

## State log (append-only, newest last)

- 2026-12-15: butler v15.32.0 installed; `npm run deploy-itch` pipeline live.
  First push done: channel html5, upload #21451018, build #2720299 (907KB zip
  replacing the stale 1.25MB manual zip in downloads). **BLOCKER: embed iframe
  on the public page still serves the legacy upload #20812798 — owner must do
  one-time dashboard action: Edit game → mark slip-catch-html5.zip as the
  browser-playable file (optionally delete the old zip). After that, every
  butler push auto-updates what players get.**
- Measurement constraint: itch API exposes no view/play counts; owner
  analytics screenshots + beacon (lever 7) are the measurement channels.

## Verification protocol

Each step: state what shipped, how it is expected to move which funnel stage,
and what measurement will confirm it. No declared victory on a single spike;
use rolling 7d comparisons against the 12-plays/30d baseline.

## Visual audit log

- 2026-12-15: FIXED fascia text overflow — loop guard assumed 430px text width,
  measured ink is 526px at fs42. Now fs36 (ink ~451px) with segment-aware guard;
  verified in-texture and in-game. OPEN artifact: clipped gold "00:1..." text
  visible at sightscreen base center (baked-in texture remnant on boundary
  boards) — investigate crop/paint-out next session. HUD alignment verified fine.
- 2026-12-15 (late): lever-6 audit found share mechanic ALREADY existed
  (navigator.share + clipboard fallback, game-over screen) but shared
  location.href — inside itch iframe that is the dead html-classic.itch.zone
  embed host. FIXED to canonical netlify URL + challenge copy. Devlog API
  research: NO public itch API for devlogs; butler cannot post them; dashboard
  endpoints need session cookies (password) — paste-ready drafts remain the
  path. STILL OPEN: near-miss/new-best pop surfacing, beacon (lever 7),
  "00:1" boundary artifact.
- 2026-12-15 URGENT REGRESSION (top priority next session): stadium texture
  invisible inside itch iframe — hands/GLBs render, HUD works, crowd+stadium
  missing. Diagnosis: boot-prefetch blob-URL handoff fails in itch iframe
  context, most likely itch html-classic CSP img-src blocks blob: for Image
  elements (GLBs use fetch — connect-src passes; texture uses ImageLoader —
  blocked). Explains why everything works locally/Netlify but not in iframe.
  FIX: error-fallback — consume blob URL but on load error retry with direct
  vite asset URL in BOTH stadium.js (line ~96) and main.js GLB loading; also
  consider skipping __bootAssets when embedded cross-origin. VERIFY inside
  real itch iframe after push. NOTE: may affect ALL butler pushes since first
  (boot prefetch shipped in both) — user sees broken game on production NOW.
