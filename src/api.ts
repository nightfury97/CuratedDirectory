import type { AdminEntryInput, DevLogInput, DevLogItem, DevLogRow, Entry } from './types'

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || 'Something went wrong')
  }
  return res.json() as Promise<T>
}

const TOKEN_KEY = 'curated_admin_token'

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAdminToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

function authHeaders(): Record<string, string> {
  const token = getAdminToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function adminLogin(username: string, password: string): Promise<{ token: string; username: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  return handle<{ token: string; username: string }>(res)
}

export async function adminMe(): Promise<{ username: string }> {
  const res = await fetch('/api/admin/me', { headers: authHeaders() })
  return handle<{ username: string }>(res)
}

export async function adminFetchEntries(q?: string, approved?: string): Promise<Entry[]> {
  const params = new URLSearchParams()
  if (q && q.trim()) params.set('q', q.trim())
  if (approved) params.set('approved', approved)
  const qs = params.toString()
  const res = await fetch(`/api/admin/entries${qs ? `?${qs}` : ''}`, { headers: authHeaders() })
  return handle<Entry[]>(res)
}

export async function adminCreateEntry(input: AdminEntryInput): Promise<Entry> {
  const res = await fetch('/api/admin/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(input),
  })
  return handle<Entry>(res)
}

export async function adminUpdateEntry(id: string, input: Partial<AdminEntryInput>): Promise<Entry> {
  const res = await fetch(`/api/admin/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(input),
  })
  return handle<Entry>(res)
}

export async function adminSetApproved(id: string, approved: boolean): Promise<Entry> {
  const res = await fetch(`/api/admin/entries/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ approved }),
  })
  return handle<Entry>(res)
}

export async function adminDeleteEntry(id: string): Promise<void> {
  const res = await fetch(`/api/admin/entries/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  await handle<{ ok: boolean }>(res)
}

export async function fetchEntries(category?: string, q?: string): Promise<Entry[]> {
  const params = new URLSearchParams()
  if (category && category !== 'All') params.set('category', category)
  if (q && q.trim()) params.set('q', q.trim())
  const qs = params.toString()
  const res = await fetch(`/api/entries${qs ? `?${qs}` : ''}`, { headers: authHeaders() })
  return handle<Entry[]>(res)
}

export async function fetchCategories(): Promise<string[]> {
  const res = await fetch('/api/categories', { headers: authHeaders() })
  return handle<string[]>(res)
}


export async function fetchDevlog(product?: string): Promise<DevLogItem[]> {
  const qs = product ? `?product=${encodeURIComponent(product)}` : ''
  const res = await fetch(`/api/devlog${qs}`, { headers: authHeaders() })
  return handle<DevLogItem[]>(res)
}

export async function adminFetchDevlog(): Promise<DevLogRow[]> {
  const res = await fetch('/api/admin/devlog', { headers: authHeaders() })
  return handle<DevLogRow[]>(res)
}

export async function adminCreateDevlog(input: DevLogInput): Promise<DevLogRow> {
  const res = await fetch('/api/admin/devlog', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(input),
  })
  return handle<DevLogRow>(res)
}

export async function adminUpdateDevlog(id: string, input: Partial<DevLogInput>): Promise<DevLogRow> {
  const res = await fetch(`/api/admin/devlog/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(input),
  })
  return handle<DevLogRow>(res)
}

export async function adminDeleteDevlog(id: string): Promise<void> {
  const res = await fetch(`/api/admin/devlog/${id}`, { method: 'DELETE', headers: authHeaders() })
  await handle<{ ok: boolean }>(res)
}
