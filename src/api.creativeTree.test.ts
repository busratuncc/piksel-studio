import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { generateConceptBranches, generateCreativeDirection, type CreativeBriefInput } from './creativeUtils'
import { briefCoverageSignature, summarizeBriefCoverage } from './briefCoverage'

class MemoryStorage implements Storage {
  private values = new Map<string, string>()
  get length() { return this.values.size }
  clear() { this.values.clear() }
  getItem(key: string) { return this.values.get(key) ?? null }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  removeItem(key: string) { this.values.delete(key) }
  setItem(key: string, value: string) { this.values.set(key, String(value)) }
}

describe('creative tree API', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('denemeyi ve sonuçlarını çalışma alanı yedeğinde korur', async () => {
    vi.stubGlobal('localStorage', new MemoryStorage())
    const project = (await api.getProjects())[0]
    const plan = { title: 'Kapak denemesi', hypothesis: 'Yakın plan daha fazla ilgi çeker', metric: 'Tıklama', variantA: 'Ürün fotoğrafı', variantB: 'Yakın plan', minSample: 30, targetLift: 5 }
    const created = await api.createCreativeExperiment(project.id, plan)
    await expect(api.createCreativeExperiment(project.id, { ...plan, variantB: plan.variantA })).rejects.toThrow()
    const result = { trialsA: 100, successesA: 20, trialsB: 100, successesB: 27, observation: 'İlk ölçüm' }
    await api.saveCreativeExperimentResult(project.id, created.id, result)
    const backup = await api.getWorkspaceBackup()
    await api.restoreWorkspaceBackup(backup)
    expect((await api.getProject(project.id))?.creativeExperiments?.[0]).toMatchObject({ ...plan, result })
  })

  it('brief kollarını kaydeder, oyları günceller ve gerekçeli kararı kalıcılaştırır', async () => {
    vi.stubGlobal('localStorage', new MemoryStorage())
    const input: CreativeBriefInput = { brand: 'Minoa', audience: 'kahve meraklıları', challenge: 'sabah rutinini güzelleştirmek', tone: 'Sakin', goal: 'Topluluk' }
    const memory = await api.saveBrandMemory({ projectId: 'p-1', promise: 'yerel üreticiye destek', voiceWords: ['samimi'], avoidWords: ['kusursuz'], palette: ['#223344'] })
    expect(await api.getBrandMemory('p-1')).toEqual(memory)
    const brief = await api.saveCreativeBrief({ ...input, ...generateCreativeDirection(input, memory), brandMemory: memory })
    expect((await api.getCreativeBriefs())[0].brandMemory).toEqual(memory)
    const created = await api.createConceptBranches(brief.id, generateConceptBranches(brief))

    expect(created).toHaveLength(3)
    expect(await api.createConceptBranches(brief.id, generateConceptBranches(brief))).toEqual(created)

    const voted = await api.voteConceptBranch(brief.id, created[1].id, 'ece@example.com')
    expect(voted.find(branch => branch.id === created[1].id)?.votes).toEqual(['ece@example.com'])
    const unvoted = await api.voteConceptBranch(brief.id, created[1].id, 'ece@example.com')
    expect(unvoted.find(branch => branch.id === created[1].id)?.votes).toEqual([])

    const scores = { brandFit: 5, audienceFit: 4, originality: 3, feasibility: 4 }
    const assessed = await api.assessConceptBranch(brief.id, created[1].id, 'ece@example.com', scores, 'Marka ile uyumlu.')
    expect(assessed.find(branch => branch.id === created[1].id)?.assessments?.[0]).toMatchObject({ reviewer: 'ece@example.com', scores, note: 'Marka ile uyumlu.' })
    await expect(api.assessConceptBranch('other-brief', created[1].id, 'ece@example.com', scores, '')).rejects.toThrow()

    const decided = await api.decideConceptBranch(brief.id, created[2].id, 'Topluluk geri bildirimiyle daha uyumlu.')
    expect(decided.filter(branch => branch.selected)).toHaveLength(1)
    expect(decided.find(branch => branch.id === created[2].id)).toMatchObject({ selected: true, decisionNote: 'Topluluk geri bildirimiyle daha uyumlu.' })
    expect(await api.getConceptBranches(brief.id)).toEqual(decided)

    const selected = decided.find(branch => branch.selected)!
    const signature = briefCoverageSignature(brief, selected, brief.brandMemory)
    const reviewed = await api.saveBriefCoverage(brief.id, selected.id, 'ece@example.com', [
      { criterion: 'audience', status: 'aligned', evidence: 'Kahve meraklıları tadıma katılıyor.' }
    ], signature)
    expect(summarizeBriefCoverage(brief, reviewed.find(branch => branch.id === selected.id)!, brief.brandMemory).aligned).toBe(1)
    await expect(api.saveBriefCoverage(brief.id, selected.id, 'ece@example.com', [
      { criterion: 'audience', status: 'aligned', evidence: 'Kahve meraklıları tadıma katılıyor.' }
    ], 'stale')).rejects.toThrow('Konsept değişti.')
    const forked = await api.forkConceptBranch(brief.id, selected.id, {
      title: 'Gece kahve pazarı', concept: 'Katılımcılar gece pazarında kahvelerini harmanlar.',
      visual: 'Fenerlerle aydınlanan ortak bir tadım masası.', constraint: 'Bağlamı değiştir',
      rationale: 'Deneyimi akşam pazarına taşıyoruz.'
    })
    const alternative = forked.find(branch => branch.fork?.parentId === selected.id)
    expect(alternative).toMatchObject({ selected: false, votes: [], fork: { parentId: selected.id, constraint: 'Bağlamı değiştir' } })
    expect(forked.find(branch => branch.id === selected.id)).toMatchObject({ selected: true, decisionNote: selected.decisionNote })
    await expect(api.forkConceptBranch('other-brief', selected.id, {
      title: 'Başka yön', concept: 'Yeni bir kahve deneyimi.', visual: 'Farklı bir ışık düzeni.',
      constraint: 'Katılım ekle', rationale: 'Katılımı artırmak için.'
    })).rejects.toThrow()
    const unchanged = await api.refineConceptBranch(brief.id, selected.id, { concept: selected.concept, visual: selected.visual })
    expect(unchanged.find(branch => branch.id === selected.id)?.selected).toBe(true)
    await expect(api.refineConceptBranch('other-brief', selected.id, { concept: 'Yeni bir konsept önerisi', visual: 'Yeni bir görsel önerisi' })).rejects.toThrow()
    const refined = await api.refineConceptBranch(brief.id, selected.id, { concept: 'Yerel üreticilerin hikâyelerini anlatan seri.', visual: 'Seramik dokularla oluşturulan yakın planlar.' })
    expect(refined.find(branch => branch.id === selected.id)).toMatchObject({ selected: false, votes: [], assessments: [], decisionNote: '' })
    expect(summarizeBriefCoverage(brief, refined.find(branch => branch.id === selected.id)!, brief.brandMemory).stale).toBe(true)
  }, 20000)
  it('creates separate brief versions without changing the original concepts', async () => {
    vi.stubGlobal('localStorage', new MemoryStorage())
    const input: CreativeBriefInput = { brand: 'Minoa', audience: 'Coffee lovers', challenge: 'Improve the morning ritual', tone: 'Sakin', goal: 'Etkileşim' }
    const original = await api.saveCreativeBrief({ ...input, ...generateCreativeDirection(input) })
    const branches = await api.createConceptBranches(original.id, generateConceptBranches(original))
    const second = await api.createBriefRevision(original.id, { ...input, goal: 'Topluluk' }, 'Invite the community to participate.')
    const third = await api.createBriefRevision(second.id, { ...input, tone: 'Cesur' }, 'Explore a bolder visual direction.')
    const alternative = await api.createBriefRevision(original.id, { ...input, audience: 'Local makers' }, 'Include local makers in the brief.')
    expect(second.revision).toMatchObject({ rootId: original.id, parentId: original.id, number: 2 })
    expect(third.revision).toMatchObject({ rootId: original.id, parentId: second.id, number: 3 })
    expect(alternative.revision?.number).toBe(4)
    expect(await api.getConceptBranches(original.id)).toEqual(branches)
    expect(await api.getConceptBranches(second.id)).toEqual([])
    await expect(api.createBriefRevision(original.id, input, 'No actual change')).rejects.toThrow()
  })
})
