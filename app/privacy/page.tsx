import Link from 'next/link'
import { Label, TextLink } from '@/components/ui'
import { getSite } from '@/lib/cms'
import { brandName, emailLink } from '@/lib/public-site'
import { meta } from '@/lib/seo'
import styles from './legal.module.css'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/privacy',
    'Privacy Policy',
    `See how ${brandName(site)} handles website inquiries, recruitment information and résumés, and how to request access, corrections or deletion.`,
  )
}

export default async function Privacy() {
  const site = await getSite()
  return (
    <article className={styles.policy}>
      <header className="wrap">
        <Label>{site.name}</Label>
        <h1>
          Privacy <span className="ink">Policy</span>
        </h1>
      </header>
      <div className={`wrap grid12 ${styles.body}`}>
        <aside>
          <p className="lead">
            This policy covers information you share with {site.name} through this website.
          </p>
          <TextLink href="/terms">Terms and Conditions</TextLink>
        </aside>
        <div>
          <section>
            <h2>When you contact us</h2>
            <p>
              We collect your name, email address, phone number, inquiry type, message and any company name
              you provide. We use this information to understand your request and follow up with you.
            </p>
          </section>
          <section>
            <h2>When you apply</h2>
            <p>
              We use your contact details, city, position of interest, experience, preferred work
              arrangement, résumé and optional message to assess your application and contact you about
              relevant opportunities. General applications help us consider you for future roles.
            </p>
            <p>
              Please leave identity numbers, banking details and medical information out of messages and
              résumés. Only include other people’s details with their permission.
            </p>
          </section>
          <section>
            <h2>Access and retention</h2>
            <p>
              We record your consent when you submit a form. We store the submission and any résumé
              privately for review by authorized personnel. Our hosting and storage providers may process
              this information to operate the site. We also limit repeated requests to help prevent spam.
            </p>
            <p>
              Our standard retention period for website inquiries and applications is 90 days. You can ask
              us to delete a submission sooner.
            </p>
          </section>
          <section>
            <h2>Your browser and other services</h2>
            <p>
              The site uses browser storage to remember preferences such as saved roles and whether you’ve
              seen the introduction. You can clear this information in your browser’s site settings.
            </p>
            <p>
              The office map loads automatically on the Contact page. When it loads, your browser connects
              to Google and shares connection details such as your IP address. Google Maps, WhatsApp and
              social platforms handle your visits under their own privacy policies.
            </p>
          </section>
          <section>
            <h2>Questions and requests</h2>
            <p>
              To review, correct or delete your information, or to withdraw consent, email{' '}
              <a href={emailLink(site.email)}>{site.email}</a> from the address you used on the form. Tell us which form
              you used and roughly when. We may ask you to verify your identity before sharing or changing a
              record.
            </p>
            <p>
              Find our office and phone number on the <Link href="/contact">contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
