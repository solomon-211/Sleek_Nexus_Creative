// SNCInn, the hotel management app, served by the SNC site under /sncinn.
// Loaded as its own chunk, without the website's navbar and footer (see
// App.jsx). Routes:
//   /sncinn, /features, /hotels(/:slug), /pricing, /pilot   the public SNCInn website
//   /sncinn/demo             explore a sample hotel in the browser (no account)
//   /sncinn/login            the three ways in: owner, manager, guest
//   /sncinn/owner/login      owner sign-in      → /sncinn/owner/...  the owner's portal
//   /sncinn/manager/login    manager sign-in    → /sncinn/app/...    the manager's portal
//   /sncinn/stay/login       guest sign-in      → /sncinn/stay/...   the guest's own account
//   /sncinn/setup            register a hotel, or join one with a staff code
//   /sncinn/r/:token         guest request page behind the in-room QR code
//   /sncinn/print/invoice/:id  printable invoice / receipt
import { Suspense, useEffect } from 'react'
import { lazyPage } from '../lib/lazy-page'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { isConfigured, isDemo, startDemo, supabase } from './lib/client'
import { SessionProvider, useSession } from './lib/session'
import { page, doorOf } from './lib/access'
import { useBackToSnc } from './lib/back'
import { startSync } from './lib/offline'
import { Loading } from './ui'
import SwitchedOff from './pages/SwitchedOff'
import LaunchingSoon from './pages/LaunchingSoon'
import Login from './pages/Login'
import Doors from './pages/Doors'
import Setup from './pages/Setup'
import Shell from './Shell'

const GuestRequest = lazyPage(() => import('./pages/GuestRequest'))
// The public SNCInn website
const SiteLayout = lazyPage(() => import('./site/SiteLayout'))
const SiteHome = lazyPage(() => import('./site/Home'))
const SiteFeatures = lazyPage(() => import('./site/Features'))
const SiteHotels = lazyPage(() => import('./site/Hotels'))
const SiteHotel = lazyPage(() => import('./site/HotelPage'))
const SitePricing = lazyPage(() => import('./site/Pricing'))
const SiteContact = lazyPage(() => import('./site/Contact'))

const SITE_PATHS = ['/sncinn', '/sncinn/features', '/sncinn/hotels', '/sncinn/pricing', '/sncinn/contact', '/sncinn/pilot']
const isSitePath = (p) => SITE_PATHS.includes(p.replace(/\/$/, '') || '/sncinn') || p.startsWith('/sncinn/hotels/')
const Dashboard = lazyPage(() => import('./pages/Dashboard'))
const Calendar = lazyPage(() => import('./pages/Calendar'))
const Bookings = lazyPage(() => import('./pages/Bookings'))
const NewBooking = lazyPage(() => import('./pages/NewBooking'))
const BookingDetail = lazyPage(() => import('./pages/BookingDetail'))
const Guests = lazyPage(() => import('./pages/Guests'))
const GuestDetail = lazyPage(() => import('./pages/GuestDetail'))
const Rooms = lazyPage(() => import('./pages/Rooms'))
const Requests = lazyPage(() => import('./pages/Requests'))
const Housekeeping = lazyPage(() => import('./pages/Housekeeping'))
const Maintenance = lazyPage(() => import('./pages/Maintenance'))
const Reports = lazyPage(() => import('./pages/Reports'))
const Staff = lazyPage(() => import('./pages/Staff'))
const Settings = lazyPage(() => import('./pages/Settings'))
const SyncIssues = lazyPage(() => import('./pages/SyncIssues'))
const Invoice = lazyPage(() => import('./pages/Invoice'))
const Security = lazyPage(() => import('./pages/Security'))
const Services = lazyPage(() => import('./pages/Services'))
const Overview = lazyPage(() => import('./pages/owner/Overview'))
const TenantShell = lazyPage(() => import('./TenantShell'))
const T = (name) => lazyPage(() => import('./pages/tenant/TenantPages').then((m) => ({ default: m[name] })))
const MyStay = T('MyStay'); const ServicesAndRequests = T('ServicesAndRequests')
const MyBill = T('MyBill'); const MyBookings = T('MyBookings'); const Profile = T('Profile'); const BookStay = T('BookStay')

