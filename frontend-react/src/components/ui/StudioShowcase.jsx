import { useEffect, useRef, useState } from 'react'
import { motion, PresenceContext, useInView, useReducedMotion } from 'framer-motion'
import Img from './Img'
import TilePicture from './TilePicture'
import { TONES } from '../../lib/catalog'

const EVERY = 3000 // milliseconds each piece stays large
const EASE = [0.76, 0, 0.24, 1]

/**
 * The ways one design gives way to the next; each change uses the following
 * one. A new design always arrives on its own solid colour and covers the old
 * one, so two designs never show through each other.
 *   tile     the whole tile: where the new one starts and where the old one goes
 *   picture  how the piece itself lands on the colour
 */
const CHANGES = [
  { // pushes in from the right
    tile: { from: { x: '100%' }, to: { x: 0 }, out: { x: '-100%' } },
    picture: { x: 90, rotate: 7, scale: 0.9 },
  },
  { // opens from the middle in a growing circle
    tile: { from: { clipPath: 'circle(0% at 50% 50%)' }, to: { clipPath: 'circle(75% at 50% 50%)' }, out: { scale: 1.08 } },
    picture: { scale: 0.55 },
  },
  { // rises from below
    tile: { from: { y: '100%' }, to: { y: 0 }, out: { y: '-100%' } },
    picture: { y: 110, scale: 0.9 },
  },
  { // turns over like a card
    tile: { from: { rotateY: -90 }, to: { rotateY: 0 }, out: { rotateY: 90 }, turn: true },
    picture: { scale: 0.85 },
  },
  { // wipes across on a slant
    tile: {
      from: { clipPath: 'polygon(0% 0%, 0% 0%, -40% 100%, 0% 100%)' },
      to: { clipPath: 'polygon(0% 0%, 140% 0%, 100% 100%, 0% 100%)' },
      out: { scale: 1.08 },
    },
    picture: { x: -90, rotate: -7, scale: 0.9 },
  },
]

// `change` is read when the animation starts, so the old and the new piece
// always move together.
const tileMotion = {
  from: (change) => ({ ...CHANGES[change].tile.from, zIndex: 1 }),
  to: (change) => {
    const { to, turn } = CHANGES[change].tile
    return { ...to, zIndex: 1, transition: turn ? { duration: 0.4, delay: 0.35, ease: 'easeOut' } : { duration: 0.8, ease: EASE } }
  },
  out: (change) => {
    const { out, turn } = CHANGES[change].tile
    return { ...out, zIndex: 0, transition: turn ? { duration: 0.35, ease: 'easeIn' } : { duration: 0.8, ease: EASE } }
  },
}

const pictureMotion = {
  from: (change) => CHANGES[change].picture,
  to: { x: 0, y: 0, rotate: 0, scale: 1, transition: { type: 'spring', stiffness: 120, damping: 13, delay: 0.3 } },
}

const shell = 'relative block w-full flex-1 overflow-hidden rounded-3xl'

function Badge({ children, className }) {
  return <span className={`absolute rounded-full bg-white font-semibold text-dark ${className}`}>{children}</span>
}

/** The large tile: every change is a different animation. */
function LargeTile({ item, before, turn, stopped, onPress }) {
  const { src, title, tone, desc } = item
  return (
    <div className="col-span-2 flex flex-col lg:row-span-2">
      <button
        type="button"
        onClick={onPress}
        aria-label={stopped ? `${title}. Continue the show` : `${title}. Stop on this piece`}
        className={`${shell} min-h-[22rem] ${TONES[tone].bg}`}
      >
        {/* Never more than two layers: the piece leaving and the one arriving. */}
        {[...(before ? [{ piece: before, at: turn - 1, pose: 'out' }] : []), { piece: item, at: turn, pose: 'to' }].map(({ piece, at, pose }) => (
          <motion.span
            key={at}
            custom={turn % CHANGES.length}
            variants={tileMotion}
            initial={at === 0 ? false : 'from'} animate={pose}
            style={{ transformPerspective: 1200 }}
            className={`absolute inset-0 block ${TONES[piece.tone].bg}`}
          >
            <motion.span
              custom={turn % CHANGES.length} variants={pictureMotion}
              initial={at === 0 ? false : 'from'} animate="to"
              className="absolute inset-0 block"
            >
              <TilePicture src={piece.src} alt="" sizes="(min-width: 1024px) 50vw, 100vw" loading="eager" />
            </motion.span>
            {piece.badge && <Badge className="left-4 top-4 px-3.5 py-1.5 text-sm">{piece.badge}</Badge>}
          </motion.span>
        ))}
        {stopped && (
          <span className="absolute bottom-4 left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold text-dark">
            Stopped. Press to continue
          </span>
        )}
      </button>
      {/* Room for the longest text, so nothing below jumps. */}
      <div className="min-h-[6.5rem] sm:min-h-[4.75rem]">
        <motion.div key={src} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
          <p className="mt-3 font-bold leading-snug text-dark">{title}</p>
          <p className="text-[0.95rem] text-muted">{desc}</p>
        </motion.div>
      </div>
    </div>
  )
}

