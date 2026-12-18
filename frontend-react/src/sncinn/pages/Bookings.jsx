// All bookings, with filters and search; balances shown for live stays.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { day, usd, BOOKING_STATUS, SOURCES, downloadCsv } from '../lib/format'
import { Avatar, Badge, Button, Card, Empty, Input, Loading, PageHead, QueryState, Table, Tabs, Toolbar } from '../ui'

export default function Bookings() {
  const { hotel, has } = useSession()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')

  const q = useQuery(`bookings:${hotel.id}:${term}`, () => read.bookings(hotel.id, { search: term || undefined }))
  const all = q.data ?? []
  const rows = status ? all.filter((b) => b.status === status) : all
  const countOf = (s) => all.filter((b) => b.status === s).length
  const ids = rows.map((b) => b.id)
  const folios = useQuery(ids.length ? `folios:${ids.join(',').slice(0, 300)}:${ids.length}` : null, () => read.folios(ids))
  const balance = Object.fromEntries((folios.data ?? []).map((f) => [f.booking_id, Number(f.balance_usd)]))

  const exportCsv = () => downloadCsv(`bookings-${hotel.name}.csv`, rows.map((b) => ({
    Guest: b.guests?.full_name, Phone: b.guests?.phone, Room: b.rooms?.number, 'Check in': b.check_in, 'Check out': b.check_out,
    Status: BOOKING_STATUS[b.status].label, Source: SOURCES[b.source], 'Rate (USD/night)': b.rate_usd, Company: b.company ?? '', 'Balance (USD)': balance[b.id] ?? '',
  })))

  return (
    <>
      <PageHead eyebrow="Front desk" title="Bookings" subtitle="Every reservation and stay, with what each guest still owes." actions={<>
        {has('exports') && <Button variant="outline" icon="fa-file-csv" onClick={exportCsv} disabled={!rows.length}>Export to Excel</Button>}
        <Link to="/sncinn/app/bookings/new"><Button icon="fa-plus">New booking</Button></Link>
      </>} />
      <QueryState query={q} />

      <Tabs className="mb-4" label="Booking status" value={status} onChange={setStatus} tabs={[
        { value: '', label: 'All', count: all.length },
        { value: 'reserved', label: 'Reserved', count: countOf('reserved') },
        { value: 'checked_in', label: 'Checked in', count: countOf('checked_in') },
        { value: 'checked_out', label: 'Checked out', count: countOf('checked_out') },
        { value: 'cancelled', label: 'Cancelled', count: countOf('cancelled') + countOf('no_show') },
      ]} />
      <Card padded={false}>
        <Toolbar>
          <form className="flex flex-1 flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setTerm(search.trim()) }}>
            <div className="min-w-[200px] flex-1"><Input type="search" placeholder="Search by guest name…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search guest name" /></div>
            <Button type="submit" variant="dark" icon="fa-magnifying-glass">Search</Button>
          </form>
        </Toolbar>

        {q.loading ? <Loading /> : (
          <Table head={['Guest', 'Room', 'Dates', 'Source', 'Status', 'Balance']}
            empty={!rows.length && <Empty icon="fa-calendar-check" title="No bookings here">Try another search or tab, or create a booking.</Empty>}>
            {rows.map((b) => (
              <tr key={b.id} className="transition-colors hover:bg-gray-50/80">
                <td className="px-5 py-3.5">
                  <Link to={`/sncinn/app/bookings/${b.id}`} className="flex items-center gap-3">
                    <Avatar name={b.guests?.full_name} size="sm" />
                    <span><span className="block font-semibold text-dark hover:text-[#A8420B]">{b.guests?.full_name}</span>{b.company && <span className="block text-xs text-gray-500">{b.company}</span>}</span>
                  </Link>
                </td>
                <td className="px-5 py-3.5 font-semibold">{b.rooms?.number}</td>
                <td className="whitespace-nowrap px-5 py-3.5 text-gray-700">{day(b.check_in)} → {day(b.check_out)}</td>
                <td className="px-5 py-3.5 text-gray-700">{SOURCES[b.source]}</td>
                <td className="px-5 py-3.5"><Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge></td>
                <td className={`px-5 py-3.5 text-right font-bold ${balance[b.id] > 0 ? 'text-red-600' : 'text-gray-400'}`}>{balance[b.id] === undefined ? '—' : usd(balance[b.id])}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}
