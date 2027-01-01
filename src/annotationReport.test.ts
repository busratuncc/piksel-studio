import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { createAnnotation } from './visualAnnotations'
import { annotationReportEntries, wrapReportText } from './annotationReport'

const variant = newAssetVariant(assetPresets[0], 'square')
const hash = 'a'.repeat(64)

describe('point feedback report', () => {
  it('excludes stale and resolved points by default and keeps original numbers', () => {
    const first = createAnnotation('one', 0.1, 0.2, 'Başlığı büyüt', variant, hash)!
    const second = { ...createAnnotation('two', 0.3, 0.4, 'Rengi düzelt', variant, hash)!, resolved: true }
    const old = createAnnotation('old', 0.5, 0.6, 'Eski not', variant, 'b'.repeat(64))!
    const item = { ...variant, annotations: [old, first, second] }
    const report = annotationReportEntries(item, hash, false)
    expect(report.entries.map(entry => entry.number)).toEqual([2])
    expect(report).toMatchObject({ stale: 1, resolved: 1 })
    expect(annotationReportEntries(item, hash, true).entries.map(entry => entry.number)).toEqual([2, 3])
  })
  it('wraps long words without losing text', () => {
    const lines = wrapReportText('Kısa abcdefghij son', 4, text => Array.from(text).length)
    expect(lines.every(line => Array.from(line).length <= 4)).toBe(true)
    expect(lines.join('').replace(/ /g, '')).toBe('Kısaabcdefghijson')
    expect(wrapReportText('', 4, text => text.length)).toEqual([])
  })
})
