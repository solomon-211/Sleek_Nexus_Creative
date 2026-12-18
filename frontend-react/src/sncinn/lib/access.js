// Who can do what in SNCInn: the one declaration the menu, the routes, the
// landing pages, the demo and the published role matrix are all built from.
// The database (sncinn/supabase/migrations/002_access_and_sign_in.sql)
// enforces the same rules, and sncinn/test/access.test.js fails if the two
// ever disagree.
//
// Three kinds of account, each signing in on its own:
//   Owner    tracks how the hotel is doing.
//   Manager  runs the hotel and does everything in it.
//   Guest    books rooms and orders the hotel's services (their own account;
//            guests are not staff and have no role here).
// Each sees only their own side. What crosses over is what a guest sends (a
// request, an order, a booking request) and the hotel's reply to it.
//
// The rule: nothing an account cannot do appears on its menu, and the
// database refuses it anyway if the address is typed by hand.
//
// Plain JavaScript with no imports, so the database tests can load it too.

export const ROLES = ['owner', 'manager']
export const ALL = ROLES
export const ADMIN = ROLES
export const DESK = ROLES
export const UPKEEP = ROLES

// ─── Doors ───────────────────────────────────────────────────────────────────
// Three kinds of account, each with its own sign-in page and its own portal.
// Where a person lands is decided by the door they chose, never guessed from
// their role: an owner signing in at the manager's door is sent to their own.
export const TEAM = ['manager']
export const DOORS = {
  owner: { key: 'owner', label: 'Owner', title: 'Owner sign-in', home: '/sncinn/owner', login: '/sncinn/owner/login', roles: ['owner'],
    blurb: 'Track how your hotel is doing: money in, occupancy, bookings, guest requests, rates and services.' },
  manager: { key: 'manager', label: 'Manager', title: 'Manager sign-in', home: '/sncinn/app', login: '/sncinn/manager/login', roles: TEAM,
    blurb: 'Run the hotel and everything in it: bookings, guests, requests and orders, rooms, cleaning and repairs.' },
  tenant: { key: 'tenant', label: 'Guest', title: 'Guest sign-in', home: '/sncinn/stay', login: '/sncinn/stay/login', roles: [],
    blurb: 'Book a room, see your stay and bill, and order the hotel\'s services, with replies from the hotel.' },
}

// The kind of account last signed in with on this browser.
const DOOR_KEY = 'sncinn-door'
export const rememberDoor = (door) => { try { localStorage.setItem(DOOR_KEY, door) } catch { /* not remembered */ } }
export const lastDoor = () => { try { const d = localStorage.getItem(DOOR_KEY); return DOORS[d] ? d : 'owner' } catch { return 'owner' } }

/** The door a page address belongs to (for signing out back to the right one). */
export function doorOf(pathname = '') {
  if (pathname.startsWith('/sncinn/owner')) return DOORS.owner
  if (pathname.startsWith('/sncinn/stay')) return DOORS.tenant
  return DOORS.manager
}

