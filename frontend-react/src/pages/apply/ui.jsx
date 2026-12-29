// Small shared pieces of the /apply portal.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useApplicant, signOut } from '../../lib/apply-auth'
import { isPortalAuthPage } from '../../lib/portal-chrome'
import { initials, HELP, inputClass, passwordStrength } from './helpers'

export function Field({ id, label, hint, error, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-dark">
        {label}{optional && <span className="ml-1 font-normal text-muted">(optional)</span>}
      </label>
      {hint && <p className="-mt-0.5 mb-2 text-sm text-muted">{hint}</p>}
      {children}
      {error && <p className="mt-1.5 text-sm text-red-600" role="alert">{error}</p>}
    </div>
  )
}

/** Grid / list switch, as on the programs and applications pages. */
export function ViewToggle({ view, onChange }) {
  const btn = (v, icon, label) => (
    <button type="button" onClick={() => onChange(v)} aria-pressed={view === v} aria-label={label} title={label}
      className={`flex h-10 w-11 items-center justify-center transition-colors ${view === v ? 'bg-dark text-white' : 'bg-white text-dark hover:bg-gray-100'}`}>
      <i className={`fas ${icon}`} aria-hidden="true" />
    </button>
  )
  return (
    <div className="flex overflow-hidden rounded-lg border border-gray-200" role="group" aria-label="Layout">
      {btn('grid', 'fa-table-cells-large', 'Grid view')}
      {btn('list', 'fa-list', 'List view')}
    </div>
  )
}

/** Open/close state for a small menu: closes on outside click and Escape. */
function useMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return { open, setOpen, ref }
}

function HelpMenu() {
  const { open, setOpen, ref } = useMenu()
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Help"
        className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-semibold text-white/80 hover:text-white">
        <i className="fas fa-circle-question" aria-hidden="true" /><span className="hidden md:inline">Help</span>
        <i className="fas fa-chevron-down text-[0.65rem] opacity-70" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          {HELP.map((h) => {
            const body = (
              <>
                <i className={`${h.brand ? 'fab' : 'fas'} ${h.icon} mt-0.5 w-4 text-primary`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-dark">{h.title}</span>
                  <span className="block text-xs leading-snug text-muted">{h.text}</span>
                </span>
              </>
            )
            const cls = 'flex gap-3 px-4 py-3 hover:bg-gray-50'
            return h.to
              ? <Link key={h.title} role="menuitem" to={h.to} onClick={() => setOpen(false)} className={cls}>{body}</Link>
              : <a key={h.title} role="menuitem" href={h.href} onClick={() => setOpen(false)} className={cls} {...(h.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{body}</a>
          })}
        </div>
      )}
    </div>
  )
}

/** The Google photo when there is one, otherwise the initials. */
function Avatar({ user }) {
  const [broken, setBroken] = useState(false)
  if (user.avatar && !broken) {
    return <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-8 w-8 rounded-full object-cover" />
  }
  return <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-[#13232D]">{initials(user.name, user.email)}</span>
}

function AccountMenu({ user }) {
  const { open, setOpen, ref } = useMenu()
  const navigate = useNavigate()
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
        <Avatar user={user} />
        <span className="hidden max-w-[12rem] truncate sm:inline">{user.name || user.email}</span>
        <i className="fas fa-chevron-down text-[0.65rem] opacity-70" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          <div className="border-b border-gray-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-dark">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            {user.provider === 'google' && <p className="mt-1.5 flex items-center gap-1.5 text-[0.7rem] text-muted"><GoogleG size={12} /> Signed in with Google</p>}
          </div>
          <Link role="menuitem" to="/apply/account" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-dark hover:bg-gray-50">
            <i className="fas fa-user w-4 text-muted" aria-hidden="true" /> My account
          </Link>
          <button role="menuitem" type="button" onClick={async () => { setOpen(false); await signOut(); navigate('/apply') }}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-dark hover:bg-gray-50">
            <i className="fas fa-right-from-bracket w-4 text-muted" aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  )
}

