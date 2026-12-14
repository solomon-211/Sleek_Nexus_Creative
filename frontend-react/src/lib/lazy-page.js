import { lazy } from 'react'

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
export const lazyPage = (fetchPage, { reload = true } = {}) => lazy(() => load(fetchPage, reload))
