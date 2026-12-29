import { describe, expect, it } from 'vitest'
import type { Task } from './types'
import { buildTasksCsv, filterAndSortTasks, taskDueState } from './taskUtils'

const tasks: Task[] = [
  {id:'a',title:'Logo eskizleri',status:'Devam ediyor',assignee:'SK',due:'2026-12-18',priority:'Yüksek',labels:['Tasarım'],description:'İlk tur'},
  {id:'b',title:'Ambalaj',status:'Yapılacak',assignee:'EA',due:'2026-12-16',priority:'Acil',labels:['Geliştirme']},
  {id:'c',title:'Görsel referans',status:'Tamamlandı',assignee:'EA',due:'2026-12-10',priority:'Düşük'},
]

const filters = (overrides: Partial<Parameters<typeof filterAndSortTasks>[1]> = {}) => ({query:'',priority:'all' as const,label:'all' as const,assignee:'all' as const,due:'all' as const,status:'all' as const,sort:'priority' as const,language:'tr' as const,...overrides})

describe('taskDueState',()=>{
  it('separates overdue, today, soon and upcoming dates',()=>{
    expect(taskDueState('2026-12-14','2026-12-15')).toBe('overdue')
    expect(taskDueState('2026-12-15','2026-12-15')).toBe('today')
    expect(taskDueState('2026-12-18','2026-12-15')).toBe('soon')
    expect(taskDueState('2026-12-19','2026-12-15')).toBe('upcoming')
  })
})

describe('filterAndSortTasks',()=>{
  it('combines query, assignee, label, status, priority and due filters',()=>{
    expect(filterAndSortTasks(tasks,filters({query:'ilk tur',assignee:'SK',label:'Tasarım',status:'Devam ediyor'}),'2026-12-15').map(task=>task.id)).toEqual(['a'])
    expect(filterAndSortTasks(tasks,filters({due:'overdue'}),'2026-12-15')).toEqual([])
    expect(filterAndSortTasks(tasks,filters({priority:'Acil'}),'2026-12-15').map(task=>task.id)).toEqual(['b'])
  })

  it('sorts consistently by due date and Turkish title',()=>{
    expect(filterAndSortTasks(tasks,filters({sort:'due'}),'2026-12-15').map(task=>task.id)).toEqual(['c','b','a'])
    expect(filterAndSortTasks(tasks,filters({sort:'title'}),'2026-12-15').map(task=>task.title)).toEqual(['Ambalaj','Görsel referans','Logo eskizleri'])
  })
})

describe('buildTasksCsv',()=>{
  it('adds a UTF-8 BOM, translated headings, labels and checklist progress',()=>{
    const csv=buildTasksCsv([{...tasks[0],estimateHours:3.5,subtasks:[{id:'s1',title:'Kontrol',completed:true},{id:'s2',title:'Sunum',completed:false}]}],'tr',{SK:'Selin Kaya'})
    expect(csv.startsWith('\uFEFF"Görev","Açıklama"')).toBe(true)
    expect(csv).toContain('"Selin Kaya"')
    expect(csv).toContain('"Tasarım"')
    expect(csv).toContain('"1/2"')
    expect(csv).toContain('"3.5"')
  })

  it('quotes delimiters and neutralizes spreadsheet formulas',()=>{
    const csv=buildTasksCsv([{...tasks[0],title:'=HYPERLINK("https://example.test")',description:'Bir, iki\nüç'}],'en')
    expect(csv).toContain('"\'=HYPERLINK(""https://example.test"")"')
    expect(csv).toContain('"Bir, iki\nüç"')
  })
})