// Who may open each screen comes from lib/access.js (the same declaration
// the menu is built from); the database refuses the rest anyway.
function RequireStaff({ screen, children }) {
  const { user, mfaPending, memberships, membership, role, switchedOff, home, has } = useSession()
  const location = useLocation()
  if (user === undefined || (user && !mfaPending && memberships === null)) return <Loading label="Opening SNCInn…" />
  // Not signed in, or the second step is not done: to the sign-in page.
  if (!user || mfaPending) return <Navigate to={doorOf(location.pathname).login} replace state={{ from: location.pathname }} />
  if (switchedOff) return <SwitchedOff memberships={switchedOff} />
  if (!membership) return <Navigate to="/sncinn/setup" replace />
  if (!screen) return children
  const p = page(screen)
  if (!p.roles.includes(role)) return <Navigate to={home} replace />
  // Not in this hotel's plan: not in the app at all (plans are on the website).
  if (p.feature && !has(p.feature)) return <Navigate to={home} replace />
  return children
}

// One route, guarded by its screen's entry in lib/access.js.
const guard = (screen, el) => <RequireStaff screen={screen}>{el}</RequireStaff>

// The guest's own account: signed in (both steps) is all it takes; what they
// see is only ever their own stays (the database decides).
function RequireTenant({ children }) {
  const { user, mfaPending } = useSession()
  const location = useLocation()
  if (user === undefined) return <Loading label="Opening your account…" />
  if (!user || mfaPending) return <Navigate to="/sncinn/stay/login" replace state={{ from: location.pathname }} />
  return children
}

// The dashboard is the desk's; everyone else is sent to their own screen.
function Home() {
  const { role, home } = useSession()
  return page('dashboard').roles.includes(role) ? guard('dashboard', <Dashboard />) : <Navigate to={home} replace />
}

function AppRoutes() {
  useEffect(() => { startSync() }, [])
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/sncinn/demo" element={<Navigate to="/sncinn/app" replace />} />
        <Route path="/sncinn/login" element={<Doors />} />
        {/* Before launch, each door signs in with its demo accounts. */}
        <Route path="/sncinn/owner/login" element={isConfigured ? <Login door="owner" key="owner" /> : <LaunchingSoon door="owner" key="owner" />} />
        <Route path="/sncinn/manager/login" element={isConfigured ? <Login door="manager" key="manager" /> : <LaunchingSoon door="manager" key="manager" />} />
        <Route path="/sncinn/stay/login" element={isConfigured ? <Login door="tenant" key="tenant" /> : <LaunchingSoon door="tenant" key="tenant" />} />
        <Route path="/sncinn/manager" element={<Navigate to="/sncinn/app" replace />} />
        <Route path="/sncinn/setup" element={<Setup />} />
        <Route path="/sncinn/print/invoice/:id" element={guard('invoice', <Invoice />)} />

        {/* The owner's portal */}
        <Route path="/sncinn/owner" element={<RequireStaff><Shell portal="owner" /></RequireStaff>}>
          <Route index element={guard('overview', <Overview />)} />
          <Route path="reports" element={guard('ownerReports', <Reports />)} />
          <Route path="requests" element={guard('ownerRequests', <Requests />)} />
          <Route path="rooms" element={guard('ownerRooms', <Rooms />)} />
          <Route path="services" element={guard('ownerServices', <Services owner />)} />
          <Route path="listing" element={guard('ownerListing', <Settings />)} />
          <Route path="team" element={guard('ownerTeam', <Staff />)} />
          <Route path="security" element={guard('ownerSecurity', <Security />)} />
          <Route path="*" element={<Navigate to="/sncinn/owner" replace />} />
        </Route>

        {/* The manager's portal (and the staff under them) */}
        <Route path="/sncinn/app" element={<RequireStaff><Shell portal="manager" /></RequireStaff>}>
          <Route index element={<Home />} />
          <Route path="calendar" element={guard('calendar', <Calendar />)} />
          <Route path="bookings" element={guard('bookings', <Bookings />)} />
          <Route path="bookings/new" element={guard('newBooking', <NewBooking />)} />
          <Route path="bookings/:id" element={guard('booking', <BookingDetail />)} />
          <Route path="guests" element={guard('guests', <Guests />)} />
          <Route path="guests/:id" element={guard('guest', <GuestDetail />)} />
          <Route path="requests" element={guard('requests', <Requests />)} />
          <Route path="services" element={guard('services', <Services />)} />
          <Route path="orders" element={<Navigate to="/sncinn/app/requests" replace />} />
          <Route path="housekeeping" element={guard('housekeeping', <Housekeeping />)} />
          <Route path="maintenance" element={guard('maintenance', <Maintenance />)} />
          <Route path="rooms" element={guard('rooms', <Rooms />)} />
          <Route path="reports" element={guard('reports', <Reports />)} />
          <Route path="settings" element={guard('settings', <Settings />)} />
          <Route path="security" element={guard('security', <Security />)} />
          <Route path="sync" element={guard('sync', <SyncIssues />)} />
          <Route path="*" element={<Navigate to="/sncinn/app" replace />} />
        </Route>

        {/* The guest's own account */}
        <Route path="/sncinn/stay" element={<RequireTenant><TenantShell /></RequireTenant>}>
          <Route index element={<MyStay />} />
          <Route path="services" element={<ServicesAndRequests />} />
          <Route path="requests" element={<Navigate to="/sncinn/stay/services" replace />} />
          <Route path="bill" element={<MyBill />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="book" element={<BookStay />} />
          {/* "Add a booking" lives on My bookings; links with ?ref= still work. */}
          <Route path="link" element={<MyBookings />} />
          <Route path="account" element={<Profile />} />
          <Route path="*" element={<Navigate to="/sncinn/stay" replace />} />
        </Route>
        <Route path="/sncinn/*" element={<Navigate to="/sncinn" replace />} />
      </Routes>
    </Suspense>
  )
}

