// The signed-in home of the portal (/apply): where things stand, what to do next,
// recent activity, and the services people can apply for.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PROGRAMS, HELP_KINDS, TASKS, program, listApplications, FORM_TASKS, taskDone, phase, stage as stageOf } from '../../lib/applications'
import { PortalLoading, Notice } from './ui'
import { StatusBadge } from './parts'
import { fmtDate, HELP } from './helpers'
import { ProgressRing, AppActions, StopDialog } from './manage'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const nextTask = (app) => FORM_TASKS.find((t) => !taskDone(t, app.data))

/** Every dated thing that happened to the applicant's applications, newest first. */
function activity(apps) {
  return apps.flatMap((a) => {
    const name = a.data.problemTitle || program(a.program).title
    return [
      { at: a.createdAt, icon: 'fa-file-circle-plus', tone: 'text-dark', text: <>Started <b>{name}</b></>, ref: a.ref },
      a.submittedAt && { at: a.submittedAt, icon: 'fa-paper-plane', tone: 'text-primary', text: <>Submitted <b>{name}</b> to the SNC team</>, ref: a.ref },
      a.stageAt && a.stage && a.stage !== 'received' && { at: a.stageAt, icon: stageOf(a.stage).icon, tone: 'text-emerald-600',
        text: <><b>{name}</b>: {stageOf(a.stage).label.toLowerCase()}{a.teamMessage ? ', with a message from the team' : ''}</>, ref: a.ref },
    ].filter(Boolean)
  }).sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 7)
}

const STATS = [
  { id: 'draft', label: 'Drafts', icon: 'fa-pen-to-square', tile: 'bg-amber-50 text-amber-600', hint: 'Not sent yet' },
  { id: 'review', label: 'Under review', icon: 'fa-magnifying-glass', tile: 'bg-sky-50 text-sky-700', hint: 'With the SNC team' },
  { id: 'accepted', label: 'Accepted', icon: 'fa-circle-check', tile: 'bg-emerald-50 text-emerald-600', hint: 'Projects going ahead' },
  { id: 'all', label: 'All applications', icon: 'fa-folder-open', tile: 'bg-primary/15 text-primary', hint: 'Everything you started' },
]

// What happens after submitting, as the team works through it.
const JOURNEY = [
  { icon: 'fa-pen-to-square', title: 'Draft', text: 'Answer six short tasks. Everything saves as you go.' },
  { icon: 'fa-paper-plane', title: 'Submitted', text: 'You get an email confirmation with your application ID.' },
  { icon: 'fa-magnifying-glass', title: 'Under review', text: 'The team reads your project and may contact you.' },
  { icon: 'fa-flag-checkered', title: 'Decision', text: 'We email you each time the status changes.' },
]

