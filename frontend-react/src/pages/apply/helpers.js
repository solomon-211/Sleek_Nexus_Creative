// Shared values and helpers for the /apply portal (components live in ui.jsx).
import { useState } from 'react'
import { EMAIL, PHONE_DISPLAY, whatsappUrl } from '../../lib/site'

export const inputClass = (hasError) =>
  `w-full rounded-xl border bg-white px-4 py-2.5 text-[0.95rem] text-dark focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors ${hasError ? 'border-red-400' : 'border-gray-200'}`

export const fmtDate = (iso) => iso
  ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  : ''

export const initials = (name = '', email = '') =>
  (name.trim() ? name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]) : [email[0] ?? '?']).join('').toUpperCase()

/** The view choice is remembered per page. */
export function useView(key) {
  const [view, setView] = useState(() => localStorage.getItem(`snc_apply_view_${key}`) || 'grid')
  return [view, (v) => { setView(v); localStorage.setItem(`snc_apply_view_${key}`, v) }]
}

export const HELP = [
  { icon: 'fa-envelope', title: 'Email the SNC team', text: `Questions about a program or your application · ${EMAIL}`, href: `mailto:${EMAIL}?subject=${encodeURIComponent('Question about my application')}` },
  { icon: 'fa-whatsapp', brand: true, title: 'Chat on WhatsApp', text: PHONE_DISPLAY, href: whatsappUrl('Hello SNC, I have a question about an application.'), external: true },
  { icon: 'fa-circle-question', title: 'Contact page', text: 'Office hours, phone and other ways to reach us', to: '/contact' },
]

/** How strong a new password is: 0 (too short) to 4 (strong), with a label. */
export function passwordStrength(pw = '') {
  if (pw.length < 8) return { score: 0, label: pw ? 'Too short' : '' }
  // One point for the minimum length, then one for each extra: length 12+,
  // upper and lower case, a number, a symbol.
  const extras = [pw.length >= 12, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length
  const score = Math.min(4, 1 + extras)
  return { score, label: ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][score] }
}
