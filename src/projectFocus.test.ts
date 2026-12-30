import { describe, expect, it } from 'vitest'
import { buildProjectFocus } from './projectFocus'
import type { Project, ProjectDecision } from './types'
import type { ReviewRound } from './reviewUtils'
import type { FeedbackEntry } from './feedbackUtils'

const project: Project = {
  id: 'p', name: 'Studio', client: 'Client', description: '', category: 'Design', color: 'green',
  deadline: '2027-01-20', status: 'Planlama', updatedAt: '',
  tasks: [
    { id: 'a', title: 'Approve sketch', status: 'Yapılacak', assignee: 'EA', due: '2027-01-12' },
    { id: 'b', title: 'Prepare print', status: 'Yapılacak', assignee: 'EA', due: '2027-01-13', dependsOn: ['a'] },
    { id: 'c', title: 'Fix overdue', status: 'Devam ediyor', assignee: 'SK', due: '2027-01-09' },
    { id: 'd', title: 'Done', status: 'Tamamlandı', assignee: 'SK', due: '2027-01-08' },
    { id: 'e', title: 'Missing dependency', status: 'Yapılacak', assignee: 'SK', due: '2027-01-15', dependsOn: ['missing'] }
  ]
}
const decision: ProjectDecision = { id: 'd', projectId: 'p', title: 'Choose direction', kind: 'Yaratıcı yön', context: '', impact: '', owner: 'EA', affectedTaskIds: [], status: 'Değerlendiriliyor', createdAt: '', updatedAt: '' }
const review: ReviewRound = { id: 'r', projectId: 'p', title: 'Client review', deliverableUrl: '', dueDate: '2027-01-11', status: 'Revizyon istendi', note: '', createdAt: '', updatedAt: '', activity: [] }
const feedback: FeedbackEntry = { id: 'f', projectId: 'p', quote: 'Customer risk', kind: 'Risk', nextStep: 'Check', priority: 'Acil', status: 'Yeni', createdAt: '' }

describe('project focus', () => {
  it('orders actionable work and points to the prerequisite instead of the blocked task', () => {
    const actions = buildProjectFocus({ project, decisions: [decision], reviews: [review], feedback: [feedback], today: '2027-01-10' })
    expect(actions[0]).toMatchObject({ id: 'task:c', reason: 'overdue' })
    expect(actions.find(item => item.id === 'task:a')).toMatchObject({ reason: 'unblock', related: ['Prepare print'], href: '/projects/p/board?task=a' })
    expect(actions.some(item => item.id === 'task:b' || item.id === 'task:d')).toBe(false)
    expect(actions.find(item => item.id === 'missing:e')).toMatchObject({ reason: 'missing-dependency' })
    expect(actions.find(item => item.id === 'review:r')).toMatchObject({ reason: 'revision', href: '/reviews?project=p' })
  })
  it('excludes other projects and feedback already converted to a task', () => {
    const actions = buildProjectFocus({ project, decisions: [{ ...decision, projectId: 'other' }], reviews: [{ ...review, status: 'Onaylandı' }], feedback: [{ ...feedback, taskId: 'a' }, { ...feedback, id: 'other', projectId: 'other' }], today: '2027-01-10' })
    expect(actions.some(item => item.kind !== 'task')).toBe(false)
  })
})
