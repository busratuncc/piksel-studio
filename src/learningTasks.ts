import type { StudioLearning, Task } from './types'

export function learningExperimentsToTasks(learnings: StudioLearning[], selectedIds: string[], assignee: string, due: string): Array<Omit<Task, 'id'>> {
  const selected = new Set(selectedIds)
  return learnings.filter(item => selected.has(item.projectId) && item.retrospective.nextExperiment.trim()).slice(0, 3).map(item => {
    const experiment = item.retrospective.nextExperiment.trim().replace(/\s+/g, ' ')
    const title = experiment.length > 96 ? `${experiment.slice(0, 93).trimEnd()}…` : experiment
    return {
      title,
      description: `Stüdyo öğrenim arşivinden eklendi. Kaynak proje: ${item.projectName}.\n\nÖğrenim: ${item.retrospective.lesson}\n\nDeneme: ${experiment}`,
      status: 'Yapılacak',
      assignee,
      due,
      priority: 'Orta',
      labels: ['İnceleme'],
      subtasks: [],
      activity: [],
    }
  })
}
