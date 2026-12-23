import type { Site } from '@/shared/content'
import previous from './previous-copy.json'
import draft from './site.json'

// A saved site document includes untouched defaults alongside the editor’s changes.
// Only refresh exact matches. Never insert, reorder or remove the editor’s records.
export function refreshCopy(saved: Site): Site {
  const home = { ...saved.home }
  if (JSON.stringify(home.headline) === JSON.stringify(previous.home.headline))
    home.headline = draft.home.headline
  for (const field of ['about', 'description', 'intro', 'careers', 'closing'] as const) {
    if (home[field] === previous.home[field]) home[field] = draft.home[field]
  }
  const services = saved.services.map(service => {
    const old = previous.services.find(item => item.title === service.title)
    const next = draft.services.find(item => item.title === service.title)
    if (!old || !next) return service
    return {
      ...service,
      summary: service.summary === old.summary ? next.summary : service.summary,
      details: service.details === old.details ? next.details : service.details,
    }
  })
  const campaigns = saved.campaigns.map(item => {
    const old = previous.campaigns.find(row => row.title === item.title)
    const next = draft.campaigns.find(row => row.title === item.title)
    return next && old?.text === item.text ? { ...item, text: next.text } : item
  })
  const faq = saved.faq.map(pair => {
    const i = previous.faq.findIndex(([q, a]) => pair[0] === q && pair[1] === a)
    const replacement = draft.faq[i]
    return replacement && !saved.faq.some(([q]) => q === replacement[0]) ? replacement : pair
  })
  return { ...saved, home, services, campaigns, faq }
}
