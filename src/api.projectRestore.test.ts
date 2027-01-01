import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import type { WorkspaceBackup } from './workspaceBackup'
import type { Project } from './types'
import { newShotPlan, storyboardSignature, type StoryboardScene } from './storyboard'
import { manifestSignature, type DeliveryManifest } from './deliveryManifest'
import { assetRecipeSignature, newAssetVariant, assetPresets, type AssetRecipe } from './assetStudio'

class RestoreStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

const project = (id: string): Project => ({ id, name: `Proje ${id}`, client: 'Stüdyo müşterisi', description: 'Kısa açıklama', category: 'Dijital ürün', color: 'blue', deadline: '2027-02-15', status: 'Planlama', updatedAt: '2027-01-10T10:00:00.000Z', tasks: [] })

describe('project restore API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('saves and validates asset recipes without image contents', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('assets')]))
    vi.stubGlobal('localStorage', storage)
    const recipe: AssetRecipe = { sourceName: 'photo.png', sourceHash: 'a'.repeat(64), updatedAt: '2027-01-10T10:00:00.000Z', variants: [newAssetVariant(assetPresets[0], 'square')] }
    const saved = await api.saveAssetRecipe('assets', recipe, '')
    expect(saved.assetRecipe).toEqual(recipe)
    await expect(api.saveAssetRecipe('assets', recipe, '')).rejects.toThrow('Görsel reçetesi değişti')
    await expect(api.replaceProjects([{ ...saved, assetRecipe: { ...recipe, variants: [] } }])).rejects.toThrow('Görsel reçetesi geçersiz')
    expect(assetRecipeSignature(saved.assetRecipe)).toBe(assetRecipeSignature(recipe))
  })

  it('saves delivery references with conflict and backup validation', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('delivery')]))
    vi.stubGlobal('localStorage', storage)
    const manifest: DeliveryManifest = { format: 'piksel-delivery', version: 1, label: 'Final', createdAt: '2027-01-10T10:00:00.000Z',
      assets: [{ path: 'logo.svg', bytes: 12, sha256: 'a'.repeat(64) }] }
    const saved = await api.saveDeliveryManifest('delivery', manifest, '')
    expect(saved.deliveryManifest).toEqual(manifest)
    await expect(api.saveDeliveryManifest('delivery', manifest, '')).rejects.toThrow('Teslim manifesti değişti')
    await expect(api.replaceProjects([{ ...saved, deliveryManifest: { ...manifest, assets: [] } }])).rejects.toThrow('Teslim manifesti geçersiz')
    expect(manifestSignature((await api.getProject('delivery'))?.deliveryManifest)).toBe(manifestSignature(manifest))
    let current = saved
    for (let version = 2; version <= 7; version++) {
      current = await api.saveDeliveryManifest('delivery', { ...manifest, label: 'v' + version }, manifestSignature(current.deliveryManifest))
    }
    expect(current.deliveryHistory?.map(entry => entry.label)).toEqual(['v6', 'v5', 'v4', 'v3', 'v2'])
    await expect(api.replaceProjects([{ ...current, deliveryHistory: [{ ...manifest, assets: [] }] }])).rejects.toThrow('Teslim geçmişi geçersiz')
  })

  it('saves storyboard changes with a conflict check and validates backups', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('story')]))
    vi.stubGlobal('localStorage', storage)
    const scenes: StoryboardScene[] = [{ id: 's1', title: 'Opening', visual: 'Wide shot of the studio', narration: '', seconds: 5, color: '#60734A', shot: { ...newShotPlan(), setup: 'Studio A' } }]
    const saved = await api.saveProjectStoryboard('story', scenes, storyboardSignature())
    expect(saved.storyboard).toEqual(scenes.map(scene => ({ ...scene, imageUrl: undefined })))
    await expect(api.saveProjectStoryboard('story', [], storyboardSignature())).rejects.toThrow('Storyboard değişti')
    await expect(api.replaceProjects([{ ...saved, storyboard: [{ ...scenes[0], seconds: -1 }] }])).rejects.toThrow('Storyboard kaydı geçersiz')
    await expect(api.replaceProjects([{ ...saved, storyboard: [{ ...scenes[0], shot: { ...newShotPlan(), takes: 0 } }] }])).rejects.toThrow('Storyboard kaydı geçersiz')
    expect((await api.getProject('story'))?.storyboard?.[0].title).toBe('Opening')
  })

  it('archives previous storyboard versions and rejects invalid history in backups', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('history')]))
    vi.stubGlobal('localStorage', storage)
    const first: StoryboardScene[] = [{ id: 's', title: 'Opening', visual: 'Wide shot of studio', narration: '', seconds: 5, color: '#60734A' }]
    const initial = await api.saveProjectStoryboard('history', first, storyboardSignature())
    const next = await api.saveProjectStoryboard('history', [{ ...first[0], seconds: 8 }], storyboardSignature(initial.storyboard))
    expect(next.storyboardHistory?.[0].scenes[0].seconds).toBe(5)
    const unchanged = await api.saveProjectStoryboard('history', next.storyboard!, storyboardSignature(next.storyboard))
    expect(unchanged.storyboardHistory).toHaveLength(2)
    await expect(api.replaceProjects([{ ...next, storyboardHistory: [{ id: 'bad', archivedAt: 'invalid', scenes: first }] }])).rejects.toThrow('Storyboard geçmişi geçersiz')
  })

  it('replaces the current project collection with a validated backup', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('old')]))
    vi.stubGlobal('localStorage', storage)
    expect((await api.replaceProjects([project('restored')])).map(item => item.id)).toEqual(['restored'])
    expect((await api.getProjects()).map(item => item.id)).toEqual(['restored'])
  })

  it('preserves current projects when the replacement is invalid', async () => {
    const storage = new RestoreStorage()
    storage.setItem('piksel-studio-projects-v1', JSON.stringify([project('keep')]))
    vi.stubGlobal('localStorage', storage)
    await expect(api.replaceProjects([{ ...project('bad'), name: '' }])).rejects.toThrow('Yedekte geçersiz veya eksik proje bilgileri var.')
    expect((await api.getProjects()).map(item => item.id)).toEqual(['keep'])
  })

  it('exports and restores non-project workspace collections without session data', async () => {
    const storage = new RestoreStorage()
    vi.stubGlobal('localStorage', storage)
    const backup: WorkspaceBackup = { app: 'Piksel Studio', formatVersion: 2, exportedAt: '2027-01-10T10:00:00.000Z', data: { projects: [project('full')], creativeBriefs: [], conceptBranches: [], brandMemory: [{ projectId: 'full', voice: 'Calm' }], feedback: [], references: [], qualityChecks: [], reviews: [], projectCharters: [], decisions: [], retrospectives: [], teamCapacities: [{ initials: 'SK', weeklyHours: 30, updatedAt: '2027-01-10T10:00:00.000Z' }] } }
    await api.restoreWorkspaceBackup(backup)
    const restored = await api.getWorkspaceBackup()
    expect(restored.data.projects.map(item => item.id)).toEqual(['full'])
    expect(restored.data.brandMemory).toEqual(backup.data.brandMemory)
    expect(restored.data.teamCapacities).toEqual(backup.data.teamCapacities)
    expect(storage.getItem('piksel-studio-session')).toBeNull()
  })
})
