// The frame around sign-in, create account, set-up and "launching soon": a
// split screen. Left, the brand panel (the courtyard photo under navy) saying
// what this kind of account is for; right, the form. With `door`, the form is
// headed by the Owner / Manager / Guest switch. Styles in ../auth.css.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DOORS, rememberDoor } from '../lib/access'
import '../auth.css'

const ICONS = { owner: 'fa-user-tie', manager: 'fa-clipboard-list', tenant: 'fa-suitcase-rolling' }
// One message and three features: a reminder of what is inside, not a sales
// page (whoever signs in already has an account).
const PANEL = {
  owner: { label: 'Owner account', lines: ['Your hotel', 'at a glance'], text: 'See how your hotel is doing today, wherever you are.',
    points: [['fa-sack-dollar', 'Money in', 'Today and this month'], ['fa-chart-line', 'Reports', 'Ready for Excel'], ['fa-tag', 'Rooms & rates', 'Change them anytime']] },
  manager: { label: 'Manager account', lines: ['Run today', 'from one screen'], text: 'Everything the front desk needs, from check-in to check-out.',
    points: [['fa-calendar-days', 'Bookings', 'One live calendar'], ['fa-bell-concierge', 'Guest requests', 'The moment they ask'], ['fa-spray-can-sparkles', 'Rooms & cleaning', 'Know what is ready']] },
  tenant: { label: 'Guest account', lines: ['Your stay', 'in your hands'], text: 'Your room, your bill and the hotel’s services, on your phone.',
    points: [['fa-bed', 'Book a room', 'At any SNCInn hotel'], ['fa-receipt', 'Your bill', 'Nothing hidden'], ['fa-bell-concierge', 'Room service', 'Order with a tap']] },
  none: { label: 'Hotel management', lines: ['Your whole hotel', 'one screen'], text: 'Bookings, bills and guests together, even when the internet drops.',
    points: [['fa-calendar-days', 'Bookings', 'One live calendar'], ['fa-receipt', 'USD & SSP bills', 'Both currencies'], ['fa-bell-concierge', 'Guest requests', 'The moment they ask']] },
}

export default function AuthFrame({ door, eyebrow, title, intro, wide = false, children, footer }) {
  const panel = PANEL[door ?? 'none']
  useEffect(() => { if (door) rememberDoor(door) }, [door])
  return (
    <div className="ap-auth">
      <aside className="ap-side">
        <Link to="/sncinn" aria-label="SNCInn home"><img src="/images/sncinn-logo-light.png" alt="SNCInn — Hotel Management System" className="ap-logo" width="640" height="308" /></Link>
        <div className="ap-pitch">
          <p className="ap-tag">{panel.label}</p>
          <p className="ap-slogan">{panel.lines[0]}<br /><span>{panel.lines[1]}</span></p>
          <p className="ap-pitch-text">{panel.text}</p>
          <ul className="ap-points">
            {panel.points.map(([icon, text, sub]) => (
              <li key={text}>
                <i className={`fas ${icon}`} aria-hidden="true" />
                <span>{text}<small>{sub}</small></span>
              </li>
            ))}
          </ul>
        </div>
        {/* Plain facts about the product, instead of a sales line. */}
        <p className="ap-facts"><span>Built in Juba</span><span>Works offline</span><span>Bills in USD &amp; SSP</span></p>
      </aside>

      <div className="ap-right">
        <header className="ap-bar">
          <Link to="/sncinn" className="ap-bar-logo" aria-label="SNCInn home"><img src="/images/sncinn-logo-light.png" alt="SNCInn" className="ap-logo" width="640" height="308" /></Link>
          <Link to="/sncinn" className="ap-back"><i className="fas fa-arrow-left" aria-hidden="true" /> Back to site</Link>
        </header>
        <main className={`ap-main${wide ? ' ap-wide' : ''}`}>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="ap-title">{title}</h1>
          {intro && <p className="ap-intro">{intro}</p>}
          {door && (
            <nav className="ap-roles" aria-label="Account type">
              {Object.values(DOORS).map((d) => (
                <Link key={d.key} to={d.login} replace aria-current={d.key === door ? 'page' : undefined}>
                  <i className={`fas ${ICONS[d.key]}`} aria-hidden="true" /> {d.label}
                </Link>
              ))}
            </nav>
          )}
          {children}
          {footer && <div className="ap-links">{footer}</div>}
          <p className="ap-safe"><i className="fas fa-lock" aria-hidden="true" /> Each account sees only its own information.</p>
        </main>
        <p className="ap-copy">© {new Date().getFullYear()} SNCInn by Sleek Nexus Creative</p>
      </div>
    </div>
  )
}

/** A labelled field; passwords get a show/hide button. Wrap several in <div className="ap-group">. */
export function GlassField({ name, label, type = 'text', ...rest }) {
  const [shown, setShown] = useState(false)
  const secret = type === 'password'
  return (
    <div className="ap-field">
      <label htmlFor={`ap-${name}`}>{label}</label>
      <input id={`ap-${name}`} name={name} type={secret && shown ? 'text' : type} spellCheck={false} {...rest} />
      {secret && (
        <button type="button" className="ap-eye" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'}>
          <i className={`fas ${shown ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
