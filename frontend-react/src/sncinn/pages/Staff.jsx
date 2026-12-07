// Your manager (the owner's portal): invite the manager with the hotel's
// code, approve them, switch their access off and on, sign them out of every
// device, see when they last signed in. SNCInn has three kinds of account:
// the owner, the manager, and guests (who have their own accounts and never
// appear here).
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { day, ago } from '../lib/format'
import { menuFor } from '../lib/access'
import { Badge, Button, Card, Empty, Loading, Notice, PageHead, QueryState, Select } from '../ui'

// What each account does (the screens come from lib/access.js).
const EXTRA = {
  owner: 'Tracks the hotel: money in, occupancy, bookings, guest requests, rates and services.',
  manager: 'Runs the hotel and does everything in it, and replies to guests.',
}

export default function Staff() {
  const { hotel, user, role, refreshMemberships, access, roleName, has } = useSession()
  const q = useQuery(`members:${hotel.id}`, () => read.members(hotel.id))
  const secret = useQuery(`join:${hotel.id}`, () => read.joinCode(hotel.id))
  const signIns = useQuery(`signins:${hotel.id}`, () => read.signIns(hotel.id))
  const [code, setCode] = useState(null)
  const act = useAction((fn) => fn())
  const rotate = useAction(async () => { const c = await write.rotateJoinCode(hotel.id); setCode(c); await refreshMemberships() })

  if (q.loading) return <Loading />
  const all = q.data ?? []
  const pending = all.filter((m) => !m.role)
  const active = all.filter((m) => m.role)
  // An owner approves people as managers (owners are made by Sleek Nexus Creative).
  const roleOptions = [{ value: 'manager', label: roleName('manager') }]
  const joinCode = code ?? secret.data?.join_code ?? '········'
  const lastIn = Object.fromEntries((signIns.data ?? []).map((r) => [r.user_id, r.last_login_at]))

  return (
    <>
      <PageHead eyebrow="Account" title="Your manager" subtitle="Your manager signs up on their own phone, then joins with your hotel's code. You approve them here." />
      <QueryState query={q} />
      {(act.error || rotate.error) && <div className="mb-4"><Notice>{act.error || rotate.error}</Notice></div>}

      <Card title="Invite your manager" className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-600 break-all sm:break-normal">Ask them to open <strong>{window.location.host}/sncinn/manager/login</strong>, create an account, and enter:</p>
            <p className="mt-3 inline-block rounded-xl bg-dark px-5 py-3 font-mono text-2xl font-bold tracking-[0.3em] text-white">{joinCode}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" icon="fa-copy" onClick={() => navigator.clipboard?.writeText(joinCode)}>Copy</Button>
            <Button variant="outline" icon="fa-rotate" disabled={rotate.busy} onClick={() => window.confirm('Make a new code? The old one will stop working.') && rotate.run()}>New code</Button>
          </div>
        </div>
      </Card>

      {pending.length > 0 && (
        <Card title={`Waiting for approval (${pending.length})`} className="mb-6" padded={false}>
          <ul className="divide-y divide-gray-100">
            {pending.map((m) => <MemberRow key={m.user_id} m={m} hotel={hotel} act={act} roleOptions={roleOptions} roleName={roleName} pending />)}
          </ul>
        </Card>
      )}

      <Card title={`Accounts (${active.length})`} padded={false}>
        {active.length === 0 ? <Empty title="No manager yet" /> : (
          <ul className="divide-y divide-gray-100">
            {active.map((m) => <MemberRow key={m.user_id} m={m} hotel={hotel} act={act} roleOptions={roleOptions} roleName={roleName} self={m.user_id === user.id} canTouch={role === 'owner' || m.role !== 'owner'} lastIn={signIns.data ? lastIn[m.user_id] ?? null : undefined} />)}
          </ul>
        )}
      </Card>

      {/* Built from the same declaration as the menu, so it cannot go stale. */}
      <Card title="What each role can do" className="mt-6">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {access.roles.map((k) => (
            <div key={k}>
              <dt className="font-semibold">{roleName(k)}</dt>
              <dd className="text-gray-600">{menuFor(k).filter((p) => has(p.feature)).map((p) => (k === 'owner' || k === 'manager' ? p.label : p.staffLabel ?? p.label)).join(' · ')}{EXTRA[k] ? `. ${EXTRA[k]}` : ''}</dd>
            </div>
          ))}
          <div><dt className="font-semibold">Tenants</dt><dd className="text-gray-600">No account needed: the QR code in their room shows their stay and bill, and sends requests.</dd></div>
        </dl>
      </Card>
    </>
  )
}

function MemberRow({ m, hotel, act, roleOptions, roleName, pending, self, canTouch = true, lastIn }) {
  const off = m.active === false
  const [chosen, setChosen] = useState(m.role ?? roleOptions[roleOptions.length - 1]?.value)
  return (
    <li className="flex flex-wrap items-center gap-4 px-5 py-4">
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 font-semibold">{(m.full_name || '?').slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{m.full_name || 'No name'}{self && <span className="font-normal text-gray-500"> (you)</span>} {off && <Badge tone="red">Access switched off</Badge>}</p>
        <p className="text-xs text-gray-500">{m.phone ?? ''}{m.phone ? ' · ' : ''}{pending ? 'asked' : 'joined'} {day(m.created_at.slice(0, 10))}
          {!pending && lastIn !== undefined && <> · {lastIn ? `last signed in ${ago(lastIn)}` : 'never signed in'}</>}</p>
      </div>
      {pending ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40"><Select value={chosen} onChange={(e) => setChosen(e.target.value)} options={roleOptions} aria-label="Role" /></div>
          <Button size="sm" disabled={act.busy} onClick={() => act.run(() => write.setMemberRole(hotel.id, m.user_id, chosen))}>Approve</Button>
          <Button size="sm" variant="ghost" disabled={act.busy} onClick={() => act.run(() => write.removeMember(hotel.id, m.user_id))}>Decline</Button>
        </div>
      ) : self || !canTouch ? (
        <Badge tone={m.role === 'owner' ? 'orange' : 'blue'}>{roleName(m.role)}</Badge>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40"><Select value={m.role} onChange={(e) => act.run(() => write.setMemberRole(hotel.id, m.user_id, e.target.value))} options={roleOptions} aria-label={`Role for ${m.full_name}`} /></div>
          <Button size="sm" variant="ghost" icon={off ? 'fa-toggle-off' : 'fa-toggle-on'} disabled={act.busy} title={off ? 'Switch access back on' : 'Switch access off'}
            onClick={() => (off || window.confirm(`Switch off ${m.full_name}'s access? They are locked out at once, on every device, until you switch it back on.`))
              && act.run(() => write.setMemberActive(hotel.id, m.user_id, off))}>{off ? 'Switch on' : 'Switch off'}</Button>
          <Button size="sm" variant="ghost" icon="fa-right-from-bracket" disabled={act.busy} title="Sign out of every device"
            onClick={() => window.confirm(`Sign ${m.full_name} out of every device? They can sign in again with their password.`) && act.run(() => write.signOutStaff(hotel.id, m.user_id))}><span className="sr-only">Sign out of every device</span></Button>
          <Button size="sm" variant="ghost" icon="fa-user-minus" disabled={act.busy}
            onClick={() => window.confirm(`Remove ${m.full_name} from ${hotel.name}?`) && act.run(() => write.removeMember(hotel.id, m.user_id))}><span className="sr-only">Remove</span></Button>
        </div>
      )}
    </li>
  )
}
