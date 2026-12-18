// The guest's portal (/sncinn/stay): their own sign-in, built like the owner's
// and manager's portals: the same dark top bar and dark sidebar, grouped menu
// with live counts (new replies, upcoming bookings) that can be collapsed, a
// profile menu, and on phones a bottom bar. A hotel switcher when the guest
// has stayed at more than one SNCInn hotel.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, ConciergeBell, Receipt, CalendarPlus, CalendarDays, UserRound, LogOut, Menu, X,
  PanelLeftClose, PanelLeftOpen, Hotel, KeyRound, ChevronDown,
} from './icons'
import { useSession } from './lib/session'
import { useTenant } from './lib/tenant'
import { TENANT_PAGES, TENANT_GROUPS, SECTIONS, condense } from './lib/access'
import { Avatar, Loading, Notice, SectionTabs } from './ui'

const ICONS = { stay: LayoutDashboard, order: ConciergeBell, bill: Receipt, book: CalendarPlus, myBookings: CalendarDays, guestBookings: CalendarDays, profile: UserRound }
// The four a guest reaches for most, on the phone's bottom bar.
const BOTTOM = { stay: 'Overview', order: 'Services', bill: 'Bill', myBookings: 'Bookings' }
const COLLAPSE_KEY = 'sncinn-guest-sidebar-collapsed'

const TenantContext = createContext(null)
// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useStay = () => useContext(TenantContext)

