import { getSite } from '@/backend/cms'

// getSite applies the same approval and Pakistan deadline checks as /api/apply.
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const { jobs } = await getSite()
    return Response.json({ jobs }, { headers })
  } catch {
    return Response.json({ error: 'Unable to load openings.' }, { status: 503, headers })
  }
}
