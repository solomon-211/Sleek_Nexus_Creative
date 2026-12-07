import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Img from '../ui/Img'
import SearchDialog from './SearchDialog'
import { SNCINN_LIVE } from '../../lib/sncinn-live'

// ── Nav data ──────────────────────────────────────────────────────────────────
const navLinks = [
  { label: 'Home',    to: '/' },
  { label: 'About',   to: '/about' },
  {
    label: 'Services', to: '/services',
    dropdown: [
      { icon: 'fa-code',         label: 'Web Development', to: '/services/web-dev' },
      { icon: 'fa-mobile-alt',   label: 'Mobile Apps',     to: '/services/mobile-apps' },
      { icon: 'fa-pencil-ruler', label: 'UI/UX Design',    to: '/services/ui-ux' },
      { icon: 'fa-palette',      label: 'Branding',        to: '/services/branding' },
      { icon: 'fa-laptop-code',  label: 'IT Consulting',   to: '/services/consulting' },
    ],
  },
  { label: 'Work', to: '/work' },
  // SNCInn, our hotel management product: a plain link to its own website.
  // keepCase: shown as "SNCInn", not upper-cased like the other menu items.
  // Shown only once SNCInn is launched (lib/sncinn-live.js).
  ...(SNCINN_LIVE ? [{ label: 'SNCInn', to: '/sncinn', keepCase: true }] : []),
  { label: 'Contact', to: '/contact' },
  { label: 'Hub',     to: '/innovation-hub', highlight: true },
]

