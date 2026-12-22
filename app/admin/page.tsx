import { redirect } from 'next/navigation'
import { signedIn } from '@/lib/admin-auth'
import { siteDocument, blogDocument } from '@/lib/cms'
import Dashboard from './Dashboard'

export default async function AdminPage() {
  if (!await signedIn()) redirect('/admin/login')
  const [website, blog] = await Promise.all([siteDocument(), blogDocument()])
  return <Dashboard website={website} blog={blog} />
}
