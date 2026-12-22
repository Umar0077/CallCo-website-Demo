import { submit } from '@/backend/submissions'

export const runtime = 'nodejs'

export function POST(request: Request) {
  return submit('contact', request)
}
