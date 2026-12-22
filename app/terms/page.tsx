import Link from 'next/link'
import { Label, TextLink } from '@/components/ui'
import { getSite } from '@/lib/cms'
import { brandName, emailLink } from '@/lib/public-site'
import { meta } from '@/lib/seo'
import styles from '../privacy/legal.module.css'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/terms',
    'Terms and Conditions',
    `Read the terms for using the ${brandName(site)} website, exploring campaigns, contacting the team and applying for opportunities.`,
  )
}

export default async function Terms() {
  const site = await getSite()
  return (
    <article className={styles.policy}>
      <header className="wrap">
        <Label>{site.name}</Label>
        <h1>
          Terms and <span className="ink">Conditions</span>
        </h1>
      </header>
      <div className={`wrap grid12 ${styles.body}`}>
        <aside>
          <p className="lead">
            These terms explain how to use the {site.name} website and what to expect when you get in touch.
          </p>
          <TextLink href="/privacy">Privacy Policy</TextLink>
        </aside>
        <div>
          <section>
            <h2>Services and campaigns</h2>
            <p>
              This website describes areas of customer engagement and business process outsourcing.
              Availability can change. Contact our team to confirm the scope, timing and commercial terms of
              a project. Sending an inquiry does not create a service agreement.
            </p>
            <p>
              Campaign names describe areas of work. Their inclusion does not establish an endorsement or
              partnership with any government body, insurer or other brand. {brandName(site)} does not sell or issue
              insurance through this site. For advice about coverage or eligibility, speak to a qualified
              provider.
            </p>
          </section>
          <section>
            <h2>Recruitment</h2>
            <p>
              Only roles listed as open on the <Link href="/careers">careers page</Link> are advertised
              vacancies. You can express interest in future work even when no openings are listed. A
              submission confirmation means we received your information. It does not guarantee an interview
              or a job.
            </p>
            <p>
              Confirm work arrangements, pay, shifts and interview details directly with the recruitment
              team before making plans.
            </p>
          </section>
          <section>
            <h2>Using the forms</h2>
            <p>
              Provide accurate information and only send files you have permission to share. Do not
              impersonate another person, send spam, upload malicious content or interfere with the site.
              Our <Link href="/privacy">Privacy Policy</Link> explains how we handle your information.
            </p>
          </section>
          <section>
            <h2>Images and outside links</h2>
            <p>
              Workplace images marked as illustrative show representative scenes. They do not document our
              staff or facilities. The company name, logo and third-party marks belong to their respective
              owners. Please ask before reusing our branding.
            </p>
            <p>
              Links to maps, messaging apps and social networks take you to services operated by other
              providers. Their own terms apply when you use them.
            </p>
          </section>
          <section>
            <h2>Get in touch</h2>
            <p>
              For questions about these terms or to report inaccurate information, email{' '}
              <a href={emailLink(site.email)}>{site.email}</a> or <Link href="/contact#inquiry">send a message</Link>.
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
