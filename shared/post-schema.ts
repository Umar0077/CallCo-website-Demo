import { z } from 'zod'
import type { Article } from './blog'

export const categories = ['Customer care', 'Campaigns', 'Careers'] as const
export const bundledCovers = [
  { src: '/images/careers-agent.jpg', label: 'Agent on a call' },
  { src: '/images/careers-team.jpg', label: 'Team meeting' },
  { src: '/images/desk.webp', label: 'Headset and monitors' },
  { src: '/images/agent.webp', label: 'Support agent' },
  { src: '/images/team.webp', label: 'Support team' },
  { src: '/images/core.webp', label: 'CallCo artwork' },
]

const sectionSchema = z.strictObject({
  heading: z.string().trim().max(180),
  paragraphs: z.array(z.string().trim().max(5000)).max(40),
  steps: z.array(z.string().trim().max(1200)).max(40).optional(),
  example: z.string().trim().max(2000).optional(),
})

// Writers can keep an unfinished draft. Publishing requires complete sections.
export const articleSchema = z.strictObject({
  slug: z.string().max(110)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens in the slug.')
    .refine(s => s !== 'new', 'Choose a slug other than “new”.'),
  title: z.string().trim().min(1, 'Enter a title.').max(160),
  category: z.enum(categories).default('Customer care'),
  summary: z.string().trim().max(500).default(''),
  intro: z.string().trim().max(4000).default(''),
  cover: z.string().refine(src => bundledCovers.some(image => image.src === src)
    || /^\/media\/[a-f0-9]{64}\.webp$/.test(src), 'Select a cover or upload an image.').optional(),
  sections: z.array(sectionSchema).max(24).default([]),
  published: z.boolean(),
  updatedAt: z.number().int().nonnegative().optional(),
}).superRefine((article, context) => {
  if (!article.published) return
  function required(path: (string | number)[], message: string) {
    context.addIssue({ code: 'custom', path, message })
  }
  if (!article.summary) required(['summary'], 'Write a summary for the article listing.')
  if (!article.intro) required(['intro'], 'Write an introduction.')
  if (!article.sections.length) required(['sections'], 'Add at least one section.')
  article.sections.forEach((section, index) => {
    if (!section.heading) required(['sections', index, 'heading'], 'Enter a section heading.')
    if (!section.paragraphs.length) required(['sections', index, 'paragraphs'], 'Add a paragraph.')
    section.paragraphs.forEach((p, i) => {
      if (!p) required(['sections', index, 'paragraphs', i], 'Write a paragraph or remove this field.')
    })
    section.steps?.forEach((step, i) => {
      if (!step) required(['sections', index, 'steps', i], 'Write a step or remove this field.')
    })
    if (section.example === '') required(['sections', index, 'example'], 'Write an example or remove this field.')
  })
}) satisfies z.ZodType<Article>
