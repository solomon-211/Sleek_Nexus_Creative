import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApplicant, updateProfile, changeEmail, changePassword, deleteAccount, NOTIFY_DEFAULTS, LIVE } from '../../lib/apply-auth'
import { listApplications, program, stage } from '../../lib/applications'
import { Field, Notice, PasswordInput } from './ui'
import { inputClass, initials, HELP } from './helpers'

const TABS = [
  { id: 'profile', label: 'My profile' },
  { id: 'password', label: 'Password' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'privacy', label: 'Privacy & data' },
]

/** Everything we hold about the applicant, as a JSON file they can keep. */
async function downloadMyData(user) {
  const apps = await listApplications()
  const data = {
    exported: new Date().toISOString(),
    exportedBy: 'Sleek Nexus Creative online applications',
    account: { name: user.name, email: user.email, phone: user.phone, organisation: user.org, signInMethod: user.provider, emailPreferences: user.notify },
    applications: apps.map((a) => ({
      applicationId: a.ref, program: program(a.program).title, status: a.status,
      reviewStage: a.status === 'submitted' ? stage(a.stage).label : null, messageFromTeam: a.teamMessage ?? null,
      started: a.createdAt, lastEdited: a.updatedAt, submitted: a.submittedAt ?? null,
      // Answers only; drop the portal's own bookkeeping.
      answers: Object.fromEntries(Object.entries(a.data).filter(([k]) => !k.startsWith('_'))),
    })),
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `snc-my-data-${new Date().toISOString().slice(0, 10)}.json` })
  document.body.appendChild(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function Privacy({ user }) {
  const navigate = useNavigate()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState(null)
  async function exportData() {
    setBusy('export'); setMsg(null)
    try { await downloadMyData(user); setMsg({ tone: 'ok', text: 'Your data has been downloaded.' }) }
    catch (e) { setMsg({ tone: 'error', text: e.message }) } finally { setBusy('') }
  }
  async function remove() {
    setBusy('delete'); setMsg(null)
    try { await deleteAccount(); navigate('/apply', { replace: true }) }
    catch (e) { setMsg({ tone: 'error', text: e.message }); setBusy('') }
  }
  return (
    <div className="space-y-6">
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <section>
        <h2 className="mb-3 text-xl font-semibold text-dark">Download my data</h2>
        <div className="card-still flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="max-w-lg text-sm text-muted">A file with your account details and every application you have started or submitted, including all your answers.</p>
          <button type="button" onClick={exportData} disabled={!!busy} className="btn-secondary px-5 py-2.5 text-sm disabled:opacity-60">
            <i className={`fas ${busy === 'export' ? 'fa-spinner fa-spin' : 'fa-download'}`} aria-hidden="true" /> Download my data
          </button>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-semibold text-red-700">Delete my account</h2>
        <div className="card-still border-red-200 p-6">
          <p className="text-sm text-dark">This permanently deletes:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>your account and sign-in</li>
            <li>all your applications, drafts and submitted ones</li>
            <li>every file you uploaded</li>
          </ul>
          <p className="mt-3 text-sm text-muted">It cannot be undone. Download your data first if you want a copy.</p>
          <label htmlFor="del-confirm" className="mt-5 block text-sm font-semibold text-dark">Type <span className="font-mono text-red-700">DELETE</span> to confirm</label>
          <div className="mt-2 flex flex-wrap gap-3">
            <input id="del-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className={`${inputClass(false)} max-w-[14rem]`} />
            <button type="button" onClick={remove} disabled={typed !== 'DELETE' || !!busy}
              className="rounded-md bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-40">
              {busy === 'delete' ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Deleting…</> : 'Delete my account'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

const NOTIFY = [
  { group: 'Applications', items: [
    { id: 'updates', label: 'Updates about my applications', text: 'When the team reviews your application or needs more information.' },
    { id: 'reminders', label: 'Reminders about unfinished drafts', text: 'A nudge if a draft has been left for a while.' },
  ] },
  { group: 'General', items: [
    { id: 'team', label: 'Messages from the SNC team', text: 'Occasional news about new programs.' },
    { id: 'none', label: 'Unsubscribe from all emails', text: 'You will still get replies about applications you submit.' },
  ] },
]

function Toggle({ id, checked, onChange, label }) {
  return (
    <button id={id} type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-600' : 'bg-gray-300'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`} />
    </button>
  )
}

/** A row that shows a value with a "Change" link, then an input to change it. */
function Editable({ id, label, value, editing, onEdit, children }) {
  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <p className="text-sm font-semibold text-dark">
        {label}
        {!editing && <button type="button" onClick={onEdit} className="ml-3 font-semibold text-primary-dark underline-offset-2 hover:underline" aria-controls={id}>Change</button>}
      </p>
      {editing ? <div className="mt-2">{children}</div> : <p className="mt-1.5 text-dark">{value || <span className="text-muted">Not added</span>}</p>}
    </div>
  )
}

export default function Account() {
  const { user } = useApplicant()
  const [params] = useSearchParams()
  const reset = params.get('reset') === '1'
  const [tab, setTab] = useState(reset ? 'password' : 'profile')
  const blank = () => ({ name: user.name, email: user.email, phone: user.phone, org: user.org, notify: { ...NOTIFY_DEFAULTS, ...user.notify } })
  const [v, setV] = useState(blank)
  const [editing, setEditing] = useState({})
  const [pass, setPass] = useState({ a: '', b: '' })
  const [msg, setMsg] = useState(reset ? { tone: 'ok', text: 'You are signed in from the reset link. Choose a new password below.' } : null)
  const [busy, setBusy] = useState(false)

  const dirty = tab === 'profile'
    ? ['name', 'email', 'phone', 'org'].some((f) => (v[f] ?? '') !== (user[f] ?? ''))
    : tab === 'notifications' ? JSON.stringify(v.notify) !== JSON.stringify({ ...NOTIFY_DEFAULTS, ...user.notify })
    : pass.a.length > 0
  const set = (f) => (e) => setV((d) => ({ ...d, [f]: e.target.value }))
  const cancel = () => { setV(blank()); setEditing({}); setPass({ a: '', b: '' }); setMsg(null) }

  async function save() {
    setMsg(null)
    if (tab === 'profile' && !v.name.trim()) return setMsg({ tone: 'error', text: 'Please enter your name.' })
    if (tab === 'profile' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) return setMsg({ tone: 'error', text: 'Please enter a valid email.' })
    if (tab === 'password' && pass.a.length < 8) return setMsg({ tone: 'error', text: 'Choose a password of at least 8 characters.' })
    if (tab === 'password' && pass.a !== pass.b) return setMsg({ tone: 'error', text: 'The two passwords do not match.' })
    setBusy(true)
    try {
      let text = 'Saved.'
      if (tab === 'profile') {
        await updateProfile({ name: v.name.trim(), phone: v.phone.trim(), org: v.org.trim() })
        if (v.email.trim() !== user.email) {
          const { confirm } = await changeEmail(v.email.trim())
          if (confirm) text = `Saved. We've sent a link to ${v.email.trim()}: your email changes once you click it.`
        }
        setEditing({})
      } else if (tab === 'notifications') {
        await updateProfile({ notify: v.notify })
      } else {
        await changePassword(pass.a)
        setPass({ a: '', b: '' })
        text = 'Your password has been changed.'
      }
      setMsg({ tone: 'ok', text })
    } catch (err) { setMsg({ tone: 'error', text: err.message }) } finally { setBusy(false) }
  }

  return (
    <div className="pb-28">
      <div className="border-b border-gray-200 bg-white">
        <div className="container-page pt-8">
          <h1 className="font-heading text-3xl font-black uppercase text-dark">My account</h1>
          <div className="mt-5 flex gap-6 overflow-x-auto" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { cancel(); setTab(t.id) }}
                className={`whitespace-nowrap border-b-[3px] pb-3 text-sm font-semibold transition-colors ${tab === t.id ? 'border-primary text-dark' : 'border-transparent text-muted hover:text-dark'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container-page grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

          {tab === 'profile' && <>
            <section>
              <h2 className="mb-3 text-xl font-semibold text-dark">Profile</h2>
              <div className="card-still flex items-center gap-5 p-6">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-dark font-heading text-xl font-black text-white">{initials(v.name, v.email)}</span>
                <div>
                  <p className="font-bold text-dark">{v.name || 'Your name'}</p>
                  <p className="text-sm text-muted">{user.email}</p>
                  {user.pendingEmail && <p className="mt-1 text-xs text-amber-700">Waiting for you to confirm {user.pendingEmail}</p>}
                </div>
              </div>
            </section>
            <section>
              <h2 className="mb-3 text-xl font-semibold text-dark">Personal info</h2>
              <div className="card-still divide-y divide-gray-100 p-6">
                <Editable id="ac-name" label="Name" value={v.name} editing={editing.name} onEdit={() => setEditing((e) => ({ ...e, name: true }))}>
                  <input id="ac-name" value={v.name} onChange={set('name')} autoComplete="name" className={inputClass(false)} />
                </Editable>
                <Editable id="ac-email" label="Email" value={v.email} editing={editing.email} onEdit={() => setEditing((e) => ({ ...e, email: true }))}>
                  <input id="ac-email" type="email" value={v.email} onChange={set('email')} autoComplete="email" className={inputClass(false)} />
                  {LIVE && <p className="mt-1.5 text-xs text-muted">We'll send a link to the new address to confirm it.</p>}
                </Editable>
                <Editable id="ac-phone" label="Phone or WhatsApp" value={v.phone} editing={editing.phone} onEdit={() => setEditing((e) => ({ ...e, phone: true }))}>
                  <input id="ac-phone" type="tel" value={v.phone} onChange={set('phone')} autoComplete="tel" className={inputClass(false)} />
                </Editable>
                <Editable id="ac-org" label="Organisation" value={v.org} editing={editing.org} onEdit={() => setEditing((e) => ({ ...e, org: true }))}>
                  <input id="ac-org" value={v.org} onChange={set('org')} autoComplete="organization" className={inputClass(false)} />
                </Editable>
              </div>
              <p className="mt-3 text-sm text-muted">New applications start with these details filled in.</p>
            </section>
          </>}

          {tab === 'password' && (
            <section>
              <h2 className="mb-3 text-xl font-semibold text-dark">Change password</h2>
              <div className="card-still grid gap-5 p-6 sm:grid-cols-2">
                {LIVE ? <>
                  {user.provider === 'google' && (
                    <p className="flex gap-2 rounded-xl bg-light p-4 text-sm text-muted sm:col-span-2">
                      <i className="fab fa-google mt-0.5 text-dark" aria-hidden="true" />
                      You sign in with Google, so you don't need a password. Set one only if you also want to log in with your email.
                    </p>
                  )}
                  <Field id="pw-a" label="New password" hint="At least 8 characters.">
                    <PasswordInput id="pw-a" value={pass.a} onChange={(e) => setPass((p) => ({ ...p, a: e.target.value }))} autoComplete="new-password" meter />
                  </Field>
                  <Field id="pw-b" label="Type it again">
                    <PasswordInput id="pw-b" value={pass.b} onChange={(e) => setPass((p) => ({ ...p, b: e.target.value }))} autoComplete="new-password" />
                  </Field>
                </> : <p className="text-sm text-muted sm:col-span-2">Passwords are not used in preview mode.</p>}
              </div>
            </section>
          )}

          {tab === 'privacy' && <Privacy user={user} />}

          {tab === 'notifications' && (
            <section>
              <h2 className="mb-3 text-xl font-semibold text-dark">Email notifications</h2>
              <div className="card-still divide-y divide-gray-100 p-6">
                {NOTIFY.map((g) => (
                  <div key={g.group} className="py-5 first:pt-0 last:pb-0">
                    <h3 className="text-lg font-bold text-dark">{g.group}</h3>
                    <ul className="mt-3 space-y-4">
                      {g.items.map((n) => {
                        const off = v.notify.none && n.id !== 'none'
                        return (
                          <li key={n.id} className={`flex items-center justify-between gap-6 ${off ? 'opacity-50' : ''}`}>
                            <span>
                              <span className="block font-semibold text-dark">{n.label}</span>
                              <span className="block text-sm text-muted">{n.text}</span>
                            </span>
                            <Toggle id={`nt-${n.id}`} label={n.label} checked={off ? false : v.notify[n.id]}
                              onChange={(val) => !off && setV((d) => ({ ...d, notify: { ...d.notify, [n.id]: val } }))} />
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="card-still h-fit p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-dark">Need help?</h2>
          <ul className="mt-4 space-y-3 border-t border-gray-100 pt-4">
            {HELP.map((h) => (
              <li key={h.title}>
                {h.to
                  ? <Link to={h.to} className="text-sm font-semibold text-primary-dark hover:underline">{h.title}</Link>
                  : <a href={h.href} className="text-sm font-semibold text-primary-dark hover:underline" {...(h.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{h.title}</a>}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {tab !== 'privacy' && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 py-4 backdrop-blur">
        <div className="container-page flex justify-center gap-4">
          <button type="button" onClick={cancel} disabled={!dirty || busy} className="rounded-md bg-gray-100 px-7 py-2.5 text-[0.95rem] font-semibold text-dark transition-colors hover:bg-gray-200 disabled:opacity-50">Cancel</button>
          <button type="button" onClick={save} disabled={!dirty || busy} className="btn-primary px-8 disabled:opacity-50">
            {busy ? <><i className="fas fa-spinner fa-spin" aria-hidden="true" /> Saving…</> : 'Save'}
          </button>
        </div>
      </div>}
    </div>
  )
}
