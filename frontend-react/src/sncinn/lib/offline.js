// Offline-first plumbing.
//
// Reads: useQuery() shows the last saved copy of a screen's data at once, then
// refreshes it from the server. With no connection, the saved copy stays on
// screen, marked as offline.
//
// Writes: mutate() sends a change straight away when online. When the network
// is down it is queued (in IndexedDB, so it survives a power cut or a reload)
// and sent automatically, in order, when the connection returns. New rows get
// their id on the device, so sending one twice can never create a duplicate.
// If the server refuses a queued change (say the room was booked meanwhile),
// it moves to a "needs attention" list for staff to review.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { supabase } from './client'
import { kv } from './store'

// ─── Connection status ───────────────────────────────────────────────────────
function subscribeOnline(cb) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}
export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
}

// A failed fetch (no signal, server unreachable) rather than a refusal.
export function isNetworkError(error) {
  if (!error) return false
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true
  const text = `${error.message ?? ''} ${error.details ?? ''}`
  return !error.code && /fetch|network|load failed|timed? ?out/i.test(text)
}

// ─── Running a change ────────────────────────────────────────────────────────
// op: { kind: 'insert' | 'update' | 'delete' | 'rpc', table?, values?, match?, fn?, args?, label }
async function execute(op) {
  let res
  if (op.kind === 'insert') res = await supabase.from(op.table).insert(op.values)
  else if (op.kind === 'update') res = await supabase.from(op.table).update(op.values).match(op.match)
  else if (op.kind === 'delete') res = await supabase.from(op.table).delete().match(op.match)
  else if (op.kind === 'rpc') res = await supabase.rpc(op.fn, op.args)
  else throw new Error(`Unknown change: ${op.kind}`)
  // Re-sending an insert that already arrived: the row is there, so it's done.
  if (res.error?.code === '23505' && op.kind === 'insert' && op.idempotent) return { data: null, error: null }
  return res
}

// ─── The queue ───────────────────────────────────────────────────────────────
const QUEUE = 'outbox'
const FAILED = 'outbox-failed'
let state = { pending: [], failed: [], syncing: false }
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
const setState = (patch) => { state = { ...state, ...patch }; emit() }

export function useOutbox() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    () => state,
    () => state,
  )
}

let loaded
function load() {
  if (!loaded) {
    loaded = Promise.all([kv.get(QUEUE), kv.get(FAILED)]).then(([p, f]) => setState({ pending: p ?? [], failed: f ?? [] }))
  }
  return loaded
}

async function save() {
  await kv.set(QUEUE, state.pending)
  await kv.set(FAILED, state.failed)
}

/**
 * Make a change. Resolves { data, queued } — queued is true when it was saved
 * for later because the device is offline. Throws if the server refuses it.
 */
export async function mutate(op) {
  await load()
  // Keep order: while earlier changes are waiting, this one waits behind them.
  if (state.pending.length === 0 && navigator.onLine) {
    const { data, error } = await execute(op)
    if (!error) return { data, queued: false }
    if (!isNetworkError(error)) throw friendlyError(error)
  }
  if (op.kind === 'rpc' && !op.offline) {
    throw new Error('This needs an internet connection. Please try again when you are back online.')
  }
  const queued = { ...op, queuedAt: new Date().toISOString(), qid: crypto.randomUUID() }
  setState({ pending: [...state.pending, queued] })
  await save()
  return { data: null, queued: true }
}

/** Send everything waiting in the queue, oldest first. */
export async function flush() {
  await load()
  if (state.syncing || state.pending.length === 0 || !navigator.onLine) return
  setState({ syncing: true })
  try {
    while (state.pending.length) {
      const [op, ...rest] = state.pending
      const { error } = await execute(op)
      if (error && isNetworkError(error)) break // still offline; try again later
      if (error) {
        setState({ failed: [...state.failed, { ...op, error: friendlyError(error).message }] })
      }
      setState({ pending: rest })
      await save()
    }
  } finally {
    setState({ syncing: false })
    window.dispatchEvent(new Event('sncinn:synced'))
  }
}

export async function dismissFailed(qid) {
  setState({ failed: state.failed.filter((f) => f.qid !== qid) })
  await save()
}

// Start syncing: now, whenever the connection returns, and every 30 seconds.
let started = false
export function startSync() {
  if (started) return
  started = true
  load().then(flush)
  window.addEventListener('online', () => flush())
  setInterval(() => flush(), 30_000)
}

// ─── Reading ─────────────────────────────────────────────────────────────────
/**
 * Load data for a screen. `key` names the saved copy (include the hotel id);
 * `fetcher` returns a Supabase query result ({ data, error }).
 * Returns { data, loading, error, offline, reload }.
 */
export function useQuery(key, fetcher) {
  // One result per key; switching key shows "loading" until that key's data arrives.
  const [res, setRes] = useState({ key: null, data: undefined, fresh: false, error: null, offline: false })
  const fetchRef = useRef(fetcher)
  useLayoutEffect(() => { fetchRef.current = fetcher })

  const reload = useCallback(async () => {
    if (!key) return
    try {
      const { data, error } = await fetchRef.current()
      if (error) throw error
      setRes({ key, data, fresh: true, error: null, offline: false })
      kv.set(`q:${key}`, data)
    } catch (err) {
      const offline = isNetworkError(err)
      setRes((r) => ({
        ...(r.key === key ? r : { data: undefined }),
        key, fresh: true, offline, error: offline ? null : friendlyError(err),
      }))
    }
  }, [key])

  useEffect(() => {
    if (!key) return undefined
    let cancelled = false
    // Show the saved copy straight away, unless fresh data already arrived.
    kv.get(`q:${key}`).then((saved) => {
      if (cancelled || saved === undefined) return
      setRes((r) => (r.key === key && r.data !== undefined ? r : { key, data: saved, fresh: false, error: null, offline: false }))
    })
    reload()
    const again = () => reload()
    window.addEventListener('sncinn:synced', again)
    window.addEventListener('sncinn:changed', again)
    window.addEventListener('online', again)
    return () => {
      cancelled = true
      window.removeEventListener('sncinn:synced', again)
      window.removeEventListener('sncinn:changed', again)
      window.removeEventListener('online', again)
    }
  }, [key, reload])

  const mine = res.key === key
  return {
    data: mine ? res.data : undefined,
    loading: Boolean(key) && (!mine || (!res.fresh && res.data === undefined)),
    error: mine ? res.error : null,
    offline: mine && res.offline,
    reload,
  }
}

/** Tell every open screen to refresh (after a change). */
export function changed() {
  window.dispatchEvent(new Event('sncinn:changed'))
}

// ─── Error messages people can act on ────────────────────────────────────────
export function friendlyError(error) {
  if (error instanceof Error && !error.code) return error
  const code = error?.code
  const msg = error?.message ?? String(error)
  if (code === '23P01') return new Error('That room is already booked for some of those nights. Pick other dates or another room.')
  if (code === '23505') return new Error('That already exists (for example, a room with the same number).')
  if (code === '23503') return new Error('Something this refers to no longer exists. Refresh and try again.')
  if (code === '42501' || /row-level security/i.test(msg)) return new Error('Your role does not allow that. Ask a manager.')
  if (code === 'P0001') return new Error(msg) // raised by our own database rules; already plain language
  return new Error(msg)
}
