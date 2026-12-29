import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { program, listApplications, createApplication, PROGRAMS, FORM_TASKS, taskDone, phase } from '../../lib/applications'
import { useApplicant } from '../../lib/apply-auth'
import { ViewToggle, PortalLoading, Notice } from './ui'
import { useView, fmtDate } from './helpers'
import { StatusBadge } from './parts'
import { ProgressRing, AppActions, StopDialog } from './manage'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'review', label: 'Under review' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'closed', label: 'Closed' },
]
const SORTS = [
  { id: 'edited', label: 'Last edited', by: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)) },
  { id: 'newest', label: 'Newest first', by: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) },
  { id: 'oldest', label: 'Oldest first', by: (a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) },
]
const nextTask = (app) => FORM_TASKS.find((t) => !taskDone(t, app.data))
const title = (a) => a.data.problemTitle || 'Untitled project'

/** One line under the title: what to do, or where it stands. */
function hint(a) {
  const p = phase(a)
  if (p === 'draft') { const n = nextTask(a); return n ? `Next: ${n.title}` : 'Ready to review and submit' }
  if (p === 'review') return `Submitted ${fmtDate(a.submittedAt)}`
  return a.teamMessage ? 'Message from the team' : `Updated ${fmtDate(a.stageAt ?? a.updatedAt)}`
}
const primary = (a) => phase(a) === 'draft'
  ? { to: nextTask(a) ? `/apply/${a.ref}/task/${nextTask(a).id}` : `/apply/${a.ref}/review`, label: nextTask(a) ? 'Continue' : 'Review & submit', solid: true }
  : { to: `/apply/${a.ref}`, label: 'View status', solid: false }

