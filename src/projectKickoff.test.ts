import { describe, expect, it } from 'vitest'
import { buildProjectKickoffTasks, getProjectKickoffPlan, selectProjectKickoffTasks } from './projectKickoff'

describe('project kickoff plans', () => {
  it('creates category-specific ordered tasks with dates inside the project window', () => {
    const plan = buildProjectKickoffTasks('Marka kimliği', '2027-01-28', 'EA')
    expect(plan.map(task => task.title)).toEqual(getProjectKickoffPlan('Marka kimliği').map(step => step.title))
    expect(plan[0].dependsOn).toEqual([])
    expect(plan[1].dependsOn).toEqual([plan[0].id])
    expect(plan[5].due).toBe('2027-01-28')
    expect(plan.reduce((sum, task) => sum + (task.estimateHours ?? 0), 0)).toBe(25)
    expect(plan.every(task => task.assignee === 'EA' && task.due <= '2027-01-28')).toBe(true)
  })

  it('keeps selected phases in order and reconnects dependencies after a skipped phase', () => {
    const tasks = buildProjectKickoffTasks('Web tasarımı', '2027-01-28', 'EA')
    const selected = selectProjectKickoffTasks(tasks, [tasks[0].title, tasks[2].title, tasks[4].title])
    expect(selected.map(task => task.title)).toEqual([tasks[0].title, tasks[2].title, tasks[4].title])
    expect(selected[1].dependsOn).toEqual([selected[0].id])
    expect(selected[2].dependsOn).toEqual([selected[1].id])
  })
})
