import { handleAdminRequest } from '@/backend/admin'

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  return handleAdminRequest(request, (await params).action)
}
