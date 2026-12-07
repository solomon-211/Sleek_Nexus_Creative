// Sign in at one of the three doors (owner, manager & staff, guest): the
// password, then the authenticator code if two-step sign-in is on. Also:
// create an account at that door, or reset a password.
//
// The door decides where the person goes, never their role: an owner who
// signs in at the manager's door is told to use the owner's sign-in.
//
// The order matters: a wrong email and a wrong password get the same message;
// with two-step sign-in, the password alone opens nothing (the database
// refuses a session without the code), and the half-finished sign-in is
// thrown away after 5 wrong codes or 5 minutes; a switched-off account is
// told so, and told to ask its manager, both after the password and again
// after the code. Supabase limits sign-in attempts per address.
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/client'
import { useSession } from '../lib/session'
import { assurance, takeSignOutReason, LAST_ACTIVE_KEY } from '../lib/auth'
import { SECURITY, DOORS, TEAM, safeReturn } from '../lib/access'
import AuthFrame, { GlassField } from './AuthFrame'

const SIGNIN = {
  owner: { title: 'Welcome back', intro: 'Your hotel as a business: revenue, rooms and rates, services, your team and your website.' },
  manager: { title: 'Welcome back', intro: 'Run the hotel today: front desk, guest requests and orders, housekeeping and maintenance.' },
  tenant: { title: 'Welcome back', intro: 'Your stay, your bill and the hotel\'s services, from your own account.' },
}
const SIGNUP = {
  owner: { eyebrow: 'REGISTER YOUR HOTEL', title: 'Create an owner account', intro: 'Register your hotel next. You can then invite your manager.' },
  manager: { eyebrow: 'JOIN YOUR HOTEL', title: 'Create a staff account', intro: 'Then join your hotel with the code from your owner or manager.' },
  tenant: { eyebrow: 'GUEST ACCOUNT', title: 'Create your guest account', intro: 'Then add your booking with its reference and your phone number.' },
}
const COPY = {
  code: { eyebrow: 'TWO-STEP SIGN-IN', title: 'Enter your code', intro: 'Open your authenticator app and type the 6-digit code for SNCInn.' },
  recovery: { eyebrow: 'TWO-STEP SIGN-IN', title: 'Use a recovery code', intro: 'Type one of the recovery codes you printed when you set up two-step sign-in. Each works once.' },
  reset: { eyebrow: 'FORGOT PASSWORD', title: 'Reset your password', intro: 'Enter your email and we will send you a link to choose a new one.' },
}

const REASONS = {
  idle: 'You were signed out after an hour without activity. Sign in again to continue.',
  everywhere: 'You signed out on every device. Sign in again to continue.',
}

// One message for an unknown email and a wrong password: anything else
// would tell a stranger who works at the hotel.
function signInMessage(err) {
  if (err?.status === 429 || /rate limit|too many/i.test(err?.message ?? '')) return 'Too many attempts. Wait a few minutes and try again.'
  if (/invalid login|invalid credentials/i.test(err?.message ?? '')) return 'That email and password do not match.'
  return err?.message ?? 'Could not sign in. Check your connection and try again.'
}

// Where this account may go from this door: { to } or { error }. A switched-
// off account is told so plainly; the wrong kind of account for this door is
// sent to its own.
async function admit(door, userId) {
  if (door === 'tenant') return { to: DOORS.tenant.home }
  const { data } = await supabase.from('memberships').select('active, role, hotels(name)').eq('user_id', userId)
  const all = data ?? []
  const withRole = all.filter((m) => m.role)
  if (withRole.length && withRole.every((m) => m.active === false)) {
    const names = withRole.map((m) => m.hotels?.name).filter(Boolean)
    return { error: `Your access${names.length ? ` at ${names.join(', ')}` : ''} has been switched off. Ask the hotel's owner or manager.` }
  }
  const active = withRole.filter((m) => m.active !== false)
  const fits = active.some((m) => DOORS[door].roles.includes(m.role))
  if (fits) return { to: DOORS[door].home }
  if (door === 'owner' && active.some((m) => TEAM.includes(m.role))) return { error: 'This is a manager or staff account. Use the manager sign-in.', other: 'manager' }
  if (door === 'manager' && active.some((m) => m.role === 'owner')) return { error: 'This is an owner account. Use the owner sign-in.', other: 'owner' }
  // A new account: register a hotel (owner) or ask to join one (staff).
  return { to: door === 'owner' ? '/sncinn/setup?as=owner' : '/sncinn/setup?as=staff' }
}

