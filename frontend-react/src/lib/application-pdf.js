// Builds the downloadable PDF of one application, in Sleek Nexus Creative's
// own "nexus" style: connected points and lines. Page 1 is an acknowledgement
// with a navy side panel; the pages after it summarise every answer along a
// connected timeline. Made in the browser and saved as a file (no print
// dialog). jsPDF is loaded only when someone clicks Download.
import { FORM_TASKS, TASKS, FIELD_LABELS, program, stage, fileSize, doneCount } from './applications'
import { EMAIL, PHONE_DISPLAY } from './site'

// ── Brand
const NAVY = [35, 61, 77]
const NAVY_DEEP = [26, 46, 59]
const NAVY_LINE = [70, 102, 122]
const NAVY_SOFT = [150, 172, 186]
const ORANGE = [254, 127, 45]
const PEACH = [255, 196, 158]
const ORANGE_INK = [178, 78, 10]
const INK = [30, 42, 52]
const BODY = [62, 74, 86]
const MUTED = [118, 128, 146]
const HAIR = [226, 230, 235]
const WHITE = [255, 255, 255]
const GREEN = [22, 150, 74]
const SITE = 'sleeknexuscreative.com'
const CITY = 'Juba, South Sudan'

const TONES = {
  navy: { bg: [214, 226, 235], ink: NAVY },
  amber: { bg: [254, 236, 190], ink: [134, 60, 12] },
  green: { bg: [210, 244, 222], ink: [20, 96, 50] },
  gray: { bg: [226, 230, 236], ink: [70, 80, 94] },
}

// Answers that read better across the full width.
const LONG = new Set(['problemTitle', 'problem', 'affected', 'tried', 'goal', 'notes', 'files', 'help'])

