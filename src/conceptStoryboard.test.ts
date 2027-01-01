import { describe, expect, it } from 'vitest'
import { appendConceptScenes, conceptSourceSignature, conceptStoryboardDraft } from './conceptStoryboard'
import { storyboardSignature, validateStoryboard } from './storyboard'
import type { ConceptBranch } from './creativeUtils'

const branch: ConceptBranch = { id: 'c', briefId: 'b', angle: 'İçgörü', title: 'Morning Ritual',
  concept: 'A morning ritual', visual: 'Warm light on ceramic cups', votes: [], selected: true, decisionNote: '', createdAt: '' }

describe('concept storyboard bridge', () => {
  it('builds editable phases from the source and uses a valid brand color', () => {
    const drafts = conceptStoryboardDraft(branch, { projectId: 'p', promise: '', voiceWords: [], avoidWords: [], palette: ['bad', '#ABC123'] })
    expect(drafts).toHaveLength(3)
    expect(drafts[0]).toMatchObject({ title: 'Morning Ritual · Açılış', color: '#ABC123', narration: '', seconds: 4 })
    expect(drafts[1].visual).toContain(branch.visual)
  })

  it('appends without replacing existing scenes and rejects invalid drafts', () => {
    const drafts = conceptStoryboardDraft(branch)
    const existing = [{ ...drafts[0], id: 'existing' }]
    let index = 0
    const result = appendConceptScenes(existing, drafts, () => 'new-' + index++)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.scenes.map(scene => scene.id)).toEqual(['existing', 'new-0', 'new-1', 'new-2'])
      expect(result.firstId).toBe('new-0')
    }
    expect(existing).toHaveLength(1)
    expect(appendConceptScenes([], [{ ...drafts[0], seconds: 0 }], () => 'x').ok).toBe(false)
    expect(appendConceptScenes(Array(40).fill(existing[0]), drafts, () => 'x').ok).toBe(false)
  })

  it('tracks source content in the storyboard signature and validates links', () => {
    const draft = conceptStoryboardDraft(branch)[0]
    expect(draft.source).toEqual({ briefId: 'b', branchId: 'c', signature: conceptSourceSignature(branch) })
    expect(conceptSourceSignature({ ...branch, visual: 'Changed visual' })).not.toBe(draft.source.signature)
    const scene = { ...draft, id: 's' }
    expect(validateStoryboard([scene])).toBeNull()
    expect(validateStoryboard([{ ...scene, source: { ...scene.source, branchId: '' } }])).toBeTruthy()
    expect(storyboardSignature([scene])).not.toBe(storyboardSignature([{ ...scene, source: undefined }]))
  })
})
