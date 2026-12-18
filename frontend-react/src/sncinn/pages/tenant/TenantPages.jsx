// The guest's own pages, built like the owner's and manager's:
//   Overview             the stay at a glance: nights, check-out, bill, replies
//   Services & requests  order from the hotel, ask for anything, read replies
//   My bill              room, extras and payments in USD and SSP; printable
//   Book a stay          book any SNCInn hotel straight into this account
//   My bookings          upcoming, current and past; cancel; add one by reference
//   Profile & security   name and phone, two-step sign-in, sign out everywhere
// All of it is this guest's own: the database returns nothing else.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStay } from '../../TenantShell'
import { tenant } from '../../lib/tenant'
import { useAction } from '../../lib/api'
import { useQuery } from '../../lib/offline'
import { usd, ssp, day, ago, isoDate, addDays, nightsBetween, REQUEST_KINDS, SERVICE_CATEGORIES, URGENCY, METHODS, BOOKING_STATUS } from '../../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, Select, Stat, Tabs, Textarea } from '../../ui'
import { TwoStep, Sessions } from '../Security'

const REQ_STATUS = { open: ['Sent', 'orange'], acknowledged: ['On the way', 'blue'], done: ['Done', 'green'] }
const today = () => isoDate()
const daysUntil = (iso) => nightsBetween(today(), iso)

// The guest's way to report a problem or ask for something: one tap per kind,
// from their own phone. (Nothing printed in the room that can go missing.)
const QUICK = ['maintenance', 'cleaning', 'towels', 'room_service', 'other']
function QuickReport({ value, onPick, linkTo }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {QUICK.map((k) => {
        const on = value === k
        const cls = `flex flex-col items-center justify-center gap-2 rounded-xl border-2 px-2 py-4 text-center text-sm font-semibold transition-colors ${on ? 'border-primary bg-primary/5 text-dark' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:text-dark'}`
        const inner = <><span className={`icon-tile h-10 w-10 ${k === 'maintenance' ? 'icon-tile-red' : ''}`}><i className={`fas ${REQUEST_KINDS[k].icon}`} aria-hidden="true" /></span>{k === 'maintenance' ? 'Report a problem' : REQUEST_KINDS[k].label}</>
        return linkTo
          ? <Link key={k} to={`${linkTo}?ask=${k}`} className={cls}>{inner}</Link>
          : <button key={k} type="button" aria-pressed={on} onClick={() => onPick(k)} className={cls}>{inner}</button>
      })}
    </div>
  )
}

// Nothing linked yet: book, or add a booking made elsewhere.
function NoStay() {
  return (
    <>
      <PageHead eyebrow="Welcome" title="Your guest account" subtitle="Book a stay, or add a booking you already have. Then follow your stay and bill, order the hotel's services and get replies here." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Book a stay" icon="fa-calendar-plus">
          <p className="text-sm text-gray-600">Choose a hotel on SNCInn, a room and your dates. The booking goes straight into this account.</p>
          <Link to="/sncinn/stay/book" className="mt-4 inline-block rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-dark hover:bg-dark hover:text-white">Book a stay</Link>
        </Card>
        <Card title="Already booked?" icon="fa-link"><LinkForm /></Card>
      </div>
    </>
  )
}

