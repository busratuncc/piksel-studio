export type RGB = { red: number; green: number; blue: number }

export function parseHexColor(value: string): RGB | null {
  const match = value.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!match) return null
  const hex = match[1]
  return { red: parseInt(hex.slice(0, 2), 16), green: parseInt(hex.slice(2, 4), 16), blue: parseInt(hex.slice(4, 6), 16) }
}

function linearChannel(channel: number): number {
  const normalized = channel / 255
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(value: string): number | null {
  const color = parseHexColor(value)
  if (!color) return null
  return 0.2126 * linearChannel(color.red) + 0.7152 * linearChannel(color.green) + 0.0722 * linearChannel(color.blue)
}

export function contrastRatio(first: string, second: string): number | null {
  const firstLuminance = relativeLuminance(first)
  const secondLuminance = relativeLuminance(second)
  if (firstLuminance === null || secondLuminance === null) return null
  return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05)
}

export function suggestTextColor(background: string): '#000000' | '#FFFFFF' {
  const blackContrast = contrastRatio(background, '#000000') ?? 1
  const whiteContrast = contrastRatio(background, '#FFFFFF') ?? 1
  return blackContrast >= whiteContrast ? '#000000' : '#FFFFFF'
}
