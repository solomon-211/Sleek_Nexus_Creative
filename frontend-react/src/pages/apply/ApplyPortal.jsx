// SNC Apply: the online applications portal under /apply. Businesses, schools,
// clinics, NGOs, farms, public offices and students apply for help with a
// project; applicants have their own accounts (lib/apply-auth.js) and their
// applications are stored per account (lib/applications.js).
import { useEffect } from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { useApplicant, PORTAL_OPEN } from '../../lib/apply-auth'
import { setPortalSignedIn, isPortalAuthPage } from '../../lib/portal-chrome'
import { EMAIL, whatsappUrl } from '../../lib/site'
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

/** Shown on every /apply page while the portal is disconnected. */
function PortalPaused() {
  // Log-in and register pages hide the website navbar, so give a way back.
  const bare = isPortalAuthPage(useLocation().pathname)
  return (
    <>
    {bare && (
      <div className="bg-[#13232D] text-white">
        <div className="container-page flex min-h-[3.75rem] items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white"><img src="/images/snc-logo.png" alt="" className="h-7 w-7" /></span>
            <span className="text-[1.15rem] font-semibold tracking-tight sm:text-[1.3rem]">Sleek Nexus Creative</span>
          </Link>
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"><i className="fas fa-arrow-left" aria-hidden="true" /> Main website</Link>
        </div>
      </div>
    )}
    <div className="flex min-h-[70vh] items-center justify-center bg-gray-50 px-4 py-16">
      <SEO title="Online applications | Sleek Nexus Creative" description={DESC} canonical="/apply" />
      <div className="w-full max-w-lg rounded-[1.75rem] bg-white p-8 text-center shadow-[0_24px_60px_-36px_rgba(19,35,45,0.45)] sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#FFF1E7] text-xl text-primary"><i className="fas fa-screwdriver-wrench" aria-hidden="true" /></span>
        <h1 className="mt-5 font-heading text-2xl font-black text-dark sm:text-3xl">Online applications are paused</h1>
        <p className="mt-3 leading-relaxed text-muted">
          We are working on the client portal and it will be back soon. You can still tell us about your project:
          send a project brief or message us, and the team will reply.
        </p>
        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <Link to="/get-started#project-form" className="btn-primary w-full">Send a project brief</Link>
          <a href={whatsappUrl('Hi Sleek Nexus Creative! I would like to apply for help with a project.')} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">
            <i className="fab fa-whatsapp" aria-hidden="true" /> WhatsApp us
          </a>
        </div>
      </div>
    </div>
    </>
  )
}

export default function ApplyPortal() {
  return PORTAL_OPEN ? <OpenPortal /> : <PortalPaused />
}

function OpenPortal() {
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
