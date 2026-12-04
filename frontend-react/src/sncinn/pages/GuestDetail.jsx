// One guest, in full (manager's portal, from Guests → View): who they are,
// what they have spent and still owe, and every booking they have made,
// with each stay's room, dates, nights, how they booked, the bill and what
// they asked for. Each booking opens its own page.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { day, dateTime, usd, ssp, ago, nightsBetween, isoDate, BOOKING_STATUS, SOURCES, ID_TYPES, REQUEST_KINDS } from '../lib/format'
import { Avatar, Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, Select, Stat, Tabs, Table } from '../ui'

const LIVE = ['reserved', 'checked_in', 'checked_out']

export default function GuestDetail() {
  const { id } = useParams()
  const { hotel } = useSession()
  const guest = useQuery(`guest:${id}`, () => read.guest(id))
  const stays = useQuery(`stays:${id}`, () => read.guestStays(id))
  const ids = (stays.data ?? []).map((b) => b.id)
  const folios = useQuery(ids.length ? `folios:${id}:${ids.length}` : null, () => read.folios(ids))
  const requests = useQuery(ids.length ? `guest-requests:${id}:${ids.length}` : null, () => read.requestsFor(ids))
  const services = useQuery(`services:${hotel.id}`, () => read.services(hotel.id))
  const [view, setView] = useState('all')
  const [editing, setEditing] = useState(false)
  const [photo, setPhoto] = useState(null)

  if (guest.loading || stays.loading) return <Loading />
  const g = guest.data
  if (!g) return <Card><Empty title="Guest not found"><Link to="/sncinn/app/guests" className="font-semibold text-[#B34D0B]">Back to guests</Link></Empty></Card>

  const rate = Number(hotel.exchange_rate)
  const today = isoDate()
  const bookings = stays.data ?? []
  const folioOf = (bid) => (folios.data ?? []).find((f) => f.booking_id === bid)
  const live = bookings.filter((b) => LIVE.includes(b.status))
  const nightsStayed = bookings.filter((b) => b.status === 'checked_out' || b.status === 'checked_in')
    .reduce((s, b) => s + nightsBetween(b.check_in, b.status === 'checked_in' && b.check_out > today ? today : b.check_out), 0)
  const spent = live.reduce((s, b) => s + Number(folioOf(b.id)?.paid_usd ?? 0), 0)
  // Owed: only stays that have started (an upcoming booking is paid at the hotel later).
  const owed = live.filter((b) => b.status !== 'reserved').reduce((s, b) => s + Math.max(0, Number(folioOf(b.id)?.balance_usd ?? 0)), 0)
  const firstStay = [...live].sort((a, b) => a.check_in.localeCompare(b.check_in))[0]
  const current = bookings.find((b) => b.status === 'checked_in')
  const groups = {
    all: bookings,
    upcoming: bookings.filter((b) => b.status === 'reserved'),
    current: bookings.filter((b) => b.status === 'checked_in'),
    past: bookings.filter((b) => b.status === 'checked_out'),
    cancelled: bookings.filter((b) => b.status === 'cancelled' || b.status === 'no_show'),
  }
  const shown = groups[view]
  const svc = (sid) => (services.data ?? []).find((s) => s.id === sid)
  const roomOf = (bid) => bookings.find((b) => b.id === bid)?.rooms?.number

  const openPhoto = async () => {
    const { data } = await read.idPhotoUrl(g.id_photo_path)
    setPhoto(data?.signedUrl ?? null)
  }

  return (
    <>
      <Link to="/sncinn/app/guests" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-dark"><ArrowLeft size={15} aria-hidden="true" /> All guests</Link>
      <PageHead eyebrow="Guest" title={g.full_name}
        subtitle={<>{current ? <>Staying now in room {current.rooms?.number} · </> : null}Guest since {day((firstStay?.check_in ?? g.created_at).slice(0, 10))}{g.notes ? ` · ${g.notes}` : ''}</>}
        actions={<>
          <Button variant="outline" icon="fa-pen" onClick={() => setEditing(true)}>Edit details</Button>
          <Link to={`/sncinn/app/bookings/new?guest=${g.id}&name=${encodeURIComponent(g.full_name)}`}><Button icon="fa-plus">Book again</Button></Link>
        </>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Stays" value={live.length} icon="fa-bed" tone="orange" sub={`${groups.upcoming.length} upcoming · ${groups.cancelled.length} cancelled`} />
        <Stat label="Nights stayed" value={nightsStayed} icon="fa-moon" sub={groups.past.length + groups.current.length ? `over ${groups.past.length + groups.current.length} stay${groups.past.length + groups.current.length === 1 ? '' : 's'}` : 'none yet'} />
        <Stat label="Total paid" value={usd(spent)} icon="fa-sack-dollar" tone="green" sub={ssp(spent * rate)} />
        <Stat label="Still owed" value={usd(owed)} icon="fa-file-invoice-dollar" tone={owed > 0 ? 'red' : 'green'} sub={owed > 0 ? ssp(owed * rate) : 'all settled'} />
      </div>

      <Card className="mt-6" title="Booking history" padded={false}
          actions={<span className="text-xs text-gray-500">{bookings.length} booking{bookings.length === 1 ? '' : 's'}</span>}>
          <div className="border-b border-gray-100 p-4">
            <Tabs label="Bookings" value={view} onChange={setView} tabs={[
              { value: 'all', label: 'All', count: groups.all.length },
              { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
              { value: 'current', label: 'In house', count: groups.current.length },
              { value: 'past', label: 'Past', count: groups.past.length },
              { value: 'cancelled', label: 'Cancelled', count: groups.cancelled.length },
            ]} />
          </div>
          <Table head={['Booking', 'Stay', 'Room', 'How', 'Bill', 'Status', '']} empty={shown.length === 0 && <Empty icon="fa-calendar" title="No bookings here" />}>
            {shown.map((b) => {
              const f = folioOf(b.id)
              const n = nightsBetween(b.check_in, b.check_out)
              return (
                <tr key={b.id} className="align-top hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <span className="font-mono font-semibold">{b.id.slice(0, 8).toUpperCase()}</span>
                    <span className="block text-xs text-gray-500">booked {day(b.created_at.slice(0, 10))}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="whitespace-nowrap font-semibold">{day(b.check_in)} → {day(b.check_out)}</span>
                    <span className="block text-xs text-gray-500">{n} night{n === 1 ? '' : 's'} · {b.adults} adult{b.adults === 1 ? '' : 's'}{b.children ? `, ${b.children} child${b.children === 1 ? '' : 'ren'}` : ''}</span>
                    {b.checked_in_at && <span className="block text-xs text-gray-400">in {dateTime(b.checked_in_at)}{b.checked_out_at ? ` · out ${dateTime(b.checked_out_at)}` : ''}</span>}
                  </td>
                  <td className="px-5 py-3">{b.rooms?.number}<span className="block text-xs text-gray-500">{b.rooms?.room_types?.name} · {usd(b.rate_usd)}/night</span></td>
                  <td className="px-5 py-3">{SOURCES[b.source] ?? b.source}{b.company && <span className="block text-xs text-gray-500">{b.company}</span>}</td>
                  <td className="px-5 py-3">
                    {f ? <>
                      <span className={`font-semibold ${LIVE.includes(b.status) ? '' : 'text-gray-400 line-through'}`}>{usd(f.total_usd)}</span>
                      <span className={`block text-xs ${Number(f.balance_usd) > 0 && ['checked_in', 'checked_out'].includes(b.status) ? 'font-semibold text-red-600' : 'text-gray-500'}`}>
                        {b.status === 'reserved' ? 'paid at the hotel' : !LIVE.includes(b.status) ? 'not charged' : Number(f.balance_usd) > 0 ? `${usd(f.balance_usd)} owed` : `paid ${usd(f.paid_usd)}`}
                      </span>
                    </> : '—'}
                  </td>
                  <td className="px-5 py-3"><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></td>
                  <td className="px-5 py-3 text-right"><Link to={`/sncinn/app/bookings/${b.id}`}><Button size="sm" variant="outline">Open</Button></Link></td>
                </tr>
              )
            })}
          </Table>
        </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Details" icon="fa-id-card">
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={g.full_name} />
            <div><p className="font-bold">{g.full_name}</p><p className="text-xs text-gray-500">Added {day(g.created_at.slice(0, 10))}</p></div>
          </div>
          <dl className="space-y-2.5 text-sm">
            {[
              ['Phone', g.phone && <a href={`tel:${g.phone}`} className="font-semibold text-[#B34D0B]">{g.phone}</a>],
              ['Email', g.email && <a href={`mailto:${g.email}`} className="font-semibold text-[#B34D0B]">{g.email}</a>],
              ['Nationality', g.nationality],
              ['ID', g.id_type ? `${ID_TYPES[g.id_type]} ${g.id_number ?? ''}` : null],
              ['Notes', g.notes],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-gray-500">{k}</dt><dd className="text-right">{v || <span className="text-gray-400">—</span>}</dd></div>
            ))}
          </dl>
          {g.id_photo_path && <Button size="sm" variant="outline" icon="fa-image" className="mt-4" onClick={openPhoto}>View ID photo</Button>}
        </Card>

        <Card className="lg:col-span-2" title="Requests and orders" icon="fa-bell-concierge">
          {(requests.data ?? []).length === 0 ? <p className="text-sm text-gray-500">Nothing asked for during their stays.</p> : (
            <ul className="divide-y divide-gray-100">
              {requests.data.map((r) => {
                const s = svc(r.service_id)
                return (
                  <li key={r.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
                    <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/15 text-[#B34D0B]"><i className={`fas ${REQUEST_KINDS[r.kind]?.icon} text-xs`} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold">Room {roomOf(r.booking_id)} · {s ? `${s.name} × ${r.quantity ?? 1}` : REQUEST_KINDS[r.kind]?.label}</span>
                      <span className="block text-xs text-gray-500">{r.note ? `“${r.note}” · ` : ''}{ago(r.created_at)}{s?.price_usd ? ` · ${usd(s.price_usd * (r.quantity ?? 1))}` : ''}</span>
                      {r.response && <span className="mt-1 block text-xs text-emerald-800">Reply: {r.response}</span>}
                    </span>
                    <Badge tone={r.status === 'done' ? 'green' : r.status === 'open' ? 'orange' : 'blue'}>{r.status === 'done' ? 'Done' : r.status === 'open' ? 'New' : 'On it'}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      {editing && <EditGuest guest={g} onClose={() => setEditing(false)} />}
      {photo !== null && (
        <Modal title={`ID photo · ${g.full_name}`} onClose={() => setPhoto(null)}>
          {photo ? <img src={photo} alt={`ID document of ${g.full_name}`} className="w-full rounded-xl" /> : <Notice>Could not open the photo.</Notice>}
        </Modal>
      )}
    </>
  )
}

function EditGuest({ guest, onClose }) {
  const act = useAction((f) => write.updateGuest(guest.id, {
    full_name: f.get('full_name'), phone: f.get('phone') || null, email: f.get('email') || null,
    nationality: f.get('nationality') || null, id_type: f.get('id_type') || null, id_number: f.get('id_number') || null, notes: f.get('notes') || null,
  }))
  return (
    <Modal title="Guest details" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Full name"><Input name="full_name" defaultValue={guest.full_name} required /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone"><Input name="phone" type="tel" defaultValue={guest.phone ?? ''} /></Field>
          <Field label="Email"><Input name="email" type="email" defaultValue={guest.email ?? ''} /></Field>
          <Field label="Nationality"><Input name="nationality" defaultValue={guest.nationality ?? ''} /></Field>
          <Field label="ID type"><Select name="id_type" options={ID_TYPES} placeholder="—" defaultValue={guest.id_type ?? ''} /></Field>
        </div>
        <Field label="ID number"><Input name="id_number" defaultValue={guest.id_number ?? ''} /></Field>
        <Field label="Notes" hint="Preferences, allergies, VIP…"><Input name="notes" defaultValue={guest.notes ?? ''} /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Save</Button>
      </Form>
    </Modal>
  )
}
