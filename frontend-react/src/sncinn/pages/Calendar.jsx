// The room calendar: one row per room, one column per night. Click an empty
// night to start a booking there; click a booking to open it.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { useQuery } from '../lib/offline'
import { read } from '../lib/api'
import { isoDate, addDays, shortDay, ROOM_STATUS } from '../lib/format'
import { Badge, Button, Card, Empty, Loading, PageHead, QueryState } from '../ui'

const DAYS = 14
const COLORS = {
  reserved: 'bg-sky-500 text-white',
  checked_in: 'bg-emerald-600 text-white',
  checked_out: 'bg-gray-300 text-gray-700',
}

export default function Calendar() {
  const { hotel } = useSession()
  const navigate = useNavigate()
  const [start, setStart] = useState(isoDate())
  const end = addDays(start, DAYS)
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i))
  const today = isoDate()

  const rooms = useQuery(`rooms:${hotel.id}`, () => read.rooms(hotel.id))
  const bookings = useQuery(`cal:${hotel.id}:${start}`, () => read.bookingsBetween(hotel.id, start, end))

  if (rooms.loading) return <Loading />
  const list = rooms.data ?? []

  return (
    <>
      <PageHead
        title="Room calendar"
        subtitle="Click an empty night to book it. Back-to-back stays share the changeover day."
        actions={<>
          <Button variant="outline" icon="fa-chevron-left" onClick={() => setStart(addDays(start, -7))}><span className="sr-only">Earlier</span></Button>
          <Button variant="outline" onClick={() => setStart(isoDate())}>Today</Button>
          <Button variant="outline" icon="fa-chevron-right" onClick={() => setStart(addDays(start, 7))}><span className="sr-only">Later</span></Button>
          <Link to="/sncinn/app/bookings/new"><Button icon="fa-plus">New booking</Button></Link>
        </>}
      />
      <QueryState query={bookings} />

      {list.length === 0 ? (
        <Card><Empty icon="fa-door-open" title="No rooms yet">Add your room types and rooms on the <Link className="font-semibold text-primary" to="/sncinn/app/rooms">Rooms</Link> page first.</Empty></Card>
      ) : (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <div className="grid min-w-[56rem]" style={{ gridTemplateColumns: `8.75rem repeat(${DAYS}, minmax(3.25rem, 1fr))` }}>
              <div className="sticky left-0 z-10 border-b border-r border-gray-200 bg-white px-3 py-2 text-xs font-semibold uppercase text-gray-500">Room</div>
              {days.map((d) => (
                <div key={d} className={`border-b border-gray-200 px-1 py-2 text-center text-xs font-semibold ${d === today ? 'bg-primary/10 text-dark' : 'text-gray-500'}`}>{shortDay(d)}</div>
              ))}

              {list.map((room) => {
                const mine = (bookings.data ?? []).filter((b) => b.room_id === room.id)
                return (
                  <div key={room.id} className="contents">
                    <div className="sticky left-0 z-10 flex flex-col justify-center border-b border-r border-gray-100 bg-white px-3 py-2">
                      <span className="font-semibold">{room.number}</span>
                      <span className="truncate text-[0.7rem] text-gray-500">{room.room_types?.name}</span>
                    </div>
                    <div className="relative border-b border-gray-100" style={{ gridColumn: `span ${DAYS}` }}>
                      <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(52px, 1fr))` }}>
                        {days.map((d) => {
                          const taken = mine.some((b) => b.status !== 'checked_out' && b.check_in <= d && b.check_out > d)
                          return (
                            <button key={d} type="button" disabled={taken || d < today || room.status === 'out_of_service'}
                              onClick={() => navigate(`/sncinn/app/bookings/new?room=${room.id}&from=${d}`)}
                              className={`h-12 border-l border-gray-100 transition-colors enabled:hover:bg-primary/10 ${d === today ? 'bg-primary/5' : ''} ${room.status === 'out_of_service' ? 'bg-[repeating-linear-gradient(45deg,#f5f6f8,#f5f6f8_6px,#eaecf0_6px,#eaecf0_12px)]' : ''}`}
                              aria-label={`Book room ${room.number} from ${d}`} />
                          )
                        })}
                      </div>
                      {mine.map((b) => {
                        // Bars run from the middle of the arrival day to the middle of
                        // the departure day, so a changeover day shows both guests.
                        const inIdx = daysBetween(start, b.check_in)
                        const outIdx = daysBetween(start, b.check_out)
                        if (outIdx <= 0 || inIdx >= DAYS) return null
                        const left = inIdx < 0 ? 0 : inIdx + 0.5
                        const right = outIdx > DAYS ? DAYS : outIdx + 0.5
                        return (
                          <Link key={b.id} to={`/sncinn/app/bookings/${b.id}`}
                            className={`absolute top-1.5 bottom-1.5 flex items-center truncate rounded-md px-2 text-xs font-semibold shadow-sm ${COLORS[b.status]}`}
                            style={{ left: `calc(${(left / DAYS) * 100}% + 1px)`, width: `calc(${((Math.min(right, DAYS) - left) / DAYS) * 100}% - 2px)` }}
                            title={`${b.guests?.full_name}: ${b.check_in} → ${b.check_out}`}>
                            {b.guests?.full_name}
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      )}

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-600">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-sky-500" />Reserved</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-600" />Checked in</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-gray-300" />Checked out</span>
        <span className="flex items-center gap-2"><Badge tone={ROOM_STATUS.out_of_service.tone}>Striped</Badge>Out of service</span>
      </div>
    </>
  )
}

function daysBetween(a, b) {
  const [x, y] = [a, b].map((s) => { const [yy, m, d] = s.split('-').map(Number); return Date.UTC(yy, m - 1, d) })
  return Math.round((y - x) / 86_400_000)
}
