// Larger shared pieces of the /apply portal: the review stage of a submitted
// application, file attachments and the autosave note.
import { useEffect, useRef, useState } from 'react'
import { stage as stageOf, FILE_ACCEPT, FILE_LIMITS, fileProblem, fileSize, uploadFile, removeFile, fileLink } from '../../lib/applications'
import { LIVE } from '../../lib/apply-auth'
import { fmtDate } from './helpers'

const TONE = {
  navy: 'bg-dark/10 text-dark',
  amber: 'bg-amber-50 text-amber-700',
  green: 'bg-emerald-50 text-emerald-700',
  gray: 'bg-gray-100 text-gray-600',
}

/** Draft, or the review stage once submitted. */
export function StatusBadge({ status, stage }) {
  if (status !== 'submitted') {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"><i className="fas fa-pen" aria-hidden="true" /> Draft</span>
  }
  const s = stageOf(stage)
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${TONE[s.tone]}`}><i className={`fas ${s.icon}`} aria-hidden="true" /> {s.label}</span>
}

/** Submitted → Under review → Decision, with the team's message. */
export function StageCard({ app }) {
  const s = stageOf(app.stage)
  const decided = ['accepted', 'declined', 'withdrawn'].includes(s.id)
  const step = decided ? 2 : s.id === 'received' ? 0 : 1
  const steps = [
    { label: 'Submitted', at: app.submittedAt },
    { label: s.id === 'shortlisted' ? 'Shortlisted' : 'Under review' },
    { label: decided ? s.label : 'Decision' },
  ]
  return (
    <section className="card-still p-6" aria-labelledby="stage-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Application status</p>
          <h2 id="stage-title" className="mt-1 text-xl font-bold text-dark">{s.label}</h2>
          <p className="mt-1 text-sm text-muted">{s.text}</p>
        </div>
        <StatusBadge status="submitted" stage={app.stage} />
      </div>

      <ol className="mt-6 grid grid-cols-3 gap-2">
        {steps.map((st, i) => {
          const done = i < step || (i === step && (decided || i === 0))
          const now = i === step
          return (
            <li key={i} className="min-w-0">
              <span className={`block h-1.5 rounded-full ${i <= step ? (['declined', 'withdrawn'].includes(s.id) && i === 2 ? 'bg-gray-400' : 'bg-primary') : 'bg-gray-200'}`} />
              <span className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${now ? 'text-dark' : 'text-muted'}`}>
                {done && <i className="fas fa-check text-[0.65rem] text-primary" aria-hidden="true" />}
                <span className="truncate">{st.label}</span>
              </span>
              {st.at && <span className="block text-[0.7rem] text-muted">{fmtDate(st.at)}</span>}
            </li>
          )
        })}
      </ol>

      {app.teamMessage && (
        <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-dark">
            <i className="fas fa-message text-primary" aria-hidden="true" /> Message from the SNC team
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-dark">{app.teamMessage}</p>
          {app.stageAt && <p className="mt-2 text-xs text-muted">{fmtDate(app.stageAt)}</p>}
        </div>
      )}
    </section>
  )
}


/** Opens an attached file through a short-lived private link. */
export function OpenFile({ file, className = '' }) {
  const [busy, setBusy] = useState(false)
  if (!LIVE) return null
  return (
    <button type="button" disabled={busy} className={className}
      onClick={async () => {
        setBusy(true)
        // Open the tab now (browsers block pop-ups opened after a wait), then point it at the file.
        const tab = window.open('', '_blank')
        try { const url = await fileLink(file.path); if (tab) tab.location.href = url; else window.location.href = url }
        catch { tab?.close() } finally { setBusy(false) }
      }}>
      {busy ? 'Opening…' : 'Open'}
    </button>
  )
}

