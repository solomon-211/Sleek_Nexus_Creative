// Reports for owners and managers: occupancy, revenue, how guests pay and
// book, who did what (owner and manager), the audit trail, and exports (CSV opens in Excel).
import { useState } from 'react'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { isoDate, addDays, nightsBetween, usd, ssp, dateTime, METHODS, SOURCES, downloadCsv } from '../lib/format'
import { Button, Card, Field, Input, Loading, PageHead, QueryState, Select, Stat, Table } from '../ui'

const TABLES = { bookings: 'Bookings', payments: 'Payments', charges: 'Bill extras', rooms: 'Rooms', room_types: 'Room types', memberships: 'Staff', hotels: 'Hotel settings' }

export default function Reports() {
  const { hotel, has } = useSession()
  const today = isoDate()
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`)
  const [to, setTo] = useState(addDays(today, 1))
  const [auditTable, setAuditTable] = useState('')

  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const stays = useQuery(`report-stays:${hotel.id}:${from}:${to}`, () => read.bookingsBetween(hotel.id, from, to))
  const pays = useQuery(`report-pay:${hotel.id}:${from}:${to}`, () => read.payments(hotel.id, from, to))
  const audit = useQuery(`audit:${hotel.id}:${auditTable}`, () => read.audit(hotel.id, { table: auditTable || undefined }))
  const members = useQuery(`members:${hotel.id}`, () => read.members(hotel.id))
  const bookings = useQuery(`report-bookings:${hotel.id}:${from}:${to}`, () => read.bookings(hotel.id, { from, to }))

  if (rooms.loading || stays.loading) return <Loading />

  const days = Math.max(nightsBetween(from, to), 1)
  const sellable = (rooms.data ?? []).filter((r) => r.status !== 'out_of_service').length
  const sold = (stays.data ?? []).reduce((n, b) => {
    const s = b.check_in > from ? b.check_in : from
    const e = b.check_out < to ? b.check_out : to
    return n + Math.max(nightsBetween(s, e), 0)
  }, 0)
  const occupancy = sellable ? Math.round((sold / (sellable * days)) * 100) : 0
  const payments = pays.data ?? []
  const revenue = payments.reduce((s, p) => s + Number(p.amount_usd), 0)
  const roomRevenue = (bookings.data ?? []).filter((b) => !['cancelled', 'no_show'].includes(b.status)).reduce((s, b) => {
    const st = b.check_in > from ? b.check_in : from
    const en = b.check_out < to ? b.check_out : to
    return s + Math.max(nightsBetween(st, en), 0) * Number(b.rate_usd)
  }, 0)
  const adr = sold ? roomRevenue / sold : 0
  const revpar = sellable ? roomRevenue / (sellable * days) : 0
  const sum = (rows, key) => rows.reduce((acc, r) => ({ ...acc, [r[key]]: (acc[r[key]] ?? 0) + Number(r.amount_usd ?? 1) }), {})
  const byMethod = sum(payments, 'method')
  const byCurrency = payments.reduce((acc, p) => ({ ...acc, [p.currency]: (acc[p.currency] ?? 0) + Number(p.amount) }), {})
  const bySource = (bookings.data ?? []).reduce((acc, b) => ({ ...acc, [b.source]: (acc[b.source] ?? 0) + 1 }), {})
  const nameOf = (id) => (members.data ?? []).find((m) => m.user_id === id)?.full_name ?? 'System'
  const activity = (audit.data ?? []).reduce((acc, a) => ({ ...acc, [a.actor ?? '']: (acc[a.actor ?? ''] ?? 0) + 1 }), {})

  const exportPayments = () => downloadCsv(`payments-${from}-to-${to}.csv`, payments.map((p) => ({
    Date: dateTime(p.created_at), Guest: p.bookings?.guests?.full_name, Room: p.bookings?.rooms?.number, Method: METHODS[p.method],
    Currency: p.currency, Amount: p.amount, 'Rate (SSP/USD)': p.exchange_rate, 'USD value': p.amount_usd, Reference: p.reference ?? '', 'Received by': nameOf(p.received_by),
  })))
  const exportBookings = () => downloadCsv(`bookings-${from}-to-${to}.csv`, (bookings.data ?? []).map((b) => ({
    Guest: b.guests?.full_name, Room: b.rooms?.number, 'Check in': b.check_in, 'Check out': b.check_out, Status: b.status, Source: SOURCES[b.source], 'Rate USD': b.rate_usd, Company: b.company ?? '',
  })))

  return (
    <>
      <PageHead eyebrow="Management" title="Reports" subtitle="Pick a period to see occupancy and money in." actions={has('exports') && <>
        <Button variant="outline" icon="fa-file-csv" onClick={exportPayments} disabled={!payments.length}>Payments</Button>
        <Button variant="outline" icon="fa-file-csv" onClick={exportBookings} disabled={!bookings.data?.length}>Bookings</Button>
        <Button variant="outline" icon="fa-print" onClick={() => window.print()}>Print / PDF</Button>
      </>} />
      <QueryState query={pays} />

      <Card className="mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To (not included)"><Input type="date" value={to} min={addDays(from, 1)} onChange={(e) => setTo(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2 pb-0.5">
            <Button size="sm" variant="ghost" onClick={() => { setFrom(today); setTo(addDays(today, 1)) }}>Today</Button>
            <Button size="sm" variant="ghost" onClick={() => { setFrom(addDays(today, -6)); setTo(addDays(today, 1)) }}>Last 7 days</Button>
            <Button size="sm" variant="ghost" onClick={() => { setFrom(`${today.slice(0, 8)}01`); setTo(addDays(today, 1)) }}>This month</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Occupancy" value={`${occupancy}%`} sub={`${sold} of ${sellable * days} room-nights`} icon="fa-bed" />
        <Stat label="Money received" value={usd(revenue)} sub={ssp(revenue * hotel.exchange_rate)} icon="fa-money-bill-wave" />
        {has('analytics') ? <>
          <Stat label="Average rate (ADR)" value={usd(adr)} sub="per room-night sold" icon="fa-tag" />
          <Stat label="RevPAR" value={usd(revpar)} sub="room revenue per available room-night" icon="fa-chart-line" />
        </> : <>
          <Stat label="Payments" value={payments.length} sub="in this period" icon="fa-receipt" />
          <Stat label="Bookings" value={bookings.data?.length ?? 0} sub="touching this period" icon="fa-calendar-check" />
        </>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Breakdown title="Payments by method" data={byMethod} labels={METHODS} format={usd} />
        <Card title="Received in each currency">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt>USD</dt><dd className="font-semibold">{usd(byCurrency.USD ?? 0)}</dd></div>
            <div className="flex justify-between"><dt>SSP</dt><dd className="font-semibold">{ssp(byCurrency.SSP ?? 0)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-gray-500">Each SSP payment is valued in USD at the rate on the day it was paid.</p>
        </Card>
        {has('analytics') && <Breakdown title="Bookings by channel" data={bySource} labels={SOURCES} format={(n) => `${n}`} />}
      </div>

      {has('audit') && <Card title="Audit trail" className="mt-6" padded={false} actions={
        <div className="w-48"><Select value={auditTable} onChange={(e) => setAuditTable(e.target.value)} options={TABLES} placeholder="Everything" aria-label="Filter audit trail" /></div>
      }>
        {has('staff_reports') && <div className="flex flex-wrap gap-2 border-b border-gray-100 px-5 py-3 text-xs">
          <span className="font-semibold text-gray-500">Changes by person:</span>
          {Object.entries(activity).sort((a, b) => b[1] - a[1]).map(([id, n]) => <span key={id} className="rounded-full bg-gray-100 px-2.5 py-1">{nameOf(id || null)}: {n}</span>)}
        </div>}
        <Table head={['When', 'Who', 'What', 'Details']}>
          {(audit.data ?? []).map((a) => (
            <tr key={a.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3">{dateTime(a.created_at)}</td>
              <td className="px-4 py-3">{nameOf(a.actor)}</td>
              <td className="px-4 py-3 capitalize">{a.action === 'insert' ? 'Added' : a.action === 'update' ? 'Changed' : 'Removed'} {TABLES[a.table_name]?.toLowerCase() ?? a.table_name}</td>
              <td className="px-4 py-3 text-xs text-gray-600">{describe(a)}</td>
            </tr>
          ))}
        </Table>
      </Card>}
    </>
  )
}

function Breakdown({ title, data, labels, format }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0)
  return (
    <Card title={title}>
      {total === 0 ? <p className="text-sm text-gray-500">Nothing in this period.</p> : (
        <div className="space-y-3">
          {Object.entries(data).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <div key={k}>
              <div className="mb-1 flex justify-between text-sm"><span>{labels[k] ?? k}</span><span className="font-semibold">{format(v)}</span></div>
              <div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-primary" style={{ width: `${(v / total) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

const HIDDEN = new Set(['id', 'hotel_id', 'created_at', 'created_by', 'qr_token', 'join_code', 'received_by', 'user_id'])
function describe(a) {
  const d = a.details ?? {}
  if (a.action === 'update') {
    return Object.entries(d).filter(([k]) => !HIDDEN.has(k) && !k.endsWith('_at'))
      .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${fmt(v?.from)} → ${fmt(v?.to)}`).join('; ') || '—'
  }
  return Object.entries(d).filter(([k, v]) => !HIDDEN.has(k) && !k.endsWith('_id') && !k.endsWith('_at') && v !== null && v !== '')
    .slice(0, 5).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${fmt(v)}`).join('; ')
}
const fmt = (v) => (v === null || v === undefined ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v))
