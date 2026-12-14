import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import TilePicture from './TilePicture'
import { catalog, TONES } from '../../lib/catalog'
import { whatsappUrl } from '../../lib/site'

const SEEN = 'snc-welcome'
const seen = () => { try { return Boolean(sessionStorage.getItem(SEEN)) } catch { return true } }
const markSeen = () => { try { sessionStorage.setItem(SEEN, '1') } catch { /* private browsing */ } }

/**
 * WelcomeDialog: opens by itself when someone arrives on the home page, and
 * shows everything SNC does, one tile each. Once per visit, and only on the
 * home page: a person who opened a link to another page came for that page.
 *
 * A native <dialog>, so Escape, keyboard focus and blocking the page behind are
 * handled by the browser.
 */
export default function WelcomeDialog() {
  const { pathname } = useLocation()
  const ref = useRef(null)
  const [wanted, setWanted] = useState(() => pathname === '/' && !seen())

  useEffect(() => {
    if (!wanted) return
    const root = document.documentElement
    const { overflow } = root.style
    const t = setTimeout(() => {
      markSeen()
      root.style.overflow = 'hidden'
      ref.current?.showModal()
    }, 700)
    return () => { clearTimeout(t); root.style.overflow = overflow }
  }, [wanted])

  if (!wanted) return null
  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome-title"
      onClose={() => setWanted(false)}
      onClick={(e) => { if (e.target === ref.current) close() }}
      className="welcome-dialog"
    >
      <div className="p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="welcome-title" className="text-2xl font-black uppercase leading-tight tracking-tight text-dark sm:text-[2rem]">What can we make for you?</h2>
            <p className="mt-1.5 text-muted sm:text-lg">Everything we do at Sleek Nexus Creative, in one place.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-dark hover:bg-gray-200">
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-5 grid gap-2 sm:mt-7 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
          {catalog.map((g) => (
            <li key={g.id}>
              <Link to={g.to} onClick={close} className="flex h-full items-center gap-3.5 rounded-3xl border border-gray-200 p-2 transition-colors hover:border-dark lg:flex-col lg:items-stretch lg:gap-0">
                <span className={`relative block h-16 w-20 flex-shrink-0 overflow-hidden rounded-2xl lg:h-28 lg:w-full ${TONES[g.tile.tone].bg}`}>
                  <TilePicture {...g.tile} alt="" sizes="18rem" />
                </span>
                <span className="min-w-0 pr-2 lg:px-2 lg:pb-2 lg:pt-3">
                  <span className="block font-bold leading-snug text-dark">{g.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-muted">{g.items.slice(0, 3).map((i) => i.name).join(', ')}</span>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <a
              href={whatsappUrl("Hi Sleek Nexus Creative! I'm looking for help with something.")} target="_blank" rel="noopener noreferrer" onClick={close}
              className="flex h-full items-center gap-4 rounded-3xl bg-[#15803D] p-5 text-white transition-colors hover:bg-[#166534] lg:flex-col lg:items-start lg:justify-end lg:gap-3"
            >
              <i className="fab fa-whatsapp text-4xl" aria-hidden="true" />
              <span>
                <span className="block font-bold">Not sure? Ask us</span>
                <span className="block text-sm">Chat with the team on WhatsApp</span>
              </span>
            </a>
          </li>
        </ul>

        <button type="button" onClick={close} className="mx-auto mt-4 block rounded-full px-5 py-2.5 font-semibold text-dark hover:bg-gray-100 sm:mt-6">Just looking around</button>
      </div>
    </dialog>
  )
}
