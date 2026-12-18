// Cleaning (manager's portal): the list of rooms to clean. Check-outs add a
// room automatically; finishing one makes it available again. Guests'
// cleaning requests are in Requests & orders. Big buttons for phones.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { day, isoDate, TASK_KINDS } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, QueryState, Select, Tabs, Textarea } from '../ui'

export default function Housekeeping() {
  const { hotel } = useSession()
  const tasks = useQuery(`tasks:${hotel.id}`, () => read.tasks(hotel.id))
  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const [adding, setAdding] = useState(false)
  const [view, setView] = useState('todo')
  const act = useAction((id, v) => write.updateTask(id, v))

  if (tasks.loading) return <Loading />
  const today = isoDate()
  const all = tasks.data ?? []
  const todo = all.filter((t) => (view === 'progress' ? t.status === 'in_progress' : t.status !== 'done'))
  const counts = { todo: all.filter((t) => t.status !== 'done').length, progress: all.filter((t) => t.status === 'in_progress').length }
  const done = all.filter((t) => t.status === 'done')

  return (
    <>
      <PageHead eyebrow="Rooms & upkeep" title="Cleaning" subtitle="Rooms are added here automatically when guests check out. Finishing a clean makes the room available again."
        actions={<Button icon="fa-plus" onClick={() => setAdding(true)}>Add a clean</Button>} />
      <QueryState query={tasks} />
      {act.error && <div className="mb-4"><Notice>{act.error}</Notice></div>}

      <Tabs className="mb-5" label="Cleaning list" value={view} onChange={setView} tabs={[
        { value: 'todo', label: 'To clean', count: counts.todo },
        { value: 'progress', label: 'Being cleaned', count: counts.progress },
        { value: 'done', label: 'Done today', count: done.length },
      ]} />

      {view !== 'done' && (todo.length === 0 ? <Card><Empty icon="fa-spray-can-sparkles" title="All rooms are clean">Rooms appear here when guests check out.</Empty></Card> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {todo.map((t) => (
            <div key={t.id} className={`rounded-2xl border bg-white p-4 shadow-sm ${t.due_date < today ? 'border-red-200' : 'border-gray-200'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-2xl font-black">Room {t.rooms?.number}</p>
                  <p className="text-sm text-gray-600">{TASK_KINDS[t.kind]}</p>
                </div>
                <Badge tone={t.status === 'in_progress' ? 'yellow' : t.due_date < today ? 'red' : 'orange'}>
                  {t.status === 'in_progress' ? 'Cleaning' : t.due_date < today ? `Due ${day(t.due_date)}` : 'To do'}
                </Badge>
              </div>
              {t.notes && <p className="mt-2 text-sm text-gray-700">{t.notes}</p>}
              <div className="mt-4 grid grid-cols-2 gap-2">
                {t.status === 'pending'
                  ? <Button variant="outline" disabled={act.busy} onClick={() => act.run(t.id, { status: 'in_progress' })}>Start</Button>
                  : <span />}
                <Button disabled={act.busy} icon="fa-check" onClick={() => act.run(t.id, { status: 'done' })}>Done</Button>
              </div>
            </div>
          ))}
        </div>
      ))}

      {view === 'done' && (
        <Card padded={false}>
          {done.length === 0 && <Empty icon="fa-spray-can-sparkles" title="Nothing finished yet today" />}
          <ul className="divide-y divide-gray-100 text-sm">
            {done.map((t) => <li key={t.id} className="flex justify-between px-5 py-3 text-gray-600"><span>Room {t.rooms?.number} · {TASK_KINDS[t.kind]}</span><span>{t.completed_at ? `done ${new Date(t.completed_at).toTimeString().slice(0, 5)}` : ''}</span></li>)}
          </ul>
        </Card>
      )}

      {adding && <AddTask hotel={hotel} rooms={rooms.data ?? []} onClose={() => setAdding(false)} />}
    </>
  )
}

function AddTask({ hotel, rooms, onClose }) {
  const act = useAction((f) => write.addTask(hotel.id, { room_id: f.get('room'), kind: f.get('kind'), due_date: f.get('due'), notes: f.get('notes') || null }))
  return (
    <Modal title="Add a cleaning task" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Room"><Select name="room" options={rooms.map((r) => ({ value: r.id, label: `Room ${r.number}` }))} /></Field>
        <Field label="Task"><Select name="kind" options={TASK_KINDS} defaultValue="stayover_clean" /></Field>
        <Field label="Due"><Input name="due" type="date" defaultValue={isoDate()} /></Field>
        <Field label="Notes"><Textarea name="notes" /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Add</Button>
      </Form>
    </Modal>
  )
}