// ── Services dropdown ─────────────────────────────────────────────────────────
function DropdownMenu({ items }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16 }}
      className="absolute top-[calc(100%+10px)] left-0 bg-white rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.25)] min-w-[13.75rem] py-2 z-50 list-none"
    >
      {items.map(({ icon, label, to }) => (
        <li key={to}>
          <Link
            to={to}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm uppercase text-dark-soft hover:text-primary hover:bg-primary/[0.06] transition-colors rounded-lg mx-1"
          >
            <i className={`fas ${icon} text-primary w-4 text-xs flex-shrink-0`} />
            {label}
          </Link>
        </li>
      ))}
    </motion.ul>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Navbar() {
  const [menuOpen,     setMenuOpen]     = useState(false)
  const [openDropdown, setOpenDropdown] = useState(null)
  const [mobileOpen,   setMobileOpen]   = useState(null)
  const [scrolled,     setScrolled]     = useState(false)
  const [searchOpen,   setSearchOpen]   = useState(false)
  const location = useLocation()
  const navRef   = useRef(null)

  const [lastLocationKey, setLastLocationKey] = useState(location.key)
  if (lastLocationKey !== location.key) {
    setLastLocationKey(location.key)
    setMenuOpen(false)
    setOpenDropdown(null)
    setMobileOpen(null)
    setSearchOpen(false)
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpenDropdown(null)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const linkClass = ({ isActive }) =>
    `text-sm font-medium uppercase px-2 xl:px-3 py-2 rounded-lg transition duration-200 whitespace-nowrap ${
      isActive
        ? 'text-primary font-semibold'
        : 'text-white/80 hover:text-white hover:bg-white/[0.08]'
    }`

  return (
    <nav
      ref={navRef}
      className={`site-nav fixed top-0 left-0 right-0 z-[9999] transition duration-300 bg-[#13232D] ${
        scrolled ? 'shadow-[0_4px_24px_rgba(0,0,0,0.25)]' : ''
      }`}
    >
      <div className="container-page lg:max-xl:px-6">
        <div className="flex items-center justify-between h-[4.5rem] gap-2 min-[360px]:gap-4 lg:gap-3 xl:gap-6">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 min-[360px]:gap-3 min-w-0 min-[360px]:flex-shrink-0 group" aria-label="Sleek Nexus Creative Home">
            <Img
              src="/images/snc-logo.png"
              alt=""
              sizes="46px"
              className="h-[2.875rem] w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="flex flex-col leading-none">
              <span className="text-[0.7rem] min-[360px]:text-[0.8rem] sm:text-[0.95rem] font-extrabold font-heading uppercase min-[360px]:whitespace-nowrap">
                <span className="text-[#FF8A3D]">Sleek Nexus Creative</span>
              </span>
            </span>
          </Link>

          {/* Desktop nav */}
          <ul className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 2xl:gap-3 ml-auto">
            {navLinks.map(({ label, to, dropdown, highlight, keepCase }) => (
              <li
                key={to}
                className={`relative${highlight ? ' ml-2 xl:ml-3' : ''}`}
                onMouseEnter={() => dropdown && setOpenDropdown(label)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                {highlight ? (
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 text-sm font-bold uppercase px-3 py-1.5 rounded-lg transition duration-200 whitespace-nowrap border ${
                        isActive
                          ? 'bg-accent text-white border-accent'
                          : 'text-accent border-accent/50 hover:bg-accent hover:text-white hover:border-accent'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ) : dropdown ? (
                  <button
                    className={`flex items-center gap-1 text-sm font-medium ${keepCase ? 'normal-case' : 'uppercase'} px-2 xl:px-3 py-2 rounded-lg transition duration-200 whitespace-nowrap ${
                      openDropdown === label
                        ? 'text-white bg-white/[0.12] shadow-[inset_0_-2px_0_0_#FE7F2D]'
                        : 'text-white/80 hover:text-white hover:bg-white/[0.08]'
                    }`}
                    onClick={() => setOpenDropdown(openDropdown === label ? null : label)}
                  >
                    {label}
                    <i className={`fas fa-chevron-down text-[0.6rem] ml-0.5 transition-transform duration-200 ${openDropdown === label ? 'rotate-180' : ''}`} />
                  </button>
                ) : (
                  <NavLink to={to} className={(st) => linkClass(st).replace('uppercase', keepCase ? 'normal-case' : 'uppercase')} end={to === '/'}>{label}</NavLink>
                )}

                <AnimatePresence>
                  {dropdown && openDropdown === label && <DropdownMenu items={dropdown} />}
                </AnimatePresence>
              </li>
            ))}
          </ul>

          {/* Search + Get Started */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-4 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search the site"
              className="flex items-center gap-2 h-10 px-3 rounded-lg bg-white/[0.08] text-white/70 hover:text-white hover:bg-white/[0.14] transition"
            >
              <i className="fas fa-magnifying-glass text-sm" />
              <span className="text-sm hidden xl:inline">Search</span>
            </button>
            <Link to="/get-started" className="btn-primary text-sm uppercase whitespace-nowrap px-4 xl:px-6">
              Get Started
            </Link>
          </div>

          {/* Mobile search */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search the site"
            className="lg:hidden ml-auto flex-shrink-0 w-11 h-11 rounded-[10px] border-[1.5px] bg-white/10 border-white/20 text-white flex items-center justify-center touch-manipulation"
          >
            <i className="fas fa-magnifying-glass" />
          </button>

          {/* Hamburger */}
          <button
            type="button"
            className={`lg:hidden flex flex-col items-center justify-center gap-[0.3125rem] flex-shrink-0 w-11 h-11 rounded-[10px] border-[1.5px] transition duration-200 cursor-pointer touch-manipulation ${
              menuOpen ? 'bg-primary border-primary' : 'bg-white/10 border-white/20'
            }`}
            onClick={() => setMenuOpen(o => !o)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            <span className={`w-[1.375rem] h-[2.5px] rounded-sm transition duration-300 ${menuOpen ? 'bg-white rotate-45 translate-y-[0.4375rem]' : 'bg-white'}`} />
            <span className={`w-[1.375rem] h-[2.5px] rounded-sm transition duration-300 ${menuOpen ? 'bg-white opacity-0 scale-x-0' : 'bg-white'}`} />
            <span className={`w-[1.375rem] h-[2.5px] rounded-sm transition duration-300 ${menuOpen ? 'bg-white -rotate-45 -translate-y-[0.4375rem]' : 'bg-white'}`} />
          </button>
        </div>
      </div>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 bg-dark/60"
            style={{ top: '4.5rem', zIndex: 9997 }}
            onClick={() => setMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            style={{ zIndex: 9998 }}
            className="site-nav-menu lg:hidden relative border-t border-white/10 bg-[#13232D] shadow-[0_16px_40px_rgba(0,0,0,0.2)] max-h-[calc(100vh-4.5rem)] overflow-y-auto"
          >
            <ul className="py-2">
              {navLinks.map(({ label, to, dropdown, highlight, keepCase }) => (
                <li key={to}>
                  {dropdown ? (
                    <>
                      <button
                        className={`w-full flex items-center justify-between px-6 py-3.5 text-base font-medium ${keepCase ? 'normal-case' : 'uppercase'} border-b border-white/[0.06] text-white/80 hover:text-white hover:bg-white/[0.05] transition-colors`}
                        onClick={() => setMobileOpen(mobileOpen === label ? null : label)}
                      >
                        {label}
                        <i className={`fas fa-chevron-down text-accent text-xs transition-transform duration-200 ${mobileOpen === label ? 'rotate-180' : ''}`} />
                      </button>
                      <AnimatePresence>
                        {mobileOpen === label && (
                          <motion.ul
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="bg-white/10 list-none overflow-hidden"
                          >
                            {dropdown.map(({ icon, label: dl, to: dt }) => (
                              <li key={dt}>
                                <Link
                                  to={dt}
                                  onClick={() => setMenuOpen(false)}
                                  className="flex items-center gap-2.5 px-10 py-3 text-sm uppercase text-white/65 hover:text-white hover:bg-white/[0.06] border-b border-white/[0.04] transition-colors"
                                >
                                  <i className={`fas ${icon} text-accent w-4 text-xs flex-shrink-0`} />
                                  {dl}
                                </Link>
                              </li>
                            ))}
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </>
                  ) : highlight ? (
                    <NavLink
                      to={to}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2 w-full px-6 py-3.5 text-base font-bold uppercase border-b border-white/[0.06] transition-colors ${
                          isActive ? 'text-accent bg-accent/10' : 'text-accent hover:bg-accent/10'
                        }`
                      }
                    >
                      <i className="fas fa-bolt text-xs" />
                      {label}
                      <span className="ml-auto text-[0.65rem] bg-accent/20 text-accent px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide">
                        Flagship
                      </span>
                    </NavLink>
                  ) : (
                    <NavLink
                      to={to}
                      end={to === '/'}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `block w-full px-6 py-3.5 text-base font-medium ${keepCase ? 'normal-case' : 'uppercase'} border-b border-white/[0.06] transition-colors ${
                          isActive
                            ? 'text-white bg-white/[0.08] border-l-[3px] border-l-primary pl-[calc(1.5rem-3px)]'
                            : 'text-white/75 hover:text-white hover:bg-white/[0.05]'
                        }`
                      }
                    >
                      {label}
                    </NavLink>
                  )}
                </li>
              ))}

              <li className="px-6 py-4">
                <Link to="/get-started" className="btn-primary text-sm uppercase w-full justify-center">
                  Get Started
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </nav>
  )
}