/** The portal's own bar under the site navbar: Programs, My applications, account. */
export function PortalBar() {
  const { user, loading } = useApplicant()
  const authPage = isPortalAuthPage(useLocation().pathname)
  const link = ({ isActive }) =>
    `flex items-center gap-2 rounded-md px-2.5 py-2 text-sm sm:px-3 font-semibold transition-colors ${isActive ? 'bg-white/10 text-white' : 'text-white/80 hover:text-white'}`
  return (
    // Signed in, or on welcome/log-in/register, the website navbar is hidden and this bar is the top of the page.
    <div className={`sticky z-30 border-b border-white/10 bg-[#13232D] text-white shadow-[0_6px_18px_-10px_rgba(0,0,0,0.5)] print:hidden ${user || authPage ? 'top-0' : 'top-[4.5rem] lg:top-[4.75rem]'}`}>
      <div className="container-page flex min-h-[3.75rem] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5">
        <div className="flex items-center gap-3">
          {/* Like the organisation name at the top of an applications portal. */}
          <Link to="/apply" className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
              <img src="/images/snc-logo.png" alt="" className="h-7 w-7" />
            </span>
            <span className="text-[1.15rem] font-semibold tracking-tight text-white sm:text-[1.3rem]">Sleek Nexus Creative</span>
          </Link>
        </div>
        <nav className={`-mx-2.5 flex w-full items-center gap-1 ${user ? 'justify-between' : ''} sm:mx-0 sm:w-auto sm:justify-end`} aria-label="Applications portal">
          <NavLink to="/apply" end className={link}><i className={`fas ${user ? 'fa-gauge-high' : 'fa-layer-group'}`} aria-hidden="true" /> {user ? 'Dashboard' : 'Programs'}</NavLink>
          {user && <NavLink to="/apply/applications" className={link}><i className="fas fa-folder-open" aria-hidden="true" /> <span className="sm:hidden">Applications</span><span className="hidden sm:inline">My applications</span></NavLink>}
          <HelpMenu />
          {/* No website navbar here, so offer the way back. */}
          {authPage && !user && <Link to="/" className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-semibold text-white/80 hover:text-white sm:px-3"><i className="fas fa-arrow-left" aria-hidden="true" /> Main website</Link>}
          {/* Signed out, the page itself offers Log in / Register, so the bar does not repeat them. */}
          {!loading && user && <AccountMenu user={user} />}
        </nav>
      </div>
    </div>
  )
}

/** Pages that need an account send visitors to log in, then back. */
export function RequireUser({ children }) {
  const { user, loading } = useApplicant()
  const { pathname, search } = useLocation()
  if (loading) return <PortalLoading />
  if (!user) return <Navigate to={`/apply/login?next=${encodeURIComponent(pathname + search)}`} replace />
  return children
}

export function PortalLoading() {
  return (
    <div className="flex justify-center py-24 text-muted" role="status">
      <i className="fas fa-spinner fa-spin mr-2" aria-hidden="true" /> Loading…
    </div>
  )
}

export function Notice({ tone = 'error', children }) {
  const cls = tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</p>
}

/** Google's "G", in Google's colours, for the sign-in button. */
function GoogleG({ size = 20 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className="shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/** "Continue with Google". `onClick` starts the Google sign-in. */
/**
 * "Continue with Google": the browser goes to Google, the person picks the
 * Google account they are using, and we take the name, email and photo from it.
 */
export function GoogleButton({ onClick, busy, children = 'Continue with Google' }) {
  return (
    <button type="button" onClick={onClick} disabled={busy}
      className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-[0.95rem] font-semibold text-dark shadow-sm transition-colors hover:border-gray-400 hover:bg-gray-50 disabled:opacity-60">
      {busy ? <i className="fas fa-spinner fa-spin" aria-hidden="true" /> : <GoogleG />}
      {children}
    </button>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted" role="separator">
      <span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" />
    </div>
  )
}

/** A password box with a show/hide button; `meter` adds a strength bar for new passwords. */
export function PasswordInput({ id, value, onChange, autoComplete, meter = false, invalid = false, icon = false, placeholder }) {
  const [show, setShow] = useState(false)
  const s = passwordStrength(value)
  const colors = ['bg-red-400', 'bg-red-400', 'bg-amber-400', 'bg-emerald-500', 'bg-emerald-600']
  return (
    <div>
      <div className="relative">
        {icon && <i className="fas fa-lock pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true" />}
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder}
          aria-describedby={meter ? `${id}-strength` : undefined} className={`${inputClass(invalid)} pr-12 ${icon ? 'border-[#E6DFD6] py-3 pl-11 shadow-[0_1px_2px_rgba(19,35,45,0.04)] placeholder:text-muted/80' : ''}`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-dark">
          <i className={`fas ${show ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
        </button>
      </div>
      {meter && value && (
        <div id={`${id}-strength`} className="mt-2 flex items-center gap-3" aria-live="polite">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${s.score >= n ? colors[s.score] : 'bg-gray-200'}`} />)}
          </div>
          <span className="w-16 text-right text-xs font-semibold text-muted">{s.label}</span>
        </div>
      )}
    </div>
  )
}
