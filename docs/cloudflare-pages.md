# DELETUTO on Cloudflare Pages

Build with Node 22 or later using `npm run build` and publish `dist`. The Mentor endpoint uses `functions/api/mentor.ts`. Keep the existing Supabase sign-in settings, the `MENTOR_LIMITS` D1 binding and the `AI` Workers AI binding. The status check uses no inference. Without the AI binding, Pages offers local demo guidance. Pages ignores external model keys.

## Avoiding AI charges

Confirm **Workers Free** on the account before deploying. A free domain plan alone does not establish the Workers plan. [Cloudflare pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) lists 10,000 free Neurons daily, shared across the account. Workers Free stops at the allowance. Workers Paid can charge for overages. Keep paid upgrades and gateway billing off.

The app reserves up to 9,000 estimated Neurons per UTC day across instances sharing the same D1 database. Each call reserves its budget atomically using input bytes, a template margin, maximum output tokens and the published model rates. This deliberately overestimates typical short messages. Failed calls also keep their reservations. Usage by other apps, separate databases, provider accounting and price changes can affect actual totals. Check pricing before changing models. The app counter cannot enforce an account-wide billing limit.

The existing hourly and daily request limits still apply. Set `MENTOR_DAILY_MAX` to 0 to pause inference. When the allowance runs out, chat offers local demo guidance. No automatic provider retries occur.

## Model selection

- Granite 4.0 H Micro handles both safety checks and basic questions, explanations and hints with English explicitly selected.
- Gemma 4 26B A4B handles automatic language matching, Hindi, Hinglish, debugging, project guidance and evaluations. Extended thinking is disabled to limit output tokens.
- Only sending a question, choosing a starter or hint, retrying, or requesting an evaluation triggers inference. Chat can include up to six messages and the challenge brief. Local evidence files stay on the device.

Run `npm test` for mocked routing and SQLite quota checks. The client tests use synthetic accounts and simulated AI responses. Before release, verify model quality with representative Hindi, Hinglish, debugging and rubric examples on a confirmed free account.
