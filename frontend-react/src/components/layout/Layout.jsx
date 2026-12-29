import Navbar from './Navbar'
import Footer from './Footer'
import ScrollToTop from '../ui/ScrollToTop'
import CookieBanner from '../ui/CookieBanner'
import MobileActionBar from './MobileActionBar'
import WhatsAppButton from './WhatsAppButton'
import PageViewTracker from './PageViewTracker'
import { TransitionProvider } from '../ui/TransitionOverlay'
import { motion } from 'framer-motion'
import { pageVariants } from '../../lib/animations'
import { useLocation } from 'react-router-dom'
import { usePortalSignedIn, isPortalAuthPage } from '../../lib/portal-chrome'

export default function Layout({ children }) {
  const { pathname } = useLocation()
  // Signed-in applicants are working inside the portal: no website navbar,
  // footer, WhatsApp bubble or phone action bar there (the portal has its own
  // bar and footer).
  // The welcome / log-in / register screens are shown the same way.
  const signedIn = usePortalSignedIn()
  const inPortal = (signedIn && (pathname === '/apply' || pathname.startsWith('/apply/'))) || isPortalAuthPage(pathname)
  return (
    <TransitionProvider>
      <div className="flex flex-col min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10000] focus:bg-primary focus:text-white focus:font-semibold focus:px-4 focus:py-2.5 focus:rounded-lg focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ScrollToTop />
        <PageViewTracker />
        {!inPortal && <Navbar />}
        <motion.main
          id="main-content"
          className={`flex-1 ${inPortal ? '' : 'pt-[8.25rem] lg:pt-[4.75rem]'}`}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {children}
        </motion.main>
        {!inPortal && <Footer />}
        {!inPortal && <MobileActionBar />}
        {!inPortal && <WhatsAppButton />}
        <CookieBanner />
      </div>
    </TransitionProvider>
  )
}
