import { describe, expect, it } from 'vitest'
import { simulateColorVision } from './colorVision'

describe('color vision preview', () => {
  it('preserves original colors at zero severity and in normal mode', () => {
    expect(simulateColorVision('#12aBef', 'normal')).toBe('#12ABEF')
    expect(simulateColorVision('#12aBef', 'deutan', 0)).toBe('#12ABEF')
    expect(simulateColorVision('#FFFFFF', 'tritan')).toBe('#FFFFFF')
    expect(simulateColorVision('#000000', 'protan')).toBe('#000000')
  })
  it('transforms and clamps linear RGB channels at full severity', () => {
    expect(simulateColorVision('#FF0000', 'protan')).toBe('#6D5F00')
    expect(simulateColorVision('#FF0000', 'deutan')).toBe('#A39000')
    expect(simulateColorVision('#FF0000', 'tritan')).toBe('#FF000F')
    expect(simulateColorVision('#FF0000', 'protan', 200)).toBe('#6D5F00')
  })
  it('rejects invalid colors and severity', () => {
    expect(simulateColorVision('red', 'protan')).toBeNull()
    expect(simulateColorVision('#123456', 'deutan', NaN)).toBeNull()
  })
})
