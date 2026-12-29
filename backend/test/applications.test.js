import { describe, it, expect, vi, beforeEach } from 'vitest'

const state = {}
vi.mock('../src/lib/supabase.js', () => ({
  getSupabase: (env) => env.SUPABASE_URL ? {
    auth: {
      getUser: async (t) => (t === 'admin-token' ? { data: { user: { id: 'admin1' } }, error: null } : t === 'user-token' ? { data: { user: { id: 'u2' } }, error: null } : { data: null, error: new Error('bad') }),
      admin: { getUserById: async () => ({ data: { user: state.owner }, error: null }) },
    },
    from: (table) => ({ select: () => ({ eq: (_c, v) => ({ maybeSingle: async () => ({
      data: table === 'admins' ? (v === 'admin1' ? { user_id: 'admin1' } : null) : state.app, error: null }) }) }) }),
  } : null,
}))
const { default: app } = await import('../src/index.js')

const env = { SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'k', CORS_ORIGIN: 'https://sleeknexuscreative.com', RESEND_API_KEY: 'r', NOTIFY_TO: 'team@snc.com', NOTIFY_FROM: 'SNC <hi@snc.com>' }
const call = (token, ref = '2090869603', e = env) => app.request(`/api/applications/${ref}/notify`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {} }, e)

beforeEach(() => {
  state.app = { ref: '2090869603', user_id: 'u1', status: 'submitted', stage: 'shortlisted', team_message: 'We will call you.', data: { name: 'Amina Deng' } }
  state.owner = { email: 'amina@clinic.org', user_metadata: { notify: { updates: true } } }
  vi.unstubAllGlobals()
})

describe('POST /api/applications/:ref/notify', () => {
  it('lets only signed-in admins send', async () => {
    expect((await call(null)).status).toBe(401)
    expect((await call('garbage')).status).toBe(401)
    expect((await call('user-token')).status).toBe(403)
    expect((await call('admin-token', 'bad-ref')).status).toBe(400)
  })

  it('emails the owner the stage and the team message', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    const res = await call('admin-token')
    expect(await res.json()).toEqual({ ok: true, sent: true })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.to).toEqual(['amina@clinic.org'])
    expect(body.subject).toMatch(/Shortlisted/)
    expect(body.html).toContain('We will call you.')
  })

  it('respects the applicant turning updates off, and skips drafts', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    state.owner.user_metadata.notify = { updates: false }
    expect(await (await call('admin-token')).json()).toMatchObject({ sent: false, reason: 'turned_off' })
    state.owner.user_metadata.notify = { updates: true, none: true }
    expect(await (await call('admin-token')).json()).toMatchObject({ sent: false, reason: 'turned_off' })
    state.app.status = 'draft'
    expect((await call('admin-token')).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
