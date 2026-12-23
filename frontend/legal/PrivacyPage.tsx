import type { Site } from '@/shared/content'
import Link from 'next/link'
import { Label, TextLink } from '@/frontend/components/ui'
import { emailLink } from '@/shared/public-site'
import styles from './legal.module.css'

export default function PrivacyPage({ site }: { site: Site }) {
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
            <p>
              After we save a new inquiry, your browser may also send these contact details and your
              message to Web3Forms to email our team. Web3Forms receives connection details including
              your IP address. We never send job applications or résumés to Web3Forms.
            </p>
            <p>
              If a link includes public campaign labels (UTM tags), we may save its source, medium and
              campaign name with your business inquiry. These labels help us see how people find us.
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
              We normally keep inquiries and applications in our website database for 90 days.
              You can ask us to delete a submission sooner.
            </p>
            <p>
              Email copies and Web3Forms records have separate retention periods. The{' '}
              <a href="https://web3forms.com/privacy" rel="noreferrer">Web3Forms privacy policy</a>{' '}
              describes a default expiry of three years for submissions. The period can vary with
              the form settings.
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
          <section id="analytics">
            <h2>Optional analytics</h2>
            <p>
              If you allow analytics, we may load Google Analytics directly or through Google Tag
              Manager. Analytics uses cookies to recognize visits for
              up to 90 days after your last visit. We count page views, clicks on phone, email and
              WhatsApp links, and successful inquiries and job applications. We don’t send Google your
              form answers or résumé.
            </p>
            <p>
              If you opt in, Google receives browser and connection details, including your IP address.
              We turn off advertising features. You can read{' '}
              <a href="https://policies.google.com/privacy" rel="noreferrer">Google’s privacy policy</a>{' '}
              for more information.
            </p>
            <p>
              When analytics is available, we remember your choice in this browser. To change it, open
              Analytics settings in the footer. Choosing Decline stops future tracking and clears our
              analytics cookies. You can use all our forms either way.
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
