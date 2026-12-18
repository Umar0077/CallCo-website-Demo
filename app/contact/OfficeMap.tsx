'use client'

import { MapPin } from 'lucide-react'
import { useState } from 'react'
import styles from './contact.module.css'

export default function OfficeMap({ query }: { query: string }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={styles.map}>
      {loaded ? (
        <iframe
          title={`Google map of ${query}`}
          src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&z=17&output=embed`}
          referrerPolicy="no-referrer"
          allowFullScreen
          onLoad={(event) => event.currentTarget.focus({ preventScroll: true })}
        />
      ) : (
        <>
          <MapPin size={44} strokeWidth={1.6} />
          <button type="button" className="action secondary" onClick={() => setLoaded(true)}>
            Load Google Maps
          </button>
          <p>Loading the map connects your browser to Google.</p>
        </>
      )}
    </div>
  )
}