const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
// The built-in PDF fonts cover Western European characters only.
const clean = (s) => String(s ?? '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\n\r\t\x20-\x7E\u00A0-\u00FF–—•€·]/g, '').trim()
const filled = (v) => Array.isArray(v) ? v.length > 0 : typeof v === 'boolean' ? v : clean(v).length > 0

// A small seeded random generator, so the same ID always draws the same pattern.
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The logo, shrunk to a small PNG so the PDF stays light (the original is large).
async function logoData() {
  try {
    const img = new Image()
    img.src = '/images/snc-logo-128.webp'
    await img.decode()
    const c = document.createElement('canvas')
    c.width = 128; c.height = 128
    c.getContext('2d').drawImage(img, 0, 0, 128, 128)
    return c.toDataURL('image/png')
  } catch { return null }
}

/** Download `<application ID>.pdf`, e.g. 2090869603.pdf. */
export async function downloadApplicationPdf(app) {
  const [{ jsPDF }, logo] = await Promise.all([import('jspdf'), logoData()])
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const submitted = app.status === 'submitted'
  const p = program(app.program)
  const st = submitted ? stage(app.stage) : { label: 'Draft', tone: 'gray', text: '' }
  const d = app.data
  const name = clean(d.name) || 'Applicant'
  const first = name.split(/\s+/)[0]
  const title = clean(d.problemTitle) || p.title

  // ── Drawing helpers
  const font = (size, style = 'normal', color = INK) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color) }
  const fill = (c) => doc.setFillColor(...c)
  const stroke = (c, w = 0.5) => { doc.setDrawColor(...c); doc.setLineWidth(w) }
  const label = (t, x, yy, color = MUTED, opts = {}) => { font(6.8, 'bold', color); doc.text(t.toUpperCase(), x, yy, { charSpace: 0.9, ...opts }) }
  const chip = (text, x, yy, tone) => {
    font(8, 'bold'); const w = doc.getTextWidth(text) + 16
    fill(tone.bg); doc.roundedRect(x, yy - 10.5, w, 15, 7.5, 7.5, 'F')
    doc.setTextColor(...tone.ink); doc.text(text, x + 8, yy)
    return w
  }

  // ════════════════════════════════════════════════════════════════════════
  // PAGE 1 — acknowledgement
  // ════════════════════════════════════════════════════════════════════════
  const SB = 196 // side panel width
  fill(NAVY); doc.rect(0, 0, SB, H, 'F')
  fill(NAVY_DEEP); doc.rect(0, H - 150, SB, 150, 'F')
  fill(ORANGE); doc.rect(SB, 0, 3, H, 'F')

  // Brand
  if (logo) {
    fill(WHITE); doc.circle(42, 52, 17, 'F')
    try { doc.addImage(logo, 'PNG', 29, 39, 26, 26) } catch { /* optional */ }
  }
  font(12.5, 'bold', WHITE); doc.text('SLEEK NEXUS', 68, 50, { charSpace: 0.4 })
  font(7.5, 'bold', ORANGE); doc.text('CREATIVE', 68, 61, { charSpace: 2.4 })

  // The nexus: a pattern of connected points drawn from the application ID,
  // so no two applications share the same one.
  {
    const rnd = seeded(Number(String(app.ref).replace(/\D/g, '').slice(-9)) || 7)
    const box = { x: 26, y: 96, w: SB - 52, h: 176 }
    const pts = Array.from({ length: 17 }, () => ({
      x: box.x + rnd() * box.w, y: box.y + rnd() * box.h, r: 1.4 + rnd() * 2.4, k: rnd(),
    }))
    pts.push({ x: box.x + box.w * 0.55, y: box.y + box.h * 0.48, r: 5.5, k: 2 }) // the hub
    stroke(NAVY_LINE, 0.6)
    pts.forEach((a, i) => {
      pts.map((b, j) => ({ j, dd: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 }))
        .filter((o) => o.j !== i).sort((m, n) => m.dd - n.dd).slice(0, 2)
        .forEach(({ j }) => doc.line(a.x, a.y, pts[j].x, pts[j].y))
    })
    // A few highlighted links into the hub.
    stroke(ORANGE, 0.8)
    const hub = pts.at(-1)
    pts.slice(0, -1).map((b) => ({ b, dd: (b.x - hub.x) ** 2 + (b.y - hub.y) ** 2 })).sort((m, n) => m.dd - n.dd).slice(0, 3)
      .forEach(({ b }) => doc.line(hub.x, hub.y, b.x, b.y))
    pts.forEach((pt) => {
      if (pt.k === 2) { stroke(ORANGE, 1); doc.circle(pt.x, pt.y, pt.r + 4, 'S'); fill(ORANGE); doc.circle(pt.x, pt.y, pt.r, 'F'); return }
      fill(pt.k > 0.82 ? ORANGE : pt.k > 0.62 ? WHITE : NAVY_SOFT)
      doc.circle(pt.x, pt.y, pt.r, 'F')
    })
    font(6.5, 'italic', NAVY_SOFT)
    doc.text(doc.splitTextToSize('This pattern is drawn from your application ID. No two are alike.', SB - 52), 26, box.y + box.h + 18)
  }

  // ID and facts
  let sy = 330
  label('Application ID', 26, sy, PEACH)
  font(20, 'bold', WHITE); doc.text(app.ref, 26, sy + 22, { charSpace: 0.6 })
  sy += 46
  stroke(NAVY_LINE, 0.6); doc.line(26, sy, SB - 26, sy); sy += 22
  const facts = [
    ['Program', p.title],
    [submitted ? 'Submitted' : 'Started', longDate(submitted ? app.submittedAt : app.createdAt)],
    ['Status', null],
    ['Progress', `${doneCount(app)} of ${TASKS.length} tasks complete`],
  ]
  facts.forEach(([k, v]) => {
    label(k, 26, sy, NAVY_SOFT)
    if (v === null) chip(st.label, 26, sy + 17, TONES[st.tone] ?? TONES.gray)
    else { font(10, 'bold', WHITE); doc.text(doc.splitTextToSize(v, SB - 52), 26, sy + 15) }
    sy += 40
  })

  // Contact, bottom of the panel
  let cy = H - 118
  label('Questions?', 26, cy, PEACH); cy += 18
  font(8.5, 'normal', WHITE)
  ;[EMAIL, `WhatsApp ${PHONE_DISPLAY}`, SITE, CITY].forEach((t) => { doc.text(t, 26, cy); cy += 14 })

  // ── Right column: the acknowledgement
  const RX = SB + 40, RW = W - RX - 46
  let y = 62
  label(submitted ? 'Acknowledgement of application' : 'Draft application copy', RX, y, ORANGE)
  font(8.5, 'normal', MUTED); doc.text(longDate(Date.now()), W - 46, y, { align: 'right' })
  y += 34
  font(25, 'bold', NAVY)
  const headline = submitted ? `Thank you, ${first}.\nWe have your application.` : `Your draft, ${first}.\nNot submitted yet.`
  const hl = doc.splitTextToSize(headline, RW)
  doc.setLineHeightFactor(1.15); doc.text(hl, RX, y); y += hl.length * 29 + 4
  fill(ORANGE); doc.rect(RX, y, 34, 3, 'F'); y += 26

  // Project
  label('Project', RX, y); y += 15
  font(13, 'bold', INK)
  const tl = doc.splitTextToSize(title, RW); doc.text(tl, RX, y); y += tl.length * 15 + 4
  font(9.5, 'normal', MUTED)
  doc.text(doc.splitTextToSize([p.title, clean(d.org)].filter(Boolean).join('  ·  '), RW), RX, y); y += 26

  // Body
  doc.setLineHeightFactor(1.55)
  const para = (text, color = BODY, size = 10.2, style = 'normal') => {
    font(size, style, color)
    const lines = doc.splitTextToSize(text, RW)
    doc.text(lines, RX, y); y += lines.length * size * 1.55 + 9
  }
  para(`Dear ${name},`, INK)
  if (submitted) {
    para(`Sleek Nexus Creative has received your project application${d.org ? ` on behalf of ${clean(d.org)}` : ''}, submitted under the ${p.title} program on ${longDate(app.submittedAt)}.`)
    para(`Current status: ${st.label}. ${st.text}`)
  } else {
    para(`This is a copy of your draft application under the ${p.title} program. It has not been sent to Sleek Nexus Creative yet, and the answers can still change. ${doneCount(app)} of ${TASKS.length} tasks are complete.`)
    para('When you submit it in the portal, you can download your acknowledgement.')
  }
  if (submitted && app.teamMessage) {
    const msg = doc.splitTextToSize(clean(app.teamMessage), RW - 22).slice(0, 8)
    doc.setFont('times', 'bold'); doc.setFontSize(46); doc.setTextColor(...ORANGE); doc.text('\u201C', RX - 3, y + 26)
    label('A note from our team', RX + 22, y + 4, ORANGE_INK)
    font(10.2, 'italic', INK); doc.text(msg, RX + 22, y + 20)
    y += 20 + msg.length * 15.8 + 12
  }
  para(`Your answers are summarised on the following pages. Please quote application ID ${app.ref} whenever you contact us about this project.`)

  // Sign-off with the hexagon emblem
  y += 6
  font(10.2, 'normal', BODY); doc.text('With appreciation,', RX, y); y += 30
  font(11, 'bold', INK); doc.text('The Applications Team', RX, y); y += 15
  font(10, 'bold', ORANGE); doc.text('Sleek Nexus Creative', RX, y)
  hexEmblem(W - 46 - 46, y - 24)

  font(7.2, 'italic', MUTED)
  doc.setLineHeightFactor(1.35)
  doc.text(doc.splitTextToSize(`Issued by the Sleek Nexus Creative online applications portal. To confirm this document, email ${EMAIL} with the application ID.`, RW), RX, H - 46)

  // Hexagon emblem: SNC at the centre, points on each corner.
  function hexEmblem(cx, cy0) {
    const hex = (r) => Array.from({ length: 6 }, (_, k) => [cx + r * Math.cos(Math.PI / 6 + k * Math.PI / 3), cy0 + r * Math.sin(Math.PI / 6 + k * Math.PI / 3)])
    const pathOf = (pts) => pts.slice(1).map((q, i) => [q[0] - pts[i][0], q[1] - pts[i][1]])
    const main = submitted ? NAVY : [150, 158, 170], accent = submitted ? ORANGE : [190, 196, 205]
    const outer = hex(42), inner = hex(34)
    stroke(main, 1.6); doc.lines(pathOf(outer), outer[0][0], outer[0][1], [1, 1], 'S', true)
    stroke(accent, 0.7); doc.lines(pathOf(inner), inner[0][0], inner[0][1], [1, 1], 'S', true)
    outer.forEach(([x, yy]) => { fill(WHITE); doc.circle(x, yy, 3.2, 'F'); fill(accent); doc.circle(x, yy, 2, 'F') })
    font(14, 'bold', main); doc.text('SNC', cx, cy0 + 1, { align: 'center' })
    font(5, 'bold', submitted ? ORANGE_INK : main)
    doc.text(submitted ? 'ACKNOWLEDGED' : 'DRAFT', cx, cy0 + 10.5, { align: 'center', charSpace: 0.4 })
    font(5, 'normal', MUTED); doc.text(shortDate(submitted ? app.submittedAt : Date.now()).toUpperCase(), cx, cy0 + 17.5, { align: 'center' })
  }

  // ════════════════════════════════════════════════════════════════════════
  // PAGES 2+ — summary along a connected timeline
  // ════════════════════════════════════════════════════════════════════════
  const RAIL = 30, L = 72, X = L + 30, R = W - 46, CW = R - X, TOP = 92, BOTTOM = H - 58
  const NODE_X = L + 8
  doc.setLineHeightFactor(1.15)
  doc.addPage()
  y = TOP
  const newPage = () => { doc.addPage(); y = TOP }
  const room = (h) => { if (y + h > BOTTOM) newPage() }
  // The dotted spine beside every block, so sections read as one connected path.
  const spine = (y1, y2) => { stroke(HAIR, 1); doc.setLineDashPattern([1.2, 3], 0); doc.line(NODE_X, y1, NODE_X, y2); doc.setLineDashPattern([], 0) }

  // Title of the summary
  label('Application summary', L, y, ORANGE)
  font(19, 'bold', NAVY); doc.text(doc.splitTextToSize(title, R - L)[0], L, y + 24)
  font(9, 'normal', MUTED); doc.text(`${p.title}  ·  ID ${app.ref}  ·  ${submitted ? `Submitted ${shortDate(app.submittedAt)}` : 'Draft'}`, L, y + 41)
  y += 66

  const LH = 13.5
  const valueLines = (f, width) => {
    font(10)
    const v = d[f]
    if (f === 'files') return v.map((x) => `${clean(x.name)}  ·  ${fileSize(x.size)}`)
    if (Array.isArray(v)) return doc.splitTextToSize(v.map(clean).join(', '), width)
    if (typeof v === 'boolean') return [v ? 'Yes' : 'No']
    return doc.splitTextToSize(clean(v), width)
  }
  // One answer: small label, value under it, hairline below.
  const row = (f, x, w, lines, h) => {
    label(FIELD_LABELS[f], x, y + 12)
    font(10, 'normal', INK)
    lines.forEach((l, i) => {
      const ly = y + 27 + i * LH
      if (f === 'files') { stroke(ORANGE, 1); doc.circle(x + 3, ly - 3.3, 2.6, 'S'); font(10, 'normal', INK); doc.text(l, x + 12, ly) }
      else doc.text(l, x, ly)
    })
    stroke(HAIR, 0.6); doc.line(x, y + h - 1, x + w, y + h - 1)
  }

  FORM_TASKS.forEach((t, i) => {
    const fields = t.fields.filter((f) => filled(d[f]))
    room(84)
    // Section node and big outlined number
    const top = y
    fill(WHITE); doc.circle(NODE_X, y + 2, 8, 'F')
    stroke(ORANGE, 1.6); doc.circle(NODE_X, y + 2, 6.5, 'S')
    fill(ORANGE); doc.circle(NODE_X, y + 2, 2.6, 'F')
    stroke(ORANGE, 0.9); font(26, 'bold')
    doc.text(String(i + 1).padStart(2, '0'), X, y + 12, { renderingMode: 'stroke' })
    stroke(HAIR, 0.5)
    font(13, 'bold', NAVY); doc.text(t.title, X + 46, y + 3)
    font(8.5, 'normal', MUTED); doc.text(t.desc, X + 46, y + 15)
    y += 32
    spine(top + 11, y)

    if (!fields.length) {
      font(9.5, 'italic', MUTED); doc.text('Not answered yet', X, y + 12)
      spine(y, y + 30); y += 30
      return
    }
    const half = (CW - 22) / 2
    let pending = null
    const pair = (a, b) => {
      const la = valueLines(a, half), lb = b ? valueLines(b, half) : []
      const h = 27 + Math.max(la.length, lb.length || 1) * LH + 8
      room(h)
      spine(y, y + h)
      row(a, X, half, la, h)
      if (b) row(b, X + half + 22, half, lb, h)
      y += h + 4
    }
    for (const f of fields) {
      if (!LONG.has(f)) { if (pending) { pair(pending, f); pending = null } else pending = f; continue }
      if (pending) { pair(pending, null); pending = null }
      if (f === 'help') {
        // Outlined chips
        font(9, 'bold')
        const rows = [[]]; let w0 = 0
        d[f].map(clean).forEach((c) => {
          const w = doc.getTextWidth(c) + 20
          if (w0 + w > CW && rows.at(-1).length) { rows.push([]); w0 = 0 }
          rows.at(-1).push([c, w]); w0 += w + 6
        })
        const h = 22 + rows.length * 23 + 8
        room(h); spine(y, y + h)
        label(FIELD_LABELS[f], X, y + 12)
        rows.forEach((r, ri) => {
          let x = X
          r.forEach(([c, w]) => {
            stroke(ORANGE, 0.9); doc.roundedRect(x, y + 19 + ri * 23, w, 17, 8.5, 8.5, 'S')
            font(9, 'bold', ORANGE_INK); doc.text(c, x + 10, y + 30.6 + ri * 23)
            x += w + 6
          })
        })
        stroke(HAIR, 0.6); doc.line(X, y + h - 1, R, y + h - 1)
        y += h + 4
        continue
      }
      let lines = valueLines(f, CW)
      while (lines.length) {
        room(27 + LH * Math.min(lines.length, 3) + 8)
        const fit = Math.max(1, Math.floor((BOTTOM - y - 35) / LH))
        const part = lines.slice(0, fit)
        const h = 27 + part.length * LH + 8
        spine(y, y + h); row(f, X, CW, part, h); y += h + 4
        lines = lines.slice(part.length)
        if (lines.length) newPage()
      }
    }
    if (pending) pair(pending, null)
    y += 18
  })

  // Final node: the declaration
  room(50)
  const ok = submitted && d.consent
  fill(ok ? GREEN : [160, 168, 180]); doc.circle(NODE_X, y + 4, 8, 'F')
  stroke(WHITE, 1.8)
  if (ok) doc.lines([[2.6, 3], [5.2, -6.4]], NODE_X - 4, y + 4.4)
  else doc.line(NODE_X - 3.5, y + 4, NODE_X + 3.5, y + 4)
  font(11, 'bold', INK); doc.text(ok ? 'Declaration confirmed' : 'Not submitted yet', X, y + 7)
  font(8.8, 'normal', MUTED)
  doc.text(doc.splitTextToSize(ok
    ? `${name} confirmed that this information is correct and agreed to be contacted about it, on ${longDate(app.submittedAt)}.`
    : 'This is a draft. The answers can still change before the application is submitted.', CW), X, y + 21)

  // ── Rail, header and footer on the summary pages
  const pages = doc.getNumberOfPages()
  for (let n = 2; n <= pages; n++) {
    doc.setPage(n)
    fill(NAVY); doc.rect(0, 0, RAIL, H, 'F')
    fill(ORANGE); doc.rect(0, 0, RAIL, 58, 'F')
    font(7, 'bold', WHITE)
    doc.text(`SLEEK NEXUS CREATIVE   ·   APPLICATION ${app.ref}`, RAIL / 2 + 2.5, H - 40, { angle: 90, charSpace: 1.2 })
    // Small brand mark top right
    if (logo) { try { doc.addImage(logo, 'PNG', R - 16, 32, 16, 16) } catch { /* optional */ } }
    font(8, 'bold', NAVY); doc.text('Sleek Nexus Creative', R - 22, 43, { align: 'right' })
    stroke(HAIR, 0.6); doc.line(L, 60, R, 60)
    // Footer
    stroke(HAIR, 0.6); doc.line(L, H - 38, R, H - 38)
    font(7.5, 'normal', MUTED); doc.text(`${SITE}  ·  ${EMAIL}  ·  ${PHONE_DISPLAY}`, L, H - 24)
    font(7.5, 'bold', NAVY); doc.text(`${n} / ${pages}`, R, H - 24, { align: 'right' })
  }
  doc.setPage(1)
  font(7.5, 'bold', NAVY_SOFT); doc.text(`1 / ${pages}`, SB - 26, H - 24, { align: 'right' })

  doc.setProperties({ title: `Application ${app.ref} – ${title}`, author: 'Sleek Nexus Creative', subject: p.title, creator: SITE })
  doc.save(`${app.ref}.pdf`)
}
