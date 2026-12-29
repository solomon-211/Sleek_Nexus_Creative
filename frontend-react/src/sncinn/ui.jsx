// SNCInn's design kit: every screen is built from these, so spacing, type,
// colour and states stay the same across the whole app.
//
// Palette: navy (#233D4D) for structure and data, orange (#FE7F2D) for the
// one primary action and highlights, status colours only for room / booking
// states (always with a text label, never colour alone).
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink } from 'react-router-dom'
import { FEATURES, PLANS, planFor } from './lib/plans'

// ─── Buttons ─────────────────────────────────────────────────────────────────
export function Button({ variant = 'primary', size = 'md', icon, children, className = '', ...rest }) {
  const variants = {
    primary: 'bg-primary text-[#1B2F3B] shadow-[0_4px_14px_rgba(254,127,45,0.28)] hover:-translate-y-0.5 hover:bg-dark hover:text-white hover:shadow-[0_10px_28px_rgba(35,61,77,0.35)]',
    dark: 'bg-dark text-white shadow-sm hover:-translate-y-0.5 hover:bg-primary hover:text-[#1B2F3B]',
    outline: 'border border-[#DCE1E8] bg-white text-dark shadow-sm hover:-translate-y-0.5 hover:border-primary hover:text-[#A8420B]',
    ghost: 'text-gray-700 hover:bg-gray-100 hover:text-dark',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    soft: 'bg-primary/10 text-[#A8420B] hover:bg-primary/15',
  }
  const sizes = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-11 px-5 text-sm gap-2', lg: 'h-12 px-5 text-[0.95rem] gap-2' }
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 touch-manipulation ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {icon && <i className={`fas ${icon} ${size === 'sm' ? 'text-[0.7rem]' : 'text-[0.8rem]'}`} aria-hidden="true" />}
      {children}
    </button>
  )
}

// ─── Forms ───────────────────────────────────────────────────────────────────
const inputClass =
  'w-full rounded-lg border-[#DCE1E8] bg-white px-3.5 py-2.5 text-sm text-dark shadow-sm placeholder:text-gray-400 transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50 disabled:text-gray-500'

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[0.8rem] font-semibold text-gray-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-gray-500">{hint}</span>}
      {error && <span className="mt-1.5 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  )
}

