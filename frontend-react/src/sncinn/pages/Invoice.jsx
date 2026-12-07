// Printable invoice (before check-out) or receipt (after), in USD with the SSP
// equivalent. "Save as PDF" in the print dialog gives the PDF to send.
import { useParams } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { day, dateTime, usd, ssp, METHODS } from '../lib/format'
import { Button, Loading } from '../ui'

export default function Invoice() {
  const { id } = useParams()
  const { hotel } = useSession()
  const booking = useQuery(`booking:${id}`, () => read.booking(id))
  const folio = useQuery(`folio:${id}`, () => read.folio(id))
  if (booking.loading || folio.loading) return <Loading />
  const b = booking.data
  const f = folio.data
  if (!b || !f) return <p className="p-8">This invoice is not available offline.</p>

  const rate = Number(hotel.exchange_rate)
  const receipt = b.status === 'checked_out'
  const number = `${receipt ? 'RC' : 'INV'}-${b.id.slice(0, 8).toUpperCase()}`
  const balance = Number(f.totals?.balance_usd ?? 0)

  return (
    <div className="min-h-screen bg-gray-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl justify-end gap-2 px-4 print:hidden">
        <Button variant="outline" onClick={() => window.close()}>Close</Button>
        <Button icon="fa-print" onClick={() => window.print()}>Print or save as PDF</Button>
      </div>

      <article className="mx-auto max-w-3xl bg-white p-8 shadow-sm sm:p-12 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-4 border-primary pb-6">
          <div>
            <h1 className="font-heading text-3xl font-black uppercase text-dark">{hotel.name}</h1>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{[hotel.address, hotel.city, hotel.phone, hotel.email].filter(Boolean).join('\n')}</p>
          </div>
          <div className="text-right">
            <p className="font-heading text-2xl font-black uppercase text-primary">{receipt ? 'Receipt' : 'Invoice'}</p>
            <p className="mt-1 text-sm font-semibold">{number}</p>
            <p className="text-sm text-gray-600">{day(new Date().toISOString().slice(0, 10))}</p>
          </div>
        </header>

        <section className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Billed to</p>
            <p className="mt-1 font-semibold">{b.company || b.guests?.full_name}</p>
            {b.company && <p>Guest: {b.guests?.full_name}</p>}
            {b.guests?.phone && <p>{b.guests.phone}</p>}
            {b.guests?.email && <p>{b.guests.email}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Stay</p>
            <p className="mt-1">Room {b.rooms?.number} · {b.rooms?.room_types?.name}</p>
            <p>{day(b.check_in)} → {day(b.check_out)}</p>
          </div>
        </section>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-dark text-left text-xs uppercase tracking-wide">
              <th className="py-2">Description</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Unit</th><th className="py-2 text-right">Amount (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            <tr><td className="py-2">Accommodation, room {b.rooms?.number}</td><td className="py-2 text-right">{f.totals?.nights}</td><td className="py-2 text-right">{usd(b.rate_usd)}</td><td className="py-2 text-right">{usd(f.totals?.room_total_usd)}</td></tr>
            {f.charges.map((c) => (
              <tr key={c.id}><td className="py-2">{c.description}</td><td className="py-2 text-right">{Number(c.quantity)}</td><td className="py-2 text-right">{usd(c.unit_usd)}</td><td className="py-2 text-right">{usd(c.amount_usd)}</td></tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-6 w-full max-w-xs space-y-1 text-sm">
          <Row label="Total">{usd(f.totals?.total_usd)}</Row>
          {f.payments.map((p) => (
            <Row key={p.id} label={`Paid ${dateTime(p.created_at)} · ${METHODS[p.method]}${p.currency === 'SSP' ? ` (${ssp(p.amount)})` : ''}`}>−{usd(p.amount_usd)}</Row>
          ))}
          <div className="mt-2 border-t-2 border-dark pt-2">
            <Row label={<strong>{balance > 0 ? 'Balance due' : 'Balance'}</strong>}><strong>{usd(balance)}</strong></Row>
            <Row label="In SSP">{ssp(balance * rate)}</Row>
          </div>
          <p className="pt-1 text-xs text-gray-500">Exchange rate: {rate.toLocaleString()} SSP = 1 USD</p>
        </div>

        <footer className="mt-12 border-t border-gray-200 pt-4 text-center text-xs text-gray-500">
          {hotel.invoice_footer || 'Thank you for staying with us.'}
          <p className="mt-1">Powered by SNCInn · Sleek Nexus Creative</p>
        </footer>
      </article>
    </div>
  )
}

function Row({ label, children }) {
  return <div className="flex justify-between gap-4"><span className="text-gray-600">{label}</span><span>{children}</span></div>
}
