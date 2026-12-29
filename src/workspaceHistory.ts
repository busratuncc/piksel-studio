import { validateWorkspaceBackup, type WorkspaceBackup } from './workspaceBackup'
import { localDateKey } from './taskUtils'

export type SnapshotReason = 'daily' | 'manual' | 'before-restore'
export type SnapshotInfo = { id: string; createdAt: string; day: string; reason: SnapshotReason; projectCount: number; recordCount: number }
export type WorkspaceSnapshot = SnapshotInfo & { backup: WorkspaceBackup }

const databaseName = 'piksel-studio-backup-history-v1'
const storeName = 'snapshots'
const limits: Record<SnapshotReason, number> = { daily: 7, manual: 5, 'before-restore': 3 }
const info = ({ backup: _backup, ...rest }: WorkspaceSnapshot): SnapshotInfo => rest

function openDatabase(factory: IDBFactory | undefined): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!factory) { reject(new Error('IndexedDB kullanılamıyor.')); return }
    const request = factory.open(databaseName, 1)
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'id' }) }
    request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result) }
    request.onerror = () => reject(request.error ?? new Error('Yedek geçmişi açılamadı.'))
    request.onblocked = () => reject(new Error('Yedek geçmişi başka bir sekme tarafından kullanılıyor.'))
  })
}

async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore, result: (value: T) => void) => void, factory: IDBFactory | undefined): Promise<T> {
  const db = await openDatabase(factory)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    let value: T
    tx.oncomplete = () => { db.close(); resolve(value) }
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error('Yedek geçmişi işlemi tamamlanamadı.')) }
    tx.onerror = () => { /* The transaction abort handler reports the error. */ }
    try { run(tx.objectStore(storeName), next => { value = next }) } catch (error) { tx.abort(); db.close(); reject(error) }
  })
}

export async function saveWorkspaceSnapshot(backup: WorkspaceBackup, reason: SnapshotReason, now = new Date(), factory = globalThis.indexedDB): Promise<SnapshotInfo> {
  const validated = validateWorkspaceBackup(backup)
  const day = localDateKey(now)
  const snapshot: WorkspaceSnapshot = {
    id: crypto.randomUUID(), createdAt: now.toISOString(), day, reason, backup: validated,
    projectCount: validated.data.projects.length, recordCount: Object.values(validated.data).reduce((count, items) => count + items.length, 0),
  }
  const saved = await transaction<SnapshotInfo>('readwrite', (store, result) => {
    const request = store.getAll()
    request.onsuccess = () => {
      const existing = request.result as WorkspaceSnapshot[]
      const today = reason === 'daily' ? existing.find(item => item.reason === 'daily' && item.day === day) : undefined
      if (today) { result(info(today)); return }
      store.put(snapshot)
      const sameReason = existing.filter(item => item.reason === reason).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      sameReason.slice(limits[reason] - 1).forEach(item => store.delete(item.id))
      result(info(snapshot))
    }
  }, factory)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('piksel-workspace-history-changed'))
  return saved
}

export async function listWorkspaceSnapshots(factory = globalThis.indexedDB): Promise<SnapshotInfo[]> {
  return transaction('readonly', (store, result) => {
    const request = store.getAll()
    request.onsuccess = () => result((request.result as WorkspaceSnapshot[]).map(info).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }, factory)
}

export async function getWorkspaceSnapshot(id: string, factory = globalThis.indexedDB): Promise<WorkspaceSnapshot | undefined> {
  return transaction('readonly', (store, result) => {
    const request = store.get(id)
    request.onsuccess = () => result(request.result as WorkspaceSnapshot | undefined)
  }, factory)
}

export async function deleteWorkspaceSnapshot(id: string, factory = globalThis.indexedDB): Promise<void> {
  await transaction('readwrite', (store, result) => { store.delete(id); result(undefined) }, factory)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('piksel-workspace-history-changed'))
}
