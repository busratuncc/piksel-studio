import { describe, expect, it } from 'vitest'
import type { Task } from './types'
import { simulateTaskCompletion } from './completionImpact'

const task = (id: string, dependsOn: string[] = [], status: Task['status'] = 'Yapılacak'): Task =>
  ({ id, title: id.toUpperCase(), dependsOn, status, assignee: 'EA', due: '2027-01-20' })

describe('completion impact simulation', () => {
  it('opens only work whose full set of prerequisites is satisfied', () => {
    const tasks = [task('a'), task('b'), task('c', ['a', 'b']), task('d', ['c'])]
    const partial = simulateTaskCompletion(tasks, ['a'])
    expect(partial.newlyReady).toEqual([])
    expect(partial.stillBlocked).toEqual([{ task: tasks[2], blockers: ['B'] }, { task: tasks[3], blockers: ['C'] }])
    const both = simulateTaskCompletion(tasks, ['a', 'b'])
    expect(both.newlyReady.map(item => item.id)).toEqual(['c'])
    expect(both.stillBlocked[0].blockers).toEqual(['C'])
  })
  it('orders selected prerequisites into waves without mutating tasks', () => {
    const tasks = [task('a'), task('b', ['a']), task('c', ['b']), task('d', ['c'])]
    const original = structuredClone(tasks)
    const result = simulateTaskCompletion(tasks, ['c', 'b', 'a', 'a'])
    expect(result.waves).toEqual([['a'], ['b'], ['c']])
    expect(result.newlyReady.map(item => item.id)).toEqual(['d'])
    expect(tasks).toEqual(original)
  })
  it('keeps missing and cyclic prerequisites blocked and ignores completed or unknown selections', () => {
    const tasks = [task('a', ['b']), task('b', ['a']), task('c', ['missing']), task('done', [], 'Tamamlandı')]
    const result = simulateTaskCompletion(tasks, ['a', 'b', 'c', 'done', 'unknown'])
    expect(result.waves).toEqual([])
    expect(result.unable.map(item => item.id)).toEqual(['a', 'b', 'c'])
    expect(result.ignored).toEqual(['done', 'unknown'])
    expect(result.newlyReady).toEqual([])
  })
  it('uses already completed prerequisites and excludes previously ready tasks', () => {
    const tasks = [task('a', [], 'Tamamlandı'), task('b', ['a']), task('c', ['b']), task('free')]
    const result = simulateTaskCompletion(tasks, ['b'])
    expect(result.newlyReady.map(item => item.id)).toEqual(['c'])
  })
})
