// The signed-in frame of the two staff portals, the owner's (/sncinn/owner)
// and the manager's (/sncinn/app): grouped navigation (by role and plan) with live counts, a
// top bar (search, alerts, quick actions), connection/sync status, live
// alerts when a guest sends a request.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, matchPath } from 'react-router-dom'
import {
  LayoutDashboard, CalendarRange, BookOpenCheck, Users, BellRing, Sparkles, Wrench,
  BarChart3, Settings, LogOut, Search, Plus, Menu, Hotel, CloudOff, RefreshCw,
  TriangleAlert, X, Bell, Download, ClipboardList, PanelLeftClose, PanelLeftOpen, Lock, CircleCheck, KeyRound, Clock3, Globe, BadgeCheck,
  UsersGear, Tags, BedDouble,
} from './icons'
import { supabase, isDemo } from './lib/client'
import { useSession } from './lib/session'
import { signOutHere, LAST_ACTIVE_KEY } from './lib/auth'
import { GROUPS, READ, DOORS, PAGES, SECTIONS, menuFor, condense, canRead, SECURITY } from './lib/access'
import { useOnline, useOutbox, useQuery, changed } from './lib/offline'
import { read } from './lib/api'
import { REQUEST_KINDS, ago } from './lib/format'
import { Avatar, SectionTabs } from './ui'

// The menu is lib/access.js PAGES (the same list the routes are guarded by),
// with an icon for each screen.
const ICONS = {
  dashboard: LayoutDashboard, calendar: CalendarRange, bookings: BookOpenCheck, guests: Users,
  work: ClipboardList, requests: BellRing, housekeeping: Sparkles, maintenance: Wrench, rooms: BedDouble,
  reports: BarChart3, staff: UsersGear, settings: Settings, services: Tags,
  frontDesk: CalendarRange, roomsUpkeep: BedDouble, setup: Settings, ownerHotel: Hotel, ownerAccount: UsersGear,
  overview: LayoutDashboard, ownerReports: BarChart3, ownerRooms: BedDouble, ownerServices: Tags,
  ownerListing: Globe, ownerTeam: UsersGear, ownerPlan: BadgeCheck, ownerSecurity: KeyRound, ownerRequests: BellRing,
}

const COLLAPSE_KEY = 'sncinn-sidebar-collapsed'

