import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import SEO from '../components/ui/SEO'
import { pageSeo } from '../lib/seo-data'
import { fadeUp, fadeLeft, fadeRight, staggerContainer, staggerItem } from '../lib/animations'
import PageHeader from '../components/ui/PageHeader'
import MagneticButton from '../components/ui/MagneticButton'
import WorkTile from '../components/ui/WorkTile'
import { liveProducts, brandWork, brandCategories } from '../lib/work-data'
import CtaBand from '../components/ui/CtaBand'

const ALL = 'All'

export default function Work() {
  const [filter, setFilter] = useState(ALL)
  const visible = filter === ALL ? brandWork : brandWork.filter((w) => w.category === filter)

  return (
    <>
      <SEO {...pageSeo['/work']} />

      <PageHeader
        tone="dark"
        label="Our work"
        title="Built, shipped, in use"
        desc="Platforms for hospitals and learners, and the logos, clothing and print we have designed along the way."
      />

      {/* Live products — one navy panel each, mirrored so the page alternates */}
      <section id="products" className="pattern-soft py-12 sm:py-16 bg-gray-50">
        <div className="container-page space-y-8 sm:space-y-10">
          <div className="text-center mb-2 sm:mb-4">
            <p className="eyebrow">Our own products</p>
            <h2 className="section-title">Platforms we built</h2>
            <p className="section-subtitle">Designed, built and run by our team.</p>
          </div>
          {liveProducts.map((p, i) => (
          <div key={p.id} id={p.id} className="scroll-mt-28 relative overflow-hidden bg-noise bg-dark text-white rounded-3xl p-6 sm:p-10 lg:p-14 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <motion.div className={i % 2 ? 'lg:order-2' : ''} variants={i % 2 ? fadeRight : fadeLeft} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <span className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3.5 py-1.5 mb-5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
                </span>
                <span className="text-white/80 text-sm font-bold">{p.sector} · {p.url ? 'Live product' : 'Our product'}</span>
              </span>
              <h3 className="section-title text-white mb-5">{p.title}</h3>
              <p className="text-white/70 leading-relaxed mb-8">{p.summary}</p>

              <div className="flex flex-wrap gap-x-6 gap-y-3 mb-8">
                {p.facts.map(({ icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-[0.95rem] text-white/70">
                    <i className={`fas ${icon} text-accent`} /> {label}
                  </div>
                ))}
              </div>

              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">What we delivered</p>
              <div className="flex flex-wrap gap-2 mb-8">
                {p.services.map((s) => (
                  <span key={s} className="text-xs font-semibold text-white/80 bg-white/10 rounded-full px-3 py-1">{s}</span>
                ))}
              </div>

              <MagneticButton>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2">
                    {p.cta}
                  </a>
                ) : (
                  <Link to="/get-started?need=School%20system" className="btn-primary">Ask for one like it</Link>
                )}
              </MagneticButton>
            </motion.div>

            {/* What the platform does */}
            <motion.div
              className={`space-y-4 ${i % 2 ? 'lg:order-1' : ''}`}
              variants={i % 2 ? fadeLeft : fadeRight} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.75, delay: 0.15 }}
            >
              {p.url ? (
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 bg-gray-900 rounded-xl px-4 py-3 transition-colors">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  <span className="ml-3 flex-1 bg-white/5 rounded-md px-3 py-1 text-white/50 text-sm flex items-center gap-1.5 truncate">
                    <i className="fas fa-lock text-[0.6rem]" /> {p.displayUrl}
                  </span>
                </a>
              ) : (
                <div className="flex items-center gap-2 bg-gray-900 rounded-xl px-4 py-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
                  <span className="ml-3 flex-1 bg-white/5 rounded-md px-3 py-1 text-white/50 text-sm flex items-center gap-1.5 truncate">
                    <i className="fas fa-clock text-[0.6rem]" /> {p.displayUrl}
                  </span>
                </div>
              )}
              {p.capabilities.map(({ icon, title, desc }) => (
                <div key={title} className="flex gap-4 bg-white/5 rounded-xl p-5 transition-colors duration-300">
                  <div className="w-11 h-11 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center flex-shrink-0">
                    <i className={`fas ${icon} text-accent`} />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-lg text-white mb-1">{title}</h4>
                    <p className="text-white/75 text-sm leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
          ))}
        </div>
      </section>

      {/* Brand & identity work */}
      <section id="design" className="scroll-mt-20 py-12 sm:py-16">
        <div className="container-page">
          <motion.div className="text-center mb-8 sm:mb-10" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
            <p className="eyebrow">Brand &amp; identity</p>
            <h2 className="section-title">Design work</h2>
            <p className="section-subtitle">Logos, clothing and print from our design team. Pick any piece to see it full size.</p>
          </motion.div>

          {/* Category filter */}
          <div className="flex flex-wrap justify-center gap-2 mb-10" role="group" aria-label="Filter work by category">
            {[ALL, ...brandCategories].map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                aria-pressed={filter === c}
                className={`text-sm font-semibold px-5 py-2.5 rounded-full border transition-all duration-200 ${
                  filter === c
                    ? 'bg-primary border-primary text-[#1B2F3B]'
                    : 'border-gray-300 text-dark hover:bg-gray-100'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Keyed on the filter so a new selection replays the staggered reveal */}
          <motion.div
            key={filter}
            className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {visible.map((item) => (
              <motion.div key={item.title} variants={staggerItem}><WorkTile item={item} showText /></motion.div>
            ))}
          </motion.div>

          <p className="text-base text-center text-muted mt-10">
            Want an identity like these?{' '}
            <Link to="/services/branding" className="font-semibold text-dark underline underline-offset-4 hover:text-[#A8420B]">See how our branding process works</Link>.
          </p>
        </div>
      </section>

      {/* Next steps — links onward rather than repeating other pages */}
      <section className="py-12 sm:py-16 bg-gray-50">
        <div className="container-page">
          <motion.div
            className="grid sm:grid-cols-3 gap-6"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {[
              { icon: 'fa-code',        title: 'Need a platform?',  desc: 'Websites, web apps, and mobile apps built for real-world conditions.', to: '/services', cta: 'Explore services' },
              { icon: 'fa-palette',     title: 'Need a brand?',     desc: 'Logo, identity system, and guidelines, with every source file yours to keep.', to: '/services/branding', cta: 'Branding & identity' },
              { icon: 'fa-paper-plane', title: 'Have a brief?',     desc: 'Tell us what you need and hear back from us within 24 hours.', to: '/get-started', cta: 'Start a project' },
            ].map(({ icon, title, desc, to, cta }) => (
              <motion.div key={title} variants={staggerItem} className="card p-6">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <i className={`fas ${icon} text-primary`} />
                </div>
                <h3 className="font-heading font-bold text-lg text-dark mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed mb-4">{desc}</p>
                <Link to={to} className="text-link">
                  {cta} <i className="fas fa-arrow-right" aria-hidden="true" />
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <CtaBand
        title="Have a project like these?"
        desc="Tell us what you're building and we'll come back within 24 hours with honest next steps."
        primary={{ to: '/get-started', label: "Start a project" }}
        secondary={{ to: '/contact', label: "Ask a question" }}
      />
    </>
  )
}
