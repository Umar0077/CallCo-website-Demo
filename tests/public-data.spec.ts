import { test, expect } from '@playwright/test'
import { site } from '../content/defaults'
import previous from '../content/previous-copy.json'
import { refreshCopy } from '../content/refresh-copy'
import { activeJobs, type Job } from '../shared/content'
import { applicationPositions, applicationSchema } from '../shared/forms'
import { emailLink, maps, phoneLink, whatsapp } from '../shared/public-site'

test('new copy refreshes only untouched defaults and leaves the saved CMS record intact', () => {
  const saved = structuredClone(site)
  saved.home = { ...previous.home, description: 'The editor wrote this introduction.' }
  saved.services[0] = { ...saved.services[0], ...previous.services[0], details: 'Custom service' }
  saved.campaigns[0].text = previous.campaigns[0].text
  saved.campaigns[1].text = 'Custom campaign'
  saved.faq = [previous.faq[0], ['What should I bring?', 'An example.']]
  const original = structuredClone(saved)
  const result = refreshCopy(saved)
  expect(result.home.headline).toEqual(site.home.headline)
  expect(result.home.description).toBe(original.home.description)
  expect(result.services[0]).toEqual({ ...site.services[0], details: 'Custom service' })
  expect(result.campaigns[0].text).toBe(site.campaigns[0].text)
  expect(result.campaigns[1].text).toBe('Custom campaign')
  expect(result.faq).toEqual([site.faq[0], original.faq[1]])
  expect(saved).toEqual(original)
})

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
