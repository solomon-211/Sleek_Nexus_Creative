// An SNCInn video (files in public/videos/<name>.mp4|.vtt and <name>-poster.jpg).
// The SNCInn story video. Plays by itself once most of it is on screen and
// pauses when the visitor scrolls away. Browsers only allow sound after the
// visitor has interacted with the page, so it tries with sound first and, if
// refused, plays muted with a "Tap for sound" button. Respects reduced motion.
// Captions are available but off by default (they would cover the picture);
// viewers turn them on from the player's CC button.
import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'

export default function TourVideo({ name = 'sncinn-story', label = 'The SNCInn story: what running a hotel in South Sudan takes, and how SNCInn helps' }) {
  const ref = useRef(null)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let wantSound = true // false once the visitor mutes it themselves
    let autoMuting = false // the next mute is ours, not the visitor's
    const onVolume = () => {
      setMuted(v.muted)
      if (!v.muted) wantSound = true
      else if (autoMuting) autoMuting = false
      else wantSound = false
    }
    v.addEventListener('volumechange', onVolume)

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (v.ended) v.currentTime = 0
        v.muted = !wantSound
        v.play().catch(() => {
          // Sound not allowed yet: play muted and offer sound.
          if (!v.muted) { autoMuting = true; v.muted = true }
          v.play().catch(() => {})
        })
      } else if (!v.paused) {
        v.pause()
      }
    }, { threshold: 0.6 })
    io.observe(v)
    return () => { io.disconnect(); v.removeEventListener('volumechange', onVolume) }
  }, [])

  const unmute = () => { const v = ref.current; v.muted = false; v.volume = 1; if (v.paused) v.play().catch(() => {}) }

  return (
    <div className="relative">
      <video ref={ref} className="aspect-video w-full" controls preload="metadata" playsInline poster={`/videos/${name}-poster.jpg`}
        aria-label={label}>
        <source src={`/videos/${name}.mp4`} type="video/mp4" />
        <track kind="captions" src={`/videos/${name}.vtt`} srcLang="en" label="English" />
        Your browser cannot play this video. <a href={`/videos/${name}.mp4`}>Download the SNCInn video</a>.
      </video>
      {muted && (
        <button type="button" onClick={unmute}
          className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full bg-primary px-6 py-3.5 text-sm font-black uppercase tracking-wider text-dark shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-transform hover:scale-105">
          <Volume2 size={20} strokeWidth={2.5} aria-hidden="true" /> Tap for sound
        </button>
      )}
    </div>
  )
}
