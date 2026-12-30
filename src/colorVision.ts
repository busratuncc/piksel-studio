import { parseHexColor } from './contrastUtils'

export type VisionMode = 'normal' | 'protan' | 'deutan' | 'tritan'
type Matrix = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]]

// Full-severity matrices from Machado, Oliveira & Fernandes (2009).
// Applied to linear-light sRGB. Severity blends the matrix with the identity.
const matrices: Record<Exclude<VisionMode, 'normal'>, Matrix> = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}

const linear = (byte: number) => { const value = byte / 255; return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4 }
const encoded = (value: number) => { const clamped = Math.max(0, Math.min(1, value)); return Math.round(255 * (clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055)) }

export function simulateColorVision(hex: string, mode: VisionMode, severity = 100): string | null {
  const rgb = parseHexColor(hex)
  if (!rgb || !Number.isFinite(severity)) return null
  const strength = Math.max(0, Math.min(100, severity)) / 100
  const channels = [linear(rgb.red), linear(rgb.green), linear(rgb.blue)]
  const output = mode === 'normal' ? channels : matrices[mode].map((row, index) => {
    const transformed = row.reduce((sum, coefficient, column) => sum + coefficient * channels[column], 0)
    return channels[index] * (1 - strength) + transformed * strength
  })
  return '#' + output.map(value => encoded(value).toString(16).padStart(2, '0')).join('').toUpperCase()
}
