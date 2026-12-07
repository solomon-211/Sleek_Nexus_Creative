// On SNCInn's home page, the browser's Back button returns to the Sleek Nexus
// Creative site, instead of back through the SNCInn pages looked at before.
// (Back on every other SNCInn page works as usual.)
import { useLayoutEffect, useEffect } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'

const KEY = 'sncinn-last-page'
const inSncinn = (path) => path === '/sncinn' || path.startsWith('/sncinn/')
// This page's place in the tab's history. The Navigation API counts across
// full page loads; the router's own count is for browsers without it.
const place = () => window.navigation?.currentEntry?.index ?? window.history.state?.idx ?? 0
const save = (v) => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY) } catch { /* storage blocked */ } }
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } }

let firstLoad = true

export function useBackToSnc() {
  const { pathname, key } = useLocation()
  const type = useNavigationType()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const now = place(), last = load()
    const moved = firstLoad
      ? performance.getEntriesByType('navigation')[0]?.type !== 'navigate' // back, or the reload above
      : type === 'POP'
    firstLoad = false
    const path = pathname.replace(/\/$/, '')
    if (moved && last?.path === '/sncinn' && now < last.place && path !== '/sncinn') {
      save(null)
      // The nearest earlier page that is not SNCInn's, else the SNC home page.
      const target = window.navigation?.entries?.().slice(0, now).findLast((e) => e.url && !inSncinn(new URL(e.url).pathname))
      if (target) window.history.go(target.index - now)
      else navigate('/', { replace: true })
      return
    }
    save({ path, place: now })
  }, [pathname, key, type, navigate])

  useEffect(() => () => save(null), [])
}
