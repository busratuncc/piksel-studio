import { describe, expect, it } from 'vitest'
import { buildDeliveryScenario, scenarioSignature } from './deliveryScenario'
import type { Project } from './types'

const project: Project = { id: 'p', name: 'Studio', client: 'Client', description: '', category: 'Design', color: 'green', deadline: '2028-03-03', status: 'Devam ediyor', updatedAt: '2028-01-01', tasks: [
  { id: 'brief', title: 'Brief', status: 'Devam ediyor', assignee: 'EA', due: '2028-02-28', startDate: '2028-02-26', remindAt: '2028-02-27T09:30' },
  { id: 'design', title: 'Design', status: 'Yapılacak', assignee: 'SK', due: '2028-03-01', dependsOn: ['brief'] },
  { id: 'review', title: 'Review', status: 'Yapılacak', assignee: 'EA', due: '2028-03-02', dependsOn: ['design'] },
  { id: 'done', title: 'Done', status: 'Tamamlandı', assignee: 'EA', due: '2028-02-25', dependsOn: ['brief'] },
  { id: 'other', title: 'Other', status: 'Yapılacak', assignee: 'NA', due: '2028-02-27' },
] }

describe('delivery scenarios', () => {
  it('shifts open downstream tasks once using calendar days without mutating the project', () => {
    const result = buildDeliveryScenario(project, 'brief', 2)
    expect(result.changes.map(item => [item.taskId, item.after])).toEqual([['brief', '2028-03-01'], ['design', '2028-03-03'], ['review', '2028-03-04']])
    expect(result.changes[0]).toMatchObject({ startDate: '2028-02-28', remindAt: '2028-02-29T09:30' })
    expect(result.exceedsDeadline).toBe(true)
    expect(result.latestDue).toBe('2028-03-04')
    expect(project.tasks[0].due).toBe('2028-02-28')
  })
  it('handles cycles and rejects completed roots and invalid delays', () => {
    const cyclic = { ...project, tasks: project.tasks.map(task => task.id === 'brief' ? { ...task, dependsOn: ['review'] } : task) }
    expect(buildDeliveryScenario(cyclic, 'brief', 1).changes).toHaveLength(3)
    expect(() => buildDeliveryScenario(project, 'done', 1)).toThrow()
    expect(() => buildDeliveryScenario(project, 'brief', 31)).toThrow()
    expect(() => buildDeliveryScenario(project, 'brief', 0)).toThrow()
  })
  it('detects schedule changes and rejects invalid dates', () => {
    const changed = { ...project, tasks: project.tasks.map(task => task.id === 'brief' ? { ...task, due: '2028-02-29' } : task) }
    expect(scenarioSignature(changed)).not.toBe(scenarioSignature(project))
    expect(() => buildDeliveryScenario({ ...project, deadline: '2028-02-30' }, 'brief', 1)).toThrow()
  })
})