// ─── Screens ─────────────────────────────────────────────────────────────────
// Each screen of the two staff portals, who may open it, and which plan
// feature it needs. `menu: false` screens are reached from another screen.
// `tables` lists what the screen reads; every role admitted here must be able
// to read them (the test checks this against the database).
export const PAGES = [
  // The owner's portal: tracking the hotel, not running the desk.
  { key: 'overview', portal: 'owner', path: '/sncinn/owner', end: true, group: 'Business', label: 'Overview', roles: ['owner'], tables: ['rooms', 'bookings', 'payments', 'service_requests', 'memberships'] },
  { key: 'ownerReports', portal: 'owner', path: '/sncinn/owner/reports', group: 'Business', label: 'Revenue & reports', roles: ['owner'], tables: ['bookings', 'payments', 'audit_log'] },
  { key: 'ownerRequests', portal: 'owner', path: '/sncinn/owner/requests', group: 'Business', label: 'Requests & orders', roles: ['owner'], count: 'requests', tables: ['service_requests', 'rooms'] },
  { key: 'ownerRooms', portal: 'owner', path: '/sncinn/owner/rooms', group: 'Your hotel', section: 'ownerHotel', tab: 'Rooms & rates', label: 'Rooms & rates', roles: ['owner'], tables: ['rooms', 'room_types'] },
  { key: 'ownerServices', portal: 'owner', path: '/sncinn/owner/services', group: 'Your hotel', section: 'ownerHotel', tab: 'Services & prices', label: 'Services & prices', roles: ['owner'], tables: ['hotel_services'] },
  { key: 'ownerListing', portal: 'owner', path: '/sncinn/owner/listing', group: 'Your hotel', section: 'ownerHotel', tab: 'Hotel & website', label: 'Hotel & website', roles: ['owner'], tables: ['hotels'] },
  { key: 'ownerTeam', portal: 'owner', path: '/sncinn/owner/team', group: 'Your hotel', section: 'ownerAccount', tab: 'Your manager', label: 'Your manager', roles: ['owner'], team: true, tables: ['memberships'] },
  { key: 'ownerSecurity', portal: 'owner', path: '/sncinn/owner/security', group: 'Your hotel', section: 'ownerAccount', tab: 'Sign-in & security', label: 'Sign-in & security', roles: ['owner'], tables: [] },

  // The manager's portal: the whole hotel, day to day.
  { key: 'dashboard', portal: 'manager', path: '/sncinn/app', end: true, group: 'Overview', label: 'Dashboard', roles: ['manager'], tables: ['rooms', 'bookings', 'payments', 'service_requests'] },
  { key: 'calendar', portal: 'manager', path: '/sncinn/app/calendar', group: 'Daily work', section: 'frontDesk', tab: 'Room calendar', label: 'Room calendar', roles: ['manager'], tables: ['rooms', 'bookings'] },
  { key: 'bookings', portal: 'manager', path: '/sncinn/app/bookings', group: 'Daily work', section: 'frontDesk', tab: 'Bookings', label: 'Bookings', roles: ['manager'], tables: ['bookings', 'guests'] },
  { key: 'newBooking', portal: 'manager', path: '/sncinn/app/bookings/new', menu: false, label: 'New booking', roles: ['manager'], tables: ['rooms', 'guests', 'bookings'] },
  { key: 'booking', portal: 'manager', path: '/sncinn/app/bookings/:id', menu: false, label: 'Booking', roles: ['manager'], tables: ['bookings', 'charges', 'payments'] },
  { key: 'invoice', portal: 'manager', path: '/sncinn/print/invoice/:id', menu: false, label: 'Invoice', roles: ['owner', 'manager'], tables: ['bookings', 'charges', 'payments'] },
  { key: 'guests', portal: 'manager', path: '/sncinn/app/guests', group: 'Daily work', section: 'frontDesk', tab: 'Guests', label: 'Guests', roles: ['manager'], tables: ['guests'] },
  { key: 'guest', portal: 'manager', path: '/sncinn/app/guests/:id', menu: false, label: 'Guest', roles: ['manager'], tables: ['guests', 'bookings', 'booking_folios', 'service_requests', 'hotel_services'] },

  // One inbox for everything guests send: requests, service orders, replies.
  { key: 'requests', portal: 'manager', path: '/sncinn/app/requests', group: 'Daily work', label: 'Requests & orders', roles: ['manager'], count: 'requests', tables: ['service_requests', 'rooms', 'hotel_services'] },

  { key: 'rooms', portal: 'manager', path: '/sncinn/app/rooms', group: 'Daily work', section: 'roomsUpkeep', tab: 'Room status', label: 'Rooms', roles: ['manager'], tables: ['rooms'] },
  { key: 'housekeeping', portal: 'manager', path: '/sncinn/app/housekeeping', group: 'Daily work', section: 'roomsUpkeep', tab: 'Cleaning', label: 'Cleaning', roles: ['manager'], feature: 'housekeeping', count: 'tasks', tables: ['housekeeping_tasks', 'rooms'] },
  { key: 'maintenance', portal: 'manager', path: '/sncinn/app/maintenance', group: 'Daily work', section: 'roomsUpkeep', tab: 'Repairs & upkeep', label: 'Repairs & upkeep', roles: ['manager'], feature: 'maintenance', tables: ['maintenance_logs', 'maintenance_schedules', 'rooms'] },

  { key: 'reports', portal: 'manager', path: '/sncinn/app/reports', group: 'Management', label: 'Daily reports', roles: ['manager'], tables: ['bookings', 'payments', 'audit_log'] },
  { key: 'services', portal: 'manager', path: '/sncinn/app/services', group: 'Management', section: 'setup', tab: 'Services & prices', label: 'Services & prices', roles: ['manager'], tables: ['hotel_services'] },
  { key: 'settings', portal: 'manager', path: '/sncinn/app/settings', group: 'Management', section: 'setup', tab: 'Hotel & photos', label: 'Hotel settings', roles: ['manager'], tables: ['hotels'] },

  // The manager's own: sign-in security and this device's unsent changes.
  { key: 'security', portal: 'manager', path: '/sncinn/app/security', menu: false, section: 'setup', tab: 'Sign-in & security', label: 'Sign-in & security', roles: ['manager'], tables: [] },
  { key: 'sync', portal: 'manager', path: '/sncinn/app/sync', menu: false, label: 'Offline & sync', roles: ['manager'], tables: [] },
]