// A page brought back from the browser's back-forward cache is reloaded, so
// pressing Back after signing out never shows what the last person saw.
if (typeof window !== 'undefined') window.addEventListener('pageshow', (e) => { if (e.persisted) window.location.reload() })

export default function SncinnApp() {
  const { pathname } = useLocation()
  useBackToSnc()
  // Opening /sncinn/demo switches this tab to the sample hotel (idempotent).
  if (pathname === '/sncinn/demo') {
    startDemo()
    // ?plan=small|medium|custom also sets who can sign in (lib/plans.js ACCESS)
    const asked = new URLSearchParams(window.location.search).get('plan')
    const plan = asked === 'custom' ? 'large' : asked
    if (['small', 'medium', 'large', 'pilot'].includes(plan)) supabase.demoSetPlan(plan)
  }
  const head = (
    <Helmet>
      <title>SNCInn — Hotel Management</title>
      <meta name="robots" content="noindex" />
      <meta name="theme-color" content="#233D4D" />
    </Helmet>
  )

  // The public SNCInn website: its own layout, open to everyone.
  if (isSitePath(pathname)) {
    return (
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/sncinn" element={<SiteHome />} />
            <Route path="/sncinn/features" element={<SiteFeatures />} />
            <Route path="/sncinn/hotels" element={<SiteHotels />} />
            <Route path="/sncinn/hotels/:slug" element={<SiteHotel />} />
            <Route path="/sncinn/pricing" element={<SitePricing />} />
            <Route path="/sncinn/contact" element={<SiteContact />} />
            <Route path="/sncinn/pilot" element={<Navigate to="/sncinn/contact" replace />} />
          </Route>
        </Routes>
      </Suspense>
    )
  }

  // The guest QR page works for anyone, signed in or not.
  if (pathname.startsWith('/sncinn/r/')) {
    return (
      <>
        {head}
        <Suspense fallback={<Loading />}>
          <Routes><Route path="/sncinn/r/:token" element={<GuestRequest />} /></Routes>
        </Suspense>
      </>
    )
  }
  // Before launch: /sncinn/login signs in with a demo account; any other app
  // address goes there first.
  if (!isConfigured && !isDemo) {
    const door = { '/sncinn/owner/login': 'owner', '/sncinn/manager/login': 'manager', '/sncinn/stay/login': 'tenant' }[pathname]
    if (door) return <>{head}<LaunchingSoon door={door} key={door} /></>
    if (pathname !== '/sncinn/login') return <Navigate to="/sncinn/login" replace />
    return <>{head}<Doors /></>
  }
  return (
    <SessionProvider key={isDemo ? 'demo' : 'live'}>
      {head}
      <div className="min-h-screen bg-[#F5F6F8] font-sans text-dark">
        <AppRoutes />
      </div>
    </SessionProvider>
  )
}
