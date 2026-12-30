import type { Project, StudioLearning, Task } from './types'

export function learningExperimentsToTasks(learnings: StudioLearning[], selectedIds: string[], assignee: string, due: string): Array<Omit<Task, 'id'>> {
  const selected = new Set(selectedIds)
  const seen = new Set<string>()
  return learnings.filter(item => {
    if (!selected.has(item.projectId) || !item.retrospective.nextExperiment.trim() || seen.has(item.projectId)) return false
    seen.add(item.projectId); return true
  }).slice(0, 3).map(item => {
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
      learningSource: { projectId: item.projectId, projectName: item.projectName, lesson: item.retrospective.lesson, experiment, updatedAt: item.updatedAt },
    }
  })
}

export function findLearningAdoptions(projects: Project[], sourceProjectId: string) {
  return projects.flatMap(project => [...project.tasks, ...(project.archivedTasks ?? [])]
    .filter(task => task.learningSource?.projectId === sourceProjectId)
    .map(task => ({ projectId: project.id, projectName: project.name, taskId: task.id, title: task.title, status: task.status, archived: Boolean(task.archivedAt || project.archivedTasks?.some(item => item.id === task.id)) })))
}
