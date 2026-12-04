// Sign-in & security: everyone's own page. Two-step sign-in (an authenticator
// app, plus ten printed recovery codes), and signing out on every device.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase, isDemo } from '../lib/client'
import { useSession } from '../lib/session'
import { SECURITY } from '../lib/access'
import { Badge, Button, Card, Notice, PageHead } from '../ui'

export default function Security() {
  const [params] = useSearchParams()
  return (
    <>
      <PageHead title="Sign-in & security" subtitle="Keep your SNCInn account yours, even on a shared front-desk computer." />
      {params.get('recovered') && (
        <div className="mb-6"><Notice tone="yellow">You signed in with a recovery code, so your old authenticator was removed. Set up two-step sign-in again on your new phone below.</Notice></div>
      )}
      <TwoStep />
      <Sessions />
    </>
  )
}

export function TwoStep() {
  const [factor, setFactor] = useState(isDemo ? null : undefined) // verified authenticator, null = none
  const [left, setLeft] = useState(null)
  const [enrolling, setEnrolling] = useState(null) // { id, qr, secret }
  const [codes, setCodes] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    if (isDemo) return
    const { data } = await supabase.auth.mfa.listFactors()
    const f = data?.totp?.find((x) => x.status === 'verified') ?? null
    setFactor(f)
    if (f) { const { data: n } = await supabase.rpc('mfa_recovery_codes_left'); setLeft(n ?? 0) }
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads once from Supabase; state is set after the await
  useEffect(() => { load() }, [])

  const step = (fn) => async (...a) => { setBusy(true); setError(null); try { await fn(...a) } catch (e) { setError(e.message) } finally { setBusy(false) } }

  const start = step(async () => {
    // Clear any half-finished set-up first.
    const { data: list } = await supabase.auth.mfa.listFactors()
    for (const f of (list?.all ?? []).filter((x) => x.status !== 'verified')) await supabase.auth.mfa.unenroll({ factorId: f.id })
    const { data, error: e } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `SNCInn ${new Date().toISOString().slice(0, 10)}` })
    if (e) throw e
    setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
  })

  const confirm = step(async (e) => {
    e.preventDefault()
    const code = String(new FormData(e.currentTarget).get('code') ?? '').replace(/\s/g, '')
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrolling.id, code })
    if (err) throw new Error('That code is not right. Check the time on your phone and try the newest code.')
    await newCodes()
    setEnrolling(null)
    await load()
  })

  const newCodes = async () => {
    const { data, error: err } = await supabase.rpc('mfa_issue_recovery_codes')
    if (err) throw err
    setCodes(data); setSaved(false)
  }

  const turnOff = step(async () => {
    if (!window.confirm('Turn off two-step sign-in? Your password alone will open your account again.')) return
    const { error: err } = await supabase.auth.mfa.unenroll({ factorId: factor.id })
    if (err) throw err
    await supabase.auth.refreshSession()
    setCodes(null)
    await load()
  })

  if (isDemo) {
    return (
      <Card title="Two-step sign-in" className="mb-6">
        <p className="text-sm text-gray-600">In the live app, each person can add a code from an authenticator app on their phone, so a stolen password alone cannot open their account. It also gives them ten recovery codes to print. It isn't available in the demo.</p>
      </Card>
    )
  }

  return (
    <Card title="Two-step sign-in" className="mb-6"
      actions={factor ? <Badge tone="green">On</Badge> : factor === null ? <Badge tone="gray">Off</Badge> : null}>
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      {codes ? (
        <div>
          <p className="text-sm text-gray-700"><strong>Print or write down these recovery codes now.</strong> If you lose your phone, each one lets you sign in once. They will not be shown again.</p>
          <ol className="mt-4 grid grid-cols-1 gap-2 font-mono text-lg font-bold tracking-wider sm:grid-cols-2">
            {codes.map((c) => <li key={c} className="rounded-xl bg-gray-50 px-4 py-2.5 ring-1 ring-gray-200">{c.replace('-', ' - ')}</li>)}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="outline" icon="fa-print" onClick={() => window.print()}>Print</Button>
            <Button variant="outline" icon="fa-copy" onClick={() => navigator.clipboard?.writeText(codes.join('\n'))}>Copy</Button>
            <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I have saved them
            </label>
            <Button disabled={!saved} onClick={() => setCodes(null)}>Done</Button>
          </div>
        </div>
      ) : enrolling ? (
        <form onSubmit={confirm}>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-700">
            <li>Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or similar).</li>
            <li>In the app, add an account and scan this code. Can't scan? Type the key below it.</li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
          <div className="mt-4 flex flex-wrap items-start gap-6">
            <img src={enrolling.qr} alt="QR code for your authenticator app" className="h-44 w-44 rounded-xl bg-white p-2 ring-1 ring-gray-200" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Key</p>
              <p className="break-all font-mono text-sm">{enrolling.secret}</p>
              <label className="mt-4 block text-sm font-semibold" htmlFor="mfa-code">6-digit code</label>
              <input id="mfa-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required
                className="mt-1 h-11 w-40 rounded-xl border border-gray-300 px-3 font-mono text-lg tracking-widest focus:border-primary focus:ring-primary" />
              <div className="mt-3 flex gap-2">
                <Button type="submit" disabled={busy}>Turn on</Button>
                <Button type="button" variant="ghost" disabled={busy} onClick={step(async () => { await supabase.auth.mfa.unenroll({ factorId: enrolling.id }); setEnrolling(null) })}>Cancel</Button>
              </div>
            </div>
          </div>
        </form>
      ) : factor ? (
        <div className="space-y-3 text-sm text-gray-700">
          <p>Signing in needs your password <strong>and</strong> a code from your authenticator app.</p>
          <p>{left ?? '…'} of {SECURITY.recoveryCodes} recovery codes left.{left !== null && left <= 3 ? ' Make new ones soon.' : ''}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon="fa-key" disabled={busy} onClick={step(async () => { if (window.confirm('Make new recovery codes? The old ones will stop working.')) await newCodes() })}>New recovery codes</Button>
            <Button variant="ghost" className="text-red-600" disabled={busy} onClick={turnOff}>Turn off</Button>
          </div>
        </div>
      ) : factor === null ? (
        <div className="space-y-3 text-sm text-gray-700">
          <p>Add a code from an authenticator app on your phone, so a stolen or guessed password alone cannot open your account. Recommended for owners and managers.</p>
          <Button icon="fa-shield-halved" disabled={busy} onClick={start}>Set up two-step sign-in</Button>
        </div>
      ) : <p className="text-sm text-gray-500">Loading…</p>}
    </Card>
  )
}

export function Sessions() {
  const { signOut } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const everywhere = async () => {
    if (!window.confirm('Sign out on every device, this one included? Use this if a phone was lost or someone else knows your password.')) return
    setBusy(true); setError(null)
    const { error: e } = await supabase.rpc('revoke_my_sessions')
    if (e) { setError(e.message); setBusy(false); return }
    await signOut('everywhere')
  }
  return (
    <Card title="Where you're signed in">
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700">
        <li>After {SECURITY.idleMinutes} minutes without activity, SNCInn signs you out (with a warning {SECURITY.idleMinutes - SECURITY.warnMinutes} minutes before).</li>
        <li>Signing out clears this device: nothing is left for the next person at a shared computer.</li>
      </ul>
      <div className="mt-4">
        <Button variant="outline" icon="fa-right-from-bracket" disabled={busy || isDemo} onClick={everywhere}>Sign out on every device</Button>
        {isDemo && <p className="mt-2 text-xs text-gray-500">Not available in the demo.</p>}
      </div>
    </Card>
  )
}
