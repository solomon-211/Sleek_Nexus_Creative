# SNCInn sign-in, sign-out and role-based access

Under every screen is one rule: nothing a role cannot do appears on its menu, and the database refuses it anyway if the address is typed by hand. Each role reaches only its own part of the hotel.

| Where | What |
|---|---|
| `frontend-react/src/sncinn/lib/access.js` | The single declaration of who can do what: screens, landing pages, what each role reads and writes, and which functions are open without signing in. The menu, routes, demo and Staff page are built from it. |
| `supabase/migrations/002_access_and_sign_in.sql` | The database enforcing the same rules on every request. |
| `test/access.test.js` | Fails if the two disagree, plus the acceptance checks below. Run `npm test`. |

## Three accounts, three doors

| Account | Sign-in | Portal | Does |
|---|---|---|---|
| Owner | `/sncinn/owner/login` | `/sncinn/owner` | Tracks the hotel: overview, revenue and reports, guest requests and orders (reads them and replies), rooms and rates, services and prices, hotel and website listing, the manager's access |
| Manager | `/sncinn/manager/login` | `/sncinn/app` | Runs the hotel and does everything in it: front desk, bookings, guests, bills and payments, requests and orders (does the work and replies), services and prices, cleaning, repairs, rooms, reports, settings |
| Guest | `/sncinn/stay/login` | `/sncinn/stay` | Their own stay, bill, bookings, service orders and requests, and the hotel's replies |

There are no other staff roles. Migration 004 refuses receptionist, housekeeping and maintenance on every plan.

- **Each person signs in on their own and sees only their own side.** The hotel never sees a guest's account, including whether a guest has one. A guest never sees the hotel's side.
- **What crosses over:** what a guest sends (a request, a service order, a booking request) and the hotel's reply to it.
- **The door decides where you go, not your role.** An owner at the manager door is sent to the owner sign-in, and the reverse. Each portal signs out back to its own door.
- **Guests are not staff.** A guest has no membership, so `has_role()` never opens a staff table to them. Their account comes from the `tenant_*` functions, which return only their own stays.
- **Linking a stay** needs the booking reference and the phone number on the booking. Five wrong tries lock linking for 15 minutes.
- **A delivered service order** goes on the guest's bill exactly once.
- **Plans, pricing and upgrades live on the website, not in the portals.** Pages a plan doesn't include simply don't appear.

## Setup when going live

Run the migrations in order: `001_sncinn.sql`, `002_access_and_sign_in.sql`, `003_owner_manager_tenant.sql`, `004_three_accounts.sql`, `005_guest_portal.sql`. Then set these in the Supabase dashboard under **Authentication**:

- **Rate limits:** limit sign-in attempts per IP. This is the throttle, and Supabase shares it across all servers.
- **Sessions:** set the inactivity timeout to 1 hour, so the server enforces the idle limit too. The app also warns at 55 minutes and signs out at 60.
- **Multi-factor:** turn on TOTP (an authenticator app).

## What each account reads

| | Owner | Manager | Guest |
|---|---|---|---|
| The whole hotel (bookings, guests, bills, requests, rooms, cleaning, repairs, reports, audit trail) | ✓ | ✓ | – |
| Guest accounts (who has one) | – | – | their own |
| Their stays, bills and requests, with the hotel's replies | – | – | ✓ (through `tenant_overview()`) |

## The spec's acceptance checklist

| # | Check | How SNCInn meets it |
|---|---|---|
| 1 | Throttling survives restarts and multiple workers | Supabase Auth rate limits, shared on the server |
| 2 | Unknown user and wrong password look identical | Supabase returns one error, and the app shows one message |
| 3 | Switched-off account refused, including between password and code | `memberships.active` is checked by `has_role()` on every request. The app shows a distinct "ask your manager" message after the password and again after the code. A recovery code cannot get a switched-off account back in |
| 4 | Password plus wrong code gives no session | Until the code is entered the session is `aal1`, and `session_ok()` refuses it everywhere. After 5 wrong codes or 5 minutes, the app throws the half-finished sign-in away |
| 5 | Recovery code works once | Hashed, and marked used in the same transaction that accepts it. 5 wrong codes lock it for 15 minutes |
| 6 | Expired session refused even where no role check was written | Enforced by the Supabase inactivity timeout, and the app signs out after 60 minutes idle. Revocation is checked inside `has_role()`, which every policy and staff function calls |
| 7 | Revocation ends open sessions, even in the same second | `account_security.sessions_invalidated_at` is compared in whole seconds, with equality counting as revoked |
| 8 | Sign-out leaves nothing usable, and Back doesn't restore the page | Stored session, saved screens and unsent changes are cleared even if the network call fails. The history entry is replaced, and pages restored from the browser cache reload. No return address is kept |
| 9 | Writes need protection | Supabase uses bearer tokens, not cookies, so there is no cross-site request to forge. The open functions are listed in `PUBLIC_FUNCTIONS`, each with its control, and a test fails if any other is open |
| 10 | One hotel cannot read another's data | Every table, view and storage path is scoped by `has_role(hotel_id)` at the database layer |
| 11 | Every role reaches its landing page from its own menu | Tested for every role on every plan |
| 12 | The published role list matches what runs | The Staff page's "What each role can do" is built from `access.js`, and the tests compare `access.js` with the database |

## Where SNCInn differs from the spec, and why

- **Sessions.** The session is a Supabase token kept in the browser, not an HttpOnly cookie, because SNCInn has no server of its own. The controls that matter still run on the server: revocation, the second factor and switched-off accounts. Keep the site free of third-party scripts.
- **Passwords.** Supabase hashes passwords with bcrypt and handles upgrading old hashes. There is no hash for SNCInn to manage.
- **Operator accounts.** There are none. Every account belongs to hotels through memberships, so the spec's "null tenant" rule does not apply.
