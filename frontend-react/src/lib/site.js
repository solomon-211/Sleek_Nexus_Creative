// Contact details shared across pages, so a changed number or address is a
// one-line edit instead of a hunt through every component.

export const PHONE_DISPLAY = '+211 925 277 700'
export const PHONE_E164    = '+211925277700'
export const EMAIL         = 'info@sleeknexuscreative.com'

const WHATSAPP_NUMBER = '211925277700'

// Builds a wa.me link, optionally with a pre-filled opening message.
export function whatsappUrl(text) {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

// Headline numbers, shown on Home, About, and Get Started. One list, so the
// three pages can never quote different figures or word them differently.
export const companyStats = [
  { icon: 'fa-project-diagram', value: 10, suffix: '+', label: 'Projects Delivered' },
  { icon: 'fa-user-graduate',   value: 50, suffix: '+', label: 'Learners Supported' },
  { icon: 'fa-handshake',       value: 5,  suffix: '+', label: 'Partner Organizations' },
  { icon: 'fa-calendar-check',  value: 2025, suffix: '', label: 'Founded in Juba' },
]

// Social profiles, shown in the footer and on the Contact page. Only add a
// profile here once it exists — and add it to the `sameAs` lists in
// index.html and src/lib/seo-data.js at the same time.
export const socials = [
  { label: 'Facebook',  icon: 'fa-facebook-f',  href: 'https://www.facebook.com/share/183ufB9mqx/?mibextid=wwXIfr' },
  { label: 'LinkedIn',  icon: 'fa-linkedin-in', href: 'https://www.linkedin.com/company/sleek-nexus-creative/' },
  { label: 'Instagram', icon: 'fa-instagram',   href: 'https://www.instagram.com/sleek_nexus_creative' },
  { label: 'WhatsApp',  icon: 'fa-whatsapp',    href: whatsappUrl() },
]

// Office hours in Juba time (UTC+2). Returns { open, row }: row is today's line
// in `officeHours`.
export const officeHours = [
  ['Monday – Friday', '9:00 AM – 6:00 PM'],
  ['Saturday', '10:00 AM – 4:00 PM'],
  ['Sunday', 'Closed'],
]
export function officeStatus(now = new Date()) {
  const juba = new Date(now.getTime() + 2 * 60 * 60 * 1000)
  const day = juba.getUTCDay() // 0 = Sunday
  const hour = juba.getUTCHours() + juba.getUTCMinutes() / 60
  if (day === 0) return { open: false, row: 2 }
  if (day === 6) return { open: hour >= 10 && hour < 16, row: 1 }
  return { open: hour >= 9 && hour < 18, row: 0 }
}
