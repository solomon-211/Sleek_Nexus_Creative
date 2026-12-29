// POST /api/applications/:ref/notify — after an admin changes the review
// status of an online application, email the applicant about it.
//
// Only a signed-in admin can trigger it: the admin's Supabase access token is
// checked here and must belong to someone on public.admins. The email goes to
// the account that owns the application, and only if that applicant has
// "Updates about my applications" switched on in My Account.
import { Hono } from 'hono'
import { getSupabase } from '../lib/supabase.js'
import { isNotifyConfigured } from '../lib/notify.js'

const RESEND_ENDPOINT = 'https://api.resend.com/emails'
const REF_RE = /^[1-9]\d{9}$/

export const STAGE_TEXT = {
  received: ['Received', 'We have your application and will start reviewing it soon.'],
  in_review: ['Under review', 'Our team is now reading your application.'],
  shortlisted: ['Shortlisted', 'Your project has been shortlisted. We will contact you about the next step.'],
  accepted: ['Accepted', 'Good news: we would like to work with you on this project.'],
  declined: ['Not selected', 'We are not able to take this project on right now. Thank you for applying.'],
  withdrawn: ['Withdrawn', 'This application has been withdrawn. Contact us if you would like to apply again.'],
}

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const siteUrl = (env) => (env.SITE_URL || String(env.CORS_ORIGIN || '').split(',')[0] || 'https://sleeknexuscreative.com').trim().replace(/\/$/, '')

export function buildStatusEmail({ ref, name, stage, message, link }) {
  const [label, text] = STAGE_TEXT[stage] || STAGE_TEXT.received
  const first = String(name || '').trim().split(/\s+/)[0] || 'there'
  const subject = `Update on your application ${ref}: ${label}`
  const plain = [
    `Hi ${first},`, '',
    `The status of your application ${ref} is now: ${label}.`, text, '',
    message ? `Message from the SNC team:\n${message}\n` : '',
    `View your application: ${link}`, '', 'Sleek Nexus Creative',
  ].filter((l) => l !== null).join('\n')
  const html = `
<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#233D4D">
  <div style="background:#233D4D;border-bottom:4px solid #FE7F2D;padding:20px 24px">
    <p style="margin:0;color:#FE7F2D;font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase">Application ${esc(ref)}</p>
    <p style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:800">Status: ${esc(label)}</p>
  </div>
  <div style="border:1px solid #EAECF0;border-top:0;padding:24px;font-size:14px;line-height:1.6">
    <p style="margin:0 0 12px">Hi ${esc(first)},</p>
    <p style="margin:0 0 16px">${esc(text)}</p>
    ${message ? `<div style="margin:0 0 16px;padding:16px;background:#EAECF0;border-radius:8px;white-space:pre-wrap"><strong>Message from the SNC team</strong><br>${esc(message)}</div>` : ''}
    <p style="margin:0 0 8px"><a href="${esc(link)}" style="display:inline-block;background:#FE7F2D;color:#13232D;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:6px">View my application</a></p>
    <p style="margin:16px 0 0;font-size:12px;color:rgba(35,61,77,0.65)">You get these emails because "Updates about my applications" is on in your account. You can turn it off in My account → Notifications.</p>
  </div>
</div>`.trim()
  return { subject, text: plain, html }
}

export const applicationsRoute = new Hono()

applicationsRoute.post('/:ref/notify', async (c) => {
  const ref = c.req.param('ref')
  if (!REF_RE.test(ref)) return c.json({ error: 'Invalid reference' }, 400)

  const supabase = getSupabase(c.env)
  if (!supabase) return c.json({ error: 'Service unavailable' }, 503)

  // 1. The caller must be a signed-in admin.
  const token = (c.req.header('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return c.json({ error: 'Sign in required' }, 401)
  const { data: who, error: authError } = await supabase.auth.getUser(token)
  if (authError || !who?.user) return c.json({ error: 'Sign in required' }, 401)
  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', who.user.id).maybeSingle()
  if (!admin) return c.json({ error: 'Not allowed' }, 403)

  // 2. The application, as stored (never what the request says).
  const { data: app } = await supabase.from('applications')
    .select('ref, user_id, status, stage, team_message, data').eq('ref', ref).maybeSingle()
  if (!app || app.status !== 'submitted') return c.json({ error: 'Not found' }, 404)

  // 3. The owner, and whether they want these emails.
  const { data: owner } = await supabase.auth.admin.getUserById(app.user_id)
  const user = owner?.user
  const prefs = user?.user_metadata?.notify || {}
  if (!user?.email) return c.json({ ok: true, sent: false, reason: 'no_email' })
  if (prefs.none === true || prefs.updates === false) return c.json({ ok: true, sent: false, reason: 'turned_off' })
  if (!isNotifyConfigured(c.env)) return c.json({ ok: true, sent: false, reason: 'email_not_set_up' })

  const { subject, text, html } = buildStatusEmail({
    ref: app.ref, name: app.data?.name || user.user_metadata?.name, stage: app.stage,
    message: app.team_message, link: `${siteUrl(c.env)}/apply/${app.ref}`,
  })
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: c.env.NOTIFY_FROM, to: [user.email],
        reply_to: String(c.env.NOTIFY_TO || '').split(',')[0].trim() || undefined,
        subject, text, html,
      }),
    })
    if (!res.ok) return c.json({ ok: true, sent: false, reason: 'provider_error' })
  } catch {
    return c.json({ ok: true, sent: false, reason: 'provider_error' })
  }
  return c.json({ ok: true, sent: true })
})

applicationsRoute.all('*', (c) => c.json({ error: 'Method not allowed' }, 405))
