// Shared pieces of the SNCInn website: section headings and hotel cards.
// (The feature catalogue and the hotels hook are in ./data.js.)
import { Link } from 'react-router-dom'
import { Building2, MapPin, ArrowRight } from 'lucide-react'
import { coverFor } from './data'

export function SectionHead({ eyebrow, title, children, center = true, dark = false }) {
  return (
    <div className={`${center ? 'mx-auto text-center' : ''} mb-12 max-w-2xl`}>
      {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>}
      <h2 className={`mt-3 font-heading text-3xl font-black tracking-tight sm:text-4xl ${dark ? 'text-white' : 'text-dark'}`}>{title}</h2>
      {children && <p className={`mt-4 text-lg ${dark ? 'text-white/70' : 'text-gray-600'}`}>{children}</p>}
    </div>
  )
}

export function HotelCard({ hotel }) {
  return (
    <Link to={`/sncinn/hotels/${hotel.slug}`} className="card group flex h-full flex-col overflow-hidden hover:-translate-y-1">
      <div className={`relative flex h-48 items-end overflow-hidden p-5 ${coverFor(hotel.slug)}`}>
        {/* The website's solid dot pattern over the hotel's colour */}
        <span className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1.2px,transparent_1.4px)] bg-[length:18px_18px]" aria-hidden="true" />
        {hotel.photos?.[0] && (
          <>
            <img src={hotel.photos[0].url} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-dark/85 via-dark/20 to-transparent" aria-hidden="true" />
          </>
        )}
        <span className="absolute right-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-dark">From ${Number(hotel.from_usd ?? 0).toFixed(0)}/night</span>
        {hotel.demo && <span className="absolute left-4 top-4 z-10 rounded-full bg-dark/80 px-3 py-1 text-xs font-bold text-white">Demo hotel</span>}
        <p className="relative font-heading text-2xl font-black leading-tight text-white drop-shadow">{hotel.name}</p>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-sm text-gray-500"><MapPin size={14} aria-hidden="true" /> {hotel.city}{hotel.rooms ? ` · ${hotel.rooms} rooms` : ''}</p>
        {hotel.description && <p className="mt-3 line-clamp-2 text-sm text-gray-600">{hotel.description}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(hotel.amenities ?? []).slice(0, 4).map((a) => <span key={a} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">{a}</span>)}
        </div>
        <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-bold text-accent">View rooms & book <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </Link>
  )
}

export function YourHotelCard() {
  return (
    <Link to="/sncinn/contact" className="group flex h-full min-h-[22rem] flex-col items-center justify-center rounded-[1.375rem] border-2 border-dashed border-gray-300 bg-gray-50/60 p-8 text-center transition-colors hover:border-primary hover:bg-primary/5">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-primary shadow-sm"><Building2 size={26} aria-hidden="true" /></span>
      <p className="mt-5 font-heading text-xl font-black text-dark">Your hotel here</p>
      <p className="mt-2 max-w-xs text-sm text-gray-600">Request access and get your hotel listed, with online booking requests straight to your calendar.</p>
      <span className="mt-5 text-sm font-bold text-[#B34D0B]">Request access →</span>
    </Link>
  )
}
