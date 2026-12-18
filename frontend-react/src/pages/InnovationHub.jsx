import { Link } from 'react-router-dom'
import SEO from '../components/ui/SEO'
import { pageSeo } from '../lib/seo-data'
import { motion } from 'framer-motion'
import { fadeUp, staggerContainer } from '../lib/animations'
import MagneticButton from '../components/ui/MagneticButton'
import FaqAccordion from '../components/ui/FaqAccordion'
import GlobeAccent from '../components/ui/GlobeAccent'
import CtaBand from '../components/ui/CtaBand'
import { liveProducts } from '../lib/work-data'
import Img from '../components/ui/Img'

// Hero background photo (a file in public/images). After adding a new one,
// run `npm run images` so phones get a smaller WebP version.
const HUB_HERO_IMAGE = '/images/company-story.jpg'

// ── SDGs SNC directly addresses ──────────────────────────────────────────────
const sdgs = [
  {
    num: 4,
    color: '#233D4D',
    icon: 'fa-graduation-cap',
    title: 'Quality Education',
    desc: 'Building digital learning platforms, e-learning tools, and tech-enabled education systems that expand access to quality education across South Sudan.',
  },
  {
    num: 8,
    color: '#233D4D',
    icon: 'fa-briefcase',
    title: 'Decent Work & Economic Growth',
    desc: 'Creating digital jobs, giving entrepreneurs the software tools they need, and supporting growth through technology services and startup support.',
  },
  {
    num: 9,
    color: '#233D4D',
    icon: 'fa-industry',
    title: 'Industry, Innovation & Infrastructure',
    desc: 'Delivering scalable software, cloud infrastructure, and digital transformation solutions that modernize industries and build resilient digital infrastructure.',
  },
  {
    num: 10,
    color: '#233D4D',
    icon: 'fa-balance-scale',
    title: 'Reduced Inequalities',
    desc: 'Bridging the digital divide by making technology accessible to underserved communities, women, and youth across South Sudan and Africa.',
  },
  {
    num: 17,
    color: '#233D4D',
    icon: 'fa-handshake',
    title: 'Partnerships for the Goals',
    desc: 'Forging strategic alliances with governments, NGOs, tech companies, and international organizations to co-create digital solutions for sustainable development.',
  },
  {
    num: 3,
    color: '#FE7F2D',
    icon: 'fa-heart-pulse',
    title: 'Good Health & Well-Being',
    desc: 'Building hospital systems like HealthHub Bridge: faster patient records and referrals for facilities working on unreliable networks.',
  },
]

// ── Innovation in action — real, live proof points, not just projections ──────
// Both live products come from src/lib/work-data.js, so the Hub, Home, and
// /work always describe them the same way.
const flagshipProjects = liveProducts.map((p) => ({
  badge: p.url ? 'Live now' : 'Our product',
  icon: p.icon,
  title: p.title,
  desc: p.short,
  // A product whose own site is offline links to its story instead.
  cta: p.url ? p.cta : 'Read about it',
  href: p.url,
  to: `/work#${p.id}`,
}))

// ── Ways to get involved — the Hub serves more than just clients ──────────────
const engagementPaths = [
  {
    icon: 'fa-building',
    title: 'For organizations',
    desc: 'Need custom software, a mobile app, or a digital transformation partner? Every SNC engagement starts here.',
    cta: 'Start a project',
    to: '/get-started',
  },
  {
    icon: 'fa-rocket',
    title: 'For startups & innovators',
    desc: 'Looking for prototyping support or a place to build? Our Innovation Lab launches in Phase II. Reach out early to join the first cohort.',
    cta: 'Get in touch',
    to: '/contact',
  },
  {
    icon: 'fa-handshake',
    title: 'For partners & investors',
    desc: 'Governments, NGOs, and organizations looking to co-create digital impact across South Sudan and Africa.',
    cta: 'Explore partnership',
    to: '/contact',
  },
  {
    icon: 'fa-graduation-cap',
    title: 'For high school graduates',
    desc: 'Foundational digital skills training that prepares you for a smooth transition into college and higher education.',
    cta: 'Ask about training',
    to: '/contact',
  },
]

// ── Vision pillars — what the vision statement actually rests on ──────────────
const visionPillars = [
  {
    num: '01',
    icon: 'fa-map-marker-alt',
    color: '#FE7F2D',
    title: 'Built here, built to scale',
    desc: "Every product is engineered against South Sudan's real conditions: low bandwidth, limited devices, real infrastructure gaps. That discipline doesn't disappear once a client is based outside the country.",
  },
  {
    num: '02',
    icon: 'fa-check-double',
    color: '#233D4D',
    title: 'Proof, not promises',
    desc: "EduPortal and HealthHub Bridge aren't concepts on a roadmap slide. They're built, and they've been put to work with real people. A vision only means something once it ships.",
  },
  {
    num: '03',
    icon: 'fa-people-group',
    color: '#233D4D',
    title: 'A Hub, not just a company',
    desc: "Organizations, startups, students, and partners all have a place here. A digital future this size can't be built by one team alone.",
  },
]

