// Services & prices: what the hotel offers beyond the room (meals, laundry,
// airport pickup...). The same page for the owner and the manager. Shown on
// the public website and ordered by guests from their own account; the
// orders themselves arrive in Requests & orders, and a delivered one goes on
// the guest's bill automatically.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { SERVICE_CATEGORIES, usd } from '../lib/format'
import { Badge, Button, Card, Empty, Field, Form, Input, Loading, Modal, Notice, PageHead, Select, Textarea } from '../ui'

export default function Services({ owner = false }) {
  const { hotel, can } = useSession()
  const list = useQuery(`services:${hotel.id}`, () => read.services(hotel.id))
  const [editing, setEditing] = useState(null) // a service, or {} for a new one
  const act = useAction((fn) => fn())
  const canEdit = can('owner', 'manager')

  if (list.loading) return <Loading />
  const services = list.data ?? []

  return (
    <>
      <PageHead
        eyebrow={owner ? 'Your hotel' : 'Guest services'}
        title="Services & prices"
        subtitle="Everything the hotel offers beyond the room. Available services appear on the hotel's website and in every guest's account; guests' orders arrive in Requests & orders."
        actions={canEdit && <Button icon="fa-plus" onClick={() => setEditing({})}>Add a service</Button>}
      />
      {act.error && <div className="mb-4"><Notice>{act.error}</Notice></div>}

      {services.length === 0 ? (
        <Card><Empty icon="fa-concierge-bell" title="No services yet">Add breakfast, laundry, airport pickup... whatever your hotel offers.</Empty></Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(SERVICE_CATEGORIES).filter(([k]) => services.some((s) => s.category === k)).map(([k, c]) => (
            <Card key={k} title={c.label} icon={c.icon} padded={false}>
              <ul className="divide-y divide-gray-100">
                {services.filter((s) => s.category === k).map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{s.name} {!s.available && <Badge tone="gray">Hidden</Badge>}</p>
                      {s.description && <p className="text-sm text-gray-500">{s.description}</p>}
                    </div>
                    <p className="text-right font-heading font-black">{s.price_usd == null ? <span className="text-sm font-semibold text-gray-500">Price on request</span> : usd(s.price_usd)}
                      {s.unit && <span className="block text-xs font-medium text-gray-500">{s.unit}</span>}</p>
                    {canEdit && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" icon={s.available ? 'fa-eye' : 'fa-eye-slash'} title={s.available ? 'Offered: click to hide' : 'Hidden: click to offer'}
                          disabled={act.busy} onClick={() => act.run(() => write.updateService(s.id, { available: !s.available }))}><span className="sr-only">{s.available ? 'Hide' : 'Offer'}</span></Button>
                        <Button size="sm" variant="ghost" icon="fa-pen" onClick={() => setEditing(s)}><span className="sr-only">Edit</span></Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {editing && <ServiceForm hotel={hotel} service={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ServiceForm({ hotel, service, onClose }) {
  const isNew = !service.id
  const act = useAction(async (f) => {
    const price = String(f.get('price') ?? '').trim()
    const v = {
      name: String(f.get('name')).trim(), category: f.get('category'), description: String(f.get('description') ?? '').trim() || null,
      price_usd: price === '' ? null : Number(price), unit: String(f.get('unit') ?? '').trim() || null,
    }
    return isNew ? write.addService(hotel.id, { ...v, available: true, sort: 100 }) : write.updateService(service.id, v)
  })
  const remove = useAction(() => write.deleteService(service.id))
  return (
    <Modal title={isNew ? 'Add a service' : `Edit ${service.name}`} onClose={onClose}>
      <Form onSubmit={async (f) => { if ((await act.run(f)).ok) onClose() }} busy={act.busy} error={act.error || remove.error}>
        <Field label="Name"><Input name="name" required maxLength={80} defaultValue={service.name} placeholder="e.g. Airport pickup" /></Field>
        <Field label="Category"><Select name="category" defaultValue={service.category ?? 'other'} options={Object.fromEntries(Object.entries(SERVICE_CATEGORIES).map(([k, c]) => [k, c.label]))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price (USD)" hint="Leave empty for 'price on request'"><Input name="price" type="number" min="0" step="0.01" defaultValue={service.price_usd ?? ''} /></Field>
          <Field label="Per" hint="e.g. per trip, per kg"><Input name="unit" maxLength={30} defaultValue={service.unit ?? ''} /></Field>
        </div>
        <Field label="Description"><Textarea name="description" maxLength={500} defaultValue={service.description ?? ''} /></Field>
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={act.busy}>{isNew ? 'Add service' : 'Save'}</Button>
          {!isNew && <Button type="button" variant="ghost" className="ml-auto text-red-600" disabled={remove.busy}
            onClick={async () => { if (window.confirm(`Remove ${service.name}?`) && (await remove.run()).ok) onClose() }}>Remove</Button>}
        </div>
      </Form>
    </Modal>
  )
}
