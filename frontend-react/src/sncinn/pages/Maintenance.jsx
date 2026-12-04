// Maintenance: problems reported and fixed (with cost), plus preventive
// schedules ("service the generator every 30 days") with due reminders.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { day, dateTime, isoDate, usd, addDays } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, QueryState, Select, Textarea } from '../ui'

const PRIORITY = { low: { label: 'Low', tone: 'gray' }, normal: { label: 'Normal', tone: 'blue' }, high: { label: 'High', tone: 'orange' }, urgent: { label: 'Urgent', tone: 'red' } }
const STATUS = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' }

export default function Maintenance() {
  const { hotel, can } = useSession()
  const logs = useQuery(`maint:${hotel.id}`, () => read.maintenance(hotel.id))
  const schedules = useQuery(`sched:${hotel.id}`, () => read.schedules(hotel.id))
  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const [modal, setModal] = useState(null)
  const [showResolved, setShowResolved] = useState(false)
  const act = useAction((fn) => fn())
  const fixer = can('manager')

  if (logs.loading) return <Loading />
  const today = isoDate()
  const list = (logs.data ?? []).filter((l) => showResolved || l.status !== 'resolved')
  const due = (schedules.data ?? []).filter((s) => s.next_due <= addDays(today, 7))

  return (
    <>
      <PageHead title="Maintenance" actions={<>
        {can('owner', 'manager') && <Button variant="outline" icon="fa-calendar-plus" onClick={() => setModal({ kind: 'schedule' })}>Add schedule</Button>}
        <Button icon="fa-plus" onClick={() => setModal({ kind: 'log' })}>Report a problem</Button>
      </>} />
      <QueryState query={logs} />
      {act.error && <div className="mb-4"><Notice>{act.error}</Notice></div>}

      {due.length > 0 && (
        <div className="mb-6">
          <Notice tone="yellow">
            <p className="font-semibold"><i className="fas fa-clock mr-2" aria-hidden="true" />Preventive maintenance due this week</p>
            <ul className="mt-2 space-y-1">
              {due.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{s.title}{s.rooms?.number ? ` (room ${s.rooms.number})` : ''}: {s.next_due < today ? <strong>overdue since {day(s.next_due)}</strong> : `due ${day(s.next_due)}`}</span>
                  {fixer && <Button size="sm" variant="outline" disabled={act.busy} onClick={() => act.run(() => write.completeSchedule(s.id))}>Mark done</Button>}
                </li>
              ))}
            </ul>
          </Notice>
        </div>
      )}

      <Card title="Problems" padded={false} actions={
        <label className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="rounded text-primary focus:ring-primary" />Show resolved</label>
      }>
        {list.length === 0 ? <Empty icon="fa-screwdriver-wrench" title="No open problems" /> : (
          <ul className="divide-y divide-gray-100">
            {list.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{l.title}{l.rooms?.number && <span className="font-normal text-gray-500"> · Room {l.rooms.number}</span>}</p>
                  {l.description && <p className="text-sm text-gray-700">{l.description}</p>}
                  <p className="text-xs text-gray-500">Reported {dateTime(l.created_at)}{l.resolved_at && ` · fixed ${dateTime(l.resolved_at)}`}{l.cost_usd != null && ` · cost ${usd(l.cost_usd)}`}</p>
                </div>
                <Badge tone={PRIORITY[l.priority].tone}>{PRIORITY[l.priority].label}</Badge>
                <Badge tone={l.status === 'resolved' ? 'green' : l.status === 'in_progress' ? 'yellow' : 'gray'}>{STATUS[l.status]}</Badge>
                {fixer && l.status !== 'resolved' && (
                  <div className="flex gap-2">
                    {l.status === 'open' && <Button size="sm" variant="outline" disabled={act.busy} onClick={() => act.run(() => write.updateMaintenance(l.id, { status: 'in_progress' }))}>Start</Button>}
                    <Button size="sm" icon="fa-check" onClick={() => setModal({ kind: 'resolve', log: l })}>Fixed</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {(schedules.data ?? []).length > 0 && (
        <Card title="Preventive schedules" className="mt-6" padded={false}>
          <ul className="divide-y divide-gray-100 text-sm">
            {schedules.data.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span><span className="font-semibold">{s.title}</span>{s.rooms?.number && ` · room ${s.rooms.number}`}<span className="block text-xs text-gray-500">Every {s.every_days} days · last done {day(s.last_done)}</span></span>
                <span className="flex items-center gap-2">
                  <Badge tone={s.next_due < today ? 'red' : s.next_due <= addDays(today, 7) ? 'orange' : 'gray'}>Next {day(s.next_due)}</Badge>
                  {can('owner', 'manager') && <Button size="sm" variant="ghost" icon="fa-trash-can" onClick={() => window.confirm(`Remove "${s.title}"?`) && act.run(() => write.deleteSchedule(s.id))}><span className="sr-only">Remove</span></Button>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {modal?.kind === 'log' && <LogModal hotel={hotel} rooms={rooms.data ?? []} onClose={() => setModal(null)} />}
      {modal?.kind === 'resolve' && <ResolveModal log={modal.log} onClose={() => setModal(null)} />}
      {modal?.kind === 'schedule' && <ScheduleModal hotel={hotel} rooms={rooms.data ?? []} onClose={() => setModal(null)} />}
    </>
  )
}

const roomOptions = (rooms) => [{ value: '', label: 'Not a room (common area, generator…)' }, ...rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))]

function LogModal({ hotel, rooms, onClose }) {
  const act = useAction((f) => write.addMaintenance(hotel.id, { title: f.get('title'), description: f.get('description') || null, room_id: f.get('room') || null, priority: f.get('priority') }))
  return (
    <Modal title="Report a problem" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="What is wrong?"><Input name="title" required placeholder="AC not cooling, leaking tap…" /></Field>
        <Field label="Where"><Select name="room" options={roomOptions(rooms)} /></Field>
        <Field label="Priority"><Select name="priority" options={Object.fromEntries(Object.entries(PRIORITY).map(([k, v]) => [k, v.label]))} defaultValue="normal" /></Field>
        <Field label="Details"><Textarea name="description" /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Report</Button>
      </Form>
    </Modal>
  )
}

function ResolveModal({ log, onClose }) {
  const act = useAction((f) => write.updateMaintenance(log.id, { status: 'resolved', cost_usd: f.get('cost') === '' ? null : Number(f.get('cost')), description: f.get('description') || log.description }))
  return (
    <Modal title={`Fixed: ${log.title}`} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Cost (USD)" hint="Parts and labour, if any"><Input name="cost" type="number" min="0" step="0.01" /></Field>
        <Field label="What was done"><Textarea name="description" defaultValue={log.description ?? ''} /></Field>
        <Button type="submit" className="w-full" disabled={act.busy} icon="fa-check">Mark resolved</Button>
      </Form>
    </Modal>
  )
}

function ScheduleModal({ hotel, rooms, onClose }) {
  const act = useAction((f) => write.addSchedule(hotel.id, { title: f.get('title'), room_id: f.get('room') || null, every_days: Number(f.get('every')), next_due: f.get('next') }))
  return (
    <Modal title="Preventive maintenance" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Task"><Input name="title" required placeholder="Service the generator" /></Field>
        <Field label="Where"><Select name="room" options={roomOptions(rooms)} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Every (days)"><Input name="every" type="number" min="1" defaultValue="30" required /></Field>
          <Field label="First due"><Input name="next" type="date" defaultValue={addDays(isoDate(), 7)} required /></Field>
        </div>
        <Button type="submit" className="w-full" disabled={act.busy}>Add schedule</Button>
      </Form>
    </Modal>
  )
}
