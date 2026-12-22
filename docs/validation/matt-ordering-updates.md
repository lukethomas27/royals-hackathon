# Matt Cooke ordering updates — release handoff

## Release status — 2026-12-22

The implementation was merged through PR [#14](https://github.com/lukethomas27/royals-hackathon/pull/14)
and is live at **https://royals-hackathon.vercel.app/** on production commit
`7d56f4c9afe0716149c124b6970fed999bba501d` (merge of `f2b32ab`). The prior
production deployment was commit `0a6b282fd5728ddfa91beb8e970ac2966d9d975e`.
The URL was checked read-only in a fresh Chrome tab: the page shows MrMr Pizza
& Fried Chicken, Salty’s Dogs & Hoagies, and Fan Deck Bar, with Concession 1
absent. Ordering was closed at the time of the check, so no live checkout was
attempted.

The deployed app retains its existing production integrations. Do not use the
production URL for transaction testing; use the local mock flow or the staffed
retest below.

### Two-order regression verification

The prior unique-ID browser rerun passed, but still used a shared readiness
flag. Replaced it with readiness keyed by order ID and explicitly waited for
both checkouts to finish persisting before asserting state. The strengthened
mobile rerun passed:

- Two checkouts created `browser-order-1` and `browser-order-2`, with distinct
  location IDs and two separate browser tracker records.
- Both began in preparing. Marking only `browser-order-1` ready changed the
  pickup tracker to **Ready for pickup**, with the correct MrMr pickup text.
- The Fan Deck order remained **Being prepared**; it did not become ready.
- Modifier ID and quantity, COMBO empty state, hidden Concession 1, and the
  Fan Deck section/row/seat requirements also passed.
- `npm test`: 8 passed, 0 failed. No real Square calls or customer data.

Repeat with the local mock server running:

```sh
CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:browser
```

### Earlier preview pause — historical record

The earlier mock-preview-only pause was superseded by the release request.
The production project was used through the existing GitHub/Vercel workflow;
no new project was created and no Vercel settings were changed. The URL is
not a mock environment.

No Vercel authentication or project settings were changed. Access controls
remain those configured by the project owner.

The earlier read-only check found no `.vercel` project link or installed
Vercel CLI in this checkout and no connected Vercel connector. The browser's
available team list showed only Aashna's projects with unrelated sites. This
does not establish who owns the Royals project.

Additional read-only checks of the public deployment metadata found:

- `https://royals-hackathon.vercel.app` responds as Vercel production. Its
  `/api/health` response reports `environment: production`, live Square,
  payments, Redis and a production staff passcode. It is not suitable for
  this mock review and was not changed.
- GitHub deployment records identify the historical Vercel team slug as
  `lukethomas27s-projects` and show successful preview deployments with
  Vercel Authentication, including:
  `royals-hackathon-ilbxabxyu-lukethomas27s-projects.vercel.app` and
  `royals-hackathon-kw1m3l92v-lukethomas27s-projects.vercel.app`.
- Those protected previews correspond to old commits (`bcbbb33` and
  `870a29d`), not this working tree. They were read only and must not be
  presented as the Matt/Lautaro build.

This identifies a likely historical team slug, not current authorization.
The project owner still needs to confirm that the team/project is authorized
for this mock preview and that Matt and Lautaro can access the protected URL.

Before the user explicitly resumes deployment, the account/project owner
must verify in Vercel:

- [ ] Identify the project that serves `royals-hackathon.vercel.app`, its
  owning team, and the operator's permission to manage preview deployments.
- [ ] Confirm that this specific project is authorized for a protected,
  mock-only review deployment; record the team/project identifiers.
- [ ] Confirm the Git repository, production branch, preview branch and
  automatic-deployment rules so publishing the review branch cannot release
  to production. No push should occur before these rules are understood.
- [ ] Confirm a protection method covering every preview URL/alias and API
  route, and verify Matt and Lautaro's intended identities/access method.
  Confirm whether they already have access; do not assume or send invitations.
- [ ] Inspect Preview and branch-specific environment scopes/inheritance.
  Ensure no live Square credentials, Web Payments configuration, production
  Redis/state, ordering-station endpoint, printer or notification integration
  can be used. Do not expose secret values in this document.
- [ ] Define isolated nonproduction order state and an explicit mock-only
  configuration. Implement and test hard failure when mock configuration is
  absent or invalid, including with accidental live credentials present.
  The existing `dev:mock` launcher is local-only, not a hosted safety guard.
- [ ] Record the approved access lifetime and removal process without changing
  production settings or migrating ownership.

After those checks and explicit permission to resume, verify the deployed
commit and exact URL, reject access in a fresh unauthenticated browser, verify
reviewer access, and run mobile checkout against the hosted mock APIs without
browser API substitutions. Test modifiers, mandatory Fan Deck seat fields,
two distinct orders and independent ready updates. Only then share the URL.

Hosted mock fail-closed behavior and a transaction smoke test were not run;
production Square, payments, Redis, printing, and notifications were not
called. The local mock checks remain the evidence for checkout behavior.

The pending artwork/seating inputs and physical printing/phone sound/vibration
checks remain separately listed below; they are not prerequisites for a
mock-only visual review and are not claimed as verified.

## Branch and scope

Started with a clean working tree on `feature/all-closed-empty-state` at
`b2a42d5`. Fetched origin and found Luke's newer seat prompt, option picker,
staffing controls and in-app tracker on `origin/main` (`0a6b282`). Created
`feature/matt-ordering-updates` from that main commit. The original branch
and unrelated work are intact. Changes remain local; no push, deployment,
Square settings/catalog writes, or real orders were performed.

## Implemented

- App-only customer availability rejects slot 1 / Concession 1's known ID
  in customer stands, menu, quote and order routes. Even staff opening it
  cannot enable a new customer order. Staff configuration, Square location,
  catalog, and existing-order status lookups are preserved.
- Customer labels: `LARSXNSYK7Z6G` → **MrMr Pizza & Fried Chicken**;
  `L21YPQA79XH0J` → **Salty’s Dogs & Hoagies**. IDs and accounting names
  are unchanged. Mock labels and restored browser order trackers also use
  the new names. Fan Deck remains available.
- Display groups: Food/Snack/Snacks/Sweets → **FOOD**;
  Beer/Wine/Wine, Cider & Coolers/Liquor/NA Bev/NA Bev PST Exempt → **DRINK**.
  **COMBO** is always displayed, with an empty-state message when needed.
  Unknown categories retain their names; uncategorized items remain in
  Other. No items or Square categories were created or edited.
- Luke's option picker supported variations, but no Square modifier pipeline
  existed. Added catalog modifier-list reads, selection controls in both
  item sheets, defaults and selection-limit validation, distinct cart lines
  for distinct selections, modifier price display, and modifier IDs and
  quantities in the shared Square quote/create payload. Square still prices
  live checkout and calculates tax. Item IDs and variation IDs are retained.
- Preserved Luke's Fan Deck section dropdown and browsing prompt. Checkout
  requires a loaded, valid section plus nonblank row and seat. Server rejects
  missing/malformed values and trims the three fields before placing them
  in Square's DELIVERY fulfillment note.
- Preserved Matt's existing Royals background (`public/brand/royals-bg.*`),
  documented in `src/app/layout.tsx`. Existing rink, stand photo/initial
  placeholders, and Square catalog photos are unchanged.

Modifier mapping follows Square's [CatalogItemModifierListInfo](https://developer.squareup.com/reference/square/objects/CatalogItemModifierListInfo)
and [CatalogModifierList](https://developer.squareup.com/reference/square/objects/CatalogModifierList)
fields. List modifiers are supported. Missing lists and text-based modifier
lists block that item's submission with a counter-order message rather than
silently omitting customization. Verify the actual concession modifier
configuration during the staffed retest; this session used fixtures only.

## Verification results

- `npm test`: **8 passed, 0 failed** (includes the integration suite wrapper).
  Intercepts every Square request; unexpected requests throw. Uses fake
  credentials and an isolated temporary staff-state directory.
  - Three customer stands and new names; hidden stand blocked even when open.
  - Group coverage, original categories retained, empty COMBO, Other retained.
  - Plain and modified orders at both concessions and Fan Deck: quantities,
    variation IDs, modifier IDs/quantities, and destination IDs match between
    quote and create payloads.
  - Missing section/row/seat, whitespace and malformed seat objects rejected
    without creating orders; valid DELIVERY note contains all three values.
  - Unknown/duplicate modifiers rejected; min/max/defaults and repeated
    modifier quantities checked; distinct customizations have distinct cart keys.
  - Mock Square RESERVED → PREPARED reaches customer status preparing → ready.
- `npm run test:browser`: **passed** at 390 × 844 in headless Chrome.
  Browser API fixtures intercept quote/order/status; external browser
  requests are blocked. Verified visible stand names, no Concession 1,
  empty COMBO, selecting Cheese with item quantity 2, checkout payload,
  ready state, Fan Deck dropdown, required fields, and delivery payload.
- Customer actually sees **“Ready for pickup”** and **“Head to MrMr Pizza &
  Fried Chicken and give the name Test Fan.”** Screenshot was visually
  inspected. This is an **in-app update**, polled every 10 seconds while the
  tab is visible; it catches up when reopened. Existing code attempts a
  chime/vibration where supported. Audible/haptic behavior was not verified
  on physical phones. There is **no SMS or push notification**.
- `npx tsc --noEmit`: passed.
- `npm run lint`: passed with one pre-existing unused eslint-disable warning
  in `src/app/staff/page.tsx:152`; no new errors.
- `npm run build`: passed. Initial restricted-network run could not download
  the existing Google Fonts; rerun with network permission passed.
- `git diff --check`: passed.

Physical printing, live payment processing, and actual staff POS transitions
remain venue acceptance checks, not claims made from these mocked tests.

## Local preview and repeatable tests

Use Node 20+ (this run used Node 22). From the repository:

```sh
npm ci
npm run dev:mock
```

Open **http://127.0.0.1:3017**. This launcher explicitly shadows Square,
Redis and staff credentials from `.env.local`, so it cannot create real
orders or change live staff state. Do not substitute `npm run dev` on a
machine holding live Square credentials. Stands remain closed by default;
open mock stands B, C and In-Seat at **http://127.0.0.1:3017/staff** to walk
through checkout. Staff changes here affect only the local `.data` file.
Mock status advances automatically (15s preparing, 45s ready, 90s complete).

```sh
npm test
npx playwright install chromium   # once, if not using installed Chrome
npm run test:browser              # keep dev:mock running on port 3017
npm run lint
npx tsc --noEmit
npm run build
```

Alternatively on macOS with Chrome already installed:

```sh
CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:browser
```

The browser test saves `royals-ready.png` in the OS temporary directory.
The local URL is not a shared preview. The current review URL is the
production URL listed in the release status above; do not place test orders on
it.

## Inputs still needed

- Matt's approved arena map, with stand positions/section labels confirmed.
- Approved MrMr, Salty’s and Fan Deck stand logos plus any replacement
  branded graphics and usage guidance. Existing Matt background is retained.
- A complete, verified section → row → seat list, including enabled delivery
  seats, before row/seat dropdowns can replace typed fields. The repository
  documents only ten embedded seat samples per section from Square Online;
  those are not a complete seating list. Current section discovery/fallback
  is preserved (107–111 unless configured otherwise).

## Staffed non-game-day retest, after approval

- [ ] Confirm Concession 1 cannot receive a new app order; only the renamed
  two concessions and Fan Deck appear to customers.
- [ ] At Concessions 2 and 3, confirm **physical printing** at the intended
  printer/till and the matching Square location for each order.
- [ ] Test plain and modified items, quantity greater than one, and two
  differently customized copies of the same item. Compare customer total,
  order quantities/modifiers, Square record and printed ticket.
- [ ] Fan Deck: reject each missing seat field, then confirm section, row
  and seat on both the Square order and the printed/delivery ticket.
- [ ] In Square, mark a pickup order in progress and ready. On the customer's
  open phone verify “Ready for pickup,” the right stand/name, and supported
  sound/vibration. Test tab hide/reopen; do not expect an SMS or push.
- [ ] Record results with stand staff; resolve failures before sign-off.

## Hosting handoff checklist — only after sign-off

- [ ] Agree Royals/Eventium ownership, billing, maintainers, and support contacts.
- [ ] Inventory GitHub, Vercel, domain/DNS and Redis ownership/configuration;
  review `HANDOFF.md` against current provider transfer requirements.
- [ ] Prepare a protected nonproduction preview with separate credentials and
  staff state; verify it before approving production release.
- [ ] Plan repository/hosting transfer, environment scopes, secret rotation,
  Redis continuity, domain/TLS and rollback with the owners.
- [ ] During an approved maintenance window, execute and smoke-test the transfer,
  leave ordering closed until staff approve reopening, and document operator
  access and monitoring. Remove personal access only after acceptance.

No migration or hosting change was performed in this session.
