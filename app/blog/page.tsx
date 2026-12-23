import { connection } from 'next/server'
import { PageSchema } from '@/app/PageSchema'
import { getPublishedPosts, getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import BlogPage from '@/frontend/blog/BlogPage'
import { preview } from '@/shared/blog'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  await connection()
  return meta('/blog')
}

export default async function Blog() {
  await connection()
  const [posts, site] = await Promise.all([getPublishedPosts(), getSite()])
  return (
    <>
      <BlogPage articles={posts.map(preview)} name={brandName(site)} />
      <PageSchema page="/blog" site={site} />
    </>
  )
}
