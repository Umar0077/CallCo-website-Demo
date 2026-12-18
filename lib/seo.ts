import type { Metadata } from 'next'
export const origin = new URL(process.env.SITE_URL || 'http://localhost:3000')
export function meta(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: 'website', url: path, images: ['/images/desk.webp'] },
  }
}
