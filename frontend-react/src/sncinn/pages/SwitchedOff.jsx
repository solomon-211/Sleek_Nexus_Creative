// Shown when every hotel this person worked at has switched their access off.
// Different from a wrong password: this person needs to talk to their
// manager, not try again. The database already refuses them everything.
import { useSession } from '../lib/session'
import AuthFrame from './AuthFrame'

export default function SwitchedOff({ memberships }) {
  const { signOut } = useSession()
  const hotels = memberships.map((m) => m.hotels?.name).filter(Boolean)
  return (
    <AuthFrame eyebrow="ACCESS SWITCHED OFF" title="Your access has been switched off"
      intro={`${hotels.length ? hotels.join(', ') : 'Your hotel'} has switched off this account. Ask the hotel's owner or manager if you think this is a mistake.`}>
      <div className="ap-form">
        <button type="button" className="ap-submit" onClick={() => signOut()}>Sign out</button>
      </div>
    </AuthFrame>
  )
}