function Sidebar({ counts, collapsed = false, onToggle, onNavigate }) {
  const { signOut } = useSession()
  const { pathname } = useLocation()
  return (
    <div className="flex h-full flex-col bg-[#13232D] text-white">
      <div className="h-5" />
      <nav className={`flex-1 space-y-5 overflow-y-auto pb-4 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="Your account">
        {TENANT_GROUPS.map((g) => (
          <div key={g}>
            {collapsed
              ? <div className="mx-3 mb-2 border-t border-white/10" aria-hidden="true" />
              : <p className="mb-1.5 px-3 text-[0.65rem] font-bold uppercase tracking-widest text-white/50">{g}</p>}
            <ul className="space-y-0.5">
              {condense(TENANT_PAGES.filter((p) => p.group === g)).map((p) => {
                const Icon = ICONS[p.key]
                const count = p.members ? p.members.reduce((n, m) => n + (m.count ? counts[m.count] ?? 0 : 0), 0) : p.count ? counts[p.count] : 0
                const sectionOn = p.members ? p.members.some((m) => pathname.startsWith(m.path)) : undefined
                return (
                  <li key={p.key}>
                    <NavLink to={p.path} end={p.end} onClick={onNavigate} title={collapsed ? p.label : undefined}
                      className={({ isActive: own }) => { const isActive = sectionOn ?? own; return `group relative flex items-center rounded-lg py-2.5 text-sm transition duration-200 ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${isActive ? 'bg-white/[0.08] font-semibold text-primary' : 'font-medium text-white/80 hover:bg-white/[0.08] hover:text-white'}` }}>
                      {({ isActive: own }) => { const isActive = sectionOn ?? own; return (
                        <>
                          {isActive && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary" aria-hidden="true" />}
                          <Icon size={collapsed ? 20 : 18} className={isActive ? 'text-primary' : 'text-white/60 group-hover:text-white'} aria-hidden="true" />
                          {collapsed ? (
                            <>
                              <span className="sr-only">{p.label}</span>
                              {count > 0 && <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-[#13232D]" aria-hidden="true" />}
                            </>
                          ) : (
                            <>
                              <span className="flex-1">{p.label}</span>
                              {count > 0 && <span className={`min-w-[1.4rem] rounded-full px-1.5 py-0.5 text-center text-[0.7rem] font-bold ${p.count === 'replies' ? 'bg-primary text-dark' : 'bg-white/15 text-white'}`}>{count}</span>}
                            </>
                          )}
                        </>
                      ) }}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className={`space-y-1 border-t border-white/10 ${collapsed ? 'p-2' : 'p-3'}`}>
        {onToggle && (
          <button type="button" onClick={onToggle} title={collapsed ? 'Expand' : 'Collapse'}
            className={`flex w-full items-center rounded-lg py-2.5 text-sm font-medium uppercase text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}>
            {collapsed ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
            {collapsed ? <span className="sr-only">Expand menu</span> : 'Collapse'}
          </button>
        )}
        <button type="button" onClick={() => signOut()} title={collapsed ? 'Log out' : undefined}
          className={`flex w-full items-center rounded-lg py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200 ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}>
          <LogOut size={collapsed ? 19 : 18} aria-hidden="true" />
          {collapsed ? <span className="sr-only">Log out</span> : 'Log out'}
        </button>
      </div>
    </div>
  )
}

function ProfileMenu({ name }) {
  const { user, signOut } = useSession()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
        className="flex h-11 items-center gap-2.5 rounded-full bg-white p-1 text-dark shadow-sm ring-1 ring-white/60 transition-shadow hover:shadow-md sm:pr-4">
        <Avatar name={name} size="sm" />
        <span className="hidden max-w-[11rem] truncate text-sm font-bold sm:block">{name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[3.25rem] w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white text-dark shadow-[0_16px_48px_rgba(16,24,40,0.18)]">
          <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-4">
            <Avatar name={name} />
            <div className="min-w-0">
              <p className="truncate font-bold">{name}</p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
              <p className="mt-1 text-xs"><span className="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-[#A8420B]">Guest</span></p>
            </div>
          </div>
          <div className="p-1.5">
            {[['/sncinn/stay/account', UserRound, 'Profile & security'], ['/sncinn/stay/bookings', CalendarDays, 'My bookings'], ['/sncinn/stay/book', CalendarPlus, 'Book a stay'], ['/sncinn/stay/account', KeyRound, 'Two-step sign-in']].map(([to, Icon, label]) => (
              <Link key={label} role="menuitem" to={to} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-gray-50">
                <Icon size={16} className="text-gray-500" aria-hidden="true" /> {label}
              </Link>
            ))}
            <button role="menuitem" type="button" onClick={() => signOut()} className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-gray-100 px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
              <LogOut size={16} aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function TenantShell() {
  const { user } = useSession()
  const data = useTenant(user?.id)
  const [menu, setMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false } })
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1') } catch { /* not remembered */ } return !c })
  const location = useLocation()
  if (data.loading) return <Loading label="Opening your account…" />
  const name = data.current?.guest?.full_name || user?.email || 'Guest'
  const counts = { replies: data.unread, upcoming: data.upcoming.length }
  const hotel = data.current?.hotel

  return (
    <TenantContext.Provider value={data}>
      <div className={`min-h-screen bg-[#F5F6F8] pb-20 pt-[4.5rem] transition-[padding] duration-200 print:bg-white print:p-0 lg:pb-0 ${collapsed ? 'lg:pl-20' : 'lg:pl-[17rem]'}`}>
        <header className="site-nav fixed inset-x-0 top-0 z-40 flex h-[4.5rem] items-center bg-[#13232D] text-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] print:hidden">
          <div className={`flex h-full items-center px-3 transition-[width] duration-200 lg:flex-shrink-0 lg:border-r lg:border-white/10 ${collapsed ? 'lg:w-20' : 'lg:w-[17rem] lg:px-4'}`}>
            <button type="button" onClick={() => setMenu(true)} className="mr-1 flex h-10 w-10 items-center justify-center rounded-xl hover:bg-white/10 lg:hidden" aria-label="Open menu"><Menu size={20} aria-hidden="true" /></button>
            <Link to="/sncinn/stay" title="SNCInn" className={`flex min-w-0 items-center gap-2.5 lg:flex-1 lg:rounded-2xl lg:border lg:border-white/15 lg:bg-white/[0.08] lg:py-2 lg:pl-2 lg:pr-4 ${collapsed ? 'lg:justify-center lg:border-0 lg:bg-transparent lg:p-0' : ''}`}>
              {collapsed
                ? <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white"><Hotel size={19} className="text-primary" aria-hidden="true" /></span>
                : <span className="flex h-10 flex-shrink-0 items-center rounded-xl bg-white px-2"><img src="/images/sncinn-logo.png" alt="SNCInn" width="640" height="308" className="h-8 w-auto" /></span>}
              <span className={`hidden min-w-0 sm:block ${collapsed ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-[0.8rem] font-bold leading-tight">Guest account</span>
                {hotel && <span className="block truncate text-[0.7rem] text-white/55">{hotel.name}</span>}
              </span>
            </Link>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-6">
            {data.hotels.length > 1 && (
              <label className="relative hidden md:block">
                <span className="sr-only">Hotel</span>
                <select value={hotel?.id} onChange={(e) => data.choose(e.target.value)}
                  className="h-11 appearance-none rounded-xl border-0 bg-white/10 pl-4 pr-10 text-sm font-semibold text-white focus:ring-2 focus:ring-primary">
                  {data.hotels.map((x) => <option key={x.hotel.id} value={x.hotel.id} className="text-dark">{x.hotel.name}</option>)}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/70" aria-hidden="true" />
              </label>
            )}
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link to="/sncinn/stay/book" className="btn-primary h-11 whitespace-nowrap px-4 py-0 text-sm max-sm:!hidden">
                <CalendarPlus size={17} aria-hidden="true" /> Book a stay
              </Link>
              <ProfileMenu name={name} />
            </div>
          </div>
        </header>

        <aside className={`fixed bottom-0 left-0 top-[4.5rem] z-30 hidden transition-[width] duration-200 print:hidden lg:block ${collapsed ? 'w-20' : 'w-[17rem]'}`}>
          <Sidebar counts={counts} collapsed={collapsed} onToggle={toggle} />
        </aside>
        {menu && (
          <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setMenu(false)}>
            <div className="absolute inset-0 bg-[#0f1d26]/60 backdrop-blur-[2px]" />
            <aside className="absolute inset-y-0 left-0 w-[17rem] shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <button type="button" onClick={() => setMenu(false)} className="absolute right-2 top-2 z-10 rounded-lg p-2 text-white/70" aria-label="Close menu"><X size={18} aria-hidden="true" /></button>
              <Sidebar counts={counts} onNavigate={() => setMenu(false)} />
            </aside>
          </div>
        )}

        <main key={location.pathname} className="mx-auto max-w-none px-4 py-7 sm:px-6 lg:px-8 lg:py-9 print:max-w-none print:p-0 motion-safe:animate-[fade-in-up_0.35s_ease]">
          {data.error && <div className="mb-4"><Notice>{data.error.message}</Notice></div>}
          {(() => {
            const here = TENANT_PAGES.find((p) => p.section && p.path === location.pathname)
            const tabs = here ? TENANT_PAGES.filter((p) => p.section === here.section) : []
            return tabs.length > 1 ? <SectionTabs label={SECTIONS[here.section].label} tabs={tabs.map((t) => ({ to: t.path, label: t.tab ?? t.label, count: t.count ? counts[t.count] : 0 }))} /> : null
          })()}
          <Outlet />
        </main>

        {/* Phones: the four most-used pages, one tap away. */}
        <nav className="site-action-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/10 bg-[#13232D] text-white print:hidden lg:hidden" aria-label="Quick links">
          {Object.entries(BOTTOM).map(([k, short]) => {
            const p = TENANT_PAGES.find((x) => x.key === k)
            const Icon = ICONS[k]
            const count = p.count ? counts[p.count] : 0
            return (
              <NavLink key={k} to={p.path} end={p.end}
                className={({ isActive }) => `relative flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${isActive ? 'text-primary' : 'text-white/60'}`}>
                <Icon size={20} aria-hidden="true" />
                {short}
                {count > 0 && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />}
              </NavLink>
            )
          })}
        </nav>
      </div>
    </TenantContext.Provider>
  )
}
