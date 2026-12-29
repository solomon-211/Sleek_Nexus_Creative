// Post-build step, after generate-seo-html.mjs: puts each page's finished
// content into its dist/<route>/index.html.
//
// Why: the site is drawn by JavaScript, so until now every page's HTML had an
// empty <div id="root">. Google runs the JavaScript, but most AI tools
// (ChatGPT browsing, Perplexity, Claude, Gemini fetches) and many link-preview
// bots read only the HTML and saw an empty page. Now they get the words.
//
// How: dist/ is served on a local port and each page is opened in headless
// Chrome or Edge (driven over the DevTools protocol, so no extra package). Once
// the page has finished drawing, its #root content is saved into the file.
// Every request that is not to the local server is blocked, so no analytics,
// form or API call leaves the machine. The app starts on top of this content
// as before (main.jsx fetches the page's code first, so nothing flashes).
//
// No browser found: the build still succeeds and the pages stay as they were
// (set PRERENDER_REQUIRED=1 to fail instead). Set CHROME_PATH to pick one.

import { createServer } from 'node:http'
import { readFileSync, writeFileSync, existsSync, statSync, mkdtempSync, rmSync } from 'node:fs'
import { join, dirname, extname, normalize } from 'node:path'
import { tmpdir } from 'node:os'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { pageSeo as sncSeo } from '../src/lib/seo-data.js'

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const REQUIRED = process.env.PRERENDER_REQUIRED === '1'
const EMPTY_ROOT = '<div id="root"></div>'

const sncinnLive = loadEnv('production', join(DIST, '..'), 'VITE_').VITE_SNCINN_LIVE === 'true'
const routes = Object.keys(sncSeo).concat(sncinnLive ? ['/products/sncinn'] : [])

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ]
  return candidates.find((p) => p && existsSync(p))
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain', '.xml': 'application/xml' }

// dist/ the way GitHub Pages serves it: /about -> about/index.html.
function serve() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '')
    let file = join(DIST, path)
    if (!file.startsWith(DIST)) { res.writeHead(403).end(); return }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) file = join(DIST, '404.html')
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' })
    res.end(readFileSync(file))
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

function launch(exe) {
  const profile = mkdtempSync(join(tmpdir(), 'prerender-'))
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'])
  const ws = new Promise((done, fail) => {
    let err = ''
    proc.stderr.on('data', (d) => {
      err += d
      const m = err.match(/DevTools listening on (ws:\/\/\S+)/)
      if (m) done(m[1])
    })
    proc.on('exit', (code) => fail(new Error(`browser exited (${code}): ${err.slice(-400)}`)))
    setTimeout(() => fail(new Error('browser did not start in 20s')), 20_000)
  })
  return { proc, profile, ws }
}

// A tiny DevTools client: one browser socket, commands per page session.
async function connect(url) {
  const socket = new WebSocket(url)
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail })
  let id = 0
  const waiting = new Map()
  const listeners = new Set()
  socket.onmessage = (m) => {
    const msg = JSON.parse(m.data)
    if (msg.id && waiting.has(msg.id)) {
      const { done, fail } = waiting.get(msg.id); waiting.delete(msg.id)
      if (msg.error) fail(new Error(msg.error.message)); else done(msg.result)
    } else if (msg.method) listeners.forEach((fn) => fn(msg))
  }
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
    waiting.set(++id, { done, fail })
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
  return { send, on: (fn) => listeners.add(fn), off: (fn) => listeners.delete(fn), close: () => socket.close() }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// What is saved: #root once the page has settled, without things that only
