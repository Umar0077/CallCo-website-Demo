import { connectGoogle } from '@/backend/google-oauth'

export async function GET(request: Request) {
  return connectGoogle(request)
}
