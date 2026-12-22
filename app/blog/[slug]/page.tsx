import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { getPublishedPosts } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ArticlePage from '@/frontend/blog/ArticlePage'

type Props = { params: Promise<{ slug: string }> }

async function getPost(params: Props['params']) {
  const { slug } = await params
  await connection()
  const posts = await getPublishedPosts()
  const post = posts.find(p => p.slug === slug) ?? notFound()
  return { post, posts }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post } = await getPost(params)
  const base = await meta('/blog/' + post.slug, post.title, post.summary)
  return {
    ...base,
    openGraph: {
      ...base.openGraph, type: 'article', section: post.category,
      ...(post.cover && { images: [post.cover] }),
    },
  }
}

export default async function Article({ params }: Props) {
  const { post, posts } = await getPost(params)
  return <ArticlePage post={post} posts={posts} />
}