export default function Dashboard({ user }) {
  const [apps, setApps] = useState(null)
  const [error, setError] = useState('')
  const [stopping, setStopping] = useState(null)
  useEffect(() => { listApplications().then(setApps).catch((e) => { setError(e.message); setApps([]) }) }, [])
  if (!apps) return <PortalLoading />

  const first = (user.name || '').trim().split(/\s+/)[0]
  const count = (id) => id === 'all' ? apps.length : apps.filter((a) => phase(a) === id).length
  const drafts = apps.filter((a) => phase(a) === 'draft')
  const latest = drafts[0]
  const next = latest && nextTask(latest)
  const events = activity(apps)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="pb-16">
      {/* Header band */}
      <section className="relative overflow-hidden bg-dark text-white">
        <div className="container-page relative flex flex-col gap-6 pb-24 pt-10 md:flex-row md:items-end md:justify-between md:pt-12">
          <div>
            <p className="text-sm font-semibold text-white/60">{today}</p>
            <h1 className="mt-2 font-heading text-3xl font-black md:text-[2.6rem]">{greeting()}{first ? `, ${first}` : ''}</h1>
            <p className="mt-2 max-w-xl text-white/75">
              {apps.length === 0 ? 'Welcome to your SNC client portal. Tell us about your project and apply for the help you need.'
                : 'Here is where your applications stand, and what to do next.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#services" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-dark transition-colors hover:bg-white">
              <i className="fas fa-plus" aria-hidden="true" /> New application
            </a>
            <Link to="/apply/applications" className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition-colors hover:bg-white/20">
              <i className="fas fa-folder-open" aria-hidden="true" /> My applications
            </Link>
          </div>
        </div>
      </section>

      <div className="container-page relative z-10 -mt-16 space-y-8">
        {error && <Notice>{error}</Notice>}

        {/* Figures */}
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((s) => (
            <li key={s.id}>
              <Link to={`/apply/applications${s.id === 'all' ? '' : `?show=${s.id}`}`}
                className="group flex h-full flex-col rounded-2xl bg-white p-5 shadow-[0_10px_30px_-18px_rgba(19,35,45,0.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_rgba(19,35,45,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tile}`}><i className={`fas ${s.icon}`} aria-hidden="true" /></span>
                <span className="mt-4 font-heading text-3xl font-black text-dark">{count(s.id)}</span>
                <span className="text-sm font-semibold text-dark">{s.label}</span>
                <span className="text-xs text-muted">{s.hint}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-8">
            {/* Next step */}
            {latest ? (
              <section className="flex flex-col gap-5 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 to-white p-6 sm:flex-row sm:items-center" aria-labelledby="next-title">
                <ProgressRing app={latest} size={72} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Continue where you left off</p>
                  <h2 id="next-title" className="mt-1 truncate text-xl font-bold text-dark">{latest.data.problemTitle || program(latest.program).title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {next ? <>Next: <b className="text-dark">{next.title}</b> · </> : <>All tasks done: ready to review and submit · </>}
                    Last edited {fmtDate(latest.updatedAt)}
                  </p>
                </div>
                <Link to={next ? `/apply/${latest.ref}/task/${next.id}` : `/apply/${latest.ref}/review`} className="btn-primary shrink-0">
                  {next ? 'Continue' : 'Review & submit'} <i className="fas fa-arrow-right text-xs" aria-hidden="true" />
                </Link>
              </section>
            ) : apps.length === 0 && (
              <section className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary"><i className="fas fa-rocket text-xl" aria-hidden="true" /></span>
                <h2 className="mt-4 text-xl font-bold text-dark">Start your first application</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">Choose the service closest to your project below. It saves as you go, so you can stop and come back any time.</p>
                <a href="#services" className="btn-primary mt-5">Choose a service</a>
              </section>
            )}

            {/* Recent applications */}
            {apps.length > 0 && (
              <section aria-labelledby="recent-title">
                <div className="mb-4 flex items-center justify-between">
                  <h2 id="recent-title" className="text-xl font-bold text-dark">Recent applications</h2>
                  <Link to="/apply/applications" className="text-sm font-semibold text-primary-dark hover:underline">View all ({apps.length})</Link>
                </div>
                <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
                  {apps.slice(0, 5).map((a) => (
                    <li key={a.ref} className="flex items-center gap-4 px-4 py-4 sm:px-5">
                      <ProgressRing app={a} size={44} />
                      <Link to={`/apply/${a.ref}`} className="group min-w-0 flex-1">
                        <span className="block truncate font-semibold text-dark group-hover:underline">{a.data.problemTitle || 'Untitled project'}</span>
                        <span className="block truncate text-sm text-muted">{program(a.program).title} · #{a.ref} · {fmtDate(a.updatedAt)}</span>
                      </Link>
                      <span className="hidden sm:block"><StatusBadge status={a.status} stage={a.stage} /></span>
                      <AppActions app={a} onStop={setStopping} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* What happens after you apply */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6" aria-labelledby="how-title">
              <h2 id="how-title" className="text-xl font-bold text-dark">How it works</h2>
              <ol className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {JOURNEY.map((j, i) => (
                  <li key={j.title} className="relative">
                    <span className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dark text-white"><i className={`fas ${j.icon} text-sm`} aria-hidden="true" /></span>
                      {i < JOURNEY.length - 1 && <span className="hidden h-px flex-1 border-t-2 border-dashed border-gray-200 xl:block" aria-hidden="true" />}
                    </span>
                    <p className="mt-3 font-bold text-dark"><span className="text-primary">{i + 1}.</span> {j.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{j.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Side column */}
          <aside className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="act-title">
              <h2 id="act-title" className="font-bold text-dark">Recent activity</h2>
              {events.length === 0 ? <p className="mt-3 text-sm text-muted">Nothing yet. Your activity will show here.</p> : (
                <ol className="relative mt-4 space-y-4 before:absolute before:bottom-2 before:left-[0.95rem] before:top-2 before:w-px before:bg-gray-200">
                  {events.map((e, i) => (
                    <li key={i} className="relative flex gap-3">
                      <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-gray-200 ${e.tone}`}><i className={`fas ${e.icon} text-xs`} aria-hidden="true" /></span>
                      <Link to={`/apply/${e.ref}`} className="min-w-0 text-sm text-dark hover:underline">
                        <span className="line-clamp-2">{e.text}</span>
                        <span className="block text-xs text-muted">{fmtDate(e.at)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section className="rounded-2xl bg-dark p-5 text-white" aria-labelledby="help-title">
              <h2 id="help-title" className="font-bold">Need help?</h2>
              <p className="mt-1 text-sm text-white/70">Questions about a service or your application.</p>
              <ul className="mt-4 space-y-2">
                {HELP.map((h) => {
                  const inner = <><i className={`${h.brand ? 'fab' : 'fas'} ${h.icon} w-5 text-primary`} aria-hidden="true" /><span className="font-semibold">{h.title}</span></>
                  const cls = 'flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5 text-sm hover:bg-white/10'
                  return <li key={h.title}>{h.to ? <Link to={h.to} className={cls}>{inner}</Link> : <a href={h.href} target={h.external ? '_blank' : undefined} rel={h.external ? 'noopener noreferrer' : undefined} className={cls}>{inner}</a>}</li>
                })}
              </ul>
            </section>
          </aside>
        </div>

        <Services apps={apps} />
      </div>

      {stopping && <StopDialog app={stopping} onClose={() => setStopping(null)}
        onDeleted={(ref) => { setApps((l) => l.filter((a) => a.ref !== ref)); setStopping(null) }}
        onWithdrawn={(a) => { setApps((l) => l.map((x) => x.ref === a.ref ? a : x)); setStopping(null) }} />}
    </div>
  )
}

// Short examples for each area, taken from its description.
const EXAMPLES = {
  business: ['Sales', 'Operations', 'Going online'],
  education: ['Learning platforms', 'Student records', 'Fees'],
  health: ['Patient records', 'Appointments', 'Pharmacy'],
  ngo: ['Beneficiary data', 'Donor reports', 'Outreach'],
  agriculture: ['Farm records', 'Supply', 'Market access'],
  public: ['Digital services', 'Registers', 'Internal tools'],
  youth: ['Ideas', 'Research projects'],
}

/** The services people can apply for, with what each covers and what they already have in it. */
function Services({ apps }) {
  const areas = PROGRAMS.filter((p) => p.id !== 'other')
  const other = PROGRAMS.find((p) => p.id === 'other')
  const mineIn = (id) => apps.filter((a) => a.program === id)
  const facts = [
    { icon: 'fa-list-check', text: `${TASKS.length} short tasks` },
    { icon: 'fa-floppy-disk', text: 'Saves as you go' },
    { icon: 'fa-calendar-check', text: 'Open all year' },
  ]
  return (
    <section id="services" className="scroll-mt-24 pt-6" aria-labelledby="svc-title">
      <div>
        {/* Heading */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Services</p>
            <h2 id="svc-title" className="mt-2 font-heading text-3xl font-black leading-tight text-dark md:text-[2.1rem]">Start a new application</h2>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">
              Pick the area closest to your project. There is no deadline, and you can have more than one application at a time.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 lg:justify-end">
            {facts.map((f) => (
              <li key={f.text} className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-dark shadow-[0_4px_14px_-8px_rgba(19,35,45,0.35)]">
                <i className={`fas ${f.icon} text-primary`} aria-hidden="true" /> {f.text}
              </li>
            ))}
          </ul>
        </div>

        {/* Areas */}
        <ul className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {areas.map((p, i) => <AreaCard key={p.id} p={p} n={i + 1} mine={mineIn(p.id)} />)}
          {other && (
            <li className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-[#13232D] p-6 text-white md:p-7">
              <div>
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/10 text-lg text-primary"><i className={`fas ${other.icon}`} aria-hidden="true" /></span>
                <h3 className="mt-5 font-heading text-[1.08rem] font-bold">Not sure which area fits?</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{other.desc}</p>
                {mineIn('other').length > 0 && <p className="mt-3 text-xs font-semibold text-white/60">You have {mineIn('other').length} here · <Link to="/apply/applications" className="underline hover:text-white">view</Link></p>}
              </div>
              <Link to={`/apply/new/${other.id}`} className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-[#13232D] transition-colors hover:bg-white ">
                Start an open application
              </Link>
            </li>
          )}
        </ul>

        {/* What you can ask for */}
        <div className="mt-5 flex flex-col gap-5 rounded-2xl bg-white px-6 py-7 shadow-[0_10px_30px_-18px_rgba(19,35,45,0.35)] md:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="lg:max-w-sm">
            <h3 className="font-heading text-lg font-bold text-dark">What you can ask us for</h3>
            <p className="mt-1 text-sm text-muted">In any area, you choose the kind of help in the application. Pick one or several.</p>
          </div>
          <ul className="flex flex-wrap gap-2 lg:max-w-2xl lg:justify-end">
              {HELP_KINDS.map((h) => (
                <li key={h} className="rounded-lg bg-[#F5F1EC] px-3 py-1.5 text-sm font-medium text-dark">{h}</li>
              ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function AreaCard({ p, n, mine }) {
  const first = mine[0]
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl bg-white p-6 shadow-[0_10px_30px_-18px_rgba(19,35,45,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-22px_rgba(19,35,45,0.5)] md:p-7">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
      <div className="flex items-start justify-between">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#FFF1E7] text-lg text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white">
          <i className={`fas ${p.icon}`} aria-hidden="true" />
        </span>
        <span className="font-heading text-sm font-bold tabular-nums text-gray-300 transition-colors group-hover:text-primary/60" aria-hidden="true">{String(n).padStart(2, '0')}</span>
      </div>
      <h3 className="mt-5 font-heading text-[1.08rem] font-bold leading-snug text-dark">
        {/* The title link covers the whole card. */}
        <Link to={`/apply/new/${p.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-focus-within:text-primary">
          {p.title}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{p.desc}</p>
      {EXAMPLES[p.id] && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="For example">
          {EXAMPLES[p.id].map((e) => <li key={e} className="rounded-md bg-gray-100 px-2 py-1 text-[0.72rem] font-medium text-dark/70">{e}</li>)}
        </ul>
      )}
      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-primary-dark transition-colors group-hover:text-primary">Start application</span>
        {first && (
          <Link to={mine.length === 1 ? `/apply/${first.ref}` : '/apply/applications'}
            className="relative z-10 rounded-full bg-[#13232D]/[0.06] px-2.5 py-1 text-[0.7rem] font-semibold text-dark hover:bg-[#13232D] hover:text-white">
            {mine.length === 1 ? 'You have 1' : `You have ${mine.length}`} · view
          </Link>
        )}
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-primary opacity-0 group-focus-within:opacity-100" />
    </li>
  )
}
