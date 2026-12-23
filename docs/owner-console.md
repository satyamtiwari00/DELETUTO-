# DOLOOP owner console

Open /admin with the pinned Google account. After sign-in, use Admin panel in the workspace footer. Only the trusted database operator may insert a verified auth.users UUID into doloop_ops.owner. Never grant the role on first login, by query parameter or through a user-editable profile. Leave the schema outside PostgREST exposed schemas. Keep owner provisioning out of source control.

Apply the two owner migrations in order. Apply mentor-daily.sql to the same D1 database as the mentor counter. Pages uses MENTOR_LIMITS and the existing Supabase publishable key. No service key is needed. Keep the API same-origin. Check /api/admin-metrics as a guest (401) and a member (403) before rollout. Monitor daily quota denials separately from rate limits. Counts are best effort and start at deployment. No IP or request text is recorded in the daily table.

Content changes affect public workspace copy on refresh. They cannot change graders. Restrictions deny synced draft reads and writes and report creation. They do not disable Google accounts or anonymous access. Inbox reports are linked to sender accounts for abuse prevention and removal. Never paste private support content into announcements. Exported JSON is an aggregate report, not a backup.

The Recovery tab opens the current device's local backup tools. Automatic database backups are not configured here. Restore only into a test environment for verification and never overwrite existing learner data.
