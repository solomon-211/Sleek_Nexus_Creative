// POST /api/account/delete — an applicant permanently deletes their own
// account from My account → Privacy & data.
//
// The request carries the applicant's Supabase access token, so only the
// signed-in person can delete themselves. Their uploaded files are removed
// first; deleting the user then removes their applications too (the
// applications table cascades on the user). Admin accounts are refused, so
// the dashboard can never lock itself out.
import { Hono } from 'hono'
import { getSupabase } from '../lib/supabase.js'

const BUCKET = 'application-files'

/** Every file path under the user's folder: <uid>/<application ID>/<file>. */
async function userFiles(supabase, uid) {
  const store = supabase.storage.from(BUCKET)
  const { data: folders, error } = await store.list(uid, { limit: 1000 })
  if (error) throw error
  const paths = []
  for (const f of folders ?? []) {
    if (f.id) { paths.push(`${uid}/${f.name}`); continue } // a file directly in the folder
    const { data: files, error: e2 } = await store.list(`${uid}/${f.name}`, { limit: 1000 })
    if (e2) throw e2
    for (const x of files ?? []) paths.push(`${uid}/${f.name}/${x.name}`)
  }
  return paths
}

export const accountRoute = new Hono()

accountRoute.post('/delete', async (c) => {
  const supabase = getSupabase(c.env)
  if (!supabase) return c.json({ error: 'Service unavailable' }, 503)

  const token = (c.req.header('Authorization') || '').replace(/^Bearer\s+/i, '')
  if (!token) return c.json({ error: 'Please log in again, then try once more.' }, 401)
  const { data: who, error: authError } = await supabase.auth.getUser(token)
  if (authError || !who?.user) return c.json({ error: 'Please log in again, then try once more.' }, 401)

  // A deliberate second check that the person meant it.
  const body = await c.req.json().catch(() => ({}))
  if (body?.confirm !== 'DELETE') return c.json({ error: 'Type DELETE to confirm.' }, 400)

  const uid = who.user.id
  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', uid).maybeSingle()
  if (admin) return c.json({ error: 'Admin accounts cannot be deleted here. Ask the site owner.' }, 403)

  const paths = await userFiles(supabase, uid)
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + 100))
    if (error) throw error
  }
  const { error: delError } = await supabase.auth.admin.deleteUser(uid)
  if (delError) throw delError
  return c.json({ ok: true, filesRemoved: paths.length })
})

accountRoute.all('*', (c) => c.json({ error: 'Method not allowed' }, 405))
