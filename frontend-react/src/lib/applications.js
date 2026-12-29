// SNC online applications: a business, school, clinic, NGO, farm, office or
// student describes a project and applies for the help they are looking for. Each application is a short set of
// tasks, saved to the applicant's account as they go, then sent to the team
// through the same backend as the project-brief form.
import { sendLead } from './api'
import { supabase } from './admin-api'
import { LIVE } from './apply-auth'

// What people can apply for help with. Plain help areas, not fixed products:
// the team reads each project and replies with what would work.
export const PROGRAMS = [
  { id: 'business', icon: 'fa-briefcase', title: 'Business & startups',
    desc: 'Sales, operations, record-keeping, going online, or a system to run the business.' },
  { id: 'education', icon: 'fa-graduation-cap', title: 'Schools & training',
    desc: 'Learning platforms, student records, results, fees and online classes.' },
  { id: 'health', icon: 'fa-stethoscope', title: 'Health & clinics',
    desc: 'Patient records, appointments, pharmacy and moving away from paper files.' },
  { id: 'ngo', icon: 'fa-hand-holding-heart', title: 'NGOs & community groups',
    desc: 'Beneficiary data, reporting to donors, outreach and programme tools.' },
  { id: 'agriculture', icon: 'fa-seedling', title: 'Agriculture & food',
    desc: 'Farm records, supply, market access and reaching buyers.' },
  { id: 'public', icon: 'fa-landmark', title: 'Government & public service',
    desc: 'Digital services, registers, information for citizens and internal tools.' },
  { id: 'youth', icon: 'fa-lightbulb', title: 'Students & young innovators',
    desc: 'Turning an idea or a research project into something that works.' },
  { id: 'other', icon: 'fa-shapes', title: 'Something else',
    desc: 'Any other field or project. Tell us about it and we will see how we can help.' },
]
export const program = (id) => PROGRAMS.find((p) => p.id === id) ?? PROGRAMS[PROGRAMS.length - 1]

export const ORG_TYPES = ['Business or startup', 'School or training centre', 'Hospital or clinic', 'NGO or community group', 'Farm or cooperative', 'Government office', 'Student or individual', 'Other']
export const ORG_SIZES = ['Just me', '2–10 people', '11–50 people', '51–200 people', 'More than 200']
export const HELP_KINDS = ['A system or app', 'A website', 'Branding & design', 'Training for our team', 'Advice & planning', 'Research or data', 'Not sure yet']
export const TIMELINES = ['As soon as possible', 'Within 1 month', '1–3 months', '3–6 months', 'Flexible']
export const BUDGETS = ['Under $500', '$500 – $1,500', '$1,500 – $5,000', '$5,000 – $15,000', '$15,000+', 'Not sure yet']
// Every applicant gives an ID number, so the team knows who is applying.
export const ID_TYPES = ['National ID', 'Passport', 'Refugee ID', 'Driving licence', 'Other']
export const HEARD = ['Social media', 'A friend or colleague', 'Search engine', 'An event', 'Other']

// The tasks, in order. `required` decides when a task is complete; `fields`
// are all its answers (any one filled = started).
export const TASKS = [
  { id: 'you', title: 'About you', desc: 'Who we should reply to.', required: ['name', 'email', 'idType', 'idNumber'], fields: ['name', 'email', 'idType', 'idNumber', 'phone', 'role'] },
  { id: 'org', title: 'Your organisation', desc: 'Who is behind the project.', required: ['orgType'], fields: ['org', 'orgType', 'sector', 'size', 'location', 'site'] },
  { id: 'problem', title: 'Your project', desc: 'What you want to do, or what needs fixing.', required: ['problemTitle', 'problem'], fields: ['problemTitle', 'problem', 'affected', 'tried', 'files'] },
  { id: 'goals', title: "What you're looking for", desc: 'The help you want, and the result you expect.', required: ['goal'], fields: ['goal', 'help'] },
  { id: 'plan', title: 'Timeline & budget', desc: 'When, and roughly how much.', required: ['timeline'], fields: ['timeline', 'budget', 'heard', 'notes'] },
  { id: 'review', title: 'Review & submit', desc: 'Check everything and send it.', required: ['consent'], fields: ['consent'] },
]
export const FORM_TASKS = TASKS.filter((t) => t.id !== 'review')

