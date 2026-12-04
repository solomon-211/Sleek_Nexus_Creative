// The directory of hotels that run on SNCInn and take online booking requests.
import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import PageHeader from '../../components/ui/PageHeader'
import { Search, Loader2 } from 'lucide-react'
import { HotelCard, YourHotelCard } from './content'
import { useHotels } from './data'

export default function Hotels() {
  const { hotels, error } = useHotels()
  const [q, setQ] = useState('')
  const list = (hotels ?? []).filter((h) => !q || `${h.name} ${h.city} ${(h.amenities ?? []).join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <Helmet>
        <title>Hotels on SNCInn</title>
        <meta name="description" content="Hotels in South Sudan that run on SNCInn. See their rooms and rates and send a booking request straight to the front desk." />
      </Helmet>

      <PageHeader
        tone="dark"
        label="Hotels on SNCInn"
        title="Find a Hotel and Request Your Stay"
        desc="Each hotel here runs on SNCInn, so your request goes straight onto their room calendar. You pay at the hotel, in USD or SSP."
        actions={
          <label className="relative block w-full max-w-xl">
            <span className="sr-only">Search hotels</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search by hotel, city or amenity (e.g. Juba, Wi-Fi)"
              className="h-14 w-full rounded-xl border-0 bg-white pl-12 pr-4 text-dark shadow-lg placeholder:text-gray-400 focus:ring-2 focus:ring-primary" />
          </label>
        }
      />

      <section className="pattern  py-16 sm:py-20">
        <div className="container-page">
          {error && <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {hotels === undefined ? (
            <p className="flex items-center gap-2 text-gray-500"><Loader2 size={18} className="animate-spin" aria-hidden="true" /> Loading hotels…</p>
          ) : (
            <>
              <p className="mb-6 text-sm text-gray-500">{list.length} hotel{list.length === 1 ? '' : 's'}{q ? ` matching “${q}”` : ''}</p>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {list.map((h) => <HotelCard key={h.slug} hotel={h} />)}
                {/* "Your hotel here" only while no hotel is listed yet */}
                {hotels.length === 0 && <YourHotelCard />}
                {hotels.length > 0 && list.length === 0 && (
                  <p className="col-span-full rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">No hotel matches “{q}”. Try a town, a hotel name or an amenity.</p>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}
