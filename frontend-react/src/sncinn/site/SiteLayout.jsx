// The SNCInn website's own frame, styled like the Sleek Nexus Creative site:
// the same deep navy navbar and footer, white menu text with the current page
// in orange, orange footer titles on one line with the logo, and the same
// contact cards and bottom bar. Only the logo, links and words are SNCInn's.
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, Play, LogIn, ArrowUpRight, Phone, Mail, MapPin, MessageCircle, ArrowUp } from 'lucide-react'
import { SNCINN_EMAIL, SNCINN_PHONE, SNCINN_TEL, SNCINN_WHATSAPP } from './contact-info'

const LINKS = [
  { to: '/sncinn', label: 'Home', end: true },
  { to: '/sncinn/features', label: 'Features' },
  { to: '/sncinn/hotels', label: 'Hotels' },
  { to: '/sncinn/pricing', label: 'Pricing' },
  { to: '/sncinn/contact', label: 'Contact' },
]

// The navbar and footer colour, the same deep navy as the SNC site.
const NAVY = 'bg-[#13232D]'

// As on the SNC navbar: white menu text, the current page in orange.
const linkClass = ({ isActive }) =>
  `text-sm font-medium uppercase px-3 py-2 rounded-lg transition-all duration-200 whitespace-nowrap ${
    isActive ? 'text-primary font-semibold' : 'text-white/80 hover:text-white hover:bg-white/[0.08]'
  }`

// Footer column titles, as on the SNC footer: orange, in a row as tall as the
// logo so the titles and the logo line up on one straight line.
const headingClass = 'h-11 flex items-center text-sm font-black uppercase tracking-widest text-primary mb-4'