// Where a submitted application is in the team's review. Set by the team in
// the admin dashboard; shown to the applicant in their portal.
export const STAGES = [
  { id: 'received', label: 'Received', icon: 'fa-inbox', tone: 'navy', text: 'We have your application and will start reviewing it soon.' },
  { id: 'in_review', label: 'Under review', icon: 'fa-magnifying-glass', tone: 'amber', text: 'The team is reading your application.' },
  { id: 'shortlisted', label: 'Shortlisted', icon: 'fa-star', tone: 'amber', text: 'Your project is shortlisted. We will contact you about the next step.' },
  { id: 'accepted', label: 'Accepted', icon: 'fa-circle-check', tone: 'green', text: 'Good news: we would like to work with you on this project.' },
  { id: 'declined', label: 'Not selected', icon: 'fa-circle-xmark', tone: 'gray', text: 'We are not able to take this project on right now.' },
  { id: 'withdrawn', label: 'Withdrawn', icon: 'fa-rotate-left', tone: 'gray', text: 'You withdrew this application. Contact us if you would like to apply again.' },
]
// Applicants may withdraw a submitted application until a decision is made.
export const canWithdraw = (app) => app.status === 'submitted' && ['received', 'in_review', 'shortlisted'].includes(app.stage ?? 'received')
export const stage = (id) => STAGES.find((s) => s.id === id) ?? STAGES[0]
/** Drafts and closed applications can be deleted; one under review is withdrawn first; accepted ones stay. */
export const canDelete = (app) => app.status === 'draft' || ['withdrawn', 'declined'].includes(app.stage)
export const canStop = (app) => canDelete(app) || canWithdraw(app)
/** Where an application stands, for the dashboard: draft | review | accepted | closed. */
export function phase(app) {
  if (app.status !== 'submitted') return 'draft'
  if (app.stage === 'accepted') return 'accepted'
  if (['declined', 'withdrawn'].includes(app.stage)) return 'closed'
  return 'review'
}

// Attachments: business plans, proposals, photos, quotes.
export const FILE_LIMITS = { maxFiles: 5, maxBytes: 10 * 1024 * 1024 }
export const FILE_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp'
const FILE_TYPES = /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|webp)$/i
export const fileSize = (n) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

/** How each answer is labelled on the review page and in the admin dashboard. */
export const FIELD_LABELS = {
  name: 'Full name', email: 'Email', idType: 'ID type', idNumber: 'ID number', phone: 'Phone', role: 'Role',
  org: 'Organisation', orgType: 'Type', sector: 'Field', size: 'Size', location: 'Location', site: 'Website',
  problemTitle: 'Project', problem: 'Description', files: 'Attachments', affected: 'Who it is for', tried: 'Done so far',
  goal: 'Expected result', help: 'Looking for',
  timeline: 'Timeline', budget: 'Budget', heard: 'Heard about SNC', notes: 'Anything else',
}

const filled = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'boolean' ? v : String(v ?? '').trim().length > 0)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{2,28}[A-Za-z0-9]$/
const MIN = { problem: 30, goal: 15 }

/** Problems with one task's answers, as { field: message }. Empty when fine. */
export function taskErrors(task, data) {
  const e = {}
  for (const f of task.required) if (!filled(data[f])) e[f] = f === 'consent' ? 'Please tick this box to submit' : 'Please fill this in'
  if (task.id === 'you' && filled(data.email) && !EMAIL_RE.test(data.email.trim())) e.email = 'Please enter a valid email'
  if (task.id === 'you' && filled(data.idNumber) && !ID_RE.test(data.idNumber.trim())) e.idNumber = 'Use 4–30 letters or numbers (spaces and dashes are fine)'
  for (const [f, n] of Object.entries(MIN)) if (task.required.includes(f) && filled(data[f]) && data[f].trim().length < n) e[f] = `A little more detail, please (at least ${n} characters)`
  return e
}
export const taskDone = (task, data) => Object.keys(taskErrors(task, data)).length === 0

/** 'done' | 'started' | 'empty' for the task list. */
export function taskState(task, app) {
  if (task.id === 'review') return app.status === 'submitted' ? 'done' : 'empty'
  if (taskDone(task, app.data)) return 'done'
  return task.fields.some((f) => filled(app.data[f])) ? 'started' : 'empty'
}
/** When a task was last saved and when it was first completed: data._tasks[id]. */
export const taskTimes = (app, id) => app.data._tasks?.[id] ?? {}

/** Tasks 1–5 answered, plus 1 once submitted. */
export const doneCount = (app) => TASKS.filter((t) => taskState(t, app) === 'done').length
export const allAnswered = (app) => FORM_TASKS.every((t) => taskDone(t, app.data))

/** Merge one task's answers in and stamp its times. */
export function withTask(app, task, answers) {
  const data = { ...app.data, ...answers }
  const now = new Date().toISOString()
  const prev = taskTimes(app, task.id)
  const done = taskDone(task, data)
  data._tasks = { ...app.data._tasks, [task.id]: { editedAt: now, doneAt: done ? (prev.doneAt ?? now) : null } }
  return data
}