// ─── Overview ────────────────────────────────────────────────────────────────
export function MyStay() {
  const { current, stay, upcoming, unread, open } = useStay()
  if (!current) return <NoStay />
  const h = current.hotel
  const inHouse = stay?.status === 'checked_in'
  const night = inHouse ? Math.min(stay.nights, Math.max(1, nightsBetween(stay.check_in, today()) + 1)) : 0
  const next = upcoming.find((s) => s.id !== stay?.id)
  const latest = current.requests.slice(0, 4)
  const first = current.guest.full_name.split(' ')[0]

  return (
    <>
      <PageHead eyebrow={h.name}
        title={inHouse ? `Welcome, ${first}` : stay?.status === 'reserved' ? `See you soon, ${first}` : `Hello, ${first}`}
        subtitle={inHouse ? `Room ${stay.room} · ${stay.room_type} · check-out ${day(stay.check_out)} by ${String(h.checkout_time).slice(0, 5)}`
          : stay?.status === 'reserved' ? `Your stay starts ${day(stay.check_in)}${daysUntil(stay.check_in) > 0 ? `, in ${daysUntil(stay.check_in)} day${daysUntil(stay.check_in) === 1 ? '' : 's'}` : ', today'}.` : 'Your stays with this hotel.'}
        actions={<Link to="/sncinn/stay/book" className="rounded-xl bg-dark px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1a2e3a]">Book again</Link>} />

      {stay && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label={inHouse ? 'Your stay' : 'Nights booked'} value={inHouse ? `Night ${night} of ${stay.nights}` : `${stay.nights}`} icon="fa-bed" tone="orange"
            progress={inHouse ? (night / stay.nights) * 100 : undefined} sub={`${day(stay.check_in)} – ${day(stay.check_out)}`} />
          <Stat label="Check-out" value={inHouse ? (daysUntil(stay.check_out) <= 0 ? 'Today' : `In ${daysUntil(stay.check_out)} day${daysUntil(stay.check_out) === 1 ? '' : 's'}`) : day(stay.check_out)}
            icon="fa-door-open" sub={`by ${String(h.checkout_time).slice(0, 5)}`} />
          <Stat label="Your bill" value={usd(stay.balance_usd)} icon="fa-receipt" tone={Number(stay.balance_usd) > 0 ? 'red' : 'green'}
            sub={Number(stay.balance_usd) > 0 ? `to pay · ${ssp(stay.balance_usd * h.exchange_rate)}` : 'nothing to pay'} />
          <Stat label="Requests & orders" value={open} icon="fa-bell-concierge" tone={unread ? 'orange' : 'navy'}
            sub={unread ? `${unread} new repl${unread === 1 ? 'y' : 'ies'} from the hotel` : open ? 'the hotel is on it' : 'nothing open'} />
        </div>
      )}

      {inHouse && (
        <Card className="mt-6" title="Report a problem or ask for something" subtitle="Goes straight to the hotel's staff. Their reply appears here.">
          <QuickReport linkTo="/sncinn/stay/services" />
        </Card>
      )}

      {stay ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2" padded={false}>
            <div className="relative h-44 overflow-hidden rounded-t-2xl bg-dark">
              {h.photo && <img src={h.photo} alt="" className="h-full w-full object-cover opacity-70" />}
              <div className="absolute inset-0 bg-gradient-to-t from-dark/90 to-transparent" />
              <div className="absolute bottom-4 left-5 text-white">
                <p className="font-heading text-2xl font-black">{h.name}</p>
                <p className="text-sm text-white/80">{[h.address, h.city].filter(Boolean).join(', ')}</p>
              </div>
              <span className="absolute right-4 top-4"><Badge tone={inHouse ? 'green' : 'blue'}>{BOOKING_STATUS[stay.status]?.label}</Badge></span>
            </div>
            <dl className="grid grid-cols-2 gap-4 p-5 text-sm sm:grid-cols-4">
              <div><dt className="text-gray-500">Room</dt><dd className="font-bold">{stay.room} · {stay.room_type}</dd></div>
              <div><dt className="text-gray-500">Check-in</dt><dd className="font-bold">{day(stay.check_in)}</dd></div>
              <div><dt className="text-gray-500">Check-out</dt><dd className="font-bold">{day(stay.check_out)}</dd></div>
              <div><dt className="text-gray-500">Booking</dt><dd className="font-mono font-bold">{stay.reference}</dd></div>
            </dl>
            <div className="flex flex-wrap gap-2 border-t border-gray-100 p-5">
              <Link to="/sncinn/stay/services" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-dark hover:bg-dark hover:text-white">Order or ask for something</Link>
              <Link to="/sncinn/stay/bill" className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold hover:bg-gray-50">See my bill</Link>
              {h.phone && <a href={`tel:${h.phone}`} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold hover:bg-gray-50"><i className="fas fa-phone mr-2 text-xs" aria-hidden="true" />Call the hotel</a>}
            </div>
          </Card>

          <div className="space-y-6">
            <Card title="Coming up">
              {next ? (
                <div className="text-sm">
                  <p className="font-bold">{next.hotel.name}</p>
                  <p className="text-gray-500">{day(next.check_in)} – {day(next.check_out)} · {next.nights} night{next.nights === 1 ? '' : 's'}</p>
                  <Link to="/sncinn/stay/bookings" className="mt-2 inline-block font-semibold text-[#A8420B]">Manage</Link>
                </div>
              ) : <p className="text-sm text-gray-500">No other stays booked. <Link to="/sncinn/stay/book" className="font-semibold text-[#A8420B]">Book one</Link></p>}
            </Card>
            <Card title="The hotel">
              <ul className="space-y-2 text-sm">
                {h.phone && <li><a className="font-semibold text-[#A8420B]" href={`tel:${h.phone}`}><i className="fas fa-phone mr-2" aria-hidden="true" />{h.phone}</a></li>}
                {h.email && <li><a className="font-semibold text-[#A8420B]" href={`mailto:${h.email}`}><i className="fas fa-envelope mr-2" aria-hidden="true" />{h.email}</a></li>}
                <li className="text-gray-500"><i className="fas fa-clock mr-2" aria-hidden="true" />Check-out by {String(h.checkout_time).slice(0, 5)}</li>
                <li className="text-gray-500"><i className="fas fa-coins mr-2" aria-hidden="true" />{Math.round(h.exchange_rate).toLocaleString('en-US')} SSP per US dollar</li>
              </ul>
            </Card>
          </div>

          <Card className="lg:col-span-3" title="Latest requests and replies" actions={<Link to="/sncinn/stay/services" className="text-sm font-semibold text-[#A8420B]">All</Link>}>
            {latest.length === 0 ? <p className="text-sm text-gray-500">Nothing yet. Order a service or ask for anything, and the hotel's reply appears here.</p> : <RequestList list={latest} />}
          </Card>
        </div>
      ) : <Card className="mt-6"><Empty title="No stays yet">Book one, or add a booking you already have.</Empty></Card>}
    </>
  )
}

