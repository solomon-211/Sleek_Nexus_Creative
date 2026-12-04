// A hotel's photos on its public page: a mosaic (the cover large) and a
// full-screen viewer with captions, arrow keys and Esc.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, Camera } from 'lucide-react'

export default function PhotoGallery({ photos, hotelName, demo }) {
  const [open, setOpen] = useState(null)
  const count = photos.length

  useEffect(() => {
    if (open === null) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % count)
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + count) % count)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, count])

  if (count === 0) {
    return (
      <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 px-6 py-10 text-center text-gray-500">
        <Camera size={28} aria-hidden="true" />
        <p className="mt-2 text-sm">Photos of the rooms and compound are coming soon.</p>
      </div>
    )
  }

  // Cover large, up to four more beside it; the last tile shows "+N".
  const shown = photos.slice(0, 5)
  return (
    <>
      <div className={`mt-4 grid gap-2 overflow-hidden rounded-2xl ${count > 1 ? 'sm:grid-cols-4 sm:grid-rows-2' : ''}`} style={{ height: count > 1 ? undefined : 'auto' }}>
        {shown.map((p, i) => (
          <button key={p.url} type="button" onClick={() => setOpen(i)}
            className={`group relative overflow-hidden bg-gray-100 ${i === 0 && count > 1 ? 'sm:col-span-2 sm:row-span-2' : ''} ${i === 0 ? 'aspect-[16/10]' : 'hidden aspect-[4/3] sm:block'}`}
            aria-label={`Open photo ${i + 1} of ${count}${p.caption ? `: ${p.caption}` : ''}`}>
            <img src={p.url} alt={p.caption || `${hotelName}, photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            {i === shown.length - 1 && count > shown.length && (
              <span className="absolute inset-0 flex items-center justify-center bg-dark/60 font-heading text-2xl font-black text-white">+{count - shown.length}</span>
            )}
            {i === 0 && p.caption && <span className="absolute bottom-3 left-3 rounded-full bg-dark/75 px-3 py-1 text-xs font-semibold text-white">{p.caption}</span>}
          </button>
        ))}
      </div>
      {count > 1 && <button type="button" onClick={() => setOpen(0)} className="mt-3 text-sm font-semibold text-[#A8420B] hover:underline">View all {count} photos</button>}
      {demo && count < 3 && <p className="mt-3 text-xs text-gray-500">Demo hotel: each hotel uploads its own room and compound photos from Settings.</p>}

      {open !== null && createPortal(
        <div className="fixed inset-0 z-[10003] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={`${hotelName} photos`}>
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <span className="text-sm text-white/70">{open + 1} / {count}</span>
            <button type="button" onClick={() => setOpen(null)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close"><X size={22} aria-hidden="true" /></button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-4 sm:px-16">
            <img src={photos[open].url} alt={photos[open].caption || `${hotelName}, photo ${open + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
            {count > 1 && <>
              <button type="button" onClick={() => setOpen((open - 1 + count) % count)} className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4" aria-label="Previous photo"><ChevronLeft size={24} aria-hidden="true" /></button>
              <button type="button" onClick={() => setOpen((open + 1) % count)} className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4" aria-label="Next photo"><ChevronRight size={24} aria-hidden="true" /></button>
            </>}
          </div>
          {photos[open].caption && <p className="px-4 pb-6 text-center text-sm text-white/80">{photos[open].caption}</p>}
        </div>,
        document.body,
      )}
    </>
  )
}
