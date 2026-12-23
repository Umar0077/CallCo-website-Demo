import { z } from 'zod'
import type { Job } from './content'
import { utmPattern } from './attribution'

// Use the interpreter in browsers with a strict script policy.
z.config({ jitless: true })

export const inquiryTypes = ['Business services', 'Campaigns', 'Careers', 'General inquiry']
export const arrangements = ['Office based', 'Remote', 'Either']
export const MAX_RESUME_BYTES = 3 * 1024 * 1024

const text = () =>
  z
    .string()
    .trim()
    .refine((value) => !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value), 'Remove unsupported characters.')
const line = () => text().refine((value) => !/[\t\r\n]/.test(value), 'Please use a single line.')
const common = {
  name: line().min(2, 'Enter your full name.').max(100),
  email: line().max(254).pipe(z.email('Enter a valid email address.')),
  phone: line()
    .max(32)
    .refine((value) => {
      const digits = value.replace(/\D/g, '')
      return /^\+?[\d ().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15
    }, 'Enter a phone number with 7 to 15 digits.'),
  consent: z.boolean().refine((accepted) => accepted, 'Please confirm your consent to continue.'),
  website: z.string().max(0).optional(),
}

export const contactSchema = z.strictObject({
  ...common,
  utm_source: z.string().regex(utmPattern).optional(),
  utm_medium: z.string().regex(utmPattern).optional(),
  utm_campaign: z.string().regex(utmPattern).optional(),
  inquiryType: z.string().refine((value) => inquiryTypes.includes(value), 'Select an inquiry type.'),
  company: line().max(120).optional(),
  message: text().min(10, 'Please add a few details (at least 10 characters).').max(3000),
})

export function applicationPositions(jobs: Job[], interests: string[]) {
  return Array.from(new Set(['General interest', ...jobs.map((job) => job.title), ...interests]))
}

const application = z.strictObject({
  ...common,
  city: line().min(2, 'Enter your city.').max(100),
  position: line().max(160),
  experience: text().min(1, 'Describe your experience or enter “No experience yet”.').max(500),
  arrangement: z.string().refine((value) => arrangements.includes(value), 'Select a work arrangement.'),
  resume: z
    .file({ error: 'Choose a PDF resume.' })
    .min(1, 'Choose a non-empty PDF.')
    .max(MAX_RESUME_BYTES, 'Choose a PDF up to 3 MB.')
    .mime('application/pdf', 'Choose a PDF file.')
    .refine((file) => /\.pdf$/i.test(file.name), 'Choose a file ending in .pdf.'),
  message: text().max(3000).optional(),
})

export function applicationSchema(positions: string[]) {
  return application.extend({
    position: application.shape.position.refine(
      (value) => positions.includes(value),
      'Select a current role or area of interest.',
    ),
  })
}

export type ContactFields = z.input<typeof contactSchema>
export type ApplicationFields = z.input<typeof application>
