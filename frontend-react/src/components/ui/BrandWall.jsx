import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Img from './Img'
import MarqueeGallery from './MarqueeGallery'

/**
 * BrandWall — the brand showcase as a moving gallery wall.
 *
 * Two slightly tilted rows drift in opposite directions on their own. Hovering
 * a row pauses it; a tile lifts and shows its title. Clicking a tile opens a
 * viewer with the full piece, its story, and previous/next controls (arrow
 * keys and Esc work too).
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

  // The second row starts from the other end, so the two rows never line up.
  const rowTwo = [...items].reverse()

  return (
    <>
      {/* The tilt is on a wider-than-screen band, so its corners stay off screen. */}
      <div className="-rotate-2 -mx-[5vw] w-[110vw] space-y-6">
        <MarqueeGallery speed={45}>
          {items.map((item, i) => (
            <Tile key={item.title} item={item} index={i} onOpen={() => setOpenIndex(i)} />
          ))}
        </MarqueeGallery>
        <MarqueeGallery speed={55} reverse>
          {rowTwo.map((item, i) => (
            <Tile
              key={item.title}
              item={item}
              index={i + 1}
              onOpen={() => setOpenIndex(items.length - 1 - i)}
            />
          ))}
        </MarqueeGallery>
      </div>

      <p className="mt-10 text-center text-xs font-semibold uppercase tracking-widest text-white/60">
        Hover to pause · Click any piece to see it up close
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

// Studio backdrops the cut-out products sit on, rotated tile to tile so the
// wall has rhythm. Light enough for black garments, warm enough for white ones.
const BACKDROPS = [
  'radial-gradient(circle at 50% 38%, #FFFFFF 0%, #FFE9D6 55%, #FBD3B0 100%)', // warm peach
  'radial-gradient(circle at 50% 38%, #FFFFFF 0%, #E6EEF3 55%, #C9D8E2 100%)', // cool mist
  'radial-gradient(circle at 50% 38%, #FFFFFF 0%, #F3EEE6 55%, #E2D6C4 100%)', // sand
]

function Tile({ item, index, onOpen }) {
  const { src, title, category } = item
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View ${title}`}
      style={{ backgroundImage: BACKDROPS[index % BACKDROPS.length] }}
      className={`group relative flex-shrink-0 w-[200px] sm:w-[240px] aspect-[3/4] ${index % 2 ? 'mt-8' : ''}
        rounded-[1.75rem] overflow-hidden text-left ring-1 ring-white/20
        shadow-[0_14px_34px_rgba(0,0,0,0.3)] transition-all duration-500
        hover:-translate-y-2 hover:shadow-[0_28px_60px_rgba(0,0,0,0.45)]
        focus-visible:outline focus-visible:outline-4 focus-visible:outline-primary`}
    >
      {/* Floor shadow, so the product looks like it stands on the backdrop. */}
      <span aria-hidden="true" className="absolute bottom-[9%] left-1/2 h-5 w-3/5 -translate-x-1/2 rounded-[50%] bg-black/25 blur-md transition-all duration-500 group-hover:w-1/2 group-hover:bg-black/15" />

      <Img
        src={src}
        alt=""
        sizes="240px"
        loading="lazy"
        draggable={false}
        className="relative h-full w-full object-contain p-2 drop-shadow-[0_14px_14px_rgba(0,0,0,0.22)] transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:scale-[1.08] select-none"
      />

      <span className="absolute top-3 left-3 rounded-full bg-dark/90 px-3 py-1 text-[0.6rem] font-bold uppercase tracking-widest text-white">
        {category}
      </span>

      {/* Title slides up on hover / keyboard focus. */}
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-dark via-dark/85 to-transparent px-4 pb-4 pt-12
        translate-y-full transition-transform duration-500 group-hover:translate-y-0 group-focus-visible:translate-y-0">
        <span className="font-heading font-bold text-white leading-tight">{title}</span>
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-dark">
          <i className="fas fa-expand text-sm" aria-hidden="true" />
        </span>
      </span>
    </button>
  )
}

function Viewer({ items, index, onChange, onClose }) {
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
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog" aria-modal="true" aria-label={item.title}
    >
      <motion.div
        className="relative grid max-h-[94vh] w-full max-w-5xl overflow-y-auto overflow-x-hidden rounded-3xl bg-dark shadow-2xl md:grid-cols-[1.25fr_1fr] md:overflow-hidden"
        initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* The piece, on its studio backdrop. Swipe left/right on touch screens. */}
        <div
          className="relative h-[52vh] overflow-hidden transition-[background-image] duration-500 md:h-[min(640px,88vh)]"
          style={{ backgroundImage: BACKDROPS[index % BACKDROPS.length] }}
        >
          <span aria-hidden="true" className="absolute bottom-[7%] left-1/2 h-8 w-1/2 -translate-x-1/2 rounded-[50%] bg-black/25 blur-xl" />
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
                className="pointer-events-none h-full w-full select-none object-contain p-5 sm:p-8 drop-shadow-[0_26px_26px_rgba(0,0,0,0.28)]"
              />
            </motion.div>
          </AnimatePresence>

          <span className="absolute left-4 top-4 rounded-full bg-dark/90 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-widest text-white">
            {item.category}
          </span>
        </div>

        {/* The story, controls, and every other piece to jump to. */}
        <div className="flex flex-col p-6 text-white sm:p-8">
          <p className="font-heading text-sm font-bold tracking-widest text-white/50">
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
                style={{ backgroundImage: BACKDROPS[i % BACKDROPS.length] }}
                className={`aspect-[3/4] overflow-hidden rounded-lg transition-all duration-300 ${i === index ? 'ring-2 ring-primary ring-offset-2 ring-offset-dark' : 'opacity-50 hover:opacity-100'}`}>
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
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-dark shadow transition-colors hover:bg-primary">
          <i className="fas fa-times" aria-hidden="true" />
        </button>
      </motion.div>
    </motion.div>
  )
}
