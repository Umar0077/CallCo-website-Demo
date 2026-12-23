import type { Site } from './content'

export type Post = {
  slug: string
  title: string
  category: 'Customer care' | 'Campaigns' | 'Careers'
  summary: string
  intro: string
  cover?: string
  updatedAt?: number
  sections: {
    heading: string
    paragraphs: string[]
    steps?: string[]
    example?: string
  }[]
}

export type Article = Post & { published: boolean }
export type Preview = Pick<Post, 'slug' | 'title' | 'category' | 'summary' | 'cover'> & { minutes: number }

const galleryIndex = new Map([
  ['first-mock-call', 2],
  ['listening-on-a-call', 0],
  ['customer-service-interview', 1],
])

// The remaining stories have inline illustrations instead of a cover photograph.
export function coverPhoto({ slug, cover }: Pick<Post, 'slug' | 'cover'>, gallery: Site['gallery']) {
  return cover ?? gallery[galleryIndex.get(slug) ?? -1]?.src
}

// Keep the full text in server components. The directory only needs these summaries.
export function preview({ slug, title, category, summary, cover, intro, sections }: Post): Preview {
  const words = [
    intro,
    ...sections.flatMap(s => [s.heading, ...s.paragraphs, ...(s.steps ?? []), s.example]),
  ].join(' ').trim().split(/\s+/).length
  return { slug, title, category, summary, cover, minutes: Math.ceil(words / 200) }
}