export default function SiteLayout() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // A new page opens at the top, unless the link points at a section (#offline).
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const t = setTimeout(() => {
      const el = document.getElementById(hash.slice(1))
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' })
    }, 120)
    return () => clearTimeout(t)
  }, [pathname, hash])

  return (
    <div className="sncinn-site flex min-h-screen flex-col bg-white">
      <a href="#sncinn-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[10000] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:font-semibold focus:text-dark">Skip to main content</a>

      <nav className={`fixed inset-x-0 top-0 z-[9999] h-[72px] ${NAVY} transition-shadow duration-300 ${scrolled ? 'shadow-[0_4px_24px_rgba(0,0,0,0.25)]' : ''}`} aria-label="SNCInn">
        <div className="container-page flex h-full items-center gap-4">
          <Link to="/sncinn" onClick={() => setOpen(false)} className="flex flex-shrink-0 items-center" aria-label="SNCInn home">
            <img src="/images/sncinn-logo-light.png" alt="SNCInn — Hotel Management System" width="640" height="308" className="h-11 w-auto" />
          </Link>

          <ul className="ml-auto mr-3 hidden items-center gap-0.5 lg:flex">
            {LINKS.map((l) => <li key={l.to}><NavLink to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink></li>)}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link to="/sncinn/login" className="flex h-10 items-center gap-2 rounded-lg bg-white/[0.08] px-3 text-sm text-white/70 transition-all hover:bg-white/[0.14] hover:text-white">
              <LogIn size={15} aria-hidden="true" /> Sign in
            </Link>
            <Link to="/sncinn/demo" className="btn-primary text-sm uppercase">
              <Play size={13} fill="currentColor" aria-hidden="true" /> Explore the demo
            </Link>
          </div>

          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}
            className={`ml-auto flex h-11 w-11 items-center justify-center rounded-[10px] border-[1.5px] text-white lg:hidden ${open ? 'border-primary bg-primary' : 'border-white/20 bg-white/10'}`}>
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}
              className={`max-h-[calc(100vh-72px)] overflow-y-auto border-t border-white/10 ${NAVY} pb-6 shadow-[0_16px_40px_rgba(0,0,0,0.2)] lg:hidden`}>
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)}
                  className={({ isActive }) => `block border-b border-l-[3px] border-b-white/[0.06] px-6 py-3.5 text-base font-medium uppercase ${isActive ? 'border-l-primary bg-white/[0.08] text-white' : 'border-l-transparent text-white/75 hover:bg-white/[0.05] hover:text-white'}`}>
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-5 grid grid-cols-2 gap-3 px-6">
                <Link to="/sncinn/login" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center gap-2 rounded-lg bg-white/10 text-sm font-semibold uppercase text-white">
                  <LogIn size={15} aria-hidden="true" /> Log in
                </Link>
                <Link to="/sncinn/demo" onClick={() => setOpen(false)} className="btn-primary text-sm uppercase">Demo</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main id="sncinn-main" className="flex-1 pt-[72px]">
        <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
          <Outlet />
        </motion.div>
      </main>

      <footer className={`${NAVY} text-white`} aria-label="SNCInn footer">
        {/* The orange band, as on the Sleek Nexus Creative footer. The slanted
            orange bars of the call-to-action above run down into it. */}
        <section className="relative overflow-hidden bg-primary text-white" aria-label="Not ready yet?">
          <div className="pointer-events-none absolute inset-0 bg-motif-light opacity-[0.12]" />
          <div className="container-page relative flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center sm:py-12">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-white/80">Not Ready Yet?</p>
              <h2 className="font-heading text-2xl font-black uppercase leading-tight text-white sm:text-3xl" style={{ letterSpacing: '-0.02em' }}>See the pricing before you decide.</h2>
            </div>
            <Link to="/sncinn/pricing" className="btn-light flex-shrink-0 whitespace-nowrap">View Pricing</Link>
          </div>
        </section>
        {/* Brand, then the links people actually look for in a footer:
            what SNCInn does, the hotel directory, the three sign-ins, and help. */}
        <div className="container-page pt-14 pb-8">
          <div className="grid gap-x-8 gap-y-12 border-b border-white/10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">
            <div className="flex flex-col gap-5">
              <Link to="/sncinn" className="flex h-11 w-fit items-center" aria-label="SNCInn home">
                <img src="/images/sncinn-logo-light.png" alt="SNCInn" width="640" height="308" className="h-11 w-auto" />
              </Link>
              <div className="max-w-sm">
                <p className="font-heading text-base font-bold leading-snug text-white">
                  <span className="block">Where paper registers end,</span>
                  <span className="block text-primary">SNCInn begins.</span>
                </p>
                <p className="mt-3 text-sm leading-relaxed text-white/60">Hotel management built for South Sudan by Sleek Nexus Creative.</p>
              </div>
            </div>
            <FooterCol title="Product" links={[
              ['Features', '/sncinn/features'], ['Front desk & billing', '/sncinn/features#front-desk'], ['Works offline', '/sncinn/features#offline'],
              ['Plans & pricing', '/sncinn/pricing'], ['Live demo', '/sncinn/demo'],
            ]} />
            <FooterCol title="Hotels & guests" links={[
              ['Find a hotel and book', '/sncinn/hotels'], ['List your hotel: free pilot', '/sncinn/contact'],
            ]} />
            <FooterCol title="Sign in" links={[
              ['Owner sign-in', '/sncinn/owner/login'], ['Manager sign-in', '/sncinn/manager/login'], ['Guest sign-in', '/sncinn/stay/login'],
            ]} />
            <div>
              <p className={headingClass}>Get in touch</p>
              <ul className="space-y-3">
                <li><ContactCard href={`mailto:${SNCINN_EMAIL}`} icon={Mail} label="Email us" value={SNCINN_EMAIL} /></li>
                <li><ContactCard href={SNCINN_TEL} icon={Phone} label="Call us" value={SNCINN_PHONE} /></li>
                <li><ContactCard href={SNCINN_WHATSAPP} icon={MessageCircle} label="WhatsApp" value="Chat with the team" external /></li>
              </ul>
              <p className="mt-5 flex items-center gap-2 text-sm text-white/60"><MapPin size={15} className="text-primary" aria-hidden="true" /> Based in Juba, South Sudan</p>
            </div>
          </div>

          {/* Bottom bar, as on the SNC footer */}
          <div className="flex flex-col-reverse items-center justify-between gap-4 pt-6 text-sm text-white/70 sm:flex-row">
            <p>© {new Date().getFullYear()} SNCInn by Sleek Nexus Creative</p>
            <div className="flex flex-wrap items-center justify-center gap-6">
              <Link to="/privacy" className="transition-colors hover:text-white">Privacy</Link>
              <Link to="/terms" className="transition-colors hover:text-white">Terms</Link>
              <a href="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-white">Sleek Nexus Creative <ArrowUpRight size={14} aria-hidden="true" /></a>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white/80 transition-colors hover:bg-primary hover:text-[#1B2F3B]">
                <ArrowUp size={14} aria-hidden="true" /> Back to top
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FooterCol({ title, links }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label={title}>
      <p className={headingClass}>{title}</p>
      <ul className="space-y-3">
        {links.map(([label, to]) => (
          <li key={label}>
            <Link to={to} className={`text-sm transition-colors hover:text-primary ${pathname === to ? 'font-semibold text-primary' : 'text-white/75'}`}>{label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// A contact link as on the SNC footer: orange icon tile, small label, bold value.
function ContactCard({ href, icon: Icon, label, value, external }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="group flex items-center gap-4 rounded-2xl bg-white/[0.06] p-3 transition-colors hover:bg-white/10">
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[28%] bg-primary text-white shadow-[0_6px_14px_-6px_rgba(254,127,45,0.55)]"><Icon size={18} aria-hidden="true" /></span>
      <span className="min-w-0">
        <span className="block text-xs text-white/70">{label}</span>
        <span className="block truncate text-sm font-semibold text-white transition-colors group-hover:text-primary sm:text-base">{value}</span>
      </span>
    </a>
  )
}