/** A small tile: its picture is always in view, with a light pop when it changes. */
function SmallTile({ item, onPress }) {
  const { src, title, category, tone, badge } = item
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={onPress}
        aria-label={`Show ${title} large`}
        className={`${shell} aspect-[4/5] transition-colors duration-500 sm:aspect-square lg:aspect-[5/4] ${TONES[tone].bg}`}
      >
        <motion.span
          key={src}
          initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}
          className="absolute inset-0 block"
        >
          <TilePicture src={src} alt="" sizes="(min-width: 1024px) 25vw, 50vw" loading="eager" />
        </motion.span>
        {badge && <Badge className="left-3 top-3 px-3 py-1 text-xs">{badge}</Badge>}
      </button>
      <div className="min-h-[5rem]">
        <p className="mt-3 font-bold leading-snug text-dark">{title}</p>
        <p className="text-[0.95rem] text-muted">{category}</p>
      </div>
    </div>
  )
}

/**
 * StudioShowcase: one large tile and four small ones. Every three seconds the
 * large piece changes places with the next small one, each time with a
 * different animation. `items` are five or more entries of
 * brandWork; any past the fifth wait out of sight for their turn.
 *
 * Pressing the large piece stops the show on it; pressing again continues.
 * Pressing a small piece brings it to the large tile and stops there. The show
 * also waits while it is off screen, and does not run for visitors whose
 * device asks for reduced motion.
 */
export default function StudioShowcase({ items }) {
  const ref = useRef(null)
  const near = useInView(ref, { once: true, margin: '600px 0px' })
  const inView = useInView(ref, { amount: 0.2 })
  const still = useReducedMotion()
  const [{ order, before, turn }, setShow] = useState({ order: items, next: 1, before: null, turn: 0 })
  const [stopped, setStopped] = useState(false)
  const playing = inView && !still && !stopped

  // Puts the piece at `place` (by default the next one round) in the large tile.
  const swap = (place) => setShow(({ order: now, next: n, turn: t }) => {
    const at = place ?? n
    const swapped = [...now]
    ;[swapped[0], swapped[at]] = [now[at], now[0]]
    return { order: swapped, next: (at % (now.length - 1)) + 1, before: now[0], turn: t + 1 }
  })

  useEffect(() => {
    if (!playing) return undefined
    const timer = setInterval(() => swap(), EVERY)
    return () => clearInterval(timer)
  }, [playing])

  return (
    // App.jsx switches off entrance animations inside the page it first opens;
    // this switches them back on here, or the pieces would change with no movement.
    <PresenceContext.Provider value={null}>
    <div ref={ref} className="relative grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-2">
      <LargeTile item={order[0]} before={before} turn={turn} stopped={stopped && !still} onPress={() => setStopped((s) => !s)} />
      {order.slice(1, 5).map((item, i) => (
        <SmallTile key={i} item={item} onPress={() => { swap(i + 1); setStopped(true) }} />
      ))}
      {/* Fetches every piece in both sizes as the visitor comes near, so a
          change never shows an empty tile. */}
      {near && (
        <span className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
          {items.map(({ src }) => (
            <span key={src}>
              <Img src={src} alt="" sizes="(min-width: 1024px) 50vw, 100vw" />
              <Img src={src} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />
            </span>
          ))}
        </span>
      )}
    </div>
    </PresenceContext.Provider>
  )
}
