import { describe, it, expect, vi } from 'vitest'
import { confirmApplicant, buildConfirmation } from '../src/lib/confirm.js'

const env = { RESEND_API_KEY: 'k', NOTIFY_TO: 'team@snc.com', NOTIFY_FROM: 'SNC <hello@snc.com>', CORS_ORIGIN: 'https://sleeknexuscreative.com' }
const NOW = Date.parse('2026-12-21T12:00:00Z')
const app = { ref: '2090869603', status: 'submitted', user_id: 'u1', program: 'health', data: { name: 'Amina Deng', problemTitle: 'Digital records <b>' }, submitted_at: '2026-12-21T11:58:00Z' }

function fakeDb({ row = app, user = { email: 'owner@clinic.org' } } = {}) {
  const eq = vi.fn(() => ({ maybeSingle: async () => ({ data: row, error: null }) }))
  return {
    eq,
    from: vi.fn(() => ({ select: () => ({ eq }) })),
    auth: { admin: { getUserById: vi.fn(async () => ({ data: { user }, error: null })) } },
  }
}
const submission = { service: 'Application: Health & clinics', message: 'Application 2090869603 · Health & clinics\n...' }
const ok = () => vi.fn(async () => ({ ok: true }))

describe('applicant confirmation email', () => {
  it('sends to the account owner, never to an address in the request', async () => {
    const send = ok(), db = fakeDb()
    expect(await confirmApplicant(env, db, { ...submission, email: 'victim@else.com' }, send, NOW)).toBe(true)
    expect(db.eq).toHaveBeenCalledWith('ref', '2090869603')
    const body = JSON.parse(send.mock.calls[0][1].body)
    expect(body.to).toEqual(['owner@clinic.org'])
    expect(body.subject).toContain('2090869603')
    expect(body.html).toContain('https://sleeknexuscreative.com/apply/2090869603')
    expect(body.html).not.toContain('<b>')
  })

  it('sends nothing for other forms, unknown, draft or old applications', async () => {
    const send = ok()
    expect(await confirmApplicant(env, fakeDb(), { service: 'Website', message: '2090869603' }, send, NOW)).toBe(false)
    expect(await confirmApplicant(env, fakeDb({ row: null }), submission, send, NOW)).toBe(false)
    expect(await confirmApplicant(env, fakeDb({ row: { ...app, status: 'draft' } }), submission, send, NOW)).toBe(false)
    expect(await confirmApplicant(env, fakeDb({ row: { ...app, submitted_at: '2026-12-20T10:00:00Z' } }), submission, send, NOW)).toBe(false)
    expect(await confirmApplicant(env, fakeDb(), { ...submission, message: 'no reference' }, send, NOW)).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })

  it('does nothing when email is not configured, and never throws', async () => {
    const send = ok()
    expect(await confirmApplicant({}, fakeDb(), submission, send, NOW)).toBe(false)
    const broken = { from: () => { throw new Error('db down') } }
    expect(await confirmApplicant(env, broken, submission, send, NOW)).toBe(false)
    expect(await confirmApplicant(env, fakeDb(), submission, vi.fn(async () => ({ ok: false, status: 500, text: async () => '' })), NOW)).toBe(false)
  })

  it('builds a plain-text version too', () => {
    const e = buildConfirmation({ ref: '2090869603', program: 'business', name: 'Amina Deng', project: 'Online shop', link: 'https://x/apply/2090869603' })
    expect(e.text).toMatch(/Hi Amina/)
    expect(e.text).toMatch(/Business & startups/)
  })
})
