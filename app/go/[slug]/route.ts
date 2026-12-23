import { marketingDocument } from '@/backend/marketing'
import { origin } from '@/backend/seo'
import { destination } from '@/shared/marketing'

export const dynamic = 'force-dynamic'

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const link = (await marketingDocument()).value.links.find(item => item.slug === slug)
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
  if (!link) return new Response('Campaign link not found.', { status: 404, headers })
  // Only redirect to a known page on the configured site. Ignore inbound query parameters.
  return new Response(null, { status: 302, headers: { ...headers, Location: destination(link, origin.href).href } })
}
