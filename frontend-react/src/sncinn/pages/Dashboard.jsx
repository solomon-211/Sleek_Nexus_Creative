// Today at a glance, only what needs doing: tonight's occupancy, four
// numbers to act on, who is arriving / staying / leaving (one tap to act),
// open guest requests, the next seven nights, and a live board of every room
// (tap a room to change its status right here). Trends and money breakdowns
// live in Reports.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, LogOut } from '../icons'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read, write, useAction } from '../lib/api'
import { isoDate, addDays, shortDay, usd, ssp, ago, REQUEST_KINDS, ROOM_STATUS, BOOKING_STATUS } from '../lib/format'
import { Avatar, Badge, Card, Empty, Loading, Modal, Notice, PageHead, QueryState, Stat, Table, Tabs, toneClass } from '../ui'

export default function Dashboard() {
  const { hotel, membership } = useSession()
  const today = isoDate()
  const monthStart = `${today.slice(0, 8)}01`
  const h = hotel.id
  const [list, setList] = useState('arriving')

  const rooms = useQuery(`rooms:${h}`, () => read.rooms(h))
  const stays = useQuery(`dash-bookings:${h}:${today}`, () => read.bookings(h, { from: addDays(today, -1), to: addDays(today, 1) }))
  const money = useQuery(`dash-pay:${h}:${monthStart}`, () => read.payments(h, monthStart, addDays(today, 1)))
  const requests = useQuery(`requests:${h}`, () => read.requests(h))
  const week = useQuery(`dash-week:${h}:${today}`, () => read.bookingsBetween(h, today, addDays(today, 7)))
  const inHouseIds = (stays.data ?? []).filter((b) => b.status === 'checked_in').map((b) => b.id)
  const folios = useQuery(inHouseIds.length ? `dash-folios:${inHouseIds.join(',').slice(0, 200)}:${inHouseIds.length}` : null, () => read.folios(inHouseIds))

  if (rooms.loading || stays.loading) return <Loading />

  const roomList = rooms.data ?? []
  const bookings = stays.data ?? []
  const payments = money.data ?? []
  const open = (requests.data ?? []).filter((r) => r.status !== 'done')
  const rate = Number(hotel.exchange_rate)

  const sellable = roomList.filter((r) => r.status !== 'out_of_service').length
  const occupied = roomList.filter((r) => r.status === 'occupied').length
  const occupancy = sellable ? Math.round((occupied / sellable) * 100) : 0
  const waiting = bookings.filter((b) => b.status === 'reserved' && b.check_in <= today)
  const leaving = bookings.filter((b) => b.status === 'checked_in' && b.check_out <= today)
  const inHouse = bookings.filter((b) => b.status === 'checked_in')
  const todayPaid = payments.filter((p) => isoDate(p.created_at) === today).reduce((s, p) => s + Number(p.amount_usd), 0)
  const monthPaid = payments.reduce((s, p) => s + Number(p.amount_usd), 0)
  const owed = (folios.data ?? []).reduce((s, f) => s + Math.max(0, Number(f.balance_usd)), 0)
  const overdue = open.filter((r) => r.escalated).length
  const toClean = roomList.filter((r) => r.status === 'dirty').length
  const cleaning = roomList.filter((r) => r.status === 'cleaning').length
  // Overdue requests first, then newest.
  const queue = [...open].sort((a, b) => (b.escalated ? 1 : 0) - (a.escalated ? 1 : 0) || String(b.created_at).localeCompare(String(a.created_at)))

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = (membership?.full_name || '').replace(/^You \(.*\)$/, '').split(' ')[0]

  const lists = {
    arriving: { rows: waiting, empty: 'No one waiting to check in', icon: 'fa-plane-arrival' },
    inhouse: { rows: inHouse, empty: 'No guests in house', icon: 'fa-bed' },
    leaving: { rows: leaving, empty: 'No check-outs due', icon: 'fa-plane-departure' },
  }

  // The latest bookings around today, newest arrival first.
  const recent = [...new Map([...(week.data ?? []), ...bookings].map((x) => [x.id, x])).values()]
    .filter((x) => x.status !== 'cancelled')
    .sort((x, y) => String(y.check_in).localeCompare(String(x.check_in)))
    .slice(0, 6)
  const guestsIn = inHouse.reduce((n, b) => n + (Number(b.adults ?? 1) || 1) + (Number(b.children ?? 0) || 0), 0)

  return (
    <>
      <QueryState query={rooms} />

      <PageHead icon="fa-gauge-high" title="Dashboard"
        subtitle={`${greeting}${firstName ? `, ${firstName}` : ''}. Here is ${hotel.name} today.`}
        actions={<span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-dark shadow-sm">
          <i className="fas fa-calendar-day text-primary" aria-hidden="true" />
          {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
        </span>} />

      {/* ── Four numbers ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/sncinn/app/rooms" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Total rooms" value={roomList.length} sub={`${roomList.filter((r) => r.status === 'available').length} available now · ${occupancy}% occupied`} icon="fa-bed" tone="navy" />
        </Link>
        <Link to="/sncinn/app/bookings" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Arriving today" value={waiting.length} sub={`${leaving.length} leaving today`} icon="fa-calendar-check" tone="navy" />
        </Link>
        <Link to="/sncinn/app/guests" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Guests in house" value={guestsIn} sub={`In ${inHouse.length} room${inHouse.length === 1 ? '' : 's'}${owed > 0 ? ` · ${usd(owed)} still owed` : ' · all bills paid'}`} icon="fa-users" tone="navy" />
        </Link>
        <Link to="/sncinn/app/reports" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Money in this month" value={usd(monthPaid)} sub={`${usd(todayPaid)} today · ${ssp(monthPaid * rate)}`} icon="fa-dollar-sign" tone="navy" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* ── Booking statistics ── */}
        <Card className="xl:col-span-3" title="Booking statistics" subtitle="Rooms booked each night, the next 7 nights"
          actions={<Link to="/sncinn/app/calendar" className="text-sm font-semibold text-[#A8420B] hover:underline">Calendar</Link>}>
          <NightsChart bookings={week.data ?? []} sellable={sellable} today={today} />
        </Card>

        {/* ── Room status ── */}
        <Card className="xl:col-span-2" title="Room status" subtitle="Every room, right now"
          actions={<Link to="/sncinn/app/rooms" className="text-sm font-semibold text-[#A8420B] hover:underline">Rooms</Link>}>
          <RoomDonut rooms={roomList} />
        </Card>

        {/* ── Recent bookings ── */}
        <Card className="xl:col-span-3" padded={false} title="Recent bookings" subtitle="Current and upcoming stays"
          actions={<Link to="/sncinn/app/bookings" className="text-sm font-semibold text-[#A8420B] hover:underline">View all</Link>}>
          {recent.length === 0 ? <Empty icon="fa-calendar" title="No bookings yet" /> : (
            <Table head={['#', 'Guest', 'Room', 'Check in', 'Check out', 'Status']}>
              {recent.map((b, i) => (
                <tr key={b.id} className="transition-colors hover:bg-[#FFF8F2]">
                  <td className="px-5 py-3 text-gray-400">{i + 1}</td>
                  <td className="px-5 py-3">
                    <Link to={`/sncinn/app/bookings/${b.id}`} className="flex items-center gap-2.5 font-semibold text-dark hover:text-[#A8420B]">
                      <Avatar name={b.guests?.full_name} size="sm" /> <span className="truncate">{b.guests?.full_name}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-semibold text-dark">{b.rooms?.number ?? roomList.find((r) => r.id === b.room_id)?.number ?? '—'}</td>
                  <td className="px-5 py-3 text-gray-600">{shortDay(b.check_in)}</td>
                  <td className="px-5 py-3 text-gray-600">{shortDay(b.check_out)}</td>
                  <td className="px-5 py-3"><Badge tone={BOOKING_STATUS[b.status]?.tone}>{BOOKING_STATUS[b.status]?.label ?? b.status}</Badge></td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        {/* ── Quick actions ── */}
        <Card className="xl:col-span-2" title="Quick actions">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ['/sncinn/app/bookings/new', 'fa-calendar-plus', 'New booking'],
              ['/sncinn/app/calendar', 'fa-calendar-days', 'Room calendar'],
              ['/sncinn/app/guests', 'fa-user-group', 'Guests'],
              ['/sncinn/app/requests', 'fa-bell-concierge', 'Requests'],
              ['/sncinn/app/rooms', 'fa-bed', 'Room status'],
              ['/sncinn/app/reports', 'fa-chart-column', 'Reports'],
            ].map(([to, icon, label]) => (
              <Link key={to} to={to} className="group flex flex-col items-center gap-2 rounded-xl border border-[#F1D9C4] bg-[#FFFAF5] px-2 py-4 text-center transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-white hover:shadow-[0_10px_22px_-14px_rgba(19,35,45,0.5)]">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#13232D] text-primary transition-colors group-hover:bg-primary group-hover:text-[#13232D]"><i className={`fas ${icon}`} aria-hidden="true" /></span>
                <span className="text-xs font-semibold text-dark">{label}</span>
              </Link>
            ))}
          </div>
        </Card>

        {/* ── Guests today ── */}
        <Card className="xl:col-span-3" padded={false} title="Guests today" subtitle="Tap a guest to check in, take payment or check out">
          <div className="p-3 pb-0 sm:p-4 sm:pb-0">
            <Tabs label="Guest list" value={list} onChange={setList} tabs={[
              { value: 'arriving', label: 'Arriving', count: waiting.length },
              { value: 'inhouse', label: 'In house', count: inHouse.length },
              { value: 'leaving', label: 'Leaving', count: leaving.length },
            ]} />
          </div>
          {lists[list].rows.length === 0 ? <Empty icon={lists[list].icon} title={lists[list].empty} /> : (
            <ul className="divide-y divide-gray-100 p-2">
              {lists[list].rows.map((b) => (
                <li key={b.id}>
                  <Link to={`/sncinn/app/bookings/${b.id}`} className="group flex items-center gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-gray-50">
                    <Avatar name={b.guests?.full_name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-dark">{b.guests?.full_name}</p>
                      <p className="truncate text-xs text-gray-500">
                        Room {b.rooms?.number} · {shortDay(b.check_in)} → {shortDay(b.check_out)}{b.company ? ` · ${b.company}` : ''}
                      </p>
                    </div>
                    {list === 'arriving' && (b.check_in < today ? <Badge tone="orange">Late arrival</Badge> : null)}
                    <span className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold sm:inline-flex ${list === 'arriving' ? 'bg-dark text-white' : list === 'leaving' ? 'bg-primary text-dark' : 'bg-gray-100 text-dark'}`}>
                      {list === 'arriving' ? <><LogIn size={13} aria-hidden="true" /> Check in</> : list === 'leaving' ? <><LogOut size={13} aria-hidden="true" /> Check out</> : <>View bill</>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* ── Guest requests ── */}
        <Card className="xl:col-span-2" padded={false} title="Guest requests" subtitle={overdue ? `${overdue} waiting too long` : 'Sent from guests\' portals and logged at the desk'}
          actions={<Link to="/sncinn/app/requests" className="text-sm font-semibold text-[#A8420B] hover:underline">All</Link>}>
          {open.length === 0 ? <Empty icon="fa-bell" title="All caught up">New requests appear here instantly.</Empty> : (
            <ul className="divide-y divide-gray-100 p-2">
              {queue.slice(0, 5).map((r) => {
                const room = roomList.find((x) => x.id === r.room_id)
                return (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl px-3 py-3">
                    <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center ${r.escalated ? 'icon-tile icon-tile-red' : 'icon-tile'}`}>
                      <i className={`fas ${REQUEST_KINDS[r.kind]?.icon}`} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm"><span className="font-semibold text-dark">Room {room?.number}</span> · {REQUEST_KINDS[r.kind]?.label}</p>
                      <p className="truncate text-xs text-gray-500">{r.note ? `“${r.note}” ·` : ''}{ago(r.created_at)}</p>
                    </div>
                    {r.escalated ? <Badge tone="red">Overdue</Badge> : <Badge tone={r.status === 'open' ? 'orange' : 'blue'}>{r.status === 'open' ? 'New' : 'On it'}</Badge>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* ── Room board ── */}
        <Card className="xl:col-span-5" title="Room board" subtitle={`Every room, live. Tap one to change its status.${toClean ? ` ${toClean} to clean.` : ''}${cleaning ? ` ${cleaning} being cleaned.` : ''}`}
          actions={<Link to="/sncinn/app/rooms" className="text-sm font-semibold text-[#A8420B] hover:underline">Manage rooms</Link>}>
          <RoomBoard rooms={roomList} bookings={inHouse} />
        </Card>
      </div>
    </>
  )
}

const BOARD_TONES = { available: 'green', occupied: 'blue', dirty: 'orange', cleaning: 'yellow', out_of_service: 'red' }
const SHORT = { available: 'Free', occupied: 'In use', dirty: 'Dirty', cleaning: 'Cleaning', out_of_service: 'Out' }

function RoomBoard({ rooms, bookings }) {
  const [room, setRoom] = useState(null)
  const setStatus = useAction((id, status) => write.setRoomStatus(id, status))
  const floors = [...new Set(rooms.map((r) => r.floor ?? ''))].sort()
  const counts = rooms.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {})
  const guestIn = (r) => bookings.find((b) => b.room_id === r.id || b.rooms?.number === r.number)
  return (
    <div>
      <div className="space-y-3">
        {floors.map((f) => (
          <div key={f} className="flex items-start gap-3">
            <span className="w-14 flex-shrink-0 pt-5 text-[0.7rem] font-bold uppercase tracking-wider text-gray-400">{f ? `Floor ${f}` : '—'}</span>
            <div className="flex flex-1 flex-wrap gap-2">
              {rooms.filter((r) => (r.floor ?? '') === f).map((r) => {
                const tone = BOARD_TONES[r.status]
                const g = r.status === 'occupied' ? guestIn(r) : null
                return (
                  <button key={r.id} type="button" onClick={() => setRoom(r)}
                    title={`Room ${r.number} · ${r.room_types?.name ?? ''} · ${ROOM_STATUS[r.status].label}${g ? ` · ${g.guests?.full_name}` : ''}`}
                    aria-label={`Room ${r.number}: ${ROOM_STATUS[r.status].label}. Change status`}
                    className={`flex h-14 w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-xl border transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${toneClass(tone, 'soft')}`}>
                    <span className="font-heading text-base font-black leading-none">{r.number}</span>
                    <span className="flex items-center gap-1 text-[0.65rem] font-semibold leading-none opacity-80"><span className={`h-1.5 w-1.5 rounded-full ${toneClass(tone, 'dot')}`} aria-hidden="true" />{SHORT[r.status]}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-gray-100 pt-4 text-xs text-gray-600">
        {Object.entries(ROOM_STATUS).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${toneClass(BOARD_TONES[k], 'dot')}`} aria-hidden="true" />
            {v.label} <strong className="text-dark">{counts[k] ?? 0}</strong>
          </span>
        ))}
      </div>

      {room && (
        <Modal title={`Room ${room.number}`} subtitle={[room.room_types?.name, guestIn(room)?.guests?.full_name && `${guestIn(room).guests.full_name} is staying`].filter(Boolean).join(' · ')} onClose={() => setRoom(null)}>
          {setStatus.error && <div className="mb-3"><Notice>{setStatus.error}</Notice></div>}
          <div className="grid gap-2">
            {Object.entries(ROOM_STATUS).map(([k, v]) => (
              <button key={k} type="button" disabled={setStatus.busy || room.status === k}
                onClick={async () => { if ((await setStatus.run(room.id, k)).ok) setRoom(null) }}
                className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left font-semibold disabled:cursor-default ${room.status === k ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'}`}>
                <span className={`h-2.5 w-2.5 rounded-full ${toneClass(BOARD_TONES[k], 'dot')}`} aria-hidden="true" />
                <span className="flex-1">{v.label}</span>
                {room.status === k && <span className="text-xs font-semibold text-gray-500">Now</span>}
              </button>
            ))}
          </div>
          {room.status === 'occupied' && <p className="mt-3 text-xs text-gray-500">Check-in and check-out set this automatically. Change it here only to correct a mistake.</p>}
        </Modal>
      )}
    </div>
  )
}

const ROOM_HEX = { available: '#10B981', occupied: '#0284C7', dirty: '#F97316', cleaning: '#F5B70A', out_of_service: '#DC2626' }

// Room status as a ring: one segment per status, a 2px gap between them,
// the total in the middle, and a labelled legend with counts (never colour alone).
function RoomDonut({ rooms }) {
  const total = rooms.length
  const parts = Object.keys(ROOM_STATUS).map((k) => ({ k, n: rooms.filter((r) => r.status === k).length })).filter((p) => p.n > 0)
  const r = 54, c = 2 * Math.PI * r, gap = parts.length > 1 ? 3 : 0
  let at = 0
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center xl:flex-col 2xl:flex-row">
      <svg viewBox="0 0 140 140" className="h-40 w-40 flex-shrink-0" role="img" aria-label={`${total} rooms: ${parts.map((p) => `${p.n} ${ROOM_STATUS[p.k].label.toLowerCase()}`).join(', ')}`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="#F1F2F4" strokeWidth="16" />
        {parts.map((p) => {
          const len = (p.n / total) * c
          const seg = <circle key={p.k} cx="70" cy="70" r={r} fill="none" stroke={ROOM_HEX[p.k]} strokeWidth="16"
            strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`} strokeDashoffset={-at} transform="rotate(-90 70 70)"><title>{ROOM_STATUS[p.k].label}: {p.n}</title></circle>
          at += len
          return seg
        })}
        <text x="70" y="64" textAnchor="middle" className="fill-[#233D4D] font-heading font-black" fontSize="30">{total}</text>
        <text x="70" y="86" textAnchor="middle" className="fill-gray-500" fontSize="12">Rooms</text>
      </svg>
      <ul className="w-full max-w-[14rem] space-y-2 text-sm">
        {Object.entries(ROOM_STATUS).map(([k, v]) => {
          const n = rooms.filter((x) => x.status === k).length
          return (
            <li key={k} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-gray-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: ROOM_HEX[k] }} aria-hidden="true" />{v.label}</span>
              <strong className="tabular-nums text-dark">{n}</strong>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Rooms booked each of the next seven nights: one series, so no legend. A 2px
// line with 8px points over a light area, today and the busiest night labelled,
// a tooltip on every point, and a hidden table for screen readers.
function NightsChart({ bookings, sellable, today }) {
  const [hover, setHover] = useState(null)
  const live = bookings.filter((b) => b.status === 'reserved' || b.status === 'checked_in')
  const nights = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i)
    return {
      d,
      booked: new Set(live.filter((b) => b.check_in <= d && b.check_out > d).map((b) => b.room_id)).size,
      arrive: live.filter((b) => b.check_in === d).length,
      leave: bookings.filter((b) => b.check_out === d && b.status !== 'cancelled').length,
    }
  })
  const W = 560, H = 290, L = 34, R = 14, T = 24, B = 34
  const max = Math.max(sellable, 1)
  const step = Math.max(1, Math.ceil(max / 4))
  const ticks = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step)
  const x = (i) => L + (i * (W - L - R)) / 6
  const y = (v) => T + (1 - v / max) * (H - T - B)
  const line = nights.map((n, i) => `${i ? 'L' : 'M'}${x(i)} ${y(n.booked)}`).join(' ')
  const area = `${line} L${x(6)} ${y(0)} L${x(0)} ${y(0)} Z`
  const peak = nights.reduce((m, n, i) => (n.booked > nights[m].booked ? i : m), 0)
  const label = (n, i) => (i === 0 ? 'Tonight' : new Date(`${n.d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' }))
  const h = hover !== null ? nights[hover] : null
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Rooms booked over the next seven nights" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="nights-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#FE7F2D" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FE7F2D" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#EEF0F3" strokeWidth="1" />
            <text x={L - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize="11" className="fill-gray-400">{t}</text>
          </g>
        ))}
        <path d={area} fill="url(#nights-fill)" />
        <path d={line} fill="none" stroke="#FE7F2D" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={y(0)} stroke="#233D4D" strokeOpacity="0.25" strokeDasharray="3 3" />}
        {nights.map((n, i) => (
          <g key={n.d}>
            <circle cx={x(i)} cy={y(n.booked)} r={hover === i ? 6 : 4.5} fill="#FE7F2D" stroke="#fff" strokeWidth="2" />
            {(i === 0 || i === peak) && hover === null && (
              <text x={x(i)} y={y(n.booked) - 12} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-[#233D4D]">{n.booked}</text>
            )}
            <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fontWeight={i === 0 ? 700 : 500} className={i === 0 ? 'fill-[#A8420B]' : 'fill-gray-500'}>{label(n, i)}</text>
            <rect x={x(i) - (W - L - R) / 12} y={T} width={(W - L - R) / 6} height={H - T - B} fill="transparent"
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${label(n, i)}: ${n.booked} of ${sellable} rooms booked`} />
          </g>
        ))}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-[#13232D] px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%` }}>
          <p className="font-bold">{shortDay(h.d)}</p>
          <p className="mt-0.5 text-white/80">{h.booked} of {sellable} rooms booked</p>
          <p className="text-white/80">{h.arrive} arriving · {h.leave} leaving</p>
        </div>
      )}
      <table className="sr-only">
        <caption>Rooms booked over the next seven nights</caption>
        <thead><tr><th>Night</th><th>Rooms booked</th><th>Arriving</th><th>Leaving</th></tr></thead>
        <tbody>{nights.map((n) => <tr key={n.d}><td>{shortDay(n.d)}</td><td>{n.booked} of {sellable}</td><td>{n.arrive}</td><td>{n.leave}</td></tr>)}</tbody>
      </table>
    </div>
  )
}
