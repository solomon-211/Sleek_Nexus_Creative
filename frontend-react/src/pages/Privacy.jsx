import { useState } from 'react'
import SEO from '../components/ui/SEO'
import PageHeader from '../components/ui/PageHeader'
import { pageSeo } from '../lib/seo-data'
import CtaBand from '../components/ui/CtaBand'

const sections = [
  { id: 'info-collect',   label: '1. Information We Collect' },
  { id: 'info-use',       label: '2. How We Use Information' },
  { id: 'info-share',     label: '3. Information Sharing' },
  { id: 'security',       label: '4. Data Security' },
  { id: 'cookies',        label: '5. Cookies' },
  { id: 'retention',      label: '6. Data Retention' },
  { id: 'rights',         label: '7. Your Rights' },
  { id: 'children',       label: "8. Children's Privacy" },
  { id: 'international',  label: '9. International Transfers' },
  { id: 'email',          label: '10. Email Communications' },
  { id: 'breach',         label: '11. Data Breach' },
  { id: 'gdpr',           label: '12. GDPR Compliance' },
  { id: 'contact',        label: '13. Contact Us' },
]

export default function Privacy() {
  const [activeSection, setActiveSection] = useState('')

  return (
    <>
      <SEO {...pageSeo['/privacy']} />

      <PageHeader
        tone="dark"
        compact
        label="Legal"
        title="Privacy Policy"
        desc="How we collect, use, and protect your information"
      />

      <section className="py-12 sm:py-16">
        <div className="container-page">
          <div className="grid lg:grid-cols-[17.5rem_1fr] gap-12">

            {/* Sticky sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 lg:top-36 card p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-[#A8420B] mb-4">On this page</p>
                <ul className="space-y-1">
                  {sections.map(({ id, label }) => (
                    <li key={id}>
                      <a href={`#${id}`} onClick={() => setActiveSection(id)}
                        className={`block text-sm px-3 py-1.5 rounded-lg transition-colors ${activeSection === id ? 'bg-gray-100 text-dark font-semibold' : 'text-muted hover:text-dark hover:bg-gray-50'}`}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-muted flex items-center gap-2">
                  <i className="fas fa-calendar-alt text-primary" /> Last updated: October 2026
                </div>
              </div>
            </aside>

            {/* Content */}
            <div>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-8 text-[0.95rem] text-dark flex items-start gap-3">
                <i className="fas fa-calendar-alt text-primary mt-0.5" />
                <span><strong>Last updated:</strong> October 2026</span>
              </div>

              <p className="text-muted leading-relaxed mb-8">At Sleek Nexus Creative, we are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website or use our services.</p>

              <h2 id="info-collect" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-database text-primary text-xs" /></span>
                1. Information We Collect
              </h2>
              <h3 className="font-semibold text-dark mb-2">Personal information</h3>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">We may collect personal information that you voluntarily provide when you:</p>
              <ul className="space-y-1.5 mb-4 text-muted text-[0.95rem]">
                {['Fill out our contact form or request information', 'Submit a project brief', 'Contact us by email, phone, or WhatsApp'].map(i => (
                  <li key={i} className="flex items-start gap-2"><i className="fas fa-check text-primary text-xs mt-1 flex-shrink-0" />{i}</li>
                ))}
              </ul>
              <h3 className="font-semibold text-dark mb-2">Automatically collected information</h3>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">When you visit our website, we may automatically collect:</p>
              <ul className="space-y-1.5 mb-8 text-muted text-[0.95rem]">
                {['IP address and browser type', 'Operating system and device information', 'Pages visited and time spent on pages', 'Referring website addresses', 'Click patterns and navigation paths'].map(i => (
                  <li key={i} className="flex items-start gap-2"><i className="fas fa-check text-primary text-xs mt-1 flex-shrink-0" />{i}</li>
                ))}
              </ul>

              <h2 id="info-use" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-cog text-primary text-xs" /></span>
                2. How We Use Your Information
              </h2>
              <ul className="space-y-1.5 mb-8 text-muted text-[0.95rem]">
                {['Respond to your inquiries and provide customer support', 'Improve our website, services, and user experience', 'Analyze website traffic and usage patterns', 'Comply with legal obligations and protect our rights', 'Prevent fraud and enhance security'].map(i => (
                  <li key={i} className="flex items-start gap-2"><i className="fas fa-check text-primary text-xs mt-1 flex-shrink-0" />{i}</li>
                ))}
              </ul>

              <h2 id="info-share" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-share-nodes text-primary text-xs" /></span>
                3. Information Sharing and Disclosure
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:</p>
              <div className="grid sm:grid-cols-2 gap-3 mb-8">
                {[['Service providers', 'Trusted third-party providers who assist us in operating our website and business.'], ['Legal requirements', 'When required by law or to protect our rights, property, or safety.'], ['Business transfers', 'In connection with a merger, acquisition, or sale of assets.'], ['With your consent', 'When you explicitly authorize us to share your information.']].map(([title, desc]) => (
                  <div key={title} className="bg-gray-50 rounded-xl p-4">
                    <p className="font-semibold text-dark mb-1">{title}</p>
                    <p className="text-muted text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>

              <h2 id="security" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-shield-alt text-primary text-xs" /></span>
                4. Data Security
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">We implement appropriate technical and organizational security measures including:</p>
              <ul className="space-y-1.5 mb-8 text-muted text-[0.95rem]">
                {['Encryption of data in transit and at rest', 'Regular security assessments and updates', 'Access controls and authentication procedures', 'Employee training on data protection'].map(i => (
                  <li key={i} className="flex items-start gap-2"><i className="fas fa-check text-primary text-xs mt-1 flex-shrink-0" />{i}</li>
                ))}
              </ul>

              <h2 id="cookies" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-cookie-bite text-primary text-xs" /></span>
                5. Cookies and Tracking Technologies
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">We keep this to a minimum. Analytics is switched on only if you choose Accept in the cookie banner, and you can change that choice at any time from the Cookies link in the footer. What we use:</p>
              <div className="grid sm:grid-cols-2 gap-3 mb-8">
                {[['Essential storage', 'Remembers your cookie choice on your device'], ['Analytics cookies', 'Google Analytics, only with your consent. Shows us which pages visitors find useful'], ['Anonymous page counts', 'No cookies. We count which pages are opened, with the visitor’s country, device type and the site they came from, but never names, IP addresses or anything that identifies you'], ['Network test', 'When you test a website, we keep the address you tested and its results, to improve the tool and our services']].map(([title, desc]) => (
                  <div key={title} className="bg-gray-50 rounded-xl p-4">
                    <p className="font-semibold text-dark mb-1">{title}</p>
                    <p className="text-muted text-sm">{desc}</p>
                  </div>
                ))}
              </div>

              <h2 id="retention" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-clock text-primary text-xs" /></span>
                6. Data Retention
              </h2>
              <div className="overflow-x-auto mb-8">
                <table className="w-full text-[0.95rem] border-collapse">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="text-left p-3 font-semibold text-dark border border-gray-100">Data type</th>
                      <th className="text-left p-3 font-semibold text-dark border border-gray-100">Retention period</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[['Contact inquiries', '2 years after last contact'], ['Project records', '7 years for legal/tax purposes'], ['Website analytics', 'Anonymized after 26 months']].map(([type, period]) => (
                      <tr key={type} className="border border-gray-100">
                        <td className="p-3 text-muted">{type}</td>
                        <td className="p-3 text-muted">{period}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h2 id="rights" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-user-shield text-primary text-xs" /></span>
                7. Your Rights and Choices
              </h2>
              <div className="grid sm:grid-cols-2 gap-3 mb-8">
                {[['Access', 'Request a copy of the personal information we hold about you'], ['Correction', 'Request correction of inaccurate or incomplete information'], ['Deletion', 'Request deletion of your personal information'], ['Opt-out', 'Unsubscribe from marketing communications at any time'], ['Data portability', 'Request transfer of your data to another service']].map(([right, desc]) => (
                  <div key={right} className="flex gap-3 bg-gray-50 rounded-xl p-4">
                    <i className="fas fa-check-circle text-primary mt-0.5 flex-shrink-0" />
                    <div><p className="font-semibold text-dark">{right}</p><p className="text-muted text-sm">{desc}</p></div>
                  </div>
                ))}
              </div>
              <p className="text-muted text-[0.95rem] mb-8">To exercise these rights, contact us at <a href="mailto:info@sleeknexuscreative.com" className="font-semibold text-dark underline underline-offset-4">info@sleeknexuscreative.com</a></p>

              <h2 id="children" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-child text-primary text-xs" /></span>
                8. Children's Privacy
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-8">Our services are not directed to individuals under the age of 18. We do not knowingly collect personal information from children. If you believe we have inadvertently collected information from a child, please contact us immediately.</p>

              <h2 id="international" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-globe text-primary text-xs" /></span>
                9. International Data Transfers
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-8">Your information may be transferred to and processed in countries other than South Sudan. We ensure appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.</p>

              <h2 id="email" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-envelope text-primary text-xs" /></span>
                10. Email Communications
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">We email you to reply to your inquiry or about a project we are working on together. We do not run a marketing mailing list. If you would like us to stop contacting you, tell us at <a href="mailto:info@sleeknexuscreative.com" className="font-semibold text-dark underline underline-offset-4">info@sleeknexuscreative.com</a>.</p>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-8">Note: while a project is active, we will still send the messages needed to deliver it.</p>

              <h2 id="breach" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-exclamation-triangle text-primary text-xs" /></span>
                11. Data Breach Notification
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-3">In the event of a data breach affecting your personal information, we will notify affected users within 72 hours of discovering the breach, explain steps we're taking, and recommend actions you can take to protect yourself.</p>

              <h2 id="gdpr" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-flag text-primary text-xs" /></span>
                12. GDPR Compliance (European Users)
              </h2>
              <p className="text-muted text-[0.95rem] leading-relaxed mb-8">If you are located in the European Economic Area (EEA), you have additional rights under GDPR including the right to object, restriction, lodge complaints with your local data protection authority, and rights around automated decision-making. We do not use automated decision-making or profiling.</p>

              <h2 id="contact" className="text-xl font-heading font-extrabold text-dark mt-10 mb-4 flex items-center gap-2 scroll-mt-24 uppercase">
                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"><i className="fas fa-envelope text-primary text-xs" /></span>
                13. Contact Us
              </h2>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 mb-8">
                <p className="font-semibold text-dark mb-3">If you have any questions about this Privacy Policy, contact us:</p>
                <ul className="space-y-2 text-[0.95rem] text-muted">
                  <li className="flex items-center gap-2"><i className="fas fa-envelope text-primary w-4" /><a href="mailto:info@sleeknexuscreative.com" className="hover:text-dark hover:underline">info@sleeknexuscreative.com</a></li>
                  <li className="flex items-center gap-2"><i className="fas fa-phone text-primary w-4" /><a href="tel:+211925277700" className="hover:text-dark hover:underline">+211 925 277 700</a></li>
                  <li className="flex items-center gap-2"><i className="fas fa-location-dot text-primary w-4" /><span>Juba, South Sudan</span></li>
                </ul>
              </div>

              <div className="bg-dark rounded-3xl p-6 text-white text-center">
                <i className="fas fa-shield-alt text-primary text-2xl mb-3 block mx-auto" />
                <p className="font-semibold mb-1">Your privacy matters to us.</p>
                <p className="text-white/75 text-[0.95rem]">We are committed to transparency and protecting your personal information. If you have any concerns about how we handle your data, please don't hesitate to reach out.</p>
              </div>
            </div>
          </div>

          {/* Mobile quick nav */}
          <div className="lg:hidden mt-8 card p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#A8420B] mb-3">On this page</p>
            <div className="grid grid-cols-2 gap-2">
              {sections.map(({ id, label }) => (
                <a key={id} href={`#${id}`} className="py-2 text-sm leading-snug text-muted hover:text-dark">{label}</a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title="Questions about your privacy?"
        desc="Write to us and a real person will answer within 24 hours."
        primary={{ to: '/contact', label: "Contact us" }}
      />
    </>
  )
}
