# SNCInn: how the code is organised

SNCInn is a hotel management app for South Sudan, served by the SNC website under `/sncinn`. It is a React app that talks directly to Supabase (Postgres) and has no server of its own. The database enforces every rule. The database part (schema, tests, security notes) lives in `/sncinn` at the root of the repository.

## Three accounts, three portals

| Account | Signs in at | Portal | Frame component |
|---|---|---|---|
| Owner: tracks the hotel | `/sncinn/owner/login` | `/sncinn/owner/...` | `Shell` (`portal="owner"`) |
| Manager: runs the hotel | `/sncinn/manager/login` | `/sncinn/app/...` | `Shell` (`portal="manager"`) |
| Guest: books, orders, follows their stay | `/sncinn/stay/login` | `/sncinn/stay/...` | `TenantShell` |

The public SNCInn website (`/sncinn`, features, hotels, pricing, contact) uses `site/SiteLayout`.

## Folders

```
sncinn/
  SncinnApp.jsx      every route, and the guards that check who may open each page
  Shell.jsx          owner and manager frame: top bar, sidebar, profile menu, idle sign-out
  TenantShell.jsx    guest frame: the same look, the guest's own sidebar
  ui.jsx             shared building blocks: Button, Card, Stat, Tabs, Table, Modal, Form...
  lib/
    access.js        who can do what: doors, pages, menus, what each role reads and writes
    session.jsx      who is signed in, their hotel and role (React context)
    auth.js          signing out cleanly, and the second sign-in step (authenticator code)
    api.js           every read and write the pages use
    offline.js       saved data and queued changes when the internet drops (useQuery, mutate)
    tenant.js        the guest's account: their stays, bookings, orders, requests
    plans.js         Small / Medium / Large / Pilot: features and limits
    format.js        money (USD + SSP), dates, labels
    demo.js          the in-browser demo: a fake Supabase with a sample hotel
    client.js        the Supabase connection, or the demo before launch
  pages/             one file per screen (manager pages at the top level)
    owner/           owner-only pages (Overview)
    tenant/          the guest's pages (TenantPages.jsx)
  site/              the public SNCInn website
```

## How a page gets its data

1. The page calls `useQuery(key, () => read.something(hotel.id))` from `lib/offline.js`.
2. `read.something` in `lib/api.js` is a Supabase query.
3. Supabase applies the row-level security rules in `/sncinn/supabase/migrations`, so a person only ever gets rows their role may see.
4. Writes go through `write.something`. If the internet is down, they are queued and sent later (`mutate` in `offline.js`).

## Where the rules live

- **What the screen shows:** `lib/access.js`. It is one list of pages: who may open each, its group in the sidebar, and the tables it reads. The menu, routes and landing page are all built from it.
- **What the database allows:** `/sncinn/supabase/migrations/*.sql`, run in order 001 to 005.
- **Kept in step by tests:** `/sncinn/test/access.test.js` fails if `access.js` promises a page the database refuses. Run the tests with `npm test` inside `/sncinn`.

## Adding a page (manager portal example)

1. Create `pages/MyPage.jsx`, starting with a comment that says what it is for.
2. Add an entry to `PAGES` in `lib/access.js`, with its path, sidebar group, label, `roles: ['manager']`, and the tables it reads.
3. Add a `<Route>` in `SncinnApp.jsx`, wrapped in `guard('myKey', <MyPage />)`.
4. Pick an icon for it in `ICONS` in `Shell.jsx`.
5. If it needs new data, add a `read.*` function to `lib/api.js`. If the demo should show it, teach `lib/demo.js` too.

## The demo

Until the Supabase project is connected (`VITE_SNCINN_SUPABASE_URL` and `VITE_SNCINN_SUPABASE_ANON_KEY`), every sign-in page offers the demo accounts. `lib/demo.js` answers the same calls as Supabase, from a sample hotel kept in the browser tab, and applies the same rules from `access.js`. Daniel Akech Malual is the sample guest with the fullest history. Sarah Johnson is the guest who has her own account (`guest@custom.demo`).

## Style

- **Comments** say *why*, in plain words. Every file starts with what it is for.
- **Names** are what things are called at the hotel: booking, stay, guest, bill, request.
- **Styling** uses Tailwind classes. The solid dot pattern (`.pattern`, `.pattern-dark`) is defined in `src/index.css` and used only on the public website's sections; the dashboards stay plain.
