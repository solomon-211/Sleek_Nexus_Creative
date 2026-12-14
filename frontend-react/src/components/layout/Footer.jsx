import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Img from '../ui/Img'
import FooterBand from './FooterBand'
import { GA_ID, OPEN_SETTINGS_EVENT } from '../../lib/analytics'
import { socials, EMAIL, PHONE_DISPLAY, PHONE_E164, whatsappUrl, officeHours, officeStatus } from '../../lib/site'
import { HEALTHHUB_URL } from '../../lib/work-data'

// ── Data ──────────────────────────────────────────────────────────────────────

// What every client gets, whatever they order.
const promises = [
  { icon: 'fa-clock',          title: 'Reply in 24 hours',  desc: 'To every brief, Monday to Friday' },
  { icon: 'fa-comments',       title: 'Free first call',    desc: 'A consultation before you commit' },
  { icon: 'fa-folder-open',    title: 'Your files are yours', desc: 'Every design and source file, to keep' },
  { icon: 'fa-graduation-cap', title: 'Training included',  desc: 'Your team can run what we build' },
]

const navColumns = [
  {
    heading: 'Company',
    links: [
      { label: 'About us',       to: '/about' },
      { label: 'Our work',       to: '/work' },
      { label: 'Innovation Hub', to: '/innovation-hub' },
      { label: 'Contact us',     to: '/contact' },
    ],
  },
  {
    heading: 'Digital',
    links: [
      { label: 'Web development',   to: '/services/web-dev' },
      { label: 'Mobile apps',       to: '/services/mobile-apps' },
      { label: 'UI/UX design',      to: '/services/ui-ux' },
      { label: 'Business software', to: '/services#software-dev' },
      { label: 'Learning platforms', to: '/services#edtech' },
      { label: 'IT consulting',     to: '/services/consulting' },
    ],
  },
  {
    heading: 'Design',
    links: [
      { label: 'Branding & logos',  to: '/services/branding' },
      { label: 'Flyers, banners & signs', to: '/services/print#print' },
      { label: 'Clothing & gifts',  to: '/services/print#clothing' },
      { label: 'See our designs',   to: '/work#design' },
    ],
  },
  {
    heading: 'Help',
    links: [
      { label: 'Common questions',  to: '/contact#questions' },
      { label: 'Packages',          to: '/services#all-packages' },
      { label: 'Find your package', to: '/services#find-package' },
      { label: 'Send a brief',      to: '/get-started#project-form' },
    ],
  },
]

// The ways to reach us — the most useful thing in the footer, so they get the
// most room: large, tappable rows rather than a list of small print.
const reach = [
  { icon: 'fa-envelope', iconSet: 'fas', label: 'Email us',      value: EMAIL,         href: `mailto:${EMAIL}` },
  { icon: 'fa-phone',    iconSet: 'fas', label: 'Call us',       value: PHONE_DISPLAY, href: `tel:${PHONE_E164}` },
  { icon: 'fa-whatsapp', iconSet: 'fab', label: 'WhatsApp',      value: 'Chat with the team', href: whatsappUrl(), external: true },
]

const legal = [
  { label: 'Privacy', to: '/privacy' },
  { label: 'Terms',   to: '/terms' },
]

// Column titles in brand orange, a step larger, so they read apart from the links under them.
// Each sits in a row as tall as the logo (h-11), so the titles and the
// "Sleek Nexus Creative" name line up on one straight line.
const headingClass = 'h-11 flex items-center text-sm font-black uppercase tracking-widest text-primary mb-3'

// ── Component ─────────────────────────────────────────────────────────────────

