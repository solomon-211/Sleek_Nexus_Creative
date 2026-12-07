// Create a booking: dates → a free room → the guest (existing or new).
// Free rooms are worked out here for convenience; the database still has the
// final say, so two desks can never book the same room for the same night.
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { isoDate, addDays, nightsBetween, both, SOURCES, ID_TYPES } from '../lib/format'
import { Button, Card, Field, Input, Loading, Notice, PageHead, Select, Tabs, Textarea } from '../ui'

export default function NewBooking() {
  const { hotel, has } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [from, setFrom] = useState(params.get('from') ?? isoDate())
  const [to, setTo] = useState(addDays(params.get('from') ?? isoDate(), 1))
  const [roomId, setRoomId] = useState(params.get('room') ?? '')
  const [rate, setRate] = useState('')
  // ?guest=<id>&name=<name>: booking again for a returning guest (from their guest page).
  const [guestMode, setGuestMode] = useState(params.get('guest') ? 'existing' : 'new')
  const [guestSearch, setGuestSearch] = useState(params.get('name') ?? '')
  const [guestId, setGuestId] = useState(params.get('guest') ?? '')
  const [queuedNote, setQueuedNote] = useState(false)

  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const busy = useQuery(from < to ? `avail:${hotel.id}:${from}:${to}` : null, () => read.bookingsBetween(hotel.id, from, to))
  const guests = useQuery(guestMode === 'existing' ? `guest-search:${hotel.id}:${guestSearch}` : null, () => read.guests(hotel.id, guestSearch))

  const nights = from < to ? nightsBetween(from, to) : 0
  const free = useMemo(() => {
    const taken = new Set((busy.data ?? []).filter((b) => b.status !== 'checked_out').map((b) => b.room_id))
    return (rooms.data ?? []).filter((r) => r.status !== 'out_of_service' && !taken.has(r.id))
  }, [rooms.data, busy.data])
  const room = (rooms.data ?? []).find((r) => r.id === roomId)
  const nightly = rate === '' ? Number(room?.room_types?.base_rate_usd ?? 0) : Number(rate)
  const roomIsFree = free.some((r) => r.id === roomId)

  const save = useAction(async (form) => {
    if (!nights) throw new Error('Check-out must be after check-in.')
    if (!roomId) throw new Error('Choose a room.')
    let gid = guestId
    if (guestMode === 'new') {
      const name = String(form.get('full_name') ?? '').trim()
      if (!name) throw new Error('Enter the guest\'s name.')
      gid = await write.addGuest(hotel.id, {
        full_name: name, phone: form.get('phone') || null, email: form.get('email') || null,
        nationality: form.get('nationality') || null, id_type: form.get('id_type') || null, id_number: form.get('id_number') || null,
      })
    }
    if (!gid) throw new Error('Choose the guest.')
    const res = await write.addBooking(hotel.id, {
      room_id: roomId, guest_id: gid, check_in: from, check_out: to, rate_usd: nightly,
      adults: Number(form.get('adults') || 1), children: Number(form.get('children') || 0),
      source: form.get('source'), company: form.get('company') || null, notes: form.get('notes') || null,
    })
    return res
  })

  async function submit(e) {
    e.preventDefault()
    const { ok, value } = await save.run(new FormData(e.currentTarget))
    if (!ok) return
    if (value.queued) setQueuedNote(true)
    else navigate(`/sncinn/app/bookings/${value.id}`)
  }

  if (rooms.loading) return <Loading />

  if (queuedNote) {
    return (
      <Card>
        <Notice tone="yellow">
          <p className="font-semibold">Booking saved on this device</p>
          <p className="mt-1">You are offline. The booking will be sent as soon as the connection returns. If the room was taken meanwhile, it will show under "changes that need attention".</p>
        </Notice>
        <div className="mt-4 flex gap-3">
          <Button onClick={() => navigate('/sncinn/app/calendar')}>Back to calendar</Button>
          <Button variant="outline" onClick={() => { setQueuedNote(false); setRoomId('') }}>Another booking</Button>
        </div>
      </Card>
    )
  }

  return (
    <>
      <PageHead title="New booking" subtitle="Dates, room, guest. Takes under a minute." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="1. Dates and room">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Check in"><Input type="date" value={from} min={isoDate()} required onChange={(e) => { setFrom(e.target.value); if (e.target.value >= to) setTo(addDays(e.target.value, 1)) }} /></Field>
              <Field label="Check out" hint={nights ? `${nights} night${nights > 1 ? 's' : ''}` : undefined}><Input type="date" value={to} min={addDays(from, 1)} required onChange={(e) => setTo(e.target.value)} /></Field>
            </div>
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-600">Free rooms for these nights ({free.length})</p>
              {free.length === 0 && <Notice tone="yellow">No rooms are free for all of these nights.</Notice>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {free.map((r) => (
                  <button key={r.id} type="button" onClick={() => { setRoomId(r.id); setRate('') }} aria-pressed={roomId === r.id}
                    className={`rounded-xl border-2 p-3 text-left transition-colors ${roomId === r.id ? 'border-primary bg-primary/10' : 'border-gray-200 hover:border-gray-300'}`}>
                    <span className="block font-heading text-lg font-black">{r.number}</span>
                    <span className="block truncate text-xs text-gray-600">{r.room_types?.name}</span>
                    <span className="block text-xs font-semibold">${Number(r.room_types?.base_rate_usd).toFixed(0)}/night</span>
                    {r.status !== 'available' && <span className="mt-1 block text-[0.7rem] text-orange-600">Now: {r.status.replace(/_/g, ' ')}</span>}
                  </button>
                ))}
              </div>
              {roomId && !roomIsFree && room && <div className="mt-3"><Notice tone="yellow">Room {room.number} is not free for all of these nights.</Notice></div>}
            </div>
          </Card>

          <Card title="2. Guest" actions={
            <Tabs className="w-72 max-w-full" label="Guest" value={guestMode} onChange={setGuestMode} tabs={[
              { value: 'new', label: 'New guest' },
              { value: 'existing', label: 'Returning' },
            ]} />
          }>
            {guestMode === 'new' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" className="sm:col-span-2"><Input name="full_name" required autoComplete="off" /></Field>
                <Field label="Phone"><Input name="phone" type="tel" placeholder="+211…" /></Field>
                <Field label="Email"><Input name="email" type="email" /></Field>
                <Field label="Nationality"><Input name="nationality" placeholder="South Sudanese" /></Field>
                <Field label="ID type"><Select name="id_type" options={ID_TYPES} placeholder="—" /></Field>
                <Field label="ID number" className="sm:col-span-2" hint="You can add a photo of the ID at check-in."><Input name="id_number" /></Field>
              </div>
            ) : (
              <div className="space-y-3">
                <Input type="search" placeholder="Name, phone or ID number…" value={guestSearch} onChange={(e) => setGuestSearch(e.target.value)} aria-label="Find guest" />
                <div className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
                  {(guests.data ?? []).map((g) => (
                    <label key={g.id} className={`flex cursor-pointer items-center gap-3 px-4 py-3 ${guestId === g.id ? 'bg-primary/10' : 'hover:bg-gray-50'}`}>
                      <input type="radio" name="guest" checked={guestId === g.id} onChange={() => setGuestId(g.id)} className="text-primary focus:ring-primary" />
                      <span><span className="font-semibold">{g.full_name}</span><span className="block text-xs text-gray-500">{[g.phone, g.id_number].filter(Boolean).join(' · ')}</span></span>
                    </label>
                  ))}
                  {guests.data?.length === 0 && <p className="p-4 text-sm text-gray-500">No guests match.</p>}
                </div>
              </div>
            )}
          </Card>

          <Card title="3. Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Adults"><Input name="adults" type="number" min="1" defaultValue="1" /></Field>
              <Field label="Children"><Input name="children" type="number" min="0" defaultValue="0" /></Field>
              <Field label="How they booked"><Select name="source" options={SOURCES} defaultValue="walk_in" /></Field>
              {has('corporate') && <Field label="Company / NGO" hint="The invoice is addressed to them"><Input name="company" /></Field>}
              <Field label="Notes" className="sm:col-span-2"><Textarea name="notes" /></Field>
            </div>
          </Card>
        </div>

        <div>
          <div className="sticky top-6 space-y-4">
            <Card title="Summary">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-gray-600">Room</dt><dd className="font-semibold">{room ? `${room.number} · ${room.room_types?.name}` : '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-600">Nights</dt><dd className="font-semibold">{nights}</dd></div>
              </dl>
              <div className="mt-4">
                <Field label="Rate per night (USD)" hint="Defaults to the room type's rate.">
                  <Input type="number" min="0" step="0.01" value={rate === '' ? (room ? Number(room.room_types?.base_rate_usd) : '') : rate} onChange={(e) => setRate(e.target.value)} disabled={!room} />
                </Field>
              </div>
              <div className="mt-4 rounded-xl bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase text-gray-500">Room total</p>
                <p className="mt-1 font-heading text-xl font-black">{both(nights * nightly, hotel.exchange_rate)}</p>
              </div>
              {save.error && <div className="mt-4"><Notice>{save.error}</Notice></div>}
              <Button type="submit" size="lg" className="mt-4 w-full" disabled={save.busy || !roomId || !nights} icon="fa-check">
                {save.busy ? 'Saving…' : 'Create booking'}
              </Button>
            </Card>
          </div>
        </div>
      </form>
    </>
  )
}
