import { readLeads } from '@/backend/leads'

export async function GET(request: Request) {
  return readLeads(request)
}
