import { describe, expect, it } from 'vitest'
import { findLearningAdoptions, learningExperimentsToTasks } from './learningTasks'
import type { Project, StudioLearning } from './types'

const example = (projectId: string, nextExperiment: string): StudioLearning => ({
  projectId, projectName: `Project ${projectId}`, client: 'Studio client', category: 'Marka kimliği', color: 'coral', updatedAt: '2026-01-01',
  retrospective: { projectId, outcomeRating: 4, outcomeSummary: 'Teslim tamamlandı.', wins: 'Ekip hızlı karar aldı.', friction: 'Baskı bilgisi geç geldi.', lesson: 'Teknik üretim koşullarını erkenden netleştir.', nextExperiment, updatedAt: '2026-01-01' },
})

describe('learning experiments as starter tasks', () => {
  it('creates concise attributed tasks only for selected learnings and caps them at three', () => {
    const items = [example('one', 'İlk hafta üretim tekniklerini doğrula.'), example('two', 'Müşteri görüşmesine prototip ekle.'), example('three', 'İlk turda erişilebilirlik kontrolü yap.'), example('four', 'Kullanıcı testini daha erken planla.')]
    const tasks = learningExperimentsToTasks(items, ['one', 'two', 'three', 'four'], 'EA', '2027-01-30')
    expect(tasks).toHaveLength(3)
    expect(tasks[1]).toMatchObject({ title: 'Müşteri görüşmesine prototip ekle.', assignee: 'EA', due: '2027-01-30' })
    expect(tasks[1].description).toContain('Project two')
    expect(learningExperimentsToTasks(items, ['four'], 'SK', '2027-02-01')).toHaveLength(1)
  })
  it('preserves a source snapshot and deduplicates selected learnings', () => {
    const item = example('one', 'İlk hafta üretimi doğrula.')
    const tasks = learningExperimentsToTasks([item, item], ['one'], 'EA', '2027-01-30')
    expect(tasks).toHaveLength(1)
    expect(tasks[0].learningSource).toEqual({ projectId: 'one', projectName: 'Project one', lesson: item.retrospective.lesson, experiment: item.retrospective.nextExperiment, updatedAt: item.updatedAt })
    const project: Project = { id: 'two', name: 'Target', client: '', description: '', category: '', color: 'green', deadline: '2027-01-30', status: 'Planlama', updatedAt: '2027-01-01', tasks: [], archivedTasks: [{ ...tasks[0], id: 't1', status: 'Tamamlandı' }] }
    expect(findLearningAdoptions([project], 'one')).toMatchObject([{ projectId: 'two', taskId: 't1', archived: true }])
    expect(findLearningAdoptions([project], 'other')).toEqual([])
  })
})
