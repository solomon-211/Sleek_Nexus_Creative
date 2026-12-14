import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import SEO from '../../components/ui/SEO'
import { pageSeo } from '../../lib/seo-data'
import { fadeUp } from '../../lib/animations'
import Img from '../../components/ui/Img'
import CtaBand from '../../components/ui/CtaBand'

const offers = ['Technology strategy & roadmapping', 'Digital transformation planning', 'System architecture design', 'Security audits & compliance', 'Cloud migration services', 'Vendor selection & evaluation', 'Performance optimization', 'IT policy & governance']

const benefits = [
  { icon: 'fa-lightbulb', title: 'Expert guidance', desc: 'Combined experience across software, infrastructure, and digital transformation for organizations of all sizes.' },
  { icon: 'fa-shield-alt', title: 'Security first', desc: 'We assess your current security posture and build a practical roadmap to enterprise-grade protection.' },
  { icon: 'fa-chart-line', title: 'Measurable ROI', desc: 'Every recommendation includes a cost-benefit analysis so you know what you are investing and what you will gain.' },
  { icon: 'fa-handshake', title: 'Vendor-neutral', desc: 'We recommend what is best for you, not what earns us a commission. Honest, independent technology advice.' },
]

const engagements = [
  { type: 'Quick audit', duration: '1-2 weeks', desc: 'A focused review of your current tech stack, systems, or processes with a prioritized action plan.' },
  { type: 'Strategy sprint', duration: '2-4 weeks', desc: 'Deep-dive discovery leading to a 6-12 month digital transformation roadmap.' },
  { type: 'Ongoing advisory', duration: 'Monthly retainer', desc: 'Dedicated consulting hours each month for continuous strategic support and decision-making guidance.' },
]

export default function Consulting() {
  return (
    <>
      <SEO {...pageSeo['/services/consulting']} />
      <PageHeader label="Services" title="Digital consulting" desc="Strategic technology advisory to help your organization navigate digital transformation with confidence and clarity." />

      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <p className="eyebrow">Strategic advisory</p>
              <h2 className="section-title">Technology decisions that move your organization forward</h2>
              <p className="text-muted leading-relaxed mb-4">Many organizations are moving from paper and spreadsheets to digital systems without a clear map. We provide the strategic guidance to help you invest in the right technology, in the right order, with the right partners.</p>
              <p className="text-muted leading-relaxed mb-6">From startups evaluating their first tech stack to established organizations modernizing legacy systems, our consulting engagements are practical, actionable, and context-aware.</p>
              <h3 className="font-semibold text-dark mb-3">What we offer:</h3>
              <ul className="grid sm:grid-cols-2 gap-2 mb-6">
                {offers.map(o => (
                  <li key={o} className="flex items-center gap-2 text-[0.95rem] text-muted">
                    <i className="fas fa-check text-primary text-xs" /> {o}
                  </li>
                ))}
              </ul>
              <Link to="/contact" className="btn-primary">Book a consultation</Link>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
              <Img src="/images/Torward.jpg" alt="Laptop on a desk with a holographic project plan above it" className="rounded-3xl w-full h-[26.25rem] object-cover" loading="lazy" />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="pattern-soft py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Why us</p>
            <h2 className="section-title">What sets our consulting apart</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map(({ icon, title, desc }, i) => (
              <motion.div key={title} className="card p-6" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}>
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

      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Engagement types</p>
            <h2 className="section-title">How we work together</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {engagements.map(({ type, duration, desc }, i) => (
              <motion.div key={type} className="card p-8" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.1 }}>
                <h3 className="font-heading font-black text-2xl text-dark mb-2">{type}</h3>
                <div className="inline-flex items-center gap-1.5 text-sm text-muted bg-gray-50 rounded-full px-3 py-1 mb-4">
                  <i className="fas fa-clock text-primary" /> {duration}
                </div>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title={"Let's map your digital future"}
        desc="Free initial consultation. No commitment, just clear advice."
        primary={{ to: '/contact', label: "Book a consultation" }}
        secondary={{ to: '/services', label: "All services" }}
      />
    </>
  )
}