// make sense live (cookie banner, open dialogs, 3D canvases), and with motion
// elements that had not animated in yet made visible.
const SNAPSHOT = `(() => {
  const root = document.getElementById('root').cloneNode(true)
  root.querySelectorAll('[aria-label="Cookie consent"], [role="dialog"], canvas, script, noscript, iframe').forEach((n) => n.remove())
  root.querySelectorAll('[style]').forEach((n) => {
    const s = n.style
    // Still waiting to animate in: show it where it will end up.
    if (s.opacity === '0') { s.removeProperty('opacity'); s.removeProperty('transform') }
    if (s.visibility === 'hidden') s.removeProperty('visibility')
    if (!n.getAttribute('style')) n.removeAttribute('style')
  })
  return { html: root.innerHTML, text: (document.querySelector('main') || root).innerText.trim().length }
})()`

async function renderPage(cdp, origin, route) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
  const s = (method, params) => cdp.send(method, params, sessionId)
  // Only the local server: no analytics, fonts from elsewhere, APIs or forms.
  const onPaused = (msg) => {
    if (msg.sessionId !== sessionId || msg.method !== 'Fetch.requestPaused') return
    const { requestId, request } = msg.params
    if (request.url.startsWith(origin) || request.url.startsWith('data:') || request.url.startsWith('blob:')) s('Fetch.continueRequest', { requestId }).catch(() => {})
    else s('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {})
  }
  cdp.on(onPaused)
  try {
    await s('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
    await s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    await s('Page.enable')
    await s('Runtime.enable')
    await s('Page.navigate', { url: origin + route })
    const evaluate = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value

    // Wait until the page's own content is in (not just the loading screen).
    for (let i = 0; i < 60; i++) {
      await sleep(250)
      const ready = await evaluate(`document.readyState === 'complete' && !!document.querySelector('main') && (document.querySelector('main').innerText || '').trim().length > 200`).catch(() => false)
      if (ready) break
    }
    // Scroll through, so sections that appear on scroll are drawn, then back.
    await evaluate(`(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } scrollTo(0, 0) })()`)
    await sleep(1200)
    return await evaluate(SNAPSHOT)
  } finally {
    cdp.off(onPaused)
    await cdp.send('Target.closeTarget', { targetId }).catch(() => {})
  }
}

const fileFor = (route) => (route === '/' ? join(DIST, 'index.html') : join(DIST, ...route.split('/').filter(Boolean), 'index.html'))

async function run() {
  const exe = findBrowser()
  if (!exe) {
    const msg = '[prerender] No Chrome/Edge found (set CHROME_PATH). Pages keep their empty #root.'
    if (REQUIRED) { console.error(msg); process.exit(1) }
    console.warn(msg); return
  }
  const server = await serve()
  const origin = `http://127.0.0.1:${server.address().port}`
  const browser = launch(exe)
  let cdp
  let ok = 0
  try {
    cdp = await connect(await browser.ws)
    for (const route of routes) {
      const file = fileFor(route)
      if (!existsSync(file)) { console.warn(`[prerender] ${route}: no ${file}, skipped`); continue }
      const html = readFileSync(file, 'utf8')
      if (!html.includes(EMPTY_ROOT)) { console.warn(`[prerender] ${route}: #root is not empty, skipped`); continue }
      try {
        const snap = await renderPage(cdp, origin, route)
        if (!snap || snap.text < 200) { console.warn(`[prerender] ${route}: too little text (${snap?.text ?? 0} chars), left as it was`); continue }
        writeFileSync(file, html.replace(EMPTY_ROOT, `<div id="root">${snap.html}</div>`))
        ok++
        console.log(`  ${route} -> ${snap.text.toLocaleString()} characters of text`)
      } catch (e) {
        console.warn(`[prerender] ${route}: ${e.message}, left as it was`)
      }
    }
  } finally {
    cdp?.close()
    browser.proc.kill()
    server.close()
    await sleep(300)
    try { rmSync(browser.profile, { recursive: true, force: true }) } catch { /* the browser may still hold it */ }
  }
  console.log(`[prerender] Saved the content of ${ok} of ${routes.length} pages.`)
  if (REQUIRED && ok < routes.length) process.exit(1)
}

run().catch((e) => {
  console.error('[prerender]', e.message)
  if (REQUIRED) process.exit(1)
})
