# DELETUTO capacity and reliability checks

The local preview completed the test bursts without crashing. At 500 simulated visitors, the slowest 5% took over 16 seconds to fetch the entry files. This result is insufficient to promise fast page loads for 500 people in production.

## Local measurements

Run `npm ci`, `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4188 --strictPort`. In a second terminal run `node scripts/local-load.mjs`.

| Concurrent visitors | Completed | Median | 95th percentile |
| --- | --- | --- | --- |
| 50 | 50 | 2.90 s | 2.92 s |
| 500 | 500 | 16.28 s | 16.37 s |

Each visitor requested one HTML route, the entry JavaScript and the stylesheet in sequence. The script checked HTML asset references and compared asset contents with the build. It used a local Vite preview and a local Node client sharing two CPU cores. These are burst completion times measured from the start of each group. An earlier run alongside browser tests took 28.91 s at the 95th percentile for 500 visitors.

The script skips browser rendering, lazy chunks, media, CDN caching, sign-in, cloud sync and live AI. The deployment cache rule applies only to content-hashed files under `/assets/` and benefits repeat visits. The preview does not apply Cloudflare headers.

## Mentor capacity

Run `npm test` to reproduce the local quota checks. The Cloudflare adapter uses an in-memory SQLite test database with the same reservation SQL. With fresh counters and one request per distinct learner and network, 50 of 50 reservations succeeded. For 500 requests, 300 reservations succeeded and 200 returned HTTP 429. For 50 learners sharing one network address, the hourly check accepted 20 and limited 30. These checks do not measure remote database throughput or completed model responses.

The defaults are 20 requests per network per hour, 40 per network per day, 30 per account per day and 300 per day across the site. Deployment settings can override daily values. Each successful live reply normally uses three model calls including two safety reviews. Even one reply for each of 500 learners would require 500 available daily reservations and around 1,500 model calls. Check provider capacity, budget and shared classroom networks before changing limits.

## Before a large launch

- Verify the shared quota database and authentication configuration on the deployed Cloudflare environment. Confirm that missing configuration disables live coaching and that local practice remains available.
- Use an isolated staging deployment with synthetic accounts to measure real browser loading, sign-in, draft sync and AI queue times. Monitor HTTP 429 separately from timeouts and server errors.
- Check that updated bundles get new filenames and that HTML stays current. Confirm asset caching on the deployed host.
- Check provider spend and quota counters during a gradual rollout. Keep demo guidance available when live capacity is exhausted.

The production dependency audit reported zero known advisories at the time of testing. This review covered selected defensive controls and reliability flows. It does not establish that every bug has been found.
