import { redirect } from 'next/navigation'
import { signedIn } from '@/backend/admin-auth'
import { siteDocument, blogDocument } from '@/backend/cms'
import Dashboard from '@/frontend/admin/Dashboard'

export default async function AdminPage() {
  if (!await signedIn()) redirect('/admin/login')
  const [website, blog] = await Promise.all([siteDocument(), blogDocument()])
  return <Dashboard website={website} blog={blog} />
}
