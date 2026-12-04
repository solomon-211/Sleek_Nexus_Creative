// A tiny IndexedDB key-value store (one database, one object store), used to
// keep the last copy of each screen's data and the queue of changes made
// while offline. Falls back to memory if IndexedDB is unavailable (private
// windows on some browsers), so the app still works, just without persistence.
import { isDemo } from './client'

const DB_NAME = 'sncinn'
const STORE = 'kv'
const memory = new Map()
let dbPromise

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1)
        req.onupgradeneeded = () => req.result.createObjectStore(STORE)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    })
  }
  return dbPromise
}

// fn gets the object store and returns an IDBRequest; memoryFn is the fallback.
// The demo keeps everything in memory, so it never mixes with a real hotel's data.
function run(mode, fn, memoryFn) {
  if (isDemo) return Promise.resolve(memoryFn())
  return open().then((db) => new Promise((resolve, reject) => {
    if (!db) return resolve(memoryFn())
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
  }))
}

export const kv = {
  get: (key) => run('readonly', (s) => s.get(key), () => memory.get(key)),
  set: (key, value) => run('readwrite', (s) => s.put(value, key), () => { memory.set(key, value) }),
  del: (key) => run('readwrite', (s) => s.delete(key), () => { memory.delete(key) }),
  // Everything this device kept: saved screens, memberships, unsent changes.
  // Used when signing out, so nothing is left for the next person.
  clear: () => run('readwrite', (s) => s.clear(), () => { memory.clear() }),
}
