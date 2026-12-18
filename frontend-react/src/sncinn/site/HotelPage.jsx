// One hotel's public page: about, amenities, rooms and rates, services, and an online
// booking request that lands on the hotel's room calendar.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { MapPin, Phone, Mail, Clock3, Users, Check, Loader2, CircleCheck, ArrowLeft, BedDouble, Images } from '../icons'
import PhotoGallery, { PhotoViewer } from './PhotoGallery'
import { publicClient, isConfigured } from '../lib/client'
import { isoDate, addDays, nightsBetween, usd, ssp, day, SERVICE_CATEGORIES, roomPhotos, servicePhotos } from '../lib/format'
import { useHotels, coverFor } from './data'

export default function HotelPage() {
  const { slug } = useParams()
  const { hotels } = useHotels()
  const hotel = (hotels ?? []).find((h) => h.slug === slug)
  const [typeId, setTypeId] = useState('')
  const [from, setFrom] = useState(isoDate())
  const [to, setTo] = useState(addDays(isoDate(), 2))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)
  const [viewer, setViewer] = useState(null)

  if (hotels === undefined) return <div className="flex justify-center py-32"><Loader2 className="animate-spin text-gray-400" aria-label="Loading" /></div>
  if (!hotel) {
    return (
      <div className="mx-auto max-w-xl px-4 py-32 text-center">
        <h1 className="font-heading text-3xl font-black text-dark">Hotel not found</h1>
        <p className="mt-3 text-gray-600">It may no longer be listed on SNCInn.</p>
        <Link to="/sncinn/hotels" className="mt-6 inline-block font-bold text-[#A8420B]">See all hotels →</Link>
      </div>
    )
  }

  const type = hotel.room_types.find((t) => t.id === typeId) ?? hotel.room_types[0]
  const nights = from < to ? nightsBetween(from, to) : 0
  const rate = Number(hotel.exchange_rate)
  const isDemoHotel = hotel.demo || !isConfigured

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    const { data, error: err } = await publicClient().rpc('request_booking', {
      p_slug: hotel.slug, p_room_type: type.id, p_check_in: from, p_check_out: to,
      p_name: f.get('name'), p_phone: f.get('phone'), p_email: f.get('email') || null,
      p_adults: Number(f.get('adults') || 1), p_note: f.get('note') || null,
    })
    setBusy(false)
    if (err) setError(err.message)
    else setDone({ ref: data, type: type.name, from, to, nights, total: nights * Number(type.rate_usd) })
  }

  return (
    <>
      <Helmet>
        <title>{`${hotel.name}, ${hotel.city} — SNCInn`}</title>
        <meta name="description" content={hotel.description ?? `${hotel.name} in ${hotel.city}: rooms, rates and online booking requests.`} />
      </Helmet>

      <section className={`relative overflow-hidden text-white ${coverFor(hotel.slug)}`}>
        {hotel.photos?.[0] && <img src={hotel.photos[0].url} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />}
        <div className={`absolute inset-0 ${hotel.photos?.[0] ? 'bg-gradient-to-r from-dark/90 via-dark/70 to-dark/30' : 'bg-dark/40'}`} aria-hidden="true" />
        <div className="container-page relative pb-20 pt-10 sm:pb-28">
          <Link to="/sncinn/hotels" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/80 hover:text-white"><ArrowLeft size={15} aria-hidden="true" /> All hotels</Link>
          {isDemoHotel && <p className="mt-6 block w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">Demo hotel · sample data</p>}
          <h1 className="mt-4 font-heading text-4xl font-black tracking-tight sm:text-5xl">{hotel.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-white/85">
            <span className="flex items-center gap-1.5"><MapPin size={16} aria-hidden="true" />{[hotel.address, hotel.city].filter(Boolean).join(', ')}</span>
            {hotel.phone && <a href={`tel:${hotel.phone}`} className="flex items-center gap-1.5 hover:text-white"><Phone size={16} aria-hidden="true" />{hotel.phone}</a>}
            {hotel.email && <a href={`mailto:${hotel.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail size={16} aria-hidden="true" />{hotel.email}</a>}
          </p>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          {hotel.description && (
            <section>
              <h2 className="font-heading text-2xl font-black text-dark">About the hotel</h2>
              <p className="mt-3 text-lg leading-relaxed text-gray-600">{hotel.description}</p>
            </section>
          )}

          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-heading text-2xl font-black text-dark">Photos</h2>
              {hotel.photos?.length > 0 && <span className="flex items-center gap-1.5 text-sm text-gray-500"><Images size={15} aria-hidden="true" /> {hotel.photos.length} photo{hotel.photos.length === 1 ? '' : 's'}</span>}
            </div>
            <PhotoGallery photos={hotel.photos ?? []} hotelName={hotel.name} demo={isDemoHotel} />
          </section>

          {hotel.amenities?.length > 0 && (
            <section>
              <h2 className="font-heading text-2xl font-black text-dark">What's included</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {hotel.amenities.map((a) => <li key={a} className="flex items-center gap-2.5 text-gray-700"><Check size={18} className="text-primary" aria-hidden="true" />{a}</li>)}
              </ul>
              <p className="mt-4 flex items-center gap-2 text-sm text-gray-500"><Clock3 size={15} aria-hidden="true" /> Check-out by {hotel.checkout_time?.slice(0, 5)}</p>
            </section>
          )}

          <section>
            <h2 className="font-heading text-2xl font-black text-dark">Rooms & rates</h2>
            <div className="mt-4 grid gap-4">
              {hotel.room_types.map((t) => {
                const pics = [...(t.photo_url ? [{ url: t.photo_url, caption: `${t.name} room` }] : []), ...roomPhotos(hotel.photos, t.name)]
                const on = type.id === t.id
                return (
                  <div key={t.id} className={`flex flex-wrap items-stretch gap-4 overflow-hidden rounded-2xl border-2 bg-white p-3 transition-all sm:flex-nowrap ${on ? 'border-primary shadow-[0_10px_30px_rgba(254,127,45,0.15)]' : 'border-gray-200 hover:border-gray-300'}`}>
                    {pics.length > 0
                      ? <button type="button" onClick={() => setViewer({ photos: pics, title: `${t.name} · ${hotel.name}` })} className="group relative h-40 w-full flex-shrink-0 overflow-hidden rounded-xl sm:h-auto sm:min-h-[9rem] sm:w-56" aria-label={`See ${pics.length} photo${pics.length === 1 ? '' : 's'} of the ${t.name} room`}>
                          <img src={pics[0].url} alt={pics[0].caption || `${t.name} room`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                          <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-dark/75 px-2.5 py-1 text-xs font-semibold text-white"><Images size={13} aria-hidden="true" />{pics.length} photo{pics.length === 1 ? '' : 's'}</span>
                        </button>
                      : <span className="flex h-40 w-full flex-shrink-0 flex-col items-center justify-center gap-1 rounded-xl bg-gray-100 text-xs text-gray-400 sm:h-auto sm:min-h-[9rem] sm:w-56"><BedDouble size={26} aria-hidden="true" />Photos coming soon</span>}
                    <div className="flex min-w-0 flex-1 flex-col py-1 pr-2">
                      <span className="block font-heading text-lg font-black text-dark">{t.name}</span>
                      {t.description && <span className="block text-sm text-gray-600">{t.description}</span>}
                      <span className="mt-1 flex items-center gap-1.5 text-sm text-gray-500"><Users size={14} aria-hidden="true" /> Sleeps {t.capacity}</span>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                        <span>
                          <span className="block font-heading text-2xl font-black text-dark">{usd(t.rate_usd)}</span>
                          <span className="block text-xs text-gray-500">per night · {ssp(t.rate_usd * rate)}</span>
                        </span>
                        <button type="button" onClick={() => setTypeId(t.id)} aria-pressed={on}
                          className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-bold transition-colors ${on ? 'bg-dark text-white' : 'border border-gray-300 text-dark hover:border-dark'}`}>
                          {on ? <><Check size={15} aria-hidden="true" /> Selected</> : 'Choose this room'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {hotel.services?.length > 0 && (
            <section>
              <h2 className="font-heading text-2xl font-black text-dark">Services</h2>
              <p className="mt-1 text-sm text-gray-500">Order any of these during your stay from your SNCInn guest account, or at the front desk.</p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {hotel.services.map((x) => {
                  const pics = servicePhotos(hotel.photos, x.name)
                  const icon = SERVICE_CATEGORIES[x.category]?.icon ?? 'fa-concierge-bell'
                  return (
                    <li key={x.name} className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.05),0_8px_24px_rgba(16,24,40,0.08)]">
                      {pics.length > 0
                        ? <button type="button" onClick={() => setViewer({ photos: pics, title: `${x.name} · ${hotel.name}` })} className="group relative aspect-[16/9] overflow-hidden bg-gray-100" aria-label={`See ${pics.length} photo${pics.length === 1 ? '' : 's'} of ${x.name}`}>
                            <img src={pics[0].url} alt={pics[0].caption || x.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            {pics.length > 1 && <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-dark/75 px-2.5 py-1 text-xs font-semibold text-white"><Images size={13} aria-hidden="true" />{pics.length}</span>}
                          </button>
                        : <span className="flex aspect-[16/9] flex-col items-center justify-center gap-1.5 bg-gray-100 text-xs text-gray-400"><i className={`fas ${icon} text-2xl`} aria-hidden="true" />Photo coming soon</span>}
                      <div className="flex flex-1 flex-col p-4">
                        <span className="flex items-start justify-between gap-3">
                          <span className="font-bold text-dark">{x.name}</span>
                          <span className="whitespace-nowrap text-right font-heading font-black text-dark">{x.price_usd == null ? <span className="text-sm text-gray-500">Ask</span> : usd(x.price_usd)}{x.unit && <span className="block text-xs font-medium text-gray-500">{x.unit}</span>}</span>
                        </span>
                        {x.description && <span className="mt-1 block text-sm text-gray-600">{x.description}</span>}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>

        <aside>
          <div className="sticky top-24 rounded-3xl border border-gray-200/80 bg-white p-6 shadow-[0_20px_50px_rgba(16,24,40,0.08)]">
            {done ? (
              <div className="text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><CircleCheck size={28} aria-hidden="true" /></span>
                <h2 className="mt-4 font-heading text-2xl font-black text-dark">Request sent</h2>
                <p className="mt-2 text-gray-600">{hotel.name} has your request for a {done.type} room, {day(done.from)} to {day(done.to)}. They will call you to confirm.</p>
                <p className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-sm">Your reference <strong className="block font-mono text-xl tracking-widest text-dark">{done.ref}</strong></p>
                <p className="mt-3 text-sm text-gray-500">Estimated {usd(done.total)} for {done.nights} night{done.nights === 1 ? '' : 's'}, paid at the hotel.</p>
                <Link to={`/sncinn/stay/link?ref=${done.ref}`} className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-dark hover:bg-gray-50">
                  Follow your stay in a guest account
                </Link>
                <button type="button" onClick={() => setDone(null)} className="mt-3 text-sm font-semibold text-gray-500 hover:text-dark">Make another request</button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <h2 className="font-heading text-xl font-black text-dark">Request a booking</h2>
                  <p className="text-sm text-gray-500">No payment now. The hotel confirms by phone.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Check in</span>
                    <input type="date" value={from} min={isoDate()} required onChange={(e) => { setFrom(e.target.value); if (e.target.value >= to) setTo(addDays(e.target.value, 1)) }} className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                  <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Check out</span>
                    <input type="date" value={to} min={addDays(from, 1)} required onChange={(e) => setTo(e.target.value)} className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                </div>
                <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Room</span>
                  <select value={type.id} onChange={(e) => setTypeId(e.target.value)} className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary">
                    {hotel.room_types.map((t) => <option key={t.id} value={t.id}>{t.name} · {usd(t.rate_usd)}/night</option>)}
                  </select></label>
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                  <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Full name</span>
                    <input name="name" required minLength={2} autoComplete="name" className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                  <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Guests</span>
                    <input name="adults" type="number" min="1" max={type.capacity} defaultValue="1" className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                </div>
                <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Phone</span>
                  <input name="phone" type="tel" required minLength={6} autoComplete="tel" placeholder="+211…" className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Email (optional)</span>
                  <input name="email" type="email" autoComplete="email" className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                <label className="block"><span className="mb-1 block text-xs font-semibold text-gray-600">Anything the hotel should know?</span>
                  <textarea name="note" rows={2} maxLength={400} className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-primary" /></label>
                <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                  <span className="text-sm text-gray-600">{nights} night{nights === 1 ? '' : 's'} · {type.name}</span>
                  <span className="text-right"><span className="block font-heading text-lg font-black text-dark">{usd(nights * Number(type.rate_usd))}</span><span className="text-xs text-gray-500">{ssp(nights * Number(type.rate_usd) * rate)}</span></span>
                </div>
                {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
                <button type="submit" disabled={busy || !nights} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-bold text-dark shadow-[0_8px_20px_rgba(254,127,45,0.3)] hover:bg-dark hover:text-white disabled:opacity-50">
                  {busy && <Loader2 size={17} className="animate-spin" aria-hidden="true" />} Send booking request
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
      {viewer && <PhotoViewer photos={viewer.photos} title={viewer.title} onClose={() => setViewer(null)} />}
    </>
  )
}
