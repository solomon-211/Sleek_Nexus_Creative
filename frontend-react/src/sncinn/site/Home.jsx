// The SNCInn website's home page, built with the same components and
// motion as the Sleek Nexus Creative site: what SNCInn is, who it is for,
// the hotels using it, and the ways in (demo, pilot, staff log in).
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Play, ArrowRight, WifiOff, Banknote, Clock3, Crown, ConciergeBell, UserRound, Check, Search, Hotel, CalendarCheck, BellRing, QrCode,
  ShieldCheck, Coins, Sparkles, LayoutDashboard, GraduationCap, LogIn, LogOut, Globe, Moon,
} from 'lucide-react'
import { fadeUp, fadeRight, staggerContainer, staggerItem, revealUp } from '../../lib/animations'
import Img from '../../components/ui/Img'
import MagneticButton from '../../components/ui/MagneticButton'
import KineticHeadline from '../../components/ui/KineticHeadline'
import TiltCard from '../../components/ui/TiltCard'
import CtaBand from '../../components/ui/CtaBand'
import { HotelCard, YourHotelCard } from './content'
import TourVideo from './TourVideo'
import { FEATURE_GROUPS, coverFor, useHotels } from './data'

// The three accounts SNCInn has, each with its own sign-in and portal.
const AUDIENCES = [
  { icon: Crown, title: 'The owner', points: ['Money in, occupancy and bookings, from anywhere', 'Rooms, rates and the services you sell', 'Every payment and change on the record'] },
  { icon: ConciergeBell, title: 'The manager', points: ['Check guests in in under three minutes', 'Bills in USD and SSP, cleaning and repairs', 'Keeps working when the internet drops'] },
  { icon: UserRound, title: 'Your guests', points: ['Book a room and follow their stay and bill', 'Order the hotel\'s services, ask for anything', 'Get the hotel\'s reply in their own account'] },
]

const STEPS = [
  { icon: Hotel, title: 'Register your hotel', desc: 'Your rooms, rates and staff, set up in under a day.' },
  { icon: ConciergeBell, title: 'We train your team', desc: 'On site, in person, and we stay for the first week.' },
  { icon: CalendarCheck, title: 'Go live', desc: 'Take bookings and check guests in from day one.' },
  { icon: QrCode, title: 'Guests get the QR', desc: 'A code in every room for requests and their bill.' },
]

// Why SNCInn (from the first SNCInn site).
const WHY = [
  { icon: WifiOff, title: 'Offline-First', desc: 'The front desk keeps working through outages. Actions queue and sync automatically when the connection returns.' },
  { icon: ShieldCheck, title: 'Three Separate Accounts', desc: "The owner, the manager and each guest sign in on their own. Each sees only their side; guests get the hotel's replies in their account." },
  { icon: Coins, title: 'Dual Currency', desc: 'Every bill records the exchange rate the manager set, so USD and SSP totals never get confused.' },
  { icon: Sparkles, title: 'Cleaning & Repairs', desc: 'Cleaning lists build themselves from check-outs. Repairs and upkeep are logged per room.' },
  { icon: LayoutDashboard, title: 'Owner & Manager Views', desc: "The owner sees money in, occupancy and bookings; the manager sees today's work. PDF and Excel exports included." },
  { icon: GraduationCap, title: 'Training Included', desc: 'On-site training for the owner and the manager, and a simple guide for guests to their account.' },
]

