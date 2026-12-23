'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { utmKeys, utmPattern } from '@/shared/attribution'

// Keep attribution in this tab's memory only, through client-side navigation.
let source: Record<string, string> = {}

export function getCampaignSource() {
  const query = new URLSearchParams(location.search)
  if (utmKeys.some(key => query.has(key))) {
    source = {}
    for (const key of utmKeys) {
      const value = query.get(key)
      if (value && utmPattern.test(value)) source[key] = value
    }
  }
  return source
}

export function CampaignSource() {
  const path = usePathname()
  useEffect(() => { getCampaignSource() }, [path])
  return null
}
