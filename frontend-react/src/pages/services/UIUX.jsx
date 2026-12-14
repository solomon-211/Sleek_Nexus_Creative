import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import SEO from '../../components/ui/SEO'
import { pageSeo } from '../../lib/seo-data'
import { fadeUp } from '../../lib/animations'
import Img from '../../components/ui/Img'
import CtaBand from '../../components/ui/CtaBand'

const offers = ['User research & personas', 'Wireframing & prototyping', 'High-fidelity UI design', 'Design systems & component libraries', 'Usability testing', 'Mobile & web app design', 'Branding integration', 'Figma handoff for developers']


const principles = [
  { icon: 'fa-user', title: 'User-centered', desc: 'Every design decision is grounded in real user research and behavior, not assumptions.' },
  { icon: 'fa-universal-access', title: 'Accessible', desc: 'We design for all users, including those with disabilities, low literacy, or low-end devices.' },
  { icon: 'fa-feather', title: 'Simple & clear', desc: 'Interfaces that are intuitive enough to require no instruction manual.' },
  { icon: 'fa-bolt', title: 'Performance-aware', desc: 'Beautiful designs that don\'t sacrifice load speed or usability on slower connections.' },
]

export default function UIUX() {
  return (
    <>
      <SEO {...pageSeo['/services/ui-ux']} />
      <PageHeader label="Services" title="UI/UX design" desc="Human-centered design that makes digital products intuitive, accessible, and built for your users, not just aesthetics." />

      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
              <Img src="/images/ui-ux.jpg" alt="Three mobile app screens for sales tracking, designed in dark mode with orange accents" className="rounded-3xl w-full h-[26.25rem] object-cover" loading="lazy" />
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <p className="eyebrow">Design that converts</p>
              <h2 className="section-title">Great design is more than how it looks</h2>
              <p className="text-muted leading-relaxed mb-4">Good UI/UX design reduces user friction, increases task completion, and builds trust. We design for the people who will actually use the product, across languages, literacy levels, and device types.</p>
              <p className="text-muted leading-relaxed mb-6">Our design process is research-driven, collaborative, and delivers production-ready Figma files that your developers can implement exactly as designed.</p>
              <h3 className="font-semibold text-dark mb-3">What we offer:</h3>
              <ul className="grid sm:grid-cols-2 gap-2 mb-6">
                {offers.map(o => (
                  <li key={o} className="flex items-center gap-2 text-[0.95rem] text-muted">
                    <i className="fas fa-check text-primary text-xs" /> {o}
                  </li>
                ))}
              </ul>
              <Link to="/contact" className="btn-primary">Start a design project</Link>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="pattern-soft py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Our approach</p>
            <h2 className="section-title">Design principles we live by</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {principles.map(({ icon, title, desc }, i) => (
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

      <CtaBand
        title="Ready to redesign your product?"
        desc={"Let's make it beautiful, usable, and built for your real users."}
        primary={{ to: '/contact', label: "Get a free consultation" }}
        secondary={{ to: '/services', label: "All services" }}
      />
    </>
  )
}
