import { SNCINN_LIVE } from './sncinn-live'
// Portfolio content — the single source for the /work page and for the brand
// gallery on /services/branding, so a project added here appears in both.
//
// To add a project: append to `brandWork` (image-led work) or add another
// `featured`-shaped object and render it on Work.jsx. Put the image in
// public/images and run `npm run images` to generate its WebP variants.

// EduPortal's address stopped answering (checked 13 December 2026: its DNS
// points to 127.0.0.1). Put the working address back here and its buttons and
// "Live" labels return on their own.
export const EDUPORTAL_URL  = null // was 'https://eduportalss.solomonleek.tech'
export const HEALTHHUB_URL  = 'https://healthhubbridge.tech'
export const SNCINN_URL     = null // not yet deployed

// Live products — shown on Home, on /work, and in the Innovation Hub's
// "Innovation in Action". Everything said here should be true of the live
// site; check it there before changing a claim.
// Set `hidden: true` to take a product off the site without deleting it.
const allProducts = [
  // Left out of the deployed site entirely until SNCInn launches.
  ...(SNCINN_LIVE ? [{
    id: 'sncinn',
    hidden: true, // off the site for now; remove this line to bring it back
    title: 'SNCInn',
    sector: 'Hospitality',
    icon: 'fa-hotel',
    tagline: 'Hotel management built for South Sudan',
    url: null,
    displayUrl: 'Coming Soon',
    cta: 'Learn More',
    summary: 'A multi-tenant, offline-capable hotel management platform — rooms, bookings, check-in/out, billing in USD and SSP, guest service requests, housekeeping workflows, and a manager dashboard. Built for hotels from Juba to Malakal.',
    short: 'Rooms, bookings, billing, and guest requests in one platform — designed for South Sudan\'s hotels, with offline-first support for power and internet outages.',
    facts: [
      { icon: 'fa-hotel',        label: 'Multi-Hotel Platform' },
      { icon: 'fa-wifi',         label: 'Offline-First' },
      { icon: 'fa-dollar-sign',  label: 'USD + SSP Billing' },
    ],
    capabilities: [
      { icon: 'fa-calendar-check', title: 'Rooms & Bookings',      desc: 'Live room calendar, walk-in and online bookings, and transactional double-booking prevention.' },
      { icon: 'fa-file-invoice-dollar', title: 'Billing & Payments', desc: 'Cash, mobile money, and bank transfer recording. Branded PDF invoices in USD and SSP.' },
      { icon: 'fa-bell',         title: 'Guest Service Requests',  desc: 'Guests scan a QR code to request cleaning or report issues. Staff get instant alerts with automatic escalation.' },
    ],
    services: ['Software development', 'UI/UX design', 'Hospitality Technology'],
  }] : []),
  {
    id: 'eduportal',
    title: 'EduPortal South Sudan',
    sector: 'Education',
    icon: 'fa-graduation-cap',
    tagline: 'Learning that reaches every student in South Sudan',
    url: EDUPORTAL_URL,
    displayUrl: 'Temporarily offline',
    cta: 'Visit EduPortal',
    summary: 'A full-scale education platform we designed, built, and deployed, helping learners across all 10 states discover schools, apply for scholarships, and track their progress, completely free.',
    short: 'Learners across all 10 states discover schools, apply for scholarships, and track their progress, completely free.',
    facts: [
      { icon: 'fa-map-marker-alt',     label: '10 states covered' },
      { icon: 'fa-hand-holding-heart', label: 'Always free' },
      ...(EDUPORTAL_URL ? [{ icon: 'fa-signal', label: 'Live in production' }] : []),
    ],
    capabilities: [
      { icon: 'fa-magnifying-glass', title: 'School discovery',  desc: 'Learners find schools across every state from one place.' },
      { icon: 'fa-award',            title: 'Scholarships',      desc: 'Scholarship opportunities gathered together, with applications handled on the platform.' },
      { icon: 'fa-chart-line',       title: 'Progress tracking', desc: 'Each learner can follow their own progress over time.' },
    ],
    services: ['Software development', 'UI/UX design', 'Educational technology'],
  },
  {
    id: 'healthhub',
    title: 'HealthHub Bridge',
    sector: 'Healthcare',
    icon: 'fa-heart-pulse',
    tagline: 'Faster records, faster referrals',
    url: HEALTHHUB_URL,
    displayUrl: 'healthhubbridge.tech',
    cta: 'Visit HealthHub Bridge',
    summary: "A hospital management system built for facilities where the network can't be trusted: registration, triage, consultation, laboratory, pharmacy, and billing in one place, with patient referrals at its core. Now piloting at Bor State Hospital.",
    short: 'Hospital records and referrals in one system, from registration to billing, built to keep working when the network drops. Piloting at Bor State Hospital.',
    facts: [
      { icon: 'fa-hospital', label: 'Piloting at Bor State Hospital' },
      { icon: 'fa-wifi',     label: 'Built for weak networks' },
      { icon: 'fa-signal',   label: 'Live in production' },
    ],
    capabilities: [
      { icon: 'fa-hospital-user',    title: 'One system, every desk',         desc: 'Registration, triage, consultation, lab, pharmacy, and billing share one patient record.' },
      { icon: 'fa-share-from-square', title: 'Referrals at the core',          desc: 'Built around the referral record, the paperwork that can take 30 to 60 minutes to prepare by hand.' },
      { icon: 'fa-wifi',             title: 'Keeps working offline',          desc: 'Check-ins, viewed records, and lab orders carry on without signal and sync when the connection returns.' },
    ],
    services: ['Software development', 'UI/UX design', 'Health technology'],
  },
]