export const GROUPS = {
  owner: ['Business', 'Your hotel'],
  // The manager's, in the order of the day: how things stand, the day's work,
  // then what is looked at or changed now and then.
  manager: ['Overview', 'Daily work', 'Management'],
}

// Related screens share one menu entry (`section` on the page) and show as
// tabs at the top of each other, so the menu stays short. Each screen keeps
// its own address and its own access rule.
export const SECTIONS = {
  frontDesk: { label: 'Front desk' },
  roomsUpkeep: { label: 'Rooms & upkeep' },
  setup: { label: 'Settings' },
  ownerHotel: { label: 'Hotel & services' },
  ownerAccount: { label: 'Team & security' },
  guestBookings: { label: 'Bookings' },
}

// The guest's own account: their stays, at every hotel that linked them.
export const TENANT_PAGES = [
  { key: 'stay', path: '/sncinn/stay', end: true, group: 'My stay', label: 'Overview' },
  { key: 'order', path: '/sncinn/stay/services', group: 'My stay', label: 'Services & requests', count: 'replies' },
  { key: 'bill', path: '/sncinn/stay/bill', group: 'My stay', label: 'My bill' },
  { key: 'myBookings', path: '/sncinn/stay/bookings', group: 'My stay', section: 'guestBookings', tab: 'My bookings', label: 'My bookings', count: 'upcoming' },
  { key: 'book', path: '/sncinn/stay/book', group: 'My stay', section: 'guestBookings', tab: 'Book a stay', label: 'Book a stay' },
  { key: 'profile', path: '/sncinn/stay/account', group: 'My stay', label: 'Profile & security' },
]
export const TENANT_GROUPS = ['My stay']

export const page = (key) => PAGES.find((p) => p.key === key)

/**
 * Collapse a menu list so each section appears once, at its first screen,
 * labelled with the section's name and carrying its screens (`members`).
 */
export function condense(items) {
  const out = []
  for (const n of items) {
    if (!n.section) { out.push(n); continue }
    const head = out.find((x) => x.section === n.section)
    if (head) head.members.push(n)
    else out.push({ ...n, key: n.section, label: SECTIONS[n.section].label, members: [n] })
  }
  return out
}

// Where each role spends the day, in order of preference; the first one the
// hotel's plan includes is where they land after signing in.
const HOME = {
  owner: ['overview'],
  manager: ['dashboard'],
}

/** Screens this role may open on this plan (has = plan feature check). */
export const pagesFor = (role, has) => PAGES.filter((p) => p.roles.includes(role) && has(p.feature))

