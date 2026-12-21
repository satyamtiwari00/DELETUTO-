# Web Development Pilot account sync

This preview is opt-in. Without both Vite variables, the local pilot works unchanged.
The first scope is checked Web Development Pilot attempts (code, link, first/latest
record and count), not unsent edits, general workspaces, files or mentor chats.
Guest browser history never uploads automatically. Account holders can copy
missing local challenges after reviewing the scope; existing cloud attempts
win on overlap, and the local copy stays available after signing out.
Never put private credentials in example code.

Use Node 22 or later to build this preview. Use a dedicated Supabase project. Set deploy variables
`VITE_DOLOOP_SUPABASE_URL` and `VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY`
with the project HTTPS API URL and publishable key. Do not use a service role key.
Enable Google Auth and configure the project’s OAuth callback in Google Cloud.
Set Supabase's site URL and allowlist the deployed `/web-pilot` callback
explicitly, including a separate approved preview if needed.
Configure and test the SQL in `docs/pilot-cloud-schema.sql` on a test project
before deploying. For an account data deletion request, remove the corresponding
account in Supabase Auth; deletion cascades to its pilot progress row.
Settings' device-local deletion does not delete cloud account data.

Before rollout, sign in to the same account on two browsers and confirm checked
attempts survive navigation. Confirm two accounts and signed-out visitors can't
read or overwrite one another's progress. Verify a stale revision does not erase
new progress and old local work remains intact after opt-in import and sign-out.
