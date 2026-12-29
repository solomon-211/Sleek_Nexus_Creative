// One application: the overview with its task list (/apply/:ref), one task
// (/apply/:ref/task/:taskId) and review & submit (/apply/:ref/review).
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  TASKS, FORM_TASKS, ORG_TYPES, ORG_SIZES, HELP_KINDS, TIMELINES, BUDGETS, HEARD,
  program, getApplication, saveApplication, submitApplication, canWithdraw, canDelete, canStop, phase,
  taskErrors, taskState, taskTimes, doneCount, allAnswered, withTask, FIELD_LABELS, ID_TYPES, stage as stageOf, fileSize,
} from '../../lib/applications'
import { Field, PortalLoading, Notice } from './ui'
import { StatusBadge, StageCard, FilesField, SaveNote, DownloadPdf } from './parts'
import { StopDialog } from './manage'
import { inputClass, fmtDate } from './helpers'
import { EMAIL } from '../../lib/site'

const stageLabel = (id) => stageOf(id).label

function useApplication(ref) {
  const [app, setApp] = useState(undefined)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    let live = true
    getApplication(ref).then((a) => {
      if (!live) return
      // An old-style ID (SNC-2026-F2SMH) opens under its new number.
      if (a && a.ref !== ref) navigate(pathname.replace(ref, a.ref), { replace: true })
      setApp(a)
    }).catch((e) => live && (setError(e.message), setApp(null)))
    return () => { live = false }
  }, [ref]) // eslint-disable-line react-hooks/exhaustive-deps -- only reload when the ID changes
  return { app, setApp, error }
}

function NotFound({ error }) {
  return (
    <div className="container-page py-20 text-center">
      <h1 className="font-heading text-2xl font-black uppercase text-dark">Application not found</h1>
      <p className="mt-3 text-muted">{error || 'It may have been deleted, or it belongs to another account.'}</p>
      <Link to="/apply/applications" className="btn-secondary mt-6">Back to my applications</Link>
    </div>
  )
}

function Progress({ app, className = '' }) {
  const done = doneCount(app)
  return (
    <div className={className}>
      <p className="text-sm font-semibold text-dark">{done} of {TASKS.length} tasks complete</p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={TASKS.length} aria-valuenow={done}>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done / TASKS.length) * 100}%` }} />
      </div>
    </div>
  )
}

function StateIcon({ state }) {
  if (state === 'done') return <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white"><i className="fas fa-check" aria-hidden="true" /><span className="sr-only">Complete</span></span>
  if (state === 'started') return <span className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-emerald-600"><span className="h-full w-full rounded-full" style={{ background: 'linear-gradient(to top, #059669 50%, transparent 50%)' }} /><span className="sr-only">Started</span></span>
  return <span className="block h-9 w-9 rounded-full border-2 border-dashed border-gray-300"><span className="sr-only">Not started</span></span>
}

function MoreMenu({ app, onStop }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  const item = 'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50'
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="More actions" aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full text-dark hover:bg-gray-100">
        <i className="fas fa-ellipsis" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          <button role="menuitem" type="button" className={`${item} text-dark`}
            onClick={() => { navigator.clipboard?.writeText(app.ref); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            <i className="fas fa-copy w-4 text-muted" aria-hidden="true" /> {copied ? 'Copied' : 'Copy application ID'}
          </button>
          <Link role="menuitem" to={`/apply/${app.ref}/review`} className={`${item} text-dark`}>
            <i className="fas fa-eye w-4 text-muted" aria-hidden="true" /> Preview
          </Link>
          {canStop(app) && (
            <button role="menuitem" type="button" className={`${item} border-t border-gray-100 text-red-600 hover:bg-red-50`} onClick={() => { setOpen(false); onStop() }}>
              <i className="fas fa-trash-can w-4" aria-hidden="true" /> {app.status === 'draft' ? 'Delete draft' : canDelete(app) ? 'Delete application' : 'Withdraw or delete'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Left column: progress, Review / Submit. */
function SideCard({ app }) {
  const ready = allAnswered(app)
  return (
    <aside className="card-still h-fit p-6 lg:sticky lg:top-[5.5rem]">
      <Progress app={app} />
      <p className="mt-4 text-sm text-muted">Last edited: {fmtDate(app.updatedAt)}</p>
      {app.status === 'submitted' ? (
        <>
          <p className="mt-2 text-sm text-muted">Submitted: {fmtDate(app.submittedAt)}</p>
          <div className="mt-3"><StatusBadge status={app.status} stage={app.stage} /></div>
          <Link to={`/apply/${app.ref}/review`} className="btn-secondary mt-5 w-full">View application</Link>
        </>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link to={`/apply/${app.ref}/review`} className="btn-secondary">Review</Link>
          {ready
            ? <Link to={`/apply/${app.ref}/review#submit`} className="btn-primary">Submit</Link>
            : <span className="inline-flex cursor-not-allowed items-center justify-center rounded-md bg-gray-200 px-5 py-2.5 text-[0.95rem] font-semibold text-gray-500" title="Finish tasks 1 to 5 first">Submit</span>}
        </div>
      )}
      <p className="mt-4 text-sm text-muted">Deadline: none, open all year</p>
    </aside>
  )
}

