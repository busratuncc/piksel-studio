import { describe, expect, it } from 'vitest'
import { parseProjectBackup, validateProjectList } from './projectBackup'
import type { Project } from './types'

const project: Project = { id: 'p-1', name: 'Minoa', client: 'Minoa Roastery', description: 'Marka çalışması', category: 'Marka kimliği', color: 'coral', deadline: '2027-01-25', status: 'Devam ediyor', updatedAt: '2027-01-01T10:00:00.000Z', tasks: [ { id: 't-1', title: 'Logo turu', status: 'Yapılacak', assignee: 'SK', due: '2027-01-20', estimateHours: 2.5 } ] }

describe('project backup validation', () => {
  it('reads an exported Piksel Studio backup and keeps its project data', () => {
    const backup = JSON.stringify({ app: 'Piksel Studio', formatVersion: 1, exportedAt: '2027-01-01T10:00:00.000Z', projects: [project] })
    expect(parseProjectBackup(backup)).toEqual([project])
  })

  it('rejects malformed JSON, unsupported files, and incomplete projects', () => {
    expect(() => parseProjectBackup('{')).toThrow('Dosya geçerli bir JSON yedeği değil.')
    expect(() => parseProjectBackup(JSON.stringify({ app: 'Other', formatVersion: 1, projects: [] }))).toThrow('Bu dosya desteklenen Piksel Studio yedeği değil.')
    expect(() => validateProjectList([{ ...project, tasks: [{ id: 't', title: '', status: 'Yapılacak', assignee: 'EA', due: '2027-01-20' }] }])).toThrow('“Minoa” projesinde geçersiz görev bilgisi var.')
  })

  it('rejects duplicate ids and invalid estimates', () => {
    expect(() => validateProjectList([project, project])).toThrow('Yedekte geçersiz veya eksik proje bilgileri var.')
    expect(() => validateProjectList([{ ...project, tasks: [{ ...project.tasks[0], estimateHours: 1.1 }] }])).toThrow('“Logo turu” görevinin süre tahmini geçersiz.')
    expect(() => validateProjectList([{ ...project, deadline: '2027-02-31' }])).toThrow('Yedekte geçersiz veya eksik proje bilgileri var.')
  })
})
