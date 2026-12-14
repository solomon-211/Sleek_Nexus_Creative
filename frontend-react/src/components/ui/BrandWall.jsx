import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Img from './Img'
import MarqueeGallery from './MarqueeGallery'
import TilePicture from './TilePicture'
import { TONES } from '../../lib/catalog'

/**
 * BrandWall — the brand showcase: one row of work cards that moves across the
 * page on its own and pauses while hovered. Clicking a card opens a viewer with
 * the whole image, its story, thumbnails of every piece, and previous/next
 * controls (arrow keys, swipe and Esc work too).
 *
 * `items` is a list of { src, title, category, desc } (see brandWork in
 * lib/work-data.js).
 */
export default function BrandWall({ items }) {
  const [openIndex, setOpenIndex] = useState(() => {
    // ?piece=N opens the viewer on that piece, so a piece can be linked to directly.
    const n = Number(new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('piece'))
    return Number.isInteger(n) && n >= 1 && n <= items.length ? n - 1 : null
  })

  return (
    <>
      <MarqueeGallery speed={40}>
        {items.map((item, i) => (
          <Card key={item.title} item={item} onOpen={() => setOpenIndex(i)} />
        ))}
      </MarqueeGallery>

      <p className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-muted">
        <i className="fas fa-expand" aria-hidden="true" /> Click any piece to see the full image
      </p>

      {/* Portalled to <body>: the page wrapper is animated with transforms, which
          would otherwise pin this "fixed" overlay to the page instead of the screen. */}
      {createPortal(
        <AnimatePresence>
          {openIndex !== null && (
            <Viewer items={items} index={openIndex} onChange={setOpenIndex} onClose={() => setOpenIndex(null)} />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

function Card({ item, onOpen }) {
  const { src, title, category, desc, tone } = item
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View ${title}`}
      className="group bg-white rounded-3xl overflow-hidden text-left w-[17.5rem] sm:w-[20rem] flex-shrink-0
        focus-visible:outline focus-visible:outline-4 focus-visible:outline-primary"
    >
      <div className={`relative h-64 overflow-hidden sm:h-72 ${TONES[tone].bg}`}>
        <TilePicture src={src} sizes="320px" className="transition-transform duration-300 group-hover:scale-[1.04]" />
      </div>
      <div className="p-5">
        <span className="text-[0.95rem] text-muted">{category}</span>
        <h3 className="font-heading font-bold text-lg text-dark mt-1 mb-2">{title}</h3>
        <p className="text-muted text-sm leading-relaxed">{desc}</p>
      </div>
    </button>
  )
}

export function Viewer({ items, index, onChange, onClose }) {
  const item = items[index]
  const count = items.length
  const go = useCallback((step) => onChange((index + step + count) % count), [index, count, onChange])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [go, onClose])

  return (
    <motion.div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-[#13232D]/90 p-3 sm:p-6"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog" aria-modal="true" aria-label={item.title}
    >
      <motion.div
        className="relative grid max-h-[94vh] w-full max-w-5xl overflow-y-auto overflow-x-hidden rounded-3xl bg-dark md:grid-cols-[1.25fr_1fr]"
        initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* The piece, on its studio backdrop. Swipe left/right on touch screens. */}
        <div
          className={`relative h-[52vh] overflow-hidden transition-colors duration-500 md:h-[min(40rem,88vh)] ${TONES[item.tone].bg}`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={item.src}
              className="relative h-full w-full cursor-grab active:cursor-grabbing"
              initial={{ opacity: 0, scale: 0.9, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.4}
              onDragEnd={(_, { offset }) => { if (offset.x < -60) go(1); else if (offset.x > 60) go(-1) }}
            >
              <Img
                src={item.src}
                alt={item.title}
                sizes="(min-width: 768px) 560px, 100vw"
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-contain p-5 sm:p-8"
              />
            </motion.div>
          </AnimatePresence>

          <span className="absolute left-4 top-4 rounded-full bg-dark/90 px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
            {item.category}
          </span>
        </div>

        {/* The story, controls, and every other piece to jump to. */}
        <div className="flex flex-col p-6 text-white sm:p-8">
          <p className="font-heading text-[0.95rem] font-black text-white/50">
            <span className="text-primary">{String(index + 1).padStart(2, '0')}</span> / {String(count).padStart(2, '0')}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={item.title}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
              <span className="mt-6 block text-xs font-bold uppercase tracking-widest text-primary">{item.category}</span>
              <h3 className="mt-2 font-heading text-2xl font-black uppercase leading-tight sm:text-3xl">{item.title}</h3>
              <p className="mt-4 leading-relaxed text-white/75">{item.desc}</p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 grid grid-cols-6 gap-2" role="tablist" aria-label="All pieces">
            {items.map((it, i) => (
              <button key={it.title} type="button" role="tab" aria-selected={i === index} aria-label={it.title}
                onClick={() => onChange(i)}
                className={`${TONES[it.tone].bg} aspect-[3/4] overflow-hidden rounded-lg transition-all duration-300 ${i === index ? 'ring-2 ring-primary ring-offset-2 ring-offset-dark' : 'opacity-50 hover:opacity-100'}`}>
                <Img src={it.src} alt="" sizes="60px" draggable={false} className="h-full w-full object-contain p-0.5" />
              </button>
            ))}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            <button type="button" onClick={() => go(-1)} aria-label="Previous piece"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-dark">
              <i className="fas fa-arrow-left" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next piece"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-dark">
              <i className="fas fa-arrow-right" aria-hidden="true" />
            </button>
            <Link to="/get-started" onClick={onClose}
              className="ml-auto inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-dark transition-colors hover:bg-white">
              Start a project like this <i className="fas fa-arrow-right text-xs" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <button type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-dark shadow transition-colors hover:bg-primary">
          <i className="fas fa-times" aria-hidden="true" />
        </button>
      </motion.div>
    </motion.div>
  )
}
