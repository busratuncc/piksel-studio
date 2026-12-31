import { assetCrop, validVariantSize, type AssetVariant } from './assetStudio'

export const maxPackageBytes = 150 * 1024 * 1024

export function assetPreflight(width: number, height: number, variant: AssetVariant) {
  if (!validVariantSize(variant.width, variant.height)) return null
  const crop = assetCrop(width, height, variant)
  if (!crop || !crop.width || !crop.height) return null
  const scale = Math.max(variant.width / crop.width, variant.height / crop.height)
  return { crop, scale, quality: scale > 2.001 ? 'high-upscale' as const : scale > 1.001 ? 'upscale' as const : 'native' as const }
}

export function variantFilename(variant: AssetVariant, index: number) {
  const slug = variant.name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'variant'
  return String(index + 1).padStart(2, '0') + '-' + slug + '-' + variant.width + 'x' + variant.height + '.png'
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let crc = value
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  return crc >>> 0
})
export function zipCrc32(data: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  return (crc ^ 0xffffffff) >>> 0
}

// ZIP store method is appropriate for already compressed PNG files.
export function createStoredZip(entries: Array<{ name: string; data: Uint8Array }>) {
  if (!entries.length || entries.length > 20 || new Set(entries.map(entry => entry.name)).size !== entries.length ||
    entries.some(entry => !/^[a-z0-9][a-z0-9.-]{0,100}$/i.test(entry.name) || entry.name.includes('..'))) throw new Error('Invalid ZIP entries.')
  const encoder = new TextEncoder()
  const prepared = entries.map(entry => ({ ...entry, nameBytes: encoder.encode(entry.name), crc: zipCrc32(entry.data) }))
  const localSize = prepared.reduce((sum, entry) => sum + 30 + entry.nameBytes.length + entry.data.length, 0)
  const centralSize = prepared.reduce((sum, entry) => sum + 46 + entry.nameBytes.length, 0)
  const size = localSize + centralSize + 22
  if (size > maxPackageBytes) throw new Error('ZIP exceeds 150 MB.')
  const buffer = new ArrayBuffer(size)
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  let offset = 0
  const offsets: number[] = []
  const u16 = (at: number, value: number) => view.setUint16(at, value, true)
  const u32 = (at: number, value: number) => view.setUint32(at, value, true)
  for (const entry of prepared) {
    offsets.push(offset)
    u32(offset, 0x04034b50); u16(offset + 4, 20); u16(offset + 6, 0x0800)
    u16(offset + 12, 0x21); u32(offset + 14, entry.crc); u32(offset + 18, entry.data.length); u32(offset + 22, entry.data.length)
    u16(offset + 26, entry.nameBytes.length)
    bytes.set(entry.nameBytes, offset + 30); bytes.set(entry.data, offset + 30 + entry.nameBytes.length)
    offset += 30 + entry.nameBytes.length + entry.data.length
  }
  for (let i = 0; i < prepared.length; i++) {
    const entry = prepared[i]
    u32(offset, 0x02014b50); u16(offset + 4, 20); u16(offset + 6, 20); u16(offset + 8, 0x0800)
    u16(offset + 14, 0x21); u32(offset + 16, entry.crc); u32(offset + 20, entry.data.length); u32(offset + 24, entry.data.length)
    u16(offset + 28, entry.nameBytes.length); u32(offset + 42, offsets[i])
    bytes.set(entry.nameBytes, offset + 46)
    offset += 46 + entry.nameBytes.length
  }
  u32(offset, 0x06054b50); u16(offset + 8, prepared.length); u16(offset + 10, prepared.length)
  u32(offset + 12, centralSize); u32(offset + 16, localSize)
  return new Blob([buffer], { type: 'application/zip' })
}
