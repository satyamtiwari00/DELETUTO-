# DELETUTO

**Beyond tutorials. Build it yourself.**

Try a real task in web development, communication or UI/UX design. Check your draft, revise one detail and save both versions to show what changed. Practice feedback is not certification.

See [Brand and release checklist](docs/deletuto.md) for the rollout and compatibility notes.

## What works today (MVP)

| Area | What is implemented |
| --- | --- |
| Skills | 10 domains, 36 subskills, 25 practical challenges (Beginner, Intermediate, Advanced) in local JSON |
| Flow | Dashboard → Explore → Skill details (subskill, difficulty) → Challenge details → Workspace → Submission → Evaluation → Revise or Complete → Portfolio |
| Workspace | Brief, step checklist, deliverables, author-written progressive hints, private notes, embedded AI Mentor |
| AI Mentor | Chat with history, modes (ask, explain simply, debugging, project guidance), 3-level progressive hints, automatic English/Hindi/Hinglish replies with a saved override in Mentor preferences, loading, error and retry states, labelled demo mode |
| Submission | Project link, written explanation, evidence description, AI-use disclosure, deliverable check, rubric self-assessment, validation, draft autosave |
| Evaluation | Rule-based check (always available) plus optional AI feedback on the submitted text; transparent rubric, strengths, gaps, suggestions, revision loop with versions |
| Portfolio | Completed projects, skills practised, evidence, feedback, visibility control, copy as Markdown, print |
| Quality | localStorage persistence with corruption and blocked-storage handling, empty / loading / error states, keyboard and screen-reader support, responsive layout |

## Level 1: Guided

Start at `/level-1`. Choose one of three first projects: **build a study checklist**, **write and test a support triage prompt**, or **design and test an event poster**. The goal is one complete loop: follow the steps, use a hint if needed, submit evidence, use the feedback to revise, then save one project to your portfolio. The Level 1 page links back to your current stage, including completed projects. Existing projects and browser storage are unchanged.

Level 1 does not require a live DELETUTO AI mentor. Rule-based feedback checks the written submission and self-assessment; it does not run code, check external links, independently grade the artifact, or award a certificate. Progress is local to the current browser. The applied AI project needs access to a chat tool to run its prompt tests.

To run the browser smoke check locally, start `npm run dev`, then run `python -m pip install playwright`, `python -m playwright install chromium`, and `python tests/browser/guided.py`. You can set `DOLOOP_TEST_URL` to target a preview build instead.

### Applied AI practice lab

The Level 1 support-triage challenge includes an English practice lab under **AI response check**. Students run their own instructions against six synthetic cases in an AI tool of their choice, paste the structured response, and compare the first valid run with the latest. Feedback is case-specific: it checks both category and priority, including a misleading urgency flag, an ambiguous message, and wording that tries to redirect classification. The check is deterministic in the browser. Only small outcome summaries are stored; pasted text is not persisted or sent by the lab. A learner can attach the result to their existing submission draft without erasing their own notes. The report is practice evidence, not independent proof of prompt authorship or general accuracy.

### Local evidence files

A submission can keep up to three PNG, JPEG, WebP or PDF files (up to 4 MiB each; 60 MiB across this browser). Files stay on this site in IndexedDB. Images have an optional preview; PDFs download only. The app does not send files to a mentor, grade their contents, or include them in JSON export or printed summaries.

A revision starts with the previous version’s attachments. Removing or replacing a file affects only the current draft; completed project pages let you download evidence from each version. Use Settings → Delete all data to remove attachments and the rest of the local data. Download files before clearing browser data or moving devices.

## Roadmap (not built, so not claimed)

- Live web research for current documentation (needs a search provider and its own server route)
- Accounts, cloud sync and public portfolio links (Supabase is the intended backend)
- Evaluation that reads the actual project (opens links, runs tests), instead of judging the written submission
- Code sandbox and execution inside the workspace
- Streaming mentor replies, durable server-side rate limiting
- Peer review, cohorts, more challenges and domains, light theme

## Quick start

Requires Node 18.18 or newer.

```bash
npm install
npm run dev
```

Open the printed local address. Without an API key the mentor shows a simple unavailable message and offers a labelled **demo mode**. Nothing is faked.

To use the live mentor locally, create `.env.local` (git-ignored):

```bash
NVIDIA_NIM_API_KEY=your-key-here
```

Live requests also require Google sign-in. Set `VITE_DOLOOP_SUPABASE_URL` and `VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY` in both the build and function runtime. Configure the [account callback](docs/landing-account.md) and apply the Supabase migrations in order for the role check. Use only the project's public URL and publishable key. Restart `npm run dev`. The dev server and preview use the same session checks as Vercel and Netlify.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with the `/api/mentor` route |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run preview` | Serve the build locally, including `/api/mentor` |
| `npm test` | Unit tests for the API handler and evaluation logic |

## AI Mentor architecture and security

```
Browser (React)                       Server (Vercel function)                 Provider
MentorChat → services/mentor ──POST──▶ api/mentor.ts → _lib/mentorCore.ts ──▶ NVIDIA NIM
   server provider | demo provider        validate → rate limit → prompt          /chat/completions
```

