import Navbar from './Navbar'
import Footer from './Footer'
import ScrollToTop from '../ui/ScrollToTop'
import CookieBanner from '../ui/CookieBanner'
import MobileActionBar from './MobileActionBar'
import WhatsAppButton from './WhatsAppButton'
import WelcomeDialog from '../ui/WelcomeDialog'
import PageViewTracker from './PageViewTracker'
import { TransitionProvider } from '../ui/TransitionOverlay'
import { motion } from 'framer-motion'
import { pageVariants } from '../../lib/animations'

export default function Layout({ children }) {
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
        <Navbar />
        <motion.main
          id="main-content"
          className="flex-1 pt-[8.25rem] lg:pt-[calc(7.75rem-1px)]"
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {children}
        </motion.main>
        <Footer />
        <MobileActionBar />
        <WhatsAppButton />
        <WelcomeDialog />
        <CookieBanner />
      </div>
    </TransitionProvider>
  )
}
