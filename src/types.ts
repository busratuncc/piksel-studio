export type ProjectStatus = 'Devam ediyor' | 'Planlama' | 'Tamamlandı'
export type TaskStatus = 'Yapılacak' | 'Devam ediyor' | 'Tamamlandı'
export type TaskPriority = 'Düşük' | 'Orta' | 'Yüksek' | 'Acil'
export type TaskLabel = 'Tasarım' | 'İçerik' | 'Geliştirme' | 'İnceleme'
export type Subtask = { id: string; title: string; completed: boolean; assignee?: string; due?: string }
export type TaskActivity = { id: string; action: string; actor: string; at: string }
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
export type Task = { id: string; title: string; description?: string; status: TaskStatus; assignee: string; due: string; priority?: TaskPriority; labels?: TaskLabel[]; subtasks?: Subtask[]; remindAt?: string; activity?: TaskActivity[] }
