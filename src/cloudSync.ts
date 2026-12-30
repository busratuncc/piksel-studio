import { Capacitor } from '@capacitor/core'
import { validateWorkspaceBackup, type WorkspaceBackup } from './workspaceBackup'

export type CloudSession = { token: string; email: string }
export type CloudWorkspace = { revision: number; backup: WorkspaceBackup | null; updatedAt: string | null }
export type CloudHistoryItem = { revision: number; updatedAt: string | null; projectCount: number }
const sessionKey = 'piksel-cloud-session-v1'

function endpoint() {
  const configured = (import.meta.env.VITE_CLOUD_API_BASE as string | undefined)?.trim().replace(/\/$/, '')
  if (!configured) {
    if (Capacitor.isNativePlatform()) throw new Error('Android için bulut sunucusu adresi yapılandırılmalı.')
    return ''
  }
  const url = new URL(configured)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) throw new Error('Bulut sunucusu HTTPS kullanmalı.')
  return configured
}

export function readCloudSession(): CloudSession | null {
  try { const value = JSON.parse(sessionStorage.getItem(sessionKey) || 'null') as Partial<CloudSession> | null; return value && typeof value.token === 'string' && typeof value.email === 'string' ? value as CloudSession : null } catch { return null }
}
export function storeCloudSession(session: CloudSession | null) { if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session)); else sessionStorage.removeItem(sessionKey) }

export class CloudError extends Error { constructor(message: string, public status: number) { super(message) } }
async function request<T>(path: string, method: string, body?: unknown, token?: string): Promise<T> {
  const response = await fetch(`${endpoint()}/api/cloud/${path}`, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  const result = await response.json().catch(() => ({})) as T & { error?: string }
  if (!response.ok) throw new CloudError(result.error || 'Bulut isteği tamamlanamadı.', response.status)
  return result
}
export const requestCloudCode = (email: string) => request<{ challengeId: string; expiresInSeconds: number }>('challenge', 'POST', { email })
export const verifyCloudCode = (challengeId: string, code: string) => request<CloudSession>('verify', 'POST', { challengeId, code })
export async function getCloudWorkspace(token: string): Promise<CloudWorkspace> {
  const result = await request<CloudWorkspace>('workspace', 'GET', undefined, token)
  if (!Number.isSafeInteger(result.revision) || result.revision < 0) throw new Error('Bulut sürümü geçersiz.')
  return { ...result, backup: result.backup === null ? null : validateWorkspaceBackup(result.backup) }
}
export const putCloudWorkspace = (token: string, expectedRevision: number, backup: WorkspaceBackup) => request<{ revision: number; updatedAt: string }>('workspace', 'PUT', { expectedRevision, backup }, token)
export const getCloudHistory = async (token: string) => (await request<{ history: CloudHistoryItem[] }>('history', 'GET', undefined, token)).history
export const restoreCloudRevision = (token: string, expectedRevision: number, revision: number) => request<{ revision: number; updatedAt: string }>('history/restore', 'POST', { expectedRevision, revision }, token)
export const logoutCloud = (token: string) => request<{ ok: true }>('logout', 'POST', undefined, token)
