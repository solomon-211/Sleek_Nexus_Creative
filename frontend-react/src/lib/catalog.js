// Everything SNC offers, in one list. The navbar menus, the search box, the
// welcome dialog, the home page and the project brief all read from here, so a
// service added once appears in all of them.
//
//   to       the page that explains this kind of work
//   service  the matching option in the project brief (pages/GetStarted.jsx)
//   tile     the group's solid colour and the picture shown on it
//   items    what a client can ask for; `words` are extra search terms

// Solid brand colours for picture tiles, each with the text colour that reads
// on it. Red is the red of the N in the SNC logo.
export const TONES = {
  navy:   { bg: 'bg-dark',     text: 'text-white',     soft: 'text-white/80' },
  orange: { bg: 'bg-primary',  text: 'text-[#13232D]', soft: 'text-[#13232D]/85' },
  red:    { bg: 'bg-[#D20A11]', text: 'text-white',     soft: 'text-white/90' },
  grey:   { bg: 'bg-gray-100', text: 'text-dark',      soft: 'text-dark/80' },
}

export const catalog = [
  {
    id: 'websites',
    title: 'Websites & apps',
    nav: 'Websites & apps',
    icon: 'fa-globe',
    line: 'Fast on any phone and any connection.',
    to: '/services/web-dev',
    service: 'Website',
    tile: { tone: 'navy', src: '/images/healthhub-screen.jpg', kind: 'screen', alt: 'The HealthHub Bridge website, built by Sleek Nexus Creative' },
    items: [
      { name: 'Business website',   note: 'Your organization online, on your own address', words: 'company site web page' },
      { name: 'Online shop',        note: 'Show products and take orders', words: 'ecommerce e-commerce store sell' },
      { name: 'Landing page',       note: 'One page for a campaign, launch or event', words: 'marketing campaign' },
      { name: 'Mobile app',         note: 'Android and iPhone, working offline', words: 'ios android phone', service: 'Mobile App' },
      { name: 'Web app or portal',  note: 'Sign-ins, dashboards and staff tools', words: 'dashboard login pwa', service: 'Web Application' },
      { name: 'UI/UX design',       note: 'Screens designed before anything is built', words: 'figma wireframe prototype interface', service: 'UI/UX Design' },
    ],
  },
  {
    id: 'software',
    title: 'Business software',
    nav: 'Software',
    icon: 'fa-code',
    line: 'Systems shaped around how you work.',
    to: '/services#software-dev',
    service: 'Business System',
    tile: { tone: 'grey', src: '/images/web-development.jpg', kind: 'photo', alt: 'Program code on a laptop screen' },
    items: [
      { name: 'Stock and sales system', note: 'Know what is in the store and what sold', words: 'inventory pos point of sale shop' },
      { name: 'Records system',         note: 'Move paper files into one safe place', words: 'database documents archive paperless' },
      { name: 'Hospital system',        note: 'Patients, lab, pharmacy and billing', words: 'clinic health medical emr' },
      { name: 'Payments and SMS',       note: 'Connect the services you already use', words: 'api integration mobile money' },
      { name: 'Repair or upgrade',      note: 'Fix and look after software you have', words: 'maintenance support update' },
    ],
  },
  {
    id: 'branding',
    title: 'Branding & design',
    nav: 'Branding & design',
    icon: 'fa-palette',
    line: 'A look people remember and trust.',
    to: '/services/branding',
    service: 'Branding & Design',
    tile: { tone: 'navy', src: '/images/rise-leadership-academy.png', kind: 'object', alt: 'Logo designed for Rise Leadership Academy' },
    items: [
      { name: 'Logo design', note: 'With every file, yours to keep', words: 'mark symbol emblem' },
      { name: 'Full brand identity', note: 'Logo, colors, type and a guide', words: 'visual identity corporate' },
      { name: 'Brand strategy and naming', note: 'Your name, message and audience', words: 'positioning slogan tagline voice' },
      { name: 'Brand guidelines', note: 'Rules your whole team can follow', words: 'style guide brand book manual' },
      { name: 'Brand refresh', note: 'Update the look, keep the recognition', words: 'rebrand redesign' },
      { name: 'Social media designs', note: 'Posts, covers and profile pictures', words: 'facebook instagram linkedin tiktok graphics' },
      { name: 'Adverts and campaigns', note: 'One idea across screen and print', words: 'advertising ads marketing promotion' },
      { name: 'Company profile', note: 'Who you are, in one clear document', words: 'capability statement business profile' },
      { name: 'Presentation design', note: 'Slides that match your brand', words: 'powerpoint pitch deck template' },
      { name: 'Event branding', note: 'Backdrops, stage, tags and programs', words: 'conference launch wedding backdrop' },
      { name: 'Logo animation and motion', note: 'Short moving pieces for video and social', words: 'motion graphics video intro animated' },
      { name: 'Illustrations and infographics', note: 'Make an idea or a number easy to see', words: 'drawing chart icon artwork' },
    ],
  },
  {
    id: 'print',
    title: 'Flyers & print',
    nav: 'Flyers & print',
    icon: 'fa-print',
    line: 'Designed for print, ready to hand out.',
    to: '/services/print#print',
    service: 'Flyers & Print',
    tile: { tone: 'red', src: '/images/snc-roll-up-banner.jpg', kind: 'object', alt: 'Roll-up banner designed by Sleek Nexus Creative' },
    items: [
      { name: 'Flyers', note: 'One message, easy to hand out', words: 'leaflet handbill flier' },
      { name: 'Brochures', note: 'Folded pages that tell the full story', words: 'booklet leaflet catalogue' },
      { name: 'Posters', note: 'For walls, windows and notice boards', words: 'print' },
      { name: 'Roll-up banners', note: 'For events, offices and stands', words: 'banner pull up stand exhibition' },
      { name: 'Business cards', note: 'Your details, worth keeping', words: 'name card visiting card' },
      { name: 'Letterheads and stationery', note: 'Letterheads, envelopes, stamps, receipts', words: 'invoice book stamp envelope office' },
      { name: 'Signs and billboards', note: 'Shop fronts, offices and roadsides', words: 'signage signboard signpost hoarding' },
      { name: 'Stickers and labels', note: 'For products, windows and giveaways', words: 'decal label' },
      { name: 'Packaging', note: 'Boxes and bags that sell the product', words: 'box bag wrapper' },
      { name: 'Reports and magazines', note: 'Annual reports, newsletters and books', words: 'publication layout book cover newsletter' },
      { name: 'Certificates and ID cards', note: 'For schools, staff and events', words: 'badge award diploma staff card lanyard' },
      { name: 'Invitations and programs', note: 'Weddings, graduations and ceremonies', words: 'programme invitation card wedding graduation funeral' },
      { name: 'Menus and price lists', note: 'For restaurants, hotels and shops', words: 'restaurant hotel menu' },
      { name: 'Calendars and notebooks', note: 'Your brand on the desk all year', words: 'diary planner' },
    ],
  },
  {
    id: 'clothing',
    title: 'Clothing & gifts',
    nav: 'Clothing & gifts',
    icon: 'fa-shirt',
    line: 'Your logo, worn by your people.',
    to: '/services/print#clothing',
    service: 'Branded Clothing',
    tile: { tone: 'orange', src: '/images/chinkoh-hoodie.png', kind: 'object', alt: 'Black hoodie with the Chinkoh Enterprise logo' },
    items: [
      { name: 'Hoodies', note: 'For teams, events and launches', words: 'hoody jumper merchandise merch' },
      { name: 'T-shirts', note: 'Short sleeve and sleeveless', words: 'tshirt tee shirt merchandise merch' },
      { name: 'Sweatshirts', note: 'Crew neck, light or dark', words: 'sweater jumper merchandise' },
      { name: 'Polo shirts and uniforms', note: 'For staff, schools and teams', words: 'uniform workwear polo school jersey' },
      { name: 'Caps', note: 'With your logo on the front', words: 'hat cap merchandise' },
      { name: 'Mugs, bottles and bags', note: 'Gifts people keep using', words: 'gift souvenir tote bag mug bottle pen merchandise promotional' },
      { name: 'Event collection', note: 'One design across several pieces', words: 'independence day campaign merchandise' },
    ],
  },
  {
    id: 'learning',
    title: 'Learning platforms',
    nav: 'Learning',
    icon: 'fa-graduation-cap',
    line: 'For schools and training centers.',
    to: '/services#edtech',
    service: 'E-Learning Platform',
    tile: { tone: 'navy', src: '/images/edtech-learning.jpg', kind: 'photo', alt: 'Students learning together on laptops' },
    items: [
      { name: 'School system',       note: 'Students, classes and results', words: 'student information records education' },
      { name: 'Online courses',      note: 'Lessons, video and certificates', words: 'lms elearning e-learning' },
      { name: 'Tests and results',   note: 'Set, mark and follow progress', words: 'exam quiz assessment' },
      { name: 'Virtual classroom',   note: 'Teach live from anywhere', words: 'video online class' },
    ],
  },
  {
    id: 'consulting',
    title: 'IT consulting & training',
    nav: 'IT consulting',
    icon: 'fa-comments',
    line: 'What to build, buy or leave alone.',
    to: '/services/consulting',
    service: 'IT Consulting',
    tile: { tone: 'grey', src: '/images/web-mobile-apps.jpg', kind: 'photo', alt: 'Two people planning a project together at a laptop' },
    items: [
      { name: 'Technology plan',  note: 'Clear next steps before you spend', words: 'strategy digital transformation' },
      { name: 'Security check',   note: 'Find the weak points and close them', words: 'audit cyber compliance' },
      { name: 'Move to the cloud', note: 'Safer files, reachable anywhere', words: 'hosting migration email' },
      { name: 'Staff training',   note: 'Your team runs it without us', words: 'workshop skills' },
    ],
  },
]

// Every offer, with the group it belongs to.
export const offers = catalog.flatMap((g) => g.items.map((item) => ({ ...item, group: g })))

// Opens the project brief with this offer already filled in.
export const briefLink = (name) => `/get-started?need=${encodeURIComponent(name)}#project-form`

export const findOffer = (name) => offers.find((o) => o.name.toLowerCase() === String(name || '').toLowerCase())

// What the search box types out by itself: "Search for …".
export const searchPrompts = [
  'website design', 'logo design', 'flyers', 'mobile apps', 'branded hoodies',
  'roll-up banners', 'school systems', 'business cards', 'online shops', 'T-shirts',
  'company profiles', 'social media designs', 'shop signs',
]
