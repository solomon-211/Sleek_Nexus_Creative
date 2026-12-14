import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import SEO from '../../components/ui/SEO'
import { pageSeo } from '../../lib/seo-data'
import { fadeUp } from '../../lib/animations'
import FaqAccordion from '../../components/ui/FaqAccordion'
import BrandWall from '../../components/ui/BrandWall'
import Img from '../../components/ui/Img'
import { brandWork as brandGallery } from '../../lib/work-data'
import CtaBand from '../../components/ui/CtaBand'

const offers = [
  { title: 'Logo design & visual identity', desc: 'Memorable marks that represent your organization at a glance.' },
  { title: 'Brand strategy & positioning', desc: 'Define your voice, audience, and competitive edge.' },
  { title: 'Brand style guides', desc: 'A single source of truth for how your brand looks and sounds.' },
  { title: 'Business cards & stationery', desc: 'Print materials that leave a lasting first impression.' },
  { title: 'Social media branding kits', desc: 'Consistent visuals across every platform and post.' },
  { title: 'Presentation templates', desc: 'Professional slide decks aligned with your brand identity.' },
  { title: 'Packaging design', desc: 'Product packaging that stands out on shelves and online.' },
  { title: 'Rebrand & refresh projects', desc: 'Modernize your existing brand without losing its essence.' },
  { title: 'Company profiles & reports', desc: 'Who you are and what you have done, laid out to be read.' },
  { title: 'Adverts & campaigns', desc: 'One idea carried across social media, posters and banners.' },
  { title: 'Event branding', desc: 'Backdrops, banners, name tags and programs that match.' },
  { title: 'Signs & billboards', desc: 'Shop fronts, office signs and billboards people recognize.' },
  { title: 'Logo animation & motion', desc: 'Short moving pieces for video, social media and screens.' },
  { title: 'Illustrations & infographics', desc: 'Drawings and charts that make an idea easy to see.' },
]

const deliverables = [
  { icon: 'fa-paint-brush', title: 'Logo suite', desc: 'Primary, secondary, and monochrome logo variants in every format you need: SVG, PNG, PDF.' },
  { icon: 'fa-palette', title: 'Color system', desc: 'Primary and secondary palettes with hex codes, CMYK, and usage guidelines.' },
  { icon: 'fa-font', title: 'Typography', desc: 'Heading and body font pairings with sizing scales and web-safe alternatives.' },
  { icon: 'fa-book', title: 'Brand guide', desc: 'A comprehensive PDF guide your entire team can follow consistently.' },
]

const process = [
  { n: '01', icon: 'fa-comments',        title: 'Discovery',           desc: 'We learn your story, audience, and goals before designing anything.' },
  { n: '02', icon: 'fa-magnifying-glass', title: 'Research & strategy', desc: 'Competitive analysis and positioning that shapes every design decision.' },
  { n: '03', icon: 'fa-pencil-ruler',    title: 'Concept & design',     desc: 'Logo exploration and visual direction based on your discovery session.' },
  { n: '04', icon: 'fa-sliders',   title: 'Refinement',           desc: "Focused revision rounds on your chosen direction until it's exactly right." },
  { n: '05', icon: 'fa-box-open',        title: 'Delivery',             desc: 'Full logo suite, brand guide, and every source file, all yours to keep.' },
  { n: '06', icon: 'fa-headset',         title: 'Ongoing support',      desc: 'Extended assets and brand consistency support as your organization grows.' },
]

const directions = [
  {
    key: 'bold',
    icon: 'fa-bolt',
    title: 'Bold & modern',
    swatches: ['#000000', '#FE7F2D'],
    blurb: 'High-contrast, confident, and unapologetic. Right for brands that want to stand out immediately and lead with energy.',
  },
  {
    key: 'trusted',
    icon: 'fa-shield-halved',
    title: 'Trusted & professional',
    swatches: ['#233D4D', '#EAECF0'],
    blurb: 'Clean, structured, and credible. Right for institutions, financial services, and organizations where trust comes first.',
  },
  {
    key: 'warm',
    icon: 'fa-sun',
    title: 'Warm & approachable',
    swatches: ['#FE7F2D', '#FFFFFF'],
    blurb: 'Friendly, human, and welcoming. Right for education, community, and healthcare brands that need to feel accessible.',
  },
]

