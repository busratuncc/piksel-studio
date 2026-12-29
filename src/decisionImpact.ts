import type { Project, Task } from './types'

export type DecisionImpactTask = { task: Task; depth: number; daysToDue: number; isSelected: boolean; blocked: boolean; timeSensitive: boolean }

export function getDecisionImpact(project: Project, selectedTaskIds: string[], today = new Date()): DecisionImpactTask[] {
  const selected = new Set(selectedTaskIds)
  const depths = new Map<string, number>(selectedTaskIds.map(id => [id, 0]))
  let frontier = [...selectedTaskIds]
  while (frontier.length) {
    const next: string[] = []
    for (const task of project.tasks) {
      if (depths.has(task.id)) continue
      const parentDepths = (task.dependsOn ?? []).map(id => depths.get(id)).filter((depth): depth is number => depth !== undefined)
      if (parentDepths.length) {
        depths.set(task.id, Math.min(...parentDepths) + 1)
        next.push(task.id)
      }
    }
    frontier = next
  }
  const todayAtMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  return project.tasks.filter(task => depths.has(task.id)).map(task => {
    const dueAt = new Date(`${task.due}T00:00:00`).getTime()
    const daysToDue = Number.isFinite(dueAt) ? Math.ceil((dueAt - todayAtMidnight) / 86400000) : Number.POSITIVE_INFINITY
    const blocked = task.status !== 'Tamamlandı' && (task.dependsOn ?? []).some(id => project.tasks.some(parent => parent.id === id && parent.status !== 'Tamamlandı'))
    return { task, depth: depths.get(task.id) ?? 0, daysToDue, isSelected: selected.has(task.id), blocked, timeSensitive: task.status !== 'Tamamlandı' && daysToDue <= 7 }
  }).sort((a, b) => a.depth - b.depth || a.daysToDue - b.daysToDue)
}

export function addDecisionActivity(project: Project, taskIds: string[], title: string, actor: string, at = new Date().toISOString()) {
  const uniqueTaskIds = new Set(taskIds)
  project.tasks = project.tasks.map(task => uniqueTaskIds.has(task.id) ? {
    ...task,
    activity: [...(task.activity ?? []), { id: crypto.randomUUID(), action: `Karar kabul edildi: ${title}`, actor, at }],
  } : task)
  project.updatedAt = at
}