- **Endpoint:** `POST /api/mentor` (root `api/` folder, Vercel Serverless Function). `GET /api/mentor` returns only `{ "configured": true | false }`.
- **Provider:** NVIDIA NIM, base URL `https://integrate.api.nvidia.com/v1`, model `nvidia/nemotron-3-ultra-550b-a55b`, called at `{base}/chat/completions` (OpenAI-compatible request format).
- **Key handling:** read from `process.env.NVIDIA_NIM_API_KEY` on the server. Keep the provider key out of all `VITE_` variables. The key is never logged or returned. Upstream error bodies are never forwarded to the client. Only the failure kind is logged.
- **Validation:** Mentor language accepts auto (default), en, hi or hinglish; mode and hint level are allow-listed. Messages need a valid role and non-empty text, with limits of 6 messages, 2,000 characters per user message and 4,000 per assistant message, 16,000 in total, and 64 KB per request. The system prompt is built on the server, so a client cannot override the mentor's rules.
- **Rate limiting:** Vercel and Netlify allow 20 requests per hour per IP and 20 per verified account per instance, with `Retry-After`. This is **best effort**: serverless instances do not share memory. For hard guarantees add Vercel Firewall rate limiting or a shared store.
- **Errors:** missing key returns `503 not_configured`. Bad input returns 400. Provider auth, rate limit, timeout and network failures each map to a distinct safe message. Learners see short, actionable messages rather than provider details.
- **Honest limits:** the model cannot browse, open links or run code, and its prompt says so. Debugging mode asks for the code and error first and never claims to have run anything. Hint levels are enforced by prompt and are guidance, not a hard guarantee.
- **Provider independence:** the client uses a `MentorProvider` interface (`src/services/mentor`), and the server uses an `UpstreamProvider` interface. Swapping the model provider means writing one new provider object.
- **Overrides (optional):** `NVIDIA_NIM_MODEL` and `NVIDIA_NIM_BASE_URL`. If the default model is not enabled for your NVIDIA account, set `NVIDIA_NIM_MODEL` to one that is.

## Deploy to GitHub and Vercel

1. Create a repository and push:
   ```bash
   git init && git add -A && git commit -m "DELETUTO MVP"
   git branch -M main
   git remote add origin https://github.com/<you>/doloop.git
   git push -u origin main
   ```
   `.gitignore` already excludes `node_modules`, `dist`, `.env` and `.env.*`.
2. In Vercel choose **Add New → Project**, import the repository. The Vite preset is detected: build command `npm run build`, output `dist`.
3. Open **Settings → Environment Variables** and add `NVIDIA_NIM_API_KEY` (Production and Preview). Do not add a `VITE_` prefix.
4. Set both Supabase variables above and deploy. Sign in with Google before testing a live reply.
5. Check `https://<your-app>/api/mentor`. It should return `{"configured":true}`. Then ask the mentor a question in a workspace.

`vercel.json` rewrites all non-API routes to `index.html` (client routing), sets `maxDuration: 60` for the function, and adds basic security headers. If your plan limits function duration below 60 seconds, lower that value.

Static hosts without serverless functions (GitHub Pages, plain Netlify drop) can run everything except the live mentor. The app detects this and says so.

## Project structure

```
api/
  mentor.ts            Vercel function entry
  _lib/mentorCore.ts   validation, prompts, rate limiter, NIM provider, handler
src/
  data/                domains.json, challenges.json (seed data)
  store/AppStore.tsx   state + localStorage persistence
  services/mentor/     provider interface, server provider, demo provider
  lib/                 rule-based and AI evaluation, helpers
  components/          UI kit, AppShell, MentorChat, LoopStages
  pages/               one file per screen
tests/                 vitest unit tests
```

Adding a challenge means adding an object to `src/data/challenges.json`. Criterion weights must sum to 100 and each challenge needs exactly 3 hints (the unit tests check this).

## How evaluation works

1. **Rule-based check** runs instantly on submit. It takes the learner's own 1 to 4 rubric ratings and **caps** them using completeness signals (deliverables ticked, evidence present, explanation length). It does not read the project, and the result says so.
2. **AI feedback** (optional) sends the explanation, evidence description, deliverable checklist and rubric to the mentor service and asks for per-criterion scores as JSON. The reply is parsed and clamped, and rejected if it does not match the rubric. The model cannot open the link, so it judges the written submission. When present, the AI result decides pass or revise.
3. **Pass** means at least 70% overall and at least 2 out of 4 on every criterion. Failing leads to Revise (workspace shows what to improve, answers are pre-filled) and resubmission as the next version.

## Data and privacy

Everything is stored in the browser's `localStorage` under `doloop:v1`. Mentor questions and, for AI feedback, submission text go to your server function and on to the model provider. Settings has JSON export and delete-all. Unreadable saved data is backed up under `doloop:v1:backup` and the app starts fresh with a visible notice.

The persistence code is isolated in `src/store/AppStore.tsx`. Moving to Supabase means replacing its load and save functions with a repository layer. That adapter is not written yet.

## Testing status

- `npm test`: 21 unit tests (request validation, prompt building, missing-key error, rate limiting, upstream error mapping, key never present in logs or responses, rubric scoring, AI reply parsing).
- Browser end-to-end run (Playwright): skill → subskill → difficulty → challenge → start → hints → mentor error and demo mode → submission validation → draft survives reload → evaluation → completion → portfolio → persistence; revision loop to version 2; mobile menu without horizontal overflow; zero console errors.
- The live server path was exercised against a **local mock** that imitates an OpenAI-compatible endpoint, including AI evaluation parsing.
- **Not tested:** a real call to NVIDIA NIM. No key was available while building, so it is unverified that the model name is enabled for your account and that its replies parse well in practice. Test it once after deploying.
- Not done: an actual deployment to Vercel (the function follows Vercel's documented Node function format, but this was not run there), an automated accessibility audit, and testing on Safari and real phones.

For design references and theme tokens, see [Interface theme](docs/interface-theme.md).

The **Data practice path** links guided chart practice, a one-hint independent brief, and a no-written-hints transfer brief. The two new stages have a browser-only dataset check; it does not inspect charts, code, or written reasoning.
