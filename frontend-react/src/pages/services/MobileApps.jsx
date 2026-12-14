import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import PageHeader from '../../components/ui/PageHeader'
import SEO from '../../components/ui/SEO'
import { pageSeo } from '../../lib/seo-data'
import { fadeUp } from '../../lib/animations'
import Img from '../../components/ui/Img'
import CtaBand from '../../components/ui/CtaBand'

const offers = ['iOS & Android app development', 'Cross-platform apps (one build for iOS & Android)', 'Mobile UI/UX design', 'Offline-capable apps', 'Push notifications & real-time features', 'Payment & SMS integration', 'App Store & Play Store submission', 'Maintenance & version updates']


const features = [
  { icon: 'fa-wifi', title: 'Offline support', desc: 'Apps that keep working with poor or no internet, and sync when the connection returns.' },
  { icon: 'fa-mobile-alt', title: 'Mobile-first UX', desc: 'Designed from the ground up for mobile users with intuitive gestures and fast interactions.' },
  { icon: 'fa-shield-alt', title: 'Secure by design', desc: 'Biometric auth, encrypted data storage, and secure API communication built in from day one.' },
  { icon: 'fa-tachometer-alt', title: 'Lightweight & fast', desc: 'Optimized for low-end Android devices and slow network conditions common in East Africa.' },
]

export default function MobileApps() {
  return (
    <>
      <SEO {...pageSeo['/services/mobile-apps']} />
      <PageHeader label="Services" title="Mobile app development" desc="Native and cross-platform mobile apps that are lightweight, work offline, and are ready for real users from the first release." />

      <section className="py-14 sm:py-20">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <p className="eyebrow">Cross-platform excellence</p>
              <h2 className="section-title">Apps built for Africa's fastest-growing mobile market</h2>
              <p className="text-muted leading-relaxed mb-4">For most of your users, the phone is the internet. We build apps that perform well regardless of device age, network speed, or screen size.</p>
              <p className="text-muted leading-relaxed mb-6">From payments and field data collection to learning and community tools, we build apps people can rely on every day.</p>
              <h3 className="font-semibold text-dark mb-3">What we offer:</h3>
              <ul className="grid sm:grid-cols-2 gap-2 mb-6">
                {offers.map(o => (
                  <li key={o} className="flex items-center gap-2 text-[0.95rem] text-muted">
                    <i className="fas fa-check text-primary text-xs" /> {o}
                  </li>
                ))}
              </ul>
              <Link to="/contact" className="btn-primary">Start your app</Link>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
              <Img src="/images/mobile-development.jpg" alt="Mobile App Development" className="rounded-3xl w-full h-[26.25rem] object-cover" loading="lazy" />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="pattern-soft py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Built for real conditions</p>
            <h2 className="section-title">Key capabilities</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon, title, desc }, i) => (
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
        title="Have an app idea?"
        desc={"We'll help you turn it into a real product, from concept to App Store."}
        primary={{ to: '/contact', label: "Get a free quote" }}
        secondary={{ to: '/services', label: "All services" }}
      />
    </>
  )
}
