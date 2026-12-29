import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PROGRAMS } from '../../lib/applications'
import { useApplicant } from '../../lib/apply-auth'
import { ViewToggle } from './ui'
import { useView } from './helpers'
import Dashboard from './Dashboard'

const STEPS = [
  { icon: 'fa-user-plus', title: 'Make an account', text: 'Your applications are saved to it, so you can stop and come back.' },
  { icon: 'fa-list-check', title: 'Answer six short tasks', text: 'Who you are, your project, what you are looking for, timing and budget.' },
  { icon: 'fa-paper-plane', title: 'Submit', text: 'Our team reads every application and replies by email.' },
]

export default function Programs() {
  const { user } = useApplicant()
  const [view, setView] = useView('programs')
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  if (user) return <Dashboard user={user} />

  const term = q.trim().toLowerCase()
  const shown = PROGRAMS.filter((p) => !term || `${p.title} ${p.desc}`.toLowerCase().includes(term))

  // Logged-out visitors are sent to log in or register first, then come back.
  const apply = (id) => navigate(`/apply/new/${id}`)

  return (
    <div className="container-page py-10 md:py-14">
      <section className="card-still p-6 md:p-9">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Online applications</p>
        <h1 className="mt-2 font-heading text-3xl font-black uppercase text-dark md:text-4xl">Tell us your project. We'll help you make it happen.</h1>
        <p className="mt-4 max-w-3xl text-[1.02rem] leading-relaxed text-muted">
          Sleek Nexus Creative works with businesses, schools, clinics, NGOs, farms, public offices and young innovators.
          Pick the area closest to yours, describe your project and tell us what you are looking for. Our team reads every
          application and replies with how we can help: a system, a website, design, training or advice.
        </p>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3.5 rounded-2xl bg-gray-50 p-4">
              <span className="icon-tile icon-tile-navy flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white">
                <i className={`fas ${s.icon}`} aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold text-dark">{i + 1}. {s.title}</span>
                <span className="mt-0.5 block text-sm text-muted">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-black uppercase text-dark">Programs</h2>
        </div>
        <div className="flex flex-1 items-center justify-end gap-3 sm:flex-none">
          <label className="relative flex-1 sm:w-72 sm:flex-none">
            <span className="sr-only">Search programs</span>
            <i className="fas fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search programs…"
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </label>
          <ViewToggle view={view} onChange={setView} />
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-10 text-center text-muted">No program matches “{q}”. Try <button type="button" onClick={() => apply('other')} className="font-semibold text-dark underline">Something else</button>.</p>
      ) : (
        <ul className={`mt-6 ${view === 'grid' ? 'grid gap-5 sm:grid-cols-2 xl:grid-cols-4' : 'space-y-3'}`}>
          {shown.map((p) => (
            <li key={p.id} className={`card-still flex ${view === 'grid' ? 'flex-col p-6' : 'flex-col gap-4 p-5 sm:flex-row sm:items-center'}`}>
              <span className={`icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ${view === 'grid' ? 'mb-4' : ''}`}>
                <i className={`fas ${p.icon} text-lg`} aria-hidden="true" />
              </span>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-dark">{p.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.desc}</p>
                <p className="mt-2 text-xs font-semibold text-gray-500">Open all year · no deadline</p>
              </div>
              <button type="button" onClick={() => apply(p.id)} 
                className={`btn-primary ${view === 'grid' ? 'mt-5 w-full' : 'shrink-0'}`}>
                Start application
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-8 text-center text-sm text-muted">{shown.length} of {PROGRAMS.length} programs</p>
    </div>
  )
}
