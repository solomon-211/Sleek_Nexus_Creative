import { Link } from 'react-router-dom'
import SEO from '../components/ui/SEO'

export default function NotFound() {
  return (
    <>
      <SEO title="404 — page not found" description="The page you're looking for doesn't exist or has been moved." canonical="/404" />
      <div className="pattern-soft flex min-h-[70vh] items-center justify-center bg-gray-50 py-12 sm:py-16">
        <div className="text-center px-6">
          <div className="text-8xl font-black font-heading text-primary mb-4" aria-hidden="true">404</div>
          <h1 className="section-title">Page not found</h1>
          <p className="text-muted mb-8 max-w-sm mx-auto">The page you're looking for doesn't exist or has been moved.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/" className="btn-primary">Go home</Link>
            <Link to="/contact" className="btn-secondary">Contact us</Link>
          </div>
        </div>
      </div>
    </>
  )
}
