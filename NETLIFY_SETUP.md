# DOLOOP Netlify setup

This source project includes a Netlify Function at /api/mentor. It is not part of the static dist folder. Use Netlify continuous deployment from a Git repository (or Netlify CLI with functions), rather than uploading only dist with Netlify Drop.

1. Upload all files from this archive to the root of a private GitHub repository, preserving folders.
2. In the existing Netlify project, link that repository under Project configuration > Build & deploy > Continuous deployment. Approve the Git provider connection as requested. Build command: npm run build. Publish directory: dist. netlify.toml provides these settings and the SPA fallback.
3. In Netlify project environment variables create NVIDIA_NIM_API_KEY as a secret with Functions scope. Do not commit the key. Optional server-side NVIDIA_NIM_MODEL and NVIDIA_NIM_BASE_URL can override defaults.
4. Trigger a new production deploy, then open /api/mentor. {"configured":true} only confirms the key exists; send a real chat message to test the provider and model access. If configured is false, recheck the key name, function scope, and redeploy. A JSON authentication or model error means check NVIDIA account/model availability and function logs, without sharing secrets.

The included in-memory rate limiter is per function instance and is not a durable global limit. Before broad public use, add durable per-user or platform-level rate limiting and monitor provider usage. Do not put credentials in source files, frontend variables, or chat. An API key has not been included or tested with a real NVIDIA call.
