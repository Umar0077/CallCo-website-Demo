import type { Site } from './content'

// Client components must not bundle the fallback content, which can include unpublished jobs.
export const nav = ['Home', 'About', 'Services', 'Campaigns', 'Careers', 'Blog', 'Contact'].map((label) => ({
  label,
  href: label === 'Home' ? '/' : '/' + label.toLowerCase(),
}))

export function navCurrent(path: string, href: string): 'page' | 'location' | undefined {
  if (path === href) return 'page'
  if (href !== '/' && path.startsWith(href + '/')) return 'location'
}

export const brandName = ({ name }: Site) => name === 'CallCo BPO' ? 'CallCo' : name
export const phoneLink = (value: string) => 'tel:' + value.replace(/\s/g, '')
export const whatsapp = (value: string) => 'https://wa.me/' + value.replace(/\D/g, '')
export const emailLink = (email: string) => 'mailto:' + email
export const maps = (query: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
