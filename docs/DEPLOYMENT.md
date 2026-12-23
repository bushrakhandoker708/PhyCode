# Deploying PhyCode

PhyCode is a Next.js 15 site. The live copy runs on Vercel from the `master` branch. Nothing deploys from this branch until the owner merges it.

## 1. What the site needs

| Part | Needed? | Where it is set |
|---|---|---|
| Firebase web settings (`NEXT_PUBLIC_FIREBASE_*`) | Yes, for accounts, feedback and the learning challenge | Vercel, Project settings, Environment variables |
| Firestore rules | Yes. Publish `firestore.rules` by hand after every change to it | Firebase console, Firestore, Rules |
| An owner document | Only for the pilot dashboard | Firebase console: create `admins/<your user id>` with any field |
| C++ runs (`RAPIDAPI_KEY`, `RAPIDAPI_HOST`) | No. Without them, C++ runs say they are off; Python missions run in the browser | Vercel |
| Phi's AI model (`PHI_*`) | No. Without it Phi uses written guidance and says so | Vercel |

All names and their meaning are in `.env.example`. Never put a provider key in a `NEXT_PUBLIC_` setting: those are sent to every browser.

## 2. Phi's AI on Vercel

Each Vercel server keeps its own usage counts, so a daily budget holds per server, not for the whole site. For that reason a paid provider stays off on Vercel unless all of these are set:

- `PHI_PROVIDER`, `PHI_MODEL`, `PHI_API_KEY`, and prices `PHI_PRICE_IN` / `PHI_PRICE_OUT` in US dollars per million tokens
- `PHI_ACCEPT_PER_SERVER_LIMITS=yes`, which says you accept the limitation above
- `PHI_QUOTA_SECRET`, at least 32 random characters, so guest allowances work on every server
- `PHI_USAGE_FILE=/tmp/phycode-usage.json`, the only folder Vercel can write
- A spending cap or budget alert at the provider itself. This is the real limit.

A local model (Ollama with Gemma) costs nothing per answer but cannot be reached from Vercel. Do not open the Ollama port to the internet.

## 3. Steps for a release

1. Run the checks on your computer: `npm run lint`, `npx tsc --noEmit`, `npm run test:mission`, `npm run test:gravity`, `npm run test:talk`, and the browser suite (`tests/app.py`, which needs the Firebase emulators).
2. Run `npm run build:lab` if anything in `lab/` changed, and commit the files it writes in `public/`.
3. Open a pull request from the branch into `master`. Vercel builds a preview for it.
4. On the preview: open the home page as a guest, finish Escape from Earth, send a test problem report, and check it in the Firebase console (it is marked `env: preview`).
5. If `firestore.rules` changed, publish it in the Firebase console before merging, or the new pages cannot save.
6. Merge. Vercel deploys `master` to production.
7. Repeat step 4 on the live site, then follow `PRODUCTION_CHECKLIST.md`.

If anything is wrong, follow `ROLLBACK.md`.
