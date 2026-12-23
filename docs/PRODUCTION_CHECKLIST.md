# Production checklist

Tick each line on the live site after a release. Write the date and who checked.

## Must work
- [ ] The home page loads on a phone and a laptop, and "Try your first mission" opens Escape from Earth.
- [ ] A guest with no account finishes all six stages of Escape from Earth.
- [ ] Wrong code gets a clear reason, and Phi's guidance says whether a model wrote it.
- [ ] Sign up, log in and log out work. After log out, the previous account's journal and profile are not shown.
- [ ] "Report a problem" in the footer sends, and the report appears in Firestore under `feedback` with `env: production`.
- [ ] The learning challenge: every choice starts off, and it cannot start without "I am 18 or older".
- [ ] `/admin/pilot` refuses a normal account.

## Settings
- [ ] `firestore.rules` in the console matches the file in `master` (compare the first comment lines).
- [ ] No provider key is in a `NEXT_PUBLIC_` setting.
- [ ] If a paid AI provider is on: a spending cap is set at the provider, and `PHI_DAILY_BUDGET` is set.
- [ ] Vercel's Deployment Protection is as intended for previews.

## Watch for a day
- [ ] Vercel function errors and timeouts.
- [ ] New problem reports.
- [ ] The AI provider's spending page, if one is on.
