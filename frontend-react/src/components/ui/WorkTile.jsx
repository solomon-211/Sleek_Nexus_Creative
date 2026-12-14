import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'framer-motion'
import TilePicture from './TilePicture'
import { Viewer } from './BrandWall'
import { TONES } from '../../lib/catalog'
import { brandWork } from '../../lib/work-data'

/**
 * WorkTile: one piece of design work on its solid colour (an entry of brandWork
 * in lib/work-data.js), with its name below. Clicking opens the full-size
 * viewer, where the visitor can step through every piece.
 */
export default function WorkTile({ item, showText = false }) {
  const [index, setIndex] = useState(null)
  const { src, title, category, tone, badge, desc } = item

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setIndex(brandWork.indexOf(item))}
        aria-label={`View ${title}`}
        className={`group relative block w-full flex-1 overflow-hidden rounded-3xl aspect-[4/5] sm:aspect-square ${TONES[tone].bg}`}
      >
        <TilePicture
          src={src} alt="" sizes="(min-width: 1024px) 33vw, 50vw"
          className="transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {badge && <span className="absolute left-4 top-4 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-dark">{badge}</span>}
      </button>
      <p className="mt-3 font-bold leading-snug text-dark">{title}</p>
      <p className="text-[0.95rem] text-muted">{showText ? desc : category}</p>

      {/* Outside the page: an animated parent would pin a fixed overlay to itself. */}
      {createPortal(
        <AnimatePresence>
          {index !== null && <Viewer items={brandWork} index={index} onChange={setIndex} onClose={() => setIndex(null)} />}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}
