import { describe, expect, it } from 'vitest'
import { compareForkFields, diffConceptText } from './conceptChangeDiff'

describe('concept change comparison', () => {
  it('preserves both texts while highlighting additions and removals', () => {
    const before = 'İyi kahve, sıcak ışık.'
    const after = 'İyi kahve, mavi ışık!'
    const diff = diffConceptText(before, after)!
    expect(diff.changed).toBe(true)
    expect(diff.previous.map(part => part.text).join('')).toBe(before)
    expect(diff.current.map(part => part.text).join('')).toBe(after)
    expect(diff.previous.filter(part => part.kind === 'removed').map(part => part.text).join('')).toContain('sıcak')
    expect(diff.current.filter(part => part.kind === 'added').map(part => part.text).join('')).toContain('mavi')
  })
  it('handles unchanged and empty text', () => {
    expect(diffConceptText('A  B', 'A  B')).toEqual({
      previous: [{ text: 'A  B', kind: 'same' }], current: [{ text: 'A  B', kind: 'same' }], changed: false,
    })
    expect(diffConceptText('', '')?.changed).toBe(false)
    expect(diffConceptText('', 'Yeni')?.current).toEqual([{ text: 'Yeni', kind: 'added' }])
    expect(diffConceptText('Eski', '')?.previous).toEqual([{ text: 'Eski', kind: 'removed' }])
  })
  it('compares all fields and safely declines oversized input', () => {
    const fields = compareForkFields({ title: 'A', concept: 'B', visual: 'C' }, { title: 'A', concept: 'D', visual: 'C' })
    expect(fields.map(field => [field.field, field.diff?.changed])).toEqual([['title', false], ['concept', true], ['visual', false]])
    expect(diffConceptText('x'.repeat(1201), '')).toBeNull()
  })
})
