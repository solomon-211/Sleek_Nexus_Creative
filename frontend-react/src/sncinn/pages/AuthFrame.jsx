// The frame around sign-in, create account, set-up and "launching soon": a
// frosted-glass card over the courtyard photo (the first SNCInn build's
// sign-in design; styles in ../auth.css).
import { Link } from 'react-router-dom'
import '../auth.css'

export default function AuthFrame({ eyebrow, title, intro, wide = false, children, footer }) {
  return (
    <div className={`ap-auth${wide ? ' ap-register' : ''}`}>
      <main className="ap-main">
        <Link to="/sncinn" className="ap-logo-link" aria-label="SNCInn home">
          <img src="/images/sncinn-logo-light.png" alt="SNCInn — Hotel Management System" className="ap-logo" width="640" height="308" />
        </Link>
        {eyebrow && <p className="ap-welcome">{eyebrow}</p>}
        <h1 className="ap-title">{title}</h1>
        {intro && <p className="ap-intro">{intro}</p>}
        {children}
        {footer && <div className="ap-links">{footer}</div>}
      </main>
      <footer className="ap-footer">
        <div className="ap-footer-inner">
          <Link to="/sncinn">← Back to SNCInn</Link>
          <span>Copyright © {new Date().getFullYear()} Sleek Nexus Creative. All rights reserved.</span>
        </div>
      </footer>
    </div>
  )
}

/** Stacked floating-label fields; wrap several in <div className="ap-group">. */
export function GlassField({ name, label, type = 'text', ...rest }) {
  return (
    <div className="ap-field">
      <input id={`ap-${name}`} name={name} type={type} placeholder=" " spellCheck={false} {...rest} />
      <label htmlFor={`ap-${name}`}>{label}</label>
    </div>
  )
}
