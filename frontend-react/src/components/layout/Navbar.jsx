import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Img from '../ui/Img'
import SearchBox from './SearchBox'
import { catalog, briefLink } from '../../lib/catalog'
import { SNCINN_LIVE } from '../../lib/sncinn-live'

// Pages that stand alone: plain links, no dropdown.
const pages = [
  { label: 'Home',     to: '/' },
  { label: 'About',    to: '/about' },
  { label: 'Our work', to: '/work' },
  { label: 'Hub',      to: '/innovation-hub' },
  // Shown only once SNCInn is launched (lib/sncinn-live.js).
  ...(SNCINN_LIVE ? [{ label: 'SNCInn', to: '/sncinn' }] : []),
  { label: 'Contact',  to: '/contact' },
]

// Services on computers: one line per kind of work, each with its own menu.
const servicesMenu = {
  label: 'Services', to: '/services',
  menu: [
    // Each kind of work opens its page; its arrow opens what is in it, and
    // picking one of those starts a brief with it filled in.
    ...catalog.map((g) => ({ label: g.title, to: g.to, sub: g.items.map((i) => ({ label: i.name, to: briefLink(i.name) })) })),
    { label: 'All services', to: '/services' },
  ],
}

// ── Navbar ────────────────────────────────────────────────────────────────────

/**
 * One row on computers: logo, search, then Services and the pages, each with a
 * dropdown. On phones a second row holds the search box, which folds away once
 * the visitor scrolls, so it never takes reading space.
 */
export default function Navbar() {
  const location = useLocation()
  const navRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)   // phone menu
  const [section, setSection] = useState(null)      // open section in the phone menu
  const [scrolled, setScrolled] = useState(false)
  const [searchRow, setSearchRow] = useState(false) // phone search, reopened after scrolling

  // Any navigation closes whatever is open.
  const [lastKey, setLastKey] = useState(location.key)
  if (lastKey !== location.key) {
    setLastKey(location.key)
    setMenuOpen(false); setSection(null); setSearchRow(false)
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
    const escape = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [])

  // The page behind must not scroll under the phone menu.
  useEffect(() => {
    if (!menuOpen) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [menuOpen])

  const pageClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className={`site-nav fixed inset-x-0 top-0 z-[9999] bg-white transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_1px_0_#DDE1E6,0_10px_24px_-18px_rgba(19,35,45,0.45)] lg:shadow-[0_10px_24px_-18px_rgba(19,35,45,0.45)]' : 'max-lg:shadow-[0_1px_0_#EAECF0]'
      }`}
    >
      {/* ── Row 1 ── */}
      <div className="container-page container-wide flex h-[4.5rem] items-center gap-2 lg:h-[4.75rem] lg:gap-4 lg:max-xl:gap-3 lg:max-xl:px-6">
        <Link to="/" className="mr-auto flex min-w-0 flex-shrink-0 items-center gap-2 sm:gap-3 lg:mr-0" aria-label="Sleek Nexus Creative, home">
          <Img src="/images/snc-mark.png" alt="" sizes="96px" loading="eager" className="h-[1.625rem] xl:h-[1.875rem] w-auto flex-shrink-0 object-contain" />
          {/* The full name, always on one line; it only gets smaller on narrow phones. */}
          <span className="whitespace-nowrap text-[clamp(0.7rem,3.7vw,1rem)] font-extrabold uppercase tracking-tight text-dark max-[280px]:hidden lg:max-xl:hidden sm:border-l-2 sm:border-gray-200 sm:pl-3 xl:text-[1.125rem]">
            Sleek Nexus Creative
          </span>
        </Link>

        <SearchBox shortcut className="hidden min-w-[8rem] max-w-[26rem] flex-1 lg:block" />

        <ul className="hidden flex-shrink-0 items-center lg:ml-auto lg:flex">
          {[pages[0], pages[1], servicesMenu, ...pages.slice(2)].map(({ label, to, menu }) => (
            <li key={label} className="group relative">
              <NavLink to={to} end={to === '/'} className={({ isActive }) => `${pageClass({ isActive })} ${menu ? 'flex items-center gap-1' : ''}`}>
                {label}
                {menu && <i className="fas fa-caret-down text-[0.7rem] text-dark/50 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" aria-hidden="true" />}
              </NavLink>
              {menu && (
                <ul className="invisible absolute left-0 top-full z-10 min-w-[13rem] translate-y-1 border-t-[3px] border-primary bg-white py-2 opacity-0 shadow-[0_16px_32px_-12px_rgba(19,35,45,0.35)] transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  {menu.map((m) => (
                    <li key={m.label} className="group/sub relative">
                      <Link to={m.to} className="flex items-center justify-between gap-6 whitespace-nowrap px-5 py-2.5 text-[0.9375rem] font-medium text-dark transition-colors hover:bg-gray-50 hover:text-[#A8420B] group-hover/sub:bg-gray-50 group-hover/sub:text-[#A8420B]">
                        {m.label}
                        {m.sub && <i className="fas fa-caret-right text-[0.75rem] text-dark/60 group-hover/sub:text-[#A8420B]" aria-hidden="true" />}
                      </Link>
                      {m.sub && (
                        <ul className="invisible absolute left-full top-0 -mt-2 min-w-[14rem] border-l-[3px] border-primary bg-white py-2 opacity-0 shadow-[0_16px_32px_-12px_rgba(19,35,45,0.35)] transition-opacity duration-150 group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100">
                          {m.sub.map((x) => (
                            <li key={x.label}>
                              <Link to={x.to} className="block whitespace-nowrap px-5 py-2 text-[0.9375rem] text-muted transition-colors hover:bg-gray-50 hover:text-[#A8420B]">{x.label}</Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        {/* `hidden` sits on a wrapper: .btn-primary sets its own display.
            The client portal is reached from the Start a project page. */}
        <span className={`hidden flex-shrink-0 ${SNCINN_LIVE ? 'min-[1180px]:flex' : 'lg:flex'}`}>
          <NavLink to="/get-started" className={({ isActive }) => `btn-primary whitespace-nowrap rounded-md px-6 py-3 text-[0.8125rem] font-bold uppercase tracking-wide ${isActive || location.pathname.startsWith('/apply') ? '!bg-dark !text-white' : ''}`}>
            Start a project
          </NavLink>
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
                  <NavLink to={to} end={to === '/'} className={({ isActive }) => `block border-b-[3px] bg-gray-100 px-4 py-3 text-[0.9rem] font-semibold uppercase tracking-wide text-dark ${isActive ? 'border-primary' : 'border-transparent'}`}>{label}</NavLink>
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
