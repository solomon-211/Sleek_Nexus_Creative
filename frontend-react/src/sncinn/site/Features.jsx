// Every service SNCInn offers, grouped the way a hotel works.
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import CtaBand from '../../components/ui/CtaBand'
import { fadeUp, staggerContainer, staggerItem } from '../../lib/animations'
import { FEATURE_GROUPS } from './data'

export default function Features() {
  return (
    <>
      <Helmet>
        <title>Features — SNCInn</title>
        <meta name="description" content="Everything SNCInn does for a hotel: bookings, check-in, USD and SSP billing, the guest QR portal, work orders, housekeeping, maintenance, reports and offline working." />
      </Helmet>

      <PageHeader
        tone="dark"
        label="Features"
        title="Everything a Hotel Needs, in One System"
        desc="From the moment a guest books to the moment they check out, and all the work in between."
        actions={
          <div className="flex flex-wrap gap-2">
            {FEATURE_GROUPS.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10">{g.title}</a>
            ))}
          </div>
        }
      />

      {FEATURE_GROUPS.map((g, i) => (
        <section key={g.id} id={g.id} className={`scroll-mt-24 py-16 sm:py-20 ${i % 2 ? 'bg-gray-100' : 'bg-white'}`}>
          <div className="container-page grid gap-10 lg:grid-cols-[1fr_2fr] lg:items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <p className="font-heading text-7xl font-black leading-none text-primary/15">0{i + 1}</p>
              <p className="eyebrow mt-2">{g.title}</p>
              <h2 className="section-title">{g.blurb}</h2>
            </motion.div>
            <motion.div className="grid gap-5 sm:grid-cols-3" variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}>
              {g.items.map(({ icon: Icon, title, desc }) => (
                <motion.div key={title} variants={staggerItem} className="card group p-6 transition-transform duration-300 hover:-translate-y-1">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-dark text-primary"><Icon size={21} aria-hidden="true" /></span>
                  <h3 className="mt-5 font-heading font-black uppercase text-dark">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>
      ))}

      <CtaBand
        label="See It Working"
        title="The Best Way to See It Is to Use It"
        desc="Open the demo hotel: check a guest in, take a payment in SSP, assign work and watch a guest request arrive."
        primary={{ to: '/sncinn/demo', label: 'Explore the Demo' }}
        secondary={{ to: '/sncinn/contact', label: 'Request Access' }}
      />
    </>
  )
}
