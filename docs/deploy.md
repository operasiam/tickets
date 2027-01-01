# Going live and checking

## Pages and dashboard front end
1. Test, take preview pictures at phone and computer width, get a yes from the person you work for.
2. Merge the pull request (squash). GitHub Pages publishes in a few minutes.
3. Check the live address. To undo, revert the merge commit.

## When a change has several parts
Deploy from the back to the front, so no page ever calls something that isn't there yet:
1. SQL on the D1 database
2. Worker
3. `Dashboard.gs` or the booking scripts
4. Merge to `main`

If step 1, 2 or 3 is needed and you have repo access only, stop at a draft pull request. Write these steps in it with the exact files.

## Apps Script (Nath's project does this)
- The running code is what is in Apps Script, not what is here. Compare it with `main` before pasting over it, and reload the editor first: someone may have saved since.
- Saving already changes the timers, which run the saved code. The web address changes only with a new deployment version: **Manage deployments → edit the active one → New version**. Never a new deployment, which would change the address.
- After a deploy it can answer "unknown api" for about 20 seconds.
- Note the version before, so you can go back to it.
- Never run `initCarols()`.

## Cloudflare Worker (Nath's project does this)
- Deploy only from `main`, after the tests pass.
- `wrangler deploy` from `cf/`, or one bundled file pasted into the Cloudflare editor:
  `npx esbuild src/index.js --bundle --format=esm --loader:.html=text`. Settings, secrets, database and timer stay as they are.
- A change to `love/`, `fidelio/` or `johnwilliams/` reaches the Worker's copies only with this deploy.
- Files in `cf/migrations/` are run by hand, once, in date order. Nothing runs them for you.
- Don't touch the DNS of `maxproduction.co.th` without Nath's yes: the live site depends on it.

## Seat check, after any change to seats, rows, zones or prices
Do it at once on the live site. Also do it before a big e-mail, LINE message or ad.
1. `getSeats` on the live API: the number of free seats equals the live page and the dashboard.
2. Every free seat can be picked on the live page, through its zone.
3. New or renamed seats: each one appears in `getSeats`. A green seat on the page is not proof that it can be bought.
4. Hold one seat as `TEST Claude`, see that the address it gives is Beam's payment page, cancel it, and see the seat free again.
   Open the page with `?notrack=1` first. Never pay. Say that the test order exists; it stays in Orders as cancelled.
5. Prices shown equal `getConfig`, and both equal what was agreed.

For an event that isn't on sale, step 4 must be refused with "Sales are not open".

A test sign-up on `/performers/` sends a real LINE alert to several people. Don't do it without asking.
