// /sncinn/login: the three ways in. Each kind of account has its own door and
// its own portal: owners, managers (and their staff), and guests.
import { Link } from 'react-router-dom'
import { DOORS } from '../lib/access'
import AuthFrame from './AuthFrame'

const ICONS = { owner: 'fa-crown', manager: 'fa-clipboard-list', tenant: 'fa-suitcase-rolling' }

export default function Doors() {
  return (
    <AuthFrame eyebrow="WELCOME TO SNCINN" title="How are you signing in?" intro="Owners, managers and guests each have their own account and their own sign-in."
      footer={<p>Just looking? <Link to="/sncinn/demo" className="font-semibold text-[#FFB07A] hover:underline">Explore the demo</Link></p>}>
      <div className="w-full">
        {Object.values(DOORS).map((d) => (
          <Link key={d.key} to={d.login} className="ap-choice">
            <span className="ap-choice-icon"><i className={`fas ${ICONS[d.key]}`} aria-hidden="true" /></span>
            <span><strong>{d.title}</strong><span className="ap-choice-sub">{d.blurb}</span></span>
          </Link>
        ))}
      </div>
    </AuthFrame>
  )
}