/** Attach files to an application: business plans, proposals, photos, quotes. */
export function FilesField({ appRef, files = [], onChange, disabled }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)

  async function add(list) {
    setError('')
    let current = [...files]
    setBusy(true)
    for (const file of list) {
      const problem = fileProblem(file, current)
      if (problem) { setError(problem); break }
      try { current = [...current, await uploadFile(appRef, file)]; onChange(current) }
      catch (e) { setError(e.message || `Could not upload ${file.name}.`); break }
    }
    setBusy(false)
  }

  async function remove(f) {
    setError('')
    onChange(files.filter((x) => x.path !== f.path))
    try { await removeFile(f.path) } catch { /* already gone; the list is what counts */ }
  }

  const off = disabled || busy || !LIVE
  return (
    <div>
      <p className="mb-1.5 block text-sm font-semibold text-dark">Attachments <span className="font-normal text-muted">(optional)</span></p>
      <p className="-mt-0.5 mb-2 text-sm text-muted">A business plan, proposal, photos, quotes or anything that explains the project. Up to {FILE_LIMITS.maxFiles} files, 10 MB each.</p>
      <div
        onDragOver={(e) => { e.preventDefault(); if (!off) setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!off) add([...e.dataTransfer.files]) }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors ${over ? 'border-primary bg-primary/5' : 'border-gray-200 bg-gray-50'}`}>
        <i className="fas fa-cloud-arrow-up text-2xl text-primary" aria-hidden="true" />
        {LIVE ? (
          <>
            <p className="mt-2 text-sm text-dark">Drag files here, or</p>
            <button type="button" disabled={off || files.length >= FILE_LIMITS.maxFiles} onClick={() => input.current?.click()}
              className="btn-secondary mt-2 px-4 py-2 text-sm disabled:opacity-50">
              {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Uploading…</> : 'Choose files'}
            </button>
            <p className="mt-2 text-xs text-muted">PDF, Word, Excel, PowerPoint, JPG or PNG</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">Attachments can be added on the live website.</p>
        )}
        <input ref={input} type="file" multiple accept={FILE_ACCEPT} className="sr-only" tabIndex={-1}
          onChange={(e) => { add([...e.target.files]); e.target.value = '' }} />
      </div>
      {error && <p className="mt-2 text-sm text-red-600" role="alert">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {files.map((f) => (
            <li key={f.path} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <i className={`fas ${/\.pdf$/i.test(f.name) ? 'fa-file-pdf' : /\.(jpe?g|png|webp)$/i.test(f.name) ? 'fa-file-image' : 'fa-file-lines'} text-muted`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-dark">{f.name}</span>
              <span className="text-xs text-muted">{fileSize(f.size)}</span>
              <OpenFile file={f} className="text-xs font-semibold text-primary-dark hover:underline" />
              {!disabled && (
                <button type="button" onClick={() => remove(f)} className="text-xs font-semibold text-red-600 hover:underline" aria-label={`Remove ${f.name}`}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** "Saving…" / "All changes saved" under a task. */
export function SaveNote({ state }) {
  if (state.kind === 'saving') return <span className="text-xs text-muted"><i className="fas fa-spinner fa-spin mr-1.5" aria-hidden="true" />Saving…</span>
  if (state.kind === 'error') return <span className="text-xs text-red-600" role="alert"><i className="fas fa-triangle-exclamation mr-1.5" aria-hidden="true" />Not saved: {state.msg}</span>
  if (state.kind === 'saved') return <span className="text-xs text-emerald-700"><i className="fas fa-cloud mr-1.5" aria-hidden="true" />All changes saved · {new Date(state.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
  return <span className="text-xs text-muted">Your answers save automatically</span>
}

/** Builds the PDF in the browser and saves it as a file: no print dialog. */
export function DownloadPdf({ app, className = 'btn-secondary px-4 py-2 text-sm' }) {
  const [state, setState] = useState('idle') // idle | busy | error
  async function go() {
    setState('busy')
    try {
      const { downloadApplicationPdf } = await import('../../lib/application-pdf')
      await downloadApplicationPdf(app)
      setState('idle')
    } catch (e) { console.error(e); setState('error') }
  }
  return (
    <span className="inline-flex flex-col items-end print:hidden">
      <button type="button" onClick={go} disabled={state === 'busy'} className={`${className} disabled:opacity-60`}>
        <i className={`fas ${state === 'busy' ? 'fa-spinner fa-spin' : 'fa-file-arrow-down'}`} aria-hidden="true" />
        {state === 'busy' ? ' Preparing PDF…' : ' Download PDF'}
      </button>
      {state === 'error' && <span role="alert" className="mt-1 text-xs text-red-600">Could not create the PDF. Please try again.</span>}
    </span>
  )
}

/** A small confirm box over the page. Escape or the backdrop closes it. */
export function ConfirmDialog({ title, children, confirmLabel, danger, busy, onConfirm, onClose }) {
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && !busy) onClose() }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [busy, onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="confirm-title" className="text-lg font-bold text-dark">{title}</h2>
        <div className="mt-2 text-sm text-muted">{children}</div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={busy} autoFocus className="rounded-md bg-gray-100 px-5 py-2.5 text-sm font-semibold text-dark hover:bg-gray-200">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy}
            className={`rounded-md px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-dark hover:bg-primary'}`}>
            {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Please wait…</> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
