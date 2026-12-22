import { test, expect } from '@playwright/test'
import { site } from '../content/defaults'
import { activeJobs, type Job } from '../shared/content'
import { applicationPositions, applicationSchema } from '../shared/forms'
import { emailLink, maps, phoneLink, whatsapp } from '../shared/public-site'

test('edited job and interest choices are validated against the current publication', () => {
  const role: Job = {
    id: 'training',
    title: 'Training coordinator',
    category: 'Training',
    location: 'Remote',
    arrangement: 'Remote',
    shift: 'Day',
    experience: 'One year',
    verified: true,
    deadline: '2099-08-01',
  }
  const publication = {
    ...site,
    interests: ['Training coordinator', 'Customer trainer'],
    jobs: [
      role,
      { ...role, id: 'closed', title: 'Closed role', deadline: '2001-01-01' },
      { ...role, id: 'draft', title: 'Draft role', verified: false },
    ],
  }
  const jobs = activeJobs(publication)
  expect(jobs).toEqual([role])
  const choices = applicationPositions(jobs, publication.interests)
  expect(choices).toEqual(['General interest', 'Training coordinator', 'Customer trainer'])
  const { position } = applicationSchema(choices).shape
  for (const choice of choices) expect(position.safeParse(choice).success).toBe(true)
  for (const choice of ['Closed role', 'Draft role', 'Removed interest']) {
    expect(position.safeParse(choice).success).toBe(false)
  }
})

test('contact links use the updated phone, email and map query', () => {
  expect(emailLink('office@example.invalid')).toBe('mailto:office@example.invalid')
  expect(phoneLink('+1 202 555 0100')).toBe('tel:+12025550100')
  expect(whatsapp('+1 202 555 0100')).toBe('https://wa.me/12025550100')
  const query = 'Office 4, Building A & B'
  expect(new URL(maps(query)).searchParams.get('query')).toBe(query)
})
