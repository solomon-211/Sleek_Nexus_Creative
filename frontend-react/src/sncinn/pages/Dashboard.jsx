// Today at a glance, only what needs doing: tonight's occupancy, four
// numbers to act on, who is arriving / staying / leaving (one tap to act),
// open guest requests and a live board of every room. Trends and money
// breakdowns live in Reports.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LogIn, LogOut } from '../icons'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { isoDate, addDays, shortDay, usd, ssp, ago, REQUEST_KINDS, ROOM_STATUS } from '../lib/format'
import { Avatar, Badge, Card, Empty, Loading, QueryState, Stat, Tabs, toneClass } from '../ui'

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

  return (
    <>
      <QueryState query={rooms} />

      {/* ── Welcome ── */}
      <section className="relative mb-6 overflow-hidden rounded-[1.375rem] bg-dark px-6 py-5 text-white shadow-[0_12px_32px_rgba(35,61,77,0.25)] sm:px-8">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-primary">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="mt-1 font-heading text-3xl font-black uppercase tracking-tight sm:text-4xl">{greeting}{firstName ? `, ${firstName}` : ''}</h1>
            <p className="mt-1.5 text-sm text-white/60">{hotel.name}</p>
          </div>
          <OccupancyRing pct={occupancy} occupied={occupied} sellable={sellable} />
        </div>
      </section>

      {/* ── What needs you ── */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Link to="/sncinn/app/requests" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Open guest requests" value={open.length} sub={overdue ? `${overdue} waiting too long` : open.length ? 'All within time' : 'All caught up'} icon="fa-bell" tone={overdue ? 'red' : open.length ? 'orange' : 'green'} />
        </Link>
        <Link to="/sncinn/app/rooms" className="block rounded-2xl transition-transform hover:-translate-y-0.5">
          <Stat label="Rooms to clean" value={toClean} sub={cleaning ? `${cleaning} being cleaned now` : toClean ? 'Waiting for housekeeping' : 'Every room is ready'} icon="fa-broom" tone={toClean ? 'orange' : 'green'} />
        </Link>
        <Stat label="Money in today" value={usd(todayPaid)} sub={`${ssp(todayPaid * rate)} · ${usd(monthPaid)} this month`} icon="fa-money-bill-wave" tone="navy" />
        <Stat label="Owed by guests in house" value={usd(owed)} sub={owed > 0 ? ssp(owed * rate) : 'All in-house bills are paid'} icon="fa-file-invoice-dollar" tone={owed > 0 ? 'red' : 'green'} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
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
                    <ArrowRight size={16} className="text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-500" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* ── Guest requests ── */}
        <Card className="xl:col-span-2" padded={false} title="Guest requests" subtitle="From guests' accounts and the room QR codes"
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
                      <p className="truncate text-xs text-gray-500">{r.note ? `“${r.note}” · ` : ''}{ago(r.created_at)}</p>
                    </div>
                    {r.escalated ? <Badge tone="red">Overdue</Badge> : <Badge tone={r.status === 'open' ? 'orange' : 'blue'}>{r.status === 'open' ? 'New' : 'On it'}</Badge>}
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* ── Room board ── */}
        <Card className="xl:col-span-5" title="Room board" subtitle="Every room, live. Tap one to change its status."
          actions={<Link to="/sncinn/app/rooms" className="text-sm font-semibold text-[#A8420B] hover:underline">Manage rooms</Link>}>
          <RoomBoard rooms={roomList} />
        </Card>

      </div>
    </>
  )
}

function OccupancyRing({ pct, occupied, sellable }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg className="h-32 w-32 flex-shrink-0" viewBox="0 0 140 140" role="img" aria-label={`Occupancy tonight ${pct}%`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="12" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="#FE7F2D" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 70 70)" className="transition-all duration-1000" />
        <text x="70" y="70" textAnchor="middle" dominantBaseline="central" className="fill-white font-heading font-black" fontSize="30">{pct}%</text>
      </svg>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-white/50">Occupancy</p>
        <p className="mt-1 font-heading text-xl font-black">{occupied} of {sellable}</p>
        <p className="text-sm text-white/60">rooms occupied now</p>
      </div>
    </div>
  )
}

const BOARD_TONES = { available: 'green', occupied: 'blue', dirty: 'orange', cleaning: 'yellow', out_of_service: 'red' }

function RoomBoard({ rooms }) {
  const floors = [...new Set(rooms.map((r) => r.floor ?? ''))].sort()
  const counts = rooms.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {})
  return (
    <div>
      <div className="space-y-3">
        {floors.map((f) => (
          <div key={f} className="flex items-start gap-3">
            <span className="w-14 flex-shrink-0 pt-4 text-[0.7rem] font-bold uppercase tracking-wider text-gray-400">{f ? `Floor ${f}` : '—'}</span>
            <div className="flex flex-1 flex-wrap gap-2">
              {rooms.filter((r) => (r.floor ?? '') === f).map((r) => {
                const tone = BOARD_TONES[r.status]
                return (
                  <Link key={r.id} to="/sncinn/app/rooms" title={`Room ${r.number}: ${ROOM_STATUS[r.status].label}`} aria-label={`Room ${r.number}: ${ROOM_STATUS[r.status].label}`}
                    className={`relative flex h-12 w-16 items-center justify-center rounded-xl border transition-transform hover:-translate-y-0.5 ${toneClass(tone, 'soft')}`}>
                    <span className="font-heading text-base font-black leading-none">{r.number}</span>
                    <span className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${toneClass(tone, 'dot')}`} aria-hidden="true" />
                  </Link>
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
    </div>
  )
}
