# Dino Nest Defense — Phase 1 DevOps, Security & Deployment Plan

## 1. GitHub Repo & CI/CD Plan (`razikx/dino-nest-defense`)

- **Repository:** Public GitHub repo `razikx/dino-nest-defense` (required for free GitHub Pages hosting; safe for a 100% client-side, zero-secret static game). Default branch: `main`.
- **Auth:** `gh` CLI is already authenticated as `razikx` with `repo` and `workflow` scopes.
- **Toolchain & Determinism:**
  - Node **22 LTS** (`.nvmrc` + `"engines": { "node": ">=22.0.0" }` in `package.json`).
  - Commit `package-lock.json`; CI always uses `npm ci`.
  - Clean `.gitignore` excluding `node_modules/`, `dist/`, `.env*`, `coverage/`, and `.DS_Store`.
- **Required `package.json` Scripts:**
  - `lint`: `eslint .`
  - `typecheck`: `tsc --noEmit`
  - `test`: `vitest run` (unit tests for spline arc-length baking, fixed-timestep simulation/targeting/2x ticks, economy/upgrades/80% sell refund, and `storage.ts` schema validation)
  - `build`: `tsc -b && vite build`
- **CI/CD Workflows (`.github/workflows/`):**
  - **`ci.yml`** (triggers on `push` and `pull_request` to `main`):
    - Minimal permissions: `contents: read`.
    - Concurrency group `ci-${{ github.ref }}` with `cancel-in-progress: true`.
    - Steps: `actions/checkout@v4` → `actions/setup-node@v4` (Node 22, npm cache) → `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test` → `npm run build` → `npm audit --omit=dev --audit-level=high`.
  - **`deploy.yml`** (triggers on `push` to `main` and `workflow_dispatch`):
    - Runs full verify + build job first, then deploys `dist/` to GitHub Pages only when all checks pass.
    - Minimal permissions: `contents: read`, `pages: write`, `id-token: write`.
    - Uses official `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`.

---

## 2. Live HTTPS iPad & iPhone PWA Hosting (GitHub Pages)

- **Live URL:** `https://razikx.github.io/dino-nest-defense/` (HTTPS enforced via GitHub Pages).
- **Subpath (`/dino-nest-defense/`) & Asset Rules:**
  - `vite.config.ts`: Set `base: '/dino-nest-defense/'`.
  - Never use root-absolute `/...` paths for `public/` files in `index.html`, `manifest.webmanifest`, or `sw.js` — use relative `./` paths everywhere.
  - Keep `<canvas>` elements transparent by default in CSS (never apply a global opaque background or `100dvh` rule to `canvas`).
- **Web App Manifest (`public/manifest.webmanifest`):**
  - `name`: `"Dino Nest Defense"`, `short_name`: `"Dino Nest"`
  - `id`: `"/dino-nest-defense/"`, `start_url`: `"./"`, `scope`: `"./"`
  - `display`: `"standalone"`, `orientation`: `"landscape"` (matches iPad/iPhone landscape TD design + portrait rotate nudge)
  - `theme_color` & `background_color`: matched to the jungle/valley backdrop to prevent white flashes on launch.
  - Icons: PNG `192×192`, `512×512`, and `512×512` (`purpose: "maskable"`).
- **iPad & iPhone Safari Meta Tags (`index.html`):**
  - `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />` (enables `env(safe-area-inset-*)` on iPhone notch/Dynamic Island & Home Indicator)
  - `<meta name="apple-mobile-web-app-capable" content="yes" />`
  - `<meta name="mobile-web-app-capable" content="yes" />`
  - `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
  - `<meta name="apple-mobile-web-app-title" content="Dino Nest" />`
  - `<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />`
- **Opaque RGB PNG Icons (`public/`):**
  - `apple-touch-icon.png` (`180×180`), `icon-192.png` (`192×192`), `icon-512.png` (`512×512`), `icon-512-maskable.png` (`512×512`).
  - All 4 icons **must be opaque 8-bit RGB PNGs (no alpha channel)** so iOS/iPadOS never renders transparent pixels as solid black.
- **Service Worker (`public/sw.js`, registered in `src/main.tsx` as `./sw.js` with `scope: './'` in `PROD`):**
  - **Network-first with cache fallback** for navigation/HTML requests (`req.mode === 'navigate'`, trailing `/`, or `.html`) so new deploys reach installed Home Screen PWAs automatically while still working offline.
  - **Cache-first** for same-origin static assets (hashed Vite JS/CSS bundles, manifest, icons).
  - Strictly ignore non-`GET` and cross-origin requests; clean up old cache versions on `activate`.

---

## 3. Kids-App Security & Hygiene Check

### Zero Trackers, Zero Third-Party Requests, Zero Escape Links
- **100% Self-Contained Runtime:** No analytics, no ad SDKs, no error beacons, no Google Fonts CDN, and no external images/audio. All visuals are Canvas/SVG and all SFX are synthesized via Web Audio API.
- **No Outbound UI Links:** Zero external `<a href>` links or `window.open` calls anywhere in the UI so kids cannot accidentally tap out of standalone PWA mode.
- **Strict `<meta>` Content Security Policy & Referrer Policy (`index.html`):**
  ```html
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';"
  />
  <meta name="referrer" content="no-referrer" />
  ```
  - No inline scripts, no `eval`, no `innerHTML` / `dangerouslySetInnerHTML`.

### Minimal Runtime Dependencies & Secrets Hygiene
- **Production `dependencies`:** Strictly **`react` and `react-dom` only** (no Matter.js or other runtime libraries). Keep `vite`, `typescript`, `vitest`, `eslint`, and `@types/*` strictly in `devDependencies`.
- **Zero Secrets:** No tokens, API keys, `.env` files, or personal data in source, git history, or `dist/`.

### Safe `localStorage` Handling (`src/game/storage.ts`)
- **Versioned Key:** Namespace all save data under `dino-nest-defense:v1:save`.
- **Fail-Safe Access:** Wrap storage resolution, `getItem`, and `setItem` in `try/catch` (handles iOS Safari Private Browsing `SecurityError` and `QuotaExceededError`) with silent in-memory fallback.
- **Strict Runtime Schema Validation (`sanitizeSaveData`):**
  - Validate map star ratings (`0..3` integers for valid map IDs only), unlocked maps/modes (whitelisted IDs), unlocked Silly Hats (deduplicated whitelisted hat IDs), equipped Silly Hat (valid unlocked hat ID or `null`), and boolean `muted` flag.
  - Discard/reset malformed or out-of-range fields cleanly without throwing.
- **Zero PII:** Store only numeric star counts, whitelisted game IDs, and mute preference — no names, emails, or free-text fields.

---

## 4. Phase 3/4 Security & Release Gate Criteria
Before pushing to `razikx/dino-nest-defense` and publishing GitHub Pages:
1. `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, and `npm audit --omit=dev --audit-level=high` (0 vulnerabilities) all pass.
2. Static audit verifies CSP + `no-referrer`, zero external URLs/outbound links/unsafe sinks, `react` + `react-dom` only in `dependencies`, safe `storage.ts` validation, transparent `<canvas>`, network-first HTML `sw.js`, and 4 opaque RGB PNG icons.
3. **Juan's explicit direct approval** is confirmed before creating/pushing the public GitHub repository and publishing the live GitHub Pages URL.
4. Post-deploy verification confirms `ci.yml` + `deploy.yml` green and HTTP 200 on `/dino-nest-defense/`, `manifest.webmanifest`, all 4 icons, `sw.js`, and Vite assets.
