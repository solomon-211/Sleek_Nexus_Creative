import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { search } from '../../lib/search-index'
import { findOffer, briefLink, searchPrompts } from '../../lib/catalog'
import { whatsappUrl } from '../../lib/site'

// The six services people ask for most, shown as tiles before anything is typed.
const POPULAR = ['Business website', 'Logo design', 'Flyers', 'Hoodies', 'Mobile app', 'Roll-up banners']
  .map(findOffer)
  .map((o) => ({ title: o.name, desc: o.note, icon: o.group.icon, to: briefLink(o.name) }))

// Searches one tap away (taken from the prompts the search box already uses).
const QUICK = ['website design', 'logo design', 'flyers', 'mobile apps', 'business cards', 'school systems', 'T-shirts', 'shop signs']
  .filter((q) => searchPrompts.includes(q))

// What this visitor opened from search before, newest first. Kept in this browser only.
const RECENT_KEY = 'snc_recent_search'
const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || [] } catch { return [] } }
const saveRecent = (item) => {
  try {
    const entry = { title: item.title, icon: item.icon, to: item.to, href: item.href }
    const list = [entry, ...readRecent().filter((r) => r.title !== entry.title)].slice(0, 6)
    localStorage.setItem(RECENT_KEY, JSON.stringify(list))
  } catch { /* storage full or blocked: skip */ }
}

/**
 * SearchBox: finds services, pages and answers as the visitor types. Before
 * anything is typed it opens a panel with recent picks, quick searches and
 * the most asked-for services. Picking a service opens the project brief with
 * it filled in, and any search can be sent to the team on WhatsApp instead.
 * With `shortcut`, Ctrl+K (⌘K on a Mac) or "/" opens it from anywhere.
 */
