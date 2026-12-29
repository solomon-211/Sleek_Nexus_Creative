import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useApplicant, signIn, register, sendPasswordReset, resendConfirmation, confirmPreviewEmail, signInWithGoogle, LIVE } from '../../lib/apply-auth'
import { Notice, PortalLoading, GoogleButton, PasswordInput } from './ui'
import { inputClass } from './helpers'

/** mode: 'login' | 'register'. "Forgot password" is a step inside login. */
export default function SignIn({ mode }) {
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/apply') ? params.get('next') : '/apply'
  const { user, loading } = useApplicant()
  const navigate = useNavigate()
  const [step, setStep] = useState(mode)
  const [v, setV] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(null) // { email, fresh }: an account waiting for its email link
  const [remember, setRemember] = useState(true)

  if (loading) return <PortalLoading />
  if (user && !done) return <Navigate to={next} replace />
  const set = (f) => (e) => { setV((d) => ({ ...d, [f]: e.target.value })); setError('') }
  const isRegister = step === 'register'
  const keep = params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : ''

  async function submit(e) {
    e.preventDefault()
    const email = v.email.trim()
    if (isRegister && !v.name.trim()) return setError('Please enter your name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please enter a valid email.')
    if (step !== 'forgot' && v.password.length < (isRegister ? 8 : 1)) return setError(isRegister ? 'Choose a password of at least 8 characters.' : 'Please enter your password.')
    setBusy(true); setError('')
    try {
      if (step === 'forgot') {
        await sendPasswordReset(email)
        setDone(`If ${email} has an account, we've sent a link to reset the password. Check your inbox and spam folder.`)
      } else if (isRegister) {
        const { confirm } = await register({ name: v.name.trim(), email, password: v.password })
        if (confirm) setPending({ email, fresh: true })
        else navigate(next, { replace: true })
      } else {
        await signIn(email, v.password, remember)
        navigate(next, { replace: true })
      }
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  const notConfirmed = /confirm your email/i.test(error)
  async function google() {
    setBusy(true); setError('')
    try {
      await signInWithGoogle(next) // the browser goes to Google and comes back signed in
    } catch (err) { setError(err.message); setBusy(false) }
  }

  if (pending) return <CheckEmail email={pending.email} fresh={pending.fresh} onBack={() => { setPending(null); setStep('login'); setV((d) => ({ ...d, password: '' })) }} />

  const title = step === 'forgot' ? 'Reset your password' : isRegister ? 'Create your account' : 'Welcome back'
  return (
    <AuthSplit>
      <h1 className="text-center font-heading text-3xl font-black text-dark md:text-[2.1rem]">{title}</h1>
      <p className="mt-2 text-center text-[0.95rem] text-muted">
        {step === 'forgot' ? "Enter your account's email and we'll send you a reset link."
          : isRegister ? <>One account keeps all your applications to <b className="font-semibold text-primary-dark">SNC</b> in one place.</>
          : 'Sign in to your account to continue.'}
      </p>

      {done ? (
        <div className="mt-7 space-y-5">
          <Notice tone="ok">{done}</Notice>
          <button type="button" onClick={() => { setDone(''); setStep('login') }} className="btn-secondary w-full">Back to log in</button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-7 space-y-4">
          {error && (
            <Notice>
              {error}
              {notConfirmed && (
                <button type="button" onClick={() => { setError(''); setPending({ email: v.email.trim(), fresh: false }) }}
                  className="mt-1 block font-semibold underline underline-offset-2">Send the confirmation email again</button>
              )}
            </Notice>
          )}
          {isRegister && (
            <IconInput id="su-name" icon="fa-user" label="Full name" value={v.name} onChange={set('name')} autoComplete="name" />
          )}
          <IconInput id="su-email" icon="fa-envelope" label="Email address" type="email" value={v.email} onChange={set('email')} autoComplete="email" />
          {step !== 'forgot' && (
            <div>
              <label htmlFor="su-pass" className="sr-only">Password</label>
              <PasswordInput id="su-pass" icon placeholder="Password" value={v.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} meter={isRegister} />
              {isRegister && !v.password && <p className="mt-1.5 text-xs text-muted">At least 8 characters.</p>}
            </div>
          )}
          {step === 'login' && (
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-dark">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                  className="h-[1.05rem] w-[1.05rem] rounded border-gray-300 accent-primary-dark" />
                Remember me
              </label>
              {LIVE && (
                <button type="button" onClick={() => { setStep('forgot'); setError('') }} className="text-sm font-semibold text-primary-dark underline-offset-2 hover:underline">
                  Forgot password?
                </button>
              )}
            </div>
          )}
          <button type="submit" disabled={busy} className="group flex w-full items-center justify-center gap-3 rounded-xl bg-primary-dark px-5 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-dark disabled:opacity-60">
            {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Please wait…</>
              : <>{step === 'forgot' ? 'Send reset link' : isRegister ? 'Create account' : 'Log in'}
                  <i className="fas fa-arrow-right text-sm transition-transform group-hover:translate-x-1" aria-hidden="true" /></>}
          </button>
          {step === 'forgot' && (
            <button type="button" onClick={() => { setStep('login'); setError('') }} className="w-full text-sm font-semibold text-muted hover:text-dark">Back to log in</button>
          )}
          {step !== 'forgot' && <>
            <div className="flex items-center gap-3 pt-1 text-sm text-muted" role="separator">
              <span className="h-px flex-1 bg-gray-200" /> Or continue with <span className="h-px flex-1 bg-gray-200" />
            </div>
            <GoogleButton onClick={google} busy={busy}>Continue with Google</GoogleButton>
            <p className="pt-1 text-center text-sm text-muted">
              {isRegister ? 'Already have an account? ' : "Don't have an account? "}
              <Link to={`${isRegister ? '/apply/login' : '/apply/register'}${keep}`} onClick={() => { setStep(isRegister ? 'login' : 'register'); setError('') }}
                className="font-semibold text-primary underline-offset-2 hover:underline">
                {isRegister ? 'Log in' : 'Create account'}
              </Link>
            </p>
          </>}
          {isRegister && (
            <p className="text-center text-xs text-muted">
              By registering you agree to our <Link to="/terms" className="underline">terms</Link> and <Link to="/privacy" className="underline">privacy policy</Link>.
            </p>
          )}
        </form>
      )}
    </AuthSplit>
  )
}

/** An input with an icon inside it on the left; the label is for screen readers. */
function IconInput({ id, icon, label, type = 'text', value, onChange, autoComplete }) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{label}</label>
      <i className={`fas ${icon} pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted`} aria-hidden="true" />
      <input id={id} type={type} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={label}
        className={`${inputClass(false)} border-[#E6DFD6] py-3 pl-11 shadow-[0_1px_2px_rgba(19,35,45,0.04)] placeholder:text-muted/80`} />
    </div>
  )
}

