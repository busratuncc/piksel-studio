import { validateAssetRecipe, type AssetRecipe, type AssetVariant } from './assetStudio'
import { visualSignature } from './assetReview'

export const maxAssetHistory = 5
export type AssetVersion = { id: string; archivedAt: string; recipe: AssetRecipe }

function visualVersionSignature(recipe: AssetRecipe) {
  return JSON.stringify([recipe.sourceHash, recipe.subjectRegion ?? null,
    recipe.variants.map(variant => [variant.id, visualSignature(variant, recipe.sourceHash)])])
}
export function archiveAssetRecipe(history: AssetVersion[] = [], previous: AssetRecipe | undefined, next: AssetRecipe, id: string, at: string) {
  if (!previous || visualVersionSignature(previous) === visualVersionSignature(next)) return history
  return [{ id, archivedAt: at, recipe: structuredClone(previous) }, ...history].slice(0, maxAssetHistory)
}

export function validAssetHistory(value: unknown): value is AssetVersion[] {
  if (!Array.isArray(value) || value.length > maxAssetHistory) return false
  const ids = new Set<string>()
  for (const item of value) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
      typeof item.archivedAt !== 'string' || !Number.isFinite(Date.parse(item.archivedAt)) || !validateAssetRecipe(item.recipe)) return false
    ids.add(item.id)
  }
  return true
}

// Restore only visual settings. The destination keeps its identity and review metadata.
export function restoreAssetSettings(target: AssetVariant, archived: AssetVariant): AssetVariant {
  return { ...target, name: archived.name, width: archived.width, height: archived.height,
    x: archived.x, y: archived.y, zoom: archived.zoom,
    overlay: archived.overlay ? structuredClone(archived.overlay) : undefined }
}
