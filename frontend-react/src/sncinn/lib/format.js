// Money, dates and labels, formatted the same way on every screen.

export const usd = (n) =>
  `$${Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const ssp = (n) => `SSP ${Math.round(Number(n ?? 0)).toLocaleString('en-US')}`

// "$120.00 · SSP 540,000" at the hotel's rate.
export const both = (usdAmount, rate) => `${usd(usdAmount)} · ${ssp(Number(usdAmount ?? 0) * Number(rate ?? 0))}`

// Local calendar dates as YYYY-MM-DD (never shifted by time zone).
export const isoDate = (d = new Date()) => {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number)
  return isoDate(new Date(y, m - 1, d + n))
}
export const nightsBetween = (from, to) => {
  const [a, b] = [from, to].map((s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) })
  return Math.round((b - a) / 86_400_000)
}

export const day = (iso) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const shortDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })
export const dateTime = (ts) =>
  ts ? new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
export const ago = (ts) => {
  const mins = Math.round((Date.now() - new Date(ts).getTime()) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

export const ROLE_LABELS = {
  owner: 'Owner',
  manager: 'Manager',
  receptionist: 'Receptionist',
  housekeeping: 'Housekeeping',
  maintenance: 'Maintenance',
}

export const BOOKING_STATUS = {
  reserved: { label: 'Reserved', tone: 'blue' },
  checked_in: { label: 'Checked in', tone: 'green' },
  checked_out: { label: 'Checked out', tone: 'gray' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  no_show: { label: 'No-show', tone: 'red' },
}

export const ROOM_STATUS = {
  available: { label: 'Available', tone: 'green' },
  occupied: { label: 'Occupied', tone: 'blue' },
  dirty: { label: 'Needs cleaning', tone: 'orange' },
  cleaning: { label: 'Being cleaned', tone: 'yellow' },
  out_of_service: { label: 'Out of service', tone: 'red' },
}

export const SOURCES = { walk_in: 'Walk-in', phone: 'Phone', online: 'Online', corporate: 'Corporate / NGO' }
export const METHODS = { cash: 'Cash', mobile_money: 'Mobile money', bank_transfer: 'Bank transfer', card: 'Card' }
export const REQUEST_KINDS = {
  cleaning: { label: 'Room cleaning', icon: 'fa-spray-can-sparkles' },
  towels: { label: 'Fresh towels', icon: 'fa-bath' },
  maintenance: { label: 'Something is broken', icon: 'fa-screwdriver-wrench' },
  room_service: { label: 'Food or drinks', icon: 'fa-utensils' },
  other: { label: 'Something else', icon: 'fa-comment-dots' },
}
// What the hotel offers beyond the room (hotel_services.category).
export const SERVICE_CATEGORIES = {
  food: { label: 'Food & drinks', icon: 'fa-utensils' },
  laundry: { label: 'Laundry', icon: 'fa-shirt' },
  transport: { label: 'Transport', icon: 'fa-car-side' },
  wellness: { label: 'Wellness', icon: 'fa-spa' },
  business: { label: 'Business', icon: 'fa-briefcase' },
  tours: { label: 'Tours & trips', icon: 'fa-map-location-dot' },
  other: { label: 'Other', icon: 'fa-concierge-bell' },
}
// What a hotel photo shows: the tabs of the gallery on the hotel's public page.
// A photo can also belong to one room type (`room`) or one service (`service`),
// by name; it then shows on that room's or service's card as well.
// Stored in hotels.photos as { url, caption, category, room, service }.
export const PHOTO_CATEGORIES = {
  rooms: { label: 'Rooms', icon: 'fa-bed' },
  dining: { label: 'Restaurant & bar', icon: 'fa-utensils' },
  services: { label: 'Services', icon: 'fa-bell-concierge' },
  grounds: { label: 'Compound & pool', icon: 'fa-tree' },
  events: { label: 'Meetings & events', icon: 'fa-people-group' },
}
export const roomPhotos = (photos = [], name) => photos.filter((p) => p.room === name)
export const servicePhotos = (photos = [], name) => photos.filter((p) => p.service === name)
export const URGENCY = {
  low: { label: 'Can wait', tone: 'gray' },
  normal: { label: 'Normal', tone: 'blue' },
  urgent: { label: 'Urgent', tone: 'red' },
}
export const TASK_KINDS = {
  checkout_clean: 'Check-out clean',
  stayover_clean: 'Stay-over clean',
  inspection: 'Inspection',
  deep_clean: 'Deep clean',
}
export const ID_TYPES = { national_id: 'National ID', passport: 'Passport', driving_licence: 'Driving licence', other: 'Other' }

// CSV that opens cleanly in Excel (BOM for UTF-8, quoted cells).
export function downloadCsv(filename, rows) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const text = [cols.map(cell).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}
