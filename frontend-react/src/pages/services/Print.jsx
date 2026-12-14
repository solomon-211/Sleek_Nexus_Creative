import { Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import SEO from '../../components/ui/SEO'
import TilePicture from '../../components/ui/TilePicture'
import WorkTile from '../../components/ui/WorkTile'
import FaqAccordion from '../../components/ui/FaqAccordion'
import CtaBand from '../../components/ui/CtaBand'
import { pageSeo } from '../../lib/seo-data'
import { catalog, briefLink, TONES } from '../../lib/catalog'
import { brandWork } from '../../lib/work-data'
import { whatsappUrl } from '../../lib/site'

const group = (id) => catalog.find((g) => g.id === id)

// Pieces not already shown as the large pictures higher up the page.
const shown = ['print', 'clothing'].map((id) => group(id).tile.src)
const pieces = brandWork.filter((w) => w.category !== 'Logos' && !shown.includes(w.src)).slice(0, 8)

const steps = [
  { title: 'Send what you have', desc: 'A logo, a photo of an old flyer, or just the words. A rough idea is enough.' },
  { title: 'Approve the design', desc: 'You see exactly how it will look and ask for changes before anything is printed.' },
  { title: 'Get the finished piece', desc: 'We agree quantity, sizes and delivery with you, and you keep the design files.' },
]

// One kind of product: a large picture, and every item opens a brief for it.
function Range({ id, title, desc, flip }) {
  const g = group(id)
  return (
    <section id={id} className={`scroll-mt-20 py-14 sm:py-20 ${flip ? 'bg-gray-50' : 'bg-white'}`}>
      <div className="container-page grid gap-8 lg:grid-cols-12 lg:gap-14">
        <div className={`relative min-h-[22rem] overflow-hidden rounded-3xl lg:col-span-5 ${flip ? 'lg:order-2' : ''} ${TONES[g.tile.tone].bg}`}>
          <TilePicture {...g.tile} sizes="(min-width: 1024px) 40vw, 100vw" />
        </div>
        <div className="lg:col-span-7">
          <h2 className="section-title">{title}</h2>
          <p className="max-w-xl text-muted md:text-lg">{desc}</p>
          <ul className="mt-6 grid gap-x-8 sm:grid-cols-2">
            {g.items.map((item) => (
              <li key={item.name} className="border-b border-gray-300">
                <Link to={briefLink(item.name)} aria-label={`Request ${item.name}`} className="group flex h-full items-center gap-3 py-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-dark group-hover:underline">{item.name}</span>
                    <span className="block text-[0.95rem] text-muted">{item.note}</span>
                  </span>
                  <i className="fas fa-arrow-right flex-shrink-0 text-sm text-[#A8420B] transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default function Print() {
  return (
    <>
      <SEO {...pageSeo['/services/print']} />
      <PageHeader
        label="Services"
        title="Print & branded clothing"
        desc="Flyers, banners, signs, stationery, uniforms, hoodies and gifts, designed by the same team that makes your logo and website, so everything matches."
        actions={
          <>
            <Link to="/get-started" className="btn-primary">Request a quote</Link>
            <a href={whatsappUrl("Hi Sleek Nexus Creative! I'd like to order print or branded clothing.")} target="_blank" rel="noopener noreferrer" className="btn-secondary">Ask on WhatsApp</a>
          </>
        }
      />

      <Range id="print" title="Print, signs and stationery" desc="For events, shops, campaigns and offices. Tell us where it will be seen and we design for that." />
      <Range id="clothing" flip title="Clothing and gifts" desc="For staff, teams, launches and national days. One design can run across every piece." />

      <section className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Our work</p>
            <h2 className="section-title">Pieces we have made</h2>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 lg:grid-cols-4">
            {pieces.map((item) => <WorkTile key={item.title} item={item} />)}
          </div>
        </div>
      </section>

      <section className="pattern-soft bg-gray-50 py-14 sm:py-20">
        <div className="container-page">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">How we work</p>
            <h2 className="section-title">How an order works</h2>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map(({ title, desc }, i) => (
              <li key={title} className="border-t-[3px] border-primary pt-5">
                <h3 className="text-lg font-heading font-bold text-dark">{i + 1}. {title}</h3>
                <p className="mt-1.5 text-muted">{desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-12">
            <p className="eyebrow">Questions</p>
            <h2 className="section-title">Common questions</h2>
          </div>
          <FaqAccordion items={pageSeo['/services/print'].faq} />
        </div>
      </section>

      <CtaBand
        title="Need something printed or worn?"
        desc="Tell us the item, the quantity and the date you need it. We’ll reply within 24 hours."
        primary={{ to: '/get-started', label: 'Request a quote' }}
        secondary={{ to: '/contact', label: 'Ask a question' }}
      />
    </>
  )
}
