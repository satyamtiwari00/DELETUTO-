# DOLOOP Netlify setup

This source project includes a Netlify Function at /api/mentor. It is not part of the static dist folder. Use Netlify continuous deployment from a Git repository (or Netlify CLI with functions), rather than uploading only dist with Netlify Drop.

1. Upload all files from this archive to the root of a private GitHub repository, preserving folders.
2. In the existing Netlify project, link that repository under Project configuration > Build & deploy > Continuous deployment. Approve the Git provider connection as requested. Build command: npm run build. Publish directory: dist. netlify.toml provides these settings and the SPA fallback.
3. In Netlify project environment variables create NVIDIA_NIM_API_KEY as a secret with Functions scope. Do not commit the key. Optional server-side NVIDIA_NIM_MODEL and NVIDIA_NIM_BASE_URL can override defaults.
4. Set VITE_DOLOOP_SUPABASE_URL and VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY for Builds and Functions. Configure Google sign-in and apply the Supabase migrations in order. Redeploy and open /api/mentor. {"configured":true} checks configuration only. Sign in before testing a live reply. If configured is false, recheck the key name, function scope, and redeploy. A JSON authentication or model error means check NVIDIA account/model availability and function logs, without sharing secrets.

The included in-memory rate limiter is per function instance and is not a durable global limit. Before broad public use, add durable per-user or platform-level rate limiting and monitor provider usage. Do not put credentials in source files, frontend variables, or chat. An API key has not been included or tested with a real NVIDIA call.
