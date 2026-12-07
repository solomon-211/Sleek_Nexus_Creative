// Hotel profile, exchange rate, check-out time, invoice footer, and adding
// another property (multi-property owners).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { write, useAction } from '../lib/api'
import { Button, Card, Field, Form, Input, Modal, PageHead, Textarea, Notice } from '../ui'
import HotelPhotos from './HotelPhotos'

export default function Settings() {
  const { hotel, membership, refreshMemberships, setHotelId, has } = useSession()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  const [adding, setAdding] = useState(false)

  const save = useAction(async (f) => {
    await write.updateHotel(hotel.id, {
      name: f.get('name'), city: f.get('city') || null, address: f.get('address') || null,
      phone: f.get('phone') || null, email: f.get('email') || null,
      exchange_rate: Number(f.get('rate')), checkout_time: f.get('checkout'), invoice_footer: f.get('footer') || null,
      listed: f.get('listed') === 'on',
      slug: String(f.get('slug') ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || null,
      description: f.get('description') || null,
      amenities: String(f.get('amenities') ?? '').split(',').map((x) => x.trim()).filter(Boolean),
    })
    await refreshMemberships()
  })
  const add = useAction(async (f) => {
    const id = await write.createHotel({ name: f.get('name'), city: f.get('city'), fullName: membership.full_name, phone: membership.phone })
    await refreshMemberships()
    setHotelId(id)
    navigate(window.location.pathname.startsWith('/sncinn/owner') ? '/sncinn/owner/rooms' : '/sncinn/app/rooms')
  })

  return (
    <>
      <PageHead eyebrow="Management" title="Settings" actions={has('multi_property') && <Button variant="outline" icon="fa-plus" onClick={() => setAdding(true)}>Add another property</Button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Hotel details" className="lg:col-span-2">
          <Form key={hotel.id} busy={save.busy} error={save.error} onSubmit={async (f) => { setSaved(false); if ((await save.run(f)).ok) setSaved(true) }}>
            {saved && <Notice tone="green">Saved.</Notice>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Hotel name" className="sm:col-span-2"><Input name="name" defaultValue={hotel.name} required /></Field>
              <Field label="City"><Input name="city" defaultValue={hotel.city ?? ''} /></Field>
              <Field label="Phone"><Input name="phone" type="tel" defaultValue={hotel.phone ?? ''} /></Field>
              <Field label="Email"><Input name="email" type="email" defaultValue={hotel.email ?? ''} /></Field>
              <Field label="Address"><Input name="address" defaultValue={hotel.address ?? ''} /></Field>
              <Field label="Exchange rate (SSP per 1 USD)" hint="Used for new payments and SSP totals. Past payments keep the rate they were paid at.">
                <Input name="rate" type="number" min="1" step="0.0001" defaultValue={hotel.exchange_rate} required />
              </Field>
              <Field label="Check-out time"><Input name="checkout" type="time" defaultValue={hotel.checkout_time?.slice(0, 5)} required /></Field>
              <Field label="Invoice footer" className="sm:col-span-2" hint="E.g. bank details, tax number, thank-you message"><Textarea name="footer" defaultValue={hotel.invoice_footer ?? ''} /></Field>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-5">
              <label className="flex items-start gap-3">
                <input type="checkbox" name="listed" defaultChecked={hotel.listed} className="mt-1 h-5 w-5 rounded text-primary focus:ring-primary" />
                <span>
                  <span className="block font-semibold text-dark">List this hotel on the SNCInn website</span>
                  <span className="text-sm text-gray-600">Guests find you at sncinn and send booking requests straight to your calendar. Rates come from your room types.</span>
                </span>
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Web address" hint={`Your page: ${window.location.host}/sncinn/hotels/your-hotel`}><Input name="slug" defaultValue={hotel.slug ?? ''} placeholder="nile-breeze-hotel" /></Field>
                <Field label="Amenities" hint="Separate with commas"><Input name="amenities" defaultValue={(hotel.amenities ?? []).join(', ')} placeholder="Free Wi-Fi, 24-hour power, Restaurant" /></Field>
                <Field label="About the hotel" className="sm:col-span-2"><Textarea name="description" defaultValue={hotel.description ?? ''} /></Field>
              </div>
              {hotel.listed && hotel.slug && <a href={`/sncinn/hotels/${hotel.slug}`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#A8420B]">View your public page →</a>}
            </div>
            <Button type="submit" disabled={save.busy}>Save changes</Button>
          </Form>
        </Card>
      </div>
      <div className="mt-6"><HotelPhotos key={hotel.id} /></div>

      {adding && (
        <Modal title="Add another property" onClose={() => setAdding(false)}>
          <Form busy={add.busy} error={add.error} onSubmit={(f) => add.run(f)}>
            <p className="text-sm text-gray-600">You will be its owner. Switch between properties from the menu.</p>
            <Field label="Hotel name"><Input name="name" required /></Field>
            <Field label="City"><Input name="city" /></Field>
            <Button type="submit" className="w-full" disabled={add.busy}>Add property</Button>
          </Form>
        </Modal>
      )}
    </>
  )
}
