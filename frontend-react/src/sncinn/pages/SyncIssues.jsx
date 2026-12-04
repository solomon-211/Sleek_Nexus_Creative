// Changes saved on this device while offline: waiting to send, or refused by
// the server when they were sent (e.g. the room was booked by someone else).
import { useOnline, useOutbox, flush, dismissFailed } from '../lib/offline'
import { dateTime } from '../lib/format'
import { Button, Card, Empty, Notice, PageHead } from '../ui'

export default function SyncIssues() {
  const online = useOnline()
  const { pending, failed, syncing } = useOutbox()
  return (
    <>
      <PageHead title="Saved changes" subtitle="Work done offline is kept on this device and sent automatically when the connection returns."
        actions={<Button icon="fa-rotate" disabled={!online || syncing || !pending.length} onClick={flush}>{syncing ? 'Sending…' : 'Send now'}</Button>} />
      {!online && <div className="mb-4"><Notice tone="yellow">You are offline. Keep working; everything below will be sent when you reconnect.</Notice></div>}

      <Card title={`Need attention (${failed.length})`} className="mb-6" padded={false}>
        {failed.length === 0 ? <Empty icon="fa-circle-check" title="Nothing needs attention" /> : (
          <ul className="divide-y divide-gray-100">
            {failed.map((f) => (
              <li key={f.qid} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-semibold">{f.label}</p>
                  <p className="text-sm text-red-700">{f.error}</p>
                  <p className="text-xs text-gray-500">Saved offline {dateTime(f.queuedAt)}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => dismissFailed(f.qid)}>I've dealt with it</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={`Waiting to send (${pending.length})`} padded={false}>
        {pending.length === 0 ? <Empty icon="fa-cloud-arrow-up" title="Everything is sent" /> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {pending.map((p) => <li key={p.qid} className="flex justify-between px-5 py-3"><span>{p.label}</span><span className="text-gray-500">{dateTime(p.queuedAt)}</span></li>)}
          </ul>
        )}
      </Card>
    </>
  )
}
