// Sign-in before launch (until the SNCInn Supabase project is connected:
// VITE_SNCINN_SUPABASE_URL and VITE_SNCINN_SUPABASE_ANON_KEY), at one of the
// three doors. Signs in with the demo hotel's accounts for that door, grouped
// by plan. Real hotel accounts open with the pilot.
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { demoSignIn } from '../lib/client'
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_PLAN_NAMES } from '../lib/demo'
import { accessFor, roleLabel } from '../lib/plans'
import { DOORS } from '../lib/access'
import AuthFrame, { GlassField } from './AuthFrame'

export default function LaunchingSoon({ door = 'manager' }) {
  const formRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    // The door decides: each account signs in at its own.
    const acct = DEMO_ACCOUNTS.find((a) => a.email === String(f.get('email')).trim().toLowerCase())
    if (acct && acct.door !== door) { setError(`That is ${acct.door === 'tenant' ? 'a guest' : acct.door === 'owner' ? 'an owner' : 'a manager or staff'} account. Use the ${DOORS[acct.door].title.toLowerCase()}.`); setBusy(false); return }
    const err = await demoSignIn(String(f.get('email')), String(f.get('password')))
    if (err) { setError(err); setBusy(false); return }
    window.location.assign(DOORS[door].home)
  }

  // Tap an account to fill the form.
  const fill = (email) => {
    const form = formRef.current
    for (const [name, value] of [['email', email], ['password', DEMO_PASSWORD]]) {
      const input = form.elements.namedItem(name)
      input.value = value
    }
    form.elements.namedItem('password').focus()
  }

  return (
    <AuthFrame door={door} title="Welcome back" intro={DOORS[door].blurb}
      footer={<p>Want SNCInn for your hotel? <Link to="/sncinn/contact" className="font-semibold text-[#A8420B] hover:underline">Request access</Link></p>}
    >
      <form ref={formRef} className="ap-form" onSubmit={submit}>
        {error && <div className="ap-notice error" role="alert">{error}</div>}
        <div className="ap-group">
          <GlassField name="email" label="Email address" type="email" required autoComplete="username" />
          <GlassField name="password" label="Password" type="password" required autoComplete="current-password" />
        </div>
        <button type="submit" className="ap-submit" disabled={busy}>
          {busy ? <><span className="ap-spinner" aria-hidden="true" /> Signing in…</> : 'Sign in'}
        </button>
      </form>

      <details className="ap-help">
        <summary><i className="fas fa-flask" aria-hidden="true" /> Use a demo account <i className="fas fa-chevron-down text-xs" aria-hidden="true" /></summary>
        <p className="mt-3">Hotel accounts open with our pilot. Until then, tap an account to fill in the form (password <code className="font-mono font-semibold text-dark">{DEMO_PASSWORD}</code>).</p>
        {['small', 'medium', 'large'].map((plan) => (
          <div key={plan} className="mt-3">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.12em] text-gray-600">{DEMO_PLAN_NAMES[plan]} · {accessFor(plan).summary}</p>
            <ul className="mt-1.5 grid gap-1.5">
              {DEMO_ACCOUNTS.filter((a) => a.plan === plan && a.door === door).map((a) => (
                <li key={a.email}>
                  <button type="button" onClick={() => fill(a.email)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left transition-colors hover:border-primary">
                    <span className="truncate font-mono text-[0.8rem] text-dark">{a.email}</span>
                    <span className="flex-shrink-0 text-xs font-semibold text-[#A8420B]">{a.role === 'tenant' ? 'Guest' : roleLabel(a.role, a.plan)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </details>
    </AuthFrame>
  )
}
