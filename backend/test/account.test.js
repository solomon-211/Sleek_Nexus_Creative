import { describe, it, expect, vi, beforeEach } from 'vitest'

const state = {}
vi.mock('../src/lib/supabase.js', () => ({
  getSupabase: () => ({
    auth: {
      getUser: async (t) => (t === 'good' ? { data: { user: { id: state.uid } }, error: null } : { data: null, error: new Error('bad') }),
      admin: { deleteUser: async (id) => { state.deleted.push(id); return { error: null } } },
    },
    from: () => ({ select: () => ({ eq: (_c, v) => ({ maybeSingle: async () => ({ data: state.admins.includes(v) ? { user_id: v } : null }) }) }) }),
    storage: { from: () => ({
      list: async (path) => ({ data: state.tree[path] ?? [], error: null }),
      remove: async (paths) => { state.removed.push(...paths); return { error: null } },
    }) },
  }),
}))
const { default: app } = await import('../src/index.js')
const env = { CORS_ORIGIN: 'https://sleeknexuscreative.com' }
const call = (token, body = { confirm: 'DELETE' }) => app.request('/api/account/delete', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
}, env)

beforeEach(() => {
  Object.assign(state, {
    uid: 'u1', admins: [], deleted: [], removed: [],
    tree: { u1: [{ id: null, name: '2090869603' }], 'u1/2090869603': [{ id: 'f1', name: 'plan.pdf' }, { id: 'f2', name: 'photo.jpg' }] },
  })
})

describe('POST /api/account/delete', () => {
  it('needs a signed-in user and the word DELETE', async () => {
    expect((await call(null)).status).toBe(401)
    expect((await call('bad')).status).toBe(401)
    expect((await call('good', { confirm: 'yes' })).status).toBe(400)
    expect(state.deleted).toEqual([])
  })

  it('removes the files, then the account', async () => {
    const res = await call('good')
    expect(await res.json()).toEqual({ ok: true, filesRemoved: 2 })
    expect(state.removed).toEqual(['u1/2090869603/plan.pdf', 'u1/2090869603/photo.jpg'])
    expect(state.deleted).toEqual(['u1'])
  })

  it('refuses admin accounts', async () => {
    state.admins = ['u1']
    expect((await call('good')).status).toBe(403)
    expect(state.deleted).toEqual([])
  })
})
