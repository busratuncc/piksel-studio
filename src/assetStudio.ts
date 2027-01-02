import { validPlacementSafety, type PlacementSafetySettings } from './placementSafety'

export const overlayFonts = ['sans', 'serif', 'mono'] as const
export const overlayAlignments = ['left', 'center', 'right'] as const
export const overlayPositions = ['top', 'center', 'bottom'] as const
export const overlayPanels = ['none', 'dark', 'light', 'custom'] as const
export type TextOverlay = {
  text: string; font: typeof overlayFonts[number]; align: typeof overlayAlignments[number]
  position: typeof overlayPositions[number]; size: number; color: string; panel: typeof overlayPanels[number]; panelColor?: string
}
export type VariantReview = { shortlisted: boolean; note: string; signature: string }
export type AssetAccessibility = { description: string; decorative: boolean; signature: string }
export type VisualAnnotation = { id: string; x: number; y: number; note: string; resolved: boolean; signature: string }
export type SubjectRegion = { x: number; y: number; width: number; height: number }
export function validSubjectRegion(value: unknown): value is SubjectRegion {
  if (!value || typeof value !== 'object') return false
  const r = value as SubjectRegion
  return [r.x, r.y, r.width, r.height].every(Number.isFinite) && r.x >= 0 && r.y >= 0 &&
    r.width >= 0.01 && r.height >= 0.01 && r.x + r.width <= 1.000000001 && r.y + r.height <= 1.000000001
}
export type AssetVariant = { id: string; name: string; width: number; height: number; x: number; y: number; zoom: number; overlay?: TextOverlay; review?: VariantReview; accessibility?: AssetAccessibility; annotations?: VisualAnnotation[]; placementSafety?: PlacementSafetySettings }
export const newTextOverlay = (): TextOverlay => ({ text: '', font: 'sans', align: 'left', position: 'bottom', size: 8, color: '#FFFFFF', panel: 'dark' })
export function validTextOverlay(value: unknown): value is TextOverlay {
  if (!value || typeof value !== 'object') return false
  const o = value as Partial<TextOverlay>
  return typeof o.text === 'string' && o.text.length <= 120 && overlayFonts.includes(o.font!) &&
    overlayAlignments.includes(o.align!) && overlayPositions.includes(o.position!) && overlayPanels.includes(o.panel!) &&
    Number.isFinite(o.size) && o.size! >= 3 && o.size! <= 14 && typeof o.color === 'string' && /^#[a-f0-9]{6}$/i.test(o.color) &&
    (o.panelColor === undefined || (typeof o.panelColor === 'string' && /^#[a-f0-9]{6}$/i.test(o.panelColor))) &&
    (o.panel !== 'custom' || !!o.panelColor)
}
export type AssetRecipe = { sourceName: string; sourceHash: string; variants: AssetVariant[]; updatedAt: string; subjectRegion?: SubjectRegion }
export const assetPresets = [
  { name: 'Kare', width: 1080, height: 1080 },
  { name: 'Dikey', width: 1080, height: 1920 },
  { name: 'Yatay', width: 1920, height: 1080 },
  { name: 'Bağlantı görseli', width: 1200, height: 628 }
]
export function newAssetVariant(preset: typeof assetPresets[number], id: string): AssetVariant {
  return { ...preset, id, x: 0.5, y: 0.5, zoom: 1 }
}
export function validVariantSize(width: number, height: number) {
  return Number.isInteger(width) && Number.isInteger(height) && width >= 64 && height >= 64 &&
    width <= 4096 && height <= 4096 && width * height <= 16_000_000
}
export function validAnnotations(value: unknown): value is VisualAnnotation[] {
  if (!Array.isArray(value) || value.length > 12) return false
  const ids = new Set<string>()
  for (const entry of value) {
    if (!entry || typeof entry.id !== 'string' || !entry.id || entry.id.length > 80 || ids.has(entry.id) ||
      !Number.isFinite(entry.x) || entry.x < 0 || entry.x > 1 || !Number.isFinite(entry.y) || entry.y < 0 || entry.y > 1 ||
      typeof entry.note !== 'string' || entry.note.trim().length < 2 || entry.note.length > 200 ||
      typeof entry.resolved !== 'boolean' || typeof entry.signature !== 'string' || !entry.signature || entry.signature.length > 5000) return false
    ids.add(entry.id)
  }
  return true
}
export function validateAssetRecipe(value: unknown): value is AssetRecipe {
  if (!value || typeof value !== 'object') return false
  const recipe = value as Partial<AssetRecipe>
  if (typeof recipe.sourceName !== 'string' || !recipe.sourceName.trim() || recipe.sourceName.length > 255 ||
    typeof recipe.sourceHash !== 'string' || !/^[a-f0-9]{64}$/.test(recipe.sourceHash) ||
    typeof recipe.updatedAt !== 'string' || !Number.isFinite(Date.parse(recipe.updatedAt)) ||
    (recipe.subjectRegion !== undefined && !validSubjectRegion(recipe.subjectRegion)) ||
    !Array.isArray(recipe.variants) || !recipe.variants.length || recipe.variants.length > 8) return false
  const ids = new Set<string>()
  for (const v of recipe.variants) {
    if (!v || typeof v.id !== 'string' || !v.id || ids.has(v.id) || typeof v.name !== 'string' || !v.name.trim() || v.name.length > 80 ||
      !validVariantSize(v.width, v.height) || !Number.isFinite(v.x) || v.x < 0 || v.x > 1 ||
      !Number.isFinite(v.y) || v.y < 0 || v.y > 1 || !Number.isFinite(v.zoom) || v.zoom < 1 || v.zoom > 3 ||
      (v.overlay !== undefined && !validTextOverlay(v.overlay)) ||
      (v.placementSafety !== undefined && !validPlacementSafety(v.placementSafety)) ||
      (v.review !== undefined && (!v.review || typeof v.review.shortlisted !== 'boolean' || typeof v.review.note !== 'string' ||
        v.review.note.length > 300 || typeof v.review.signature !== 'string' || v.review.signature.length > 4000)) ||
      (v.accessibility !== undefined && (!v.accessibility || typeof v.accessibility.description !== 'string' ||
        v.accessibility.description.length > 300 || typeof v.accessibility.decorative !== 'boolean' ||
        typeof v.accessibility.signature !== 'string' || v.accessibility.signature.length > 5000)) ||
      (v.annotations !== undefined && !validAnnotations(v.annotations))) return false
    ids.add(v.id)
  }
  return true
}
export function assetRecipeSignature(recipe?: AssetRecipe) {
  return recipe ? JSON.stringify([recipe.sourceName, recipe.sourceHash, recipe.updatedAt, recipe.subjectRegion ?? null,
    recipe.variants.map(v => [v.id, v.name, v.width, v.height, v.x, v.y, v.zoom,
      v.overlay ? [v.overlay.text, v.overlay.font, v.overlay.align, v.overlay.position, v.overlay.size, v.overlay.color, v.overlay.panel, v.overlay.panelColor ?? ''] : null,
      v.review ? [v.review.shortlisted, v.review.note, v.review.signature] : null,
      ...(v.accessibility ? [[v.accessibility.description, v.accessibility.decorative, v.accessibility.signature]] : []),
      ...(v.annotations ? [{ annotations: v.annotations }] : []),
      ...(v.placementSafety ? [{ placementSafety: v.placementSafety }] : [])])]) : ''
}

export function assetCrop(sourceWidth: number, sourceHeight: number, variant: Pick<AssetVariant, 'width' | 'height' | 'x' | 'y' | 'zoom'>) {
  if (![sourceWidth, sourceHeight, variant.width, variant.height, variant.x, variant.y, variant.zoom].every(Number.isFinite) ||
    sourceWidth <= 0 || sourceHeight <= 0 || variant.width <= 0 || variant.height <= 0 || variant.zoom < 1) return null
  const scale = Math.max(variant.width / sourceWidth, variant.height / sourceHeight) * variant.zoom
  const width = Math.min(sourceWidth, variant.width / scale)
  const height = Math.min(sourceHeight, variant.height / scale)
  const x = Math.max(0, Math.min(sourceWidth - width, variant.x * sourceWidth - width / 2))
  const y = Math.max(0, Math.min(sourceHeight - height, variant.y * sourceHeight - height / 2))
  return { x, y, width, height }
}
