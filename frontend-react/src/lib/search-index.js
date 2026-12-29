// What the site search can find. Built from the same data the pages use —
// SEO descriptions, FAQ answers, live products — so it stays current as
// that content changes, with no separate list to maintain.

import { pageSeo } from './seo-data'
import { liveProducts } from './work-data'
import { offers, briefLink } from './catalog'
import { PORTAL_OPEN } from './apply-auth'

// Friendly names and icons for each route; descriptions come from seo-data.
const PAGES = [
  { to: '/',                     title: 'Home',                     icon: 'fa-house',            group: 'Pages' },
  { to: '/about',                title: 'About us',                 icon: 'fa-circle-info',      group: 'Pages' },
  { to: '/services',             title: 'All services & packages',  icon: 'fa-layer-group',      group: 'Pages' },
  { to: '/work',                 title: 'Our work',                 icon: 'fa-briefcase',        group: 'Pages' },
  { to: '/innovation-hub',       title: 'Innovation Hub',           icon: 'fa-lightbulb',        group: 'Pages' },
  { to: '/get-started',          title: 'Start a project',          icon: 'fa-paper-plane',      group: 'Pages' },
  ...(PORTAL_OPEN ? [{ to: '/apply', title: 'Apply for help (online application)', icon: 'fa-file-pen', group: 'Pages' }] : []),
  { to: '/contact',              title: 'Contact us',               icon: 'fa-envelope',         group: 'Pages' },
  { to: '/services/web-dev',     title: 'Web development',          icon: 'fa-code',             group: 'Services' },
  { to: '/services/mobile-apps', title: 'Mobile app development',   icon: 'fa-mobile-screen',    group: 'Services' },
  { to: '/services/ui-ux',       title: 'UI/UX design',             icon: 'fa-pencil-ruler',     group: 'Services' },
  { to: '/services/branding',    title: 'Branding & identity',      icon: 'fa-palette',          group: 'Services' },
  { to: '/services/consulting',  title: 'IT consulting',            icon: 'fa-laptop-code',      group: 'Services' },
  { to: '/services/print',       title: 'Print & branded clothing', icon: 'fa-print',            group: 'Services' },
  { to: '/services#edtech',      title: 'Educational technology',   icon: 'fa-graduation-cap',   group: 'Services', desc: 'Learning platforms, course delivery, and student records for schools and training programmes.' },
  { to: '/privacy',              title: 'Privacy Policy',           icon: 'fa-shield-halved',    group: 'Pages' },
  { to: '/terms',                title: 'Terms of Service',         icon: 'fa-file-contract',    group: 'Pages' },
]

export const searchIndex = [
  // What clients can ask for. Choosing one opens the brief with it filled in.
  ...offers.map((o) => ({
    title: o.name,
    desc: o.note,
    keywords: `${o.words} ${o.group.title}`,
    icon: o.group.icon,
    group: 'Offers',
    to: briefLink(o.name),
    boost: 3,
  })),
  ...PAGES.map((p) => {
    const seo = pageSeo[p.to.split('#')[0]] || {}
    return { ...p, desc: p.desc || seo.description || '', keywords: seo.keywords || '' }
  }),
  ...liveProducts.map((p) => ({
    title: p.title,
    desc: p.short,
    keywords: `${p.sector} ${p.tagline} live product platform`,
    icon: p.icon,
    group: 'Live Products',
    ...(p.url ? { href: p.url } : { to: `/work#${p.id}` }),
  })),
  ...Object.entries(pageSeo).flatMap(([route, seo]) =>
    (seo.faq || []).map(({ q, a }) => ({ title: q, desc: a, keywords: '', icon: 'fa-circle-question', group: 'Questions', to: route })),
  ),
]

const FILLER = new Set(['i', 'a', 'an', 'the', 'need', 'want', 'for', 'my', 'some', 'new', 'and', 'of', 'to'])

// Every word typed must appear somewhere; title hits rank above description hits.
export function search(query) {
  // "I need a website" should find the same things as "website".
  const words = query.toLowerCase().split(/\s+/).filter((w) => w && !FILLER.has(w))
  if (!words.length) return []
  return searchIndex
    .map((item) => {
      const title = item.title.toLowerCase()
      const body = `${item.desc} ${item.keywords}`.toLowerCase()
      let score = item.boost || 0
      for (const w of words) {
        if (title.startsWith(w)) score += 6
        else if (title.includes(w)) score += 4
        else if (body.includes(w)) score += 1
        else return null
      }
      return { item, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 7)
    .map(({ item }) => item)
}
