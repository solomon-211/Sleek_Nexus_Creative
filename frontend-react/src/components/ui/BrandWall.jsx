import { useCallback, useEffect, useState } from 'react'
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
  const [openIndex, setOpenIndex] = useState(null)

  // The second row starts from the other end, so the two rows never line up.
  const rowTwo = [...items].reverse()

  return (
    <>
      {/* The tilt is on a wider-than-screen band, so its corners stay off screen. */}
      <div className="-rotate-2 -mx-[5vw] w-[110vw] space-y-6">
        <MarqueeGallery speed={45}>
          {items.map((item, i) => (
            <Tile key={item.title} item={item} wide={i % 2 === 1} onOpen={() => setOpenIndex(i)} />
          ))}
        </MarqueeGallery>
        <MarqueeGallery speed={55} reverse>
          {rowTwo.map((item, i) => (
            <Tile
              key={item.title}
              item={item}
              wide={i % 2 === 0}
              onOpen={() => setOpenIndex(items.length - 1 - i)}
            />
          ))}
        </MarqueeGallery>
      </div>

      <p className="mt-10 text-center text-xs font-semibold uppercase tracking-widest text-white/60">
        Hover to pause · Click any piece to see it up close
      </p>

      <AnimatePresence>
        {openIndex !== null && (
          <Viewer items={items} index={openIndex} onChange={setOpenIndex} onClose={() => setOpenIndex(null)} />
        )}
      </AnimatePresence>
    </>
  )
}

function Tile({ item, wide, onOpen }) {
  const { src, title, category } = item
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View ${title}`}
      className={`group relative flex-shrink-0 h-[220px] sm:h-[260px] ${wide ? 'w-[300px] sm:w-[360px]' : 'w-[220px] sm:w-[260px]'}
        rounded-2xl bg-white overflow-hidden text-left
        shadow-[0_12px_30px_rgba(0,0,0,0.25)] transition-all duration-500
        hover:-translate-y-2 hover:shadow-[0_24px_50px_rgba(0,0,0,0.4)]
        focus-visible:outline focus-visible:outline-4 focus-visible:outline-primary`}
    >
      <Img
        src={src}
        alt=""
        sizes="360px"
        loading="lazy"
        draggable={false}
        className="w-full h-full object-contain p-5 transition-transform duration-700 group-hover:scale-110 select-none"
      />

      <span className="absolute top-3 left-3 rounded-full bg-dark/90 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-widest text-white">
        {category}
      </span>

      {/* Title slides up on hover / keyboard focus. */}
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-dark via-dark/85 to-transparent px-4 pb-4 pt-10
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog" aria-modal="true" aria-label={item.title}
    >
      <motion.div
        className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-[3fr_2fr]"
        initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 10 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex h-[42vh] items-center justify-center bg-gray-50 md:h-[520px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={item.src}
              className="h-full w-full"
              initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25 }}
            >
              <Img src={item.src} alt={item.title} sizes="(min-width: 768px) 540px, 100vw" className="h-full w-full object-contain p-8" />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-col bg-dark p-6 text-white sm:p-8">
          <p className="font-heading text-sm font-bold tracking-widest text-white/50">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </p>
          <span className="mt-6 text-xs font-bold uppercase tracking-widest text-primary">{item.category}</span>
          <h3 className="mt-2 font-heading text-2xl font-black uppercase leading-tight sm:text-3xl">{item.title}</h3>
          <p className="mt-4 leading-relaxed text-white/75">{item.desc}</p>

          <div className="mt-auto flex items-center gap-3 pt-8">
            <button type="button" onClick={() => go(-1)} aria-label="Previous piece"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-dark">
              <i className="fas fa-arrow-left" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next piece"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-dark transition-colors hover:bg-white">
              <i className="fas fa-arrow-right" aria-hidden="true" />
            </button>
          </div>
        </div>

        <button type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-dark shadow transition-colors hover:bg-primary">
          <i className="fas fa-times" aria-hidden="true" />
        </button>
      </motion.div>
    </motion.div>
  )
}
