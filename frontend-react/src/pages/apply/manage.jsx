// Managing applications: the progress ring, the actions menu on each application,
// and stopping an application (withdraw, delete) with a clear confirmation.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TASKS, doneCount, canDelete, canWithdraw, canStop, deleteApplication, withdrawApplication, phase } from '../../lib/applications'

/** A small ring showing how many tasks are done. */
export function ProgressRing({ app, size = 52 }) {
  const done = doneCount(app)
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const full = done === TASKS.length
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}
      role="img" aria-label={`${done} of ${TASKS.length} tasks complete`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0F2" strokeWidth="5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={full ? '#059669' : '#FE7F2D'} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - done / TASKS.length)} className="transition-all duration-700" />
      </svg>
      <span className="absolute text-[0.72rem] font-bold text-dark">{full ? <i className="fas fa-check text-emerald-600" /> : `${done}/${TASKS.length}`}</span>
    </span>
  )
}

/** What happens when someone stops an application, in plain words. */
function stopText(app) {
  if (app.status === 'draft') return { title: 'Delete this draft?', button: 'Delete draft', type: false,
    body: 'Your answers and any files you attached will be deleted. The SNC team never saw this draft.' }
  if (canWithdraw(app)) return { title: 'Stop and delete this application?', button: 'Withdraw and delete', type: true,
    body: 'The SNC team will stop reviewing it, and your answers and attached files will be deleted from our system. You can always apply again later.' }
  return { title: 'Delete this application?', button: 'Delete for good', type: true,
    body: 'Your answers and attached files will be deleted from our system. You can always apply again later.' }
}

/**
 * Confirms stopping an application. Submitted ones need the 10-digit ID typed,
 * so nobody deletes one by accident. "Withdraw only" keeps a record with the team.
 */
export function StopDialog({ app, onClose, onDeleted, onWithdrawn }) {
  const t = stopText(app)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const ok = !t.type || typed.replace(/\s/g, '') === app.ref
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape' && !busy) onClose() }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [busy, onClose])
  async function run(kind) {
    setBusy(kind); setError('')
    try {
      if (kind === 'withdraw') onWithdrawn?.(await withdrawApplication(app.ref))
      else { await deleteApplication(app.ref); onDeleted?.(app.ref) }
    } catch (e) { setError(e.message); setBusy('') }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/55 p-4 backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="stop-title" className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start gap-4 p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"><i className="fas fa-trash-can" aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="stop-title" className="text-lg font-bold text-dark">{t.title}</h2>
            <p className="mt-1 text-sm text-muted">Application <strong className="text-dark">{app.ref}</strong></p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.body}</p>
            <p className="mt-2 text-sm font-semibold text-red-600">This cannot be undone.</p>
            {t.type && (
              <label className="mt-4 block text-sm text-dark">
                Type the application ID <strong>{app.ref}</strong> to confirm
                <input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" autoComplete="off" autoFocus
                  className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-2.5 font-mono tracking-wider text-dark focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-200" placeholder={app.ref} />
              </label>
            )}
            {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
          {canWithdraw(app) && onWithdrawn && (
            <button type="button" onClick={() => run('withdraw')} disabled={!!busy} className="mr-auto text-sm font-semibold text-dark underline-offset-2 hover:underline disabled:opacity-50">
              {busy === 'withdraw' ? 'Withdrawing…' : 'Only withdraw (keep a record)'}
            </button>
          )}
          <button type="button" onClick={onClose} disabled={!!busy} autoFocus={!t.type} className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-dark ring-1 ring-gray-200 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={() => run('delete')} disabled={!ok || !!busy}
            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40">
            {busy === 'delete' ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Deleting…</> : t.button}
          </button>
        </div>
      </div>
    </div>
  )
}

/** The ⋯ menu on an application card or row. */
export function AppActions({ app, onStop, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const item = 'flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50'
  const draft = app.status === 'draft'
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label={`Actions for application ${app.ref}`} aria-expanded={open} aria-haspopup="menu"
        className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-gray-100 hover:text-dark">
        <i className="fas fa-ellipsis-vertical" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className={`absolute top-full z-30 mt-1 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <Link role="menuitem" to={`/apply/${app.ref}`} className={`${item} text-dark`}>
            <i className={`fas ${draft ? 'fa-pen' : 'fa-folder-open'} w-4 text-muted`} aria-hidden="true" /> {draft ? 'Continue editing' : 'Open'}
          </Link>
          <Link role="menuitem" to={`/apply/${app.ref}/review`} className={`${item} text-dark`}>
            <i className="fas fa-eye w-4 text-muted" aria-hidden="true" /> {draft ? 'Preview answers' : 'View answers & PDF'}
          </Link>
          <button role="menuitem" type="button" className={`${item} text-dark`}
            onClick={() => { navigator.clipboard?.writeText(app.ref); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            <i className="fas fa-copy w-4 text-muted" aria-hidden="true" /> {copied ? 'Copied!' : 'Copy application ID'}
          </button>
          {canStop(app) && <>
            <div className="my-1 border-t border-gray-100" />
            <button role="menuitem" type="button" className={`${item} text-red-600 hover:bg-red-50`} onClick={() => { setOpen(false); onStop(app) }}>
              <i className="fas fa-trash-can w-4" aria-hidden="true" />
              {draft ? 'Delete draft' : canDelete(app) ? 'Delete application' : 'Withdraw or delete'}
            </button>
          </>}
          {phase(app) === 'accepted' && (
            <p className="border-t border-gray-100 px-4 py-2.5 text-xs text-muted">Accepted projects cannot be deleted here. Contact the team to make changes.</p>
          )}
        </div>
      )}
    </div>
  )
}
