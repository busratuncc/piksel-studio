import { describe, expect, it } from 'vitest'
import { getDecisionImpact } from './decisionImpact'
import type { Project } from './types'

const project: Project = {
  id: 'p-impact', name: 'Impact test', client: 'Studio', description: '', category: 'Digital', color: 'blue', deadline: '2027-01-30', status: 'Devam ediyor', updatedAt: '2026-01-01',
  tasks: [
    { id: 'brief', title: 'Update brief', status: 'Devam ediyor', assignee: 'EA', due: '2027-01-03' },
    { id: 'design', title: 'Update layouts', status: 'Yapılacak', assignee: 'SK', due: '2027-01-06', dependsOn: ['brief'] },
    { id: 'handoff', title: 'Prepare handoff', status: 'Yapılacak', assignee: 'NA', due: '2027-01-20', dependsOn: ['design'] },
    { id: 'unrelated', title: 'Unrelated task', status: 'Yapılacak', assignee: 'EA', due: '2027-01-02' },
  ],
}

describe('decision impact preview', () => {
  it('follows downstream dependencies and flags near deadlines', () => {
    const impact = getDecisionImpact(project, ['brief'], new Date('2027-01-01T12:00:00'))
    expect(impact.map(item => [item.task.id, item.depth])).toEqual([['brief', 0], ['design', 1], ['handoff', 2]])
    expect(impact.filter(item => item.timeSensitive).map(item => item.task.id)).toEqual(['brief', 'design'])
  })
})