// A day at a hotel running on SNCInn (home page timeline).
const DAY = [
  { time: '06:30', who: 'Reception', icon: LogOut, title: 'Early check-outs', desc: 'The bill is ready to the cent, in USD or SSP. The guest pays by mobile money and leaves with a printed receipt.' },
  { time: '09:00', who: 'Housekeeping', icon: Sparkles, title: 'The cleaning list builds itself', desc: 'Every room that checked out is already on the housekeeping list. Finish a room and it is back on sale.' },
  { time: '11:30', who: 'The website', icon: Globe, title: 'A booking request arrives online', desc: 'A guest finds the hotel on the SNCInn website and asks for a deluxe room. It lands on the calendar; reception calls to confirm.' },
  { time: '14:00', who: 'Reception', icon: LogIn, title: 'Check-in in under three minutes', desc: 'ID recorded with a photo, room assigned, deposit taken. The room board turns blue the moment the key is handed over.' },
  { time: '16:20', who: 'Room 301', icon: BellRing, title: 'A guest asks for towels', desc: 'Scanned from the QR code in the room. The alert pops up for staff; the guest watches it go from sent to done.' },
  { time: '19:00', who: 'Power cut', icon: WifiOff, title: 'The lights go out. SNCInn keeps going', desc: 'Reception keeps checking guests in and taking payments on battery. Everything syncs the moment the connection returns.' },
  { time: '22:00', who: 'The owner', icon: Moon, title: 'The day, closed from anywhere', desc: 'Occupancy, money in by method, what each person did: the owner checks it all from home before bed.' },
]

const STATS = [
  ['0', 'Double-bookings', 'The system itself refuses them'],
  ['< 3 min', 'Check-in time', 'ID, room and key in one flow'],
  ['USD + SSP', 'On every bill', 'Each payment keeps its day\'s rate'],
  ['15 min', 'Request alert', 'Before a waiting guest is flagged'],
]

const reveal = { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '-60px' } }