export default function MyApplications() {
  const [apps, setApps] = useState(null)
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.id === params.get('show')) ? params.get('show') : 'all'
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('edited')
  const [view, setView] = useView('applications')
  const [stopping, setStopping] = useState(null)
  const [flash, setFlash] = useState('')
  useEffect(() => { listApplications().then(setApps).catch((e) => { setError(e.message); setApps([]) }) }, [])
  useEffect(() => { if (!flash) return undefined; const t = setTimeout(() => setFlash(''), 5000); return () => clearTimeout(t) }, [flash])
  if (!apps) return <PortalLoading />

  const term = q.trim().toLowerCase()
  const count = (id) => id === 'all' ? apps.length : apps.filter((a) => phase(a) === id).length
  const shown = apps
    .filter((a) => tab === 'all' || phase(a) === tab)
    .filter((a) => !term || `${a.ref} ${title(a)} ${program(a.program).title} ${a.data.org ?? ''}`.toLowerCase().includes(term))
    .sort(SORTS.find((s) => s.id === sort).by)
  const setTab = (id) => setParams(id === 'all' ? {} : { show: id }, { replace: true })

  return (
    <div className="container-page py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted"><Link to="/apply" className="hover:underline">Dashboard</Link> <i className="fas fa-chevron-right mx-1.5 text-[0.6rem]" aria-hidden="true" /> My applications</p>
          <h1 className="mt-1 font-heading text-3xl font-black text-dark">My applications</h1>
          <p className="mt-1 text-sm text-muted">Every application you started, and where it stands.</p>
        </div>
        <Link to="/apply#services" className="btn-primary"><i className="fas fa-plus" aria-hidden="true" /> New application</Link>
      </div>

      {flash && <div className="mt-6"><Notice tone="ok">{flash}</Notice></div>}
      {error && <div className="mt-6"><Notice>{error}</Notice></div>}

      {/* Tabs, search, sort, layout */}
      <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 flex-wrap gap-1" role="tablist" aria-label="Filter by status">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${tab === t.id ? 'bg-dark text-white' : 'text-dark hover:bg-gray-100'}`}>
                {t.label}
                <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.id ? 'bg-white/20' : 'bg-gray-100 text-muted'}`}>{count(t.id)}</span>
              </button>
            ))}
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <label className="relative min-w-[12rem] flex-1 lg:w-64 lg:flex-none">
              <span className="sr-only">Search applications</span>
              <i className="fas fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted" aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by project or ID"
                className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-3 text-sm focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </label>
            <label className="sr-only" htmlFor="app-sort">Sort</label>
            <select id="app-sort" value={sort} onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-dark focus:border-primary focus:outline-none">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <ViewToggle view={view} onChange={setView} />
          </div>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400"><i className="fas fa-folder-open text-xl" aria-hidden="true" /></span>
          <h2 className="mt-4 text-lg font-bold text-dark">{apps.length ? 'Nothing matches' : 'No applications yet'}</h2>
          <p className="mt-2 text-sm text-muted">{apps.length ? 'Try another tab or search.' : 'Choose a service to start your first application. It saves as you go.'}</p>
          {apps.length ? <button type="button" onClick={() => { setQ(''); setTab('all') }} className="btn-secondary mt-6">Show all</button>
            : <Link to="/apply#services" className="btn-primary mt-6">Choose a service</Link>}
        </div>
      ) : view === 'grid' ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((a) => {
            const go = primary(a)
            return (
              <li key={a.ref} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-[0_14px_30px_-20px_rgba(19,35,45,0.45)]">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                    <i className={`fas ${program(a.program).icon} text-primary`} aria-hidden="true" /> {program(a.program).title}
                  </span>
                  <AppActions app={a} onStop={setStopping} />
                </div>
                <div className="mt-2 flex items-center gap-4">
                  <ProgressRing app={a} />
                  <div className="min-w-0">
                    <Link to={`/apply/${a.ref}`} className="line-clamp-2 font-bold text-dark hover:underline">{title(a)}</Link>
                    <p className="mt-0.5 font-mono text-xs tracking-wider text-muted">#{a.ref}</p>
                  </div>
                </div>
                <div className="mb-5 mt-4 flex flex-wrap items-center gap-2">
                  <StatusBadge status={a.status} stage={a.stage} />
                  <span className="text-xs text-muted">{hint(a)}</span>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                  <span className="text-xs text-muted">Edited {fmtDate(a.updatedAt)}</span>
                  <Link to={go.to} className={`${go.solid ? 'btn-primary' : 'btn-secondary'} px-4 py-2 text-sm`}>{go.label}</Link>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-5 py-3 font-semibold">Project</th><th className="px-5 py-3 font-semibold">Service</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Last edited</th><th className="px-5 py-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map((a) => {
                const go = primary(a)
                return (
                  <tr key={a.ref} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <ProgressRing app={a} size={40} />
                        <div className="min-w-0"><Link to={`/apply/${a.ref}`} className="font-semibold text-dark hover:underline">{title(a)}</Link><p className="font-mono text-xs text-muted">#{a.ref}</p></div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-dark">{program(a.program).title}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={a.status} stage={a.stage} /><p className="mt-1 text-xs text-muted">{hint(a)}</p></td>
                    <td className="px-5 py-3.5 text-muted">{fmtDate(a.updatedAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={go.to} className="font-semibold text-primary-dark hover:underline">{go.label}</Link>
                        <AppActions app={a} onStop={setStopping} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {shown.length > 0 && <p className="mt-6 text-center text-sm text-muted">Showing {shown.length} of {apps.length} applications</p>}

      {stopping && <StopDialog app={stopping} onClose={() => setStopping(null)}
        onDeleted={(ref) => { setApps((l) => l.filter((a) => a.ref !== ref)); setStopping(null); setFlash(`Application ${ref} was deleted.`) }}
        onWithdrawn={(a) => { setApps((l) => l.map((x) => x.ref === a.ref ? a : x)); setStopping(null); setFlash(`Application ${a.ref} was withdrawn. You can still delete it from its menu.`) }} />}
    </div>
  )
}

/** /apply/new/:program: starts an application (after log-in) and opens it. */
export function StartApplication() {
  const { program: id } = useParams()
  const { user } = useApplicant()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const valid = PROGRAMS.some((p) => p.id === id)
  const started = useRef(false)
  useEffect(() => {
    // Only once, even when React runs effects twice in development.
    if (!valid || !user || started.current) return
    started.current = true
    createApplication(id, { name: user.name, email: user.email, phone: user.phone, org: user.org })
      .then((app) => navigate(`/apply/${app.ref}`, { replace: true }))
      .catch((e) => setError(e.message))
  }, [id, valid, user, navigate])
  if (!valid) return <Navigate to="/apply" replace />
  if (error) return <div className="container-page max-w-lg py-16"><Notice>{error}</Notice></div>
  return <PortalLoading />
}
