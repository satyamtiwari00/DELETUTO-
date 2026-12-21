# Deploy DOLOOP to Cloudflare Pages

Deploy the stable main branch using Node 22, build command `npm run build`, and output directory `dist`. No Cloudflare billable resources are required for the default deployment. The existing Netlify build remains unchanged; Cloudflare Pages uses `functions/api/mentor.ts` and restricts the function routing to `/api/mentor` so static assets do not invoke the function.

The backend explicitly reports demo mode when no provider key is configured. To enable live mentor requests, set `NVIDIA_NIM_API_KEY` as a secret on the new Pages project. Optional provider overrides are also server-side; do not create any Vite-prefixed provider credential. Existing in-memory rate limits are not global across the Cloudflare edge; do not switch on a paid provider for a public pilot without an appropriate budget/rate limit.

This deployment does not enable the separate landing/account draft or sync browser storage between hosting origins. Verify the new homepage, direct `/journey`, Web Pilot and Mentor status before disabling or deleting Netlify. Use Settings' export/recovery for supported data; files and other browser-local records may need separate copies.


## Live AI Mentor with Workers AI

Add a Workers AI binding named `AI` to the Pages environment and redeploy. The built-in adapter uses the Cloudflare-hosted Llama 3.3 70B Instruct model without a browser key, and takes precedence over any optional NVIDIA setup on Pages. The status endpoint checks configuration without spending inference quota. Use the Workers Free plan, not a paid subscription or gateway credits; when the shared free allowance runs out, the page offers the existing labelled demo. Per-instance throttling helps with ordinary bursts but is not a billing cap.

Live requests send the selected conversation and related challenge or evaluation text to the provider when requested. Browser-local evidence files are not sent. Stopping a response closes the client wait; it may not stop inference already started upstream. Removing the binding and redeploying returns Pages to demo-only mode unless an alternate server-side provider is configured.
