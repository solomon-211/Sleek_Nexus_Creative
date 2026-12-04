// After signing up: register a hotel (you become its owner), or join a hotel's
// staff with the code a manager gave you. Pending join requests wait here.
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../lib/session'
import { write } from '../lib/api'
import { Loading } from '../ui'
import AuthFrame, { GlassField } from './AuthFrame'

export default function Setup() {
  const { user, memberships, membership, pending, refreshMemberships, setHotelId, signOut, home } = useSession()
  const navigate = useNavigate()
  // ?as=owner opens "Register my hotel", ?as=staff opens "Join my hotel's staff".
  const [params] = useSearchParams()
  const [mode, setMode] = useState(() => ({ owner: 'create', staff: 'join' })[params.get('as')] ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (user === undefined || (user && memberships === null)) return <Loading />
  if (!user) return <Navigate to="/sncinn/login" replace />
  if (membership && !mode) return <Navigate to={home} replace />

  async function run(e, fn) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    try {
      const hotelId = await fn(f)
      await refreshMemberships()
      if (hotelId) setHotelId(hotelId)
      // A new hotel's owner goes to the owner's portal; a new staff member waits here.
      navigate(mode === 'create' ? '/sncinn/owner' : '/sncinn/setup')
      setMode(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const copy = mode === 'create'
    ? { eyebrow: 'CREATE YOUR WORKSPACE', title: 'Register your hotel', intro: 'You will be its owner. Add rooms, rates and staff next.' }
    : mode === 'join'
      ? { eyebrow: 'JOIN YOUR TEAM', title: "Join your hotel's staff", intro: "Enter the staff code from your manager's Staff page." }
      : { eyebrow: 'ONE LAST STEP', title: 'Set up SNCInn', intro: `Signed in as ${user.email}` }

  const back = <p><button type="button" onClick={() => { setMode(null); setError(null) }}>← Back</button></p>

  return (
    <AuthFrame {...copy} wide={Boolean(mode)} footer={mode ? back : <p><button type="button" onClick={() => signOut()}>Sign out</button></p>}>
      {!mode && (
        <div className="w-full">
          {pending.length > 0 && (
            <div className="ap-notice success" role="status">
              <strong>Waiting for approval.</strong> You asked to join {pending.map((p) => p.hotels?.name ?? 'a hotel').join(', ')}.
              A manager there needs to give you a role. <button type="button" className="ap-text-btn" onClick={refreshMemberships}>Check again</button>
            </div>
          )}
          <button type="button" onClick={() => setMode('create')} className="ap-choice">
            <span className="ap-choice-icon"><i className="fas fa-hotel" aria-hidden="true" /></span>
            <span><strong>Register my hotel</strong><span className="ap-choice-sub">I own or manage a property and want to set it up.</span></span>
          </button>
          <button type="button" onClick={() => setMode('join')} className="ap-choice">
            <span className="ap-choice-icon"><i className="fas fa-id-badge" aria-hidden="true" /></span>
            <span><strong>Join my hotel's staff</strong><span className="ap-choice-sub">I have a staff code from my manager.</span></span>
          </button>
          <Link to="/sncinn/stay" className="ap-choice">
            <span className="ap-choice-icon"><i className="fas fa-suitcase-rolling" aria-hidden="true" /></span>
            <span><strong>I'm a guest</strong><span className="ap-choice-sub">Open my guest account: my stay, my bill and the hotel's services.</span></span>
          </Link>
        </div>
      )}

      {mode === 'create' && (
        <form className="ap-form" onSubmit={(e) => run(e, (f) => write.createHotel({ name: f.get('name'), city: f.get('city'), fullName: f.get('fullName'), phone: f.get('phone') }))}>
          {error && <div className="ap-notice error" role="alert">{error}</div>}
          <div className="ap-group">
            <GlassField name="name" label="Hotel name" required minLength={2} autoComplete="organization" />
            <GlassField name="city" label="City" required minLength={2} autoComplete="address-level2" />
            <GlassField name="fullName" label="Your full name" required minLength={2} autoComplete="name" />
            <GlassField name="phone" label="Phone (optional)" type="tel" autoComplete="tel" />
          </div>
          <button type="submit" className="ap-submit" disabled={busy}>
            {busy ? <><span className="ap-spinner" aria-hidden="true" /> Please wait…</> : 'Create workspace'}
          </button>
        </form>
      )}

      {mode === 'join' && (
        <form className="ap-form" onSubmit={(e) => run(e, async (f) => { await write.joinHotel({ code: f.get('code'), fullName: f.get('fullName'), phone: f.get('phone') }); return null })}>
          {error && <div className="ap-notice error" role="alert">{error}</div>}
          <div className="ap-group">
            <GlassField name="code" label="Staff code (8 letters and numbers)" required autoCapitalize="characters" autoComplete="off" />
            <GlassField name="fullName" label="Your full name" required minLength={2} autoComplete="name" />
            <GlassField name="phone" label="Phone (optional)" type="tel" autoComplete="tel" />
          </div>
          <button type="submit" className="ap-submit" disabled={busy}>
            {busy ? <><span className="ap-spinner" aria-hidden="true" /> Please wait…</> : 'Send join request'}
          </button>
        </form>
      )}
    </AuthFrame>
  )
}
