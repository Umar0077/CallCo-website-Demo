import { redirect } from 'next/navigation'
import { signedIn } from '@/lib/admin-auth'
import Login from './Login'

export const metadata = { title: 'Admin sign in' }

export default async function LoginPage() {
  if (await signedIn()) redirect('/admin')
  return <Login />
}
