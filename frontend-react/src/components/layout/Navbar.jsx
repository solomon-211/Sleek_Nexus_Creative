import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Img from '../ui/Img'
import TilePicture from '../ui/TilePicture'
import SearchBox from './SearchBox'
import { catalog, briefLink, TONES } from '../../lib/catalog'
import { SNCINN_LIVE } from '../../lib/sncinn-live'
import { PHONE_DISPLAY, PHONE_E164, officeStatus } from '../../lib/site'

const pages = [
  { label: 'Our work', to: '/work' },
  { label: 'About',    to: '/about' },
  { label: 'Hub',      to: '/innovation-hub' },
  // Shown only once SNCInn is launched (lib/sncinn-live.js).
  ...(SNCINN_LIVE ? [{ label: 'SNCInn', to: '/sncinn' }] : []),
  { label: 'Contact',  to: '/contact' },
]

const ALL = 'all'

// ── Desktop panels ────────────────────────────────────────────────────────────

// One kind of work: everything in it, and a picture of it on its solid colour.
function GroupPanel({ group }) {
  return (
    <div className="grid grid-cols-[1fr_18rem] gap-10 xl:grid-cols-[1fr_24rem]">
      <div>
        <p className="text-xl font-black uppercase tracking-tight text-dark">{group.title}</p>
        <p className="mt-1 text-muted">{group.line} Pick one to start a short brief.</p>
        <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1 xl:grid-cols-3">
          {group.items.map((item) => (
            <li key={item.name}>
              <Link to={briefLink(item.name)} className="-mx-3 block rounded-2xl px-3 py-2.5 transition-colors hover:bg-gray-100">
                <span className="block font-semibold text-dark">{item.name}</span>
                <span className="block text-sm text-muted">{item.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link to={group.to} className={`group relative flex min-h-[16rem] flex-col justify-end overflow-hidden rounded-3xl ${TONES[group.tile.tone].bg}`}>
        <TilePicture {...group.tile} sizes="24rem" className={group.tile.kind === 'object' ? '!pb-20' : ''} />
        <span className="relative m-3 flex items-center justify-between gap-3 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-dark">
          See how we do it
          <i className="fas fa-arrow-right text-xs transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </Link>
    </div>
  )
}

// Everything at once.
function AllPanel() {
  return (
    <ul className="grid grid-cols-4 gap-x-8 gap-y-7">
      {catalog.map((g) => (
        <li key={g.id}>
          <Link to={g.to} className="flex items-center gap-3 text-[0.9rem] font-bold uppercase tracking-wide text-dark hover:text-[#A8420B]">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[28%] bg-primary text-white"><i className={`fas ${g.icon} text-sm`} aria-hidden="true" /></span>
            {g.title}
          </Link>
          <ul className="mt-1.5 pl-12">
            {g.items.slice(0, 5).map((item) => (
              <li key={item.name}>
                <Link to={briefLink(item.name)} className="block py-1 text-[0.95rem] text-muted hover:text-[#A8420B]">{item.name}</Link>
              </li>
            ))}
            {g.items.length > 5 && <li><Link to={g.to} className="block py-1 text-[0.95rem] font-semibold text-[#A8420B] hover:underline">And {g.items.length - 5} more</Link></li>}
          </ul>
        </li>
      ))}
      <li className="self-start rounded-3xl bg-gray-100 p-5">
        <p className="font-bold text-dark">Not on the list?</p>
        <p className="mt-1 text-[0.95rem] text-muted">Tell us in your own words. We’ll say honestly if we can help.</p>
        <Link to="/get-started" className="btn-primary mt-4 px-5 py-2.5 text-[0.95rem]">Describe it</Link>
        <Link to="/services" className="text-link mt-4 block text-[0.95rem]">Open the services page</Link>
      </li>
    </ul>
  )
}

// ── Navbar ────────────────────────────────────────────────────────────────────

/**
 * Two rows, both always on screen on computers: logo, search, services and pages,
 * then the kinds of work. On phones the second row is the search box, which
 * folds away once the visitor scrolls, so it never takes reading space.
 */
export default function Navbar() {
  const location = useLocation()
  const navRef = useRef(null)
  const timer = useRef(null)
  const lastPointer = useRef('mouse')
  const [panel, setPanel] = useState(null)          // null, ALL, or a group id
  const [menuOpen, setMenuOpen] = useState(false)   // phone menu
  const [section, setSection] = useState(null)      // open section in the phone menu
  const [scrolled, setScrolled] = useState(false)
  const [searchRow, setSearchRow] = useState(false) // phone search, reopened after scrolling
  const [office] = useState(() => officeStatus())

  // Any navigation closes whatever is open.
  const [lastKey, setLastKey] = useState(location.key)
  if (lastKey !== location.key) {
    setLastKey(location.key)
    setPanel(null); setMenuOpen(false); setSection(null); setSearchRow(false)
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled((was) => window.scrollY > (was ? 8 : 56))
      if (window.scrollY <= 8) setSearchRow(false)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const outside = (e) => { if (!navRef.current?.contains(e.target)) setPanel(null) }
    const escape = (e) => { if (e.key === 'Escape') { setPanel(null); setMenuOpen(false) } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
      clearTimeout(timer.current)
    }
  }, [])

  // The page behind must not scroll under the phone menu.
  useEffect(() => {
    if (!menuOpen) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [menuOpen])

  // Hover opens a panel after a moment, so crossing the bar doesn't flash every
  // menu, and leaving waits a little too. Tap and keyboard toggle it.
  const hover = (e, next) => {
    lastPointer.current = e.pointerType
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    const delay = next === null ? 220 : panel ? 60 : 130
    timer.current = setTimeout(() => setPanel(next), delay)
  }
  const press = (e, next) => {
    clearTimeout(timer.current)
    const byMouse = e.detail > 0 && lastPointer.current === 'mouse'
    setPanel((now) => (now === next && !byMouse ? null : next))
  }

  const group = catalog.find((g) => g.id === panel)

  // The kind of work this page is about, if any. Two groups can share a page
  // (/services/print#print and #clothing); then the hash decides.
  const here = catalog.filter((g) => g.to.split('#')[0] === location.pathname)
  const current = here.find((g) => g.to === location.pathname + location.hash)
    || (location.pathname === '/services' ? undefined : here[0])

  const pageClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      onPointerLeave={(e) => hover(e, null)}
      className={`site-nav site-nav-rows fixed inset-x-0 top-0 z-[9999] bg-white transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_1px_0_#DDE1E6,0_10px_24px_-18px_rgba(19,35,45,0.45)] lg:shadow-[0_10px_24px_-18px_rgba(19,35,45,0.45)]' : 'max-lg:shadow-[0_1px_0_#EAECF0]'
      }`}
    >
      {/* ── Row 1 ── */}
      <div className="container-page container-wide flex h-[4.5rem] items-center gap-2 lg:h-[4.75rem] lg:gap-4 lg:max-xl:gap-3 lg:max-xl:px-6">
        <Link to="/" className="mr-auto flex min-w-0 flex-shrink-0 items-center gap-2 sm:gap-3" aria-label="Sleek Nexus Creative, home">
          <Img src="/images/snc-mark.png" alt="" sizes="96px" loading="eager" className="h-[1.625rem] xl:h-[1.875rem] w-auto flex-shrink-0 object-contain" />
          {/* The full name, always on one line; it only gets smaller on narrow phones. */}
          <span className="whitespace-nowrap text-[clamp(0.7rem,3.7vw,1rem)] font-extrabold uppercase tracking-tight text-dark max-[280px]:hidden sm:border-l-2 sm:border-gray-200 sm:pl-3 xl:text-[1.125rem]">
            Sleek Nexus Creative
          </span>
        </Link>

        <SearchBox className="hidden min-w-0 flex-1 lg:block" />

        <ul className="hidden flex-shrink-0 items-center lg:flex">
          <li>
            <button
              type="button"
              onClick={(e) => press(e, ALL)} onPointerEnter={(e) => hover(e, ALL)}
              aria-expanded={panel === ALL} aria-controls="services-panel"
              className={`nav-line relative mr-1.5 flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-[0.8125rem] font-semibold uppercase transition-colors xl:mr-2 ${
                panel === ALL ? 'bg-primary text-[#13232D]' : 'bg-dark text-white hover:bg-primary hover:text-[#13232D]'
              } ${location.pathname.startsWith('/services') ? 'is-active' : ''}`}
            >
              <i className="fas fa-shapes" aria-hidden="true" />
              Services
              <i className={`fas fa-chevron-down text-[0.65rem] transition-transform ${panel === ALL ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </li>
          {pages.map(({ label, to }) => (
            <li key={to}><NavLink to={to} className={pageClass}>{label}</NavLink></li>
          ))}
        </ul>
        {/* `hidden` sits on a wrapper: .btn-primary sets its own display. */}
        <span className={`hidden flex-shrink-0 ${SNCINN_LIVE ? 'min-[1380px]:block' : 'xl:block'}`}>
          <Link to="/get-started" className="btn-primary whitespace-nowrap group px-5 py-3 text-[0.8125rem] uppercase">
            Start a project
            <i className="fas fa-arrow-right text-xs transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </span>

        {/* Phones */}
        {scrolled && (
          <button
            type="button"
            onClick={() => { setMenuOpen(false); setSearchRow((s) => !s) }}
            aria-label="Search" aria-expanded={searchRow}
            className={`flex h-11 w-11 flex-shrink-0 touch-manipulation items-center justify-center rounded-full lg:hidden ${searchRow ? 'bg-dark text-white' : 'bg-gray-100 text-dark'}`}
          >
            <i className="fas fa-magnifying-glass" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className={`flex h-11 flex-shrink-0 touch-manipulation items-center gap-2 justify-center rounded-full ${scrolled && !menuOpen ? 'w-11' : 'px-3.5 sm:px-4'} text-[0.95rem] font-semibold lg:hidden ${menuOpen ? 'bg-dark text-white' : 'bg-gray-100 text-dark'}`}
        >
          <i className={`fas ${menuOpen ? 'fa-xmark' : 'fa-bars-staggered'} text-sm`} aria-hidden="true" />
          <span className={scrolled && !menuOpen ? 'sr-only' : 'max-[360px]:sr-only'}>{menuOpen ? 'Close' : 'Menu'}</span>
        </button>
      </div>

      {/* ── Row 2 ── */}
      {(!scrolled || searchRow) && !menuOpen && (
        <div className="container-page h-[3.75rem] lg:hidden"><SearchBox autoFocus={searchRow} /></div>
      )}
      <div className="hidden bg-[#13232D] lg:block">
        <div className="container-page container-wide flex h-12 items-stretch justify-between gap-4 lg:max-xl:px-6">
          <ul className="-ml-2.5 flex items-stretch xl:-ml-3">
            {catalog.map((g) => (
              <li key={g.id} className="flex">
                <button
                  type="button"
                  onClick={(e) => press(e, g.id)} onPointerEnter={(e) => hover(e, g.id)}
                  aria-expanded={panel === g.id} aria-controls="services-panel"
                  className={`nav-link on-navy ${(panel ? panel === g.id : current === g) ? 'is-active' : ''}`}
                >
                  <i className={`fas ${g.icon} mr-2 text-xs text-primary max-xl:hidden`} aria-hidden="true" />
                  {g.nav}
                </button>
              </li>
            ))}
          </ul>
          <a href={`tel:${PHONE_E164}`} className="hidden items-center gap-2 whitespace-nowrap text-[0.8125rem] uppercase tracking-wide text-white/75 transition-colors hover:text-white xl:flex">
            <span className={`h-2 w-2 rounded-full ${office.open ? 'bg-green-400' : 'bg-white/40'}`} aria-hidden="true" />
            <span className="max-[1400px]:hidden">{office.open ? 'Open now' : 'Closed now'}</span>
            <span className="font-bold text-white">{PHONE_DISPLAY}</span>
          </a>
        </div>
      </div>

      {/* ── Desktop panel ── */}
      <AnimatePresence>
        {panel && (
          <motion.div
            id="services-panel"
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}
            onPointerEnter={() => clearTimeout(timer.current)}
            className="absolute inset-x-0 top-full hidden max-h-[calc(100vh-8rem)] overflow-y-auto rounded-b-3xl bg-white shadow-[0_24px_40px_-24px_rgba(19,35,45,0.4)] lg:block"
          >
            <div className="container-page container-wide py-8 lg:max-xl:px-6">
              {panel === ALL ? <AllPanel /> : group && <GroupPanel key={group.id} group={group} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Phone menu ── */}
      {menuOpen && (
        <div className="site-nav-menu h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-gray-200 bg-white pb-28 supports-[height:100dvh]:h-[calc(100dvh-4.5rem)] lg:hidden">
          <div className="container-page py-3">
            <ul>
              {catalog.map((g) => (
                <li key={g.id} className="border-b border-gray-200">
                  <button
                    type="button"
                    onClick={() => setSection(section === g.id ? null : g.id)}
                    aria-expanded={section === g.id}
                    className="flex w-full items-center gap-3.5 py-4 text-left text-[0.95rem] font-semibold uppercase tracking-wide text-dark"
                  >
                    <i className={`fas ${g.icon} w-6 text-center text-primary`} aria-hidden="true" />
                    <span className="flex-1">{g.title}</span>
                    <i className={`fas fa-chevron-down text-xs text-muted transition-transform ${section === g.id ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {section === g.id && (
                    <ul className="pb-3 pl-[2.375rem]">
                      {g.items.map((item) => (
                        <li key={item.name}><Link to={briefLink(item.name)} className="block py-2.5 text-muted">{item.name}</Link></li>
                      ))}
                      <li><Link to={g.to} className="block py-2.5 font-semibold text-[#A8420B]">See how we do it</Link></li>
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <ul className="grid grid-cols-2 gap-2 py-5">
              {pages.map(({ label, to }) => (
                <li key={to}>
                  <NavLink to={to} className={({ isActive }) => `block border-b-[3px] bg-gray-100 px-4 py-3 text-[0.9rem] font-semibold uppercase tracking-wide text-dark ${isActive ? 'border-primary' : 'border-transparent'}`}>{label}</NavLink>
                </li>
              ))}
            </ul>
            <Link to="/get-started" className="btn-primary w-full uppercase tracking-wide">Start a project</Link>
          </div>
        </div>
      )}
    </nav>
  )
}
