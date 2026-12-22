import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  HeartPulse,
  Hospital,
  ShieldCheck,
  Store,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { Site } from '@/shared/content'
import styles from './CampaignRows.module.css'

export type Campaign = Site['campaigns'][number]

const symbols: Record<string, LucideIcon> = {
  heart: HeartPulse,
  shield: ShieldCheck,
  activity: Activity,
  hospital: Hospital,
  store: Store,
  users: UsersRound,
}

export function CampaignList({ entries, preview = false }: { entries: Campaign[]; preview?: boolean }) {
  return (
    <ul className={`campaign-list ${styles.rows} ${preview ? 'preview' : styles.directory}`}>
      {entries.map((item, index) => {
        const Icon = symbols[item.icon] ?? BriefcaseBusiness
        return (
          <li
            key={item.title}
            className={styles.row}
            data-symbol={item.icon}
            data-reveal={preview && index > 0 ? '' : undefined}
          >
            <Link
              className={styles.link}
              href={'/contact?campaign=' + encodeURIComponent(item.title) + '#inquiry'}
            >
              <span className={`campaign-symbol ${styles.icon}`}>
                <Icon size={25} strokeWidth={1.65} aria-hidden="true" />
              </span>
              <div className={styles.subject}>
                <p className="micro">{item.category}</p>
                <h3>{preview ? item.short : item.title}</h3>
              </div>
              <p className="campaign-description">{item.text}</p>
              <span className={`campaign-inquire ${styles.action}`}>
                <span className={preview ? 'sr-only' : 'ask-label'}>
                  Inquire<span className="sr-only"> about {item.title}</span>
                </span>
                <span className={styles.arrows} aria-hidden="true">
                  <ArrowUpRight size={21} />
                  <ArrowUpRight size={21} />
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function CampaignNotice({ brand }: { brand: string }) {
  return (
    <p className="campaign-note">
      These are examples of past campaign areas. Availability varies. {brand} provides communication support
      and does not issue insurance policies.
    </p>
  )
}
