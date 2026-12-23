import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  ChevronDown,
  HeartPulse,
  Hospital,
  ShieldCheck,
  Store,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { Site } from '@/shared/content'
import './offerings.css'
import styles from './CampaignRows.module.css'

export type Campaign = Site['campaigns'][number]

const examples = new Map([
  ['Affordable Care Act', {
    id: 'aca',
    example: 'Someone wants to continue an earlier conversation but cannot talk at work. The agent confirms a suitable callback window and routes coverage questions to the designated specialist.',
    brief: 'Who should receive a request for help with an application?',
  }],
  ['Final Expense', {
    id: 'final-expense',
    example: 'A caller wants a family member present before discussing the subject further. The agent offers a later appointment and records when to call back. A specialist handles questions about costs or policy terms.',
    brief: 'What should the agent do if the person prefers no further contact?',
  }],
  ['Medicare', {
    id: 'medicare',
    example: 'A customer wants to speak with the person who called yesterday. The agent clarifies the purpose of the callback and routes the request to the agreed team without offering plan advice.',
    brief: 'Which team handles existing enquiries, and where should new requests go?',
  }],
  ['Hospital Indemnity', {
    id: 'hospital-indemnity',
    example: 'A caller wants to understand a phrase in a policy document. The agent records the wording they need help with and arranges a follow-up without asking for a medical history or interpreting the benefit.',
    brief: 'Which questions need an immediate transfer, and which can wait for a callback?',
  }],
  ['Amazon Virtual Assistant', {
    id: 'amazon-va',
    example: 'A seller sends a list of product details to review. An assistant could flag missing information and group outstanding questions for the seller before any changes are made.',
    brief: 'Which tasks can an assistant complete, and which require your approval?',
  }],
  ['Human Resources', {
    id: 'hr',
    example: 'A candidate needs to reschedule an interview. A coordinator checks available times, confirms the new slot with both parties and updates the interview record.',
    brief: 'Who confirms interview availability and sends the final decision?',
  }],
])

// Contact keeps the original CMS title even when we add the familiar abbreviation.
export function campaignName(item: Campaign) {
  return item.title === 'Affordable Care Act' && item.short === 'ACA' ? item.title + ' (ACA)' : item.title
}

export function campaignId(item: Campaign) {
  return examples.get(item.title)?.id ?? 'campaign-' + encodeURIComponent(item.title)
}

const symbols: Record<string, LucideIcon> = {
  heart: HeartPulse,
  shield: ShieldCheck,
  activity: Activity,
  hospital: Hospital,
  store: Store,
  users: UsersRound,
}

function CampaignExample({ item }: { item: Campaign }) {
  const scenario = examples.get(item.title)
  if (!scenario) return null
  return (
    <details className={styles.details}>
      <summary>
        <span className={styles.view}>View example</span>
        <span className={styles.hide}>Hide example</span>
        <span className="sr-only"> for {campaignName(item)}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className={styles.example}>
        <p>{scenario.example}</p>
        <p><strong>For your brief</strong> {scenario.brief}</p>
      </div>
    </details>
  )
}

export function CampaignList({ entries, preview = false }: { entries: Campaign[]; preview?: boolean }) {
  return (
    <ul className={`campaign-list ${styles.rows} ${preview ? styles.preview : styles.directory}`}>
      {entries.map(item => {
        const Icon = symbols[item.icon] ?? BriefcaseBusiness
        const id = campaignId(item)
        const name = campaignName(item)
        const icon = (
          <span className={`campaign-symbol ${styles.icon}`}>
            <Icon size={24} strokeWidth={1.65} aria-hidden="true" />
          </span>
        )
        return (
          <li key={item.title} className={styles.row} data-symbol={item.icon}>
            {preview ? (
              <Link className={styles.link} href={'/campaigns#' + id}>
                {icon}
                <h3>{name}</h3>
                <ArrowUpRight size={20} aria-hidden="true" />
              </Link>
            ) : (
              <article id={id} tabIndex={-1} className={styles.card} aria-labelledby={id + '-title'}>
                <header>
                  {icon}
                  <div>
                    <p className="micro">{item.category}</p>
                    <h3 id={id + '-title'}>{name}</h3>
                  </div>
                </header>
                <p className={styles.description}>{item.text}</p>
                <CampaignExample item={item} />
                <Link
                  className={`text-link ${styles.enquire}`}
                  href={'/contact?' + new URLSearchParams({ campaign: item.title }) + '#inquiry'}
                >
                  Ask about {name}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </article>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CampaignNotice({ brand }: { brand: string }) {
  return (
    <p className={`campaign-note ${styles.notice}`}>
      These are examples of past campaign areas. Availability varies. {brand} provides communication
      support and does not issue insurance policies, recommend plans or decide eligibility.
    </p>
  )
}
