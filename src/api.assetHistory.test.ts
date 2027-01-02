import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { assetPresets, assetRecipeSignature, newAssetVariant } from './assetStudio'
import { safetyPresets } from './placementSafety'

class StorageStub implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('asset history API', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('persists per-variant guides and detects concurrent guide edits', async () => {
    vi.stubGlobal('localStorage', new StorageStub())
    const project = (await api.getProjects())[0]
    const variant = newAssetVariant(assetPresets[0], 'square')
    const recipe = { sourceName: 'image.png', sourceHash: 'a'.repeat(64), variants: [variant], updatedAt: '2027-01-01T00:00:00Z' }
    const first = await api.saveAssetRecipe(project.id, recipe, assetRecipeSignature(project.assetRecipe))
    const guide = { preset: 'portrait' as const, insets: { ...safetyPresets.portrait } }
    const next = await api.saveAssetRecipe(project.id, { ...recipe, variants: [{ ...variant, placementSafety: guide }] }, assetRecipeSignature(first.assetRecipe))
    expect((await api.getProject(project.id))?.assetRecipe?.variants[0].placementSafety).toEqual(guide)
    await expect(api.saveAssetRecipe(project.id, recipe, assetRecipeSignature(first.assetRecipe))).rejects.toThrow()
    expect(next.assetHistory ?? []).toHaveLength(0)
  })
  it('archives previous settings on save and preserves history in workspace backups', async () => {
    vi.stubGlobal('localStorage', new StorageStub())
    const project = (await api.getProjects())[0]
    const variant = newAssetVariant(assetPresets[0], 'square')
    const recipe = { sourceName: 'image.png', sourceHash: 'a'.repeat(64), variants: [variant], updatedAt: '2027-01-01T00:00:00Z' }
    const first = await api.saveAssetRecipe(project.id, recipe, assetRecipeSignature(project.assetRecipe))
    const next = await api.saveAssetRecipe(project.id, { ...recipe, variants: [{ ...variant, zoom: 2 }] }, assetRecipeSignature(first.assetRecipe))
    expect(next.assetHistory).toHaveLength(1)
    expect(next.assetHistory?.[0].recipe.variants[0].zoom).toBe(1)
    await expect(api.saveAssetRecipe(project.id, recipe, assetRecipeSignature(first.assetRecipe))).rejects.toThrow()
    const backup = await api.getWorkspaceBackup()
    await api.restoreWorkspaceBackup(backup)
    expect((await api.getProject(project.id))?.assetHistory).toEqual(next.assetHistory)
  })
})
