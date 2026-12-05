// Generates the link-preview cards: the 1200x630 image WhatsApp, Facebook,
// LinkedIn, X, Slack and others show when someone shares a page's link.
// One card per main page, with the page's own headline on it.
//
// Output: public/images/share/<name>.jpg (wired up in src/lib/seo-data.js).
// The cards are committed, so this only needs re-running when a card changes:
//   node scripts/generate-share-cards.mjs
// It drives a local headless Edge or Chrome. Set BROWSER_PATH if yours is
// somewhere else.

import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync, mkdtempSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import process from 'node:process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const imagesDir = join(root, 'public', 'images')
const outDir = join(imagesDir, 'share')
mkdirSync(outDir, { recursive: true })

// The headline's second part, in <o>…</o>, is set in orange.
const cards = [
  { name: 'home',           eyebrow: 'Technology · Innovation · Leadership', head: 'Where the network ends, <o>our work begins.</o>', sub: 'Websites, apps and business systems that people actually use.', photo: 'hero-tech.jpg' },
  { name: 'about',          eyebrow: 'About Us',            head: 'Built in Juba, <o>for South Sudan.</o>',          sub: 'Our story, our mission and the values behind our work.',      photo: 'company-story.jpg' },
  { name: 'services',       eyebrow: 'Our Services',        head: 'From concept <o>to launch.</o>',                  sub: 'Web, mobile, UI/UX design, branding and IT consulting.',       photo: 'software-dev.jpg' },
  { name: 'work',           eyebrow: 'Our Work',            head: 'Platforms people <o>actually use.</o>',           sub: 'Live products and brand identities we have delivered.',        photo: 'web-mobile-apps.jpg' },
  { name: 'innovation-hub', eyebrow: 'Innovation Hub',      head: 'Digital skills for <o>the next generation.</o>',  sub: 'Training and support for young people in South Sudan.',        photo: 'edtech-learning.jpg' },
  { name: 'contact',        eyebrow: 'Contact Us',          head: "Let's talk about <o>your project.</o>",           sub: '+211 925 277 700 · info@sleeknexuscreative.com',               photo: 'about-preview.jpg' },
  { name: 'get-started',    eyebrow: 'Get Started',         head: 'Start your project <o>with SNC.</o>',             sub: "Tell us what you need and we'll plan it with you.",           photo: 'about-preview.jpg' },
  { name: 'web-dev',        eyebrow: 'Web Development',     head: 'Websites and web apps <o>that work.</o>',         sub: 'Custom websites and web apps, built to last.',                 photo: 'web-development.jpg' },
  { name: 'mobile-apps',    eyebrow: 'Mobile Apps',         head: 'Apps for iOS <o>and Android.</o>',                sub: 'Cross-platform mobile apps built for real users.',             photo: 'mobile-development.jpg' },
  { name: 'ui-ux',          eyebrow: 'UI/UX Design',        head: 'Designed around <o>people.</o>',                  sub: 'Human-centred interfaces that are simple to use.',             photo: 'ui-ux.jpg' },
  { name: 'branding',       eyebrow: 'Branding & Identity', head: 'Brands people <o>remember.</o>',                  sub: 'Logos, identities and print that stand out.',                  photo: 'fresh-identity.png' },
  { name: 'consulting',     eyebrow: 'IT Consulting',       head: 'Technology that <o>moves you forward.</o>',       sub: 'Digital transformation and practical IT advice.',              photo: 'Torward.jpg' },
]

const fontUrl = pathToFileURL(join(root, 'node_modules', '@fontsource-variable', 'inter', 'files', 'inter-latin-wght-normal.woff2')).href
const fileUrl = (f) => pathToFileURL(join(imagesDir, f)).href
const logoData = `data:image/png;base64,${readFileSync(join(imagesDir, 'snc-logo.png')).toString('base64')}`

const page = ({ eyebrow, head, sub, photo }) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url('${fontUrl}') format('woff2'); font-weight: 100 900; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { font-family: Inter, sans-serif; background: #13232D; color: #fff; position: relative; -webkit-font-smoothing: antialiased; }
.dots { position: absolute; inset: 0; background-image: radial-gradient(rgba(255,255,255,.07) 1.5px, transparent 1.7px); background-size: 22px 22px; }
.photo { position: absolute; top: 0; right: 0; width: 520px; height: 630px; clip-path: polygon(120px 0, 100% 0, 100% 100%, 0 100%); }
.photo img { width: 100%; height: 100%; object-fit: cover; }
.photo::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(19,35,45,.55), rgba(19,35,45,.05) 60%); }
.slash { position: absolute; top: 0; right: 0; width: 520px; height: 630px; }
.slash path { fill: #FE7F2D; }
.copy { position: absolute; left: 68px; top: 58px; bottom: 54px; width: 640px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 16px; }
.brand .logo { width: 64px; height: 64px; border-radius: 50%; background: #fff; display: flex; align-items: center; justify-content: center; }
.brand .logo img { width: 50px; height: 50px; object-fit: contain; }
.brand span { font-weight: 900; font-size: 24px; letter-spacing: .02em; text-transform: uppercase; color: #FE7F2D; }
.eyebrow { margin-top: auto; font-size: 18px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; color: #FE7F2D; }
h1 { margin-top: 14px; font-size: 60px; line-height: 1.04; font-weight: 900; letter-spacing: -.025em; text-transform: uppercase; }
h1 o { display: block; color: #FE7F2D; }
.sub { margin-top: 18px; font-size: 24px; line-height: 1.4; color: rgba(255,255,255,.78); max-width: 600px; }
.url { margin-top: auto; padding-top: 26px; display: flex; align-items: center; gap: 14px; font-size: 22px; font-weight: 700; }
.url::before { content: ''; width: 40px; height: 4px; background: #FE7F2D; }
.url em { font-style: normal; font-weight: 500; color: rgba(255,255,255,.6); }
</style></head><body>
<div class="dots"></div>
<div class="photo"><img src="${fileUrl(photo)}"></div>
<svg class="slash" viewBox="0 0 520 630"><path d="M120 0 H150 L30 630 H0 Z"/></svg>
<div class="copy">
  <div class="brand"><div class="logo"><img src="${logoData}"></div><span>Sleek Nexus Creative</span></div>
  <p class="eyebrow">${eyebrow}</p>
  <h1>${head}</h1>
  <p class="sub">${sub}</p>
  <p class="url">sleeknexuscreative.com <em>· Juba, South Sudan</em></p>
</div>
</body></html>`

const candidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)
const browser = candidates.find((p) => existsSync(p))
if (!browser) { console.error('No Edge or Chrome found: set BROWSER_PATH.'); process.exit(1) }

const work = mkdtempSync(join(tmpdir(), 'snc-share-'))
const port = 9300 + Math.floor(Math.random() * 300)
const proc = spawn(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${join(work, 'profile')}`, 'about:blank'])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let wsUrl
for (let i = 0; i < 120 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page').webSocketDebuggerUrl } catch { await sleep(250) }
}
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pending = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id) } }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })

await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
await send('Page.enable')
for (const card of cards) {
  const html = join(work, `${card.name}.html`)
  writeFileSync(html, page(card))
  await send('Page.navigate', { url: pathToFileURL(html).href })
  await sleep(800)
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))))', awaitPromise: true })
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } })
  writeFileSync(join(outDir, `${card.name}.jpg`), Buffer.from(shot.result.data, 'base64'))
  console.log('saved', `public/images/share/${card.name}.jpg`)
}
ws.close(); proc.kill(); process.exit(0)
