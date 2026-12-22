export async function request<T = unknown>(action: string, data: unknown = {}): Promise<T> {
  const binary = data instanceof File
  const response = await fetch('/api/admin/' + action, {
    method: 'POST',
    headers: { 'Content-Type': binary ? 'application/octet-stream' : 'application/json' },
    body: binary ? data : JSON.stringify(data),
    cache: 'no-store',
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    if (response.status === 401 && !['login', 'password'].includes(action))
      window.dispatchEvent(new Event('callco-session-expired'))
    throw new Error(result?.error || 'The server did not confirm this change. Try again.')
  }
  return result
}

export async function uploadImage(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a file under 5 MB.')
  return (await request<{ path: string }>('upload', file)).path
}
