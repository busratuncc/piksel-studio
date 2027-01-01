import { describe, expect, it } from 'vitest'
import { conceptSourceSignature } from './conceptStoryboard'
import { applySourceReview, compareSourceFields, sourceReviewGroups, sourceReviewKey } from './sourceReview'
import type { ConceptBranch } from './creativeUtils'
import type { StoryboardScene } from './storyboard'

const branch: ConceptBranch = {
  id: 'branch', briefId: 'brief', angle: 'İçgörü', title: 'Yeni başlık', concept: 'Yeni fikir',
  visual: 'Açık renkler', votes: [], selected: false, decisionNote: '', createdAt: '2026-12-14',
}
const old = JSON.stringify(['Eski başlık', 'Yeni fikir', 'Koyu renkler'])
const scene = (id: string, signature = old): StoryboardScene => ({
  id, title: 'Sahne ' + id, visual: 'Görsel açıklama', narration: '', seconds: 4, color: '#60734A',
  source: { briefId: 'brief', branchId: 'branch', signature },
})

describe('source review', () => {
  it('compares only changed fields and handles invalid signatures', () => {
    expect(compareSourceFields(old, branch)).toEqual([
      { field: 'title', before: 'Eski başlık', after: 'Yeni başlık' },
      { field: 'visual', before: 'Koyu renkler', after: 'Açık renkler' },
    ])
    expect(compareSourceFields('invalid', branch)).toBeNull()
  })

  it('groups by previous version and excludes current or missing sources', () => {
    const scenes = [scene('1'), scene('2'), scene('3', '["a","b","c"]'),
      scene('4', conceptSourceSignature(branch)), { ...scene('5'), source: undefined },
      { ...scene('6'), source: { briefId: 'other', branchId: 'branch', signature: old } }]
    expect(sourceReviewGroups(scenes, [branch]).map(group => group.scenes.map(item => item.id)))
      .toEqual([['1', '2'], ['3']])
  })

  it('updates only selected matching links without changing scene content', () => {
    const scenes = [scene('1'), scene('2'), scene('3', '["a","b","c"]')]
    const key = sourceReviewKey(scenes[0].source!)
    const next = applySourceReview(scenes, ['1', '3'], key, conceptSourceSignature(branch))
    expect(next[0]).toEqual({ ...scenes[0], source: { ...scenes[0].source, signature: conceptSourceSignature(branch) } })
    expect(next[1]).toBe(scenes[1])
    expect(next[2]).toBe(scenes[2])
    expect(scenes[0].source?.signature).toBe(old)
  })
})