function RequestList({ list }) {
  return (
    <ul className="divide-y divide-gray-100">
      {list.map((r) => {
        const [label, tone] = REQ_STATUS[r.status]
        return (
          <li key={r.id} className="flex items-start gap-3 py-3">
            <span className="mt-0.5 icon-tile h-9 w-9"><i className={`fas ${REQUEST_KINDS[r.kind]?.icon} text-xs`} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">{r.service ? `${r.service} × ${r.quantity}` : REQUEST_KINDS[r.kind]?.label}</span>
              <span className="block text-xs text-gray-500">{r.note ? `“${r.note}” ·` : ''}{ago(r.created_at)}{r.service && r.price_usd ? ` · ${usd(r.price_usd * r.quantity)}` : ''}</span>
              {r.response && (
                <span className="mt-1.5 block rounded-lg bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900">
                  <strong>The hotel:</strong> {r.response} <span className="text-xs text-emerald-700">· {ago(r.responded_at)}</span>
                </span>
              )}
            </span>
            <Badge tone={tone}>{label}</Badge>
          </li>
        )
      })}
    </ul>
  )
}

// ─── Services & requests ─────────────────────────────────────────────────────
export function ServicesAndRequests() {
  const { current, stay, markRepliesSeen } = useStay()
  const [ordering, setOrdering] = useState(null)
  const [sent, setSent] = useState(false)
  const [view, setView] = useState('open')
  const [params] = useSearchParams()
  const [kind, setKind] = useState(REQUEST_KINDS[params.get('ask')] ? params.get('ask') : 'maintenance')
  const ask = useAction((f) => tenant.request(current.hotel.id, f.get('kind'), String(f.get('note') ?? ''), f.get('urgency')))
  // Opening this page reads the hotel's replies.
  useEffect(() => { markRepliesSeen() }, [markRepliesSeen])
  if (!current) return <NoStay />
  const inHouse = stay?.status === 'checked_in'
  const list = current.services
  const shown = current.requests.filter((r) => (view === 'open' ? r.status !== 'done' : r.status === 'done'))
  return (
    <>
      <PageHead eyebrow={current.hotel.name} title="Services & requests"
        subtitle="Report a problem in your room, ask for anything, or order from the hotel. It reaches the staff straight away, and their reply appears here. Orders go on your bill when delivered." />
      {!inHouse && <div className="mb-6"><Notice tone="blue">Orders and requests open once you have checked in. Until then, this is what the hotel offers.</Notice></div>}

      {inHouse && <div className="mb-6"><QuickReport value={kind} onPick={setKind} /></div>}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Your requests and orders">
          <Tabs className="mb-3" label="Requests" value={view} onChange={setView} tabs={[
            { value: 'open', label: 'Open', count: current.requests.filter((r) => r.status !== 'done').length },
            { value: 'done', label: 'Done', count: current.requests.filter((r) => r.status === 'done').length },
          ]} />
          {shown.length === 0 ? <p className="py-4 text-sm text-gray-500">{view === 'open' ? 'Nothing open. Order something below, or ask for anything.' : 'Nothing finished yet.'}</p> : <RequestList list={shown} />}
        </Card>
        <Card className="lg:col-span-2" title="Report or ask" subtitle="From your phone, wherever you are in the hotel">
          {!inHouse ? <p className="text-sm text-gray-500">Available once you have checked in.</p> : (
            <Form onSubmit={async (f) => { setSent(false); if ((await ask.run(f)).ok) { setSent(true); setView('open') } }} busy={ask.busy} error={ask.error}>
              {sent && <Notice tone="green">Sent. The hotel's reply will appear in your requests.</Notice>}
              <Field label="What is it?"><Select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} options={Object.fromEntries(Object.entries(REQUEST_KINDS).map(([k, v]) => [k, v.label]))} /></Field>
              <Field label="How urgent"><Select name="urgency" defaultValue="normal" options={Object.fromEntries(Object.entries(URGENCY).map(([k, v]) => [k, v.label]))} /></Field>
              <Field label="Details" hint={kind === 'maintenance' ? 'What is broken and where, e.g. "The AC in the bedroom is dripping".' : undefined}><Textarea name="note" maxLength={500} required={kind === 'maintenance' || kind === 'other'} /></Field>
              <Button type="submit" disabled={ask.busy} icon="fa-paper-plane">Send</Button>
            </Form>
          )}
        </Card>
      </div>

      <h2 className="mb-4 mt-9 font-heading text-xl font-black uppercase">What the hotel offers</h2>
      {list.length === 0 ? <Card><Empty icon="fa-concierge-bell" title="No services listed">Ask the hotel what they can do for you.</Empty></Card> : (
        <div className="space-y-6">
          {Object.entries(SERVICE_CATEGORIES).filter(([k]) => list.some((x) => x.category === k)).map(([k, c]) => (
            <section key={k}>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold text-gray-500"><i className={`fas ${c.icon}`} aria-hidden="true" />{c.label}</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.filter((x) => x.category === k).map((x) => (
                  <div key={x.id} className="flex flex-col card-still p-5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-bold">{x.name}</p>
                      <p className="text-right font-heading text-lg font-black">{x.price_usd == null ? <span className="text-sm text-gray-500">Ask</span> : usd(x.price_usd)}{x.unit && <span className="block text-xs font-medium text-gray-500">{x.unit}</span>}</p>
                    </div>
                    {x.description && <p className="mt-2 flex-1 text-sm text-gray-600">{x.description}</p>}
                    <Button className="mt-4" disabled={!inHouse} onClick={() => setOrdering(x)}>Order</Button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {ordering && <OrderForm hotelId={current.hotel.id} service={ordering} onClose={() => setOrdering(null)} />}
    </>
  )
}

function OrderForm({ hotelId, service, onClose }) {
  const [qty, setQty] = useState(1)
  const act = useAction((f) => tenant.order(hotelId, service.id, Number(f.get('qty')), String(f.get('note') ?? '')))
  return (
    <Modal title={`Order: ${service.name}`} subtitle={service.description} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label={`How many${service.unit ? ` (${service.unit})` : ''}`}><Input name="qty" type="number" min="1" max="50" value={qty} onChange={(e) => setQty(e.target.value)} required /></Field>
        <Field label="Anything the hotel should know?"><Textarea name="note" maxLength={500} placeholder="e.g. no sugar, at 7 pm" /></Field>
        {service.price_usd != null && <p className="text-sm text-gray-600">Added to your bill when delivered: <strong>{usd(service.price_usd * (Number(qty) || 0))}</strong></p>}
        <Button type="submit" disabled={act.busy} icon="fa-paper-plane">Send order</Button>
      </Form>
    </Modal>
  )
}

// ─── My bill ─────────────────────────────────────────────────────────────────
export function MyBill() {
  const { current, stay: now } = useStay()
  const [id, setId] = useState(null)
  if (!current) return <NoStay />
  const stays = current.stays
  const stay = stays.find((s) => s.id === id) ?? now
  const h = current.hotel
  const rate = Number(h.exchange_rate)
  return (
    <>
      <PageHead eyebrow={h.name} title="My bill" subtitle="Your room, extras and payments, in US dollars and South Sudanese pounds."
        actions={<div className="flex flex-wrap items-center gap-2 print:hidden">
          {stays.length > 1 && <div className="w-64"><Select value={stay?.id} onChange={(e) => setId(e.target.value)} aria-label="Stay" options={stays.map((s) => ({ value: s.id, label: `${day(s.check_in)} – ${day(s.check_out)} · ${s.reference}` }))} /></div>}
          {stay && <Button variant="outline" icon="fa-print" onClick={() => window.print()}>Print</Button>}
        </div>} />
      {!stay ? <Card><Empty title="No bill yet" /></Card> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3 print:hidden">
            <Stat label="Total" value={usd(stay.total_usd)} icon="fa-file-invoice-dollar" sub={ssp(stay.total_usd * rate)} />
            <Stat label="Paid" value={usd(stay.paid_usd)} icon="fa-circle-check" tone="green" sub={`${stay.payments.length} payment${stay.payments.length === 1 ? '' : 's'}`} />
            <Stat label="To pay" value={usd(stay.balance_usd)} icon="fa-wallet" tone={Number(stay.balance_usd) > 0 ? 'red' : 'green'} sub={ssp(stay.balance_usd * rate)} />
          </div>
          <Card className="mt-6" padded={false}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 px-5 py-4">
              <div>
                <p className="font-heading text-lg font-black">{h.name}</p>
                <p className="text-sm text-gray-500">{[h.address, h.city].filter(Boolean).join(', ')}{h.phone ? ` · ${h.phone}` : ''}</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-semibold">{current.guest.full_name}</p>
                <p className="text-gray-500">Room {stay.room} · {day(stay.check_in)} – {day(stay.check_out)}</p>
                <p className="font-mono text-gray-500">{stay.reference}</p>
              </div>
            </div>
            <ul className="divide-y divide-gray-100 text-sm">
              <li className="flex justify-between px-5 py-3"><span>{stay.room_type}, {stay.nights} night{stay.nights === 1 ? '' : 's'} × {usd(stay.room_total_usd / Math.max(1, stay.nights))}</span><span className="font-semibold">{usd(stay.room_total_usd)}</span></li>
              {stay.charges.map((c, i) => <li key={i} className="flex justify-between px-5 py-3"><span>{c.description}{Number(c.quantity) !== 1 ? ` × ${Number(c.quantity)}` : ''} <span className="text-xs text-gray-400">· {day(c.created_at.slice(0, 10))}</span></span><span className="font-semibold">{usd(c.amount_usd)}</span></li>)}
              <li className="flex justify-between bg-gray-50 px-5 py-3 font-bold"><span>Total</span><span>{usd(stay.total_usd)}</span></li>
              {stay.payments.map((p, i) => <li key={`p${i}`} className="flex justify-between px-5 py-3 text-emerald-700"><span>Paid · {METHODS[p.method]} · {day(p.created_at.slice(0, 10))}</span><span className="font-semibold">−{p.currency === 'USD' ? usd(p.amount) : ssp(p.amount)}</span></li>)}
              <li className="flex justify-between px-5 py-4 text-base font-bold"><span>To pay</span><span>{usd(stay.balance_usd)} <span className="text-sm font-semibold text-gray-500">· {ssp(stay.balance_usd * rate)}</span></span></li>
            </ul>
          </Card>
          <p className="mt-3 text-xs text-gray-500">Pay at the front desk in cash, by mobile money or bank transfer. SSP at {Math.round(rate).toLocaleString('en-US')} per US dollar.</p>
        </>
      )}
    </>
  )
}

// ─── Book a stay ─────────────────────────────────────────────────────────────
export function BookStay() {
  const { hotels: mine, current } = useStay()
  const list = useQuery('public-hotels', async () => ({ data: await tenant.hotels(), error: null }))
  const [slug, setSlug] = useState(null)
  const [typeId, setTypeId] = useState(null)
  const [from, setFrom] = useState(addDays(today(), 1))
  const [to, setTo] = useState(addDays(today(), 3))
  const [done, setDone] = useState(null)
  const hotels = list.data ?? []
  const preferred = hotels.find((x) => x.slug === current?.hotel.slug) ?? hotels[0]
  const hotel = hotels.find((x) => x.slug === slug) ?? preferred
  const type = hotel?.room_types.find((t) => t.id === typeId) ?? hotel?.room_types[0]
  const act = useAction(async (f) => setDone(await tenant.book({
    slug: hotel.slug, roomType: type.id, checkIn: from, checkOut: to, adults: Number(f.get('adults') ?? 1),
    note: String(f.get('note') ?? ''), name: String(f.get('name') ?? ''), phone: String(f.get('phone') ?? ''),
  })))
  if (list.loading) return <Loading />
  const nights = Math.max(0, nightsBetween(from, to))
  const knownHere = mine.some((x) => x.hotel.slug === hotel?.slug)
  const knownAnywhere = mine.length > 0

  if (done) {
    return (
      <>
        <PageHead eyebrow="Bookings" title="Booked" />
        <Card>
          <div className="flex flex-col items-center py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><i className="fas fa-check text-xl" aria-hidden="true" /></span>
            <p className="mt-4 font-heading text-2xl font-black">{done.hotel_name}</p>
            <p className="mt-1 text-gray-600">{done.nights} night{done.nights === 1 ? '' : 's'} · estimated {usd(done.total_usd)}, paid at the hotel. The hotel will call to confirm.</p>
            <p className="mt-4 rounded-xl bg-gray-50 px-4 py-2 text-sm">Reference <strong className="ml-1 font-mono text-lg tracking-widest">{done.reference}</strong></p>
            <div className="mt-6 flex gap-2">
              <Link to="/sncinn/stay/bookings" className="rounded-xl bg-dark px-4 py-2.5 text-sm font-bold text-white">My bookings</Link>
              <button type="button" onClick={() => setDone(null)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold">Book another</button>
            </div>
          </div>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHead eyebrow="Bookings" title="Book a stay" subtitle="Any hotel on SNCInn. The booking goes straight into your account; you pay at the hotel, in USD or SSP." />
      {hotels.length === 0 ? <Card><Empty title="No hotels are taking online bookings yet" /></Card> : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <Card title="1. Hotel">
              <Select value={hotel.slug} onChange={(e) => { setSlug(e.target.value); setTypeId(null) }} aria-label="Hotel"
                options={hotels.map((x) => ({ value: x.slug, label: `${x.name}${x.city ? ` · ${x.city}` : ''}` }))} />
              {hotel.description && <p className="mt-3 text-sm text-gray-600">{hotel.description}</p>}
            </Card>
            <Card title="2. Room" padded={false}>
              <ul className="divide-y divide-gray-100">
                {hotel.room_types.map((t) => (
                  <li key={t.id}>
                    <label className={`flex cursor-pointer items-center gap-4 px-5 py-4 ${type?.id === t.id ? 'bg-primary/10' : 'hover:bg-gray-50'}`}>
                      <input type="radio" name="type" checked={type?.id === t.id} onChange={() => setTypeId(t.id)} className="text-primary focus:ring-primary" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{t.name}</span>
                        <span className="block text-sm text-gray-500">{t.description ? `${t.description} ·` : ''}sleeps {t.capacity}</span>
                      </span>
                      <span className="text-right font-heading font-black">{usd(t.rate_usd)}<span className="block text-xs font-medium text-gray-500">per night</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <Card className="lg:col-span-2" title="3. Dates & details">
            <Form onSubmit={(f) => act.run(f)} busy={act.busy} error={act.error}>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Check-in"><Input type="date" min={today()} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value >= to) setTo(addDays(e.target.value, 1)) }} required /></Field>
                <Field label="Check-out"><Input type="date" min={addDays(from, 1)} value={to} onChange={(e) => setTo(e.target.value)} required /></Field>
              </div>
              <Field label="Guests"><Input name="adults" type="number" min="1" max={type?.capacity ?? 4} defaultValue="1" /></Field>
              {!knownHere && !knownAnywhere && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Your name"><Input name="name" required /></Field>
                  <Field label="Phone"><Input name="phone" type="tel" required placeholder="+211 9…" /></Field>
                </div>
              )}
              <Field label="Anything the hotel should know?"><Textarea name="note" maxLength={400} placeholder="e.g. arriving late" /></Field>
              {type && nights > 0 && (
                <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm">
                  <div className="flex justify-between"><span>{type.name} · {nights} night{nights === 1 ? '' : 's'}</span><strong>{usd(type.rate_usd * nights)}</strong></div>
                  <div className="text-xs text-gray-500">{ssp(type.rate_usd * nights * hotel.exchange_rate)} · paid at the hotel</div>
                </div>
              )}
              <Button type="submit" disabled={act.busy || !type || nights < 1} icon="fa-calendar-check">Book</Button>
            </Form>
          </Card>
        </div>
      )}
    </>
  )
}

// ─── My bookings ─────────────────────────────────────────────────────────────
export function MyBookings() {
  const { all } = useStay()
  const [view, setView] = useState('upcoming')
  const cancel = useAction((id) => tenant.cancel(id))
  const groups = {
    upcoming: all.filter((s) => s.status === 'reserved').sort((a, b) => a.check_in.localeCompare(b.check_in)),
    now: all.filter((s) => s.status === 'checked_in'),
    past: all.filter((s) => s.status === 'checked_out'),
  }
  const shown = groups[view]
  return (
    <>
      <PageHead eyebrow="Bookings" title="My bookings" subtitle="Every stay on this account, at every SNCInn hotel."
        actions={<Link to="/sncinn/stay/book" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-dark hover:bg-dark hover:text-white">Book a stay</Link>} />
      {cancel.error && <div className="mb-4"><Notice>{cancel.error}</Notice></div>}
      <Tabs className="mb-4" label="Bookings" value={view} onChange={setView} tabs={[
        { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
        { value: 'now', label: 'Staying now', count: groups.now.length },
        { value: 'past', label: 'Past', count: groups.past.length },
      ]} />
      <Card padded={false}>
        {shown.length === 0 ? <Empty title={view === 'upcoming' ? 'Nothing booked ahead' : view === 'now' ? 'Not staying anywhere right now' : 'No past stays yet'}>
          {view === 'upcoming' && <Link to="/sncinn/stay/book" className="font-semibold text-[#A8420B]">Book a stay</Link>}
        </Empty> : (
          <ul className="divide-y divide-gray-100">
            {shown.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <span className="flex h-12 w-12 flex-shrink-0 flex-col items-center justify-center rounded-xl bg-dark text-white">
                  <span className="text-[0.6rem] font-bold uppercase">{new Date(`${s.check_in}T00:00:00`).toLocaleString('en', { month: 'short' })}</span>
                  <span className="font-heading text-lg font-black leading-none">{Number(s.check_in.slice(8, 10))}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.hotel.name} · Room {s.room} · {s.room_type}</p>
                  <p className="text-xs text-gray-500">{day(s.check_in)} – {day(s.check_out)} · {s.nights} night{s.nights === 1 ? '' : 's'} · <span className="font-mono">{s.reference}</span></p>
                </div>
                <span className="text-right"><span className="block font-semibold">{usd(s.total_usd)}</span>{Number(s.balance_usd) > 0 && view !== 'upcoming' && <span className="block text-xs text-red-600">{usd(s.balance_usd)} to pay</span>}</span>
                <Badge tone={BOOKING_STATUS[s.status]?.tone ?? 'gray'}>{BOOKING_STATUS[s.status]?.label ?? s.status}</Badge>
                {s.status === 'reserved' && s.check_in >= today() && (
                  <Button size="sm" variant="ghost" className="text-red-600" disabled={cancel.busy}
                    onClick={() => window.confirm(`Cancel your stay at ${s.hotel.name}, ${day(s.check_in)} – ${day(s.check_out)}?`) && cancel.run(s.id)}>Cancel</Button>
                )}
                {s.status === 'checked_out' && s.hotel.slug && <Link to="/sncinn/stay/book" className="text-sm font-semibold text-[#A8420B]">Book again</Link>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <div className="mt-6 max-w-lg"><Card title="Add a booking" icon="fa-link"><LinkForm /></Card></div>
    </>
  )
}

function LinkForm() {
  const [params] = useSearchParams()
  const [done, setDone] = useState(null)
  const act = useAction(async (f) => {
    const r = await tenant.link(String(f.get('reference')).trim(), String(f.get('phone')))
    if (!r) throw new Error('No booking matches that reference and phone number. Check both, or ask the front desk.')
    setDone(r.hotel_name)
  })
  return (
    <Form onSubmit={(f) => act.run(f)} busy={act.busy} error={act.error}>
      {done && <Notice tone="green">Added. Your stay at {done} is now on this account. <Link to="/sncinn/stay" className="font-semibold underline">Open it</Link></Notice>}
      <p className="text-sm text-gray-600">Booked by phone or at the desk? Add it with the 8-character reference from your confirmation or receipt.</p>
      <Field label="Booking reference"><Input name="reference" required maxLength={8} defaultValue={params.get('ref') ?? ''} placeholder="e.g. 3FA9C21B" className="font-mono" autoCapitalize="characters" /></Field>
      <Field label="Phone number on the booking"><Input name="phone" type="tel" required placeholder="+211 9…" /></Field>
      <Button type="submit" disabled={act.busy} icon="fa-link">Add this booking</Button>
    </Form>
  )
}

// ─── Profile & security ──────────────────────────────────────────────────────
export function Profile() {
  const { current, hotels } = useStay()
  const [saved, setSaved] = useState(false)
  const act = useAction((f) => tenant.updateProfile(String(f.get('name')), String(f.get('phone') ?? '')))
  const [params] = useSearchParams()
  return (
    <>
      <PageHead eyebrow="Account" title="Profile & security" subtitle="Your details as the hotels see them, and how you sign in." />
      {params.get('recovered') && <div className="mb-6"><Notice tone="yellow">You signed in with a recovery code, so your old authenticator was removed. Set up two-step sign-in again below.</Notice></div>}
      <Card title="Your details" icon="fa-user" className="mb-6">
        {hotels.length === 0 ? <p className="text-sm text-gray-500">Your name and phone are saved with your first booking.</p> : (
          <Form onSubmit={async (f) => { setSaved(false); if ((await act.run(f)).ok) setSaved(true) }} busy={act.busy} error={act.error}>
            {saved && <Notice tone="green">Saved. {hotels.length > 1 ? `All ${hotels.length} hotels see the update.` : ''}</Notice>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name"><Input name="name" required defaultValue={current?.guest.full_name} /></Field>
              <Field label="Phone"><Input name="phone" type="tel" defaultValue={current?.guest.phone ?? ''} /></Field>
            </div>
            <Button type="submit" disabled={act.busy}>Save</Button>
          </Form>
        )}
      </Card>
      <TwoStep />
      <Sessions />
    </>
  )
}
