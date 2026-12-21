# Stitch reference implementation

This change adapts the owner's DOLOOP Stitch export to the existing React app. The export HTML is reference material only: the app does not load its sample learner records, externally hosted scripts, or inert controls. The supplied periwinkle DOLOOP mark is used locally with light and dark variants.

| Reference screens | Working DOLOOP entry points |
| --- | --- |
| Landing | `/` opens directly to the mobile-first hero, worked challenge example, interactive five-stage loop, practice domains and before/after proof. No laptop video or intro overlay is loaded. |
| Sign in and sign up | `/account` and `/account?mode=signup` use Supabase Google sign-in and retain the account gate before `/journey`. |
| Desktop and mobile dashboard | `/app` shows actual recent/resumable work and challenge links. |
| Challenge catalog, learning paths and Level 1 | `/challenges`, `/explore` and `/level-1` use the existing live catalog and guided path. |
| Desktop and mobile workspace | `/workspace/:id` uses the challenge's actual brief, criteria, notes, attempts and mentor context. |
| Feedback, revision and completion | `/submit/:id` and `/evaluation/:id` use the actual submission, check and revision states. |
| Before and after, evidence | `/portfolio/:id` and `/portfolio` use saved project attempts and evidence. |
| Progress | `/progress` summarizes browser-local workspace activity, not the separate Web Pilot history. |
| Desktop and mobile AI Mentor | `/mentor` shares the functional composer, scoped context, retry, stop and offline/demo behavior. |
| Settings | `/settings` keeps profile, appearance, sign-out, local backup and confirmed deletion. |

## Scope and verification

- Account screens deliberately use real Google sign-in rather than showing nonfunctional email/password fields. Public email/password sign-up was not configured; reliable outbound confirmation requires a production email setup.
- Existing local practice data stays in its current storage. Sign-in does not upload or sync it across devices.
- Levels 2 and 3 link to real difficulty-filtered challenges; they are not described as fully authored curricula.
- Automatic checks, practice history and mentor/demo guidance remain separately labelled. Live mentor responses require a server provider; demo is usable without one.
- No dummy learners, evidence rows, completions, or scores are included.
- Preview must pass a real Google sign-in round trip before production promotion. The same Supabase allowlisted preview host is reused.
