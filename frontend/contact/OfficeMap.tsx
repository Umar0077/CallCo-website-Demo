import styles from './contact.module.css'

export default function OfficeMap({ query }: { query: string }) {
  return (
    <iframe
      className={styles.map}
      title={`Google map of ${query}`}
      src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&z=17&output=embed`}
      loading="lazy"
      referrerPolicy="no-referrer"
      allowFullScreen
    />
  )
}
