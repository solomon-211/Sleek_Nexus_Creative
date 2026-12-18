// A hotel's photos on its public page: tabs by what they show (rooms, the
// restaurant, services…), a mosaic with the first photo large, and a
// full-screen viewer with captions, arrow keys and Esc. The viewer is also
// opened from a room's or a service's card.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, Camera } from '../icons'
import { PHOTO_CATEGORIES } from '../lib/format'

/** Full-screen photo viewer. `photos` to show, `start` index, `onClose`. */
export function PhotoViewer({ photos, start = 0, onClose, title }) {
  const [i, setI] = useState(start)
  const count = photos.length

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((n) => (n + 1) % count)
      if (e.key === 'ArrowLeft') setI((n) => (n - 1 + count) % count)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [count, onClose])

  const p = photos[i]
  return createPortal(
    <div className="fixed inset-0 z-[10003] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={`${title} photos`}>
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <span className="text-sm text-white/70">{title} · {i + 1} / {count}</span>
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close"><X size={22} aria-hidden="true" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-16">
        <img src={p.url} alt={p.caption || `${title}, photo ${i + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
        {count > 1 && <>
          <button type="button" onClick={() => setI((i - 1 + count) % count)} className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4" aria-label="Previous photo"><ChevronLeft size={24} aria-hidden="true" /></button>
          <button type="button" onClick={() => setI((i + 1) % count)} className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4" aria-label="Next photo"><ChevronRight size={24} aria-hidden="true" /></button>
        </>}
      </div>
      {p.caption && <p className="px-4 pb-6 text-center text-sm text-white/80">{p.caption}</p>}
    </div>,
    document.body,
  )
}

export default function PhotoGallery({ photos, hotelName, demo }) {
  const [tab, setTab] = useState('all')
  const [open, setOpen] = useState(null)

  // Only the tabs that have photos; "All" first.
  const tabs = Object.entries(PHOTO_CATEGORIES).filter(([id]) => photos.some((p) => p.category === id))
  const shownAll = tab === 'all' ? photos : photos.filter((p) => p.category === tab)
  const count = shownAll.length

  if (photos.length === 0) {
    return (
      <div className="mt-4 grid gap-2 sm:grid-cols-4 sm:grid-rows-2">
        {/* Empty frames in the shape the gallery will take, so the page reads as
            ready for pictures rather than broken. */}
        {[['rooms', 'Rooms'], ['dining', 'Restaurant & bar'], ['grounds', 'Compound'], ['services', 'Services'], ['events', 'Events']].map(([id, label], i) => (
          <div key={id} className={`flex flex-col items-center justify-center gap-2 rounded-2xl bg-gray-100 text-gray-400 ${i === 0 ? 'aspect-[16/10] sm:col-span-2 sm:row-span-2 sm:aspect-auto' : 'hidden aspect-[4/3] sm:flex'}`}>
            <i className={`fas ${PHOTO_CATEGORIES[id].icon} ${i === 0 ? 'text-3xl' : 'text-xl'}`} aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
          </div>
        ))}
        <p className="flex items-center gap-2 text-sm text-gray-500 sm:col-span-4"><Camera size={16} aria-hidden="true" /> Photos of the rooms, restaurant and compound are coming soon.</p>
      </div>
    )
  }

  // First photo large, up to four more beside it; the last tile shows "+N".
  const shown = shownAll.slice(0, 5)
  return (
    <>
      {tabs.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Photos by place">
          {[['all', { label: 'All', icon: 'fa-images' }], ...tabs].map(([id, c]) => {
            const n = id === 'all' ? photos.length : photos.filter((p) => p.category === id).length
            return (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${tab === id ? 'border-dark bg-dark text-white' : 'border-gray-200 bg-white text-dark hover:border-gray-300'}`}>
                <i className={`fas ${c.icon} text-xs ${tab === id ? 'text-primary' : 'text-gray-400'}`} aria-hidden="true" />{c.label}
                <span className={tab === id ? 'text-white/60' : 'text-gray-400'}>{n}</span>
              </button>
            )
          })}
        </div>
      )}
      <div className={`mt-4 grid gap-2 overflow-hidden rounded-2xl ${count > 1 ? 'sm:grid-cols-4 sm:grid-rows-2' : ''}`}>
        {shown.map((p, i) => (
          <button key={p.url} type="button" onClick={() => setOpen(i)}
            className={`group relative overflow-hidden bg-gray-100 ${i === 0 && count > 1 ? 'sm:col-span-2 sm:row-span-2' : ''} ${i === 0 ? 'aspect-[16/10]' : 'hidden aspect-[4/3] sm:block'}`}
            aria-label={`Open photo ${i + 1} of ${count}${p.caption ? `: ${p.caption}` : ''}`}>
            <img src={p.url} alt={p.caption || `${hotelName}, photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            {i === shown.length - 1 && count > shown.length && (
              <span className="absolute inset-0 flex items-center justify-center bg-dark/60 font-heading text-2xl font-black text-white">+{count - shown.length}</span>
            )}
            {p.caption && (i === 0 || count <= 2) && <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-full bg-dark/75 px-3 py-1 text-xs font-semibold text-white">{p.caption}</span>}
          </button>
        ))}
      </div>
      {count > 1 && <button type="button" onClick={() => setOpen(0)} className="mt-3 text-sm font-semibold text-[#A8420B] hover:underline">View all {count} photos</button>}
      {demo && photos.length < 3 && <p className="mt-3 text-xs text-gray-500">Demo hotel: each hotel adds its own photos of rooms, the restaurant, services and the compound from Settings → Photos.</p>}

      {open !== null && <PhotoViewer photos={shownAll} start={open} title={hotelName} onClose={() => setOpen(null)} />}
    </>
  )
}
