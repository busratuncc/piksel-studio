import type { Task } from './types'

export function simulateTaskCompletion(tasks: Task[], requestedIds: string[]) {
  const byId = new Map(tasks.map(task => [task.id, task]))
  const completed = new Set(tasks.filter(task => task.status === 'Tamamlandı').map(task => task.id))
  const initiallyReady = new Set(tasks.filter(task => !completed.has(task.id) && (task.dependsOn ?? []).every(id => completed.has(id))).map(task => task.id))
  const requested = new Set(requestedIds.filter(id => byId.has(id) && !completed.has(id)))
  const pending = new Set(requested)
  const waves: string[][] = []
  while (pending.size) {
    const wave = [...pending].filter(id => (byId.get(id)?.dependsOn ?? []).every(parent => completed.has(parent)))
    if (!wave.length) break
    waves.push(wave)
    for (const id of wave) { completed.add(id); pending.delete(id) }
  }
  const simulated = new Set(waves.flat())
  const newlyReady = tasks.filter(task => !completed.has(task.id) && !initiallyReady.has(task.id) && (task.dependsOn ?? []).every(id => completed.has(id)))
  const affected = new Set(simulated)
  let changed = true
  while (changed) {
    changed = false
    for (const task of tasks) {
      if (affected.has(task.id) || completed.has(task.id)) continue
      if ((task.dependsOn ?? []).some(id => affected.has(id))) { affected.add(task.id); changed = true }
    }
  }
  const stillBlocked = tasks.filter(task => affected.has(task.id) && !completed.has(task.id) && (task.dependsOn ?? []).some(id => !completed.has(id)))
    .map(task => ({ task, blockers: (task.dependsOn ?? []).filter(id => !completed.has(id)).map(id => byId.get(id)?.title ?? id) }))
  return { waves, newlyReady, stillBlocked, unable: [...pending].map(id => byId.get(id)!), ignored: [...new Set(requestedIds)].filter(id => !requested.has(id)) }
}
