import { Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { HelmetProvider } from 'react-helmet-async'
import { pageVariants } from './lib/animations'
import { lazyPage } from './lib/lazy-page'
import Layout from './components/layout/Layout'
import ErrorBoundary from './components/ui/ErrorBoundary'
import PageLoader from './components/ui/PageLoader'
import { SNCINN_LIVE } from './lib/sncinn-live'

// Home loads eagerly — it's the landing page and should paint instantly.
import Home from './pages/Home'

// Every other page is split into its own chunk and fetched on demand.
const InnovationHub = lazyPage(() => import('./pages/InnovationHub'))
const About      = lazyPage(() => import('./pages/About'))
const Services   = lazyPage(() => import('./pages/Services'))
const Work       = lazyPage(() => import('./pages/Work'))
const Contact    = lazyPage(() => import('./pages/Contact'))
const Privacy    = lazyPage(() => import('./pages/Privacy'))
const Terms      = lazyPage(() => import('./pages/Terms'))
const GetStarted = lazyPage(() => import('./pages/GetStarted'))
const NotFound   = lazyPage(() => import('./pages/NotFound'))
const ApplyPortal = lazyPage(() => import('./pages/apply/ApplyPortal'))

// Services sub-pages
const WebDev     = lazyPage(() => import('./pages/services/WebDev'))
const MobileApps = lazyPage(() => import('./pages/services/MobileApps'))
const UIUX       = lazyPage(() => import('./pages/services/UIUX'))
const Print      = lazyPage(() => import('./pages/services/Print'))
const Branding   = lazyPage(() => import('./pages/services/Branding'))
const Consulting = lazyPage(() => import('./pages/services/Consulting'))

// Product pages
// Off in the deployed site until SNCInn launches (see lib/sncinn-live.js).
// The check is written out here, not via SNCINN_LIVE, so the build can see it
// is false and leave SNCInn's code out of the published files entirely.
const SNCInn     = (import.meta.env.DEV || import.meta.env.VITE_SNCINN_LIVE === 'true') ? lazyPage(() => import('./pages/products/SNCInn')) : null

// The SNCInn hotel app (demo, staff login, the app itself) under /sncinn: its
// own chunk, rendered without the website's navbar and footer, like /admin.
const SncinnApp  = (import.meta.env.DEV || import.meta.env.VITE_SNCINN_LIVE === 'true') ? lazyPage(() => import('./sncinn/SncinnApp')) : null

// Team-only leads dashboard: its own chunk (with the Supabase library), and
// rendered without the public site's navbar, footer and contact bar.
const Admin      = lazyPage(() => import('./pages/Admin'))

// The page shown at each address, so its file can be fetched before the app
// starts (main.jsx), when the HTML already holds that page's content.
const PAGES_BY_PATH = {
  '/innovation-hub': InnovationHub, '/about': About, '/services': Services, '/work': Work, '/contact': Contact,
  '/privacy': Privacy, '/terms': Terms, '/get-started': GetStarted,
  '/services/web-dev': WebDev, '/services/mobile-apps': MobileApps, '/services/ui-ux': UIUX,
  '/services/print': Print, '/services/branding': Branding, '/services/consulting': Consulting,
  ...(SNCInn ? { '/products/sncinn': SNCInn } : {}),
}
// eslint-disable-next-line react-refresh/only-export-components -- used once, by main.jsx, before the app starts
export const preloadPage = (pathname) => PAGES_BY_PATH[pathname.replace(/\/+$/, '') || '/']?.preload?.()

function SiteOrAdmin() {
  const { pathname } = useLocation()
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <Suspense fallback={<PageLoader />}><Admin /></Suspense>
  }
  // SNCInn is only in the build once it is launched (lib/sncinn-live.js);
  // until then its addresses fall through to the website's "page not found".
  if (SNCINN_LIVE && (pathname === '/sncinn' || pathname.startsWith('/sncinn/'))) {
    return <Suspense fallback={<PageLoader />}><SncinnApp /></Suspense>
  }
  return (
    <Layout>
      {/* A page that fails keeps the navbar and footer around it. */}
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<PageLoader />}>
          <AnimatedRoutes />
        </Suspense>
      </ErrorBoundary>
    </Layout>
  )
}

