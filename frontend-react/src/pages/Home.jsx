import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { fadeUp, fadeLeft, fadeRight, rotateIn, staggerContainer, scaleIn } from '../lib/animations'
import SEO from '../components/ui/SEO'
import { pageSeo } from '../lib/seo-data'
import MagneticButton from '../components/ui/MagneticButton'
import KineticHeadline from '../components/ui/KineticHeadline'
import RevealLink from '../components/ui/RevealLink'
import Img from '../components/ui/Img'
import { liveProducts, brandWork } from '../lib/work-data'
import { companyStats } from '../lib/site'
import TilePicture from '../components/ui/TilePicture'
import MarqueeGallery from '../components/ui/MarqueeGallery'
import StudioShowcase from '../components/ui/StudioShowcase'
import CtaBand from '../components/ui/CtaBand'
import { TONES } from '../lib/catalog'

// ─── Data ────────────────────────────────────────────────────────────────────

// Hero background photo (a file in public/images). After adding a new one,
// run `npm run images` so phones get a smaller WebP version.
const HERO_IMAGE = '/images/hero-tech.jpg'

const counters = companyStats

// The moving row of colour panels: what we design besides software.
const panels = [
  { title: 'Clothing & gifts',     to: '/services/print#clothing', tone: 'orange', src: '/images/independence-heart-hoodie.png', alt: 'Black Independence Day hoodie with a finger heart' },
  { title: 'Branding & design',    to: '/services/branding',       tone: 'navy',   src: '/images/rise-leadership-academy.png',   alt: 'Logo designed for Rise Leadership Academy' },
  { title: 'Flyers & print',       to: '/services/print#print',    tone: 'red',    src: '/images/snc-roll-up-banner.jpg',        alt: 'Roll-up banner designed by Sleek Nexus Creative' },
  { title: 'T-shirts & uniforms',  to: '/services/print#clothing', tone: 'navy',   src: '/images/honoring-excellence.png',       alt: 'White sweatshirt with the map of South Sudan' },
]

// "Fresh from our studio": six pieces that take turns being large, never one
// that is already in the moving row above. The social media cover is only on
// the Our work page.
const notHere = [...panels.map((p) => p.src), '/images/snc-social-banner.jpg']
const newWork = brandWork.filter((w) => !notHere.includes(w.src)).slice(0, 6)

const processSteps = [
  { num: '01', icon: 'fa-comments', title: 'Discovery call', desc: 'We listen to your goals, challenges, and requirements to understand exactly what you need.' },
  { num: '02', icon: 'fa-pencil-ruler', title: 'Plan & design', desc: 'We create a detailed project plan, wireframes, and design mockups for your approval.' },
  { num: '03', icon: 'fa-code', title: 'Build & test', desc: 'Our engineers build your product with regular updates and thorough quality testing.' },
  { num: '04', icon: 'fa-rocket', title: 'Launch & support', desc: 'We deploy your product and provide ongoing support, training, and maintenance.' },
]


const MotionLink = motion.create(Link)

// The picture at the top of each of our own products.
const productPictures = {
  healthhub: { src: '/images/healthhub-screen.jpg', kind: 'screen', alt: 'The HealthHub Bridge home page' },
  eduportal: { src: '/images/edtech-learning.jpg', kind: 'photo', alt: 'Students learning together on laptops' },
}

// `photo` is optional: put the file in public/images and set e.g.
// photo: '/images/akol-mading.jpg'. Without one, the first letter of the
// name is shown instead.
const testimonials = [
  { photo: '', name: 'Akol Mading', role: 'Director, Juba Learning Centre', text: 'SNC built our online course platform from scratch. The team was communicative, delivered on time, and trained our staff to manage it independently. Exactly what we needed.' },
  { photo: '', name: 'Rebecca Chol', role: 'Owner, RC Retail Store', text: 'They built us a simple inventory system that actually works on our local network. No unnecessary complexity, just a clean solution that saves us hours every week.' },
  { photo: '', name: 'Peter Majok', role: 'Program Officer, Local NGO', text: 'We needed a website quickly and within a tight budget. SNC delivered a professional, mobile-friendly site and were honest about what was realistic. Great experience.' },
]

