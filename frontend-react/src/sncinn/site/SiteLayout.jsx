// The SNCInn website's own frame, built on the Sleek Nexus Creative design
// system (same navy navbar treatment, buttons, type and footer style) but
// with SNCInn's logo, navigation and footer.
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

// The current page gets a clear orange line under it; hover only brightens.
const linkClass = ({ isActive }) =>
  `relative flex h-[72px] items-center px-4 text-[0.95rem] font-bold uppercase tracking-wide whitespace-nowrap transition-colors duration-200
   after:absolute after:inset-x-3.5 after:bottom-3 after:h-[3px] after:rounded-full after:bg-primary after:transition-transform after:duration-300 ${
    isActive ? 'text-[#A8420B] after:scale-x-100' : 'text-dark after:scale-x-0 hover:text-[#A8420B]'
  }`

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

      <nav className={`fixed inset-x-0 top-0 z-[9999] h-[72px] border-b bg-white transition-shadow duration-300 ${scrolled ? 'border-gray-200 shadow-[0_8px_30px_rgba(16,24,40,0.08)]' : 'border-gray-100'}`} aria-label="SNCInn">
        <div className="container-page flex h-full items-center gap-4">
          <Link to="/sncinn" onClick={() => setOpen(false)} className="flex flex-shrink-0 items-center" aria-label="SNCInn home">
            <img src="/images/sncinn-logo.png" alt="SNCInn — Hotel Management System" width="640" height="308" className="h-12 w-auto" />
          </Link>

          <ul className="ml-4 hidden h-full items-center lg:flex">
            {LINKS.map((l) => <li key={l.to}><NavLink to={l.to} end={l.end} className={linkClass}>{l.label}</NavLink></li>)}
          </ul>

          <div className="ml-auto hidden items-center gap-2 lg:flex">
            <Link to="/sncinn/login" className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 px-3.5 text-sm font-semibold uppercase text-dark transition-all hover:border-dark">
              <LogIn size={15} aria-hidden="true" /> Sign in
            </Link>
            <Link to="/sncinn/demo" className="btn-primary text-sm uppercase">
              <Play size={13} fill="currentColor" aria-hidden="true" /> Explore the demo
            </Link>
          </div>

          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-[10px] border-[1.5px] border-gray-200 bg-white text-dark lg:hidden">
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}
              className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-gray-100 bg-white pb-6 shadow-lg lg:hidden">
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)}
                  className={({ isActive }) => `block border-b border-l-4 border-b-gray-100 px-6 py-3.5 text-base font-semibold uppercase ${isActive ? 'border-l-primary bg-primary/5 text-dark' : 'border-l-transparent text-dark/70 hover:text-dark'}`}>
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-5 grid grid-cols-2 gap-3 px-6">
                <Link to="/sncinn/login" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center gap-2 rounded-lg border border-gray-200 text-sm font-semibold uppercase text-dark">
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

      <footer className="bg-dark text-white" aria-label="SNCInn footer">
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
        <div className="container-page grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.3fr]">
          <div>
            <img src="/images/sncinn-logo-light.png" alt="SNCInn" width="640" height="308" className="h-14 w-auto" />
            <p className="mt-5 font-heading text-lg font-black uppercase leading-tight">Where paper registers end, <span className="text-primary">SNCInn begins.</span></p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">Hotel management built for South Sudan by Sleek Nexus Creative.</p>
          </div>
          <FooterCol title="Product" links={[
            ['Features', '/sncinn/features'], ['Front desk & billing', '/sncinn/features#front-desk'], ['Works offline', '/sncinn/features#offline'],
            ['Plans & pricing', '/sncinn/pricing'], ['Live demo', '/sncinn/demo'],
          ]} />
          <FooterCol title="For hotels & guests" links={[
            ['Find a hotel and book', '/sncinn/hotels'], ['List your hotel: free pilot', '/sncinn/contact'],
          ]} />
          <FooterCol title="Sign in" links={[
            ['Owner sign-in', '/sncinn/owner/login'], ['Manager sign-in', '/sncinn/manager/login'], ['Guest sign-in', '/sncinn/stay/login'],
          ]} />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Get in touch</p>
            <div className="mt-4 grid gap-2.5">
              <ContactCard href={`mailto:${SNCINN_EMAIL}`} icon={Mail} label="Email us" value={SNCINN_EMAIL} />
              <ContactCard href={SNCINN_TEL} icon={Phone} label="Call us" value={SNCINN_PHONE} />
              <ContactCard href={SNCINN_WHATSAPP} icon={MessageCircle} label="WhatsApp" value="Chat with the team" external />
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-white/60"><MapPin size={15} className="text-primary" aria-hidden="true" /> Based in Juba, South Sudan</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 text-xs text-white/45">
            <p>© {new Date().getFullYear()} SNCInn by Sleek Nexus Creative. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/privacy" className="font-semibold text-white/70 hover:text-white">Privacy</Link>
              <Link to="/terms" className="font-semibold text-white/70 hover:text-white">Terms</Link>
              <a href="/" className="inline-flex items-center gap-1.5 font-semibold text-white/70 hover:text-primary">Sleek Nexus Creative <ArrowUpRight size={13} aria-hidden="true" /></a>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center gap-1.5 font-semibold text-white/70 hover:text-white">
                <ArrowUp size={13} aria-hidden="true" /> Back to top
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FooterCol({ title, links }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-primary">{title}</p>
      <ul className="mt-4 space-y-3">
        {links.map(([label, to]) => <li key={label}><Link to={to} className="text-sm text-white/75 transition-colors hover:text-white">{label}</Link></li>)}
      </ul>
    </div>
  )
}

function ContactCard({ href, icon: Icon, label, value, external }) {
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 transition-colors hover:border-primary/50 hover:bg-white/[0.07]">
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary text-dark"><Icon size={16} aria-hidden="true" /></span>
      <span className="min-w-0"><span className="block text-[0.7rem] uppercase tracking-wider text-white/50">{label}</span><span className="block truncate text-sm font-semibold text-white">{value}</span></span>
    </a>
  )
}
