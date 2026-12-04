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
    <AuthFrame
      eyebrow={DOORS[door].label.toUpperCase()}
      title={DOORS[door].title}
      intro={`${DOORS[door].blurb} Hotel accounts open with our pilot; until then, try the demo hotel with an account below.`}
      footer={<p><Link to="/sncinn/login" className="font-semibold text-[#FFB07A] hover:underline">Other sign-ins</Link> · Want SNCInn for your hotel? <Link to="/sncinn/contact" className="font-semibold text-[#FFB07A] hover:underline">Request Access</Link></p>}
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

      <div className="ap-help w-full text-left">
        <strong>Demo accounts · password <code className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-white">{DEMO_PASSWORD}</code></strong>
        {['small', 'medium', 'large'].map((plan) => (
          <div key={plan} className="mt-3">
            <p className="px-2.5 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-white/60">{DEMO_PLAN_NAMES[plan]} · {accessFor(plan).summary}</p>
            <ul className="mt-1 grid gap-0.5">
              {DEMO_ACCOUNTS.filter((a) => a.plan === plan && a.door === door).map((a) => (
                <li key={a.email}>
                  <button type="button" onClick={() => fill(a.email)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-white/10">
                    <span className="truncate font-mono text-[0.8rem] text-white">{a.email}</span>
                    <span className="flex-shrink-0 text-xs font-semibold text-[#FFB07A]">{a.role === 'tenant' ? 'Guest' : roleLabel(a.role, a.plan)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </AuthFrame>
  )
}
