import { carePosts } from '@/content/blog/customer-care'
import { fieldPosts } from '@/content/blog/field-guides'

export type Post = {
  slug: string
  title: string
  category: 'Customer care' | 'Campaigns' | 'Careers'
  summary: string
  intro: string
  cover?: string
  sections: {
    heading: string
    paragraphs: string[]
    steps?: string[]
    example?: string
  }[]
}

export type Article = Post & { published: boolean; updatedAt?: number }
export type Preview = Pick<Post, 'slug' | 'title' | 'category' | 'summary' | 'cover'> & { minutes: number }

// Keep the full text in server components. The directory only needs these summaries.
export function preview({ slug, title, category, summary, cover, intro, sections }: Post): Preview {
  const words = [
    intro,
    ...sections.flatMap(s => [s.heading, ...s.paragraphs, ...(s.steps ?? []), s.example]),
  ].join(' ').trim().split(/\s+/).length
  return { slug, title, category, summary, cover, minutes: Math.ceil(words / 200) }
}

const [featured, ...moreCare] = carePosts
export const posts: Post[] = [featured, ...fieldPosts, ...moreCare]