export default function Login({ door = 'manager' }) {
  const { user, mfaPending } = useSession()
  const location = useLocation()
  const [chosen, setMode] = useState('signin')
  // A half-finished sign-in found on load (e.g. a reload on the code step) asks for the code.
  const mode = mfaPending && chosen === 'signin' ? 'code' : chosen
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(() => { const r = takeSignOutReason(); return r && REASONS[r] ? { kind: 'success', text: REASONS[r] } : null })
  const second = useRef(null) // { factorId, started, attempts } while the code is awaited
  const [done, setDone] = useState(null) // where to go once fully signed in

  // Already signed in when this page opens: through this door, if it fits.
  useEffect(() => {
    if (!user || mfaPending || done) return undefined
    let cancelled = false
    admit(door, user.id).then((e) => { if (!cancelled && e.to) setDone(e.to) })
    return () => { cancelled = true }
  }, [user, mfaPending, door, done])

  // Just finished, or already signed in: into this door's portal.
  if (user && !mfaPending && done) return <Navigate to={done} replace />

  // Throw the half-finished sign-in away and start again.
  async function abandon(text) {
    second.current = null
    try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* already gone */ }
    setMode('signin')
    setNotice({ kind: 'error', text })
  }

  // Everything is checked: open this door's portal. Bookkeeping never fails a sign-in.
  async function finish(userId, { recovered = false } = {}) {
    const entry = await admit(door, userId)
    if (entry.error) {
      try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* ignore */ }
      second.current = null
      setMode('signin')
      setNotice({ kind: 'error', text: entry.error, other: entry.other })
      return
    }
    supabase.rpc('note_sign_in').then(() => {}, () => {})
    try { localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now())) } catch { /* ignore */ }
    const back = location.state?.from
    const recoveredAt = { owner: '/sncinn/owner/security', manager: '/sncinn/app/security', tenant: '/sncinn/stay/account' }[door]
    setDone(recovered ? `${recoveredAt}?recovered=1` : back && back.startsWith(DOORS[door].home) ? safeReturn(back, entry.to) : entry.to)
  }

  async function needsCode() {
    if (!(await assurance()).pending) return false
    const { data } = await supabase.auth.mfa.listFactors()
    const factor = data?.totp?.find((f) => f.status === 'verified')
    if (!factor) return false
    second.current = { factorId: factor.id, started: Date.now(), attempts: 0 }
    setMode('code')
    return true
  }

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true); setNotice(null)
    try {
      if (mode === 'signin') {
        const email = String(form.get('email')).trim()
        const password = String(form.get('password') ?? '')
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        if (!(await needsCode())) await finish(data.user.id)
      } else if (mode === 'code' || mode === 'recovery') {
        if (!second.current) { if (!(await needsCode())) { await abandon('Sign in again.'); return } }
        const s = second.current
        if (Date.now() - s.started > SECURITY.mfaWindowSeconds * 1000) { await abandon('That took too long. Sign in again.'); return }
        let ok
        if (mode === 'code') {
          const code = String(form.get('code') ?? '').replace(/\s/g, '')
          const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: s.factorId, code })
          ok = !error
        } else {
          const { data, error } = await supabase.rpc('mfa_use_recovery_code', { p_code: String(form.get('code') ?? '') })
          if (error) { await abandon(error.message); return }
          ok = data === true
          if (ok) await supabase.auth.refreshSession()
        }
        if (!ok) {
          s.attempts += 1
          if (s.attempts >= SECURITY.mfaAttempts) { await abandon('Too many wrong codes. Sign in again.'); return }
          setNotice({ kind: 'error', text: `That code is not right. ${SECURITY.mfaAttempts - s.attempts} tries left.` })
          return
        }
        const { data: { user: u } } = await supabase.auth.getUser()
        second.current = null
        await finish(u.id, { recovered: mode === 'recovery' })
      } else if (mode === 'signup') {
        const email = String(form.get('email')).trim()
        const password = String(form.get('password') ?? '')
        if (password.length < 10) throw new Error('Use at least 10 characters for your password.')
        const next = door === 'tenant' ? '/sncinn/stay' : `/sncinn/setup?as=${door === 'owner' ? 'owner' : 'staff'}`
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}${next}` } })
        if (error) throw error
        if (data.session) await finish(data.session.user.id)
        else setNotice({ kind: 'success', text: 'Check your email and click the link to confirm your account, then sign in.' })
      } else {
        const email = String(form.get('email')).trim()
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/sncinn/login` })
        if (error) throw error
        setNotice({ kind: 'success', text: 'If that email has an account, a reset link is on its way.' })
      }
    } catch (err) {
      setNotice({ kind: 'error', text: signInMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  const switchTo = (m) => { setMode(m); setNotice(null) }
  const copy = mode === 'signin' ? SIGNIN[door] : mode === 'signup' ? SIGNUP[door] : COPY[mode]
  const twoStep = mode === 'code' || mode === 'recovery'

  return (
    <AuthFrame
      {...copy}
      door={mode === 'signin' || mode === 'signup' ? door : undefined}
      footer={twoStep
        ? <p>Not you? <button type="button" onClick={() => abandon('Signed out.')}>Start again</button></p>
        : mode === 'signin'
          ? <p>New here? <button type="button" onClick={() => switchTo('signup')}>{door === 'tenant' ? 'Create a guest account' : door === 'owner' ? 'Register your hotel' : 'Create a staff account'}</button></p>
          : <p>{mode === 'signup' ? 'Already have an account?' : 'Remembered it?'} <button type="button" onClick={() => switchTo('signin')}>Sign in</button></p>}
    >
      <form className="ap-form" key={mode} onSubmit={submit}>
        {notice && (
          <div className={`ap-notice ${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
            {notice.text} {notice.other && <Link to={DOORS[notice.other].login} className="font-semibold underline">Go to the {DOORS[notice.other].label.toLowerCase()} sign-in</Link>}
          </div>
        )}
        <div className="ap-group">
          {twoStep ? (
            mode === 'code'
              ? <GlassField name="code" label="6-digit code" inputMode="numeric" pattern="[0-9 ]{6,7}" maxLength={7} required autoComplete="one-time-code" autoFocus />
              : <GlassField name="code" label="Recovery code (e.g. ABCDE-FGHJK)" required autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus />
          ) : (
            <>
              <GlassField name="email" label="Email address" type="email" required autoComplete="email" />
              {mode !== 'reset' && (
                <GlassField name="password" label="Password" type="password" required
                  minLength={mode === 'signup' ? 10 : undefined} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              )}
            </>
          )}
        </div>
        {mode === 'signup' && <p className="ap-hint">Password must be at least 10 characters.</p>}
        {mode === 'signin' && (
          <div className="ap-options">
            <span />
            <button type="button" className="ap-text-btn" onClick={() => switchTo('reset')}>Forgot password?</button>
          </div>
        )}
        {twoStep && (
          <div className="ap-options">
            <span />
            <button type="button" className="ap-text-btn" onClick={() => switchTo(mode === 'code' ? 'recovery' : 'code')}>
              {mode === 'code' ? 'Lost your phone? Use a recovery code' : 'Use the authenticator app instead'}
            </button>
          </div>
        )}
        <button type="submit" className="ap-submit" disabled={busy}>
          {busy ? <><span className="ap-spinner" aria-hidden="true" /> Please wait…</>
            : { signin: 'Sign in', code: 'Confirm', recovery: 'Use recovery code', signup: 'Create account', reset: 'Send reset link' }[mode]}
        </button>
        {!twoStep && <Link to="/sncinn/demo" className="ap-secondary"><i className="fas fa-play text-primary" aria-hidden="true" /> Just looking? Explore the demo</Link>}
      </form>
    </AuthFrame>
  )
}
