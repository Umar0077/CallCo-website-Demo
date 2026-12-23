import { redirect } from 'next/navigation'
import { adminRole } from '@/backend/admin-auth'
import { ViewerHome } from '@/frontend/admin/Reports'
import { siteDocument, blogDocument } from '@/backend/cms'
import Dashboard from '@/frontend/admin/Dashboard'
import { marketingDocument } from '@/backend/marketing'
import { origin } from '@/backend/seo'

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const role = await adminRole()
  if (!role) redirect('/admin/login')
  if (role === 'reports') return <ViewerHome/>
  const [website, blog, marketing] = await Promise.all([siteDocument(), blogDocument(), marketingDocument()])
  const { google } = await searchParams
  return <Dashboard website={website} blog={blog} marketing={marketing} base={origin.origin}
    google={google === 'error' || google === 'connected' ? google : undefined} />
}
