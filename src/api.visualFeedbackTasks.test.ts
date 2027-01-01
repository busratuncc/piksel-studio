import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { assetPresets, assetRecipeSignature, newAssetVariant } from './assetStudio'
import { createAnnotation } from './visualAnnotations'
import { annotationFingerprint, findVisualTask, savedVisualPoint } from './visualFeedbackTasks'

class StorageStub implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}
const hash = 'a'.repeat(64)

describe('visual feedback tasks', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('creates one linked task from a saved current point and retains it in backups', async () => {
    vi.stubGlobal('localStorage', new StorageStub())
    const project = (await api.getProjects())[0]
    const variant = newAssetVariant(assetPresets[0], 'square')
    const point = createAnnotation('point-1', 0.25, 0.5, 'Başlığı büyüt', variant, hash)!
    const recipe = { sourceName: 'image.png', sourceHash: hash, updatedAt: '2027-01-01T00:00:00Z',
      variants: [{ ...variant, annotations: [point] }] }
    const saved = await api.saveAssetRecipe(project.id, recipe, assetRecipeSignature(project.assetRecipe))
    expect(savedVisualPoint(saved, variant, point, hash)).toBe(true)
    expect(savedVisualPoint(saved, { ...variant, zoom: 2 }, point, hash)).toBe(false)
    const results = await Promise.allSettled([1, 2].map(() =>
      api.createVisualFeedbackTask(project.id, variant.id, point.id, annotationFingerprint(point), 'EA', '2027-01-20')))
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
    const next = (await api.getProject(project.id))!
    expect(findVisualTask(next, variant.id, point.id)?.task.visualSource).toMatchObject({ note: point.note, sourceHash: hash, x: 0.25 })
    const backup = await api.getWorkspaceBackup()
    await api.restoreWorkspaceBackup(backup)
    expect(findVisualTask((await api.getProject(project.id))!, variant.id, point.id)).not.toBeNull()
  })
  it('rejects stale or changed feedback and invalid assignments', async () => {
    vi.stubGlobal('localStorage', new StorageStub())
    const project = (await api.getProjects())[0]
    const variant = newAssetVariant(assetPresets[0], 'square')
    const point = createAnnotation('point-1', 0.25, 0.5, 'Başlığı büyüt', variant, hash)!
    await api.saveAssetRecipe(project.id, { sourceName: 'image.png', sourceHash: hash, updatedAt: '2027-01-01T00:00:00Z',
      variants: [{ ...variant, zoom: 2, annotations: [point] }] }, assetRecipeSignature(project.assetRecipe))
    await expect(api.createVisualFeedbackTask(project.id, variant.id, point.id, annotationFingerprint(point), 'EA', '2027-01-20')).rejects.toThrow()
    const current = createAnnotation('point-1', 0.25, 0.5, 'Başlığı büyüt', { ...variant, zoom: 2 }, hash)!
    expect(savedVisualPoint((await api.getProject(project.id))!, variant, current, hash)).toBe(false)
  })
})