/** The role's menu: grouped screens it may open. Plan-locked screens are left to the caller. */
export const menuFor = (role) => PAGES.filter((p) => p.menu !== false && p.roles.includes(role))

/** The screen this role lands on, always one that is on its own menu. */
export function landingFor(role, has) {
  const key = (HOME[role] ?? []).find((k) => { const p = page(k); return p.roles.includes(role) && has(p.feature) })
  return page(key ?? 'requests')
}

// ─── Data ────────────────────────────────────────────────────────────────────
// What each account may READ in the database: owner and manager read the
// whole of their hotel. Guests read nothing here (their own account comes
// from the tenant_* functions), and nobody on the hotel's side can see guest
// accounts (`tenants`). The database policies say the same thing.
export const READ = {
  hotels: { all: ALL },
  memberships: { all: ADMIN },
  room_types: { all: ALL },
  rooms: { all: ALL },
  guests: { all: DESK },
  bookings: { all: DESK },
  charges: { all: DESK },
  payments: { all: DESK },
  booking_folios: { all: DESK },
  service_requests: { all: DESK },
  housekeeping_tasks: { all: DESK },
  maintenance_logs: { all: UPKEEP },
  maintenance_schedules: { all: UPKEEP },
  work_orders: { all: ADMIN },
  audit_log: { all: ADMIN },
  hotel_secrets: { all: ADMIN },
  hotel_services: { all: ALL },
  tenants: { all: [] },
}
READ.service_requests_live = READ.service_requests

/** May this role see this row? (me = the signed-in user's id) */
export function canRead(table, role, row, me) {
  const rule = READ[table]
  if (!rule) return Boolean(role)
  if (rule.all.includes(role)) return true
  const own = rule.own?.[role]
  return own ? own(row, me) : false
}

// Who may add or change rows: the manager does everything; the owner can
// too (it is their hotel), though their portal is for tracking.
export const WRITE = Object.fromEntries(['hotels', 'hotel_secrets', 'hotel_services', 'room_types', 'rooms', 'guests', 'bookings', 'charges',
  'payments', 'service_requests', 'housekeeping_tasks', 'maintenance_logs', 'maintenance_schedules', 'memberships', 'work_orders'].map((t) => [t, ROLES]))

// ─── The open doors ──────────────────────────────────────────────────────────
// Functions anyone may call without signing in, each with the control that
// stands in for a session. The test fails if the database opens any other.
export const PUBLIC_FUNCTIONS = {
  guest_room_info: 'Needs the room\'s QR token (60 random bits).',
  guest_stay: 'Needs the room\'s QR token; returns only the current stay\'s first name, dates and totals.',
  submit_guest_request: 'Needs the room\'s QR token; at most 5 open requests per room per hour.',
  public_hotels: 'Read-only: hotels that chose to be listed, and their room types and rates.',
  request_booking: 'Listed hotels only; at most 20 online requests per hotel per hour; validated dates and contact.',
}

// ─── Sessions ────────────────────────────────────────────────────────────────
export const SECURITY = {
  idleMinutes: 60, // signed out after an hour without activity
  warnMinutes: 55, // warned five minutes before
  mfaWindowSeconds: 300, // time to enter the code after the password
  mfaAttempts: 5, // then the half-finished sign-in is discarded
  recoveryCodes: 10,
}

/**
 * A safe place to return to after signing in: a path inside the app, starting
 * with a single slash and carrying no scheme. Anything else goes to `fallback`.
 */
export function safeReturn(path, fallback = '/sncinn/app') {
  if (typeof path !== 'string') return fallback
  return /^\/sncinn\/(app|print)(\/[A-Za-z0-9\-_/]*)?$/.test(path) && !path.includes('//') ? path : fallback
}

/** A hotel-supplied link or image address, only if it is plain https (or an in-browser image). */
export function safeUrl(url) {
  if (typeof url !== 'string') return null
  const u = url.trim()
  return /^https:\/\/[^\s"'<>]+$/i.test(u) || /^(blob:|data:image\/(png|jpe?g|webp|gif);)/i.test(u) ? u : null
}