function Header({ app, tab, setTab, onStop }) {
  const p = program(app.program)
  return (
    <div className="card-still px-6 pt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted">
            <Link to="/apply/applications" className="hover:underline">My applications</Link>
            <i className="fas fa-chevron-right mx-1.5 text-[0.6rem]" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5"><i className={`fas ${p.icon} text-primary`} aria-hidden="true" /> {p.title}</span>
          </p>
          <h1 className="mt-2 font-heading text-2xl font-black text-dark">{app.data.problemTitle || 'Untitled project'}</h1>
          <p className="mt-0.5 font-mono text-sm tracking-wider text-muted">#{app.ref}</p>
          <div className="mt-2"><StatusBadge status={app.status} stage={app.stage} /></div>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/apply/${app.ref}/review`} className="hidden items-center gap-2 text-sm font-semibold text-dark hover:underline sm:inline-flex">
            <i className="fas fa-eye text-muted" aria-hidden="true" /> Preview
          </Link>
          <MoreMenu app={app} onStop={onStop} />
        </div>
      </div>
      <div className="mt-5 flex justify-center gap-8" role="tablist">
        {['application', 'activity'].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`border-b-[3px] pb-3 text-sm font-bold uppercase tracking-wider transition-colors ${tab === t ? 'border-primary text-dark' : 'border-transparent text-muted hover:text-dark'}`}>
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

function Activity({ app }) {
  const events = [
    { at: app.createdAt, icon: 'fa-file-circle-plus', text: 'Application started' },
    ...FORM_TASKS.flatMap((t) => {
      const { doneAt, editedAt } = taskTimes(app, t.id)
      return [
        doneAt && { at: doneAt, icon: 'fa-circle-check', text: `Completed “${t.title}”` },
        editedAt && editedAt !== doneAt && { at: editedAt, icon: 'fa-pen', text: `Edited “${t.title}”` },
      ].filter(Boolean)
    }),
    app.submittedAt && { at: app.submittedAt, icon: 'fa-paper-plane', text: 'Submitted to the SNC team' },
    app.stageAt && app.stage && app.stage !== 'received' && { at: app.stageAt, icon: 'fa-flag', text: `Status: ${stageLabel(app.stage)}${app.teamMessage ? ' · message from the team' : ''}` },
  ].filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  return (
    <ol className="card-still divide-y divide-gray-100">
      {events.map((e, i) => (
        <li key={i} className="flex items-center gap-4 px-6 py-4">
          <i className={`fas ${e.icon} w-5 text-center text-primary`} aria-hidden="true" />
          <span className="flex-1 text-dark">{e.text}</span>
          <span className="text-sm text-muted">{fmtDate(e.at)}</span>
        </li>
      ))}
    </ol>
  )
}

export function Overview() {
  const { ref } = useParams()
  const { app, setApp, error } = useApplication(ref)
  const [tab, setTab] = useState('application')
  const [stopping, setStopping] = useState(false)
  const navigate = useNavigate()
  if (app === undefined) return <PortalLoading />
  if (!app) return <NotFound error={error} />

  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
      <SideCard app={app} />
      <div className="min-w-0 space-y-6">
        <Header app={app} tab={tab} setTab={setTab} onStop={() => setStopping(true)} />
        {stopping && <StopDialog app={app} onClose={() => setStopping(false)}
          onDeleted={() => navigate('/apply/applications', { replace: true })}
          onWithdrawn={(a) => { setApp(a); setStopping(false) }} />}
        {app.status === 'submitted' && tab === 'application' && <StageCard app={app} />}
        {tab === 'activity' ? <Activity app={app} /> : (
          <section>
            <h2 className="mb-4 text-2xl font-semibold text-dark">Your tasks</h2>
            <ol className="card-still divide-y divide-gray-100 overflow-hidden">
              {TASKS.map((t, i) => {
                const state = taskState(t, app)
                const times = taskTimes(app, t.id)
                const sub = t.id === 'review'
                  ? (app.status === 'submitted' ? `Submitted on: ${fmtDate(app.submittedAt)}` : t.desc)
                  : state === 'done' ? `Completed on: ${fmtDate(times.doneAt ?? times.editedAt ?? app.createdAt)}`
                  : state === 'started' ? `Last edited: ${fmtDate(times.editedAt ?? app.createdAt)}` : t.desc
                const to = t.id === 'review' ? `/apply/${app.ref}/review` : `/apply/${app.ref}/task/${t.id}`
                return (
                  <li key={t.id}>
                    <Link to={to} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50 sm:px-6">
                      <StateIcon state={state} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-dark group-hover:underline">{i + 1}. {t.title}</span>
                        <span className="block text-sm text-muted">{sub}</span>
                      </span>
                      <i className="fas fa-chevron-right text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        )}
        <StopPanel app={app} onStop={() => setStopping(true)} />
      </div>
    </div>
  )
}

/** At the foot of an application: the way out for someone who does not want to continue. */
function StopPanel({ app, onStop }) {
  const p = phase(app)
  const text = p === 'draft' ? 'Changed your mind? Delete this draft and everything in it. The SNC team never saw it.'
    : canWithdraw(app) ? 'No longer need this help? Withdraw it so the team stops reviewing it, and delete it if you wish.'
    : canDelete(app) ? 'This application is closed. You can delete it and its files from our system.'
    : 'This project has been accepted, so it cannot be deleted here. Contact the SNC team to change or stop it.'
  return (
    <section className="rounded-2xl border border-red-200 bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-6" aria-labelledby="stop-heading">
      <div>
        <h2 id="stop-heading" className="font-bold text-dark">Stop this application</h2>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
      {canStop(app) ? (
        <button type="button" onClick={onStop} className="mt-4 inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white sm:mt-0">
          <i className="fas fa-trash-can" aria-hidden="true" /> {p === 'draft' ? 'Delete draft' : canDelete(app) ? 'Delete application' : 'Withdraw or delete'}
        </button>
      ) : (
        <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Application ${app.ref}`)}`} className="btn-secondary mt-4 shrink-0 sm:mt-0">Contact the team</a>
      )}
    </section>
  )
}

// ── The questions of each task ───────────────────────────────────────────────
function Text({ f, label, v, set, errors, optional, hint, type = 'text', placeholder, autoComplete }) {
  return (
    <Field id={f} label={label} error={errors[f]} optional={optional} hint={hint}>
      <input id={f} type={type} value={v[f] ?? ''} onChange={(e) => set(f, e.target.value)} placeholder={placeholder}
        autoComplete={autoComplete} className={inputClass(errors[f])} />
    </Field>
  )
}
function Area({ f, label, v, set, errors, optional, hint, rows = 5, placeholder, max = 1500 }) {
  const n = (v[f] ?? '').length
  return (
    <Field id={f} label={label} error={errors[f]} optional={optional} hint={hint}>
      <textarea id={f} rows={rows} value={v[f] ?? ''} onChange={(e) => set(f, e.target.value)} placeholder={placeholder}
        maxLength={max} aria-describedby={`${f}-count`} className={`${inputClass(errors[f])} resize-y`} />
      <p id={`${f}-count`} className={`mt-1 text-right text-xs ${n > max * 0.9 ? 'text-amber-700' : 'text-muted'}`}>{n} / {max}</p>
    </Field>
  )
}
function Choice({ f, label, options, v, set, errors, optional }) {
  return (
    <Field id={f} label={label} error={errors[f]} optional={optional}>
      <select id={f} value={v[f] ?? ''} onChange={(e) => set(f, e.target.value)} className={inputClass(errors[f])}>
        <option value="">Choose one…</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </Field>
  )
}

function Questions({ task, v, set, errors, appRef, locked }) {
  const p = { v, set, errors }
  switch (task.id) {
    case 'you': return (
      <div className="grid gap-5 sm:grid-cols-2">
        <Text f="name" label="Full name" autoComplete="name" {...p} />
        <Text f="email" label="Email" type="email" autoComplete="email" hint="We reply here." {...p} />
        <Choice f="idType" label="ID type" options={ID_TYPES} {...p} />
        <Text f="idNumber" label="ID number" autoComplete="off" hint="Shown only to you and the SNC team." placeholder="As written on your ID" {...p} />
        <Text f="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" optional {...p} />
        <Text f="role" label="Your role" placeholder="e.g. Owner, Head teacher, Programme officer" optional {...p} />
      </div>
    )
    case 'org': return (
      <div className="grid gap-5 sm:grid-cols-2">
        <Text f="org" label="Organisation name" autoComplete="organization" hint="Leave empty if you are applying for yourself." optional {...p} />
        <Choice f="orgType" label="Type" options={ORG_TYPES} {...p} />
        <Text f="sector" label="Field or discipline" placeholder="e.g. Retail, Primary education, Maternal health" optional {...p} />
        <Choice f="size" label="Size" options={ORG_SIZES} optional {...p} />
        <Text f="location" label="Location" placeholder="City, country" optional {...p} />
        <Text f="site" label="Website or social page" placeholder="https://" optional {...p} />
      </div>
    )
    case 'problem': return (
      <div className="space-y-5">
        <Text f="problemTitle" label="Your project in one line" placeholder="e.g. A digital patient record system for our clinic" {...p} />
        <Area f="problem" label="Describe the project" hint="What you want to build or change, why, and what happens today without it." rows={6} {...p} />
        <Area f="affected" label="Who is it for?" rows={3} optional {...p} />
        <Area f="tried" label="What has been done so far?" rows={3} optional {...p} />
        <FilesField appRef={appRef} files={v.files ?? []} onChange={(list) => set('files', list)} disabled={locked} />
      </div>
    )
    case 'goals': return (
      <div className="space-y-5">
        <Area f="goal" label="What result do you expect?" hint="When the project is done, what should be different for you, your team or your customers?" rows={5} {...p} />
        <fieldset>
          <legend className="mb-1.5 block text-sm font-semibold text-dark">What are you looking for? <span className="font-normal text-muted">(choose any)</span></legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {HELP_KINDS.map((k) => {
              const on = (v.help ?? []).includes(k)
              return (
                <button key={k} type="button" aria-pressed={on}
                  onClick={() => set('help', on ? v.help.filter((x) => x !== k) : [...(v.help ?? []), k])}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${on ? 'border-dark bg-dark text-white' : 'border-gray-200 bg-white text-dark hover:border-dark'}`}>
                  {on && <i className="fas fa-check mr-1.5 text-xs" aria-hidden="true" />}{k}
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>
    )
    case 'plan': return (
      <div className="grid gap-5 sm:grid-cols-2">
        <Choice f="timeline" label="When do you need it?" options={TIMELINES} {...p} />
        <Choice f="budget" label="Budget" options={BUDGETS} optional {...p} />
        <Choice f="heard" label="How did you hear about SNC?" options={HEARD} optional {...p} />
        <div className="sm:col-span-2"><Area f="notes" label="Anything else we should know?" rows={3} optional {...p} /></div>
      </div>
    )
    default: return null
  }
}

