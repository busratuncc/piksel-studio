import { describe, expect, it } from 'vitest'
import { chooseConceptBranch, findAvoidedTerms, generateConceptBranches, generateCreativeDirection, toggleConceptVote, type BrandMemoryInput, type ConceptBranch } from './creativeUtils'

describe('generateCreativeDirection', () => {
  it('brief cevaplarını tutarlı bir konsept ve görev planına dönüştürür', () => {
    const result = generateCreativeDirection({ brand: 'Minoa', audience: 'şehirli kahve severler', challenge: 'sabah rutinini güzelleştirmek', tone: 'Sakin', goal: 'Topluluk' })
    expect(result.title).toContain('Minoa')
    expect(result.concept).toContain('şehirli kahve severler')
    expect(result.concept).toContain('sabah rutinini güzelleştirmek')
    expect(result.visual).toContain('yumuşak geçişler')
    expect(result.starterTasks).toHaveLength(3)
  })

  it('marka hafızasını konsept yönüne taşır ve sakıncalı ifadeleri yakalar', () => {
    const memory: BrandMemoryInput = { projectId: 'p-1', promise: 'yerel üreticiye destek', voiceWords: ['samimi', 'yalın'], avoidWords: ['kusursuz', 'en iyi'], palette: ['#223344', '#e2b879'] }
    const result = generateCreativeDirection({ brand: 'Minoa', audience: 'şehirli kahve severler', challenge: 'kusursuz kahve deneyimi', tone: 'Sakin', goal: 'Farkındalık' }, memory)
    expect(result.concept).toContain('yerel üreticiye destek')
    expect(result.visual).toContain('#223344')
    expect(result.brandFit).toContain('samimi')
    expect(result.guardrailWarnings).toEqual(['kusursuz'])
    expect(findAvoidedTerms('En İyi kahve seçimi', ['en iyi', 'marka şöleni'])).toEqual(['en iyi'])
  })
})

describe('Fikir Soy Ağacı', () => {
  const brief = { brand: 'Minoa', audience: 'kahve meraklıları', challenge: 'sabah rutinini değiştirmek', tone: 'Sakin' as const, goal: 'Topluluk' as const }
  const branches = generateConceptBranches(brief)
  const record = (id: string): ConceptBranch => ({ ...branches[0], id, briefId: 'brief-1', votes: [], selected: false, decisionNote: '', createdAt: '2026-12-15T00:00:00.000Z' })

  it('tek bir brief için üç farklı yaratıcı açı üretir', () => {
    expect(branches.map(branch => branch.angle)).toEqual(['İçgörü', 'Ritüel', 'Katılım'])
    expect(new Set(branches.map(branch => branch.concept)).size).toBe(3)
    expect(branches.every(branch => branch.title.includes('Minoa'))).toBe(true)
  })

  it('fikir kollarında marka vaadi, tonu ve renklerini korur', () => {
    const memory: BrandMemoryInput = { projectId: 'p-1', promise: 'yerel üreticiye destek', voiceWords: ['samimi'], avoidWords: ['mükemmel'], palette: ['#223344'] }
    const informed = generateConceptBranches(brief, memory)
    expect(informed[0].concept).toContain('yerel üreticiye destek')
    expect(informed[1].concept).toContain('samimi')
    expect(informed[2].visual).toContain('#223344')
  })

  it('oy ekler ve aynı kullanıcının oyunu geri alır', () => {
    const voted = toggleConceptVote([], 'ece@example.com')
    expect(voted).toEqual(['ece@example.com'])
    expect(toggleConceptVote(voted, 'ece@example.com')).toEqual([])
    expect(toggleConceptVote(voted, '  ')).toEqual(voted)
  })

  it('kararı gerekçeyle kaydeder ve aynı anda tek yönü seçili tutar', () => {
    const result = chooseConceptBranch([record('one'), record('two')], 'two', 'Hedef kitle için daha anlaşılır.')
    expect(result.find(branch => branch.id === 'one')?.selected).toBe(false)
    expect(result.find(branch => branch.id === 'two')).toMatchObject({ selected: true, decisionNote: 'Hedef kitle için daha anlaşılır.' })
    expect(() => chooseConceptBranch([record('one')], 'one', 'kısa')).toThrow('en az 8 karakter')
  })
})
