// What each SNCInn plan includes. The same tiers as the pricing on the SNCInn
// product page (pages/products/SNCInn.jsx); keep the two in step. Room limits
// are also enforced by the database (plan_room_limit in the migration).
//
// Every plan has the front desk: bookings, room calendar, guests, check-in /
// check-out, billing and receipts in USD + SSP, guest requests, the manager
// dashboard and rooms. The features below are what the bigger plans add.

export const FEATURES = {
  housekeeping: 'Cleaning lists',
  maintenance: 'Maintenance logs',
  work_orders: 'Work orders for staff',
  staff_reports: 'Activity reports',
  audit: 'Audit trail',
  exports: 'PDF & Excel exports',
  corporate: 'Corporate & NGO invoicing',
  multi_property: 'Multi-property view',
  analytics: 'Advanced analytics',
}

const MEDIUM = ['housekeeping', 'maintenance', 'work_orders', 'staff_reports', 'audit', 'exports']

// Who can sign in, by plan. Tenants (hotel guests) never need an account:
// they use the in-room QR portal on every plan. The database enforces the
// same rules (plan_roles / plan_account_limit in the migration).
//   Every plan: three kinds of account, each with its own sign-in: the owner
//           (tracks how the hotel is doing), the manager (runs the hotel and
//           does everything in it) and guests (book, order services, follow
//           their stay). There are no other staff roles.
//   Small   one owner and one manager.
//   Medium / Custom  one owner and as many manager sign-ins as needed
//           (for example a night manager).
const THREE = ['owner', 'manager']
export const ACCESS = {
  small: { roles: THREE, accounts: 2, labels: {}, summary: 'Owner + manager + guest accounts',
    detail: 'The owner tracks the hotel, the manager runs it, and guests have their own accounts.' },
  medium: { roles: THREE, accounts: null, labels: {}, summary: 'Owner + managers + guest accounts',
    detail: 'The owner tracks the hotel, the managers run it, and guests have their own accounts.' },
  custom: { roles: THREE, accounts: null, labels: {}, summary: 'Owner + managers + guest accounts',
    detail: 'The owner tracks the hotel, the managers run it, and guests have their own accounts.' },
}
const ROLE_NAMES = { owner: 'Owner', manager: 'Manager' }

/** The access model for a plan (Large and the pilot are custom). */
export const accessFor = (plan) => ACCESS[plan === 'small' || plan === 'medium' ? plan : 'custom']
/** What a role is called. */
export const roleLabel = (role, plan) => accessFor(plan).labels[role] ?? ROLE_NAMES[role] ?? role
const LARGE = [...MEDIUM, 'corporate', 'multi_property', 'analytics']

export const PLANS = {
  small: {
    name: 'Small', rooms: 15, price: '$49', period: '/month', subtitle: 'Up to 15 rooms',
    features: [],
    sells: ['Owner + manager accounts, each with their own sign-in', 'Guest accounts + room QR portal', 'Your services on your website, ordered by guests', 'Unlimited bookings', 'Check-in / check-out', 'Billing & receipts (USD + SSP)', 'Guest service requests', 'Manager dashboard', 'Email support'],
  },
  medium: {
    name: 'Medium', rooms: 50, price: '$99', period: '/month', subtitle: 'Up to 50 rooms', popular: true,
    features: MEDIUM,
    sells: ['Everything in Small', 'More than one manager sign-in (e.g. night shift)', 'Cleaning lists', 'Repairs & upkeep schedules', 'Activity reports', 'Audit trail', 'PDF & Excel exports', 'Priority support'],
  },
  large: {
    name: 'Large', rooms: null, price: 'Custom', period: '', subtitle: '50+ rooms',
    features: LARGE,
    sells: ['Everything in Medium', 'Corporate & NGO invoicing', 'Multi-property view', 'Advanced analytics', 'Dedicated onboarding', 'SLA-backed support'],
  },
  pilot: {
    name: 'Pilot', rooms: null, price: 'Free', period: ' for 1 month', subtitle: 'Every feature while we pilot together',
    features: LARGE,
    sells: ['Everything in Large', 'On-site setup and training', 'Direct line to the SNCInn team'],
  },
}

/** Does this plan include the feature? Unknown plans get the front desk only. */
export const planHas = (plan, feature) => !feature || (PLANS[plan]?.features ?? []).includes(feature)

/** The cheapest plan that includes the feature (for "upgrade to …"). */
export const planFor = (feature) => ['small', 'medium', 'large'].find((p) => PLANS[p].features.includes(feature)) ?? 'large'
