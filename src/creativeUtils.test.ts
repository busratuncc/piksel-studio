import { describe, expect, it } from 'vitest'
import { chooseConceptBranch, generateConceptBranches, generateCreativeDirection, toggleConceptVote, type ConceptBranch } from './creativeUtils'

describe('generateCreativeDirection', () => {
  it('brief cevaplarını tutarlı bir konsept ve görev planına dönüştürür', () => {
    const result = generateCreativeDirection({ brand: 'Minoa', audience: 'şehirli kahve severler', challenge: 'sabah rutinini güzelleştirmek', tone: 'Sakin', goal: 'Topluluk' })
    expect(result.title).toContain('Minoa')
    expect(result.concept).toContain('şehirli kahve severler')
    expect(result.concept).toContain('sabah rutinini güzelleştirmek')
    expect(result.visual).toContain('yumuşak geçişler')
    expect(result.starterTasks).toHaveLength(3)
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
