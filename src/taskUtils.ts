import type { Project, Task, TaskLabel, TaskPriority, TaskStatus } from './types'

export type DueState = 'overdue' | 'today' | 'soon' | 'upcoming'
export type TaskSortMode = 'manual' | 'priority' | 'due' | 'title' | 'votes'
export type TaskFilters = {
  query: string
  priority: 'all' | TaskPriority
  label: 'all' | TaskLabel
  assignee: 'all' | string
  due: 'all' | 'overdue' | 'today' | 'soon'
  status: 'all' | TaskStatus
  sort: TaskSortMode
  language: 'tr' | 'en'
}

export const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
const utcDayNumber = (date: string) => { const [year,month,day] = date.split('-').map(Number); return Date.UTC(year,month-1,day) / 86_400_000 }

export function taskDueState(date: string, today = localDateKey(new Date())): DueState {
  const days = utcDayNumber(date)-utcDayNumber(today)
  return days < 0 ? 'overdue' : days === 0 ? 'today' : days <= 3 ? 'soon' : 'upcoming'
}

export type BlockedTask = Task & { projectId: string; projectName: string; projectColor: string; blockerTitles: string[] }

export function findBlockedTasks(projects: Project[]): BlockedTask[] {
  return projects.flatMap(project => {
    const byId = new Map(project.tasks.map(task => [task.id, task]))
    return project.tasks.filter(task => task.status !== 'Tamamlandı' && Boolean(task.dependsOn?.length)).map(task => {
      const blockers = (task.dependsOn ?? []).map(id => byId.get(id)).filter(dependency => !dependency || dependency.status !== 'Tamamlandı')
      return blockers.length ? { ...task, projectId: project.id, projectName: project.name, projectColor: project.color, blockerTitles: blockers.map(item => item?.title ?? '') } : null
    }).filter((task): task is BlockedTask => task !== null)
  }).sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title, 'tr'))
}

const priorities: TaskPriority[] = ['Acil','Yüksek','Orta','Düşük']

export function filterAndSortTasks(tasks: Task[], filters: TaskFilters, today = localDateKey(new Date())) {
  const query = filters.query.trim().toLocaleLowerCase(filters.language==='tr'?'tr-TR':'en-US')
  const filtered = tasks.filter(task => {
    const content = `${task.title} ${task.description??''} ${task.assignee} ${(task.labels??[]).join(' ')}`.toLocaleLowerCase(filters.language==='tr'?'tr-TR':'en-US')
    return content.includes(query)
      && (filters.priority==='all'||(task.priority??'Orta')===filters.priority)
      && (filters.label==='all'||task.labels?.includes(filters.label))
      && (filters.assignee==='all'||task.assignee===filters.assignee)
      && (filters.due==='all'||(task.status!=='Tamamlandı'&&taskDueState(task.due,today)===filters.due))
      && (filters.status==='all'||task.status===filters.status)
  })
  if(filters.sort==='manual') return filtered
  return filtered.sort((a,b)=>filters.sort==='due'?a.due.localeCompare(b.due):filters.sort==='title'?a.title.localeCompare(b.title,filters.language==='tr'?'tr':'en'):filters.sort==='votes'?(b.votes?.length??0)-(a.votes?.length??0):priorities.indexOf(a.priority??'Orta')-priorities.indexOf(b.priority??'Orta'))
}

const englishPriority = (priority?: TaskPriority) => priority==='Acil'?'Urgent':priority==='Yüksek'?'High':priority==='Orta'?'Medium':'Low'
const englishLabel = (label: TaskLabel) => ({Tasarım:'Design',İçerik:'Content',Geliştirme:'Development',İnceleme:'Review'}[label])
export const csvCell = (value: unknown) => {
  const text = String(value??'')
  const safe = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g,'""')}"`
}

export function buildTasksCsv(tasks: Task[], language: 'tr'|'en', assigneeNames: Record<string,string> = {}, customFieldNames: Record<string,string> = {}) {
  const headers = language==='tr'?['Görev','Açıklama','Durum','Öncelik','Süre tahmini (saat)','Atanan kişi','Başlangıç tarihi','Teslim tarihi','Etiketler','Alt adımlar','Alt adım planı','Özel alanlar','Kart kapağı','Bağlantı ekleri','Yorumlar']:['Task','Description','Status','Priority','Estimate (hours)','Assignee','Start date','Due date','Labels','Checklist','Checklist plan','Custom fields','Card cover','Attachments','Comments']
  const rows = tasks.map(task=>[
    task.title,task.description??'',task.status,language==='tr'?(task.priority??'Orta'):englishPriority(task.priority),task.estimateHours??'',
    assigneeNames[task.assignee]??task.assignee,task.startDate??'',task.due,(task.labels??[]).map(label=>language==='tr'?label:englishLabel(label)).join(', '),
    `${task.subtasks?.filter(item=>item.completed).length??0}/${task.subtasks?.length??0}`,
    (task.subtasks??[]).map(item=>`${item.completed?'✓':'○'} ${item.title}${item.assignee?` · ${assigneeNames[item.assignee]??item.assignee}`:''}${item.due?` · ${item.due}`:''}`).join(' | '),
    Object.entries(task.customFieldValues??{}).filter(([id])=>customFieldNames[id]).map(([id,value])=>`${customFieldNames[id]}: ${String(value)}`).join(' | '),
    task.cover === 'sage' ? (language==='tr'?'Adaçayı':'Sage') : task.cover === 'terracotta' ? (language==='tr'?'Kiremit':'Terracotta') : task.cover === 'ocean' ? (language==='tr'?'Okyanus':'Ocean') : task.cover === 'orchid' ? (language==='tr'?'Orkide':'Orchid') : task.cover === 'midnight' ? (language==='tr'?'Gece':'Midnight') : '',
    (task.attachments??[]).map(item=>`${item.title}: ${item.url}`).join(' | '),
    (task.comments??[]).map(comment=>`${comment.author}: ${comment.text}`).join(' | '),
  ])
  return `\uFEFF${[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')}`
}
