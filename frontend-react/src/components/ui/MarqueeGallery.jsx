/**
 * MarqueeGallery — a horizontal strip that scrolls on its own in an endless loop.
 * Wrap fixed-width items (e.g. `w-[20rem] flex-shrink-0`) as children.
 *
 * The children are rendered twice, side by side, and the track slides left by
 * exactly one copy (-50%), so the loop has no visible jump. It pauses while
 * hovered or reached with the keyboard so visitors can read a card, and for visitors who ask for reduced
 * motion it becomes a plain horizontal scroll instead (see index.css).
 *
 * `speed` is the seconds one full loop takes; raise it to slow the strip down.
 * `reverse` makes the strip move left-to-right instead.
 */
export default function MarqueeGallery({ children, speed = 40, reverse = false, className = '' }) {
  return (
    <div
      className={`marquee-gallery overflow-hidden py-4 ${className}`}
      style={{
        maskImage: 'linear-gradient(to right, transparent, #000 5%, #000 95%, transparent)',
        WebkitMaskImage: 'linear-gradient(to right, transparent, #000 5%, #000 95%, transparent)',
      }}
    >
      <div
        className="marquee-track flex w-max animate-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]"
        style={{ '--marquee-speed': `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' }}
      >
        {/* Each copy carries its own trailing gap (pr-6) so the two halves are
            exactly equal and -50% lands on a seamless repeat. */}
        <div className="flex items-start gap-6 pr-6">{children}</div>
        <div className="marquee-copy flex items-start gap-6 pr-6" aria-hidden="true" inert>{children}</div>
      </div>
    </div>
  )
}
