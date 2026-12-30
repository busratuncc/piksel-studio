import { describe, expect, it } from 'vitest'
import { compareConceptDirections, validateConceptRefinement } from './conceptDistinctiveness'
import type { ConceptBranch, CreativeBriefInput } from './creativeUtils'

const brief: CreativeBriefInput = { brand: 'Minoa', audience: 'kahve meraklıları', challenge: 'sabah rutinini iyileştirmek', tone: 'Sakin', goal: 'Etkileşim' }
const branch: ConceptBranch = { id: 'a', briefId: 'b', angle: 'İçgörü', title: 'Direction A', concept: '', visual: '', votes: [], selected: false, decisionNote: '', createdAt: '' }

describe('concept direction comparison', () => {
  it('identifies exact overlap while excluding brief terms', () => {
    const text = 'Minoa kahve meraklıları sokaklarda renkli kupalar sergiliyor'
    const pairs = compareConceptDirections([{ ...branch, concept: text }, { ...branch, id: 'b', concept: text }], brief)
    expect(pairs).toHaveLength(1)
    expect(pairs[0].concept).toMatchObject({ overlap: 1, high: true })
    expect(pairs[0].concept.shared).not.toContain('minoa')
    expect(pairs[0].visual.overlap).toBeNull()
  })
  it('shows distinct words and avoids scoring insufficient text', () => {
    const pairs = compareConceptDirections([
      { ...branch, concept: 'sokaklarda renkli kupalar sergiliyor', visual: 'kısa' },
      { ...branch, id: 'b', concept: 'atölyede seramik ustaları çalışıyor', visual: 'kısa' },
      { ...branch, id: 'c', concept: 'tek' }
    ], brief)
    expect(pairs).toHaveLength(3)
    expect(pairs[0].concept.overlap).toBe(0)
    expect(pairs[1].concept.overlap).toBeNull()
  })
  it('validates refinement lengths', () => {
    expect(validateConceptRefinement({ title: 'Direction', concept: 'A detailed concept', visual: 'A detailed visual' })).toBeNull()
    expect(validateConceptRefinement({ title: 'Direction', concept: 'Short', visual: 'A detailed visual' })).toBeTruthy()
  })
})
