import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import SEO from '../components/ui/SEO'
import { pageSeo } from '../lib/seo-data'
import { motion } from 'framer-motion'
import { fadeUp, staggerContainer, staggerItem } from '../lib/animations'
import FaqAccordion from '../components/ui/FaqAccordion'
import AnimatedCheckmark from '../components/ui/AnimatedCheckmark'
import { sendLead } from '../lib/api'
import { loadDraft, saveDraft, clearDraft } from '../lib/form-draft'
import { whatsappUrl, PHONE_DISPLAY, PHONE_E164, EMAIL, officeHours as hours, officeStatus } from '../lib/site'
import { findOffer } from '../lib/catalog'
import { packages } from '../lib/packages-data'
import Img from '../components/ui/Img'
import CtaBand from '../components/ui/CtaBand'
import { PORTAL_OPEN } from '../lib/apply-auth'

// The "Client portal" card in the hero. Turned off for now: set to PORTAL_OPEN to bring it back.
const SHOW_HERO_PORTAL_CARD = false

const DRAFT_KEY = 'project_brief'

const EMPTY_BRIEF = { name: '', email: '', phone: '', company: '', service: '', budget: '', timeline: '', description: '', website: '' }

const schema = z.object({
  name:        z.string().min(2, 'Full name is required'),
  email:       z.string().email('Please enter a valid email'),
  phone:       z.string().optional(),
  company:     z.string().optional(),
  service:     z.string().min(1, 'Please select a service'),
  budget:      z.string().optional(),
  timeline:    z.string().optional(),
  description: z.string().min(20, 'Please describe your project (at least 20 characters)'),
  website:     z.string().optional(), // honeypot — real visitors leave this blank
})

const services = ['Website', 'Web Application', 'Mobile App', 'E-Learning Platform', 'Business System', 'UI/UX Design', 'Branding & Design', 'Flyers & Print', 'Branded Clothing', 'IT Consulting', 'Not Sure Yet']

// Photo behind the page title (a file in public/images).
const GS_HERO_IMAGE = '/images/web-mobile-apps.jpg'

const channels = [
  { icon: 'fas fa-phone',        title: 'Call us',  value: PHONE_DISPLAY,        note: 'Mon–Fri, 9AM–6PM (Juba)',             href: `tel:${PHONE_E164}` },
  { icon: 'fab fa-whatsapp',     title: 'WhatsApp', value: 'Chat with our team', note: 'Talk it through before you write',   href: whatsappUrl("Hi Sleek Nexus Creative! I'd like to talk about a project."), external: true },
  { icon: 'fas fa-envelope',     title: 'Email',    value: 'Write to us',        note: EMAIL,                                href: `mailto:${EMAIL}` },
  { icon: 'fas fa-video',        title: 'Meet online', value: 'Book a video call', note: 'Based in Juba, working with clients everywhere', href: whatsappUrl("Hi Sleek Nexus Creative! I'd like to book a video call about a project."), external: true },
]

const inputClass = (hasError) =>
  `w-full border rounded-xl px-4 py-2.5 text-[0.95rem] focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors ${hasError ? 'border-red-400' : 'border-gray-200'}`
const budgets   = ['Under $500', '$500 – $1,500', '$1,500 – $5,000', '$5,000 – $15,000', '$15,000+', 'Not sure yet']
const timelines = ['As soon as possible', '1 month', '2–3 months', '3–6 months', 'Flexible']

