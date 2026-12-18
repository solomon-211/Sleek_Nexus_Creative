// One booking: the guest, the stay, check-in / check-out, and the bill
// (extras and payments in USD or SSP), with a printable invoice.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery, useOnline } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { day, dateTime, usd, ssp, both, BOOKING_STATUS, SOURCES, METHODS, ID_TYPES, ROOM_STATUS } from '../lib/format'
import { Badge, Button, Card, Field, Form, Input, Loading, Modal, Notice, PageHead, QueryState, Select, Tabs } from '../ui'

export default function BookingDetail() {
  const { id } = useParams()
  const { hotel, can } = useSession()
  const online = useOnline()
  const booking = useQuery(`booking:${id}`, () => read.booking(id))
  const folio = useQuery(`folio:${id}`, () => read.folio(id))
  // Who checked the guest in and out (the owner sees this on every stay).
  const team = useQuery(`members:${hotel.id}`, () => read.members(hotel.id))
  const nameOf = (uid) => (team.data ?? []).find((m) => m.user_id === uid)?.full_name ?? (uid ? 'a former team member' : 'not recorded')
  const [modal, setModal] = useState(null)
  const [photoUrl, setPhotoUrl] = useState(null)

  const status = useAction((fn) => fn())

  if (booking.loading) return <Loading />
  const b = booking.data
  if (!b) return <><QueryState query={booking} /><Notice tone="yellow">This booking is not available offline yet. Open it once while online to keep a copy.</Notice></>

  const g = b.guests ?? {}
  const t = folio.data?.totals
  const balance = Number(t?.balance_usd ?? 0)
  const rate = Number(hotel.exchange_rate)
  const live = ['reserved', 'checked_in'].includes(b.status)

  const showPhoto = async () => {
    const { data } = await read.idPhotoUrl(g.id_photo_path)
    setPhotoUrl(data?.signedUrl ?? null)
  }

  return (
    <>
      <PageHead
        title={g.full_name}
        subtitle={<>Room {b.rooms?.number} · {b.rooms?.room_types?.name} · {day(b.check_in)} → {day(b.check_out)} · Reference <span className="font-mono font-semibold text-dark" title="The guest adds this booking to their own SNCInn account with it">{b.id.slice(0, 8).toUpperCase()}</span></>}
        actions={<>
          <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>
          <Link to={`/sncinn/print/invoice/${b.id}`} target="_blank"><Button variant="outline" icon="fa-print">{b.status === 'checked_out' ? 'Receipt' : 'Invoice'}</Button></Link>
          {b.status === 'reserved' && <Button icon="fa-right-to-bracket" onClick={() => setModal('checkin')}>Check in</Button>}
          {b.status === 'checked_in' && <Button icon="fa-right-from-bracket" onClick={() => setModal('checkout')}>Check out</Button>}
        </>}
      />
      <QueryState query={booking} />
      {status.error && <div className="mb-4"><Notice>{status.error}</Notice></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Bill" actions={live && <>
            <Button size="sm" variant="outline" icon="fa-plus" onClick={() => setModal('charge')}>Add extra</Button>
            <Button size="sm" icon="fa-money-bill-wave" onClick={() => setModal('payment')}>Take payment</Button>
          </>} padded={false}>
            <QueryState query={folio} />
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-5 py-3">Room {b.rooms?.number}: {t?.nights ?? '—'} night(s) × {usd(b.rate_usd)}</td>
                  <td className="px-5 py-3 text-right font-semibold">{usd(t?.room_total_usd)}</td>
                </tr>
                {(folio.data?.charges ?? []).map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3">{c.description}{Number(c.quantity) !== 1 && <span className="text-gray-500"> × {Number(c.quantity)}</span>}<span className="block text-xs text-gray-500">{dateTime(c.created_at)}</span></td>
                    <td className="px-5 py-3 text-right font-semibold">
                      {usd(c.amount_usd)}
                      {live && can('owner', 'manager') && (
                        <button type="button" className="ml-3 text-gray-400 hover:text-red-600" title="Remove" onClick={() => status.run(() => write.deleteCharge(c.id))}>
                          <i className="fas fa-trash-can" aria-hidden="true" /><span className="sr-only">Remove {c.description}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold"><td className="px-5 py-3">Total</td><td className="px-5 py-3 text-right">{usd(t?.total_usd)}</td></tr>
                {(folio.data?.payments ?? []).map((p) => (
                  <tr key={p.id} className="text-emerald-700">
                    <td className="px-5 py-3">Paid · {METHODS[p.method]}{p.reference && <span className="text-gray-500"> · {p.reference}</span>}
                      <span className="block text-xs text-gray-500">{dateTime(p.created_at)}{p.currency === 'SSP' &&` · ${ssp(p.amount)} at ${Number(p.exchange_rate).toLocaleString()}`}</span></td>
                    <td className="px-5 py-3 text-right font-semibold">−{usd(p.amount_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={`flex items-center justify-between rounded-b-2xl px-5 py-4 ${balance > 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
              <span className="font-semibold">{balance > 0 ? 'Balance due' : balance < 0 ? 'In credit' : 'Paid in full'}</span>
              <span className="text-right"><span className="block font-heading text-xl font-black">{usd(Math.abs(balance))}</span><span className="text-xs text-gray-600">{ssp(Math.abs(balance) * rate)} at today's rate</span></span>
            </div>
          </Card>

          <Card title="Stay">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Info label="Room">{b.rooms?.number} · {b.rooms?.room_types?.name}</Info>
              <Info label="Guests">{b.adults} adult(s){b.children ? `, ${b.children} child(ren)` : ''}</Info>
              <Info label="Booked via">{SOURCES[b.source]}</Info>
              <Info label="Rate">{both(b.rate_usd, rate)} / night</Info>
              {b.company && <Info label="Company / NGO">{b.company}</Info>}
              <Info label="Checked in">{dateTime(b.checked_in_at)}{b.checked_in_at && <span className="block text-xs text-gray-500">by {nameOf(b.checked_in_by)}</span>}</Info>
              <Info label="Checked out">{dateTime(b.checked_out_at)}{b.checked_out_at && <span className="block text-xs text-gray-500">by {nameOf(b.checked_out_by)}</span>}</Info>
              {b.notes && <Info label="Notes" wide>{b.notes}</Info>}
            </dl>
            {b.status === 'reserved' && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                <Button size="sm" variant="outline" onClick={() => window.confirm('Cancel this booking?') && status.run(() => write.cancelBooking(b.id))}>Cancel booking</Button>
                <Button size="sm" variant="outline" onClick={() => window.confirm('Mark as no-show?') && status.run(() => write.cancelBooking(b.id, 'no_show'))}>Mark no-show</Button>
              </div>
            )}
          </Card>
        </div>

        <Card title="Guest" actions={<Button size="sm" variant="ghost" icon="fa-pen" onClick={() => setModal('guest')}>Edit</Button>}>
          <dl className="space-y-3 text-sm">
            <Info label="Phone">{g.phone ? <a className="text-primary" href={`tel:${g.phone}`}>{g.phone}</a> : '—'}</Info>
            <Info label="Email">{g.email || '—'}</Info>
            <Info label="Nationality">{g.nationality || '—'}</Info>
            <Info label="ID">{g.id_type ? `${ID_TYPES[g.id_type]} · ${g.id_number ?? ''}` : '—'}</Info>
          </dl>
          <div className="mt-4 border-t border-gray-100 pt-4">
            {g.id_photo_path ? (
              photoUrl ? <img src={photoUrl} alt={`ID of ${g.full_name}`} className="w-full rounded-lg border" /> :
                <Button size="sm" variant="outline" icon="fa-id-card" onClick={showPhoto} disabled={!online}>Show ID photo</Button>
            ) : <p className="text-xs text-gray-500">No ID photo yet. Add one at check-in.</p>}
          </div>
        </Card>
      </div>

      {modal === 'checkin' && <CheckInModal booking={b} hotel={hotel} onClose={() => setModal(null)} />}
      {modal === 'checkout' && <CheckOutModal booking={b} balance={balance} rate={rate} onClose={() => setModal(null)} onPay={() => setModal('payment')} />}
      {modal === 'charge' && <ChargeModal booking={b} hotel={hotel} onClose={() => setModal(null)} />}
      {modal === 'payment' && <PaymentModal booking={b} hotel={hotel} balance={balance} onClose={() => setModal(null)} />}
      {modal === 'guest' && <GuestModal guest={g} onClose={() => setModal(null)} />}
    </>
  )
}

function Info({ label, children, wide }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-dark">{children}</dd>
    </div>
  )
}

function CheckInModal({ booking, hotel, onClose }) {
  const online = useOnline()
  const g = booking.guests ?? {}
  const act = useAction(async (form) => {
    const idType = form.get('id_type'); const idNumber = form.get('id_number')
    if (!idType || !idNumber) throw new Error('Record the guest\'s ID before check-in.')
    await write.updateGuest(g.id, { id_type: idType, id_number: idNumber, phone: form.get('phone') || g.phone })
    const file = form.get('photo')
    if (file && file.size) {
      if (!online) throw new Error('Uploading the ID photo needs a connection. Remove the photo to check in now, and add it later.')
      await write.uploadIdPhoto(hotel.id, g.id, file)
    }
    await write.checkIn(booking.id)
  })
  return (
    <Modal title={`Check in ${g.full_name}`} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Notice tone="blue">Room {booking.rooms?.number} · {day(booking.check_in)} → {day(booking.check_out)}</Notice>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ID type"><Select name="id_type" options={ID_TYPES} defaultValue={g.id_type ?? ''} placeholder="—" required /></Field>
          <Field label="ID number"><Input name="id_number" defaultValue={g.id_number ?? ''} required /></Field>
          <Field label="Phone" className="sm:col-span-2"><Input name="phone" type="tel" defaultValue={g.phone ?? ''} /></Field>
          <Field label="Photo of ID" hint="Take a photo with the phone or tablet camera." className="sm:col-span-2">
            <input name="photo" type="file" accept="image/*" capture="environment" className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:font-semibold" />
          </Field>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={act.busy} icon="fa-right-to-bracket">{act.busy ? 'Checking in…' : 'Check in now'}</Button>
      </Form>
    </Modal>
  )
}

function CheckOutModal({ booking, balance, rate, onClose, onPay }) {
  const act = useAction(() => write.checkOut(booking.id))
  return (
    <Modal title="Check out" onClose={onClose}>
      <div className="space-y-4">
        {balance > 0.005 ? (
          <Notice tone="yellow">
            <p className="font-semibold">{usd(balance)} ({ssp(balance * rate)}) is still unpaid.</p>
            <p className="mt-1">Take payment first, or check out anyway if it will be invoiced (e.g. to a company).</p>
          </Notice>
        ) : <Notice tone="green">The bill is paid in full.</Notice>}
        {act.error && <Notice>{act.error}</Notice>}
        <div className="flex flex-wrap gap-3">
          {balance > 0.005 && <Button onClick={onPay} icon="fa-money-bill-wave">Take payment</Button>}
          <Button variant={balance > 0.005 ? 'outline' : 'primary'} disabled={act.busy} icon="fa-right-from-bracket"
            onClick={async () => { if ((await act.run()).ok) onClose() }}>
            {balance > 0.005 ? 'Check out anyway' : 'Check out'}
          </Button>
        </div>
        <p className="text-xs text-gray-500">Room {booking.rooms?.number} will be marked "{ROOM_STATUS.dirty.label.toLowerCase()}" and added to the housekeeping list.</p>
      </div>
    </Modal>
  )
}

function ChargeModal({ booking, hotel, onClose }) {
  const act = useAction((f) => write.addCharge(hotel.id, booking.id, {
    description: String(f.get('description')).trim(),
    quantity: Number(f.get('quantity') || 1),
    unit_usd: Number(f.get('unit_usd')) * (f.get('kind') === 'discount' ? -1 : 1),
  }))
  const presets = ['Breakfast', 'Dinner', 'Drinks', 'Laundry', 'Airport transfer', 'Extra bed']
  return (
    <Modal title="Add to the bill" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Type"><Select name="kind" options={{ extra: 'Extra (adds to bill)', discount: 'Discount (reduces bill)' }} /></Field>
        <Field label="Description"><Input name="description" required list="charge-presets" /></Field>
        <datalist id="charge-presets">{presets.map((p) => <option key={p} value={p} />)}</datalist>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Quantity"><Input name="quantity" type="number" min="0.01" step="0.01" defaultValue="1" /></Field>
          <Field label="Price each (USD)"><Input name="unit_usd" type="number" min="0" step="0.01" required /></Field>
        </div>
        <Button type="submit" className="w-full" disabled={act.busy}>Add</Button>
      </Form>
    </Modal>
  )
}

function PaymentModal({ booking, hotel, balance, onClose }) {
  const rate = Number(hotel.exchange_rate)
  const [currency, setCurrency] = useState('USD')
  const due = Math.max(balance, 0)
  const act = useAction((f) => write.addPayment(hotel.id, booking.id, {
    amount: Number(f.get('amount')), currency, exchange_rate: rate,
    method: f.get('method'), reference: f.get('reference') || null,
  }))
  return (
    <Modal title="Take payment" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Notice tone="blue">Due: <strong>{usd(due)}</strong> · {ssp(due * rate)} <span className="text-xs">(rate {rate.toLocaleString()} SSP per USD)</span></Notice>
        <Tabs label="Currency" value={currency} onChange={setCurrency} tabs={[
          { value: 'USD', label: 'US dollars' },
          { value: 'SSP', label: 'South Sudanese pounds' },
        ]} />
        <Field label={`Amount (${currency})`}>
          <Input key={currency} name="amount" type="number" min="0.01" step="any" required
            defaultValue={due ? (currency === 'USD' ? due.toFixed(2) : Math.round(due * rate)) : ''} />
        </Field>
        <Field label="Method"><Select name="method" options={METHODS} defaultValue="cash" /></Field>
        <Field label="Reference" hint="Mobile money transaction ID or bank reference"><Input name="reference" /></Field>
        <Button type="submit" className="w-full" disabled={act.busy} icon="fa-check">Record payment</Button>
      </Form>
    </Modal>
  )
}

function GuestModal({ guest, onClose }) {
  const act = useAction((f) => write.updateGuest(guest.id, {
    full_name: f.get('full_name'), phone: f.get('phone') || null, email: f.get('email') || null,
    nationality: f.get('nationality') || null, notes: f.get('notes') || null,
  }))
  return (
    <Modal title="Guest details" onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error}>
        <Field label="Full name"><Input name="full_name" defaultValue={guest.full_name} required /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone"><Input name="phone" type="tel" defaultValue={guest.phone ?? ''} /></Field>
          <Field label="Email"><Input name="email" type="email" defaultValue={guest.email ?? ''} /></Field>
        </div>
        <Field label="Nationality"><Input name="nationality" defaultValue={guest.nationality ?? ''} /></Field>
        <Field label="Notes" hint="Preferences, allergies, VIP…"><Input name="notes" defaultValue={guest.notes ?? ''} /></Field>
        <Button type="submit" className="w-full" disabled={act.busy}>Save</Button>
      </Form>
    </Modal>
  )
}