export default function Footer() {
  const year = new Date().getFullYear()
  const { pathname, hash } = useLocation()
  const [office] = useState(() => officeStatus())

  return (
    <footer className="relative z-[1] -mt-0.5 bg-[#13232D] text-white" aria-label="Site footer">
      <FooterBand />

      {/* ── What every client gets ── */}
      <ul className="container-page grid gap-x-8 gap-y-6 pt-12 sm:grid-cols-2 lg:grid-cols-4">
        {promises.map(({ icon, title, desc }) => (
          <li key={title} className="flex items-center gap-4">
            <i className={`fas ${icon} w-8 flex-shrink-0 text-center text-2xl text-primary`} aria-hidden="true" />
            <span>
              <span className="block font-bold text-white">{title}</span>
              <span className="block text-sm text-white/70">{desc}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="container-page pt-10 pb-8">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-12 border-y border-white/10 py-12">

          {/* ── Brand ── */}
          <div className="col-span-2 lg:col-span-4 flex flex-col gap-6">
            <Link to="/" className="inline-flex items-center gap-3 w-fit" aria-label="Sleek Nexus Creative, home">
              <Img
                src="/images/snc-logo.png"
                alt=""
                sizes="44px"
                loading="lazy"
                className="-ml-1 h-11 w-auto object-contain"
              />
              <span className="font-heading font-black text-lg uppercase tracking-wide min-[360px]:whitespace-nowrap text-white">
                Sleek Nexus Creative
              </span>
            </Link>

            {/* The company's slogan: the one line a funder or partner should
                remember. */}
            <div className="max-w-sm">
              <p className="font-heading font-black text-white text-xl leading-snug" style={{ letterSpacing: '-0.01em' }}>
                <span className="block">Where the network ends,</span>
                <span className="block text-primary">our work begins.</span>
              </p>
              <p className="mt-3 text-white/60 text-[0.95rem] leading-relaxed">
                We design and build websites, apps, brands and print that people actually use.
              </p>
            </div>

            {/* Real, shipped proof to back the slogan up. */}
            <a
              href={HEALTHHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 w-fit rounded-2xl bg-white/[0.06] hover:bg-white/10 px-4 py-3 transition-colors"
            >
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-400" />
              </span>
              <span className="text-[0.95rem] leading-snug">
                <span className="block text-white/70 text-xs">Live now</span>
                <span className="font-semibold text-white group-hover:text-primary transition-colors">
                  HealthHub Bridge
                </span>
              </span>
            </a>

            {/* WhatsApp is already a large row under "Get in touch". */}
            <div className="flex flex-wrap gap-2.5">
              {socials.filter(({ label }) => label !== 'WhatsApp').map(({ href, icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="w-11 h-11 rounded-[28%] bg-white/10 hover:bg-primary flex items-center justify-center text-white text-[0.95rem] transition-colors"
                >
                  <i className={`fab ${icon}`} />
                </a>
              ))}
            </div>
          </div>

          {/* ── Contact — first on phones, where it matters most ── */}
          <div className="col-span-2 lg:col-span-4 lg:order-last">
            <p className={headingClass}>Get in touch</p>
            <ul className="space-y-3">
              {reach.map(({ icon, iconSet, label, value, href, external }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex items-center gap-4 rounded-2xl bg-white/[0.06] hover:bg-white/10 p-3 transition-colors"
                  >
                    <span className="w-11 h-11 rounded-[28%] bg-primary flex items-center justify-center flex-shrink-0">
                      <i className={`${iconSet} ${icon} text-white`} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs text-white/70">{label}</span>
                      <span className="block font-semibold text-sm sm:text-base text-white truncate group-hover:text-primary transition-colors">
                        {value}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {/* Opening hours, with today marked (Juba time) */}
            <div className="mt-3 rounded-2xl bg-white/[0.06] p-4">
              <p className="flex items-center justify-between gap-3 font-semibold text-white">
                Opening hours
                <span className="inline-flex items-center gap-2 text-sm">
                  <span className={`h-2 w-2 rounded-full ${office.open ? 'bg-green-400' : 'bg-white/40'}`} aria-hidden="true" />
                  {office.open ? 'Open now' : 'Closed now'}
                </span>
              </p>
              <dl className="mt-2 text-[0.95rem]">
                {officeHours.map(([day, time], i) => (
                  <div key={day} className={`flex justify-between gap-3 py-0.5 ${office.row === i ? 'text-white' : 'text-white/60'}`}>
                    <dt>{day}</dt><dd>{time}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="mt-5 text-[0.95rem] text-white/60 leading-relaxed">
              <i className="fas fa-location-dot text-primary mr-2" />
              Based in Juba, South Sudan · working with clients worldwide, remotely.
            </p>
          </div>

          {/* ── Link columns: two by two, beside the brand and contact columns ── */}
          <div className="col-span-2 grid grid-cols-2 gap-x-8 gap-y-10 lg:col-span-4">
          {navColumns.map(({ heading, links }) => (
            <nav key={heading} aria-label={heading}>
              <p className={headingClass}>{heading}</p>
              <ul className="space-y-1">
                {links.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className={`inline-block py-1 text-sm transition-colors hover:text-primary ${
                        pathname + hash === to ? 'text-primary font-semibold' : 'text-white/75'
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="pt-6 lg:pr-64 flex flex-col-reverse sm:flex-row items-center justify-between gap-4 text-[0.95rem] text-white/70">
          <p>© {year} Sleek Nexus Creative</p>
          <div className="flex items-center gap-6">
            {legal.map(({ label, to }) => (
              <Link key={to} to={to} className="py-2.5 hover:text-white transition-colors">{label}</Link>
            ))}
            {/* Lets a visitor revisit their analytics choice. Hidden when no
                analytics is configured — there'd be nothing to change. */}
            {GA_ID && (
              <button
                onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))}
                className="py-2.5 hover:text-white transition-colors"
              >
                Cookies
              </button>
            )}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-primary hover:text-[#1B2F3B] px-4 py-2 text-white/80 transition-colors"
            >
              Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