const whyCards = [
  { icon: 'fa-map-marker-alt', title: 'Locally based', desc: "We work where our clients work. We know the networks, the devices, and the paperwork, because we deal with them too." },
  { icon: 'fa-shield-alt', title: 'Secure & reliable', desc: 'Access control, regular backups, and reliable hosting are part of every build, not optional extras.' },
  { icon: 'fa-dollar-sign', title: 'Affordable pricing', desc: 'Pricing set for organizations operating here, with payment plans that follow project milestones.' },
  { icon: 'fa-headset', title: 'Dedicated support', desc: 'Our team is available after launch for maintenance, updates, training, and technical support.' },
  { icon: 'fa-graduation-cap', title: 'Training included', desc: 'We train your team to use and manage every product we deliver so you stay independent.' },
  { icon: 'fa-clock', title: 'On-time delivery', desc: 'Agreed milestones you can check progress against, and early warning if anything is going to slip.' },
]

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <>
      <SEO {...pageSeo['/']} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-dark">
        {/* Static background photo — swap HERO_IMAGE (top of this file) to change it */}
        <Img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        />
        {/* Navy wash: strongest behind the text, lighter on the right */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-dark via-dark/80 to-dark/30" />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-dark/80 via-transparent to-dark/30" />

        <div className="relative container-page py-12 sm:py-16 lg:py-24">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <motion.div variants={fadeUp} initial="hidden" animate="show" transition={{ duration: 0.8 }}>
              <p className="hero-eyebrow">Based in Juba, South Sudan</p>
              <h1 className="display-heading text-white mb-6">
                <KineticHeadline lines={[
                  ['We', 'build', 'digital', 'products'],
                  ['that', 'work', 'in'],
                  ['the', (
                    <span key="real-world" className="relative inline-block">
                      <span className="text-accent">real world</span>
                      <span className="absolute -bottom-1 left-0 right-0 h-[3px] bg-primary rounded-full" />
                    </span>
                  )],
                ]} />
              </h1>
              <p className="text-white/90 text-base sm:text-lg leading-relaxed mb-7 sm:mb-8">
                Bring us the problem slowing your organization down: paper records, customers you can't reach online, systems that fail when the network drops. We'll design, build, and launch the website, app, or platform that fixes it, train your team to run it, and stay with you after launch.
              </p>
              <div className="flex flex-wrap gap-3">
                <MagneticButton>
                  <Link to="/get-started" className="text-base btn-primary">Start your project</Link>
                </MagneticButton>
                <MagneticButton>
                  <Link to="/services" className="text-base btn-secondary border-white text-white hover:bg-white hover:text-dark">View our services</Link>
                </MagneticButton>
              </div>
            </motion.div>

            <motion.aside
              variants={fadeRight} initial="hidden" animate="show" transition={{ duration: 0.8, delay: 0.3 }}
              className="relative"
            >
              <div className="relative bg-white rounded-3xl p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-widest text-[#A8420B] mb-4">What you get</p>
                <ul className="space-y-3">
                  {[
                    'Discovery and planning before every build',
                    'Fast, mobile-first interfaces users actually adopt',
                    'Secure architecture and post-launch support',
                    'The same team from first call to launch',
                    'On-time delivery with clear milestones',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-dark">
                      <i className="fas fa-check-circle text-primary mt-1 flex-shrink-0" />{item}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.aside>
          </div>
        </div>
      </section>

      {/* ── Orbital Stats ── */}
      <section className="pattern-clear py-12 sm:py-16 bg-gray-50 overflow-hidden">
        <div className="container-page">
          <motion.div
            className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 text-center"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {counters.map(({ icon, value, suffix, label }) => (
              // Each number in its own card, like the SNCInn website's numbers.
              <motion.div key={label} variants={scaleIn} className="card group flex flex-col items-center p-6 hover:-translate-y-1">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                  <i className={`fas ${icon} text-primary text-xl`} />
                </div>
                <strong className="block text-3xl sm:text-4xl font-black font-heading text-dark mb-1">
                  {value}{suffix}
                </strong>
                <span className="text-xs font-bold uppercase tracking-widest text-muted">{label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Bento Services Grid ── */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="container-page">
          <motion.div className="text-center mb-10 sm:mb-12" variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
            <p className="eyebrow">What we do</p>
            <h2 className="section-title">Our services</h2>
            <p className="section-subtitle mx-auto">From concept to launch, we design systems that solve real operational and community problems.</p>
          </motion.div>

          {/* Bento asymmetric grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 auto-rows-[minmax(13.75rem,auto)] gap-4">

            {/* Large feature cell — spans 2 cols + 2 rows */}
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{once:true}} transition={{duration:0.5}}
              className="bento-cell row-span-2 lg:col-span-2 relative overflow-hidden group cursor-pointer !bg-dark">
              {/* Background photo under a navy wash, darkest where the text sits */}
              <Img
                src="/images/software-dev.jpg"
                alt=""
                aria-hidden="true"
                sizes="(min-width: 1024px) 66vw, 100vw"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover object-top origin-top transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/80 to-dark/40" />
              <div className="relative h-full flex flex-col justify-between p-6 sm:p-8">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <i className="fas fa-code text-2xl" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-2xl min-[360px]:text-3xl lg:text-5xl uppercase leading-none text-white mb-3">Software<br />development</h3>
                  <p className="text-white/85 text-sm leading-relaxed mb-5 max-w-sm">Systems shaped around how your organization actually works.</p>
                  <RevealLink to="/services#software-dev" className="inline-flex items-center gap-2 text-accent font-bold text-sm after:absolute after:inset-0">
                    Explore
                  </RevealLink>
                </div>
              </div>
            </motion.div>

            {/* Small cell 1 */}
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{once:true}} transition={{duration:0.5,delay:0.1}}
              className="bento-cell group cursor-pointer relative overflow-hidden !bg-gray-100">
              <div className="relative h-full flex flex-col justify-between p-6">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center">
                  <i className="fas fa-mobile-alt text-primary text-lg" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-dark text-xl leading-tight mb-1 uppercase"><RevealLink to="/services#web-mobile" className="font-black text-xl uppercase leading-tight after:absolute after:inset-0">Web &amp; mobile</RevealLink></h3>
                  <p className="text-muted text-sm leading-relaxed">Responsive products for all devices.</p>
                </div>
              </div>
            </motion.div>

            {/* Small cell 2 */}
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{once:true}} transition={{duration:0.5,delay:0.2}}
              className="bento-cell group cursor-pointer !bg-primary relative overflow-hidden">
              <div className="absolute inset-0 bg-grid-light opacity-30" />
              <div className="relative h-full flex flex-col justify-between p-6">
                <div className="w-11 h-11 rounded-[28%] bg-white flex items-center justify-center">
                  <i className="fas fa-graduation-cap text-dark text-lg" />
                </div>
                <div>
                  <h3 className="font-heading font-black text-white text-xl leading-tight mb-1 uppercase"><RevealLink to="/services#edtech" className="font-black text-xl uppercase leading-tight after:absolute after:inset-0">EdTech</RevealLink></h3>
                  <p className="text-white text-sm leading-relaxed">Digital learning tools that expand access.</p>
                </div>
              </div>
            </motion.div>

            {/* Wide cell — spans 2 cols */}
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{once:true}} transition={{duration:0.5,delay:0.3}}
              className="bento-cell sm:col-span-2 lg:col-span-2 relative overflow-hidden group cursor-pointer !bg-gray-100">
              <div className="relative h-full flex flex-col items-start justify-center md:flex-row md:items-center md:justify-start gap-4 md:gap-8 p-6">
                <div className="w-14 h-14 rounded-[28%] bg-dark flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-laptop-code text-accent text-xl" />
                </div>
                <div className="flex-1 min-w-0 max-w-full">
                  <h3 className="font-heading font-black text-xl min-[360px]:text-2xl uppercase leading-tight text-dark mb-1">IT consulting &amp; digital transformation</h3>
                  <p className="text-muted text-sm">Clear advice on what to build, what to buy, and what to leave alone.</p>
                </div>
                <RevealLink to="/services#consulting" className="text-sm font-semibold btn-secondary flex-shrink-0">
                  Explore IT consulting
                </RevealLink>
              </div>
            </motion.div>

            {/* CTA cell */}
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{once:true}} transition={{duration:0.5,delay:0.4}}
              className="bento-cell sm:col-span-2 lg:col-span-1 relative overflow-hidden !bg-dark flex items-center justify-center cursor-pointer group">
              <div className="absolute inset-0 bg-dots-light opacity-20" />
              <RevealLink to="/services" className="flex flex-col items-center gap-3 text-center p-6 after:absolute after:inset-0">
                <div className="w-12 h-12 rounded-full border-2 border-white/40 group-hover:border-primary flex items-center justify-center transition-colors">
                  <i className="fas fa-plus text-white group-hover:text-primary transition-colors" />
                </div>
                <span className="text-white font-heading font-bold text-base">All services</span>
              </RevealLink>
            </motion.div>
          </div>
        </div>
      </section>

      {/* What the grid above leaves out, on solid colour. The row moves by
          itself and stops while someone points at it. */}
      <section className="bg-white pb-14 sm:pb-20">
        <div className="container-page mb-10 text-center sm:mb-12">
          <h2 className="section-title">Branding, clothing and print</h2>
          <p className="section-subtitle mx-auto">The same team also makes what people see, hold and wear.</p>
        </div>
        <MarqueeGallery speed={36}>
          {panels.map(({ title, to, tone, src, alt }) => (
            <Link
              key={title}
              to={to}
              className={`group relative flex h-80 w-[17rem] flex-shrink-0 items-end overflow-hidden rounded-3xl p-3 sm:h-[26rem] sm:w-[max(24rem,24vw)] ${TONES[tone].bg}`}
            >
              <TilePicture src={src} alt={alt} sizes="(min-width: 640px) 24rem, 17rem" className="!pb-16 transition-transform duration-300 group-hover:scale-[1.04]" />
              <span className="relative inline-flex max-w-full items-center gap-2 rounded-full bg-white px-4 py-2 text-[0.95rem] font-semibold leading-tight text-dark">
                {title}
                <i className="fas fa-arrow-right text-xs" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </MarqueeGallery>
      </section>

      {/* About Preview */}
      <section className="bg-gray-50 py-14 sm:py-20">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <motion.div variants={fadeLeft} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <p className="eyebrow">Who we are</p>
              <h2 className="section-title">
                Reliable technology, built in Juba
              </h2>
              <p className="text-muted leading-relaxed mb-4">
                Based in Juba, South Sudan, and working online, we partner with businesses, schools, NGOs, and organizations, locally and internationally, to design practical, scalable digital systems built for real-world conditions.
              </p>
              <p className="text-muted leading-relaxed mb-8">
                Our team combines product strategy, engineering, and training to help clients launch faster, operate more efficiently, and sustain long-term digital growth.
              </p>
              <MagneticButton>
                <Link to="/about" className="btn-primary">Learn about us</Link>
              </MagneticButton>
            </motion.div>
            <motion.div variants={fadeRight} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.75, delay: 0.15 }}>
              <Img src="/images/about-preview.jpg" alt="The Sleek Nexus Creative team at work in Juba" className="w-full rounded-3xl object-cover" loading="lazy" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* How we work — process steps */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Our process</p>
            <h2 className="section-title">How we work</h2>
            <p className="section-subtitle mx-auto">A clear, structured process from your first message to a live product.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {processSteps.map(({ num, icon, title, desc }, i) => (
              <motion.div key={num}
                className="relative card p-6"
                variants={rotateIn} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
              >
                <div className="relative w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                  <i className={`fas ${icon} text-primary text-lg`} />
                </div>
                <h3 className="relative font-heading font-bold text-dark text-lg mb-2">{title}</h3>
                <p className="relative text-muted text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Live products — proof, before the testimonials */}
      <section className="relative overflow-hidden py-14 sm:py-20 bg-dark text-white">
        <div className="relative container-page">
          <div className="grid lg:grid-cols-5 gap-10 lg:gap-14 items-center">
            <motion.div className="lg:col-span-2" variants={fadeLeft} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <span className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3.5 py-1.5 mb-5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
                </span>
                <span className="text-white text-[0.95rem] font-semibold">{liveProducts.length} products of our own</span>
              </span>
              <h2 className="section-title text-white mb-5">Built here. In use today.</h2>
              <p className="text-white/85 leading-relaxed mb-8">
                We run two platforms of our own: one for hospitals, one for learners. They're built with the same discipline we bring to every client project: real networks, real devices, and the people who depend on them.
              </p>
              <MagneticButton>
                <Link to="/work" className="btn-secondary border-white text-white hover:bg-white hover:text-dark">See all our work</Link>
              </MagneticButton>
            </motion.div>

            <div className="lg:col-span-3 grid sm:grid-cols-2 gap-5">
              {liveProducts.map((p, i) => {
                // A product whose own site is offline links to its story instead.
                const Card = p.url ? motion.a : MotionLink
                const target = p.url ? { href: p.url, target: '_blank', rel: 'noopener noreferrer' } : { to: `/work#${p.id}` }
                return (
                  <Card
                    key={p.id}
                    {...target}
                    variants={fadeRight} initial="hidden" whileInView="show" viewport={{ once: true }} transition={{ duration: 0.75, delay: 0.15 + i * 0.12 }}
                    className="group flex flex-col overflow-hidden rounded-3xl bg-white text-dark"
                  >
                    <div className="relative h-52 overflow-hidden bg-primary">
                      <TilePicture {...productPictures[p.id]} />
                    </div>
                    <div className="flex flex-1 flex-col p-6 sm:p-7">
                      <p className="text-xs font-bold uppercase tracking-widest text-muted">{p.sector}</p>
                      <h3 className="mb-1 mt-1 font-black text-xl uppercase leading-tight">{p.title}</h3>
                      <p className="mb-3 text-sm font-semibold text-[#A8420B]">{p.tagline}</p>
                      <p className="mb-5 flex-1 text-sm leading-relaxed text-muted">{p.short}</p>
                      <span className="inline-flex items-center gap-2 font-semibold group-hover:underline">
                        {p.url ? p.cta : 'Read about it'} <i className="fas fa-arrow-right text-xs text-primary" aria-hidden="true" />
                      </span>
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recent design work: six pieces that take turns being large */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <div className="mb-10 text-center sm:mb-12">
            <p className="eyebrow">New work</p>
            <h2 className="section-title">Fresh from our studio</h2>
            <p className="section-subtitle mx-auto">The latest pieces we designed for clients and national days.</p>
          </div>
          <StudioShowcase items={newWork} />
          <p className="mt-8 text-center"><Link to="/work#design" className="btn-secondary">See all design work</Link></p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-14 sm:py-20 bg-gray-50">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Client stories</p>
            <h2 className="section-title">What our clients say</h2>
            <p className="section-subtitle mx-auto">Trusted by businesses, schools, and organizations across South Sudan.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {testimonials.map(({ photo, name, role, text }) => (
              <figure key={name} className="card p-6 sm:p-7 h-full flex flex-col hover:-translate-y-1">
                <blockquote className="text-dark-soft leading-relaxed mb-6 flex-1">“{text}”</blockquote>
                <figcaption className="flex items-center gap-3">
                  {photo ? (
                    <img src={photo} alt={name} loading="lazy" className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                  ) : (
                    <span className="w-11 h-11 rounded-full bg-dark text-white font-heading font-black flex items-center justify-center flex-shrink-0" aria-hidden="true">
                      {name.charAt(0)}
                    </span>
                  )}
                  <span>
                    <span className="block font-semibold text-dark">{name}</span>
                    <span className="block text-muted text-sm">{role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="pattern-soft py-14 sm:py-20 bg-gray-100">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Why SNC</p>
            <h2 className="section-title">Why choose us</h2>
            <p className="section-subtitle mx-auto">We're based here, we understand the context, and we stay involved after launch.</p>
          </div>
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: true }}
          >
            {whyCards.map(({ icon, title, desc }) => (
              <motion.div key={title} className="card p-5 sm:p-6 hover:-translate-y-1" variants={rotateIn}>
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <i className={`fas ${icon} text-primary text-lg`} />
                </div>
                <h3 className="font-heading font-bold text-lg text-dark mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <CtaBand
        title="Let’s build something real"
        desc="Send a project brief and hear back within 24 hours with a clear scope, a straight timeline, and pricing that makes sense."
        primary={{ to: '/get-started', label: "Start a project" }}
        secondary={{ to: '/contact', label: "Ask a question" }}
      />
    </>
  )
}
