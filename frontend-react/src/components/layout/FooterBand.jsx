import { Link, useLocation } from 'react-router-dom'

// What the band says depends on where the visitor is, so it is never a
// second copy of the call-to-action they just scrolled past.
//   - On the Work page they've already seen the proof → point to the Hub.
//   - Everywhere else → offer the proof.
const VARIANTS = {
  default: {
    label: 'Not ready yet?',
    title: "See what we've built before you decide.",
    cta: 'See our work',
    to: '/work',
  },
  '/work': {
    label: 'Want to go further?',
    title: 'Partner with us through the Innovation Hub.',
    cta: 'Explore the Hub',
    to: '/innovation-hub',
  },
}

/**
 * FooterBand — the orange band that separates every page from the footer.
 */
export default function FooterBand() {
  const { pathname } = useLocation()
  const v = VARIANTS[pathname] || VARIANTS.default

  return (
    <section className="relative overflow-hidden bg-primary text-white" aria-label={v.label}>
      <div className="absolute inset-0 bg-motif-light opacity-[0.12] pointer-events-none" />
      <div className="relative container-page py-8 sm:py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest mb-1">{v.label}</p>
          <h2 className="font-heading font-extrabold uppercase text-xl sm:text-2xl leading-tight">
            {v.title}
          </h2>
        </div>
        <Link to={v.to} className="btn-light whitespace-nowrap flex-shrink-0">
          {v.cta}
        </Link>
      </div>
    </section>
  )
}
