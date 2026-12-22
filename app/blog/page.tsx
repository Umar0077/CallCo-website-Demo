import { connection } from 'next/server'
import { getPublishedPosts, getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import BlogPage from '@/frontend/blog/BlogPage'
import { preview } from '@/shared/blog'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  await connection()
  const site = await getSite()
  return meta(
    '/blog',
    'Blog | Customer care, campaign planning and careers',
    `Read practical ${brandName(site)} guides to better customer conversations, planning a calling campaign and preparing for your first customer service role.`,
  )
}

export default async function Blog() {
  await connection()
  const [posts, site] = await Promise.all([getPublishedPosts(), getSite()])
  return <BlogPage articles={posts.map(preview)} name={brandName(site)} />
}
