import { legacyPath } from '@/backend/marketing'

export default async function LegacyPage({ params }: { params: Promise<{ legacy: string[] }> }) {
  return legacyPath('/' + (await params).legacy.join('/'))
}
