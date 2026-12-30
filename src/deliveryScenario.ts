import type { Project, Task } from './types'

export type ScenarioChange = { taskId: string; title: string; before: string; after: string; startDate?: string; remindAt?: string; downstream: boolean }
export type DeliveryScenario = { changes: ScenarioChange[]; exceedsDeadline: boolean; latestDue: string; signature: string }
export type ScheduleDates = { due: string; startDate?: string; remindAt?: string }
export type ScenarioHistory = { id: string; rootTitle: string; delay: number; appliedAt: string; revertedAt?: string; signatureAfter: string; tasks: Array<{ taskId: string; title: string; before: ScheduleDates; after: ScheduleDates }> }

export const scheduleDates = (task: ScheduleDates): ScheduleDates => ({ due: task.due, startDate: task.startDate, remindAt: task.remindAt })

export function latestActiveScenario(history: ScenarioHistory[] = []): ScenarioHistory | undefined {
  return history.find(item => !item.revertedAt)
}

function dayValue(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const time = new Date(`${value}T00:00:00Z`).getTime()
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null
}

function shiftDay(value: string, days: number): string {
  const time = dayValue(value)
  if (time === null) throw new Error('Görev tarihi geçersiz.')
  const shifted = new Date(time + days * 86400000).toISOString().slice(0, 10)
  if (dayValue(shifted) === null) throw new Error('Yeni tarih desteklenen aralığın dışında.')
  return shifted
}

// Include all scheduling inputs so an outdated preview cannot be applied silently.
export function scenarioSignature(project: Project): string {
  return JSON.stringify([project.deadline, project.tasks.map(task => [task.id, task.status, task.due, task.startDate, task.remindAt, [...(task.dependsOn ?? [])].sort()]).sort((a, b) => String(a[0]) < String(b[0]) ? -1 : String(a[0]) > String(b[0]) ? 1 : 0)])
}

export function buildDeliveryScenario(project: Project, rootId: string, delay: number): DeliveryScenario {
  if (!Number.isInteger(delay) || delay < 1 || delay > 30) throw new Error('Gecikme 1–30 gün arasında olmalı.')
  const root = project.tasks.find(task => task.id === rootId)
  if (!root || root.status === 'Tamamlandı') throw new Error('Açık bir görev seç.')
  if (dayValue(project.deadline) === null) throw new Error('Proje teslim tarihi geçersiz.')
  const affected = new Set<string>([rootId]); const queue = [rootId]
  while (queue.length) {
    const id = queue.shift()!
    for (const task of project.tasks) {
      if (task.status === 'Tamamlandı' || affected.has(task.id) || !task.dependsOn?.includes(id)) continue
      affected.add(task.id); queue.push(task.id)
    }
  }
  const changes = project.tasks.filter(task => affected.has(task.id)).map((task: Task): ScenarioChange => {
    const reminderDate = task.remindAt?.slice(0, 10)
    return { taskId: task.id, title: task.title, before: task.due, after: shiftDay(task.due, delay),
      startDate: task.startDate ? shiftDay(task.startDate, delay) : undefined,
      remindAt: reminderDate && dayValue(reminderDate) !== null ? `${shiftDay(reminderDate, delay)}${task.remindAt!.slice(10)}` : task.remindAt,
      downstream: task.id !== rootId }
  }).sort((a, b) => Number(a.downstream) - Number(b.downstream) || a.after.localeCompare(b.after))
  const latestDue = changes.reduce((latest, change) => change.after > latest ? change.after : latest, '')
  return { changes, latestDue, exceedsDeadline: latestDue > project.deadline, signature: scenarioSignature(project) }
}