export default function SearchBox({ autoFocus = false, shortcut = false, className = '' }) {
  const id = useId()
  const navigate = useNavigate()
  const boxRef = useRef(null)
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState(readRecent)

  const typed = query.trim()
  const results = typed ? search(typed) : POPULAR

  useEffect(() => { if (autoFocus) inputRef.current?.focus() }, [autoFocus])
  useEffect(() => {
    const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])
  useEffect(() => {
    if (!shortcut) return
    const onKey = (e) => {
      const t = e.target
      const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault(); inputRef.current?.focus(); setOpen(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shortcut])

  const go = (item) => {
    saveRecent(item); setRecent(readRecent())
    setOpen(false); setQuery(''); setActive(-1)
    inputRef.current?.blur()
    if (item.href) window.open(item.href, '_blank', 'noopener,noreferrer')
    else navigate(item.to)
  }
  const quick = (q) => { setQuery(q); setActive(-1); setOpen(true); inputRef.current?.focus() }
  const clearRecent = () => { try { localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ } setRecent([]) }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur() }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp' || (!typed && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && active >= 0)) && results.length) {
      e.preventDefault(); setOpen(true)
      const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight'
      setActive((a) => (fwd ? (a + 1) % results.length : (a <= 0 ? results.length : a) - 1))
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
        <button type="submit" aria-label="Search" className="ml-1.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-dark transition-colors hover:bg-black/5">
          <i className="fas fa-magnifying-glass text-[0.95rem]" aria-hidden="true" />
        </button>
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
            placeholder="Search"
            className="search-input pl-1 font-medium placeholder:font-normal placeholder:text-gray-500"
          />
        </span>
      </form>

      {open && (
        <div className="search-panel absolute left-0 right-0 top-[calc(100%+0.6rem)] z-10 max-h-[min(36rem,calc(100vh-8rem))] overflow-y-auto rounded-[1.25rem] border border-gray-200 bg-[#F4F5F7] shadow-[0_28px_60px_-18px_rgba(19,35,45,0.45)] lg:right-auto lg:w-[min(48rem,calc(100vw-3rem))]">
          {typed ? (
            <div className="p-2">
              <p className="px-3 pb-1 pt-2 text-sm font-semibold text-dark">
                {results.length ? 'Best matches' : `Nothing listed for “${typed}” yet`}
              </p>
              <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className="rounded-2xl bg-white p-1.5">
                {results.map((item, i) => (
                  <li
                    key={`${item.title}-${item.to || item.href}`}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={active === i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${active === i ? 'bg-gray-100' : ''}`}
                  >
                    <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-[#FFF1E7] text-primary"><i className={`fas ${item.icon} text-sm`} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.95rem] font-semibold text-dark">{item.title}</span>
                      <span className="block truncate text-sm text-muted">{item.desc}</span>
                    </span>
                  </li>
                ))}
                {!results.length && <li className="px-3 py-3 text-sm text-muted">Try another word, or ask us below.</li>}
              </ul>
              <a
                href={whatsappUrl(`Hi Sleek Nexus Creative! I am looking for: ${typed}`)} target="_blank" rel="noopener noreferrer"
                className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold text-dark hover:bg-white"
              >
                <i className="fab fa-whatsapp w-9 text-center text-lg text-[#15803D]" aria-hidden="true" />
                <span className="min-w-0 truncate">Ask us about “{typed}”</span>
              </a>
            </div>
          ) : (
            <div className="grid gap-6 p-5 md:grid-cols-[13rem_1fr] md:gap-8 md:p-7">
              {/* Recent */}
              <section aria-label="Recent">
                <div className="flex items-center justify-between">
                  <h2 className="text-[0.95rem] font-bold text-dark">Recent</h2>
                  {recent.length > 0 && (
                    <button type="button" onClick={clearRecent} className="text-xs font-semibold text-muted hover:text-dark">Clear</button>
                  )}
                </div>
                {recent.length ? (
                  <ul className="mt-3 space-y-0.5">
                    {recent.map((r) => (
                      <li key={r.title}>
                        <button type="button" onClick={() => go(r)}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-dark transition-colors hover:bg-white">
                          <i className={`fas ${r.icon || 'fa-clock-rotate-left'} w-4 text-center text-dark/50`} aria-hidden="true" />
                          <span className="min-w-0 truncate">{r.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 flex items-start gap-2.5 px-1 text-sm leading-relaxed text-muted">
                    <i className="fas fa-clock-rotate-left mt-1 text-dark/30" aria-hidden="true" />
                    What you open from search shows up here.
                  </p>
                )}
              </section>

              <div className="min-w-0">
                {/* Quick searches */}
                <section aria-label="Quick searches">
                  <h2 className="text-[0.95rem] font-bold text-dark">Quick searches</h2>
                  <div className="mt-3 flex flex-wrap gap-2 rounded-2xl bg-white p-3.5 shadow-[0_1px_2px_rgba(19,35,45,0.06)]">
                    {QUICK.map((q) => (
                      <button key={q} type="button" onClick={() => quick(q)}
                        className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm text-dark transition-colors first-letter:uppercase hover:border-dark/30 hover:bg-gray-50">
                        {q}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Top services */}
                <section aria-label="Top services" className="mt-6">
                  <h2 className="text-[0.95rem] font-bold text-dark">Top services</h2>
                  <ul id={`${id}-list`} role="listbox" aria-label="Top services" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {POPULAR.map((item, i) => (
                      <li
                        key={item.title}
                        id={`${id}-${i}`}
                        role="option"
                        aria-selected={active === i}
                        onMouseEnter={() => setActive(i)}
                        onMouseLeave={() => setActive(-1)}
                        onClick={() => go(item)}
                        className={`flex cursor-pointer flex-col items-center gap-2.5 rounded-xl bg-white px-3 py-5 text-center shadow-[0_1px_2px_rgba(19,35,45,0.06)] transition-all ${active === i ? '-translate-y-0.5 shadow-[0_10px_22px_-14px_rgba(19,35,45,0.5)] ring-2 ring-primary/60' : ''}`}
                      >
                        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#FFF1E7] text-lg text-primary"><i className={`fas ${item.icon}`} aria-hidden="true" /></span>
                        <span className="text-sm font-semibold leading-tight text-dark">{item.title}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
