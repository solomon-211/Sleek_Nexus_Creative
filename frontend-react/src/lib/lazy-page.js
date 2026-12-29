import { createElement, lazy, useState } from 'react'

/**
 * lazyPage — React.lazy that survives a dropped request.
 *
 * Plain React.lazy gives up for good the first time a page's file fails to
 * download, and the visitor gets the error screen. Here:
 *
 * 1. the download is tried again a few times (weak or briefly lost signal);
 * 2. if it still fails while online, the page is reloaded once. That covers a
 *    tab left open while a new version of the site was published: its old files
 *    are gone, and a reload fetches the new ones;
 * 3. only then does the error reach ErrorBoundary.
 */
const WAITS = [300, 900, 2000]
const RELOADED = 'snc-page-reload'

const wait = (ms) => new Promise((done) => setTimeout(done, ms))

// True at most once a minute, so a file that is really missing can't make the
// browser reload for ever. Without storage we can't tell, so we don't reload.
function mayReload() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED) || 0) < 60_000) return false
    sessionStorage.setItem(RELOADED, String(Date.now()))
    return true
  } catch {
    return false
  }
}

async function load(fetchPage, reload) {
  for (let i = 0; ; i++) {
    try {
      return await fetchPage()
    } catch (error) {
      if (i < WAITS.length) {
        await wait(WAITS[i])
      } else if (reload && navigator.onLine && mayReload()) {
        window.location.reload()
        return new Promise(() => {}) // keep the loading screen until the reload
      } else {
        throw error
      }
    }
  }
}

// `reload: false` for decoration, which is never worth reloading a page over.
//
// Page.preload() fetches the page ahead of time. A page already fetched when
// it first shows is drawn at once, with no loading screen in between: used
// when the HTML arrives with the page's content already in it
// (scripts/prerender.mjs), so that content never flashes to a spinner.
export const lazyPage = (fetchPage, { reload = true } = {}) => {
  let loaded = null
  const fetchOnce = () => load(fetchPage, reload).then((m) => { loaded = m; return m })
  const Lazy = lazy(fetchOnce)
  function Page(props) {
    // Decided once, so a page never swaps between the two and loses its state.
    const [direct] = useState(() => Boolean(loaded))
    return direct ? createElement(loaded.default, props) : createElement(Lazy, props)
  }
  Page.preload = fetchOnce
  return Page
}
