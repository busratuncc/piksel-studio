import { contrastRatio } from './contrastUtils'
import type { TextOverlay } from './assetStudio'

export function normalizeBrandPalette(values: string[]) {
  return [...new Set((Array.isArray(values) ? values : []).filter(value => typeof value === 'string')
    .map(value => value.trim().toUpperCase()).filter(value => /^#[0-9A-F]{6}$/.test(value)))].slice(0, 24)
}

export function brandTextOptions(background: string, palette: string[]) {
  const colors = normalizeBrandPalette([...palette, '#000000', '#FFFFFF'])
  return colors.map(color => ({ color, contrast: contrastRatio(color, background) ?? 0, brand: palette.includes(color) }))
    .sort((a, b) => b.contrast - a.contrast || Number(b.brand) - Number(a.brand))
}

export function applyBrandColors(overlay: TextOverlay, foreground: string, background: string): TextOverlay {
  return { ...overlay, color: foreground, panel: 'custom', panelColor: background }
}

export function overlayUsesBrandColors(overlay: TextOverlay, palette: string[]) {
  const text = palette.includes(overlay.color.toUpperCase())
  const panel = overlay.panel === 'custom' && !!overlay.panelColor && palette.includes(overlay.panelColor.toUpperCase())
  return { text, panel }
}