// ── Storage ──────────────────────────────────────────────────────────────────
// Live: the applications table in Supabase (backend/supabase/004_applications.sql),
// where each applicant sees only their own rows. Local preview: this browser.
const KEY = 'snc_applications'
// Applications saved before IDs became 10-digit numbers (SNC-2026-F2SMH) get a
// number the first time they are read; the old ID is kept so old links still open.
function readLocal() {
  let list
  try { list = JSON.parse(localStorage.getItem(KEY)) ?? [] } catch { return [] }
  if (list.every((a) => REF_RE.test(a.ref))) return list
  list = list.map((a) => REF_RE.test(a.ref) ? a : { ...a, oldRef: a.ref, ref: newRef() })
  writeLocal(list)
  return list
}
const sameRef = (a, ref) => a.ref === ref || a.oldRef === ref
const writeLocal = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* storage full or blocked */ } }
export const fromRow = (r) => ({ ref: r.ref, program: r.program, status: r.status, data: r.data ?? {}, createdAt: r.created_at, updatedAt: r.updated_at, submittedAt: r.submitted_at, stage: r.stage, teamMessage: r.team_message, stageAt: r.stage_updated_at })
export const COLS = 'ref, program, status, data, created_at, updated_at, submitted_at, stage, team_message, stage_updated_at'
const fail = (error) => { if (error) throw new Error(error.message || 'Something went wrong. Please try again.') }

export async function listApplications() {
  if (!LIVE) return readLocal().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
  const { data, error } = await supabase.from('applications').select(COLS).order('updated_at', { ascending: false })
  fail(error)
  return data.map(fromRow)
}

export async function getApplication(ref) {
  if (!LIVE) return readLocal().find((a) => sameRef(a, ref)) ?? null
  const { data, error } = await supabase.from('applications').select(COLS).eq('ref', ref).maybeSingle()
  fail(error)
  return data && fromRow(data)
}

// The application ID people quote: 10 digits that never start with 0, e.g. 2090869603.
export const REF_RE = /^[1-9]\d{9}$/
function newRef() {
  const [a, b] = crypto.getRandomValues(new Uint32Array(2))
  return `${1 + (a % 9)}${String(b % 1e9).padStart(9, '0')}`
}

/** `start` prefills the first task from the applicant's account. */
export async function createApplication(programId, start = {}) {
  const data = { help: [], ...start }
  if (!LIVE) {
    const now = new Date().toISOString()
    const app = { ref: newRef(), program: program(programId).id, status: 'draft', data, createdAt: now, updatedAt: now }
    writeLocal([...readLocal(), app])
    return app
  }
  // A clash with an existing ID is very unlikely; if it happens, try another.
  for (let tries = 0; ; tries++) {
    const { data: row, error } = await supabase.from('applications')
      .insert({ ref: newRef(), program: program(programId).id, data }).select(COLS).single()
    if (error?.code === '23505' && tries < 4) continue
    fail(error)
    return fromRow(row)
  }
}

export async function saveApplication(ref, data) {
  if (!LIVE) {
    const list = readLocal()
    const app = list.find((a) => sameRef(a, ref))
    if (!app || app.status === 'submitted') return app
    app.data = data
    app.updatedAt = new Date().toISOString()
    writeLocal(list)
    return app
  }
  const { data: row, error } = await supabase.from('applications').update({ data }).eq('ref', ref).select(COLS).single()
  fail(error)
  return fromRow(row)
}

/** Deletes an application and its files for good. One still under review is withdrawn first. */
export async function deleteApplication(ref) {
  let app = await getApplication(ref)
  if (!app) return
  if (!canDelete(app) && canWithdraw(app)) app = await withdrawApplication(ref)
  if (!canDelete(app)) throw new Error('This application cannot be deleted. Please contact the SNC team.')
  if (!LIVE) { writeLocal(readLocal().filter((a) => !sameRef(a, ref))); return }
  const paths = (app.data.files ?? []).map((f) => f.path)
  if (paths.length) await supabase.storage.from('application-files').remove(paths)
  const { data, error } = await supabase.from('applications').delete().eq('ref', app.ref).select('ref')
  fail(error)
  // No row back means the database refused (005_applicant_delete.sql not run yet).
  if (!data?.length) throw new Error('The application could not be deleted. Please try again or contact the SNC team.')
}

