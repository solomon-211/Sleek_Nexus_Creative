// SNC Apply: the online applications portal under /apply. Businesses, schools,
// clinics, NGOs, farms, public offices and students apply for help with a
// project; applicants have their own accounts (lib/apply-auth.js) and their
// applications are stored per account (lib/applications.js).
import { useEffect } from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { useApplicant } from '../../lib/apply-auth'
import { setPortalSignedIn, isPortalAuthPage } from '../../lib/portal-chrome'
import { EMAIL } from '../../lib/site'
import SEO from '../../components/ui/SEO'
import { PortalBar, RequireUser } from './ui'
import Programs from './Programs'
import SignIn, { Welcome } from './SignIn'
import MyApplications, { StartApplication } from './MyApplications'
import { Overview, TaskPage, ReviewPage } from './Application'
import Account from './Account'

const DESC = 'Apply online for help from Sleek Nexus Creative. Businesses, schools, clinics, NGOs, farms, public offices and young innovators: describe your project and apply for the help you are looking for.'

/** The portal's own slim footer, shown instead of the website footer when signed in. */
function PortalFooter() {
  const link = 'hover:text-dark hover:underline'
  return (
    <footer className="border-t border-gray-200 bg-gray-50 print:hidden">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted">
        <p className="flex items-center gap-2">
          <img src="/images/snc-logo.png" alt="" className="h-6 w-6" />
          © {new Date().getFullYear()} Sleek Nexus Creative · Online applications
        </p>
        <nav className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="Portal footer">
          <a href={`mailto:${EMAIL}`} className={link}>Help</a><span aria-hidden="true">|</span>
          <Link to="/privacy" className={link}>Privacy</Link><span aria-hidden="true">|</span>
          <Link to="/terms" className={link}>Terms</Link><span aria-hidden="true">|</span>
          <Link to="/" className={link}>Main website</Link>
        </nav>
      </div>
    </footer>
  )
}

export default function ApplyPortal() {
  const { user } = useApplicant()
  const { pathname } = useLocation()
  // Tell the site layout to drop its footer while an applicant is signed in.
  useEffect(() => { setPortalSignedIn(!!user) }, [user])
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <SEO title="Apply for help | Sleek Nexus Creative" description={DESC} canonical="/apply" />
      <PortalBar />
      <div className="flex-1">
      <Routes>
        <Route index element={<Programs />} />
        <Route path="welcome" element={<Welcome />} />
        <Route path="login" element={<SignIn key="login" mode="login" />} />
        <Route path="register" element={<SignIn key="register" mode="register" />} />
        <Route path="applications" element={<RequireUser><MyApplications /></RequireUser>} />
        <Route path="account" element={<RequireUser><Account /></RequireUser>} />
        <Route path="new/:program" element={<RequireUser><StartApplication /></RequireUser>} />
        <Route path=":ref" element={<RequireUser><Overview /></RequireUser>} />
        <Route path=":ref/task/:taskId" element={<RequireUser><TaskPage /></RequireUser>} />
        <Route path=":ref/review" element={<RequireUser><ReviewPage /></RequireUser>} />
        <Route path="*" element={<Navigate to="/apply" replace />} />
      </Routes>
      </div>
      {(user || isPortalAuthPage(pathname)) && <PortalFooter />}
    </div>
  )
}
