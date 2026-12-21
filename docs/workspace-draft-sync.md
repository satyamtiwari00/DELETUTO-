# Workspace draft sync

In a challenge workspace, sign in with the same Google account on both devices. On the first device, open **Workspace draft sync**, choose **Check cloud draft**, then **Save this browser to cloud** and confirm. On the second, open the same challenge URL, check the cloud draft, and choose **Use cloud copy here**. The second device does not need to start the challenge first.

This is explicit copying, not automatic progress sync. Only working notes, checked step IDs, and the current HTML/CSS editor draft are included. Attachments, submissions, evaluations, chat history, Learning Path and Web Pilot records stay on their existing browser. Export before replacing a browser draft if both copies matter. Local data deletion does not delete cloud drafts. Do not use **Use cloud copy here** on a shared browser: the local copy stays after sign-out. A browser draft copied from the cloud cannot be uploaded to a different account.

Authenticated access is limited to the row owner's ID. Updating an existing cloud copy uses its last compared revision; a newer revision makes the update fail rather than overwrite the other device. Local saves remain available without a network connection. Nothing syncs from guests or from a read-only submitted or completed workspace.

## Deploy

Apply `supabase/migrations/20261221181500_workspace_drafts.sql` before releasing the corresponding client. No service-role key is needed in the browser. For a UI rollback, redeploy the previous client and leave the table in place rather than deleting anyone’s draft.