/** The whole application as plain text for the team's inbox (max 5000 chars). */
export function summary(app) {
  const d = app.data
  const lines = [
    `Application ${app.ref} · ${program(app.program).title}`,
    '',
    `PROJECT: ${d.problemTitle ?? ''}`,
    d.problem ?? '',
    d.affected ? `Who it is for: ${d.affected}` : '',
    d.tried ? `Done so far: ${d.tried}` : '',
    '',
    `LOOKING FOR: ${d.help?.join(', ') || 'Not sure yet'}`,
    `Expected result: ${d.goal ?? ''}`,
    '',
    `From: ${[d.name, d.role].filter(Boolean).join(', ')}`,
    // Only the last 4 characters travel by email; the full number is in the admin dashboard.
    d.idNumber ? `ID: ${d.idType ?? 'ID'} ending ${String(d.idNumber).replace(/[\s-]/g, '').slice(-4)}` : '',
    `Organisation: ${[d.org, d.orgType, d.sector, d.size].filter(Boolean).join(' · ')}`,
    d.location ? `Location: ${d.location}` : '',
    d.site ? `Website / social: ${d.site}` : '',
    d.heard ? `Heard about SNC: ${d.heard}` : '',
    d.notes ? `Anything else: ${d.notes}` : '',
    d.files?.length ? `Attachments (open them in the admin dashboard): ${d.files.map((f) => f.name).join(', ')}` : '',
  ]
  return lines.filter((l, i) => l !== '' || (lines[i - 1] ?? '') !== '').join('\n').slice(0, 4900)
}

/** The applicant withdraws a submitted application. The answers stay as they were. */
export async function withdrawApplication(ref) {
  if (!LIVE) {
    const list = readLocal()
    const app = list.find((a) => sameRef(a, ref))
    if (!app || !canWithdraw(app)) throw new Error('This application can no longer be withdrawn.')
    app.stage = 'withdrawn'
    app.stageAt = new Date().toISOString()
    writeLocal(list)
    return app
  }
  const { data: row, error } = await supabase.from('applications').update({ stage: 'withdrawn' }).eq('ref', ref).select(COLS).single()
  fail(error)
  if (row.stage !== 'withdrawn') throw new Error('This application can no longer be withdrawn.')
  return fromRow(row)
}

export async function submitApplication(ref) {
  const app = await getApplication(ref)
  if (!app) throw new Error('Application not found')
  if (!allAnswered(app)) throw new Error('Please finish every task before submitting.')

  // 1. Lock it as submitted: from here the team sees it in the admin dashboard.
  let saved
  if (!LIVE) {
    const list = readLocal()
    saved = list.find((a) => sameRef(a, ref))
    saved.status = 'submitted'
    saved.stage = 'received'
    saved.submittedAt = saved.updatedAt = saved.stageAt = new Date().toISOString()
    writeLocal(list)
  } else {
    const { data: row, error } = await supabase.from('applications').update({ status: 'submitted' }).eq('ref', ref).select(COLS).single()
    fail(error)
    saved = fromRow(row)
  }

  // 2. Tell the team by email (and the server emails the applicant a
  // confirmation). The application is already safe in the database, so a
  // failed email does not undo the submission.
  // Local preview (no Supabase settings) sends nothing, so testing never emails the team.
  if (!LIVE) return saved
  const d = saved.data
  try {
    await sendLead({
      type: 'get_started',
      name: d.name, email: d.email, phone: d.phone ?? '', company: d.org ?? '',
      service: `Application: ${program(saved.program).title}`, budget: d.budget ?? '', timeline: d.timeline ?? '',
      message: summary(saved), website: '',
    })
  } catch (err) { console.warn('Application saved; the email notice failed:', err) }
  return saved
}

// ── Attachments (live site: the private application-files bucket) ────────────
const BUCKET = 'application-files'

/** Checks one file before upload; returns an error message or ''. */
export function fileProblem(file, current = []) {
  if (current.length >= FILE_LIMITS.maxFiles) return `You can attach up to ${FILE_LIMITS.maxFiles} files.`
  if (!FILE_TYPES.test(file.name)) return `${file.name}: please use PDF, Word, Excel, PowerPoint or an image (JPG, PNG).`
  if (file.size > FILE_LIMITS.maxBytes) return `${file.name} is ${fileSize(file.size)}. The limit is 10 MB per file.`
  return ''
}

/** Uploads to <user id>/<ref>/<time>-<name>; returns { name, path, size, type }. */
export async function uploadFile(ref, file) {
  if (!LIVE) throw new Error('Attachments work on the live website.')
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Please log in again.')
  const safe = file.name.normalize('NFKD').replace(/[^\w.-]+/g, '-').slice(-80)
  const path = `${user.id}/${ref}/${Date.now()}-${safe}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false })
  fail(error)
  return { name: file.name, path, size: file.size, type: file.type }
}

export async function removeFile(path) {
  if (!LIVE) return
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  fail(error)
}

/** A short-lived link to open a file (owner or admin). */
export async function fileLink(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120)
  fail(error)
  return data.signedUrl
}
