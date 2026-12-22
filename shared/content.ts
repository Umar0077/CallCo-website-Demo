import type data from '@/content/site.json'
export { nav, brandName } from './public-site'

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
export type Site = Omit<typeof data, 'jobs'> & { jobs: Job[] }

export function activeJobs(site: Site) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi' }).format(new Date())
  return site.jobs.filter((job) => job.verified === true && (!job.deadline || job.deadline >= today))
}
