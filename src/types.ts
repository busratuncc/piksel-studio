export type ProjectStatus = 'Devam ediyor' | 'Planlama' | 'Tamamlandı'
export type TaskStatus = 'Yapılacak' | 'Devam ediyor' | 'Tamamlandı'
export type TaskPriority = 'Düşük' | 'Orta' | 'Yüksek' | 'Acil'
export type Subtask = { id: string; title: string; completed: boolean }
export type Project = {
  id: string
  name: string
  client: string
  description: string
  category: string
  color: string
  deadline: string
  status: ProjectStatus
  tasks: Task[]
  updatedAt: string
}
export type Task = { id: string; title: string; description?: string; status: TaskStatus; assignee: string; due: string; priority?: TaskPriority; subtasks?: Subtask[] }
