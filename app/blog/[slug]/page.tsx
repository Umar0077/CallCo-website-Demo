import type { Metadata } from 'next'
import { legacyPath } from '@/backend/marketing'
import { connection } from 'next/server'
import { PageSchema } from '@/app/PageSchema'
import { getPublishedPosts, getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ArticlePage from '@/frontend/blog/ArticlePage'

type Props = { params: Promise<{ slug: string }> }

async function getPost(params: Props['params']) {
  const { slug } = await params
  await connection()
  const posts = await getPublishedPosts()
  const post = posts.find(p => p.slug === slug)
  if (!post) return legacyPath('/blog/' + slug)
  return { post, posts }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post } = await getPost(params)
  return meta(post)
}

export default async function Article({ params }: Props) {
  const [{ post, posts }, site] = await Promise.all([getPost(params), getSite()])
  return (
    <>
      <ArticlePage post={post} posts={posts} publisher={site.name} />
      <PageSchema page={post} site={site} />
    </>
  )
}