export default function Home() {
  const { hotels } = useHotels()
  return (
    <>
      <Helmet>
        <title>SNCInn — Hotel management for South Sudan</title>
        <meta name="description" content="SNCInn runs your whole hotel from one screen: rooms, bookings, billing in USD and SSP, staff work and guest requests. Works offline. Built in Juba." />
      </Helmet>

      {/* ── Hero ── */}
      <section className="relative flex min-h-[calc(100vh-72px)] flex-col overflow-hidden bg-dark">
        {/* The courtyard photo drifts slowly closer, behind a dark wash so the words stay readable. */}
        <motion.div className="pointer-events-none absolute inset-0" initial={{ scale: 1.14 }} animate={{ scale: 1 }} transition={{ duration: 14, ease: 'easeOut' }}>
          <Img src="/images/sncinn-courtyard.jpg" alt="" aria-hidden="true" sizes="100vw" loading="eager" fetchPriority="high"
            className="h-full w-full select-none object-cover" />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-dark via-dark/90 to-dark/45" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark via-transparent to-dark/40" />

        <div className="container-page relative flex w-full flex-1 items-center py-16 sm:py-20">
          <div className="grid w-full items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
            <motion.div variants={fadeUp} initial="hidden" animate="show">
              {/* Live badge: tells the visitor at a glance this is real and local. */}
              <p className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 py-1.5 pl-2 pr-4 text-xs font-bold uppercase tracking-widest text-white backdrop-blur">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </span>
                Built in Juba · For hotels across South Sudan
              </p>
              <h1 className="display-heading mb-6 text-white">
                <KineticHeadline lines={[
                  ['Run', 'Your', 'Whole', 'Hotel'],
                  ['From', (
                    <span key="one-screen" className="relative inline-block">
                      <span className="text-accent">One Screen</span>
                      <motion.span className="absolute -bottom-1 left-0 right-0 h-[4px] origin-left rounded-full bg-primary"
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.9, duration: 0.7, ease: 'easeOut' }} />
                    </span>
                  )],
                ]} />
              </h1>
              <p className="mb-3 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
                Bookings, check-in, bills in USD and SSP, cleaning, repairs and your guests' requests, together in one place.
              </p>
              <p className="mb-8 flex items-center gap-2 text-base font-bold text-white sm:text-lg">
                <WifiOff size={18} className="text-primary" aria-hidden="true" /> And it keeps working when the power goes out.
              </p>
              <div className="mb-9 flex flex-wrap gap-3">
                <MagneticButton>
                  <Link to="/sncinn/demo" className="btn-primary px-7 py-3.5 text-base shadow-[0_14px_34px_rgba(254,127,45,0.35)]"><Play size={15} fill="currentColor" aria-hidden="true" /> Explore the Live Demo</Link>
                </MagneticButton>
                <MagneticButton>
                  <Link to="/sncinn/hotels" className="btn-secondary border-white px-7 py-3.5 text-base text-white hover:bg-white hover:text-primary"><Search size={16} aria-hidden="true" /> Find a Hotel</Link>
                </MagneticButton>
              </div>
              <HeroProof hotels={hotels} />
            </motion.div>

            <motion.aside variants={fadeRight} initial="hidden" animate="show" transition={{ delay: 0.3 }}>
              <DashboardPreview />
            </motion.aside>
          </div>
        </div>

      </section>

      {/* ── Numbers ── */}
      <section className="pattern overflow-hidden border-b border-gray-100  py-12 sm:py-16">
        <motion.div className="container-page grid grid-cols-2 gap-6 lg:grid-cols-4" variants={staggerContainer} {...reveal}>
          {STATS.map(([value, label, sub]) => (
            <motion.div key={label} variants={staggerItem} className="card p-6 text-center">
              <p className="font-heading text-3xl font-black text-dark sm:text-4xl">{value}</p>
              <p className="mt-2 text-xs font-bold uppercase tracking-widest text-[#A8420B]">{label}</p>
              <p className="mt-1.5 text-sm text-muted">{sub}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── What it does ── */}
      <section className="bg-gray-100 py-16 sm:py-24">
        <div className="container-page">
          <motion.div className="mb-12 text-center" variants={fadeUp} {...reveal}>
            <p className="eyebrow">What SNCInn Does</p>
            <h2 className="section-title">Everything Your Hotel Runs On</h2>
            <p className="section-subtitle">One system for the front desk, the bills, the cleaning, the repairs and the guests.</p>
          </motion.div>
          <motion.div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" variants={staggerContainer} {...reveal}>
            {FEATURE_GROUPS.map((g) => {
              const Icon = g.items[0].icon
              return (
                <TiltCard key={g.id} variants={staggerItem} className="card group flex flex-col p-7 sm:p-8">
                  <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-dark text-primary shadow-[0_10px_24px_rgba(35,61,77,0.25)]"><Icon size={24} aria-hidden="true" /></span>
                  <h3 className="font-heading text-xl font-black uppercase tracking-tight text-dark">{g.title}</h3>
                  <p className="mt-2 text-muted">{g.blurb}</p>
                  <ul className="mt-5 space-y-2 text-sm text-dark-soft">
                    {g.items.map((i) => <li key={i.title} className="flex items-center gap-2.5"><Check size={16} className="text-primary" aria-hidden="true" />{i.title}</li>)}
                  </ul>
                  <Link to={`/sncinn/features#${g.id}`} className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-accent transition-all hover:gap-3">
                    Learn more <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </TiltCard>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* ── Who it's for ── */}
      <section className="py-16 sm:py-24">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <motion.div variants={fadeUp} {...reveal}>
            <p className="eyebrow">Who It's For</p>
            <h2 className="section-title">Hotel Software, Built for South Sudan</h2>
            <p className="mb-4 text-base leading-relaxed text-muted md:text-lg">
              Most hotels here still run on notebooks, WhatsApp and phone calls. From guesthouses in Yei to hotels in Juba serving NGOs,
              UN agencies and business travellers, SNCInn replaces paper with one system that works on a laptop, a tablet or a low-end Android phone.
            </p>
            <p className="mb-8 text-base leading-relaxed text-muted md:text-lg">
              Each hotel keeps its own private data, staff, rooms and prices, while owners see occupancy and income in real time from anywhere.
            </p>
            <MagneticButton><Link to="/sncinn/features" className="btn-primary">See How It Works <ArrowRight size={16} aria-hidden="true" /></Link></MagneticButton>
          </motion.div>
          <motion.div variants={fadeRight} {...reveal} className="relative">
            <div className="overflow-hidden rounded-[1.375rem] shadow-[0_30px_60px_rgba(35,61,77,0.25)]">
              <Img src="/images/sncinn-courtyard.jpg" alt="A hotel courtyard by the river at sunset" sizes="(min-width: 1024px) 50vw, 100vw" loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-700 hover:scale-105" />
            </div>
            <div className="absolute -bottom-6 left-4 right-4 rounded-2xl bg-white px-5 py-4 shadow-[0_20px_40px_rgba(0,0,0,0.18)] sm:left-6 sm:right-auto">
              <p className="text-xs font-bold uppercase tracking-widest text-[#A8420B]">Built in Juba</p>
              <p className="font-heading text-lg font-black text-dark">For hotels from Juba to Malakal</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Three points of view ── */}
      <section className="pattern-dark relative overflow-hidden py-16 text-white sm:py-24">
        <div className="container-page relative">
          <motion.div className="mb-12 max-w-2xl" variants={fadeUp} {...reveal}>
            <p className="eyebrow">Three Accounts, Three Sign-ins</p>
            <h2 className="display-heading-sm mb-4">One System, Three Points of View</h2>
            <p className="text-lg text-white/70">The owner tracks the hotel, the manager runs it, and guests book, order and get answers. Each signs in on their own.</p>
          </motion.div>
          <motion.div className="grid gap-6 md:grid-cols-3" variants={staggerContainer} {...reveal}>
            {AUDIENCES.map(({ icon: Icon, title, points }, i) => (
              <motion.div key={title} variants={staggerItem}
                className={`rounded-[1.375rem] p-8 ${i === 0 ? 'bg-primary text-dark' : 'border border-white/10 bg-white/[0.05]'}`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${i === 0 ? 'bg-dark text-primary' : 'bg-primary/15 text-primary'}`}><Icon size={22} aria-hidden="true" /></span>
                <h3 className="mt-5 font-heading text-xl font-black uppercase">{title}</h3>
                <ul className="mt-4 space-y-3">
                  {points.map((p) => (
                    <li key={p} className={`flex items-start gap-2.5 ${i === 0 ? 'text-dark/80' : 'text-white/75'}`}>
                      <Check size={17} className={`mt-0.5 flex-shrink-0 ${i === 0 ? 'text-dark' : 'text-primary'}`} aria-hidden="true" />{p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Why SNCInn ── */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <motion.div className="mb-12 text-center" variants={fadeUp} {...reveal}>
            <p className="eyebrow">Why SNCInn</p>
            <h2 className="section-title">Why Hotels Choose Us</h2>
            <p className="section-subtitle">Designed for local conditions, and we stay involved after you go live.</p>
          </motion.div>
          <motion.div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" variants={staggerContainer} {...reveal}>
            {WHY.map(({ icon: Icon, title, desc }) => (
              <motion.div key={title} variants={staggerItem}
                className="group rounded-[1.375rem] border border-gray-200 bg-white p-7 shadow-[0_10px_30px_rgba(16,24,40,0.10)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(16,24,40,0.16)]">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-[#A8420B] transition-colors group-hover:bg-primary group-hover:text-dark"><Icon size={22} aria-hidden="true" /></span>
                <h3 className="mt-5 font-heading text-lg font-black uppercase text-dark">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Hotels ── */}
      <section className="pattern  py-16 sm:py-24">
        <div className="container-page">
          <motion.div className="mb-12 flex flex-wrap items-end justify-between gap-6" variants={fadeUp} {...reveal}>
            <div className="max-w-2xl">
              <p className="eyebrow">Hotels on SNCInn</p>
              <h2 className="section-title">Stay at a Hotel That Runs on SNCInn</h2>
              <p className="text-base text-muted md:text-lg">See their rooms and rates, and send a booking request straight to the front desk.</p>
            </div>
            <MagneticButton><Link to="/sncinn/hotels" className="btn-secondary">All Hotels <ArrowRight size={16} aria-hidden="true" /></Link></MagneticButton>
          </motion.div>
          <motion.div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" variants={staggerContainer} {...reveal}>
            {(hotels ?? []).slice(0, 3).map((h) => <motion.div key={h.slug} variants={revealUp}><HotelCard hotel={h} /></motion.div>)}
            {/* "Your hotel here" only while no hotel is listed yet */}
            {hotels && hotels.length === 0 && <motion.div variants={revealUp}><YourHotelCard /></motion.div>}
          </motion.div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-16 sm:py-24">
        <div className="container-page">
          <motion.div className="mb-12 text-center" variants={fadeUp} {...reveal}>
            <p className="eyebrow">How It Works</p>
            <h2 className="section-title">Up and Running in a Day</h2>
            <p className="section-subtitle">No complex setup. We onboard your hotel, train your staff, and stay on site for the first week.</p>
          </motion.div>
          <motion.ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" variants={staggerContainer} {...reveal}>
            {STEPS.map(({ icon: Icon, title, desc }, i) => (
              <motion.li key={title} variants={staggerItem} className="card relative p-7">
                <span className="font-heading text-6xl font-black leading-none text-primary/15">0{i + 1}</span>
                <span className="absolute right-6 top-7 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-dark"><Icon size={21} aria-hidden="true" /></span>
                <h3 className="mt-3 font-heading text-lg font-black uppercase text-dark">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </section>

      {/* ── A day at your hotel ── */}
      <section className="relative overflow-hidden bg-gray-100 py-16 sm:py-24">
        <div className="container-page">
          <motion.div className="mb-14 text-center" variants={fadeUp} {...reveal}>
            <p className="eyebrow">A Day With SNCInn</p>
            <h2 className="section-title">From First Check-Out to Last Light</h2>
            <p className="section-subtitle">What a normal day at your hotel looks like once SNCInn is running it.</p>
          </motion.div>

          <ol className="relative mx-auto max-w-5xl">
            {/* the line through the day */}
            <span className="absolute bottom-0 left-[1.4rem] top-0 w-[3px] rounded-full bg-gradient-to-b from-primary/20 via-primary to-dark md:left-1/2 md:-translate-x-1/2" aria-hidden="true" />
            {DAY.map(({ time, icon: Icon, title, desc, who }, i) => (
              <motion.li key={time} variants={i % 2 ? fadeRight : fadeUp} {...reveal}
                className={`relative mb-10 pl-16 last:mb-0 md:w-1/2 md:pl-0 ${i % 2 ? 'md:ml-auto md:pl-14' : 'md:pr-14 md:text-right'}`}>
                <span className={`absolute left-0 top-1 flex h-12 w-12 items-center justify-center rounded-full border-4 border-gray-100 shadow-md md:left-auto ${i % 2 ? 'md:-left-6' : 'md:-right-6'} ${i === DAY.length - 1 ? 'bg-dark text-primary' : 'bg-primary text-dark'}`}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div className="card p-6">
                  <p className={`flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#A8420B] ${i % 2 ? '' : 'md:justify-end'}`}>
                    <span className="font-heading text-lg font-black tracking-normal text-dark">{time}</span> · {who}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-black uppercase text-dark">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{desc}</p>
                </div>
              </motion.li>
            ))}
          </ol>

          {/* The SNCInn story video, plays when scrolled into view (public/videos/sncinn-story.*) */}
          <motion.div className="mx-auto mt-16 max-w-4xl" variants={fadeUp} {...reveal}>
            <div className="mb-5 text-center">
              <p className="eyebrow">Watch the Story</p>
              <h3 className="font-heading text-2xl font-black uppercase text-dark sm:text-3xl">Your Hotel Was Built on a Dream</h3>
            </div>
            <div className="overflow-hidden rounded-[1.375rem] bg-dark shadow-[0_30px_70px_rgba(35,61,77,0.3)] ring-1 ring-black/5">
              <TourVideo />
            </div>
          </motion.div>

          <motion.div className="mt-12 text-center" variants={fadeUp} {...reveal}>
            <MagneticButton>
              <Link to="/sncinn/demo" className="btn-primary px-7 py-3.5"><Play size={14} fill="currentColor" aria-hidden="true" /> Live This Day in the Demo</Link>
            </MagneticButton>
          </motion.div>
        </div>
      </section>

      <CtaBand
        label="Free Pilot Available"
        title="Ready to Run Your Hotel on SNCInn?"
        desc="Start with a free one-month pilot. We come to you, set everything up and train your team."
        primary={{ to: '/sncinn/contact', label: 'Request Access' }}
        secondary={{ to: '/sncinn/demo', label: 'Explore the Demo' }}
      />
    </>
  )
}

// Under the hero buttons: the hotels already listed (real data), then the
// three promises as small glass chips.
function HeroProof({ hotels }) {
  const listed = hotels ?? []
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      {listed.length > 0 && (
        <Link to="/sncinn/hotels" className="group flex items-center gap-3">
          <span className="flex -space-x-2.5">
            {listed.slice(0, 4).map((h) => (
              <span key={h.slug} title={h.name}
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-dark text-[0.65rem] font-black text-white ${coverFor(h.slug)}`}>
                {h.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}
              </span>
            ))}
          </span>
          <span className="text-sm leading-tight text-white/75">
            <span className="block font-bold text-white group-hover:text-primary">{listed.length} hotel{listed.length === 1 ? '' : 's'} on SNCInn</span>
            {[...new Set(listed.map((h) => h.city).filter(Boolean))].slice(0, 3).join(' · ')}
          </span>
        </Link>
      )}
      <ul className="flex flex-wrap gap-2">
        {[[Banknote, 'USD + SSP'], [Clock3, 'Set up in a day'], [ShieldCheck, 'Private per hotel']].map(([Icon, t]) => (
          <li key={t} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 backdrop-blur">
            <Icon size={14} className="text-primary" aria-hidden="true" />{t}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Counts up from 0 to `to` once, shortly after the page opens.
function CountUp({ to, prefix = '', suffix = '', delay = 0.6 }) {
  const still = useReducedMotion()
  const [n, setN] = useState(still ? to : 0)
  useEffect(() => {
    if (still) return
    let frame
    const start = performance.now() + delay * 1000
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / 1200))
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, delay, still])
  return <>{prefix}{n}{suffix}</>
}

// What happens at a hotel in a few minutes, shown one after another on the preview.
const LIVE_EVENTS = [
  { icon: BellRing, tone: 'text-[#A8420B]', title: 'New request · Room 301', body: '“Two extra towels, please”' },
  { icon: Banknote, tone: 'text-emerald-700', title: 'Payment received · Room 202', body: '$120 by mobile money, receipt printed' },
  { icon: CalendarCheck, tone: 'text-[#2C4F7C]', title: 'New booking from the website', body: 'Deluxe room, 3 nights from Friday' },
  { icon: WifiOff, tone: 'text-dark', title: 'Internet down · still working', body: '4 changes saved, they sync when it returns' },
]

// A moving picture of the manager's dashboard for the hero (the real one is in the demo).
function DashboardPreview() {
  const still = useReducedMotion()
  const [event, setEvent] = useState(0)
  useEffect(() => {
    if (still) return
    const id = setInterval(() => setEvent((e) => (e + 1) % LIVE_EVENTS.length), 3800)
    return () => clearInterval(id)
  }, [still])
  const live = LIVE_EVENTS[event]

  return (
    <div className="relative mx-auto max-w-[620px] lg:[perspective:1600px]">
      <motion.div className="rounded-[1.375rem] border border-white/20 bg-white/10 p-3 shadow-[0_50px_100px_rgba(0,0,0,0.5)] backdrop-blur"
        initial={{ rotateY: -14, rotateX: 6 }} animate={{ rotateY: -6, rotateX: 2 }} whileHover={{ rotateY: 0, rotateX: 0 }}
        transition={{ type: 'spring', stiffness: 60, damping: 16 }} style={{ transformStyle: 'preserve-3d' }}>
        <div className="overflow-hidden rounded-2xl bg-[#F5F6F8] text-dark">
          <div className="flex items-center justify-between bg-dark px-4 py-3 text-white">
            <span className="flex items-center gap-2">
              <span className="rounded-md bg-white px-1.5 py-0.5"><img src="/images/sncinn-logo.png" alt="" className="h-4 w-auto" /></span>
              <span className="text-xs text-white/70">Nile Breeze Hotel</span>
            </span>
            <span className="flex items-center gap-1.5 text-xs text-white/70">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Live
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-4">
            {[['Occupancy', <CountUp key="o" to={67} suffix="%" />], ['In house', <CountUp key="i" to={10} />], ['Paid today', <CountUp key="p" to={450} prefix="$" />], ['Requests', <CountUp key="r" to={3} />]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-white p-3 shadow-sm">
                <p className="text-[0.65rem] font-semibold text-gray-500">{l}</p>
                <p className="font-heading text-lg font-black tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2.5 px-3 pb-3 sm:grid-cols-[1.3fr_1fr]">
            <div className="rounded-xl bg-white p-3 shadow-sm">
              <p className="mb-2 text-xs font-bold">Guests today</p>
              {[['Achol Garang', 'Room 202', 'Check in', 'bg-dark text-white'], ['Amira Osman', 'Room 205', 'Check out', 'bg-primary text-dark'], ['Sarah Johnson', 'Room 301', 'In house', 'bg-gray-100']].map(([n, r, a, c], i) => (
                <motion.div key={n} className="flex items-center gap-2 border-t border-gray-100 py-2 first:border-0"
                  initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 + i * 0.15 }}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E7EEF2] text-[0.6rem] font-bold">{n.split(' ').map((w) => w[0]).join('')}</span>
                  <span className="flex-1 text-xs"><span className="block font-semibold">{n}</span><span className="text-gray-500">{r}</span></span>
                  <span className={`rounded-md px-2 py-1 text-[0.6rem] font-bold ${c}`}>{a}</span>
                </motion.div>
              ))}
            </div>
            <div className="rounded-xl bg-white p-3 shadow-sm">
              <p className="mb-2 text-xs font-bold">Next 7 nights</p>
              <div className="flex h-24 items-end gap-1.5">
                {[67, 72, 60, 80, 87, 53, 47].map((v, i) => (
                  <motion.span key={i} className={`flex-1 origin-bottom rounded-t ${i === 0 ? 'bg-primary' : 'bg-dark'}`} style={{ height: `${v}%` }}
                    initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 1 + i * 0.08, duration: 0.6, ease: 'easeOut' }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* A new thing happening at the hotel every few seconds. */}
      <div className="absolute -bottom-8 -left-6 hidden w-72 sm:block" aria-live="off">
        <AnimatePresence mode="wait">
          <motion.div key={event} className="rounded-2xl bg-white p-4 text-dark shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
            initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.35, delay: event === 0 ? 1.4 : 0 }}>
            <p className={`flex items-center gap-2 text-xs font-bold ${live.tone}`}><live.icon size={14} aria-hidden="true" /> {live.title}</p>
            <p className="mt-1 text-sm">{live.body}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Exchange rate tag, floating gently at the top corner. */}
      <motion.div className="absolute -top-12 right-10 hidden rounded-2xl bg-primary px-4 py-2.5 text-dark shadow-[0_18px_40px_rgba(0,0,0,0.3)] sm:block"
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: [0, -6, 0] }}
        transition={{ opacity: { delay: 1.6 }, y: { delay: 1.6, duration: 4, repeat: Infinity, ease: 'easeInOut' } }}>
        <p className="text-[0.6rem] font-bold uppercase tracking-widest text-dark/70">Today's rate</p>
        <p className="font-heading text-sm font-black">$1 = 4,500 SSP</p>
      </motion.div>
    </div>
  )
}
