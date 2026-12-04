// Rooms: live status board for everyone; room types, rooms and the printable
// in-room QR codes for owners and managers.
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useSession } from '../lib/session'
import { PLANS } from '../lib/plans'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { usd, ROOM_STATUS } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, QueryState, Select, Tabs, Textarea } from '../ui'

export default function Rooms() {
  const { hotel, can } = useSession()
  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const types = useQuery(`room-types:${hotel.id}`, () => read.roomTypes(hotel.id))
  const [modal, setModal] = useState(null)
  const [filter, setFilter] = useState('')
  const setStatus = useAction((id, status) => write.setRoomStatus(id, status))
  const admin = can('owner', 'manager')

  if (rooms.loading) return <Loading />
  const limit = PLANS[hotel.plan]?.rooms
  const atLimit = Boolean(limit && (rooms.data?.length ?? 0) >= limit)
  const list = (rooms.data ?? []).filter((r) => !filter || r.status === filter)

  return (
    <>
      <PageHead eyebrow="Operations" title="Rooms" subtitle={admin ? 'Every room and its status right now. Tap a room to change it.' : 'Every room and its status right now. Your manager sets room status.'} actions={admin && <>
        <Button variant="outline" icon="fa-qrcode" onClick={() => setModal({ kind: 'qr' })} disabled={!rooms.data?.length}>Print QR codes</Button>
        <Button variant="outline" icon="fa-layer-group" onClick={() => setModal({ kind: 'type' })}>Add room type</Button>
        <Button icon="fa-plus" onClick={() => setModal({ kind: 'room' })} disabled={!types.data?.length || atLimit}>Add room</Button>
      </>} />
      <QueryState query={rooms} />
      {setStatus.error && <div className="mb-4"><Notice>{setStatus.error}</Notice></div>}
      {admin && atLimit && (
        <div className="mb-4"><Notice tone="yellow">Your plan includes up to {limit} rooms, and all of them are set up.</Notice></div>
      )}

      <Tabs className="mb-5" label="Room status" value={filter} onChange={setFilter} tabs={[
        { value: '', label: 'All rooms', count: rooms.data?.length ?? 0 },
        ...Object.entries(ROOM_STATUS).map(([k, v]) => ({ value: k, label: v.label, count: (rooms.data ?? []).filter((r) => r.status === k).length })),
      ]} />

      {!rooms.data?.length ? (
        <Card><Empty icon="fa-door-open" title="No rooms yet">{admin ? 'Start by adding a room type (e.g. Standard, $60/night), then add your rooms.' : 'A manager needs to add the rooms.'}</Empty></Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((r) => (
            <button key={r.id} type="button" onClick={() => admin && setModal({ kind: 'status', room: r })} disabled={!admin}
              className="rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between">
                <span className="font-heading text-2xl font-black">{r.number}</span>
                {r.floor && <span className="text-xs text-gray-500">Floor {r.floor}</span>}
              </div>
              <p className="truncate text-xs text-gray-600">{r.room_types?.name} · {usd(r.room_types?.base_rate_usd)}</p>
              <div className="mt-3"><Badge tone={ROOM_STATUS[r.status].tone}>{ROOM_STATUS[r.status].label}</Badge></div>
            </button>
          ))}
        </div>
      )}

      {admin && types.data?.length > 0 && (
        <Card title="Room types and rates" className="mt-8" padded={false}>
          <ul className="divide-y divide-gray-100">
            {types.data.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span><span className="font-semibold">{t.name}</span><span className="block text-xs text-gray-500">Sleeps {t.capacity}{t.description ? ` · ${t.description}` : ''}</span></span>
                <span className="flex items-center gap-3"><span className="font-semibold">{usd(t.base_rate_usd)}/night</span>
                  <Button size="sm" variant="ghost" icon="fa-pen" onClick={() => setModal({ kind: 'type', type: t })}><span className="sr-only">Edit {t.name}</span></Button></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {modal?.kind === 'status' && (
        <Modal title={`Room ${modal.room.number}`} onClose={() => setModal(null)}>
          <p className="mb-3 text-sm text-gray-600">Set the room's status:</p>
          <div className="grid gap-2">
            {Object.entries(ROOM_STATUS).map(([k, v]) => (
              <button key={k} type="button" disabled={setStatus.busy}
                onClick={async () => { if ((await setStatus.run(modal.room.id, k)).ok) setModal(null) }}
                className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left font-semibold ${modal.room.status === k ? 'border-primary bg-primary/10' : 'border-gray-200 hover:border-gray-300'}`}>
                {v.label}{modal.room.status === k && <i className="fas fa-check text-primary" aria-hidden="true" />}
              </button>
            ))}
          </div>
          {admin && <Button variant="ghost" icon="fa-pen" className="mt-4" onClick={() => setModal({ kind: 'room', room: modal.room })}>Edit room details</Button>}
        </Modal>
      )}
      {modal?.kind === 'type' && <TypeModal hotel={hotel} type={modal.type} onClose={() => setModal(null)} />}
      {modal?.kind === 'room' && <RoomModal hotel={hotel} room={modal.room} types={types.data ?? []} onClose={() => setModal(null)} />}
      {modal?.kind === 'qr' && <QrSheet hotel={hotel} rooms={rooms.data ?? []} onClose={() => setModal(null)} />}
    </>
  )
}

function TypeModal({ hotel, type, onClose }) {
  const act = useAction(async (f) => {
    const v = { name: f.get('name'), base_rate_usd: Number(f.get('rate')), capacity: Number(f.get('capacity')), description: f.get('description') || null }
    const photo = f.get('photo')
    if (photo && photo.size) v.photo_url = await write.uploadHotelPhoto(hotel.id, photo)
    return type ? write.updateRoomType(type.id, v) : write.addRoomType(hotel.id, v)
  })
  return (
    <Modal title={type ? 'Edit room type' : 'Add room type'} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Name"><Input name="name" defaultValue={type?.name} required placeholder="Standard, Deluxe, Suite…" /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Rate per night (USD)"><Input name="rate" type="number" min="0" step="0.01" defaultValue={type?.base_rate_usd} required /></Field>
          <Field label="Sleeps"><Input name="capacity" type="number" min="1" defaultValue={type?.capacity ?? 2} required /></Field>
        </div>
        <Field label="Description"><Textarea name="description" defaultValue={type?.description ?? ''} placeholder="Double bed, AC, en-suite" /></Field>
        <Field label="Photo of this room type" hint="Shown with its rate on your SNCInn page.">
          <div className="flex items-center gap-3">
            {type?.photo_url && <img src={type.photo_url} alt="" className="h-14 w-20 rounded-lg object-cover" />}
            <input name="photo" type="file" accept="image/*" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:font-semibold" />
          </div>
        </Field>
        <Button type="submit" className="w-full" disabled={act.busy}>{act.busy ? 'Saving…' : 'Save'}</Button>
      </Form>
    </Modal>
  )
}

function RoomModal({ hotel, room, types, onClose }) {
  const act = useAction((f) => {
    const v = { number: String(f.get('number')).trim(), room_type_id: f.get('type'), floor: f.get('floor') || null, notes: f.get('notes') || null }
    return room ? write.updateRoom(room.id, v) : write.addRoom(hotel.id, v)
  })
  return (
    <Modal title={room ? `Edit room ${room.number}` : 'Add room'} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Room number"><Input name="number" defaultValue={room?.number} required /></Field>
          <Field label="Floor"><Input name="floor" defaultValue={room?.floor ?? ''} /></Field>
        </div>
        <Field label="Room type"><Select name="type" defaultValue={room?.room_type_id ?? types[0]?.id} options={types.map((t) => ({ value: t.id, label: `${t.name} · ${usd(t.base_rate_usd)}` }))} /></Field>
        <Field label="Notes"><Textarea name="notes" defaultValue={room?.notes ?? ''} /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Save</Button>
      </Form>
    </Modal>
  )
}

// A printable sheet: one card per room with its QR code. Guests scan it to
// reach /sncinn/r/<code> and send a request.
function QrSheet({ hotel, rooms, onClose }) {
  const [codes, setCodes] = useState({})
  useEffect(() => {
    Promise.all(rooms.map(async (r) => [r.id, await QRCode.toDataURL(`${window.location.origin}/sncinn/r/${r.qr_token}`, { margin: 1, width: 360 })]))
      .then((pairs) => setCodes(Object.fromEntries(pairs)))
  }, [rooms])
  return (
    <Modal title="In-room QR codes" onClose={onClose} wide>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-gray-600">Print, cut out, and place one in each room.</p>
        <Button icon="fa-print" onClick={() => window.print()}>Print</Button>
      </div>
      <div className="qr-sheet grid grid-cols-2 gap-4 sm:grid-cols-3">
        {rooms.map((r) => (
          <div key={r.id} className="break-inside-avoid rounded-xl border-2 border-dashed border-gray-300 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{hotel.name}</p>
            <p className="font-heading text-xl font-black">Room {r.number}</p>
            {codes[r.id] ? <img src={codes[r.id]} alt={`QR code for room ${r.number}`} className="mx-auto my-2 w-full max-w-[160px]" /> : <Loading label="" />}
            <p className="text-xs text-gray-600">Need something? Scan to ask, no app needed.</p>
          </div>
        ))}
      </div>
    </Modal>
  )
}
