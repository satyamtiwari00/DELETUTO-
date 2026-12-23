# DELETUTO — Stitch design preview

This branch adapts the founder-provided 10-screen Stitch export. It deliberately does not replace the existing React application with exported standalone HTML. It uses the supplied visual design language while rendering live challenge records and real saved user state.

## Screen mapping

| Stitch screen | Existing React route |
| --- | --- |
| Landing | / |
| Sign in / sign up | /account, /account?mode=signup |
| Overview | /app |
| Learning Paths | /explore |
| Challenge Catalog | /challenges |
| Challenge Workspace | /workspace/:id |
| AI Mentor | /mentor |
| My Evidence | /portfolio |
| Progress | /progress |
| Settings | /settings |

The prior Level 1–3 progression rows and three released free paths are still accessible; other skills remain Coming Soon. No duplicate free web sidebar shortcut. No fake evidence, scores, names or activity from the mockups is inserted. The original DELETUTO wordmark remains in use rather than the synthetic placeholder in the export. Shared light/dark tokens follow the export (blue #2563EB / #60A5FA, white/carbon surfaces, Inter and JetBrains Mono, 6/8/12px corners). Error text shades are chosen for legibility. Fonts and icons are bundled locally; the exported CDN and external font scripts are not imported.

Existing auth, owner authorization, database, AI request limits, privacy consent, localStorage keys, workflow logic, files, exports and recovery remain in place. Only the stale hourly rate-limit test expectation is corrected to match the already-deployed behavior (security code is unchanged). Preview deployment can run in guest mode without production service bindings; sign-in is visibly unavailable there. Production should not be switched until the founder has reviewed the preview, and production OAuth and signed-in sync are rechecked after any future launch.

## Verification
- `npm ci`, `npm run build`, and `npm test`.
- `CHROMIUM_PATH=/path/to/chromium DOLOOP_TEST_URL=<preview-url> python tests/browser/stitch_preview_2026_12_24.py` exercises light/dark screens, 390/768/1440 viewport widths, navigation, actual challenge checks and saved draft persistence.
- Re-run `tests/browser/interface_theme.py`, `tests/browser/free_paths.py`, and `tests/browser/stitch_practice.py` on a local build.
