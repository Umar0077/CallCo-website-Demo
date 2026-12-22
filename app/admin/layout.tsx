import type { Metadata } from 'next'
import '@/frontend/admin/admin.css'

export const metadata: Metadata = {
  title: 'Website administration',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-ui">{children}</div>
}
