// Guest records: search by name, phone or ID. View opens the guest's page:
// their details, totals and full booking history (GuestDetail).
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { day, ID_TYPES, downloadCsv } from '../lib/format'
import { Button, Card, Empty, Input, Loading, PageHead, QueryState, Table } from '../ui'

export default function Guests() {
  const { hotel, has } = useSession()
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [term, setTerm] = useState(params.get('q') ?? '')
  const navigate = useNavigate()
  const q = useQuery(`guests:${hotel.id}:${term}`, () => read.guests(hotel.id, term))

  return (
    <>
      <PageHead eyebrow="Front desk" title="Guests" subtitle="Everyone who has stayed or booked. View a guest for their details, totals and full booking history." actions={has('exports') &&
        <Button variant="outline" icon="fa-file-csv" disabled={!q.data?.length} onClick={() => downloadCsv('guests.csv', q.data.map((g) => ({
          Name: g.full_name, Phone: g.phone, Email: g.email, Nationality: g.nationality, 'ID type': ID_TYPES[g.id_type] ?? '', 'ID number': g.id_number, Added: g.created_at.slice(0, 10),
        })))}>Export</Button>
      } />
      <QueryState query={q} />
      <Card padded={false}>
        <form className="flex gap-3 border-b border-gray-100 p-4" onSubmit={(e) => { e.preventDefault(); setTerm(search.trim()) }}>
          <div className="flex-1"><Input type="search" placeholder="Name, phone or ID number…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search guests" /></div>
          <Button type="submit" variant="dark" icon="fa-magnifying-glass">Search</Button>
        </form>
        {q.loading ? <Loading /> : (
          <Table head={['Name', 'Phone', 'ID', 'Nationality', 'Added', '']} empty={!q.data?.length && <Empty icon="fa-users" title="No guests found" />}>
            {(q.data ?? []).map((g) => (
              <tr key={g.id} className="cursor-pointer hover:bg-gray-50" onClick={() => navigate(`/sncinn/app/guests/${g.id}`)}>
                <td className="px-4 py-3 font-semibold">{g.full_name}{g.notes && <span className="block text-xs font-normal text-gray-500">{g.notes}</span>}</td>
                <td className="px-4 py-3">{g.phone ?? '—'}</td>
                <td className="px-4 py-3">{g.id_type ? `${ID_TYPES[g.id_type]} ${g.id_number ?? ''}` : '—'}</td>
                <td className="px-4 py-3">{g.nationality ?? '—'}</td>
                <td className="px-4 py-3">{day(g.created_at.slice(0, 10))}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/sncinn/app/guests/${g.id}`} onClick={(e) => e.stopPropagation()}><Button size="sm" variant="outline" icon="fa-eye">View</Button></Link>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

