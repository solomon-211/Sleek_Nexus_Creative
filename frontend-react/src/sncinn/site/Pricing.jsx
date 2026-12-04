// Plans, what each includes, and a demo of each.
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import PageHeader from '../../components/ui/PageHeader'
import CtaBand from '../../components/ui/CtaBand'
import { Check, Play } from 'lucide-react'
import { PLANS } from '../lib/plans'
import PlanExplorer from './PlanExplorer'

const TIERS = ['small', 'medium', 'large']
const FAQ = [
  ['Is there a free trial?', 'Yes. Our first pilot hotel uses SNCInn free for one month, with every feature included. We set it up with you on site.'],
  ['Do my staff need new devices?', 'No. SNCInn runs in the browser on the phones, tablets and computers you already have.'],
  ['What happens when the internet goes down?', 'Reception keeps working. Bookings, check-ins and payments are saved on the device and sent automatically when the connection returns.'],
  ['Can guests pay in SSP?', 'Yes. Every payment can be in USD or SSP, and each one keeps the exchange rate of the day it was paid.'],
  ['Can I change plans later?', 'Yes. Move up or down as your hotel grows: talk to us and we switch it over.'],
]

export default function Pricing() {
  return (
    <>
      <Helmet>
        <title>Pricing — SNCInn</title>
        <meta name="description" content="SNCInn plans for hotels of every size: Small $49/month, Medium $99/month, Large custom. One month free for our first pilot hotel." />
      </Helmet>

      <PageHeader
        tone="dark"
        label="Pricing"
        title="Simple, Transparent Pricing"
        desc="Every plan includes the full front desk. Pick the size of your hotel, and try any plan in the demo first."
      />

      <section className="pattern  py-16 sm:py-24">
        <div className="container-page grid gap-6 lg:grid-cols-3">
          {TIERS.map((k) => {
            const p = PLANS[k]
            return (
              <div key={k} className={`card relative flex flex-col p-8 ${p.popular ? 'ring-2 ring-primary shadow-[0_0_0_4px_rgba(254,127,45,0.15)]' : ''}`}>
                {p.popular && <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-4 py-1.5 text-[0.7rem] font-black uppercase tracking-wider text-dark">Most popular</span>}
                <h2 className="font-heading text-2xl font-black text-dark">{p.name}</h2>
                <p className="text-gray-500">{p.subtitle}</p>
                <p className="mt-5 font-heading text-5xl font-black text-dark">{p.price}<span className="text-base font-semibold text-gray-500">{p.period}</span></p>
                <ul className="mt-7 flex-1 space-y-3 border-t border-gray-100 pt-7">
                  {p.sells.map((f) => <li key={f} className="flex items-start gap-2.5 text-gray-700"><Check size={18} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden="true" />{f}</li>)}
                </ul>
                <Link to="/sncinn/contact" className={`mt-8 w-full ${p.popular ? 'btn-primary' : 'btn-secondary'}`}>
                  {k === 'large' ? 'Contact Us' : 'Get Started'}
                </Link>
                <Link to={`/sncinn/demo?plan=${k}`} className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-dark hover:bg-gray-50">
                  <Play size={13} fill="currentColor" className="text-primary" aria-hidden="true" /> Try the {p.name} demo
                </Link>
              </div>
            )
          })}
        </div>

        <div className="container-page mt-20">
          <div className="mb-10 text-center">
            <p className="eyebrow">Explore the Plans</p>
            <h2 className="section-title">See Exactly What Each Plan Gives You</h2>
            <p className="section-subtitle">Pick a plan to see every feature, what it does for your hotel, and what the next plan adds.</p>
          </div>
          <PlanExplorer />
        </div>

        <div className="mx-auto mt-16 max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="section-title text-center">Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="card group px-6 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-dark">
                  {q}<span className="text-xl text-primary transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 text-gray-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <CtaBand
        label="Free Pilot Available"
        title="Start With a Free Month"
        desc="Our first pilot hotel gets every feature free for one month. We visit, set up, and train your team."
        primary={{ to: '/sncinn/contact', label: 'Request Access' }}
        secondary={{ to: '/sncinn/demo', label: 'Explore the Demo' }}
      />
    </>
  )
}
