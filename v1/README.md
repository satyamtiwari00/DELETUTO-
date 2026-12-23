# DOLOOP by DELETUTO — demo-first V1

**Beyond tutorials. Build it yourself.** A focused static website for beginner web developers. Visitors attempt one real CSS challenge, check measurable criteria, revise, and save proof. There is no login, AI, dashboard, payment, course catalog or backend.

## Why this folder exists

The private repository `satyamtiwari00/DELETUTO-` already runs Vite + React + TypeScript + Tailwind. This self-contained `v1/` project uses that same stack. The legacy app, data, Supabase, existing Cloudflare Pages deployment, and `main` build remain unchanged. Do not replace the production root directory until you have reviewed this V1 and decided how to keep legacy learner access/recovery available.

## Run locally

Node.js 22 or newer is required.

```sh
cd v1                 # omit if you already extracted the standalone v1 folder
npm ci
npm run dev
```

Open the address printed by Vite. The production build and local preview:

```sh
npm run build
npm run preview
npm test
```

This app needs no secrets, environment variables, or paid services.

## Deploy on Cloudflare Pages

Use a temporary preview / separate Pages project for review before replacing the old production deployment. The existing production project should remain on its current configuration until the owner approves migration.

- Connect your GitHub repository and select the V1 branch.
- Framework preset: React (Vite), or None.
- Root directory: `v1` (when deploying from the repository; blank for a repository containing this folder's files at the root).
- Build command: `npm run build`.
- Build output directory: `dist`.
- Node.js: 22 or newer (set `NODE_VERSION=22` if the build environment needs it).
- No environment variables, bindings, database, or functions required.
- Alternatively upload only the already-built `dist/` contents via Direct Upload to a separate preview Pages project.
- Confirm the preview works on mobile; only then decide whether to switch the old live hostname. Preserve existing learner data and access; localStorage is origin-specific and not automatically transferred to a new address. This version uses new namespaced storage keys and never clears old keys. The legacy app's route paths are not part of the V1 deployment.
- Because a Pages Git-integrated project may automatically build branches, check the branch/preview build settings. The existing site still uses its previous root, so an automatic preview from the existing project is not proof that the new V1 was built.

Official reference: https://developers.cloudflare.com/pages/configuration/build-configuration/ and https://developers.cloudflare.com/pages/configuration/monorepos/

## File tree

```
v1/
  public/                  original DOLOOP mark + response security headers
  src/
    assets/                local educational practice photographs and attribution
    data/challenges.ts     all challenge content, starter code, hints and criteria
    components/
      Brand.tsx
      GalleryFrame.tsx
      GalleryDemo.tsx
      ProofCard.tsx
    lib/
      checkGallery.ts       DOM measurements and pure deterministic grading
      storage.ts           namespaced local storage with validation
    App.tsx                landing sections and local waitlist
    styles.css
    main.tsx
  tests/
    checkGallery.test.ts
    browser.py
  package.json
  package-lock.json
  README.md
```

## How the check works

The gallery is rendered at an actual CSS width of 390px, inside a script-disabled sandboxed iframe. Its display scale adjusts to the surrounding page, without changing the actual measurement width. The starter grid requires 474px (220 + 220 + 16 + 18). The checker measures browser card rectangles, gallery/scroll widths, and smallest card gap. It rejects hidden/tiny cards and checks three explicit criteria. Flexible two-column `1fr 1fr` or a one-column layout both work, assuming the spacing meets the criteria. CSS is assigned as style text to a fixed document with an offline-only Content Security Policy, not injected as HTML. No code or user data is sent to an AI service.

The first and subsequent attempts, current draft, hints and saved proof live in a new browser storage namespace. Attempt details retain the most recent 50, and the total counter persists. Proof stores an immutable copy of the passing CSS and the measured result; a new attempt does not delete previously saved proof records. No claims about authorship or certification are made. Copy proof text is supported; when browser clipboard access is unavailable the text is selectable.

The local waitlist validates and stores the email on the device only. The visible success message is accompanied by a disclosure that signup is not sent to a mailing service. The future endpoint integration location is marked in `src/lib/storage.ts` (`saveWaitlist`). A real endpoint and consent/privacy flow would be required before using it to contact people.

## Verification

- `npm run build`: actual TypeScript + Vite production build passed.
- `npm test`: 6 tests covering failure, success, gap, hidden content, geometry and email validation.
- Real Chromium browser smoke tests at 390, 768, and 1440px on locally built static assets with Cloudflare-equivalent Content Security Policy: all passed. No document horizontal overflow; starter measured 474px, 84px overflow; 2 failed and 1 passed criterion; hints progressed; flexible CSS passed 3/3; one column also passed; reduced gap and hidden cards failed; proof saved; copy/fallback; persisted on refresh; invalid and valid email, local-only waitlist persistence; reset preserved earlier proof. No page errors.
- Re-run browser smoke tests: `python -m pip install playwright`, `python -m playwright install chromium`, `python tests/browser.py`. Optional `CHROMIUM_PATH=/path/to/chromium` selects an existing browser binary. Screenshots are written to `tests/screenshots/`.
- The built artifact was tested locally; a real Cloudflare deployment and a physical Android phone were not yet verified. Do not claim production release until a hosted preview and live smoke test pass.

## Manual acceptance checklist

- [x] The hero identifies beginner web development, gives one primary call-to-action, and shows the actual same demo before/after.
- [x] 390px, 768px and 1440px browser viewports: zero document-level horizontal scroll.
- [x] Starter: check shows 474px on 390px and two failed layout criteria.
- [x] Replace fixed columns with `1fr 1fr`: live layout and all three checks pass.
- [x] Single column passes when gap is 12px or greater; 8px fails.
- [x] Save proof generates a real before/after card with date and attempt count.
- [x] Refresh retains proof, attempts, CSS and local waitlist state.
- [x] Invalid email rejected; valid email saved locally and can be removed.
- [x] Navigation targets, FAQ disclosure, editor and controls operate without a backend.
- [ ] Preview deployment on Cloudflare Pages; verify actual hosted response headers.
- [ ] Physical Android check and observed first-time learner completion within two minutes.

Assets: see `src/assets/CREDITS.md`. Project photos are NASA/JSC educational example content within the gallery, no marketing stock hero imagery or NASA endorsement. Inter and JetBrains Mono are locally bundled from Fontsource under their included font licenses; see `public/font-licenses/`.