// Live guest-request and cleaning alerts for this hotel.
function useLiveRequests(hotelId) {
  const { role, user } = useSession()
  const me = user?.id
  const [toast, setToast] = useState(null)
  useEffect(() => {
    if (!hotelId) return undefined
    const canSee = (row) => canRead('service_requests', role, row, me)
    const channel = supabase
      .channel(`hotel-${hotelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests', filter: `hotel_id=eq.${hotelId}` }, (payload) => {
        changed()
        if (payload.eventType === 'INSERT' && canSee(payload.new)) {
          setToast(payload.new)
          try { navigator.vibrate?.(200) } catch { /* not supported */ }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'housekeeping_tasks', filter: `hotel_id=eq.${hotelId}` }, () => changed())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [hotelId, role, me])
  return [toast, () => setToast(null)]
}

// Signing out discards what this device has not sent yet, so say so first.
function useLeave() {
  const { signOut } = useSession()
  const { pending, failed } = useOutbox()
  return () => {
    const n = pending.length + failed.length
    if (n && !isDemo && !window.confirm(`${n} change${n > 1 ? 's' : ''} on this device ${n > 1 ? 'have' : 'has'} not been sent yet. Signing out now discards ${n > 1 ? 'them' : 'it'}. Sign out anyway?`)) return
    signOut()
  }
}

// After an hour without activity, sign out; warn five minutes before. Checked
// on load, whenever the tab comes back into view, and every 20 seconds (a
// timer alone does not fire reliably in a background tab). The last activity
// is shared by every tab of this browser.
function IdleGuard() {
  const signOut = signOutHere
  const [left, setLeft] = useState(null) // seconds until sign-out, while warning
  useEffect(() => {
    if (isDemo) return undefined
    const idleMs = SECURITY.idleMinutes * 60_000, warnMs = SECURITY.warnMinutes * 60_000
    const last = () => { try { return Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0 } catch { return 0 } }
    let lastWrite = 0
    const touch = () => {
      if (Date.now() - lastWrite < 15_000) return
      lastWrite = Date.now()
      try { localStorage.setItem(LAST_ACTIVE_KEY, String(lastWrite)) } catch { /* ignore */ }
    }
    const check = () => {
      const idle = Date.now() - (last() || Date.now())
      if (idle >= idleMs) { signOut('idle'); return }
      setLeft(idle >= warnMs ? Math.ceil((idleMs - idle) / 1000) : null)
    }
    if (!last()) touch()
    check()
    const events = ['pointerdown', 'keydown', 'touchstart', 'wheel']
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    const onVisible = () => { if (document.visibilityState === 'visible') check() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    const timer = setInterval(check, 20_000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch))
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', check)
      clearInterval(timer)
    }
  }, [signOut])
  // Count down each second while the warning is up.
  useEffect(() => {
    if (left === null) return undefined
    const t = setTimeout(() => setLeft((s) => (s === null ? null : Math.max(0, s - 1))), 1000)
    return () => clearTimeout(t)
  }, [left])
  if (left === null) return null
  const stay = () => { try { localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())) } catch { /* ignore */ } setLeft(null) }
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f1d26]/60 p-4 backdrop-blur-[2px]" role="alertdialog" aria-modal="true" aria-labelledby="idle-title">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-dark shadow-2xl">
        <span className="flex h-11 w-11 items-center justify-center rounded-[28%] bg-primary text-white"><Clock3 size={20} aria-hidden="true" /></span>
        <h2 id="idle-title" className="mt-3 font-heading text-lg font-black uppercase">Still there?</h2>
        <p className="mt-1 text-sm text-gray-600">For safety, SNCInn signs out after {SECURITY.idleMinutes} minutes without activity. Signing out in <strong>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong>.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={stay} autoFocus className="btn-primary flex-1 px-4 py-2.5 text-sm">Stay signed in</button>
          <button type="button" onClick={() => signOut()} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100">Sign out</button>
        </div>
      </div>
    </div>
  )
}

function SyncStatus() {
  const online = useOnline()
  const { pending, failed, syncing } = useOutbox()
  const base = 'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors'
  if (failed.length) {
    return (
      <Link to="/sncinn/app/sync" className={`${base} bg-red-500/15 text-red-200 hover:bg-red-500/25`}>
        <TriangleAlert size={15} aria-hidden="true" /> {failed.length} change{failed.length > 1 ? 's' : ''} need attention
      </Link>
    )
  }
  if (!online || pending.length) {
    return (
      <Link to="/sncinn/app/sync" className={`${base} bg-amber-400/15 text-amber-100 hover:bg-amber-400/25`}>
        {online ? <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} aria-hidden="true" /> : <CloudOff size={15} aria-hidden="true" />}
        {online ? `Sending ${pending.length} saved change${pending.length > 1 ? 's' : ''}…` : `Offline${pending.length ? ` · ${pending.length} saved` : ' · using saved data'}`}
      </Link>
    )
  }
  return null // all saved and online: nothing to say
}

// The screens of a section this account can open, in menu order.
function sectionPages(section, portal, role, has, solo) {
  return PAGES.filter((p) => p.section === section && p.portal === portal && p.roles.includes(role) && has(p.feature) && !(solo && p.team))
}
const isOn = (p, pathname) => Boolean(matchPath({ path: p.path, end: p.end ?? false }, pathname))

function Sidebar({ portal, onNavigate, counts, collapsed = false, onToggle }) {
  const { role, has, access, hotel } = useSession()
  const { pathname } = useLocation()
  const leave = useLeave()
  const staff = !['owner', 'manager'].includes(role)
  // Small (one account): no team page, and no locked extras, so the one
  // person running the hotel sees only what they use.
  const solo = access.accounts === 1
  return (
    <div className="flex h-full flex-col bg-[#13232D] text-white">
      {/* Brand: the SNCInn logo and the hotel this account runs */}
      <Link to={DOORS[portal].home} onClick={onNavigate} title={hotel?.name}
        className={`flex flex-shrink-0 flex-col items-center border-b border-white/10 text-center ${collapsed ? 'px-2 py-4' : 'px-4 pb-5 pt-6'}`}>
        {collapsed ? (
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white shadow-sm"><Hotel size={20} className="text-primary" aria-hidden="true" /></span>
        ) : (
          <>
            <span className="flex h-12 items-center rounded-xl bg-white px-3 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)]">
              <img src="/images/sncinn-logo.png" alt="SNCInn" width="640" height="308" className="h-9 w-auto" />
            </span>
            <span className="mt-3 block max-w-full truncate text-[0.9rem] font-bold leading-tight">{hotel?.name}</span>
            <span className="mt-0.5 block text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-primary">{hotel?.city ? `${hotel.city} · ` : ''}{portal === 'owner' ? 'Owner' : 'Hotel management'}</span>
          </>
        )}
      </Link>
      <div className="h-4" />

      <nav className={`flex-1 space-y-5 overflow-y-auto pb-4 ${collapsed ? 'px-2' : 'px-3'}`} aria-label="SNCInn">
        {GROUPS[portal].map((group) => {
          // Only what this hotel has: no locked extras (plans live on the website).
          const items = condense(menuFor(role).filter((n) => n.portal === portal && n.group === group && has(n.feature) && !(solo && n.team)))
            .map((n) => ({ ...n, to: n.path, icon: ICONS[n.key] }))
          if (!items.length) return null
          return (
            <div key={group}>
              {collapsed
                ? <div className="mx-3 mb-2 border-t border-white/10" aria-hidden="true" />
                : <p className="mb-1.5 px-3 text-[0.65rem] font-bold uppercase tracking-widest text-white/50">{group}</p>}
              <ul className="space-y-0.5">
                {items.map((n) => {
                  const Icon = n.icon
                  const locked = n.feature && !has(n.feature)
                  const count = n.members
                    ? n.members.reduce((sum, m) => sum + (m.count ? counts[m.count] ?? 0 : 0), 0)
                    : n.count && !locked ? counts[n.count] : 0
                  const label = staff && n.staffLabel ? n.staffLabel : n.label
                  // A section is lit on any of its screens (and their detail pages).
                  const sectionOn = n.members ? sectionPages(n.section, portal, role, has, solo).some((m) => isOn(m, pathname)) : undefined
                  return (
                    <li key={n.to}>
                      <NavLink to={n.to} end={n.end} onClick={onNavigate} title={collapsed ? label : undefined}
                        className={({ isActive: own }) => { const isActive = sectionOn ?? own; return `group relative flex items-center rounded-lg py-2.5 text-sm transition duration-200 ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${isActive ? 'bg-primary font-bold text-[#13232D] shadow-[0_8px_18px_-10px_rgba(254,127,45,0.9)]' : 'font-medium text-white/80 hover:bg-white/[0.08] hover:text-white'}` }}>
                        {({ isActive: own }) => { const isActive = sectionOn ?? own; return (
                          <>
                            <Icon size={collapsed ? 20 : 18} className={isActive ? 'text-[#13232D]' : 'text-white/60 group-hover:text-white'} aria-hidden="true" />
                            {collapsed ? (
                              <>
                                <span className="sr-only">{label}</span>
                                {count > 0 && <span className={`absolute right-2 top-1.5 h-2 w-2 rounded-full ring-2 ${isActive ? 'bg-[#13232D] ring-primary' : 'bg-primary ring-[#13232D]'}`} aria-hidden="true" />}
                              </>
                            ) : (
                              <>
                                <span className={`flex-1 ${locked ? 'text-white/40' : ''}`}>{label}</span>
                                {locked && <Lock size={13} className="text-white/35" aria-label="Not in your plan" />}
                                {count > 0 && (
                                  <span className={`min-w-[1.4rem] rounded-full px-1.5 py-0.5 text-center text-[0.7rem] font-bold ${isActive ? 'bg-[#13232D] text-white' : n.count === 'requests' ? 'bg-primary text-dark' : 'bg-white/15 text-white'}`}>{count}</span>
                                )}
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
          )
        })}
      </nav>

      {!collapsed && (
        <div className="relative mx-3 mb-3 overflow-hidden rounded-xl px-4 pb-4 pt-7 text-center">
          <svg className="absolute inset-x-0 top-0 h-6 w-full" viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 20 C 60 2, 150 2, 240 14" fill="none" stroke="#FE7F2D" strokeWidth="3" strokeLinecap="round" />
            <path d="M0 24 C 70 8, 160 8, 240 20" fill="none" stroke="#FE7F2D" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <p className="font-heading text-[0.8rem] font-bold italic leading-snug text-white/85">Where paper registers end,<br /><span className="text-primary">SNCInn begins.</span></p>
        </div>
      )}
      <div className={`space-y-1 border-t border-white/10 ${collapsed ? 'p-2' : 'p-3'}`}>
        {!collapsed && <SyncStatus />}
        {onToggle && (
          <button type="button" onClick={onToggle} title={collapsed ? 'Expand' : 'Collapse'}
            className={`flex w-full items-center rounded-lg py-2.5 text-sm font-medium uppercase text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}>
            {collapsed ? <PanelLeftOpen size={19} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
            {collapsed ? <span className="sr-only">Expand menu</span> : 'Collapse'}
          </button>
        )}
        <button type="button" onClick={leave} title={collapsed ? 'Log out' : undefined}
          className={`flex w-full items-center rounded-lg py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200 ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}>
          <LogOut size={collapsed ? 19 : 18} aria-hidden="true" />
          {collapsed ? <span className="sr-only">Log out</span> : 'Log out'}
        </button>
      </div>
    </div>
  )
}

// Tabs for the section the open screen belongs to (only on the section's own
// screens, not on detail pages such as one booking).
function SectionNav({ portal, counts }) {
  const { role, has, access } = useSession()
  const { pathname } = useLocation()
  const solo = access.accounts === 1
  const here = PAGES.find((p) => p.portal === portal && p.section && matchPath({ path: p.path, end: true }, pathname))
  if (!here) return null
  const tabs = sectionPages(here.section, portal, role, has, solo)
  if (tabs.length < 2) return null
  return <SectionTabs label={SECTIONS[here.section].label} tabs={tabs.map((t) => ({ to: t.path, label: t.tab ?? t.label, count: t.count ? counts[t.count] : 0 }))} />
}

// "Install app": offered when the browser allows installing the app.
function useInstallPrompt() {
  const [prompt, setPrompt] = useState(null)
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e) }
    const onInstalled = () => setPrompt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  return prompt && (async () => { prompt.prompt(); await prompt.userChoice; setPrompt(null) })
}

// Closes a popover when clicking outside it or pressing Escape.
function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return [open, setOpen, ref]
}

function ProfileMenu({ portal }) {
  const { membership, user, role, hotel, can, active, setHotelId, roleName } = useSession()
  const leave = useLeave()
  const [open, setOpen, ref] = usePopover()
  const name = membership?.full_name || user?.email || 'Staff'
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
        className="flex h-10 items-center gap-2 rounded-full bg-white p-1 text-dark ring-1 ring-gray-200 transition-colors hover:ring-primary sm:pr-3">
        <Avatar name={name} size="sm" />
        <span className="hidden max-w-[11rem] truncate text-sm font-bold sm:block">{name}</span>
        <i className="fas fa-chevron-down hidden text-[0.6rem] text-gray-400 sm:block" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[3rem] w-72 overflow-hidden rounded-2xl border border-gray-200 bg-white text-dark shadow-[0_16px_48px_rgba(16,24,40,0.18)]">
          <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-4">
            <Avatar name={name} />
            <div className="min-w-0">
              <p className="truncate font-bold">{name}</p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
              <p className="mt-1 text-xs"><span className="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-[#A8420B]">{roleName(role)}</span> <span className="text-gray-500">· {hotel?.name}</span></p>
            </div>
          </div>
          {active.length > 1 && (
            <div className="border-b border-gray-100 p-1.5">
              <p className="px-3 pb-1 pt-2 text-[0.65rem] font-bold uppercase tracking-widest text-gray-400">Switch property</p>
              {active.map((m) => (
                <button key={m.hotel_id} type="button" role="menuitemradio" aria-checked={m.hotel_id === hotel?.id}
                  onClick={() => { setHotelId(m.hotel_id); setOpen(false) }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium hover:bg-gray-50">
                  <span className="truncate">{m.hotels?.name}{m.hotels?.city ? <span className="text-gray-400"> · {m.hotels.city}</span> : null}</span>
                  {m.hotel_id === hotel?.id && <CircleCheck size={16} className="flex-shrink-0 text-primary" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
          <div className="p-1.5">
            {(portal === 'owner'
              ? [['/sncinn/owner/listing', Globe, 'Hotel & website'], ['/sncinn/owner/team', UsersGear, 'Your manager'], ['/sncinn/owner/security', KeyRound, 'Sign-in & security']]
              : [
                  ...(can('manager') ? [['/sncinn/app/settings', Settings, 'Hotel settings']] : []),
                  ['/sncinn/app/security', KeyRound, 'Sign-in & security'], ['/sncinn/app/sync', RefreshCw, 'Offline & sync'],
                ]).map(([to, Icon, label]) => (
              <Link key={to} role="menuitem" to={to} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-gray-50">
                <Icon size={16} className="text-gray-500" aria-hidden="true" /> {label}
              </Link>
            ))}
            <button role="menuitem" type="button" onClick={leave} className="mt-1 flex w-full items-center gap-3 rounded-xl border-t border-gray-100 px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
              <LogOut size={16} aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function TopBar({ portal, onMenu, onToggle, openRequests, rooms, collapsed }) {
  const { can } = useSession()
  const navigate = useNavigate()
  const install = useInstallPrompt()
  const [term, setTerm] = useState('')
  const [bellOpen, setBellOpen, bellRef] = usePopover()
  const searchRef = useRef(null)
  const roomNo = (id) => rooms.find((r) => r.id === id)?.number ?? '?'
  // Search and "New booking" are the front desk's, in the manager's portal.
  const desk = portal === 'manager' && can('manager')

  // Ctrl+K / ⌘K jumps to search.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className={`site-nav fixed right-0 top-0 z-40 flex h-16 items-center border-b-2 border-primary bg-white text-dark shadow-[0_6px_18px_-14px_rgba(19,35,45,0.5)] transition-[left] duration-200 left-0 ${collapsed ? 'lg:left-20' : 'lg:left-[17rem]'}`}>
      <div className="flex h-full items-center pl-3 lg:pl-5">
        <button type="button" onClick={onMenu} className="flex h-10 w-10 items-center justify-center rounded-xl text-dark hover:bg-gray-100 lg:hidden" aria-label="Open menu">
          <Menu size={21} aria-hidden="true" />
        </button>
        <button type="button" onClick={onToggle} className="hidden h-10 w-10 items-center justify-center rounded-xl text-dark hover:bg-gray-100 lg:flex" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
          <Menu size={21} aria-hidden="true" />
        </button>
        <Link to={DOORS[portal].home} className="ml-1 flex items-center lg:hidden" aria-label="SNCInn home">
          <img src="/images/sncinn-logo.png" alt="SNCInn" width="640" height="308" className="h-8 w-auto" />
        </Link>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-6">
        {desk ? (
          <form className="relative hidden max-w-xl flex-1 md:block" role="search"
            onSubmit={(e) => { e.preventDefault(); navigate(`/sncinn/app/guests?q=${encodeURIComponent(term.trim())}`) }}>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input ref={searchRef} value={term} onChange={(e) => setTerm(e.target.value)} type="search" placeholder="Search guests by name, phone or ID…" aria-label="Search guests"
              className="h-10 w-full rounded-full border border-gray-200 bg-gray-50 pl-11 pr-20 text-sm text-dark placeholder:text-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/30" />
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono text-[0.7rem] text-gray-500">Ctrl K</kbd>
          </form>
        ) : <div className="hidden flex-1 md:block" />}

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {install && (
            <button type="button" onClick={install}
              className="hidden h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-dark transition-colors hover:border-primary sm:flex">
              <Download size={16} aria-hidden="true" /> Install app
            </button>
          )}
          {desk && (
            <Link to="/sncinn/app/bookings/new"
              className="btn-primary h-10 whitespace-nowrap px-4 py-0 text-sm max-sm:!hidden">
              <Plus size={17} aria-hidden="true" /> <span className="hidden lg:inline">New booking</span>
            </Link>
          )}

          {portal === 'manager' && <div className="relative" ref={bellRef}>
            <button type="button" onClick={() => setBellOpen(!bellOpen)} aria-expanded={bellOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-dark transition-colors hover:bg-gray-100" aria-label={`Guest requests: ${openRequests.length} open`}>
              <Bell size={19} aria-hidden="true" />
              {openRequests.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1 text-[0.65rem] font-bold text-dark ring-2 ring-white">{openRequests.length}</span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-[3rem] w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white text-dark shadow-[0_16px_48px_rgba(16,24,40,0.18)]">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <p className="font-heading text-sm font-bold">Guest requests</p>
                  <span className="text-xs text-gray-500">{openRequests.length} open</span>
                </div>
                {openRequests.length === 0 ? (
                  <p className="flex items-center gap-2 px-4 py-6 text-sm text-gray-500"><CircleCheck size={16} className="text-emerald-500" aria-hidden="true" /> All caught up.</p>
                ) : (
                  <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                    {openRequests.slice(0, 6).map((r) => (
                      <li key={r.id} className="flex items-start gap-3 px-4 py-3">
                        <span className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[28%] ${r.escalated ? 'bg-red-600 text-white' : 'bg-primary text-white'}`}>
                          <i className={`fas ${REQUEST_KINDS[r.kind]?.icon} text-xs`} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="font-semibold">Room {roomNo(r.room_id)}</span> · {REQUEST_KINDS[r.kind]?.label}
                          <span className="block text-xs text-gray-500">{ago(r.created_at)}{r.escalated ? ' · overdue' : ''}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/sncinn/app/requests" onClick={() => setBellOpen(false)} className="block border-t border-gray-100 px-4 py-3 text-center text-sm font-semibold text-[#A8420B] hover:bg-gray-50">
                  Open all requests
                </Link>
              </div>
            )}
          </div>}

          <ProfileMenu portal={portal} />
        </div>
      </div>
    </header>
  )
}

