// Settings → Photos: the pictures guests see on the hotel's SNCInn page.
// Upload rooms, the compound, the restaurant…; add captions; the first photo
// is the cover. Photos need a connection to upload.
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useOnline } from '../lib/offline'
import { write, useAction } from '../lib/api'
import { Button, Card, Empty, Notice } from '../ui'

export default function HotelPhotos() {
  const { hotel, refreshMemberships } = useSession()
  const online = useOnline()
  const [photos, setPhotos] = useState(hotel.photos ?? [])
  const [dirty, setDirty] = useState(false)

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
  const move = (i, to) => { const n = [...photos]; const [p] = n.splice(i, 1); n.splice(to, 0, p); change(n) }

  return (
    <Card title="Photos" subtitle="Rooms, the compound, the restaurant: what guests see on your SNCInn page. The first photo is the cover."
      actions={<>
        {dirty && <Button size="sm" onClick={save.run} disabled={save.busy}>Save captions & order</Button>}
        <label className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-dark ${!online || upload.busy ? 'pointer-events-none opacity-50' : 'hover:bg-[#ff8f45]'}`}>
          <i className="fas fa-camera text-[0.7rem]" aria-hidden="true" /> {upload.busy ? 'Uploading…' : 'Add photos'}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={!online || upload.busy}
            onChange={(e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) upload.run(files) }} />
        </label>
      </>}>
      {(upload.error || save.error) && <div className="mb-4"><Notice>{upload.error || save.error}</Notice></div>}
      {!online && <div className="mb-4"><Notice tone="yellow">Uploading photos needs an internet connection.</Notice></div>}
      {photos.length === 0 ? (
        <Empty icon="fa-images" title="No photos yet">Add pictures of your rooms, the compound and the restaurant. Hotels with photos get more booking requests.</Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.url} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_8px_24px_rgba(16,24,40,0.08)]">
              <div className="relative">
                <img src={p.url} alt={p.caption || `Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                {i === 0 && <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wider text-dark">Cover</span>}
              </div>
              <div className="space-y-2 p-3">
                <input value={p.caption ?? ''} onChange={(e) => change(photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))}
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
      )}
    </Card>
  )
}
