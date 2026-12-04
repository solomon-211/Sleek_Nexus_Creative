import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { loadAnalytics, trackPageView } from '../../lib/analytics'

// Per-navigation housekeeping: reset scroll (or, for a link like
// /products/sncinn#pricing, scroll to that section once the page has loaded),
// and record the page view (a no-op unless the visitor has accepted
// analytics — see lib/analytics.js).
export default function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    loadAnalytics()
    trackPageView(pathname)
    if (!hash) return undefined
    // Pages load lazily and animate in, so look for the section for a moment.
    let tries = 0
    const timer = setInterval(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (el || ++tries > 30) {
        clearInterval(timer)
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 100)
    return () => clearInterval(timer)
  }, [pathname, hash])
  return null
}
