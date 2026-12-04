// Requests & replies: what guests send (from their account, the in-room QR
// code, or logged at the desk) and the hotel's answer. The manager and the
// owner can both reply; the guest sees the reply in their own account. New
// ones arrive live; anything left open too long is flagged as overdue.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { canRead } from '../lib/access'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { ago, dateTime, REQUEST_KINDS, URGENCY } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Loading, Modal, Notice, PageHead, QueryState, Select, Tabs, Textarea } from '../ui'

export default function Requests() {
  const { hotel, role } = useSession()
  const owner = role === 'owner'
  const q = useQuery(`requests:${hotel.id}`, () => read.requests(hotel.id))
  const services = useQuery(`services:${hotel.id}`, () => read.services(hotel.id))
  const [replying, setReplying] = useState(null)
  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const [adding, setAdding] = useState(false)
  const [view, setView] = useState('open')
  const act = useAction((id, status) => write.setRequestStatus(id, status))

  if (q.loading) return <Loading />
  const roomNo = (id) => (rooms.data ?? []).find((r) => r.id === id)?.number ?? '?'
  const all = q.data ?? []
  const URGENT_FIRST = { urgent: 0, normal: 1, low: 2 }
  const open = all.filter((r) => r.status !== 'done').sort((a, b) =>
    Number(b.escalated) - Number(a.escalated) || URGENT_FIRST[a.urgency ?? 'normal'] - URGENT_FIRST[b.urgency ?? 'normal'] || a.created_at.localeCompare(b.created_at))
  const what = (r) => { const s = (services.data ?? []).find((x) => x.id === r.service_id); return s ? `${s.name} × ${r.quantity ?? 1}` : REQUEST_KINDS[r.kind]?.label }
  const FROM = { guest_qr: 'from the room QR code', tenant_app: "from the guest's account", staff: 'logged at the desk' }
  const done = all.filter((r) => r.status === 'done')

  return (
    <>
      <PageHead eyebrow={owner ? 'Guests' : 'Guest services'} title="Requests & orders"
        subtitle="What guests send from their account or the QR code in their room. Reply, and the guest sees your answer in their account."
        actions={!owner && <Button icon="fa-plus" onClick={() => setAdding(true)}>Log a request</Button>} />
      <QueryState query={q} />
      {act.error && <div className="mb-4"><Notice>{act.error}</Notice></div>}

      <Tabs className="mb-4" label="Requests" value={view} onChange={setView} tabs={[
        { value: 'open', label: 'Open', count: open.length },
        { value: 'orders', label: 'Orders', count: open.filter((r) => r.service_id).length },
        { value: 'overdue', label: 'Overdue', count: open.filter((r) => r.escalated).length },
        { value: 'done', label: 'Finished today', count: done.length },
      ]} />

      {view !== 'done' && <Card padded={false}>
        {open.length === 0 ? <Empty icon="fa-bell" title="Nothing waiting">New guest requests will pop up here.</Empty> : (
          <ul className="divide-y divide-gray-100">
            {open.filter((r) => view === 'open' || (view === 'orders' ? r.service_id : r.escalated)).map((r) => (
              <li key={r.id} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${r.escalated ? 'bg-red-50/60' : ''}`}>
                <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full ${r.escalated ? 'bg-red-100 text-red-600' : 'bg-primary/15 text-primary'}`}>
                  <i className={`fas ${REQUEST_KINDS[r.kind]?.icon}`} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Room {roomNo(r.room_id)} · {what(r)}</p>
                  {r.note && <p className="text-sm text-gray-700">"{r.note}"</p>}
                  <p className="text-xs text-gray-500">{ago(r.created_at)} · {FROM[r.source] ?? ''}</p>
                  {r.response && <p className="mt-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900"><i className="fas fa-reply mr-1.5 text-xs" aria-hidden="true" />{r.response}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(r.urgency ?? 'normal') !== 'normal' && <Badge tone={URGENCY[r.urgency].tone}>{URGENCY[r.urgency].label}</Badge>}
                  {r.escalated && <Badge tone="red">Overdue</Badge>}
                  <Button size="sm" variant="outline" icon="fa-reply" onClick={() => setReplying(r)}>{r.response ? 'Edit reply' : 'Reply'}</Button>
                  {/* The manager does the work; the owner follows it and can reply. */}
                  {owner
                    ? <Badge tone={r.status === 'open' ? 'orange' : 'blue'}>{r.status === 'open' ? 'New' : 'On it'}</Badge>
                    : <>
                        {r.status === 'open'
                          ? <Button size="sm" variant="outline" disabled={act.busy} onClick={() => act.run(r.id, 'acknowledged')}>I'm on it</Button>
                          : <Badge tone="blue">On it</Badge>}
                        <Button size="sm" disabled={act.busy} icon="fa-check" title={r.service_id ? "Delivered: goes on the guest's bill" : undefined} onClick={() => act.run(r.id, 'done')}>{r.service_id ? 'Delivered' : 'Done'}</Button>
                      </>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>}

      {view === 'done' && (
        <Card padded={false}>
          {done.length === 0 && <Empty icon="fa-circle-check" title="Nothing finished yet today" />}
          <ul className="divide-y divide-gray-100 text-sm">
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-gray-600">
                <span>Room {roomNo(r.room_id)} · {what(r)}{r.note ? ` · “${r.note}”` : ''}{r.response ? <span className="block text-xs text-emerald-800">Reply: {r.response}</span> : null}</span>
                <span className="flex items-center gap-3">
                  <span>done {dateTime(r.completed_at)} · took {Math.max(1, Math.round((new Date(r.completed_at) - new Date(r.created_at)) / 60000))} min</span>
                  {!owner && <Button size="sm" variant="outline" icon="fa-rotate-left" disabled={act.busy} onClick={() => act.run(r.id, 'open')}>Reopen</Button>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {adding && <AddRequest hotel={hotel} rooms={rooms.data ?? []} onClose={() => setAdding(false)} />}
      {replying && <Reply request={replying} label={`Room ${roomNo(replying.room_id)} · ${what(replying)}`} onClose={() => setReplying(null)} />}
    </>
  )
}

function AddRequest({ hotel, rooms, onClose }) {
  // Only the kinds of request this role looks after (the database checks too).
  const { role, user } = useSession()
  const kinds = Object.entries(REQUEST_KINDS).filter(([k]) => canRead('service_requests', role, { kind: k, assigned_to: null }, user?.id))
  const act = useAction((f) => write.addRequest(hotel.id, { room_id: f.get('room'), kind: f.get('kind'), urgency: f.get('urgency'), note: f.get('note') || null, source: 'staff' }))
  return (
    <Modal title="Log a guest request" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Room"><Select name="room" required options={rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))} /></Field>
        <Field label="Request"><Select name="kind" options={Object.fromEntries(kinds.map(([k, v]) => [k, v.label]))} /></Field>
        <Field label="How urgent"><Select name="urgency" defaultValue="normal" options={Object.fromEntries(Object.entries(URGENCY).map(([k, v]) => [k, v.label]))} /></Field>
        <Field label="Details"><Textarea name="note" maxLength={500} /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Add request</Button>
      </Form>
    </Modal>
  )
}

// The hotel's answer to a guest. It appears in the guest's account; replying
// to a new request also marks it "on it".
function Reply({ request, label, onClose }) {
  const act = useAction((f) => write.replyRequest(request.id, String(f.get('reply') ?? '')))
  return (
    <Modal title="Reply to the guest" subtitle={label} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        {request.note && <p className="rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-700">Guest: "{request.note}"</p>}
        <Field label="Your reply" hint="The guest sees this in their account."><Textarea name="reply" required maxLength={500} defaultValue={request.response ?? ''} placeholder="e.g. On its way, about 10 minutes." /></Field>
        <Button type="submit" disabled={act.busy} icon="fa-paper-plane">Send reply</Button>
      </Form>
    </Modal>
  )
}
