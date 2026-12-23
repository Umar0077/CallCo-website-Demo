import { googleCallback } from '@/backend/google-oauth'

export async function GET(request: Request) {
  return googleCallback(request)
}
