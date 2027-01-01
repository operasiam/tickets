# Opera Siam ticketing: handbook for every Claude working here

Read this first. It is the one shared copy of how the system works, used by Nath's Claude and the co-developer's Claude.
Details are in `docs/`; open the one the task needs:

| File | Read it when |
|---|---|
| `docs/system.md` | you need to know how the parts fit, where data lives, what a status means |
| `docs/events.md` | the task is about one event: backend, zones, page, quirks |
| `docs/deploy.md` | you are about to merge, or a change needs Apps Script or Cloudflare |
| `docs/traps.md` | you touch seats, orders, tickets, prices, in-app browsers or big one-line files |

Folder READMEs (`cf/`, `booking/`, `dash/apps-script/`, `fidelio/`, `johnwilliams/`) have the detail of each part.
Where a README and this handbook differ, check the code, then correct whichever is wrong.

## This repository is public
Anyone can read every file, commit message, branch and pull request. Never put in any of them:
customer or guest names, e-mails, phone numbers or lists; sales totals; ad spend; tax IDs; PINs, keys, tokens or discount codes;
unannounced plans. Screenshots in a pull request count too. Use made-up data in tests (`ann@example.com`).
If a task needs something private, ask the person you work for.

## The system in six lines
- Sales pages, dashboard and door page are plain HTML files here, served by GitHub Pages at `tickets.maxproduction.co.th`.
- **Merging to `main` is going live**, within a few minutes. There is no staging site and no build step.
- New Year Concert and Carols book through Google Apps Script + Google Sheets. Their `Code.gs` is **not** in this repo.
- Every other event, and every new one, books through one Cloudflare Worker + D1 database (`cf/`).
- Payment is Beam Checkout. A seat is held 15 minutes while the buyer pays.
- The dashboard (`dash/`) reads both kinds of event through its own Apps Script (`dash/apps-script/Dashboard.gs`).

## Who can change what
| Part | How it goes live | Repo access is enough? |
|---|---|---|
| `vienna/`, `carols/`, `love/`, `fidelio/`, `johnwilliams/`, `performers/`, `scan/`, `checkin/`, `dash/index.html`, `og/` | merge to `main` | Yes |
| `dash/apps-script/Dashboard.gs`, `booking/*.gs` | pasted into Apps Script, new deployment version | No |
| `cf/` (Worker, database changes) | Worker deploy, SQL run on D1 | No |
| `love/`, `fidelio/`, `johnwilliams/` copies on the Worker's own address | next Worker deploy | No |

Repo access gives no access to Apps Script, Cloudflare, Beam, the Sheets or LINE. If a change needs one of those, open a **draft**
pull request, write the go-live order in it, do not merge, and have it handed to Nath, whose project deploys it.

**Ordinary changes:** the co-developer makes and merges them without asking Nath (Nath, 1 Jan 2027).
Claude still shows a preview picture to the person it works for and gets that person's yes before merging.

**Big changes need Nath's agreement first:**
- changing what people are allowed to do (rights, owners, who can sign in)
- moving to another provider, such as away from Cloudflare, Beam or GitHub
- rewriting the system, or a large part of it, from scratch

Two older rules of Nath's also stand: only Nath opens an event for sale, and only Nath enters Beam keys.
If you can't tell whether a change is big, ask before you build it.

## Working side by side
1. Start from fresh `main`, on your own branch. Look at the open pull requests first: is someone already changing the same file?
2. `dash/index.html` is one file with very long lines, so two open changes to it usually collide. Keep changes small and merge soon.
3. Before merging, merge `main` into your branch again and re-run the test for what you touched.
4. Never revert or overwrite a change you don't recognise. Ask the person first.
5. When a rule or fact here changes, correct this handbook in the same pull request.

## Nath's standing rules: sales pages
- Every Thai text has English with it. English may be smaller, except on screens guests read at the door, where English leads.
- Zone first: the buyer taps a zone, then sees only that zone's rows, with a small map showing where the zone is. `/vienna/` is the model.
- New events are split into shallow zones so nobody feels far back. Zones have word names (Gold, Rose), never codes like C1-1; rows restart at 1 in each zone.
- Sold seat = faded chair in the zone colour with a thin, small red X. Never a thick X that hides the chair.
- Zone shapes are smooth curves with a strong, slightly see-through fill. Rows keep their real curve. Chairs look like chairs, sofas like sofas.
- The zone map keeps the pillars, every door, the lobby and the reception. Leave room around the seats: no wall line right beside them.
- Prices and live seats left are at the top of the page. Show "seats left" only after real seat statuses have loaded.
- Don't write about an intermission in new copy, ads or posters. The lines already on the live pages stay unless someone asks.
- Every link to a sales page in an ad, e-mail, LINE message, post or QR carries `?src=<channel>`. Never a bare link.
  A tag is a-z, 0-9, `-` and `_`, at most 20 characters. A new tag also gets a name in `SRCN` in `dash/index.html`.

## Nath's standing rules: dashboard
- English only. Light theme, warm off-white background, orange accent `#d97757`. Per-event looks are for the sales pages only.
- Sold % = sold + complimentary + held seats, out of the seats on the map. Given and held seats count as sold at ฿0.
- "How many sold / left" is always answered from this view, checked at that moment, never from an old number.
- Ad spend is visible to owners only. Where sales came from is visible to all staff.
- Prices lock for good at the first paid order, or when someone marks the event published or its ads out. There is no unlock.
- Held seats wait in the Overview list until someone gives them to a guest; then they show in Orders. Releasing a seat kills its QR.
- Every admin action is logged. Don't add an action that skips `audit_` / `AdminLog`.
- Nath declined an "unpaid" warning at the door scan. Don't add it.

## After every change that goes live
"Done" means checked on the live site, right after the deploy, not the next morning. Say what you checked.
- Any page: open the live address on a phone width and a computer width; no console errors; the new thing is there.
- Anything about seats, rows, zones or prices: do the full seat check in `docs/deploy.md`.
- If it is wrong, revert the merge first, then look for the cause.

## Tests
```sh
node dash/test/assign.test.js            # dashboard page + Dashboard.gs: held seats, guests, QR
node booking/test/door.test.js           # Door.gs
node booking/test/performer.test.js      # Performer.gs
cd cf && npm install && npm test         # Worker on a local database
cd cf && npm run test:steps              # New Year page, a full purchase with stand-in services
```
Run the one for the part you changed while working, and all that touch it before merging.
On 1 Jan 2027 two fail on an untouched `main`: the last check of `performer.test.js` ("fits a phone", in a cloud container) and
`cf/test/page-e2e.mjs` (its loader doesn't know the HTML imports). If you see only those, it isn't your change.