export const Input = ({ className = '', ...props }) => <input className={`${inputClass} ${className}`} {...props} />
export const Textarea = (props) => <textarea rows={3} className={inputClass} {...props} />
export function Select({ options, placeholder, ...props }) {
  const entries = Array.isArray(options) ? options : Object.entries(options).map(([value, label]) => ({ value, label }))
  return (
    <select className={`${inputClass} pr-9`} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {entries.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

/** Two-to-four options side by side (USD/SSP, new/returning guest…). */
export function Segmented({ value, onChange, options, className = '' }) {
  return (
    <div className={`inline-flex rounded-xl bg-gray-100 p-1 ${className}`} role="radiogroup">
      {options.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`flex-1 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all ${value === v ? 'bg-white text-dark shadow-sm' : 'text-gray-500 hover:text-dark'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}

// ─── Surfaces ────────────────────────────────────────────────────────────────
export function Card({ title, subtitle, icon, actions, children, className = '', padded = true }) {
  return (
    <section className={`card-still !rounded-2xl ${className}`}>
      {(title || actions) && (
        <header className="inn-card-head flex flex-wrap items-center justify-between gap-3 rounded-t-[calc(1rem-1px)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <i className={`fas ${icon || cardIcon(title)} text-[0.9rem] text-primary`} aria-hidden="true" />
            <div className="min-w-0">
              {title && <h2 className="font-heading text-[0.95rem] font-bold leading-tight text-white">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-xs text-white/60">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="inn-actions flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

// An icon for a card or page from its title, so every screen gets one
// without each having to pick.
const ICON_WORDS = [
  [/request|order/i, 'fa-bell-concierge'], [/booking|reservation|stay/i, 'fa-calendar-check'], [/calendar|night/i, 'fa-calendar-days'],
  [/guest/i, 'fa-users'], [/room|board/i, 'fa-bed'], [/clean/i, 'fa-spray-can-sparkles'], [/repair|maint|problem|upkeep/i, 'fa-screwdriver-wrench'],
  [/report|money|revenue|income|paid/i, 'fa-chart-column'], [/bill|invoice|payment|folio/i, 'fa-file-invoice-dollar'], [/audit/i, 'fa-clipboard-list'],
  [/service|price/i, 'fa-tags'], [/photo/i, 'fa-images'], [/manager|team|staff/i, 'fa-user-tie'], [/security|sign-in|password/i, 'fa-shield-halved'],
  [/setting|hotel|propert/i, 'fa-gear'], [/sync|saved change|offline/i, 'fa-rotate'], [/profile|account/i, 'fa-user'], [/action/i, 'fa-bolt'],
]
const cardIcon = (title) => (typeof title === 'string' && ICON_WORDS.find(([re]) => re.test(title))?.[1]) || 'fa-hotel'

const TONES = {
  green: { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500', fill: 'bg-emerald-500', soft: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
  blue: { chip: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: 'bg-sky-500', fill: 'bg-sky-600', soft: 'bg-sky-50 border-sky-200 text-sky-900' },
  orange: { chip: 'bg-orange-50 text-orange-700 ring-orange-600/20', dot: 'bg-orange-500', fill: 'bg-orange-500', soft: 'bg-orange-50 border-orange-200 text-orange-900' },
  yellow: { chip: 'bg-amber-50 text-amber-800 ring-amber-600/20', dot: 'bg-amber-400', fill: 'bg-amber-400', soft: 'bg-amber-50 border-amber-200 text-amber-900' },
  red: { chip: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500', fill: 'bg-red-500', soft: 'bg-red-50 border-red-200 text-red-800' },
  gray: { chip: 'bg-gray-100 text-gray-700 ring-gray-500/20', dot: 'bg-gray-400', fill: 'bg-gray-400', soft: 'bg-gray-50 border-gray-200 text-gray-800' },
}
// eslint-disable-next-line react-refresh/only-export-components -- shared with screens that colour their own markup
export const toneClass = (tone, part = 'chip') => TONES[tone]?.[part] ?? TONES.gray[part]

export function Badge({ tone = 'gray', dot = true, children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${toneClass(tone)}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${toneClass(tone, 'dot')}`} aria-hidden="true" />}
      {children}
    </span>
  )
}

// Initials in a soft circle; the tint is picked from the name so a person
// always gets the same one.
const AVATAR_TINTS = ['bg-[#E7EEF2] text-[#233D4D]', 'bg-[#FFE9D9] text-[#9A3E06]', 'bg-[#E3F1EA] text-[#1F5E43]', 'bg-[#EDE8F5] text-[#4B3B78]', 'bg-[#FDF1D8] text-[#7A5404]']
export function Avatar({ name = '?', size = 'md' }) {
  const words = name.replace(/\(.*?\)/g, ' ').split(/\s+/).filter((w) => /^[\p{L}]/u.test(w))
  const initials = words.slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
  const tint = AVATAR_TINTS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TINTS.length]
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-xs', lg: 'h-14 w-14 text-base' }
  return <span className={`inline-flex flex-shrink-0 items-center justify-center rounded-full font-bold ${tint} ${sizes[size]}`} aria-hidden="true">{initials}</span>
}

export function PageHead({ title, subtitle, eyebrow, actions, icon }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-[#13232D] text-lg text-primary shadow-[0_8px_18px_-10px_rgba(19,35,45,0.8)]">
          <i className={`fas ${icon || cardIcon(typeof title === 'string' ? title : eyebrow)}`} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {eyebrow && <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#A8420B]">{eyebrow}</p>}
          <h1 className="font-heading text-[clamp(1.4rem,2.4vw,1.85rem)] font-black leading-tight tracking-[-0.01em] text-dark">{title}</h1>
          {subtitle && <p className="mt-0.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

const STAT_TONES = { navy: 'bg-[#13232D] text-white', orange: 'bg-primary text-[#13232D]', green: 'bg-emerald-600 text-white', red: 'bg-red-600 text-white', blue: 'bg-sky-600 text-white' }
export function Stat({ label, value, sub, icon, tone = 'navy', progress }) {
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-[#EFE7DC] bg-gradient-to-r from-white via-white to-[#FFE9D6] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.05),0_10px_22px_-14px_rgba(16,24,40,0.25)]">
      <span aria-hidden="true" className="absolute inset-y-3 right-0 w-1 rounded-l-full bg-primary/70" />
      <div className="flex items-center gap-4">
        {icon && <span className={`grid h-12 w-12 flex-shrink-0 place-items-center rounded-full ${STAT_TONES[tone] ?? STAT_TONES.navy}`}><i className={`fas ${icon} text-base`} aria-hidden="true" /></span>}
        <div className="min-w-0">
          <p className="break-words font-heading text-[1.6rem] font-black leading-none tracking-tight text-dark">{value}</p>
          <p className="mt-1.5 text-[0.8rem] font-semibold text-gray-600">{label}</p>
        </div>
      </div>
      {progress !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100" role="presentation">
          <div className="h-full rounded-full bg-dark transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}
      {sub && <p className="mt-3 text-xs text-gray-500">{sub}</p>}
    </div>
  )
}

export function Empty({ icon = 'fa-inbox', title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="icon-tile mb-4 h-14 w-14 text-lg">
        <i className={`fas ${icon}`} aria-hidden="true" />
      </span>
      <p className="font-heading font-black uppercase text-dark">{title}</p>
      {children && <div className="mt-1 max-w-sm text-sm text-gray-500">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="space-y-4 py-2" role="status" aria-label={label}>
      <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200/70" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-gray-200/60" />)}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-gray-200/50" />
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function Notice({ tone = 'red', icon, children }) {
  const map = { red: ['red', 'fa-circle-exclamation'], yellow: ['yellow', 'fa-triangle-exclamation'], blue: ['blue', 'fa-circle-info'], green: ['green', 'fa-circle-check'] }
  const [t, defaultIcon] = map[tone]
  return (
    <div className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${toneClass(t, 'soft')}`} role={tone === 'red' ? 'alert' : 'status'}>
      <i className={`fas ${icon ?? defaultIcon} mt-0.5 flex-shrink-0`} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

/** Shows load errors / "showing saved copy" for a useQuery() result. */
export function QueryState({ query }) {
  if (query.error) return <div className="mb-4"><Notice>{query.error.message}</Notice></div>
  if (query.offline) {
    return (
      <div className="mb-4">
        <Notice tone="yellow" icon="fa-wifi">You are offline: showing the last saved copy. Changes you make will be sent when the connection returns.</Notice>
      </div>
    )
  }
  return null
}

export function Modal({ title, subtitle, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div className="fixed inset-0 z-[10002] flex items-end justify-center bg-[#0f1d26]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-[0_24px_64px_rgba(0,0,0,0.25)] sm:rounded-3xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white/95 px-6 py-5 backdrop-blur">
          <div>
            <h2 className="font-heading text-lg font-black uppercase tracking-tight text-dark">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-dark" aria-label="Close">
            <i className="fas fa-times" aria-hidden="true" />
          </button>
        </header>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

/** A form that handles busy state and shows the error from onSubmit. */
export function Form({ onSubmit, children, busy, error, className = 'space-y-4' }) {
  return (
    <form
      className={className}
      onSubmit={(e) => { e.preventDefault(); if (!busy) onSubmit(new FormData(e.currentTarget)) }}
    >
      {error && <Notice>{error}</Notice>}
      {children}
    </form>
  )
}

export function Table({ head, children, empty }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[37.5rem] text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-[#F6F3EF] text-[0.7rem] font-bold uppercase tracking-wider text-dark/70">
            {head.map((h) => <th key={h} className="whitespace-nowrap px-5 py-3">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
      {empty}
    </div>
  )
}

/** Toolbar row above a list: search, filters, actions. */
export function Toolbar({ children }) {
  return <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 p-4">{children}</div>
}

/**
 * A row of equal-width tab buttons, each with an optional count; the chosen
 * one is filled navy. Used for every "which list am I looking at" choice.
 * tabs: [{ value, label, count?, icon? }]
 */
const MANY_TABS = { 5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5', 6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' }
export function Tabs({ tabs, value, onChange, className = '', label = 'View' }) {
  const many = MANY_TABS[tabs.length]
  return (
    <div className={`grid gap-2 ${many ?? ''} ${className}`} style={many ? undefined : { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const on = t.value === value
        return (
          <button key={t.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(t.value)}
            className={`flex h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 text-[0.8rem] font-semibold sm:gap-2 sm:px-3 sm:text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
              on ? 'border-dark bg-dark text-white shadow-[0_4px_12px_rgba(35,61,77,0.25)]' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-dark'
            }`}>
            {t.icon && <i className={`fas ${t.icon} text-xs ${on ? 'text-primary' : 'text-gray-400'}`} aria-hidden="true" />}
            <span className="truncate">{t.label}</span>
            {t.count !== undefined && (
              <span className={`flex-shrink-0 rounded-full px-1.5 py-0.5 text-xs font-bold sm:px-2 ${on ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-600'}`}>{t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The tabs across the top of a menu section (Front desk: Room calendar ·
 * Bookings · Guests). Each tab is its own page; tabs: [{ to, label, end?, count? }]
 */
export function SectionTabs({ tabs, label }) {
  return (
    <nav className="-mt-2 mb-7 overflow-x-auto border-b border-[#DCE1E8]" aria-label={label}>
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink to={t.to} end={t.end ?? true}
              className={({ isActive }) => `relative flex items-center gap-2 whitespace-nowrap px-4 pb-3 pt-1 text-sm font-semibold transition-colors ${isActive ? 'text-dark after:absolute after:inset-x-2 after:-bottom-px after:h-[3px] after:rounded-t after:bg-primary' : 'text-gray-500 hover:text-dark'}`}>
              {t.label}
              {t.count > 0 && <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[0.7rem] font-bold text-[#A8420B]">{t.count}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Shown in place of a feature the hotel's plan does not include. */
export function Locked({ feature, compact = false }) {
  const plan = PLANS[planFor(feature)]
  if (compact) {
    return (
      <Link to="/sncinn/pricing" className="flex items-center gap-3 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-3 text-sm text-gray-600 transition-colors hover:border-primary hover:bg-primary/5">
        <i className="fas fa-lock text-gray-400" aria-hidden="true" />
        <span className="flex-1"><strong className="text-dark">{FEATURES[feature]}</strong> is included from the {plan.name} plan.</span>
        <span className="font-semibold text-[#A8420B]">See plans →</span>
      </Link>
    )
  }
  return (
    <div className="mx-auto max-w-lg card-still p-10 text-center">
      <span className="icon-tile mx-auto h-14 w-14 text-xl"><i className="fas fa-lock" aria-hidden="true" /></span>
      <h1 className="mt-5 font-heading text-2xl font-black uppercase text-dark">{FEATURES[feature]}</h1>
      <p className="mt-2 text-gray-600">This is part of the <strong>{plan.name}</strong> plan{plan.price !== 'Custom' ? ` (${plan.price}${plan.period})` : ''}. Upgrade to use it at your hotel.</p>
      <Link to="/sncinn/pricing" className="btn-primary mt-6 text-sm">Compare plans</Link>
    </div>
  )
}