export function TaskPage() {
  const { ref, taskId } = useParams()
  const { app, error } = useApplication(ref)
  const idx = FORM_TASKS.findIndex((t) => t.id === taskId)
  if (app === undefined) return <PortalLoading />
  if (!app || idx < 0) return <NotFound error={error} />
  return <TaskForm key={taskId} app={app} idx={idx} />
}

function TaskForm({ app: initial, idx }) {
  const task = FORM_TASKS[idx]
  const navigate = useNavigate()
  const [app, setApp] = useState(initial) // the last saved copy
  const saved = useRef(initial)
  const dirty = useRef(false)
  const [v, setV] = useState(initial.data)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [note, setNote] = useState({ kind: 'idle' })
  const locked = app.status === 'submitted'
  const set = (f, val) => { dirty.current = true; setV((d) => ({ ...d, [f]: val })); setErrors((e) => ({ ...e, [f]: undefined })) }
  const answersOf = (d) => Object.fromEntries(task.fields.map((f) => [f, d[f]]))

  // Autosave: a moment after the last change.
  useEffect(() => {
    if (!dirty.current || locked) return
    const timer = setTimeout(async () => {
      setNote({ kind: 'saving' })
      try {
        const next = await saveApplication(saved.current.ref, withTask(saved.current, task, answersOf(v)))
        saved.current = next
        dirty.current = false
        setApp(next)
        setNote({ kind: 'saved', at: next.updatedAt })
      } catch (err) { setNote({ kind: 'error', msg: err.message }) }
    }, 1200)
    return () => clearTimeout(timer)
    // answersOf only reads `task`, which is fixed for this form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, locked, task])

  // Closing the tab with changes not yet saved asks first.
  useEffect(() => {
    const warn = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  async function save(next) {
    const answers = answersOf(v)
    const errs = taskErrors(task, { ...saved.current.data, ...answers })
    if (next !== 'leave' && Object.keys(errs).length) {
      setErrors(errs)
      document.getElementById(Object.keys(errs)[0])?.focus()
      return
    }
    setBusy(true); setSaveError('')
    try {
      saved.current = await saveApplication(saved.current.ref, withTask(saved.current, task, answers))
      dirty.current = false
      const after = FORM_TASKS[idx + 1]
      navigate(next === 'leave' ? `/apply/${app.ref}` : after ? `/apply/${app.ref}/task/${after.id}` : `/apply/${app.ref}/review`)
    } catch (err) { setSaveError(err.message); setBusy(false) }
  }

  const state = taskState(task, app)
  const times = taskTimes(app, task.id)
  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
      <TaskSidebar app={app} activeId={task.id} />
      <form className="card-still min-w-0 overflow-hidden" onSubmit={(e) => { e.preventDefault(); save('next') }} noValidate>
        <header className="flex items-center gap-4 border-b border-gray-100 px-6 py-5 md:px-8">
          <StateIcon state={state} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Task {idx + 1} of {TASKS.length}</p>
            <h1 className="font-heading text-xl font-black uppercase text-dark md:text-2xl">{task.title}</h1>
            <p className={`text-sm ${state === 'done' ? 'font-semibold text-emerald-700' : 'text-muted'}`}>
              {state === 'done' ? `Completed on ${fmtDate(times.doneAt ?? times.editedAt ?? app.createdAt)}`
                : state === 'started' ? `Not complete yet · last edited ${fmtDate(times.editedAt ?? app.createdAt)}`
                : task.desc}
            </p>
          </div>
        </header>
        <div className="p-6 md:p-8">
          <fieldset disabled={locked || busy}>
            <Questions task={task} v={v} set={set} errors={errors} appRef={app.ref} locked={locked} />
          </fieldset>
          {saveError && <div className="mt-5"><Notice>{saveError}</Notice></div>}
          {locked ? (
            <p className="mt-7 text-sm text-muted">This application has been submitted, so it can no longer be changed.</p>
          ) : (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-6">
              <div className="flex flex-col gap-1">
                <button type="button" onClick={() => save('leave')} disabled={busy} className="self-start text-sm font-semibold text-dark underline-offset-2 hover:underline">
                  Save draft and come back later
                </button>
                <SaveNote state={note} />
              </div>
              <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
                {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Saving…</>
                  : <><i className="fas fa-check" aria-hidden="true" /> {state === 'done' ? 'Save and continue' : 'Mark as complete'}</>}
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  )
}

/** Left column on a task: back link, reference, all tasks with their state, progress. */
function TaskSidebar({ app, activeId }) {
  const p = program(app.program)
  return (
    <aside className="card-still h-fit overflow-hidden print:hidden lg:sticky lg:top-[5.5rem]">
      <Link to={`/apply/${app.ref}`} className="flex items-center justify-center gap-2 border-b border-gray-100 py-4 text-sm font-semibold text-dark hover:bg-gray-50">
        <i className="fas fa-chevron-left text-xs" aria-hidden="true" /> Back to application
      </Link>
      <div className="border-b border-gray-100 px-5 py-4">
        <Link to="/apply" className="text-sm font-semibold text-primary-dark underline underline-offset-2 hover:text-dark">{p.title}</Link>
        <p className="mt-2 text-lg font-bold tracking-wide text-dark">{app.ref}</p>
        <p className="mt-1 text-sm text-dark"><span className="font-bold">ID:</span> {app.ref}</p>
      </div>
      <ol className="divide-y divide-gray-100">
        {TASKS.map((t) => {
          const active = t.id === activeId
          const to = t.id === 'review' ? `/apply/${app.ref}/review` : `/apply/${app.ref}/task/${t.id}`
          return (
            <li key={t.id}>
              <Link to={to} aria-current={active ? 'step' : undefined}
                className={`flex items-center gap-3 border-l-4 px-4 py-3 text-sm transition-colors ${active ? 'border-primary bg-primary/5 font-bold text-dark' : 'border-transparent text-dark hover:bg-gray-50'}`}>
                <span className="scale-[0.8]"><StateIcon state={taskState(t, app)} /></span>
                <span className="flex-1">{t.title}</span>
                {active && <i className="fas fa-chevron-right text-xs text-primary" aria-hidden="true" />}
              </Link>
            </li>
          )
        })}
      </ol>
      <div className="border-t border-gray-100 p-5">
        <Progress app={app} />
        <p className="mt-3 text-xs text-muted">Last edited: {fmtDate(app.updatedAt)}</p>
      </div>
    </aside>
  )
}

// ── Review & submit ──────────────────────────────────────────────────────────

export function ReviewPage() {
  const { ref } = useParams()
  const { app, setApp, error } = useApplication(ref)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sendError, setSendError] = useState('')
  const [consentError, setConsentError] = useState('')
  if (app === undefined) return <PortalLoading />
  if (!app) return <NotFound error={error} />
  const submitted = app.status === 'submitted'
  const ready = allAnswered(app)

  async function submit() {
    if (!consent) { setConsentError('Please tick this box to submit'); return }
    setBusy(true); setSendError('')
    try {
      const reviewTask = TASKS.find((t) => t.id === 'review')
      await saveApplication(app.ref, withTask(app, reviewTask, { consent: true }))
      setApp(await submitApplication(app.ref))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) { setSendError(err.message || 'We could not send it. Please try again.') } finally { setBusy(false) }
  }

  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
      <TaskSidebar app={app} activeId="review" />
      <div className="min-w-0">
      {submitted && (
        <div className="card-still mb-4 flex gap-4 border-emerald-200 bg-emerald-50/60 p-6">
          <i className="fas fa-circle-check mt-0.5 text-2xl text-emerald-600" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-bold text-dark">Application submitted</h1>
            <p className="mt-1 text-sm text-muted">Thank you. The SNC team has your application <strong className="text-dark">{app.ref}</strong> and will reply to <strong className="text-dark">{app.data.email}</strong>. Quote your application ID if you contact us about it.</p>
          </div>
        </div>
      )}

      <div className="card-still p-6 md:p-8">
        {!submitted && <>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Task {TASKS.length} of {TASKS.length}</p>
          <h1 className="mt-1 font-heading text-2xl font-black uppercase text-dark">Review & submit</h1>
          <p className="mt-1 text-muted">Check your answers. You can still change anything until you submit.</p>
        </>}
        <div className={`${submitted ? '' : 'mt-6'} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-muted">{program(app.program).title} · {app.ref}{submitted && ` · submitted ${fmtDate(app.submittedAt)}`}</p>
          <DownloadPdf app={app} />
        </div>

        <div className="mt-4 space-y-6">
          {FORM_TASKS.map((t, i) => {
            const errs = taskErrors(t, app.data)
            const missing = Object.keys(errs).length > 0
            return (
              <section key={t.id} className="rounded-2xl border border-gray-200 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-bold text-dark">{i + 1}. {t.title}</h2>
                  {!submitted && <Link to={`/apply/${app.ref}/task/${t.id}`} className="text-sm font-semibold text-primary-dark underline-offset-2 hover:underline print:hidden">{missing ? 'Finish' : 'Change'}</Link>}
                </div>
                {missing && <p className="mt-2 text-sm text-red-600"><i className="fas fa-circle-exclamation mr-1.5" aria-hidden="true" />Not finished yet</p>}
                <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[10rem_1fr]">
                  {t.fields.filter((f) => app.data[f] && String(app.data[f]).length && !(Array.isArray(app.data[f]) && !app.data[f].length)).map((f) => (
                    <div key={f} className="contents">
                      <dt className="text-muted">{FIELD_LABELS[f]}</dt>
                      <dd className="whitespace-pre-line break-words text-dark">
                        {f === 'files'
                          ? <ul className="space-y-1">{app.data.files.map((x) => <li key={x.path}><i className="fas fa-paperclip mr-1.5 text-muted" aria-hidden="true" />{x.name} <span className="text-muted">({fileSize(x.size)})</span></li>)}</ul>
                          : Array.isArray(app.data[f]) ? app.data[f].join(', ') : app.data[f]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )
          })}
        </div>

        {!submitted && (
          <div id="submit" className="mt-8 border-t border-gray-100 pt-6 print:hidden">
            {!ready ? (
              <Notice>Finish the tasks marked “Not finished yet” before submitting.</Notice>
            ) : (
              <>
                <label className="flex items-start gap-3 text-sm text-dark">
                  <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setConsentError('') }} className="mt-0.5 h-4 w-4 accent-primary" />
                  <span>The information above is correct, and SNC may contact me about this application. See our <Link to="/privacy" className="underline">privacy policy</Link>.</span>
                </label>
                {consentError && <p className="mt-1.5 text-sm text-red-600" role="alert">{consentError}</p>}
                {sendError && <div className="mt-4"><Notice>{sendError}</Notice></div>}
                <p className="mt-4 text-sm text-muted">Once submitted, the application is locked and can no longer be changed.</p>
                <button type="button" onClick={submit} disabled={busy} className="btn-primary mt-4 disabled:opacity-60">
                  {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Submitting…</> : <><i className="fas fa-paper-plane" aria-hidden="true" /> Submit application</>}
                </button>
              </>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  )
}
