// The guest (tenant) portal, reached by scanning the QR code in the room. No
// account needed: the room's code identifies it. Shows the current stay, the
// bill, one-tap requests and what happened to them. Big targets, few words,
// works on any phone.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BedDouble, CalendarDays, Phone, Clock3, CircleCheck, Loader2, Send, ArrowLeft, Receipt } from 'lucide-react'
import { supabase, isDemo } from '../lib/client'
import { REQUEST_KINDS, usd, ssp, day, ago, nightsBetween, isoDate } from '../lib/format'

const STATUS = {
  open: { label: 'Sent', tone: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  acknowledged: { label: 'On the way', tone: 'bg-sky-50 text-sky-700 ring-sky-600/20' },
  done: { label: 'Done', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
}

export default function GuestRequest() {
  const { token } = useParams()
  const [info, setInfo] = useState(() => (supabase ? undefined : null))
  const [kind, setKind] = useState(null)
  const [note, setNote] = useState('')
  const [urgency, setUrgency] = useState('normal')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(() => supabase.rpc('guest_stay', { p_token: token }).then(({ data, error: e }) => {
    if (e) setError('We could not reach the hotel system. Please call reception.')
    setInfo(data ?? null)
  }), [token])

  useEffect(() => {
    if (!supabase) return undefined
    load()
    const t = setInterval(load, 20_000) // request statuses update while the page is open
    return () => clearInterval(t)
  }, [load])

  async function send() {
    setBusy(true); setError(null)
    const { error: e } = await supabase.rpc('submit_guest_request', { p_token: token, p_kind: kind, p_note: note || null, p_urgency: urgency })
    setBusy(false)
    if (e) setError(e.message?.includes('Too many') ? e.message : 'That did not go through. Please try again or call reception.')
    else { setSent(true); setKind(null); setNote(''); setUrgency('normal'); load() }
  }

  if (info === undefined) {
    return <div className="flex min-h-screen items-center justify-center bg-[#F5F6F8]"><Loader2 className="animate-spin text-gray-400" aria-label="Loading" /></div>
  }

  if (!info) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F8] p-6">
        <div className="max-w-sm rounded-3xl bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-xl font-black text-dark">This code is not active</h1>
          <p className="mt-2 text-gray-600">{error ?? 'Please call reception for help.'}</p>
        </div>
      </div>
    )
  }

  const { hotel, room, stay, requests } = info
  const rate = Number(hotel.exchange_rate)
  const left = stay ? Math.max(0, nightsBetween(isoDate(), stay.check_out)) : 0
  const extrasTotal = stay ? stay.extras.reduce((s, e) => s + Number(e.amount_usd), 0) : 0

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-12">
      {isDemo && (
        <div className="bg-gradient-to-r from-primary to-[#ff9a52] px-4 py-3 text-dark">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <p className="text-sm font-semibold">Demo · Guest view: what the guest in room {room.number} sees after scanning the QR code.</p>
            <Link to="/sncinn/app" className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-dark px-3 py-2 text-sm font-semibold text-white">
              <ArrowLeft size={15} aria-hidden="true" /> Back to hotel view
            </Link>
          </div>
        </div>
      )}

      {/* Welcome */}
      <header className="relative overflow-hidden bg-dark px-5 pb-16 pt-8 text-white">
        <div className="relative mx-auto max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">{hotel.name}</p>
          <h1 className="mt-2 font-heading text-3xl font-black tracking-tight">{stay ? `Welcome, ${stay.first_name}` : `Room ${room.number}`}</h1>
          <p className="mt-1 text-white/70">{stay ? 'We hope you are enjoying your stay. Anything you need, ask here.' : 'Need something? Ask here and the team will come to you.'}</p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><BedDouble size={15} aria-hidden="true" /> Room {room.number} · {room.type}</span>
            {stay && <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><CalendarDays size={15} aria-hidden="true" /> {day(stay.check_in)} → {day(stay.check_out)}</span>}
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-10 max-w-xl space-y-4 px-4">
        {stay && (
          <section className="grid grid-cols-3 divide-x divide-gray-100 rounded-2xl bg-white shadow-[0_8px_24px_rgba(16,24,40,0.08)]">
            <div className="p-4 text-center"><p className="font-heading text-2xl font-black text-dark">{left}</p><p className="text-xs text-gray-500">night{left === 1 ? '' : 's'} left</p></div>
            <div className="p-4 text-center"><p className="font-heading text-2xl font-black text-dark">{hotel.checkout_time?.slice(0, 5)}</p><p className="text-xs text-gray-500">check-out time</p></div>
            <div className="p-4 text-center"><p className="font-heading text-2xl font-black text-dark">{stay.nights}</p><p className="text-xs text-gray-500">night stay</p></div>
          </section>
        )}

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-heading text-lg font-black text-dark">How can we help?</h2>
          {sent && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800" role="status">
              <CircleCheck size={18} aria-hidden="true" /> Request sent. The team has been alerted.
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Object.entries(REQUEST_KINDS).map(([k, { label, icon }]) => (
              <button key={k} type="button" onClick={() => { setKind(k); setSent(false) }} aria-pressed={kind === k}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-sm font-semibold transition-all ${kind === k ? 'border-primary bg-primary/10 text-dark' : 'border-gray-100 bg-gray-50 text-gray-700 hover:border-gray-200'}`}>
                <span className={`flex h-11 w-11 items-center justify-center rounded-full ${kind === k ? 'bg-primary text-dark' : 'bg-white text-gray-500 shadow-sm'}`}>
                  <i className={`fas ${icon}`} aria-hidden="true" />
                </span>
                {label}
              </button>
            ))}
          </div>
          {kind && (
            <>
              <div className="mt-4">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">How soon?</span>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="How soon">
                  {[['low', 'Can wait'], ['normal', 'Soon'], ['urgent', 'Urgent']].map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={urgency === v} onClick={() => setUrgency(v)}
                      className={`rounded-xl border-2 py-2.5 text-sm font-semibold transition-colors ${urgency === v ? (v === 'urgent' ? 'border-red-500 bg-red-50 text-red-700' : 'border-primary bg-primary/10 text-dark') : 'border-gray-100 bg-gray-50 text-gray-600'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">Anything to add? (optional)</span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3}
                  className="w-full rounded-xl border-gray-200 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20" />
              </label>
              {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
              <button type="button" disabled={busy} onClick={send}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-bold text-dark disabled:opacity-50">
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Send size={17} aria-hidden="true" />} {busy ? 'Sending…' : 'Send request'}
              </button>
            </>
          )}
        </section>

        {requests.length > 0 && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-heading text-lg font-black text-dark">Your requests</h2>
            <ul className="mt-3 divide-y divide-gray-100">
              {requests.map((r) => (
                <li key={r.created_at} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500"><i className={`fas ${REQUEST_KINDS[r.kind]?.icon} text-sm`} aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-dark">{REQUEST_KINDS[r.kind]?.label}</p>
                    <p className="truncate text-xs text-gray-500">{r.note ? `“${r.note}” · ` : ''}{ago(r.created_at)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS[r.status].tone}`}>{STATUS[r.status].label}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {stay && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-heading text-lg font-black text-dark"><Receipt size={19} aria-hidden="true" /> Your bill</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-gray-600">Room, {stay.nights} night{stay.nights === 1 ? '' : 's'}</dt><dd className="font-semibold">{usd(Number(stay.total_usd) - extrasTotal)}</dd></div>
              {stay.extras.map((e, i) => (
                <div key={i} className="flex justify-between"><dt className="text-gray-600">{e.description}</dt><dd className="font-semibold">{usd(e.amount_usd)}</dd></div>
              ))}
              <div className="flex justify-between border-t border-gray-100 pt-2"><dt className="text-gray-600">Paid</dt><dd className="font-semibold text-emerald-700">−{usd(stay.paid_usd)}</dd></div>
            </dl>
            <div className={`mt-4 flex items-center justify-between rounded-xl px-4 py-3 ${Number(stay.balance_usd) > 0 ? 'bg-orange-50' : 'bg-emerald-50'}`}>
              <span className="font-semibold text-dark">{Number(stay.balance_usd) > 0 ? 'To pay at check-out' : 'All paid, thank you'}</span>
              <span className="text-right">
                <span className="block font-heading text-xl font-black text-dark">{usd(Math.max(0, stay.balance_usd))}</span>
                {Number(stay.balance_usd) > 0 && <span className="text-xs text-gray-600">{ssp(stay.balance_usd * rate)}</span>}
              </span>
            </div>
            <p className="mt-2 text-xs text-gray-500">Pay at reception in cash, mobile money or bank transfer, in USD or SSP.</p>
          </section>
        )}

        <section className="flex items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm">
          <div>
            <p className="font-semibold text-dark">Reception</p>
            <p className="flex items-center gap-1.5 text-sm text-gray-500"><Clock3 size={14} aria-hidden="true" /> Open 24 hours</p>
          </div>
          {hotel.phone && (
            <a href={`tel:${hotel.phone}`} className="flex items-center gap-2 rounded-xl bg-dark px-4 py-3 text-sm font-semibold text-white">
              <Phone size={16} aria-hidden="true" /> Call
            </a>
          )}
        </section>
        <p className="pt-2 text-center text-xs text-gray-400">Powered by SNCInn · Sleek Nexus Creative</p>
      </main>
    </div>
  )
}