export default function GetStarted() {
  const [status, setStatus] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  // /get-started?need=Flyers (from the menu, the search box and the print page)
  // opens with that service chosen and named in the description.
  const [params] = useSearchParams()
  const offer = findOffer(params.get('need'))
  const offerName = offer?.name
  const fromOffer = (values) => ({
    service: offer.service || offer.group.service,
    description: values?.description && !/^Request: .*\n?$/.test(values.description) ? values.description : `Request: ${offer.name}\n`,
  })

  // Picks up where the visitor left off, if they started this form before.
  const [restored, setRestored] = useState(() => Boolean(loadDraft(DRAFT_KEY)))
  const { register, handleSubmit, reset, subscribe, getValues, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY_BRIEF, ...loadDraft(DRAFT_KEY), ...(offer ? fromOffer(loadDraft(DRAFT_KEY)) : {}) },
  })

  // Choosing another service while already on this page.
  useEffect(() => {
    if (!offerName) return
    const next = fromOffer(getValues())
    setValue('service', next.service)
    setValue('description', next.description)
    document.getElementById('project-form')?.scrollIntoView({ block: 'start' })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the chosen service changes
  }, [offerName])

  // Save as they type, so a dropped connection doesn't lose the brief.
  useEffect(() => subscribe({
    formState: { values: true },
    callback: ({ values }) => saveDraft(DRAFT_KEY, values),
  }), [subscribe])

  // Current chip selections, so the chosen chip shows as selected.
  const [office] = useState(() => officeStatus())

  const onSubmit = async (data) => {
    setStatus(null)
    try {
      await sendLead({
        type:     'get_started',
        name:     data.name,
        email:    data.email,
        phone:    data.phone,
        company:  data.company,
        service:  data.service,
        budget:   data.budget,
        timeline: data.timeline,
        message:  data.description,
        website:  data.website,
      })
      setStatus('success')
      clearDraft(DRAFT_KEY)
      reset(EMPTY_BRIEF)
    } catch (err) {
      setErrorMessage(err.message)
      setStatus('error')
    }
  }

  return (
    <>
      <SEO {...pageSeo['/get-started']} />

      {/* Header: static photo under a navy wash, same construction as Home */}
      <section className="relative overflow-hidden bg-dark pb-40 pt-14 text-white sm:pb-48 sm:pt-20">
        <Img
          src={GS_HERO_IMAGE}
          alt=""
          aria-hidden="true"
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-dark via-dark/80 to-dark/30" />
        <div className="container-page relative flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="hero-eyebrow">Free consultation, reply within 24 hours</p>
            <h1 className="display-heading mb-5">Let’s build <span className="highlight-block">something that works</span></h1>
            <p className="max-w-xl text-white/90 md:text-lg">
              Tell us about your project and we’ll come back with a free discovery call and a proposal made for you. No commitment.
            </p>
          </div>
          {/* The client portal, top right: apply online and follow the application. */}
          {SHOW_HERO_PORTAL_CARD && <Link to="/apply/login"
            className="group flex w-full max-w-sm flex-shrink-0 items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md transition-colors hover:border-primary hover:bg-white/15 sm:w-auto lg:mt-2">
            <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-primary text-lg text-[#13232D]">
              <i className="fas fa-user-lock" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold uppercase tracking-[0.16em] text-primary">Client portal</span>
              <span className="mt-0.5 block font-semibold leading-snug text-white">Apply online and follow your application</span>
            </span>
            <span className="flex-shrink-0 rounded-lg bg-white px-3.5 py-2 text-sm font-bold text-[#13232D] transition-colors group-hover:bg-primary">Log in</span>
          </Link>}
        </div>
      </section>

      {/* Ways to reach us, then the brief with office hours beside it. */}
      <section id="brief" className="relative z-10 -mt-28 scroll-mt-20 pb-14 sm:-mt-32 sm:pb-16">
        <div className="container-page">
                    {/* Ways to reach us — the same four channels, for anyone who'd rather talk first */}
          <motion.div
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8 sm:mb-10"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {channels.map(({ icon, title, value, note, href, external }) => (
              <motion.a
                key={title}
                variants={staggerItem}
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="card group p-4 sm:p-6 flex flex-col hover:-translate-y-1"
              >
                <div className="mb-4 sm:mb-5">
                  <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-dark flex items-center justify-center">
                    <i className={`${icon} text-accent`} />
                  </span>
                </div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted mb-1">{title}</p>
                <p className="font-heading font-bold text-sm sm:text-base text-dark break-words">{value}</p>
                <p className="text-muted text-sm mt-1 hidden sm:block">{note}</p>
              </motion.a>
            ))}
          </motion.div>

          <div className="grid lg:grid-cols-5 gap-8 lg:gap-10 items-start">

            {/* The brief — a plain form, nothing clever */}
            <motion.div id="project-form" className="lg:col-span-3 card p-6 sm:p-10 scroll-mt-24" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <h2 className="text-xl md:text-2xl font-extrabold uppercase font-heading text-dark mb-2">Tell us about your project</h2>
              <p className="text-muted mb-8">A few honest sentences are enough. We'll reply within 24 hours.</p>

              {offer && status !== 'success' && (
                <p className="-mt-3 mb-6 flex items-center gap-3 rounded-2xl bg-gray-100 px-4 py-3 text-dark">
                  <i className={`fas ${offer.group.icon} text-primary`} aria-hidden="true" />
                  <span>You picked <strong>{offer.name}</strong>. Tell us a little more and send it.</span>
                </p>
              )}
              {status === 'success' && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
                  role="status"
                  className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-4 sm:p-5 mb-6 text-[0.95rem] flex items-start gap-3"
                >
                  <AnimatedCheckmark className="w-8 h-8 text-green-600 flex-shrink-0" />
                  <div className="leading-relaxed">
                    <p className="font-bold text-green-900 text-base mb-1">Thank you, your project brief has been received.</p>
                    <p>
                      Our team will review your requirements and contact you within 24 hours (Monday to Friday) to arrange a free discovery call.
                      If your project is time-sensitive, <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-green-950">message us on WhatsApp</a>.
                    </p>
                  </div>
                </motion.div>
              )}
              {status === 'error' && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-[0.95rem] flex items-start gap-2">
                  <i className="fas fa-exclamation-circle mt-0.5" />
                  <span>
                    {errorMessage || 'Something went wrong. Please try again.'}{' '}
                    <a href={whatsappUrl("Hi Sleek Nexus Creative! I tried to submit a project brief but it didn't go through.")} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Message us on WhatsApp instead</a>.
                  </span>
                </div>
              )}
              {restored && status !== 'success' && (
                <p className="text-sm text-muted mb-6">
                  We kept what you started last time.{' '}
                  <button type="button" onClick={() => { clearDraft(DRAFT_KEY); reset(EMPTY_BRIEF); setRestored(false) }} className="text-dark font-semibold underline underline-offset-4">Start over</button>
                </p>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                {/* Honeypot — hidden from real visitors, bots tend to fill every field */}
                <input {...register('website')} type="text" tabIndex="-1" autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden" />

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="gs-name" className="block text-sm font-medium text-dark mb-1.5">Full name *</label>
                    <input id="gs-name" {...register('name')} aria-invalid={!!errors.name} placeholder="Your full name" className={inputClass(errors.name)} />
                    {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="gs-email" className="block text-sm font-medium text-dark mb-1.5">Email address *</label>
                    <input id="gs-email" {...register('email')} type="email" aria-invalid={!!errors.email} placeholder="your@email.com" className={inputClass(errors.email)} />
                    {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email.message}</p>}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="gs-phone" className="block text-sm font-medium text-dark mb-1.5">Phone / WhatsApp</label>
                    <input id="gs-phone" {...register('phone')} type="tel" placeholder="+211 xxx xxx xxx" className={inputClass(false)} />
                  </div>
                  <div>
                    <label htmlFor="gs-company" className="block text-sm font-medium text-dark mb-1.5">Organization</label>
                    <input id="gs-company" {...register('company')} placeholder="Your organization" className={inputClass(false)} />
                  </div>
                </div>

                <div>
                  <label htmlFor="gs-service" className="block text-sm font-medium text-dark mb-1.5">What do you need? *</label>
                  <select id="gs-service" {...register('service')} aria-invalid={!!errors.service} className={inputClass(errors.service)}>
                    <option value="">Select a service</option>
                    {services.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {errors.service && <p className="text-red-600 text-sm mt-1">{errors.service.message}</p>}
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="gs-budget" className="block text-sm font-medium text-dark mb-1.5">Budget</label>
                    <select id="gs-budget" {...register('budget')} className={inputClass(false)}>
                      <option value="">Select a range</option>
                      {budgets.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gs-timeline" className="block text-sm font-medium text-dark mb-1.5">Timeline</label>
                    <select id="gs-timeline" {...register('timeline')} className={inputClass(false)}>
                      <option value="">Select a timeline</option>
                      {timelines.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="gs-description" className="block text-sm font-medium text-dark mb-1.5">About the project *</label>
                  <textarea id="gs-description" {...register('description')} rows={5} aria-invalid={!!errors.description} placeholder="What problem should it solve, and who will use it?" className={inputClass(errors.description) + ' resize-none'} />
                  {errors.description && <p className="text-red-600 text-sm mt-1">{errors.description.message}</p>}
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center py-3 disabled:opacity-60">
                  {isSubmitting ? <><i className="fas fa-spinner fa-spin" /> Sending...</> : 'Send project brief'}
                </button>
                <p className="text-muted text-sm text-center">Your answers are saved on this device until you send them.</p>
              </form>
            </motion.div>

            {/* Side panel */}
            <motion.aside className="lg:col-span-2 space-y-5 lg:sticky lg:top-36" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.15 }}>
              {/* Live office status, worked out in Juba time */}
              <div className="card p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className="font-heading font-bold text-lg text-dark">Working hours</h3>
                  <span className={`inline-flex items-center gap-1.5 text-sm font-bold rounded-full px-2.5 py-1 ${office.open ? 'bg-primary/10 text-[#A8420B]' : 'bg-gray-100 text-muted'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${office.open ? 'bg-primary animate-pulse' : 'bg-gray-400'}`} />
                    {office.open ? 'Open now' : 'Closed now'}
                  </span>
                </div>
                <dl className="divide-y divide-gray-100">
                  {hours.map(([day, time], i) => (
                    <div key={day} className={`flex items-center justify-between gap-3 py-2.5 text-[0.95rem] ${office.row === i ? 'font-semibold' : ''}`}>
                      <dt className={office.row === i ? 'text-dark' : 'text-muted'}>{day}{office.row === i && <span className="text-[#A8420B]"> · today</span>}</dt>
                      <dd className={`whitespace-nowrap ${time === 'Closed' ? 'text-muted' : 'text-dark font-semibold'}`}>{time}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-muted text-sm mt-4 flex items-start gap-2">
                  <i className="fas fa-globe text-primary mt-0.5" />
                  Times are Juba time. Briefs sent outside these hours are read first thing next working day.
                </p>
              </div>

              {/* Packages at a glance — a sense of scope before writing */}
              <div className="card p-6">
                <h3 className="font-heading font-bold text-lg text-dark mb-1">Not sure of the scope?</h3>
                <p className="text-muted text-sm mb-4">Most projects fit one of three packages.</p>
                <ul className="space-y-2">
                  {packages.map(({ label, icon, timeline: weeks, bestFor, popular }) => (
                    <li key={label}>
                      <Link to="/services#all-packages" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 bg-gray-50 hover:bg-primary/5 transition-colors">
                        <span className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${popular ? 'bg-primary' : 'bg-dark'}`}>
                          <i className={`fas ${icon} text-sm ${popular ? 'text-white' : 'text-accent'}`} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-center gap-2 text-sm font-semibold text-dark">{label} <span className="text-muted font-normal">· {weeks}</span></span>
                          <span className="block text-sm text-muted">{bestFor}</span>
                        </span>
                       
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Questions go to Contact, not here */}
              <div className="relative overflow-hidden bg-noise bg-dark text-white rounded-3xl p-6">
                <p className="text-accent text-xs font-bold uppercase tracking-widest mb-2">Just a quick question?</p>
                <p className="text-white/70 text-sm leading-relaxed mb-5">Not ready for a brief yet? Ask us anything: pricing, timelines, or whether we're the right fit.</p>
                <Link to="/contact" className="inline-flex items-center gap-2 text-white font-semibold text-sm hover:text-accent transition-colors">
                  Send us a message
                </Link>
              </div>
            </motion.aside>
          </div>

          {/* Other ways in: a navy panel so it stands apart from the form,
              with each kind of partner as its own clickable tile. */}
          <div className="mt-12 sm:mt-16 rounded-3xl bg-dark px-6 py-7 sm:px-8 sm:py-8 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-8">
            <div className="lg:w-60 flex-shrink-0">
              <p className="font-heading text-xl font-black uppercase leading-tight text-white">Not here to hire us?</p>
              <p className="text-white/65 text-sm mt-1.5">There are other ways to work with SNC.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              {[
                { icon: 'fa-building',            label: 'Organizations & NGOs' },
                { icon: 'fa-hand-holding-dollar', label: 'Investors & funders' },
                { icon: 'fa-rocket',              label: 'Startups & innovators' },
                { icon: 'fa-graduation-cap',      label: 'Students & researchers' },
              ].map(({ icon, label }) => (
                <Link key={label} to="/innovation-hub"
                  className="group flex items-center gap-3 rounded-xl bg-white px-4 py-3.5 text-[0.95rem] font-bold text-dark transition-all duration-200 hover:-translate-y-0.5 hover:text-[#A8420B]">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                    <i className={`fas ${icon} text-sm`} />
                  </span>
                  <span className="flex-1 leading-tight">{label}</span>
                  <i className="fas fa-arrow-right text-xs text-dark/40 transition-transform group-hover:translate-x-1 group-hover:text-[#A8420B]" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      {/* Client portal: the same brief as a full online application, saved to an account. */}
      {PORTAL_OPEN && <section id="client-portal" className="scroll-mt-20 pb-14 sm:pb-16" aria-labelledby="portal-title">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-dark text-white">
            <div className="relative grid gap-10 p-7 sm:p-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:p-14">
              <div>
                <p className="hero-eyebrow">Client portal</p>
                <h2 id="portal-title" className="font-heading text-3xl font-black leading-tight sm:text-4xl">Prefer to apply online and follow every step?</h2>
                <p className="mt-4 max-w-xl text-white/80 md:text-lg">
                  Create a free account and send us a full application for your project. It saves as you go, and you can see where it stands at any time.
                </p>
                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {[
                    ['fa-floppy-disk', 'Saves as you go', 'Stop and come back any time.'],
                    ['fa-bell', 'Status by email', 'We email you when it moves to a new stage.'],
                    ['fa-message', 'Messages from the team', 'Read our replies in your portal.'],
                    ['fa-file-arrow-down', 'Download a PDF', 'Keep a copy of what you sent.'],
                    ['fa-trash-can', 'Your choice', 'Withdraw or delete an application if you change your mind.'],
                    ['fa-folder-open', 'All in one place', 'Every application under one account.'],
                  ].map(([icon, title, text]) => (
                    <li key={title} className="flex gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-dark"><i className={`fas ${icon} text-sm`} aria-hidden="true" /></span>
                      <span className="text-sm"><b className="block text-white">{title}</b><span className="text-white/70">{text}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-white p-6 text-dark shadow-2xl sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary"><i className="fas fa-user-lock text-lg" aria-hidden="true" /></span>
                <h3 className="mt-4 text-xl font-bold">Your SNC client portal</h3>
                <p className="mt-1 text-sm text-muted">Log in to continue an application, or create an account to start one.</p>
                <div className="mt-6 space-y-3">
                  <Link to="/apply/login" className="group flex w-full items-center justify-center gap-3 rounded-xl bg-dark px-5 py-3 font-semibold text-white transition-colors hover:bg-primary hover:text-dark">
                    Open client portal <i className="fas fa-arrow-right text-sm transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                  <Link to="/apply/register" className="btn-secondary w-full">Create a free account</Link>
                </div>
                <p className="mt-5 text-center text-xs text-muted">Open all year · no deadline · free to apply</p>
              </div>
            </div>
          </div>
        </div>
      </section>}
      {/* FAQ */}
      <section className="py-12 sm:py-16 bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-10">
            <p className="eyebrow">Before you reach out</p>
            <h2 className="section-title">Common questions</h2>
            <p className="section-subtitle">Answers to what people usually ask before starting a project with us.</p>
          </div>
          <FaqAccordion items={pageSeo['/get-started'].faq} />
        </div>
      </section>

      <CtaBand
        title="Still weighing it up?"
        desc="Browse our services and packages, or ask us anything first. No commitment either way."
        primary={{ to: '/services', label: "Explore services" }}
        secondary={{ to: '/contact', label: "Ask a question" }}
      />
    </>
  )
}
