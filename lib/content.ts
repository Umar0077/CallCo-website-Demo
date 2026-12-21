import data from '@/content/site.json'
export type Job = {
  id: string
  title: string
  category: string
  location: string
  arrangement: string
  shift: string
  experience: string
  deadline?: string
  salary?: string
  verified: boolean
}
export const site = { ...data, jobs: data.jobs as Job[] }
export const nav = ['Home', 'About', 'Services', 'Campaigns', 'Careers', 'Blog', 'Contact'].map((label) => ({
  label,
  href: label === 'Home' ? '/' : '/' + label.toLowerCase(),
}))
export function navCurrent(path: string, href: string): 'page' | 'location' | undefined {
  if (path === href) return 'page'
  if (href !== '/' && path.startsWith(href + '/')) return 'location'
}
export const phoneLink = (value: string) => 'tel:' + value.replace(/\s/g, '')
export const whatsapp = 'https://wa.me/' + site.phones[0].replace(/\D/g, '')
export const emailLink = 'mailto:' + site.email
export const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(site.map)
export function activeJobs() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi' }).format(new Date())
  return site.jobs.filter((job) => job.verified === true && (!job.deadline || job.deadline >= today))
}
