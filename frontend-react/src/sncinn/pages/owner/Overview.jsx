// The owner's overview: tracking the hotel. How full it is, what came in this
// month against last month, what guests still owe, where bookings come from,
// guests waiting for an answer, the manager and the services. Running the
// hotel is the manager's portal; plans and pricing are on the website.
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useSession } from '../../lib/session'
import { useQuery } from '../../lib/offline'
import { read } from '../../lib/api'
import { isoDate, addDays, usd, ssp, SOURCES } from '../../lib/format'
import { Card, Loading, PageHead, Stat } from '../../ui'

const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null)

export default function Overview() {
  const { hotel, membership, roleName } = useSession()
  const h = hotel.id
  const today = isoDate()
  const monthStart = `${today.slice(0, 8)}01`
  const lastStart = (() => { const d = new Date(`${monthStart}T00:00:00`); d.setMonth(d.getMonth() - 1); return isoDate(d) })()
  const dayOfMonth = Number(today.slice(8, 10))
  const lastSameDay = addDays(lastStart, dayOfMonth) // the same point of last month, for a fair comparison

  const rooms = useQuery(`rooms:${h}`, () => read.rooms(h))
  const pay = useQuery(`owner-pay:${h}:${lastStart}`, () => read.payments(h, lastStart, addDays(today, 1)))
  const books = useQuery(`owner-books:${h}:${lastStart}`, () => read.bookings(h, { from: lastStart }))
  const team = useQuery(`members:${h}`, () => read.members(h))
  const services = useQuery(`services:${h}`, () => read.services(h))
  const requests = useQuery(`requests:${h}`, () => read.requests(h))
  const inHouse = (books.data ?? []).filter((b) => b.status === 'checked_in').map((b) => b.id)
  const folios = useQuery(inHouse.length ? `owner-folios:${inHouse.length}:${inHouse.join('').slice(0, 120)}` : null, () => read.folios(inHouse))

  if (rooms.loading || pay.loading || books.loading) return <Loading />

  const rate = Number(hotel.exchange_rate)
  const roomList = rooms.data ?? []
  const sellable = roomList.filter((r) => r.status !== 'out_of_service').length
  const occupied = roomList.filter((r) => r.status === 'occupied').length
  const occupancy = sellable ? Math.round((occupied / sellable) * 100) : 0
  const payments = pay.data ?? []
  const sum = (list) => list.reduce((s, p) => s + Number(p.amount_usd), 0)
  const thisMonth = sum(payments.filter((p) => p.created_at.slice(0, 10) >= monthStart))
  const lastMonth = sum(payments.filter((p) => p.created_at.slice(0, 10) < lastSameDay))
  const change = pct(thisMonth, lastMonth)
  const owed = (folios.data ?? []).reduce((s, f) => s + Math.max(0, Number(f.balance_usd)), 0)
  const monthBookings = (books.data ?? []).filter((b) => b.check_in >= monthStart && b.status !== 'cancelled')
  const nights = monthBookings.reduce((s, b) => s + Math.max(0, (Date.parse(b.check_out) - Date.parse(b.check_in)) / 86_400_000), 0)
  const adr = nights ? monthBookings.reduce((s, b) => s + Number(b.rate_usd) * ((Date.parse(b.check_out) - Date.parse(b.check_in)) / 86_400_000), 0) / nights : 0
  const sources = Object.entries(SOURCES).map(([k, label]) => [label, monthBookings.filter((b) => b.source === k).length])
  const maxSource = Math.max(1, ...sources.map(([, n]) => n))
  const members = (team.data ?? []).filter((m) => m.role === 'manager')
  const waiting = (team.data ?? []).filter((m) => !m.role).length
  const open = (requests.data ?? []).filter((r) => r.status !== 'done')
  const unanswered = open.filter((r) => !r.response)

  return (
    <>
      <PageHead eyebrow="Business" title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${membership?.full_name?.split(' ')[0] ?? 'owner'}`}
        subtitle={`${hotel.name} as a business: this month so far, compared with the same days last month.`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Money in this month" value={usd(thisMonth)} icon="fa-sack-dollar" tone="orange"
          sub={change === null ? ssp(thisMonth * rate) : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}% vs the same days last month`} />
        <Stat label="Occupied tonight" value={`${occupancy}%`} icon="fa-bed" progress={occupancy} sub={`${occupied} of ${sellable} rooms`} />
        <Stat label="Average nightly rate" value={usd(adr)} icon="fa-tag" tone="green" sub={`${monthBookings.length} bookings this month`} />
        <Stat label="Owed by guests in house" value={usd(owed)} icon="fa-file-invoice-dollar" tone={owed > 0 ? 'red' : 'green'} sub={ssp(owed * rate)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Where this month's bookings come from" className="lg:col-span-2">
          <ul className="space-y-3">
            {sources.map(([label, n]) => (
              <li key={label} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span className="font-semibold">{label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-dark" style={{ width: `${(n / maxSource) * 100}%` }} /></span>
                <span className="text-right font-bold">{n}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-gray-500">Online bookings come from your page on the SNCInn website. <Link to="/sncinn/owner/listing" className="font-semibold text-[#B34D0B]">Edit your listing</Link></p>
        </Card>

        <Card title="Guests waiting">
          <p className="font-heading text-3xl font-black">{open.length}</p>
          <p className="mt-1 text-sm text-gray-500">open requests and orders{unanswered.length ? `, ${unanswered.length} without a reply yet` : ', all answered'}.</p>
          <Link to="/sncinn/owner/requests" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B34D0B]">See and reply <ArrowRight size={14} aria-hidden="true" /></Link>
        </Card>

        <Card title="Your manager" actions={<Link to="/sncinn/owner/team" className="text-sm font-semibold text-[#B34D0B]">Manage</Link>}>
          <ul className="space-y-2 text-sm">
            {members.map((m) => <li key={m.user_id} className="flex justify-between gap-3"><span className="truncate">{m.full_name}</span><span className={`text-gray-500 ${m.active === false ? 'line-through' : ''}`}>{roleName(m.role)}</span></li>)}
          </ul>
          {waiting > 0 && <p className="mt-3 rounded-xl bg-primary/10 px-3 py-2 text-sm font-semibold text-[#B34D0B]">{waiting} waiting for your approval</p>}
        </Card>

        <Card title="Services you offer" actions={<Link to="/sncinn/owner/services" className="text-sm font-semibold text-[#B34D0B]">Prices</Link>}>
          <p className="font-heading text-3xl font-black">{(services.data ?? []).filter((s) => s.available).length}</p>
          <p className="mt-1 text-sm text-gray-500">on your website and in every guest's account. Delivered orders go on the guest's bill.</p>
        </Card>

        <Card title="Money in, by month">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">This month so far</dt><dd className="font-bold">{usd(thisMonth)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Same days last month</dt><dd className="font-bold">{usd(lastMonth)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">All of last month</dt><dd className="font-bold">{usd(sum(payments.filter((p) => p.created_at.slice(0, 10) < monthStart)))}</dd></div>
          </dl>
          <Link to="/sncinn/owner/reports" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#B34D0B]">Full reports <ArrowRight size={14} aria-hidden="true" /></Link>
        </Card>
      </div>
    </>
  )
}
