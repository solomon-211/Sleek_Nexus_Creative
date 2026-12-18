import { Link } from 'react-router-dom'

/**
 * PageHeader: the top of every inner page. One centred layout on one colour,
 * with the faint diamond pattern behind it.
 *
 * Top-level pages (About, Services, Work, Contact, legal) use tone="dark", the
 * brand navy. Pages one level down use the default light grey, so how deep you
 * are in the site reads at a glance.
 *
 * Props:
 *  label       {string}    small line above the title (optional)
 *  title       {string}    main heading (required)
 *  desc        {string}    supporting paragraph (optional)
 *  breadcrumb  {Array}     [{label, to}, …] (optional)
 *  actions     {ReactNode} buttons under the description (optional)
 *  compact     {boolean}   less space above and below (optional)
 *  tone        {'light'|'dark'}
 *  children    {ReactNode} extra content under the description (optional)
 *  video       {string}    background video, dark tone only (optional). Plays
 *                          muted on a loop under a navy tint.
 *  poster      {string}    still frame shown while the video loads, and instead
 *                          of it for visitors who prefer reduced motion
 */
export default function PageHeader({ label, title, desc, breadcrumb, actions, compact = false, tone = 'light', children, video, poster }) {
  const dark = tone === 'dark'
  const hasVideo = dark && video
  return (
    <section
      className={`hero-pattern relative overflow-hidden ${dark ? 'bg-noise bg-dark text-white' : 'border-b border-gray-200 bg-gray-50'} ${hasVideo ? 'py-14 md:py-20' : compact ? 'py-10 md:py-12' : 'py-12 md:py-14'}`}
      aria-label={`${title} page header`}
    >
      {hasVideo && (
        <>
          {poster && <img src={poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[12px]" />}
          <video
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-[12px] motion-reduce:hidden"
            src={video} poster={poster}
            autoPlay muted loop playsInline preload="metadata" aria-hidden="true"
          />
          {/* A heavy tint: the video reads as movement behind the title. */}
          <div className="pointer-events-none absolute inset-0 bg-dark/[0.88]" />
        </>
      )}
      {/* The site's diamond pattern, faint. Left off over a video. */}
      {!hasVideo && <div className={`pointer-events-none absolute inset-0 ${dark ? 'bg-motif-light opacity-[0.06]' : 'bg-motif opacity-[0.05]'}`} />}
      <div className="container-page relative text-center">
        {breadcrumb?.length > 0 && (
          <nav className={`mb-4 flex flex-wrap items-center justify-center gap-2 text-[0.95rem] ${dark ? 'text-white/75' : 'text-muted'}`} aria-label="Breadcrumb">
            <Link to="/" className="hover:underline">Home</Link>
            {breadcrumb.map(({ label: name, to }, i) => (
              <span key={name} className="flex items-center gap-2">
                <span aria-hidden="true" className="opacity-50">/</span>
                {to && i < breadcrumb.length - 1
                  ? <Link to={to} className="hover:underline">{name}</Link>
                  : <span className={dark ? 'text-white' : 'text-dark'}>{name}</span>}
              </span>
            ))}
          </nav>
        )}
        {label && !breadcrumb && <p className={`mb-3 text-xs font-bold uppercase tracking-widest ${dark ? 'text-accent' : 'text-[#A8420B]'}`}>{label}</p>}
        <h1 className={`font-heading font-extrabold uppercase leading-[1.02] text-balance mx-auto max-w-4xl ${dark ? 'text-white' : 'text-dark'}`} style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', letterSpacing: '-0.02em' }}>{title}</h1>
        {desc && <p className={`mx-auto mt-4 max-w-2xl text-pretty leading-relaxed text-base ${dark ? 'text-white/85' : 'text-muted'}`}>{desc}</p>}
        {children}
        {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
      </div>
    </section>
  )
}
