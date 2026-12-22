import { mediaResponse } from '@/backend/media'

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  return mediaResponse((await params).name)
}
