async function post<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), credentials: 'same-origin' })
  const result = await response.json().catch(() => ({})) as { error?: string } & T
  if (!response.ok) throw new Error(result.error || 'İstek tamamlanamadı. Tekrar dene.')
  return result
}
export const requestLoginCode = (email: string) => post<{ ok: true; expiresInSeconds: number }>('/api/auth/request-login-code', { email })
export const verifyLoginCode = (email: string, code: string) => post<{ ok: true }>('/api/auth/verify-login-code', { email, code })