export default function Shell({ portal = 'manager' }) {
  const { hotel, role } = useSession()
  const ops = portal === 'manager' // live counts and alerts are the manager portal's
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem(COLLAPSE_KEY) === '1' } catch { return false } })
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1') } catch { /* not remembered */ } return !c })
  const location = useLocation()
  const [toast, closeToast] = useLiveRequests(ops ? hotel?.id : null)
  const requests = useQuery(ops ? `requests:${hotel.id}` : null, () => read.requests(hotel.id))
  const tasks = useQuery(ops && (READ.housekeeping_tasks.all.includes(role) || READ.housekeeping_tasks.own[role]) ? `tasks:${hotel.id}` : null, () => read.tasks(hotel.id))
  const rooms = useQuery(ops ? `rooms:${hotel.id}` : null, () => read.rooms(hotel.id))
  const openRequests = (requests.data ?? []).filter((r) => r.status !== 'done')
  const counts = {
    requests: openRequests.length,
    tasks: (tasks.data ?? []).filter((t) => t.status !== 'done').length,
  }

  return (
    <div className={`min-h-screen bg-[#F4F2EF] pt-16 transition-[padding] duration-200 ${collapsed ? 'lg:pl-20' : 'lg:pl-[17rem]'}`}>
      <TopBar portal={portal} onMenu={() => setOpen(true)} onToggle={toggle} openRequests={openRequests} rooms={rooms.data ?? []} collapsed={collapsed} />
      <aside className={`fixed bottom-0 left-0 top-0 z-50 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-20' : 'w-[17rem]'}`}>
        <Sidebar portal={portal} counts={counts} collapsed={collapsed} onToggle={toggle} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-[#0f1d26]/60 backdrop-blur-[2px]" />
          <aside className="absolute inset-y-0 left-0 w-[17rem] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar portal={portal} counts={counts} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <IdleGuard />

      <main key={location.pathname} className="mx-auto max-w-none px-4 py-6 sm:px-6 lg:px-8 lg:py-7 motion-safe:animate-[fade-in-up_0.35s_ease]">
        <SectionNav portal={portal} counts={counts} />
        <Outlet />
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm overflow-hidden rounded-2xl bg-dark text-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]" role="alert">
          <div className="h-1 bg-primary" />
          <div className="flex items-start gap-3 p-4">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary text-dark">
              <BellRing size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">New request · Room {(rooms.data ?? []).find((r) => r.id === toast.room_id)?.number}</p>
              <p className="text-sm text-white/75">{REQUEST_KINDS[toast.kind]?.label}{toast.note ? `: “${toast.note}”` : ''}</p>
              <Link to="/sncinn/app/requests" onClick={closeToast} className="mt-2 inline-block text-sm font-semibold text-primary">View request →</Link>
            </div>
            <button type="button" onClick={closeToast} className="text-white/60 hover:text-white" aria-label="Dismiss"><X size={18} aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </div>
  )
}
