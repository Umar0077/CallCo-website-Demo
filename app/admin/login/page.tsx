import { redirect } from 'next/navigation'
import { signedIn } from '@/backend/admin-auth'
import Login from '@/frontend/admin/login/Login'

export const metadata = { title: 'Admin sign in' }

export default async function LoginPage() {
  if (await signedIn()) redirect('/admin')
  return <Login />
}
