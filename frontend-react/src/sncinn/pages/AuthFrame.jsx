// The frame around sign-in, create account, set-up and "launching soon": a
// split screen. Left, the courtyard photo with one welcome box saying what
// this kind of account is for; right, the form. With `door`, the form is
// headed by the Owner / Manager / Guest switch. Styles in ../auth.css.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DOORS, rememberDoor } from '../lib/access'
import '../auth.css'

const ICONS = { owner: 'fa-user-tie', manager: 'fa-clipboard-list', tenant: 'fa-suitcase-rolling' }
// The photo with one box on it: a welcome and a few plain sentences about
// this account (whoever signs in already has one, so no sales points).
const PANEL = {
  owner: { title: 'Welcome to SNCInn', text: 'The owner account shows how your hotel is doing: money in, rooms filled, bookings and guest requests, from wherever you are. Sign in with the email and password you set up for your hotel.' },
  manager: { title: 'Welcome to SNCInn', text: 'The manager account runs the hotel day to day: bookings, guests, requests, rooms, cleaning and repairs. Sign in with the account your hotel set up for you.' },
  tenant: { title: 'Welcome to SNCInn', text: 'Your guest account holds your stay, your bill and the hotel\u2019s services. Report a problem or ask for anything from your phone, and the hotel replies here.' },
  none: { title: 'Welcome to SNCInn', text: 'Hotel management built in Juba: bookings, bills in USD and SSP, and guest requests on one screen, even when the internet drops.' },
}

export default function AuthFrame({ door, eyebrow, title, intro, wide = false, children, footer }) {
  const panel = PANEL[door ?? 'none']
  useEffect(() => { if (door) rememberDoor(door) }, [door])
  return (
    <div className="ap-auth">
      <aside className="ap-side">
        <Link to="/sncinn" className="ap-side-logo" aria-label="SNCInn home"><img src="/images/sncinn-logo-light.png" alt="SNCInn — Hotel Management System" className="ap-logo" width="640" height="308" /></Link>
        <div className="ap-welcome">
          <h2>{panel.title}</h2>
          <p>{panel.text}</p>
        </div>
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