export default function Branding() {
  const [selectedDirection, setSelectedDirection] = useState(null)

  return (
    <>
      <SEO {...pageSeo['/services/branding']} />
      <PageHeader
        label="Services"
        title="Branding & identity"
        desc="Build a brand that commands respect, communicates your values, and is instantly recognizable across every touchpoint."
      />

      {/* INTRO SECTION */}
      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <motion.div className="lg:h-full"
              variants={fadeUp} initial="hidden" whileInView="show"
              viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Img
                src="/images/rise-leadership-academy.png"
                alt="Rise Leadership Academy Logo"
                className="h-[22rem] w-full rounded-3xl bg-dark object-contain p-8 sm:h-[26.25rem] lg:h-full lg:p-12"
                loading="lazy"
              />
            </motion.div>
            <motion.div
              variants={fadeUp} initial="hidden" whileInView="show"
              viewport={{ once: true }} transition={{ duration: 0.5 }}
            >
              <p className="eyebrow">Visual identity</p>
              <h2 className="section-title">Your brand is more than your logo</h2>
              <p className="text-muted leading-relaxed mb-4">
                A strong brand builds trust before you even speak. We craft visual identities that reflect your
                organization's mission, values, and audience, designed to work across digital and print.
              </p>
              <p className="text-muted leading-relaxed mb-6">
                Every branding project starts with a deep discovery session so we understand your story before
                we design a single pixel.
              </p>
              <h3 className="font-semibold text-dark mb-3">What we offer:</h3>
              <ul className="grid sm:grid-cols-2 gap-4 mb-6">
                {offers.map(({ title, desc }) => (
                  <li key={title} className="flex gap-3">
                    <i className="fas fa-check text-primary text-xs mt-1 shrink-0" />
                    <div>
                      <p className="font-semibold text-dark">{title}</p>
                      <p className="text-sm text-muted mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Link to="/contact" className="btn-primary">Start your brand project</Link>
                <Link to="/services/print" className="btn-secondary">See print and clothing</Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* BRAND WORK GALLERY — moves on its own; click a card for the full image */}
      <section className="pattern-soft py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Our work</p>
            <h2 className="section-title">Brand showcase</h2>
            <p className="section-subtitle">
              Real branding work delivered for real organizations, from full corporate identities
              to campaign materials and merchandise.
            </p>
          </div>
        </div>
        <BrandWall items={brandGallery} />
      </section>

      {/* PROCESS */}
      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">How we work</p>
            <h2 className="section-title">Our branding process</h2>
            <p className="section-subtitle">A structured process that turns your story into a brand people recognize and trust.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {process.map(({ n, icon, title, desc }, i) => (
              <motion.div key={title} className="card p-6" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl font-black font-heading text-primary/60" aria-hidden="true">{n}</span>
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <i className={`fas ${icon} text-primary text-sm`} />
                  </div>
                </div>
                <h3 className="font-heading font-bold text-lg text-dark mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* DELIVERABLES */}
      <section className="py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">What you get</p>
            <h2 className="section-title">Brand deliverables</h2>
            <p className="section-subtitle">Every branding package includes a complete set of assets you'll actually use.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {deliverables.map(({ icon, title, desc }, i) => (
              <motion.div
                key={title}
                className="card p-6"
                variants={fadeUp} initial="hidden" whileInView="show"
                viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <i className={`fas ${icon} text-primary`} />
                </div>
                <h3 className="font-heading font-bold text-lg text-dark mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* BRAND DIRECTION FINDER */}
      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Not sure where to start?</p>
            <h2 className="section-title">Find your brand direction</h2>
            <p className="section-subtitle">Pick whichever feels closest to how you want your organization to be seen. We'll shape it from there.</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-5 max-w-3xl mx-auto mb-8">
            {directions.map(({ key, icon, title, swatches }) => (
              <button
                key={key}
                type="button" aria-pressed={selectedDirection === key}
                onClick={() => setSelectedDirection(key)}
                className={`text-left p-5 rounded-2xl border-2 transition-all duration-200 ${
                  selectedDirection === key ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/40'
                }`}
              >
                <div className="flex gap-1.5 mb-4">
                  {swatches.map(c => (
                    <span key={c} className="w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                  <i className={`fas ${icon} text-primary text-sm`} />
                </div>
                <h3 className="font-heading font-bold text-lg text-dark">{title}</h3>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            {selectedDirection && (
              <motion.div
                key={selectedDirection}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
                className="max-w-xl mx-auto text-center bg-gray-50 rounded-2xl p-7"
              >
                <p className="text-muted leading-relaxed mb-5">
                  {directions.find(d => d.key === selectedDirection)?.blurb}
                </p>
                <Link to="/contact" className="btn-primary">Start your brand project</Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-14 sm:py-20 bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Questions</p>
            <h2 className="section-title">Common branding questions</h2>
          </div>
          <FaqAccordion items={pageSeo['/services/branding'].faq} />
        </div>
      </section>

      {/* CTA */}
      <CtaBand
        title="Ready to build a brand that stands out?"
        desc={"Get a free brand consultation and discover what's possible."}
        primary={{ to: '/contact', label: "Get a free quote" }}
        secondary={{ to: '/services', label: "All services" }}
      />
    </>
  )
}
