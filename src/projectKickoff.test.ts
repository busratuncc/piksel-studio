import { describe, expect, it } from 'vitest'
import { buildProjectKickoffTasks, getProjectKickoffPlan } from './projectKickoff'

describe('project kickoff plans', () => {
  it('creates category-specific ordered tasks with dates inside the project window', () => {
    const plan = buildProjectKickoffTasks('Marka kimliği', '2027-01-28', 'EA')
    expect(plan.map(task => task.title)).toEqual(getProjectKickoffPlan('Marka kimliği').map(step => step.title))
    expect(plan[0].dependsOn).toEqual([])
    expect(plan[1].dependsOn).toEqual([plan[0].id])
    expect(plan[5].due).toBe('2027-01-28')
    expect(plan.every(task => task.assignee === 'EA' && task.due <= '2027-01-28')).toBe(true)
  })
})
