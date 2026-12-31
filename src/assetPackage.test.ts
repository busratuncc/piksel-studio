import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { assetPreflight, createStoredZip, variantFilename, zipCrc32 } from './assetPackage'

const variant = () => newAssetVariant(assetPresets[0], 'square')
const encode = (text: string) => new TextEncoder().encode(text)

describe('asset package', () => {
  it('identifies upscaling after crop and zoom', () => {
    expect(assetPreflight(2160, 2160, variant())?.quality).toBe('native')
    expect(assetPreflight(540, 540, variant())?.scale).toBeCloseTo(2)
    expect(assetPreflight(540, 540, { ...variant(), zoom: 2 })?.quality).toBe('high-upscale')
    expect(assetPreflight(100, 100, { ...variant(), width: 0 })).toBeNull()
  })
  it('creates safe unique names and known CRC32 values', () => {
    expect(variantFilename({ ...variant(), name: '../İç Görsel' }, 0)).toBe('01-ic-gorsel-1080x1080.png')
    expect(variantFilename(variant(), 0)).not.toBe(variantFilename(variant(), 1))
    expect(zipCrc32(encode('123456789'))).toBe(0xcbf43926)
  })
  it('writes readable stored ZIP entries and rejects unsafe names', async () => {
    const blob = createStoredZip([{ name: 'a.png', data: encode('abc') }, { name: 'manifest.json', data: encode('{}') }])
    const buffer = await blob.arrayBuffer()
    const view = new DataView(buffer)
    expect(view.getUint32(0, true)).toBe(0x04034b50)
    expect(view.getUint32(14, true)).toBe(zipCrc32(encode('abc')))
    const end = buffer.byteLength - 22
    expect(view.getUint32(end, true)).toBe(0x06054b50)
    expect(view.getUint16(end + 10, true)).toBe(2)
    const central = view.getUint32(end + 16, true)
    expect(view.getUint32(central, true)).toBe(0x02014b50)
    expect(view.getUint32(central + 42, true)).toBe(0)
    const nameLength = view.getUint16(26, true)
    expect(new TextDecoder().decode(new Uint8Array(buffer, 30 + nameLength, 3))).toBe('abc')
    expect(() => createStoredZip([{ name: '../bad', data: encode('') }])).toThrow()
    expect(() => createStoredZip([{ name: 'a', data: encode('') }, { name: 'a', data: encode('') }])).toThrow()
  })
})
