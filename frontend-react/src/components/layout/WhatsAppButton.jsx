import { useLocation } from 'react-router-dom'
import { whatsappUrl } from '../../lib/site'

// What the message says the visitor is after, by the page they are on.
const ABOUT = {
  '/services/web-dev': 'a website',
  '/services/mobile-apps': 'a mobile app',
  '/services/ui-ux': 'UI/UX design',
  '/services/branding': 'branding',
  '/services/print': 'print or branded clothing',
  '/services/consulting': 'IT consulting',
}

/**
 * WhatsAppButton: the green button in the corner of every page. Phones have
 * WhatsApp in their bottom bar instead (MobileActionBar).
 */
export default function WhatsAppButton() {
  const about = ABOUT[useLocation().pathname]
  return (
    <a
      href={whatsappUrl(about ? `Hi Sleek Nexus Creative! I'd like to order ${about}.` : "Hi Sleek Nexus Creative! I'd like to place an order.")}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-button"
    >
      <i className="fab fa-whatsapp text-[1.75rem]" aria-hidden="true" />
      Order on WhatsApp
    </a>
  )
}
