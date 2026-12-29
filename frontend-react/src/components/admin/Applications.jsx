// Admin dashboard → Applications: everything applicants have started or sent
// through the /apply portal. Admins can read every row (Row Level Security in
// backend/supabase/004_applications.sql); applicants only ever see their own.
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/admin-api'
import { FORM_TASKS, TASKS, FIELD_LABELS, PROGRAMS, STAGES, COLS, program, doneCount, fromRow, fileSize, stage as stageOf } from '../../lib/applications'
import { OpenFile, DownloadPdf } from '../../pages/apply/parts'
import { downloadCsv } from '../../lib/applications-csv'

const fmt = (iso) => iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
const waNumber = (phone) => { const d = (phone || '').replace(/\D/g, ''); return d.length >= 8 ? d : null }

const PILL = { received: 'bg-primary text-white', in_review: 'bg-dark text-white', shortlisted: 'bg-amber-500 text-white', accepted: 'bg-green-600 text-white', declined: 'bg-gray-400 text-white' }
function Pill({ status, stage }) {
  return status === 'submitted'
    ? <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-widest ${PILL[stage] ?? PILL.received}`}>{stageOf(stage).label}</span>
    : <span className="whitespace-nowrap rounded-full bg-gray-200 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-widest text-dark">Draft</span>
}

const API = import.meta.env.VITE_API_URL
const NOT_SENT = {
  turned_off: 'Saved. The applicant has turned off email updates, so no email was sent.',
  no_email: 'Saved. No email address on the account, so no email was sent.',
  email_not_set_up: 'Saved. Email is not set up on the server, so no email was sent.',
}

/** Ask the Worker to email the applicant about their new status. Never throws. */
async function emailApplicant(ref) {
  if (!API) return 'Saved. Email is not set up on this site, so no email was sent.'
  try {
    const { data } = await supabase.auth.getSession()
    const res = await fetch(`${API}/applications/${encodeURIComponent(ref)}/notify`, {
      method: 'POST', headers: { Authorization: `Bearer ${data.session?.access_token || ''}` },
    })
    const out = await res.json().catch(() => ({}))
    if (out.sent) return 'Saved and emailed to the applicant.'
    return NOT_SENT[out.reason] || 'Saved, but the email could not be sent. They will still see it in their portal.'
  } catch {
    return 'Saved, but the email could not be sent. They will still see it in their portal.'
  }
}

/** Move a submitted application through review and message the applicant. */
function Review({ app, onSaved }) {
  const [st, setSt] = useState(app.stage || 'received')
  const [msg, setMsg] = useState(app.teamMessage || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState(true)
  const [note, setNote] = useState('')
  const dirty = st !== (app.stage || 'received') || msg.trim() !== (app.teamMessage || '')
  async function save() {
    setBusy(true); setError(''); setNote('')
    const { data, error: e } = await supabase.from('applications')
      .update({ stage: st, team_message: msg.trim() || null }).eq('ref', app.ref).select(COLS).single()
    if (e) { setBusy(false); setError(e.message); return }
    if (email) setNote(await emailApplicant(app.ref))
    setBusy(false)
    onSaved(fromRow(data))
  }
  return (
    <div className="mb-6 rounded-2xl border border-gray-200 p-4">
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">Review</p>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div>
          <label htmlFor="app-stage" className="mb-1.5 block text-xs font-semibold text-dark">Status the applicant sees</label>
          <select id="app-stage" value={st} onChange={(e) => setSt(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30">
            {STAGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="app-msg" className="mb-1.5 block text-xs font-semibold text-dark">Message to the applicant <span className="font-normal text-muted">(shown in their portal)</span></label>
          <textarea id="app-msg" rows={3} maxLength={2000} value={msg} onChange={(e) => setMsg(e.target.value)}
            placeholder="e.g. Thank you. We would like a short call this week to discuss the project."
            className="w-full resize-y rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="text-xs text-muted">
          <p>{app.stageAt ? `Last changed ${fmt(app.stageAt)}` : 'Not reviewed yet'}</p>
          {note && <p role="status" className="mt-1 font-semibold text-dark">{note}</p>}
        </div>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-semibold text-dark">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} className="h-4 w-4 accent-primary" />
          Email the applicant
        </label>
        <button onClick={save} disabled={!dirty || busy} className="btn-primary px-5 py-2 text-sm disabled:opacity-40">{busy ? 'Saving…' : 'Save review'}</button>
      </div>
    </div>
  )
}

function Detail({ app, onClose, onSaved }) {
  const d = app.data
  const first = (d.name || '').split(' ')[0] || 'there'
  const wa = waNumber(d.phone)
  return (
    <div className="card p-6 sm:p-7">
      <div className="mb-1 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted">{program(app.program).title}</p>
          <h2 className="mt-1 font-heading text-2xl font-black leading-tight text-dark">{d.problemTitle || app.ref}</h2>
        </div>
        <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-dark lg:hidden"><i className="fas fa-xmark text-lg" /></button>
      </div>
      <p className="mb-5 text-xs text-muted">
        {app.ref} · <Pill status={app.status} stage={app.stage} /> · {doneCount(app)} of {TASKS.length} tasks ·{' '}
        {app.status === 'submitted' ? `submitted ${fmt(app.submittedAt)}` : `last edited ${fmt(app.updatedAt)}`}
      </p>

      {d.email && (
        <div className="mb-6 flex flex-wrap gap-2">
          <a href={`mailto:${d.email}?subject=${encodeURIComponent(`Your application ${app.ref} to Sleek Nexus Creative`)}&body=${encodeURIComponent(`Hi ${first},\n\n`)}`} className="btn-primary px-4 py-2 text-sm">
            <i className="fas fa-envelope" /> Email
          </a>
          {d.phone && <a href={`tel:${d.phone}`} className="btn-secondary px-4 py-2 text-sm"><i className="fas fa-phone" /> Call</a>}
          {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${first}, this is Sleek Nexus Creative about your application ${app.ref}.`)}`} target="_blank" rel="noopener noreferrer" className="btn-secondary px-4 py-2 text-sm"><i className="fab fa-whatsapp" /> WhatsApp</a>}
          <DownloadPdf app={app} />
        </div>
      )}

      {app.status === 'submitted'
        ? <Review key={app.ref} app={app} onSaved={onSaved} />
        : <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">This is a draft the applicant is still working on. You can review it once it is submitted.</p>}

      <div className="space-y-5">
        {FORM_TASKS.map((t) => {
          const rows = t.fields.filter((f) => (Array.isArray(d[f]) ? d[f].length : String(d[f] ?? '').trim()))
          return (
            <section key={t.id}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">{t.title}</h3>
              {rows.length ? (
                <dl className="divide-y divide-gray-100 rounded-xl bg-gray-50 px-4 text-sm">
                  {rows.map((f) => (
                    <div key={f} className="grid gap-1 py-2.5 sm:grid-cols-[9rem_1fr] sm:gap-4">
                      <dt className="text-muted">{FIELD_LABELS[f]}</dt>
                      <dd className="whitespace-pre-wrap break-words font-medium text-dark">
                        {f === 'files'
                          ? <ul className="space-y-1">{d.files.map((x) => <li key={x.path} className="flex items-center gap-2"><i className="fas fa-paperclip text-muted" /><span className="truncate">{x.name}</span><span className="text-xs text-muted">{fileSize(x.size)}</span><OpenFile file={x} className="text-xs font-semibold text-primary-dark hover:underline" /></li>)}</ul>
                          : Array.isArray(d[f]) ? d[f].join(', ') : d[f]}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="text-sm text-gray-400">Not answered yet</p>}
            </section>
          )
        })}
      </div>
    </div>
  )
}

export default function Applications() {
  const [apps, setApps] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('submitted')
  const [prog, setProg] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let alive = true
    supabase.from('applications').select(COLS).order('updated_at', { ascending: false }).limit(1000)
      .then(({ data, error: e }) => {
        if (!alive) return
        if (e) { setError(/relation .* does not exist|schema cache/i.test(e.message) ? 'The applications table is not set up yet. Run backend/supabase/004_applications.sql in the Supabase SQL Editor.' : e.message); setApps([]) }
        else { setError(''); setApps(data.map(fromRow)) }
      })
    return () => { alive = false }
  }, [reload])

  const counts = useMemo(() => ({
    submitted: apps?.filter((a) => a.status === 'submitted').length ?? 0,
    draft: apps?.filter((a) => a.status === 'draft').length ?? 0,
    all: apps?.length ?? 0,
  }), [apps])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (apps ?? []).filter((a) =>
      (status === 'all' || a.status === status) && (prog === 'all' || a.program === prog) &&
      (!q || [a.ref, a.data.name, a.data.email, a.data.org, a.data.problemTitle, a.data.problem].some((v) => (v || '').toLowerCase().includes(q))))
  }, [apps, status, prog, query])

  const current = visible.find((a) => a.ref === selected) ?? null

  return (
    <>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[['submitted', 'Submitted'], ['draft', 'Drafts in progress'], ['all', 'All applications']].map(([id, label]) => (
          <button key={id} onClick={() => setStatus(id)} aria-pressed={status === id}
            className={`card px-5 py-4 text-left ${status === id ? 'ring-2 ring-primary' : ''}`}>
            <span className="block font-heading text-2xl font-black text-dark">{counts[id]}</span>
            <span className="mt-0.5 block text-xs font-semibold uppercase tracking-widest text-muted">{label}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <i className="fas fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search application ID, name, email, organisation, problem…"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <select value={prog} onChange={(e) => setProg(e.target.value)} aria-label="Program"
          className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30">
          <option value="all">All programs</option>
          {PROGRAMS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button onClick={() => { setApps(null); setReload((n) => n + 1) }} className="btn-secondary px-4 py-2.5 text-sm"><i className="fas fa-rotate" /> Refresh</button>
        <button onClick={() => downloadCsv(visible)} disabled={!visible.length} className="btn-secondary px-4 py-2.5 text-sm disabled:opacity-40"
          title="Download the applications shown below as a spreadsheet">
          <i className="fas fa-file-csv" /> Export CSV ({visible.length})
        </button>
      </div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className={`card overflow-hidden lg:col-span-2 ${current ? 'hidden lg:block' : ''}`}>
          {!apps ? (
            <p className="p-8 text-center text-sm text-muted"><i className="fas fa-spinner fa-spin mr-2" />Loading applications…</p>
          ) : !visible.length ? (
            <p className="p-8 text-center text-sm text-muted">{apps.length ? 'No applications match these filters.' : 'No applications yet. They appear here as soon as someone starts one at /apply.'}</p>
          ) : (
            <ul className="max-h-[70vh] divide-y divide-gray-100 overflow-y-auto">
              {visible.map((a) => (
                <li key={a.ref}>
                  <button onClick={() => setSelected(a.ref)} className={`w-full px-5 py-4 text-left transition-colors ${a.ref === selected ? 'bg-primary/5' : 'hover:bg-gray-50'}`}>
                    <span className="mb-1 flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-semibold text-dark">{a.data.name || a.data.email || a.ref}</span>
                      <Pill status={a.status} stage={a.stage} />
                    </span>
                    <span className="block truncate text-xs text-muted">{[program(a.program).title, a.data.org, a.data.problemTitle].filter(Boolean).join(' · ')}</span>
                    <span className="mt-1 block text-[0.7rem] text-gray-400">{a.ref} · {doneCount(a)}/{TASKS.length} tasks · {fmt(a.status === 'submitted' ? a.submittedAt : a.updatedAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={`lg:col-span-3 ${current ? '' : 'hidden lg:block'}`}>
          {current ? <Detail key={current.ref} app={current} onClose={() => setSelected(null)} onSaved={(u) => setApps((all) => all.map((x) => (x.ref === u.ref ? u : x)))} />
            : <div className="card p-10 text-center text-sm text-muted">Select an application to read it and reply.</div>}
        </div>
      </div>
    </>
  )
}
