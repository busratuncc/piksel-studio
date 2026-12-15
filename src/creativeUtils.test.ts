import { describe, expect, it } from 'vitest'
import { generateCreativeDirection } from './creativeUtils'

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
