// Applications as a CSV file for the admin dashboard (opens in Excel or Google Sheets).
import { program, stage, FIELD_LABELS } from './applications'

const COLUMNS = [
  ['Application ID', (a) => a.ref],
  ['Program', (a) => program(a.program).title],
  ['Status', (a) => a.status === 'submitted' ? 'Submitted' : 'Draft'],
  ['Review stage', (a) => a.status === 'submitted' ? stage(a.stage).label : ''],
  ['Submitted', (a) => a.submittedAt ?? ''],
  ['Last edited', (a) => a.updatedAt ?? ''],
  ...['name', 'email', 'phone', 'role', 'idType', 'idNumber', 'org', 'orgType', 'sector', 'size', 'location', 'site',
    'problemTitle', 'problem', 'affected', 'tried', 'goal', 'help', 'timeline', 'budget', 'heard', 'notes']
    .map((f) => [FIELD_LABELS[f], (a) => a.data[f] ?? '']),
  ['Attachments', (a) => (a.data.files ?? []).map((f) => f.name).join('; ')],
  ['Message to applicant', (a) => a.teamMessage ?? ''],
]

/**
 * One CSV cell. Quotes when needed, and neutralises text that a spreadsheet
 * would run as a formula (=, +, -, @), since applicants write these answers.
 */
export function csvCell(value) {
  let s = Array.isArray(value) ? value.join('; ') : String(value ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function applicationsCsv(apps) {
  const rows = [COLUMNS.map(([h]) => h), ...apps.map((a) => COLUMNS.map(([, get]) => get(a)))]
  // A byte-order mark so Excel reads accents and dashes correctly.
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export function downloadCsv(apps, name = `snc-applications-${new Date().toISOString().slice(0, 10)}.csv`) {
  const url = URL.createObjectURL(new Blob([applicationsCsv(apps)], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
