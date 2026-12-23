# DELETUTO release checklist

Baseline [7efec47](https://github.com/satyamtiwari00/DOLOOP/commit/7efec478996b01c8fcacd0577300e7b3b70508b8) on [Cloudflare Pages](https://doloopskill.pages.dev). Keep the current project and host.

## Identity

- [x] Use Concept 03 primary artwork on white, light lettering on dark surfaces, the blue symbol in compact navigation and the angular monochrome logo for print.
- [x] Use the simplified glyph in the browser tab and the app tile for bookmarks. Use Inter for UI, JetBrains Mono for code and #2B63EA for actions on white. Respect previously saved theme choices.
- [x] Introduce the platform with “Beyond tutorials. Build it yourself.” Show how specific feedback improves a real draft.
- [x] Update account screens, learner workspace, feedback, mentor, exported filenames, support pages and search metadata. Preserve contacts until replacements are working.
- [ ] Record any outstanding name or logo conflicts. Owner reports a name search. Independent trademark clearance remains unverified.

## Release and recovery

- [x] Keep storage keys, export schema, IDs, existing authentication settings and URL unchanged. Recognize past generated reports when refreshing feedback. Leave original work untouched.
- [x] Check the production build and the local browser tests. Run npm test, npm run build and npm run preview. Point DOLOOP_TEST_URL at the preview, then run python tests/browser/deletuto.py and python tests/browser/guided.py with Playwright and Chromium.
- [ ] Confirm production deployment matches the merged SHA. Recheck Google login and logout, overview, mentor failure and retry, and opening existing proof. Verify rate limiting and backups independently.
- [ ] If the release fails, restore the previous successful Pages deployment above and revert the rebrand commit. Never clear learner storage during rollback.
- [ ] Review completion in a user test. Ask a beginner to finish Level 1, explain one revision and reopen proof. Record completion, revision and recovery separately without collecting their work.

## Owner tasks

- [ ] Update the existing Instagram profile and avatar. Keep the current support inbox reachable. Verify the new address and handle before replacing public links, mail templates and structured data.
- [ ] Review the Google sign-in display name, support details and logo. Keep current callback URLs while the host stays the same.
- [ ] Inspect the existing Search Console property after publication. Check the home page title and favicon on a fresh visit. Existing sitemap paths are unchanged.
- [ ] Publish the announcement after verification. The social copy below is a draft.

**Profile name** DELETUTO | Practical Skills

**Bio** Stuck after the tutorial? Try a real task, get feedback and show what changed. Web development, communication and UI/UX.

**Announcement** DOLOOP is now DELETUTO. Your practice link stays the same. Open it in the browser you used before to find your local work. Try a task, revise one detail and save both versions.

## Deferred domain work

No domain purchase, DNS changes, new OAuth origins or redirects in this release. Before any future move, test recovery with synthetic work on both origins. The current JSON recovery tool restores some workspace data only. It cannot transfer all submissions, journals or evidence files. Keep the old origin available until learners can retrieve their work. Then update canonical links, redirects, sitemap and Search Console together.
