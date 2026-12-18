import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { search } from '../../lib/search-index'
import { findOffer, briefLink } from '../../lib/catalog'
import { whatsappUrl } from '../../lib/site'

const POPULAR = ['Business website', 'Logo design', 'Flyers', 'Hoodies', 'Mobile app', 'Roll-up banners']
  .map(findOffer)
  .map((o) => ({ title: o.name, desc: o.note, icon: o.group.icon, to: briefLink(o.name) }))

/**
 * SearchBox: a plain search field. Finds services, pages and answers as the visitor
 * types. Picking a service opens the project brief with it filled in, and any
 * search can be sent to the team on WhatsApp instead.
 */
export default function SearchBox({ autoFocus = false, className = '' }) {
  const id = useId()
  const navigate = useNavigate()
  const boxRef = useRef(null)
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  const typed = query.trim()
  const results = typed ? search(typed) : POPULAR

  useEffect(() => { if (autoFocus) inputRef.current?.focus() }, [autoFocus])
  useEffect(() => {
    const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const go = (item) => {
    setOpen(false); setQuery(''); setActive(-1)
    inputRef.current?.blur()
    if (item.href) window.open(item.href, '_blank', 'noopener,noreferrer')
    else navigate(item.to)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur() }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
      e.preventDefault(); setOpen(true)
      setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % results.length : (a <= 0 ? results.length : a) - 1))
    }
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (active >= 0 && results[active]) go(results[active])
    else if (typed && results[0]) go(results[0])
    else { setOpen(true); inputRef.current?.focus() }
  }

  return (
    <div
      ref={boxRef}
      className={`relative ${className}`}
      onBlur={(e) => { if (e.relatedTarget && !boxRef.current.contains(e.relatedTarget)) setOpen(false) }}
    >
      <form role="search" onSubmit={onSubmit} className={`search-field ${open ? 'is-open' : ''}`}>
        <span className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="What do you need? Search our services"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(-1); setOpen(true) }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Search…"
            className="search-input pl-5 font-medium placeholder:font-normal placeholder:text-gray-500"
          />
        </span>
        <button type="submit" aria-label="Search" className="mr-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-[#13232D] transition-colors hover:bg-dark hover:text-white">
          <i className="fas fa-magnifying-glass text-sm" aria-hidden="true" />
        </button>
      </form>

      {open && (
        <div className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-10 max-h-[min(32rem,calc(100vh-10rem))] overflow-y-auto rounded-3xl border border-gray-200 bg-white p-2 shadow-[0_16px_40px_-12px_rgba(19,35,45,0.28)]">
          <p className="px-3 pb-1 pt-2 text-sm text-muted">
            {typed ? (results.length ? 'Best matches' : `Nothing listed for “${typed}” yet`) : 'People often need'}
          </p>
          <ul id={`${id}-list`} role="listbox" aria-label="Suggestions">
            {results.map((item, i) => (
              <li
                key={`${item.title}-${item.to || item.href}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={active === i}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(item)}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 ${active === i ? 'bg-gray-100' : ''}`}
              >
                <i className={`fas ${item.icon} w-5 text-center text-dark/60`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.95rem] font-semibold text-dark">{item.title}</span>
                  <span className="block truncate text-sm text-muted">{item.desc}</span>
                </span>
              </li>
            ))}
          </ul>
          {typed && (
            <a
              href={whatsappUrl(`Hi Sleek Nexus Creative! I am looking for: ${typed}`)} target="_blank" rel="noopener noreferrer"
              className="mt-1 flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[0.95rem] font-semibold text-dark hover:bg-gray-100"
            >
              <i className="fab fa-whatsapp w-5 text-center text-lg text-[#15803D]" aria-hidden="true" />
              <span className="min-w-0 truncate">Ask us about “{typed}”</span>
            </a>
          )}
        </div>
      )}
    </div>
  )
}
