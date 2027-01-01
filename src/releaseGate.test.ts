import { describe, expect, it } from 'vitest'
import { buildReleaseGate } from './releaseGate'
import { visualSignature } from './assetReview'
import type { Project, ProjectDecision, Task } from './types'
import type { QualityCheck } from './qaUtils'
import type { ReviewRound } from './reviewUtils'
import { newShotPlan } from './storyboard'
import { newAssetVariant, assetPresets } from './assetStudio'

const project: Project = {
  id: 'p1', name: 'Test', client: 'Client', description: '', category: '', color: '',
  deadline: '2026-12-20', status: 'Planlama', tasks: [], updatedAt: '2026-12-14T00:00:00Z',
}
const check: QualityCheck = { id: 'q', projectId: 'p1', title: 'Check', category: 'Teslim', completed: true, custom: false, updatedAt: '' }
const review: ReviewRound = { id: 'r', projectId: 'p1', title: 'Review', deliverableUrl: '', dueDate: '', status: 'Onaylandı', note: '', createdAt: '', updatedAt: '', activity: [] }
const decision: ProjectDecision = { id: 'd', projectId: 'p1', title: 'Decision', kind: 'Kapsam', context: '', impact: '', owner: '', affectedTaskIds: [], status: 'Kabul edildi', createdAt: '', updatedAt: '' }
const task: Task = { id: 't', title: 'Task', status: 'Tamamlandı', assignee: '', due: '' }

describe('delivery gate', () => {
  it('marks missing records as untracked and ignores other projects', () => {
    const rows = buildReleaseGate({ project, checks: [{ ...check, projectId: 'other' }], reviews: [], decisions: [] })
    expect(rows).toHaveLength(7)
    expect(rows.every(row => row.status === 'untracked')).toBe(true)
    expect(rows.find(row => row.id === 'quality')?.href).toBe('/quality?project=p1')
  })

  it('surfaces open work, requested revisions and stale visual selections', () => {
    const variant = newAssetVariant(assetPresets[0], 'v')
    variant.review = { shortlisted: true, note: '', signature: visualSignature(variant, 'old') }
    const rows = buildReleaseGate({
      project: { ...project, tasks: [{ ...task, status: 'Yapılacak' }],
        storyboard: [{ id: 's', title: 'Scene', visual: 'Visual', narration: '', seconds: 4, color: '#ffffff', shot: newShotPlan() }],
        assetRecipe: { sourceName: 'image.png', sourceHash: 'new', variants: [variant], updatedAt: '' } },
      checks: [{ ...check, completed: false }], reviews: [{ ...review, status: 'Revizyon istendi' }],
      decisions: [{ ...decision, status: 'Değerlendiriliyor' }],
    })
    for (const id of ['tasks', 'quality', 'reviews', 'decisions', 'shots', 'visuals']) {
      expect(rows.find(row => row.id === id)?.status).toBe('attention')
    }
    expect(rows.find(row => row.id === 'manifest')?.status).toBe('untracked')
  })

  it('recognizes completed records and distinguishes a saved reference from verification', () => {
    const variant = newAssetVariant(assetPresets[0], 'v')
    variant.review = { shortlisted: true, note: '', signature: visualSignature(variant, 'hash') }
    const rows = buildReleaseGate({
      project: { ...project, tasks: [task],
        storyboard: [{ id: 's', title: 'Scene', visual: 'Visual', narration: '', seconds: 4, color: '#ffffff', shot: { ...newShotPlan(), status: 'filmed' } }],
        assetRecipe: { sourceName: 'image.png', sourceHash: 'hash', variants: [variant], updatedAt: '' },
        deliveryManifest: { format: 'piksel-delivery', version: 1, label: 'v1', createdAt: '2026-12-14T00:00:00Z', assets: [{ path: 'a.png', bytes: 1, sha256: 'a'.repeat(64) }] } },
      checks: [check], reviews: [review], decisions: [decision], en: true,
    })
    expect(rows.every(row => row.status === 'ready')).toBe(true)
    expect(rows.find(row => row.id === 'manifest')?.detail).toContain('Check integrity')
  })
})
