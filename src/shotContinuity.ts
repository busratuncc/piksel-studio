import { shotSizes, type StoryboardScene } from './storyboard'

export type ShotTransition = {
  from: StoryboardScene; to: StoryboardScene; number: number
  planned: boolean; sameFraming: boolean; sizeJump: number; movementChanged: boolean; setupChanged: boolean | null
}

export function analyzeShotContinuity(scenes: StoryboardScene[]) {
  const setup = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
  const transitions: ShotTransition[] = scenes.slice(1).map((to, index) => {
    const from = scenes[index]
    const a = from.shot
    const b = to.shot
    const planned = !!a && !!b
    const left = a ? setup(a.setup) : ''
    const right = b ? setup(b.setup) : ''
    return {
      from, to, number: index + 1, planned,
      sameFraming: !!a && !!b && a.size === b.size && a.angle === b.angle,
      sizeJump: a && b ? Math.abs(shotSizes.indexOf(a.size) - shotSizes.indexOf(b.size)) : 0,
      movementChanged: !!a && !!b && a.movement !== b.movement,
      setupChanged: left && right ? left !== right : null,
    }
  })
  const framingRuns: Array<{ start: number; end: number; count: number }> = []
  let start = 0
  for (let index = 1; index <= scenes.length; index++) {
    if (index < scenes.length && transitions[index - 1].sameFraming) continue
    if (index - start >= 3 && scenes[start]?.shot) framingRuns.push({ start: start + 1, end: index, count: index - start })
    start = index
  }
  return {
    transitions, framingRuns,
    plannedPairs: transitions.filter(item => item.planned).length,
    setupChanges: transitions.filter(item => item.setupChanged === true).length,
    sizeJumps: transitions.filter(item => item.sizeJump >= 2).length,
  }
}