// Products a visitor can open come first.
export const liveProducts = allProducts
  .filter((p) => !p.hidden)
  .sort((a, b) => Number(Boolean(b.url)) - Number(Boolean(a.url)))

// `tone` is the solid colour the piece is shown on (see TONES in catalog.js).
export const brandWork = [
  {
    src: '/images/snc-future-hoodie.png',
    title: 'SNC Cultivate the Future hoodie',
    category: 'Clothing',
    tone: 'grey',
    badge: 'New',
    desc: 'Our own hoodie: the map of South Sudan outlined in SNC orange, around “Cultivate the Future”.',
  },
  {
    src: '/images/chinkoh-hoodie.png',
    title: 'Chinkoh Enterprise hoodie',
    category: 'Clothing',
    tone: 'orange',
    badge: 'Sold out',
    desc: 'Black hoodie carrying the full-color Chinkoh Enterprise logo.',
  },
  {
    src: '/images/rise-leadership-academy.png',
    title: 'Rise Leadership Academy',
    category: 'Logos',
    tone: 'navy',
    desc: 'Full brand identity for a school preparing the next generation of leaders.',
  },
  {
    src: '/images/independence-hoodie.png',
    title: 'Independence Day hoodie',
    category: 'Clothing',
    tone: 'red',
    desc: 'A butterfly in the colors of the South Sudan flag, made for 9 July.',
  },
  {
    src: '/images/snc-roll-up-banner.jpg',
    title: 'Roll-up banner',
    category: 'Print',
    tone: 'red',
    desc: 'Our own event banner: mission, values and contacts on one tall stand.',
  },
  {
    src: '/images/honoring-excellence.png',
    title: 'Honoring Our Past sweatshirt',
    category: 'Clothing',
    tone: 'navy',
    desc: 'White crew neck with the map of South Sudan in the national colors.',
  },
  {
    src: '/images/orange-t-shirt.png',
    title: 'Dr. John Garang’s Vision T-shirt',
    category: 'Clothing',
    tone: 'navy',
    desc: 'The map drawn as a gold pendant, on a warm brown tee.',
  },
  {
    src: '/images/independence-heart-hoodie.png',
    title: 'Independence heart hoodie',
    category: 'Clothing',
    tone: 'red',
    desc: 'A finger heart drawn in the flag’s colors, with a small flag above it.',
  },
  {
    src: '/images/white-hoodie-gold-print.png',
    title: 'Dr. John Garang’s Vision hoodie',
    category: 'Clothing',
    tone: 'orange',
    desc: 'The same pendant design in gold on a black hoodie.',
  },
  {
    src: '/images/fresh-identity.png',
    title: 'Dr. John Garang’s Vision sleeveless',
    category: 'Clothing',
    tone: 'red',
    desc: 'The collection’s sleeveless piece, cut for warm days.',
  },
  {
    src: '/images/building-the-future.png',
    title: 'Honoring Our Past hoodie',
    category: 'Clothing',
    tone: 'grey',
    desc: 'Honoring our past, building our future: the black hoodie of the set.',
  },
  {
    src: '/images/snc-social-banner.jpg',
    title: 'Social media cover',
    category: 'Print',
    tone: 'orange',
    desc: 'The cover we designed for our own pages.',
  },
]

// Filter chips on /work, in display order. 'All' is added by the page.
export const brandCategories = [...new Set(brandWork.map((w) => w.category))]
