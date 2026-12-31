import { describe, expect, it } from 'vitest'
import { compareDeliveryAssets, deliveryComparisonReport, hashDeliveryFiles, validAssetPath, validateDeliveryManifest, type DeliveryAsset } from './deliveryManifest'

const asset = (path: string, hash = 'a'): DeliveryAsset => ({ path, bytes: 3, sha256: hash.repeat(64) })
const manifest = () => ({ format: 'piksel-delivery', version: 1, label: 'Final', createdAt: '2027-01-01T00:00:00Z', assets: [asset('logo.svg')] })
const file = (name: string, text: string) => ({
  name, size: new TextEncoder().encode(text).byteLength, webkitRelativePath: '',
  arrayBuffer: async () => new TextEncoder().encode(text).buffer
}) as File

describe('delivery manifest', () => {
  it('hashes files locally and sorts paths deterministically', async () => {
    const result = await hashDeliveryFiles([file('z.txt', 'abc'), file('a.txt', 'abc')])
    expect(result.map(item => item.path)).toEqual(['a.txt', 'z.txt'])
    expect(result[0].sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(result[0].bytes).toBe(3)
  })

  it('rejects duplicate and unsafe paths and invalid imported manifests', async () => {
    expect(validAssetPath('../secret')).toBe(false)
    expect(validAssetPath('folder/logo.svg')).toBe(true)
    await expect(hashDeliveryFiles([file('a', ''), file('a', '')])).rejects.toThrow()
    expect(validateDeliveryManifest(manifest())).toBe(true)
    expect(validateDeliveryManifest({ ...manifest(), assets: [asset('a'), asset('a')] })).toBe(false)
    expect(validateDeliveryManifest({ ...manifest(), assets: [asset('../a')] })).toBe(false)
    expect(validateDeliveryManifest({ ...manifest(), assets: [{ ...asset('a'), sha256: 'bad' }] })).toBe(false)
  })

  it('classifies unchanged, changed, missing and extra files', () => {
    const result = compareDeliveryAssets([asset('a'), asset('b'), asset('c')], [asset('a'), asset('b', 'b'), asset('d')])
    expect(result.map(row => row.status)).toEqual(['same', 'changed', 'missing', 'extra'])
  })

  it('exports a comparison report with before and after fingerprints', () => {
    const report = deliveryComparisonReport({ ...manifest(), format: 'piksel-delivery', version: 1, assets: [asset('a'), asset('b')] }, [asset('a', 'b'), asset('c')], 'v2', true)
    expect(report).toContain('Changed: 1 | Missing: 1 | Extra: 1')
    expect(report).toContain('Before: 3 B · ' + 'a'.repeat(64))
    expect(report).toContain('After: 3 B · ' + 'b'.repeat(64))
    expect(report).toContain('MISSING "b"')
  })
})
