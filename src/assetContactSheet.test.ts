import { describe, expect, it } from 'vitest'
import { assetPresets, newAssetVariant } from './assetStudio'
import { visualSignature } from './assetReview'
import { contactSheetLayout, contactSheetVariants, sheetReviewLabel } from './assetContactSheet'

const hash = 'a'.repeat(64)
const first = newAssetVariant(assetPresets[0], 'first')
const second = newAssetVariant(assetPresets[1], 'second')
const selected = { ...first, review: { shortlisted: true, note: 'Not', signature: visualSignature(first, hash) } }

describe('asset contact sheet', () => {
  it('lays out up to eight non-overlapping tiles and reserves space for notes', () => {
    expect(contactSheetLayout(0, false)).toBeNull()
    expect(contactSheetLayout(9, false)).toBeNull()
    const plain = contactSheetLayout(8, false)!
    const notes = contactSheetLayout(8, true)!
    expect(plain.tiles).toHaveLength(8)
    expect(plain.tiles[1].x).toBeGreaterThan(plain.tiles[0].x + plain.tiles[0].width)
    expect(plain.tiles[2].y).toBeGreaterThan(plain.tiles[0].y + plain.tiles[0].height)
    expect(notes.height).toBeGreaterThan(plain.height)
    expect(contactSheetLayout(1, false)?.tiles).toHaveLength(1)
  })
  it('includes only current selections in shortlist mode', () => {
    const stale = { ...selected, zoom: 2 }
    expect(contactSheetVariants([selected, second], hash, true)).toEqual([selected])
    expect(contactSheetVariants([stale, second], hash, true)).toEqual([])
    expect(contactSheetVariants([stale, second], hash, false)).toHaveLength(2)
    expect(sheetReviewLabel(stale, hash, false)).toBe('İnceleme eski')
  })
})