/* Left panel: full photo, like a travel-style split login. One slide per service, real SNC photos. */
const SLIDES = [
  { img: '/images/company-story-960.webp', title: <>Design. Build.<br />Grow.</>, text: 'Tell us about your project and apply for the help your business is looking for.' },
  { img: '/images/web-mobile-apps-960.webp', title: <>Websites<br />and apps</>, text: 'Built around how your customers work, on every screen.' },
  { img: '/images/edtech-learning-960.webp', title: <>Brands people<br />remember</>, text: 'Brand identity, UI/UX, print and training for teams.' },
]

/** Split-screen frame for the sign-in pages: a photo on the left, the form on the right. */
function AuthSplit({ children }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 6000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="container-page flex justify-center py-8 md:py-14">
      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[1.75rem] border border-[#EAE3DA] bg-[#FBF8F4] shadow-[0_24px_60px_-22px_rgba(19,35,45,0.35)] md:grid-cols-2">
        <aside className="relative hidden min-h-[620px] overflow-hidden bg-dark md:block" aria-label="What SNC does">
          {SLIDES.map((sl, n) => (
            <img key={sl.img} src={sl.img} alt="" loading={n ? 'lazy' : 'eager'}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${n === i ? 'opacity-100' : 'opacity-0'}`} />
          ))}
          {/* darker at the bottom so the words stay readable on any photo */}
          <div className="absolute inset-0 bg-gradient-to-t from-dark/95 via-dark/45 to-dark/10" />
          <div className="relative flex h-full flex-col justify-between p-10 text-white">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white shadow">
              <img src="/images/snc-logo-128.webp" alt="Sleek Nexus Creative" width="48" height="48" className="h-12 w-12 scale-[1.7] object-contain" />
            </span>
            <div>
              <h2 className="font-heading text-[2.6rem] font-black leading-[1.05]">{SLIDES[i].title}</h2>
              <p className="mt-4 max-w-xs text-[1rem] leading-relaxed text-white/85">{SLIDES[i].text}</p>
              <div className="mt-8 flex items-center gap-2">
                {SLIDES.map((sl, n) => (
                  <button key={sl.img} type="button" onClick={() => setI(n)} aria-label={`Show slide ${n + 1}`} aria-current={n === i}
                    className={`h-1.5 rounded-full transition-all ${n === i ? 'w-8 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`} />
                ))}
              </div>
            </div>
          </div>
        </aside>
        <div className="flex flex-col justify-center px-5 py-9 sm:px-9 md:px-12 md:py-12">
          <span className="mx-auto mb-6 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white md:hidden">
            <img src="/images/snc-logo-128.webp" alt="Sleek Nexus Creative" width="48" height="48" className="h-12 w-12 scale-[1.7] object-contain" />
          </span>
          <div className="w-full max-w-sm md:mx-auto">{children}</div>
        </div>
      </div>
    </div>
  )
}

/** After registering: the account works only once the email link is clicked. */
function CheckEmail({ email, fresh, onBack }) {
  // Just registered: an email is on its way, so resending waits a minute.
  const [wait, setWait] = useState(LIVE && fresh ? 60 : 0)
  const [msg, setMsg] = useState({ tone: '', text: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (wait <= 0) return undefined
    const t = setTimeout(() => setWait((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  async function resend() {
    setBusy(true); setMsg({ tone: '', text: '' })
    try { await resendConfirmation(email); setMsg({ tone: 'ok', text: `Sent again to ${email}.` }); setWait(60) }
    catch (e) { setMsg({ tone: 'error', text: e.message }) }
    finally { setBusy(false) }
  }
  return (
    <AuthSplit>
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <i className="fas fa-envelope-circle-check text-2xl" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-black uppercase text-dark">Confirm your email</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {fresh ? 'We sent a confirmation link to ' : 'Your account is waiting for you to confirm '}<strong className="break-all text-dark">{email}</strong>.
          Open the email and click the link to activate your account. Until then you cannot log in or apply.
        </p>
        <ul className="mt-5 space-y-1.5 rounded-xl bg-light p-4 text-left text-xs text-muted">
          <li><i className="fas fa-circle-info mr-1.5 text-dark" aria-hidden="true" />The email comes from Sleek Nexus Creative and can take a few minutes.</li>
          <li><i className="fas fa-circle-info mr-1.5 text-dark" aria-hidden="true" />Not there? Check your spam or promotions folder.</li>
          <li><i className="fas fa-circle-info mr-1.5 text-dark" aria-hidden="true" />Wrong email? Go back and register again with the right one.</li>
        </ul>
        {msg.text && <div className="mt-4 text-left"><Notice tone={msg.tone === 'ok' ? 'ok' : undefined}>{msg.text}</Notice></div>}
        {LIVE ? (
          <button type="button" onClick={resend} disabled={busy || wait > 0} className="btn-primary mt-6 w-full disabled:opacity-50">
            {busy ? 'Sending…' : wait > 0 ? `Resend email in ${wait}s` : 'Resend confirmation email'}
          </button>
        ) : (
          // Local preview cannot send email: this button stands in for the link.
          <button type="button" onClick={confirmPreviewEmail} className="btn-primary mt-6 w-full">
            Confirm email (preview only)
          </button>
        )}
        <button type="button" onClick={onBack} className="btn-secondary mt-3 w-full">I've confirmed, log in</button>
      </div>
    </AuthSplit>
  )
}

/** /apply/welcome: what the Apply button opens. Register or log in first. */
export function Welcome() {
  const { user, loading } = useApplicant()
  const [gBusy, setGBusy] = useState(false)
  const [gError, setGError] = useState('')
  if (loading) return <PortalLoading />
  if (user) return <Navigate to="/apply" replace />
  return (
    <AuthSplit>
      <h1 className="text-center font-heading text-3xl font-black text-dark md:text-[2.1rem]">Welcome to SNC Apply</h1>
      <p className="mt-2 text-center text-[0.95rem] leading-relaxed text-muted">
        Businesses and organisations of every kind: tell us about your project and apply for the help you are looking for.
        You need an account, so your application is saved as you go.
      </p>
      <div className="mt-7 space-y-3">
        <Link to="/apply/register" className="group flex w-full items-center justify-center gap-3 rounded-xl bg-primary-dark px-5 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-dark">
          Create an account <i className="fas fa-arrow-right text-sm transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
        <Link to="/apply/login" className="btn-secondary w-full">I already have an account</Link>
      </div>
      <div className="my-5 flex items-center gap-3 text-sm text-muted" role="separator">
        <span className="h-px flex-1 bg-gray-200" /> Or continue with <span className="h-px flex-1 bg-gray-200" />
      </div>
      <GoogleButton busy={gBusy} onClick={async () => {
        setGBusy(true); setGError('')
        try { await signInWithGoogle('/apply') } catch (e) { setGError(e.message); setGBusy(false) }
      }}>Continue with Google</GoogleButton>
      {gError && <div className="mt-3"><Notice>{gError}</Notice></div>}
      <p className="mt-7 text-center text-sm text-muted">
        Not ready yet? <Link to="/apply" className="font-semibold text-primary underline-offset-2 hover:underline">Browse the programs first</Link>
      </p>
    </AuthSplit>
  )
}
