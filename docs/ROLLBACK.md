# Rolling back

## The site
1. In Vercel, open the project, then Deployments.
2. Find the last deployment that worked, open its menu and choose "Promote to Production" (Vercel calls this an instant rollback).
3. Check the home page and Escape from Earth on the live address.
4. Then fix the problem on the branch. Do not force-push `master`; revert the bad merge with a new commit instead (`git revert -m 1 <merge commit>`).

## Firestore rules
The console keeps earlier versions of the rules. Open Firestore, Rules, and choose an earlier version from the history list, then publish it. Older rules refuse the new collections (`feedback`, `pilot`, `events`), so the challenge and reports stop saving, but nothing already stored is lost.

## Phi's AI
Set `PHI_PROVIDER=off` in Vercel and redeploy. Phi falls back to written guidance and says so. Students' progress is not affected.

## Data
No release deletes or migrates stored data. If a bad entry must be removed, delete only that document in the Firebase console and note why.