// ── Page ──────────────────────────────────────────────────────────────────────

export default function InnovationHub() {
  return (
    <>
      <SEO {...pageSeo['/innovation-hub']} />

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section className="relative min-h-[70vh] flex items-center overflow-hidden bg-dark">
        {/* Static background photo — swap HUB_HERO_IMAGE (top of this file) to change it */}
        <Img
          src={HUB_HERO_IMAGE}
          alt=""
          aria-hidden="true"
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none"
        />
        {/* Navy wash: strongest behind the text, lighter on the right */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-dark via-dark/85 to-dark/50" />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-dark/80 via-transparent to-dark/30" />

        <div className="relative container-page py-16 sm:py-20 w-full">
          <div className="max-w-4xl">
            <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ duration: 0.85 }}>
              <p className="hero-eyebrow">SNC Innovation Hub</p>
              <h1 className="display-heading text-white mb-6">
                <span className="text-white">Technology &amp; Innovation</span>{' '}
                <span className="highlight-block">Hub</span>
              </h1>
              <p className="text-white/80 text-base sm:text-[1.0625rem] leading-relaxed mb-8 max-w-2xl">
                Based in Juba, South Sudan, building digital products, delivering software solutions, and driving transformation for organizations at home and abroad, aligned with the UN Sustainable Development Goals.
              </p>
              <div className="flex flex-wrap gap-4">
                <MagneticButton>
                  <Link to="/get-started" className="btn-primary ">
                    Start a project
                  </Link>
                </MagneticButton>
                <MagneticButton>
                  <a href="#vision" className="btn-secondary border-white text-white hover:bg-white hover:text-dark ">
                    Explore the Hub
                  </a>
                </MagneticButton>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── VISION STATEMENT ─────────────────────────────────────────────── */}
      <section id="vision" className="relative overflow-hidden bg-gray-50 py-12 sm:py-16 scroll-mt-20">
        <div className="relative container-page text-center">
          <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.8 }}>
            <p className="eyebrow">Our vision</p>
            <h2 className="section-title mb-6">
              Built in Juba. Built for anywhere.
            </h2>
            <p className="rounded-3xl border border-gray-200 bg-white p-6 text-left text-dark-soft leading-relaxed sm:p-8">
              Sleek Nexus Creative is based in Juba, South Sudan, and that's where our engineering discipline comes from: building for real bandwidth constraints, real device limitations, and real infrastructure gaps. But our work isn't limited to South Sudan. We design and ship digital products for organizations across the region and internationally, bringing that same reliability-first standard to every client, wherever they're based.
            </p>
          </motion.div>
        </div>

        {/* The statement above and these cards share one width and one card style. */}
        <div className="relative container-page mt-6">
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 text-left"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {visionPillars.map(({ num, icon, color, title, desc }) => (
              <motion.div key={title} variants={fadeUp} className="rounded-3xl overflow-hidden border border-gray-200 flex flex-col">
                <div className="p-5 flex items-center gap-4" style={{ backgroundColor: color }}>
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <i className={`fas ${icon} text-white text-2xl`} />
                  </div>
                  <div>
                    <p className="text-white text-xs font-bold uppercase tracking-widest">Pillar {num}</p>
                    <h3 className="text-white font-heading font-bold text-lg leading-tight">{title}</h3>
                  </div>
                </div>
                <div className="p-5 bg-white flex-1 min-h-[6.875rem]">
                  <p className="text-muted text-sm leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── SDGs SECTION ──────────────────────────────────────────────── */}
      <section id="sdgs" className="py-12 sm:py-16 bg-white">
        <div className="container-page">
          <div className="text-center mb-8 sm:mb-10">
            <p className="eyebrow">Global alignment</p>
            <h2 className="section-title">SDGs we are addressing</h2>
            <p className="section-subtitle">
              Every digital product and solution we build is intentionally aligned with the UN Sustainable Development Goals, creating technology that drives real, measurable impact.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {sdgs.map(({ num, color, icon, title, desc }, i) => (
              <motion.div
                key={num}
                className="rounded-3xl overflow-hidden border border-gray-200 flex flex-col"
                variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.12 }}
              >
                <div className="p-5 flex items-center gap-4" style={{ backgroundColor: color }}>
                  <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                    <i className={`fas ${icon} text-white text-2xl`} />
                  </div>
                  <div>
                    <p className="text-white text-xs font-bold uppercase tracking-widest">SDG {num}</p>
                    <h3 className="text-white font-heading font-bold text-lg leading-tight">{title}</h3>
                  </div>
                </div>
                <div className="p-5 bg-white flex-1 min-h-[6.875rem]">
                  <p className="text-muted text-sm leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── INNOVATION IN ACTION — real, live proof points ───────────────── */}
      <section id="in-action" className="py-12 sm:py-16 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-8 sm:mb-10">
            <p className="eyebrow">Not just a vision</p>
            <h2 className="section-title">Innovation in action</h2>
            <p className="section-subtitle">This isn't only a plan. It's already producing real, working platforms today.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-7">
            {flagshipProjects.map(({ badge, icon, title, desc, cta, href, to }, i) => (
              <motion.div key={title} className="card p-7" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.12 }}>
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-5 ${badge === 'Live now' ? 'bg-dark text-white' : 'bg-primary/10 text-[#A8420B]'}`}>
                  {badge === 'Live now' && <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />}
                  {badge}
                </span>
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                  <i className={`fas ${icon} text-primary text-2xl`} />
                </div>
                <h3 className="text-xl font-bold font-heading text-dark mb-3">{title}</h3>
                <p className="text-muted leading-relaxed mb-6">{desc}</p>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-link">
                    {cta} <i className="fas fa-arrow-right" aria-hidden="true" />
                  </a>
                ) : (
                  <Link to={to} className="text-link">
                    {cta} <i className="fas fa-arrow-right" aria-hidden="true" />
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WORK FROM ANYWHERE — remote collaboration, globe on desktop ──── */}
      <section className="py-12 sm:py-16 bg-white overflow-hidden">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <p className="eyebrow">Work with us from anywhere</p>
              <h2 className="section-title">Wherever you are</h2>
              <p className="text-muted leading-relaxed mb-6 max-w-lg">
                Any business with a problem worth solving, whatever its size, industry, or location. We are based in Juba and work online: we scope, design, build, and support projects over video calls, shared project boards, and messaging, so distance never slows a project down.
              </p>
              <ul className="grid sm:grid-cols-2 gap-3 max-w-lg">
                {[
                  { icon: 'fa-video',          label: 'Remote by default: video calls & screen shares' },
                  { icon: 'fa-comments',       label: 'Updates on WhatsApp, email, or your own tools' },
                  { icon: 'fa-list-check',     label: 'Clear milestones you can follow from anywhere' },
                  { icon: 'fa-building',       label: 'Any industry, any size of organization' },
                ].map(({ icon, label }) => (
                  <li key={label} className="flex items-start gap-3 bg-gray-50 rounded-xl px-4 py-3 text-[0.95rem] text-dark">
                    <i className={`fas ${icon} text-primary mt-0.5 flex-shrink-0`} />
                    {label}
                  </li>
                ))}
              </ul>
              <Link to="/get-started" className="btn-primary mt-8">Start a project remotely</Link>
            </motion.div>
            <motion.div
              variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ delay: 0.15 }}
              className="relative hidden lg:block h-[27.5rem]"
            >
              <GlobeAccent className="absolute inset-0" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── WAYS TO GET INVOLVED — the Hub serves more than just clients ── */}
      <section id="get-involved" className="py-12 sm:py-16 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-8 sm:mb-10">
            <p className="eyebrow">Who the Hub is for</p>
            <h2 className="section-title">Ways to get involved</h2>
            <p className="section-subtitle">The Hub is built for more than clients. Here's how different people engage with it.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {engagementPaths.map(({ icon, title, desc, cta, to }, i) => (
              <motion.div key={title} className="card p-6 flex flex-col" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.1 }}>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <i className={`fas ${icon} text-primary text-lg`} />
                </div>
                <h3 className="font-heading font-bold text-lg text-dark mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed mb-5 flex-1">{desc}</p>
                <Link to={to} className="text-link">
                  {cta} <i className="fas fa-arrow-right" aria-hidden="true" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────
           Matches the visible-content-must-back-structured-data rule noted in
           index.html: this page's FAQPage JSON-LD (see pageSeo['/innovation-hub'])
           needs real rendered FAQ content, not just schema. */}
      <section id="about-hub" className="py-12 sm:py-16 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-10">
            <p className="eyebrow">Questions</p>
            <h2 className="section-title">About the Innovation Hub</h2>
          </div>
          <FaqAccordion items={pageSeo['/innovation-hub'].faq} />
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <CtaBand
        label="SNC Innovation Hub"
        title="Building digital infrastructure from Juba, for anywhere"
        desc="Through the SNC Innovation Hub, we build technology that solves real problems, helps businesses grow, and benefits the communities around them, in line with the UN SDGs."
        primary={{ to: '/get-started', label: "Start a project" }}
        secondary={{ to: '/contact', label: "Talk to us" }}
      />
    </>
  )
}