// The last safety net, for anything outside a page. Going to another address
// clears the error.
function Site() {
  const { pathname } = useLocation()
  return <ErrorBoundary resetKey={pathname}><SiteOrAdmin /></ErrorBoundary>
}

function PageWrapper({ children }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{ transformPerspective: 1200, transformOrigin: 'center top' }}
      className="overflow-x-hidden"
    >
      {children}
    </motion.div>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false}>
      {/* The /apply portal counts as one page: moving between its screens does
          not replay the page animation, so its bar stays still. */}
      <Routes location={location} key={location.pathname.startsWith('/apply/') ? '/apply' : location.pathname}>
                  {/* Main */}
                  <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
                  <Route path="/innovation-hub" element={<PageWrapper><InnovationHub /></PageWrapper>} />
                  <Route path="/about" element={<PageWrapper><About /></PageWrapper>} />
                  <Route path="/services" element={<PageWrapper><Services /></PageWrapper>} />
                  <Route path="/work" element={<PageWrapper><Work /></PageWrapper>} />
                  <Route path="/contact" element={<PageWrapper><Contact /></PageWrapper>} />
                  <Route path="/get-started" element={<PageWrapper><GetStarted /></PageWrapper>} />
                  <Route path="/apply/*" element={<ApplyPortal />} />
                  <Route path="/privacy" element={<PageWrapper><Privacy /></PageWrapper>} />
                  <Route path="/terms" element={<PageWrapper><Terms /></PageWrapper>} />

                  {/* Services sub-pages */}
                  <Route path="/services/web-dev" element={<PageWrapper><WebDev /></PageWrapper>} />
                  <Route path="/services/mobile-apps" element={<PageWrapper><MobileApps /></PageWrapper>} />
                  <Route path="/services/ui-ux" element={<PageWrapper><UIUX /></PageWrapper>} />
                  <Route path="/services/print" element={<PageWrapper><Print /></PageWrapper>} />
                  <Route path="/services/branding" element={<PageWrapper><Branding /></PageWrapper>} />
                  <Route path="/services/consulting" element={<PageWrapper><Consulting /></PageWrapper>} />

                  {/* Product pages */}
                  <Route path="/products/sncinn" element={SNCINN_LIVE ? <PageWrapper><SNCInn /></PageWrapper> : <Navigate to="/work" replace />} />

                  {/* Redirects for removed pages */}
                  <Route path="/about/our-story"        element={<Navigate to="/about" replace />} />
                  <Route path="/about/mission-vision"   element={<Navigate to="/about" replace />} />
                  <Route path="/about/team"             element={<Navigate to="/about" replace />} />
                  <Route path="/projects"              element={<Navigate to="/work" replace />} />
                  <Route path="/projects/*"             element={<Navigate to="/work" replace />} />
                  <Route path="/quote"                  element={<Navigate to="/get-started" replace />} />
                  <Route path="/book-consultation"      element={<Navigate to="/get-started" replace />} />
                  <Route path="/blog"                   element={<Navigate to="/" replace />} />
                  <Route path="/blog/*"                 element={<Navigate to="/" replace />} />

                  <Route path="*" element={<PageWrapper><NotFound /></PageWrapper>} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <HelmetProvider>
      {/* reducedMotion="user": visitors whose OS is set to reduce motion get
          fades instead of slides, tilts, and floats — site-wide, without each
          component having to check for itself. */}
      <MotionConfig reducedMotion="user">
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Site />
        </BrowserRouter>
      </MotionConfig>
    </HelmetProvider>
  )
}
