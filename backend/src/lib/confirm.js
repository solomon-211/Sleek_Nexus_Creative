// Emails an applicant a confirmation when they submit an online application
// (/apply on the website), via Resend like the team notification.
//
// Safe against misuse: the address is never taken from the request. The
// Worker looks the application up by its reference with the service key,
// checks it really was submitted in the last few minutes, and sends only to
// the email of the account that owns it. Anyone posting a made-up reference
// or someone else's email gets nothing sent.
//
// Never throws: the submission is already saved when this runs.

import { isNotifyConfigured } from './notify.js'

const RESEND_ENDPOINT = 'https://api.resend.com/emails'
// The summary starts "Application 2090869603 · …".
const REF_RE = /^Application ([1-9]\d{9})\b/m
const FRESH_MS = 15 * 60 * 1000

const PROGRAMS = {
  business: 'Business & startups', education: 'Schools & training', health: 'Health & clinics',
  ngo: 'NGOs & community groups', agriculture: 'Agriculture & food', public: 'Government & public service',
  youth: 'Students & young innovators', other: 'Something else',
}

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** The site address for links: SITE_URL, else the first allowed CORS origin. */
const siteUrl = (env) => (env.SITE_URL || String(env.CORS_ORIGIN || '').split(',')[0] || 'https://sleeknexuscreative.com').trim().replace(/\/$/, '')

export function buildConfirmation({ ref, program, name, project, link }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'there'
  const area = PROGRAMS[program] || 'Online application'
  const subject = `We received your application ${ref}`
  const text = [
    `Hi ${first},`,
    '',
    `Thank you for applying to Sleek Nexus Creative. We have received your application.`,
    '',
    `Reference: ${ref}`,
    `Program: ${area}`,
    project ? `Project: ${project}` : '',
    '',
    'What happens next: our team reads every application. You can follow its status, and read any message from us, in your portal:',
    link,
    '',
    'Please quote your reference number if you contact us about it.',
    '',
    'Sleek Nexus Creative',
  ].filter((l, i, all) => l !== '' || all[i - 1] !== '').join('\n')

  // Brand palette only: navy #233D4D, orange #FE7F2D, grey #EAECF0.
  const html = `
<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#233D4D">
  <div style="background:#233D4D;border-bottom:4px solid #FE7F2D;padding:20px 24px">
    <p style="margin:0;color:#FE7F2D;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase">Application received</p>
    <p style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:800">Thank you, ${esc(first)}</p>
  </div>
  <div style="border:1px solid #EAECF0;border-top:0;padding:24px;font-size:14px;line-height:1.6">
    <p style="margin:0 0 16px">We have received your application to Sleek Nexus Creative.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px">
      <tr><td style="padding:6px 12px 6px 0;color:rgba(35,61,77,0.65)">Reference</td><td style="padding:6px 0;font-weight:700">${esc(ref)}</td></tr>
      <tr><td style="padding:6px 12px 6px 0;color:rgba(35,61,77,0.65)">Program</td><td style="padding:6px 0;font-weight:600">${esc(area)}</td></tr>
      ${project ? `<tr><td style="padding:6px 12px 6px 0;color:rgba(35,61,77,0.65);vertical-align:top">Project</td><td style="padding:6px 0;font-weight:600">${esc(project)}</td></tr>` : ''}
    </table>
    <p style="margin:0 0 16px"><strong>What happens next:</strong> our team reads every application. You can follow its status, and read any message from us, in your portal.</p>
    <p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#FE7F2D;color:#13232D;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:6px">View my application</a></p>
    <p style="margin:0;font-size:12px;color:rgba(35,61,77,0.65)">Please quote ${esc(ref)} if you contact us about it.</p>
  </div>
</div>`.trim()

  return { subject, text, html }
}

/**
 * submission: the validated form fields. Returns true when a confirmation
 * was sent, false otherwise (not an application, not found, not fresh,
 * email not configured, or the provider failed).
 */
export async function confirmApplicant(env, supabase, submission, fetchImpl = fetch, now = Date.now()) {
  try {
    if (!supabase || !isNotifyConfigured(env)) return false
    if (!String(submission.service || '').startsWith('Application:')) return false
    const ref = String(submission.message || '').match(REF_RE)?.[1]
    if (!ref) return false

    const { data: app, error } = await supabase.from('applications')
      .select('ref, status, user_id, program, data, submitted_at').eq('ref', ref).maybeSingle()
    if (error || !app || app.status !== 'submitted' || !app.submitted_at) return false
    const age = now - new Date(app.submitted_at).getTime()
    if (!(age >= -60_000 && age <= FRESH_MS)) return false

    const { data: owner, error: userError } = await supabase.auth.admin.getUserById(app.user_id)
    const to = owner?.user?.email
    if (userError || !to) return false

    const { subject, text, html } = buildConfirmation({
      ref: app.ref, program: app.program, name: app.data?.name || owner.user.user_metadata?.name,
      project: app.data?.problemTitle, link: `${siteUrl(env)}/apply/${app.ref}`,
    })
    const res = await fetchImpl(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.NOTIFY_FROM,
        to: [to],
        reply_to: String(env.NOTIFY_TO || '').split(',')[0].trim() || undefined,
        subject, text, html,
      }),
    })
    if (!res.ok) {
      console.error('Resend rejected confirmation:', res.status, await res.text().catch(() => ''))
      return false
    }
    return true
  } catch (err) {
    console.error('Confirmation email failed:', err)
    return false
  }
}
