import { redirect } from 'next/navigation'
import { adminRole } from '@/backend/admin-auth'
import Login from '@/frontend/admin/login/Login'

export const metadata = { title: 'Admin sign in' }

export default async function LoginPage() {
  if (await adminRole()) redirect('/admin')
  return <Login />
}
