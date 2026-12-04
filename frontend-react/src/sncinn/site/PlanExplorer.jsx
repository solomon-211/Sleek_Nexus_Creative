// Explore a plan in depth: pick Small, Medium or Large and see every feature,
// grouped the way a hotel works, with what it does and whether this plan has
// it (and, if not, which plan adds it). Features new at this tier are marked.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check, Lock, Play, Sparkles, CalendarRange, LogIn, Users, Receipt, Banknote, QrCode, BellRing, Building2,
  ClipboardList, Wrench, BarChart3, History, ShieldCheck, WifiOff, Download, Briefcase, LineChart, Headphones, GraduationCap, Plug, Hotel,
} from 'lucide-react'
import { PLANS } from '../lib/plans'

const TIERS = ['small', 'medium', 'large']
const RANK = { small: 0, medium: 1, large: 2 }

// Every feature and the first plan that includes it. Keep in step with
// lib/plans.js (which switches the features on in the app).
const GROUPS = [
  {
    title: 'Front desk',
    items: [
      { icon: CalendarRange, title: 'Bookings & room calendar', from: 'small', desc: 'Walk-in, phone and online bookings on one live calendar. The system itself refuses a double-booking.' },
      { icon: LogIn, title: 'Check-in & check-out', from: 'small', desc: 'Record the guest\'s ID with a photo, assign the room and check them in in under three minutes.' },
      { icon: Users, title: 'Guest records', from: 'small', desc: 'Every guest and every stay, searchable by name, phone or ID number.' },
      { icon: WifiOff, title: 'Works offline', from: 'small', desc: 'Reception keeps working through power cuts and outages; everything syncs when the connection returns.' },
    ],
  },
  {
    title: 'Billing & payments',
    items: [
      { icon: Receipt, title: 'Bills & receipts', from: 'small', desc: 'Room nights and extras on one bill, with discounts, a running balance and printable receipts.' },
      { icon: Banknote, title: 'USD + SSP payments', from: 'small', desc: 'Cash, mobile money, bank transfer or card, in either currency, each kept at the rate of its day.' },
      { icon: Download, title: 'PDF & Excel exports', from: 'medium', desc: 'Export bookings, guests and payments to Excel, and print reports or save them as PDF for your accountant.' },
      { icon: Briefcase, title: 'Corporate & NGO invoicing', from: 'large', desc: 'Bill a company or NGO instead of the guest, with their name on the invoice for their finance team.' },
    ],
  },
  {
    title: 'Guest experience',
    items: [
      { icon: QrCode, title: 'In-room QR portal', from: 'small', desc: 'Guests scan a code in the room to see their stay and bill and to ask for anything. No app to install.' },
      { icon: BellRing, title: 'Live guest requests', from: 'small', desc: 'Requests pop up on staff screens instantly and are flagged if nobody answers within 15 minutes.' },
      { icon: Building2, title: 'Listing on the SNCInn website', from: 'small', desc: 'Your hotel\'s page with rooms and rates; booking requests land straight on your calendar.' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { icon: Sparkles, title: 'Housekeeping workflows', from: 'medium', desc: 'Check-outs add rooms to the cleaning list; finishing a clean puts the room back on sale.' },
      { icon: ClipboardList, title: 'Work orders for staff', from: 'medium', desc: 'The manager assigns a task to a person, for a room or any place, with a priority and deadline.' },
      { icon: Wrench, title: 'Maintenance logs', from: 'medium', desc: 'Report problems, track repairs and their cost, and get reminders for routine servicing.' },
    ],
  },
  {
    title: 'Management',
    items: [
      { icon: BarChart3, title: 'Manager dashboard', from: 'small', desc: 'Today\'s arrivals and departures, occupancy, money in and the next seven nights at a glance.' },
      { icon: ShieldCheck, title: 'Manager account + tenant portal', from: 'small', desc: 'One sign-in runs the whole hotel. Tenants need no account: they scan the QR code in their room.' },
      { icon: Users, title: 'Staff accounts', from: 'medium', desc: 'Your team gets their own sign-in. The manager hands out work, and each person sees only their own jobs.' },
      { icon: ShieldCheck, title: 'Full role-based access', from: 'large', desc: 'Owner, manager, reception, housekeeping and maintenance, each seeing only what they need.' },
      { icon: Users, title: 'Staff activity reports', from: 'medium', desc: 'See who did what, how much, and when, across your whole team.' },
      { icon: History, title: 'Audit trail', from: 'medium', desc: 'Every booking, rate, payment and staff change recorded with who made it, to stop mistakes and fraud.' },
      { icon: LineChart, title: 'Advanced analytics', from: 'large', desc: 'Average daily rate, revenue per available room and where your bookings come from.' },
      { icon: Hotel, title: 'Multi-property view', from: 'large', desc: 'Run several hotels from one account and switch between them in a tap.' },
    ],
  },
  {
    title: 'Support & setup',
    items: [
      { icon: Headphones, title: 'Email support', from: 'small', desc: 'Help from the SNCInn team by email whenever you need it.' },
      { icon: Headphones, title: 'Priority support', from: 'medium', desc: 'Your questions go to the front of the queue.' },
      { icon: GraduationCap, title: 'Dedicated onboarding', from: 'large', desc: 'A dedicated person from our team sets up every property and trains each team.' },
      { icon: Plug, title: 'SLA & custom integrations', from: 'large', desc: 'Agreed response times, and SNCInn connected to other systems you already use.' },
    ],
  },
]

const ABOUT = {
  small: { bestFor: 'Guest houses and small hotels run by a small team, where reception does most of the work.', rooms: 'Up to 15 rooms', support: 'Email support' },
  medium: { bestFor: 'Busy hotels with separate housekeeping and maintenance staff who need a manager handing out the work.', rooms: 'Up to 50 rooms', support: 'Priority support' },
  large: { bestFor: 'Large hotels, groups with several properties, and hotels billing companies and NGOs.', rooms: 'Unlimited rooms', support: 'Dedicated onboarding & SLA' },
}

const ALL = GROUPS.flatMap((g) => g.items)

export default function PlanExplorer() {
  const [tier, setTier] = useState('medium')
  const [onlyNew, setOnlyNew] = useState(false)
  const p = PLANS[tier]
  const has = (f) => RANK[f.from] <= RANK[tier]
  const isNew = (f) => f.from === tier && tier !== 'small'
  const included = ALL.filter(has).length

  return (
    <div>
      {/* Plan picker */}
      <div className="grid grid-cols-3 gap-3" role="tablist" aria-label="Choose a plan to explore">
        {TIERS.map((k) => {
          const on = tier === k
          return (
            <button key={k} type="button" role="tab" aria-selected={on} onClick={() => { setTier(k); if (k === 'small') setOnlyNew(false) }}
              className={`rounded-2xl border-2 px-3 py-4 text-center transition-all sm:px-5 ${on ? 'border-dark bg-dark text-white shadow-[0_12px_30px_rgba(35,61,77,0.3)]' : 'border-gray-200 bg-white text-dark hover:border-gray-300'}`}>
              <span className="block font-heading text-lg font-black uppercase sm:text-xl">{PLANS[k].name}</span>
              <span className={`mt-0.5 block text-sm ${on ? 'text-white/70' : 'text-muted'}`}>{PLANS[k].price}{PLANS[k].period}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[20rem_1fr]">
        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <AnimatePresence mode="wait">
            <motion.div key={tier} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
              className="overflow-hidden rounded-[1.375rem] bg-dark text-white shadow-[0_20px_50px_rgba(35,61,77,0.3)]">
              <div className="p-7">
                <p className="text-xs font-bold uppercase tracking-widest text-primary">{p.popular ? 'Most popular' : 'Plan'}</p>
                <p className="mt-2 font-heading text-3xl font-black uppercase">{p.name}</p>
                <p className="mt-1 font-heading text-4xl font-black">{p.price}<span className="text-base font-semibold text-white/60">{p.period}</span></p>
                <p className="mt-4 text-sm leading-relaxed text-white/75">{ABOUT[tier].bestFor}</p>
                <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-white/60">Rooms</dt><dd className="font-semibold">{ABOUT[tier].rooms}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-white/60">Support</dt><dd className="text-right font-semibold">{ABOUT[tier].support}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-white/60">Features</dt><dd className="font-semibold">{included} of {ALL.length}</dd></div>
                </dl>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="presentation">
                  <motion.div className="h-full rounded-full bg-primary" initial={false} animate={{ width: `${(included / ALL.length) * 100}%` }} transition={{ duration: 0.5 }} />
                </div>
              </div>
              <div className="grid gap-2 bg-white/[0.04] p-5">
                <Link to="/sncinn/contact" className="btn-primary w-full">{tier === 'large' ? 'Contact Us' : 'Get Started'}</Link>
                <Link to={`/sncinn/demo?plan=${tier}`} className="flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white hover:bg-white/10">
                  <Play size={13} fill="currentColor" className="text-primary" aria-hidden="true" /> Try {p.name} in the demo
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </aside>

        {/* Features */}
        <div>
          {tier !== 'small' && (
            <label className="mb-6 inline-flex cursor-pointer items-center gap-3 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-dark">
              <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} className="h-4 w-4 rounded text-primary focus:ring-primary" />
              Only show what {p.name} adds over {tier === 'medium' ? 'Small' : 'Medium'}
            </label>
          )}
          <div className="space-y-8">
            {GROUPS.map((g) => {
              const items = g.items.filter((f) => !onlyNew || isNew(f))
              if (!items.length) return null
              return (
                <section key={g.title}>
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h3 className="font-heading text-lg font-black uppercase text-dark">{g.title}</h3>
                    <span className="text-xs font-semibold text-muted">{g.items.filter(has).length} of {g.items.length} included</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {items.map((f) => {
                      const Icon = f.icon
                      const on = has(f)
                      return (
                        <motion.div key={f.title} layout transition={{ duration: 0.25 }}
                          className={`relative flex gap-4 rounded-2xl border p-5 transition-colors ${on ? 'border-gray-200 bg-white' : 'border-dashed border-gray-300 bg-gray-50/70'} ${isNew(f) ? 'ring-2 ring-primary/50' : ''}`}>
                          <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${on ? 'bg-dark text-primary' : 'bg-gray-200 text-gray-400'}`}><Icon size={20} aria-hidden="true" /></span>
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-dark">
                              <span className={on ? '' : 'text-gray-500'}>{f.title}</span>
                              {isNew(f) && <span className="rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-black uppercase tracking-wider text-dark">New in {p.name}</span>}
                            </p>
                            <p className={`mt-1 text-sm leading-relaxed ${on ? 'text-muted' : 'text-gray-400'}`}>{f.desc}</p>
                            <p className={`mt-2.5 flex items-center gap-1.5 text-xs font-bold ${on ? 'text-emerald-700' : 'text-gray-500'}`}>
                              {on ? <><Check size={14} aria-hidden="true" /> Included</> : <><Lock size={13} aria-hidden="true" /> Added in {PLANS[f.from].name}</>}
                            </p>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
