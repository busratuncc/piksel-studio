import { describe, expect, it } from 'vitest'
import { compareCreativeArchive, type ArchiveDirection } from './creativeArchiveComparison'

const direction = (id: string, projectId: string, concept: string, visual = '', palette: string[] = []): ArchiveDirection => ({
  projectId, briefId: 'brief-' + id, brand: 'Brand ' + id, palette,
  branch: { id, briefId: 'brief-' + id, title: 'Direction ' + id, angle: 'İçgörü', concept, visual,
    votes: [], selected: false, decisionNote: '', createdAt: '' },
})

describe('cross-project creative comparison', () => {
  it('compares only other projects and ranks shared language first', () => {
    const current = direction('a', 'p1', 'Renkli kupalar sokaklarda sergileniyor', 'Yumuşak ışık altında seramik', ['#abc123'])
    const same = direction('b', 'p1', current.branch.concept)
    const close = direction('c', 'p2', current.branch.concept, current.branch.visual, ['#ABC123', 'invalid'])
    const other = direction('d', 'p3', 'Deniz kıyısında vapur bekliyor', '', [])
    const results = compareCreativeArchive(current, [other, same, close])
    expect(results.map(item => item.item.branch.id)).toEqual(['c', 'd'])
    expect(results[0].concept.overlap).toBe(1)
    expect(results[0].sharedColors).toEqual(['#ABC123'])
    expect(results[0].concept.shared).toContain('kupalar')
  })

  it('does not score short text and normalizes colors without duplicates', () => {
    const current = direction('a', 'p1', 'Kısa fikir', '', ['#ffffff', '#FFFFFF'])
    const other = direction('b', 'p2', 'Kısa fikir', '', ['#FFFFFF', '#ffffff', '#bad'])
    const result = compareCreativeArchive(current, [other])[0]
    expect(result.concept.overlap).toBeNull()
    expect(result.textOverlap).toBeNull()
    expect(result.sharedColors).toEqual(['#FFFFFF'])
    expect(compareCreativeArchive(current, [])).toEqual([])
  })
})
