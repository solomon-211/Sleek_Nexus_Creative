// SNCInn contact page, laid out like the Sleek Nexus Creative contact page:
// a "Request Access" form, contact information, WhatsApp, FAQs and a CTA.
// Requests reach the team through the same backend as the SNC contact form.
import { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import CtaBand from '../../components/ui/CtaBand'
import FaqAccordion from '../../components/ui/FaqAccordion'
import AnimatedCheckmark from '../../components/ui/AnimatedCheckmark'
import { fadeUp } from '../../lib/animations'
import { sendLead } from '../../lib/api'
import { SNCINN_EMAIL, SNCINN_PHONE, SNCINN_TEL, SNCINN_WHATSAPP } from './contact-info'

const TOPICS = {
  access: 'Request access for my hotel',
  demo: 'A guided demo for my team',
  question: 'A general question',
}

const FAQ = [
  { q: 'How do we get started?', a: 'Request access with the form. We call you within 24 hours, visit your hotel, set up your rooms, rates and staff with you, and train your team on site.' },
  { q: 'Is there a free trial?', a: 'Yes. Our first pilot hotel uses SNCInn free for one month, with every feature included.' },
  { q: 'Do my staff need new devices?', a: 'No. SNCInn runs in the browser on the phones, tablets and computers you already have.' },
  { q: 'What happens when the internet goes down?', a: 'Reception keeps working. Bookings, check-ins and payments are saved on the device and sent automatically when the connection returns.' },
  { q: 'Can I see it before I decide?', a: 'Yes. Explore the demo hotel any time with no sign-up, or ask for a guided demo for your team.' },
]

const field = 'w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30'

export default function Contact() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [sent, setSent] = useState(false)
  const [topic, setTopic] = useState('access')

  async function submit(e) {
    e.preventDefault()
    const formEl = e.currentTarget
    const f = new FormData(formEl)
    setBusy(true); setError(null)
    try {
      await sendLead({
        type: 'get_started',
        name: String(f.get('name')).trim(),
        email: String(f.get('email')).trim(),
        phone: String(f.get('phone') ?? '').trim(),
        company: String(f.get('hotel')).trim(),
        service: `SNCInn: ${TOPICS[topic]}`,
        message: `SNCInn — ${TOPICS[topic]}.\nHotel: ${f.get('hotel')}\nCity: ${f.get('city')}\nRooms: ${f.get('rooms') || '—'}\n\n${f.get('message') || ''}`.trim(),
        website: String(f.get('website') ?? ''),
      })
      setSent(true)
      formEl.reset()
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Helmet>
        <title>Contact — SNCInn</title>
        <meta name="description" content="Request access to SNCInn for your hotel, ask for a guided demo, or ask the team a question. We reply within 24 hours." />
      </Helmet>

      <PageHeader
        tone="dark"
        label="We'd love to hear from you"
        title="Let's Get Your Hotel Started."
        desc="Request access to SNCInn, ask for a guided demo for your team, or ask us anything. We visit your hotel, set everything up, and train your staff."
      />

      <section className="py-16 sm:py-24">
        <div className="container-page">
          <div className="grid gap-8 lg:grid-cols-5 lg:gap-12">

            {/* Form */}
            <motion.div className="card p-5 sm:p-8 lg:col-span-3" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <h2 className="mb-2 font-heading text-2xl font-black uppercase text-dark md:text-3xl">Request Access</h2>
              <p className="mb-6 text-sm text-muted">Tell us about your hotel and we will get back to you within 24 hours.</p>

              {sent && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} role="status"
                  className="mb-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 sm:p-5">
                  <AnimatedCheckmark className="h-8 w-8 flex-shrink-0 text-green-600" />
                  <div className="leading-relaxed">
                    <p className="mb-1 text-base font-bold text-green-900">Thank you, your request has been received.</p>
                    <p>Our team will call or email you within 24 hours. If it is urgent, <a href={SNCINN_WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">message us on WhatsApp</a>.</p>
                  </div>
                </motion.div>
              )}
              {error && (
                <div role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <i className="fas fa-exclamation-circle mt-0.5" />
                  <span>{error} <a href={SNCINN_WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Message us on WhatsApp instead</a>.</span>
                </div>
              )}

              <form onSubmit={submit} className="space-y-5">
                <input name="website" type="text" tabIndex="-1" autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden" />
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-dark">I would like</span>
                  <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="What you would like">
                    {Object.entries(TOPICS).map(([k, label]) => (
                      <button key={k} type="button" role="radio" aria-checked={topic === k} onClick={() => setTopic(k)}
                        className={`rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold transition-colors ${topic === k ? 'border-primary bg-primary/10 text-dark' : 'border-gray-200 text-muted hover:border-gray-300'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Labeled id="sn-name" label="Full Name *"><input id="sn-name" name="name" required minLength={2} autoComplete="name" className={field} placeholder="Your full name" /></Labeled>
                  <Labeled id="sn-email" label="Email Address *"><input id="sn-email" name="email" type="email" required autoComplete="email" className={field} placeholder="your@email.com" /></Labeled>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Labeled id="sn-phone" label="Phone or WhatsApp"><input id="sn-phone" name="phone" type="tel" autoComplete="tel" className={field} placeholder="+211 xxx xxx xxx" /></Labeled>
                  <Labeled id="sn-hotel" label="Hotel Name *"><input id="sn-hotel" name="hotel" required className={field} placeholder="Your hotel" /></Labeled>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Labeled id="sn-city" label="City *"><input id="sn-city" name="city" required className={field} placeholder="Juba" /></Labeled>
                  <Labeled id="sn-rooms" label="Number of Rooms"><input id="sn-rooms" name="rooms" type="number" min="1" className={field} placeholder="e.g. 20" /></Labeled>
                </div>
                <Labeled id="sn-message" label="Tell Us About Your Hotel">
                  <textarea id="sn-message" name="message" rows={5} className={`${field} resize-none`} placeholder="Your current challenges, when you would like to start…" />
                </Labeled>
                <button type="submit" disabled={busy} className="btn-primary w-full justify-center py-3 disabled:opacity-60">
                  {busy ? <><i className="fas fa-spinner fa-spin" /> Sending...</> : <><i className="fas fa-paper-plane" /> {topic === 'question' ? 'Send Message' : 'Request Access'}</>}
                </button>
              </form>
            </motion.div>

            {/* Info */}
            <motion.div className="space-y-6 lg:col-span-2" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
              <div>
                <h2 className="mb-2 font-heading text-2xl font-black uppercase text-dark md:text-3xl">Contact Information</h2>
                <p className="mb-6 text-sm text-muted">Reach the SNCInn team through any of these channels.</p>
                <div className="space-y-4">
                  {[
                    { icon: 'fa-map-marker-alt', title: 'Location', lines: ['Based in Juba, South Sudan', 'Serving hotels from Juba to Malakal'] },
                    { icon: 'fa-phone', title: 'Phone', lines: [SNCINN_PHONE, 'Mon–Fri, 9AM–6PM'], href: SNCINN_TEL },
                    { icon: 'fa-envelope', title: 'Email', lines: [SNCINN_EMAIL], href: `mailto:${SNCINN_EMAIL}` },
                    { icon: 'fa-clock', title: 'Business Hours', lines: ['Mon – Fri: 9AM – 6PM', 'Saturday: 10AM – 4PM', 'Sunday: Closed'] },
                  ].map(({ icon, title, lines, href }) => (
                    <div key={title} className="flex gap-4">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10"><i className={`fas ${icon} text-sm text-primary`} /></div>
                      <div>
                        <p className="text-sm font-semibold text-dark">{title}</p>
                        {lines.map((l, i) => (href && i === 0
                          ? <a key={l} href={href} className="block text-sm text-muted hover:text-primary">{l}</a>
                          : <p key={l} className="text-sm text-muted">{l}</p>))}
                      </div>
                    </div>
                  ))}
                </div>

                <a href={SNCINN_WHATSAPP} target="_blank" rel="noopener noreferrer"
                  className="group mt-6 flex items-center gap-3 rounded-xl bg-dark p-4 text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(35,61,77,0.35)]">
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary"><i className="fab fa-whatsapp text-lg text-white" /></span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">Chat on WhatsApp</span>
                    <span className="block text-xs text-white/60">Message the SNCInn team directly, no form needed</span>
                  </span>
                </a>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-primary/15 bg-primary/5 p-4">
                {[{ icon: 'fa-rocket', label: '24hr Reply' }, { icon: 'fa-gift', label: 'Free Pilot' }, { icon: 'fa-handshake', label: 'On-site Setup' }].map(({ icon, label }) => (
                  <div key={label} className="flex flex-1 flex-col items-center text-center">
                    <i className={`fas ${icon} mb-1 text-lg text-primary`} />
                    <p className="text-xs font-semibold leading-tight text-dark">{label}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="pattern  py-12 sm:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="section-title">Frequently Asked Questions</h2>
            <p className="section-subtitle">Common questions from hotels about getting started with SNCInn.</p>
          </div>
          <FaqAccordion items={FAQ} />
        </div>
      </section>

      <CtaBand
        title="See SNCInn Before You Decide"
        desc="Open the demo hotel: check a guest in, take a payment in SSP, assign work and watch a guest request arrive."
        primary={{ to: '/sncinn/demo', label: 'Explore the Demo' }}
        secondary={{ to: '/sncinn/pricing', label: 'View Pricing' }}
      />
    </>
  )
}

function Labeled({ id, label, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-dark">{label}</label>
      {children}
    </div>
  )
}
