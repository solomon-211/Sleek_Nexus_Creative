// Settings → Photos: the advert pictures guests see on the hotel's SNCInn page.
// Upload rooms, the restaurant, services, the compound…; say what each shows and,
// for a room or a service, which one, so it appears on that room's or service's
// card. The first photo is the cover. Photos need a connection to upload.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useOnline, useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { PHOTO_CATEGORIES } from '../lib/format'
import { Button, Card, Empty, Notice } from '../ui'

export default function HotelPhotos() {
  const { hotel, refreshMemberships } = useSession()
  const online = useOnline()
  const [photos, setPhotos] = useState(hotel.photos ?? [])
  const [dirty, setDirty] = useState(false)
  const [filter, setFilter] = useState('all')
  const types = useQuery(`room-types:${hotel.id}`, () => read.roomTypes(hotel.id))
  const services = useQuery(`services:${hotel.id}`, () => read.services(hotel.id))

  const upload = useAction(async (files) => {
    const added = []
    for (const file of files) added.push({ url: await write.uploadHotelPhoto(hotel.id, file), caption: '' })
    const next = [...photos, ...added]
    setPhotos(next)
    await write.updateHotel(hotel.id, { photos: next })
    await refreshMemberships()
  })
  const save = useAction(async () => {
    await write.updateHotel(hotel.id, { photos })
    await refreshMemberships()
    setDirty(false)
  })

  const change = (next) => { setPhotos(next); setDirty(true) }
  const edit = (i, patch) => change(photos.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const setCategory = (i, category) => edit(i, { category: category || undefined, room: undefined, service: undefined })
  const counts = photos.reduce((n, p) => ({ ...n, [p.category ?? 'other']: (n[p.category ?? 'other'] ?? 0) + 1 }), {})
  const roomNames = (types.data ?? []).map((t) => t.name)
  const serviceNames = (services.data ?? []).map((x) => x.name)
  const move = (i, to) => { const n = [...photos]; const [p] = n.splice(i, 1); n.splice(to, 0, p); change(n) }

  return (
    <Card title="Photos" subtitle="Advert pictures for your SNCInn page. Say what each photo shows; room and service photos appear on that room's or service's card. The first photo is the cover."
      actions={<>
        {dirty && <Button size="sm" onClick={save.run} disabled={save.busy}>Save changes</Button>}
        <label className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-dark ${!online || upload.busy ? 'pointer-events-none opacity-50' : 'hover:bg-dark hover:text-white'}`}>
          <i className="fas fa-camera text-[0.7rem]" aria-hidden="true" /> {upload.busy ? 'Uploading…' : 'Add photos'}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!online || upload.busy}
            onChange={(e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) upload.run(files) }} />
        </label>
      </>}>
      {(upload.error || save.error) && <div className="mb-4"><Notice>{upload.error || save.error}</Notice></div>}
      {!online && <div className="mb-4"><Notice tone="yellow">Uploading photos needs an internet connection.</Notice></div>}
      {photos.length === 0 ? (
        <Empty icon="fa-images" title="No photos yet">Add pictures of each room type, the restaurant, your services and the compound. Guests book what they can see.</Empty>
      ) : (
        <>
        <div className="mb-4 flex flex-wrap gap-2">
          {[['all', 'All', photos.length], ...Object.entries(PHOTO_CATEGORIES).map(([id, c]) => [id, c.label, counts[id] ?? 0]), ['other', 'Not sorted', counts.other ?? 0]].map(([id, label, n]) => (
            (id === 'all' || n > 0 || id in PHOTO_CATEGORIES) && (
              <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === id ? 'border-dark bg-dark text-white' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                {label} <span className={filter === id ? 'text-white/60' : 'text-gray-400'}>{n}</span>
              </button>
            )
          ))}
        </div>
        {Object.keys(PHOTO_CATEGORIES).some((id) => !counts[id]) && (
          <p className="mb-4 text-sm text-gray-500">Still missing: {Object.entries(PHOTO_CATEGORIES).filter(([id]) => !counts[id]).map(([, c]) => c.label).join(', ')}.</p>
        )}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, i) => (filter === 'all' || (p.category ?? 'other') === filter) && (
            <li key={p.url} className="overflow-hidden card-still">
              <div className="relative">
                <img src={p.url} alt={p.caption || `Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                {p.category && PHOTO_CATEGORIES[p.category] && <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-dark/75 px-2.5 py-0.5 text-[0.7rem] font-semibold text-white"><i className={`fas ${PHOTO_CATEGORIES[p.category].icon}`} aria-hidden="true" />{p.room || p.service || PHOTO_CATEGORIES[p.category].label}</span>}
                {i === 0 && <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wider text-dark">Cover</span>}
              </div>
              <div className="space-y-2 p-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block"><span className="mb-0.5 block text-[0.7rem] font-semibold text-gray-500">Shows</span>
                    <select value={p.category ?? ''} onChange={(e) => setCategory(i, e.target.value)} className="w-full rounded-lg border-gray-200 py-1.5 text-sm focus:border-primary focus:ring-primary">
                      <option value="">Other</option>
                      {Object.entries(PHOTO_CATEGORIES).map(([id, c]) => <option key={id} value={id}>{c.label}</option>)}
                    </select></label>
                  {p.category === 'rooms' && (
                    <label className="block"><span className="mb-0.5 block text-[0.7rem] font-semibold text-gray-500">Which room</span>
                      <select value={p.room ?? ''} onChange={(e) => edit(i, { room: e.target.value || undefined })} className="w-full rounded-lg border-gray-200 py-1.5 text-sm focus:border-primary focus:ring-primary">
                        <option value="">Any room</option>
                        {roomNames.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select></label>
                  )}
                  {(p.category === 'services' || p.category === 'dining') && (
                    <label className="block"><span className="mb-0.5 block text-[0.7rem] font-semibold text-gray-500">Which service</span>
                      <select value={p.service ?? ''} onChange={(e) => edit(i, { service: e.target.value || undefined })} className="w-full rounded-lg border-gray-200 py-1.5 text-sm focus:border-primary focus:ring-primary">
                        <option value="">General</option>
                        {serviceNames.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select></label>
                  )}
                </div>
                <input value={p.caption ?? ''} onChange={(e) => edit(i, { caption: e.target.value })}
                  placeholder="Caption, e.g. Deluxe room, garden view" aria-label={`Caption for photo ${i + 1}`}
                  className="w-full rounded-lg border-gray-200 text-sm focus:border-primary focus:ring-primary" />
                <div className="flex flex-wrap gap-1.5">
                  {i > 0 && <Button size="sm" variant="ghost" onClick={() => move(i, 0)}>Make cover</Button>}
                  {i > 0 && <Button size="sm" variant="ghost" icon="fa-arrow-left" onClick={() => move(i, i - 1)}><span className="sr-only">Move earlier</span></Button>}
                  {i < photos.length - 1 && <Button size="sm" variant="ghost" icon="fa-arrow-right" onClick={() => move(i, i + 1)}><span className="sr-only">Move later</span></Button>}
                  <Button size="sm" variant="ghost" icon="fa-trash-can" className="ml-auto text-red-600" onClick={() => window.confirm('Remove this photo?') && change(photos.filter((_, j) => j !== i))}><span className="sr-only">Remove</span></Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </Card>
  )
}
