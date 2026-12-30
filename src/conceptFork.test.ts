import { describe, expect, it } from 'vitest'
import { validateConceptFork, type ConceptForkDraft } from './conceptFork'
import type { ConceptBranch } from './creativeUtils'

const parent: ConceptBranch = {
  id: 'p', briefId: 'b', angle: 'İçgörü', title: 'Morning ritual', concept: 'A quiet morning coffee ritual',
  visual: 'Warm light on a coffee cup', votes: ['reviewer'], selected: true, decisionNote: 'Chosen direction', createdAt: ''
}
const draft: ConceptForkDraft = {
  title: 'Night market', concept: 'Visitors blend coffee at a night market', visual: 'Lanterns illuminate a shared table',
  constraint: 'Bağlamı değiştir', rationale: 'Move the ritual into an evening market.'
}
describe('concept alternatives', () => {
  it('requires a distinct title, meaningful change and rationale', () => {
    expect(validateConceptFork(parent, draft, [parent])).toBeNull()
    expect(validateConceptFork(parent, { ...draft, title: ' morning ritual ' }, [parent])).toBeTruthy()
    expect(validateConceptFork(parent, { ...draft, concept: parent.concept, visual: parent.visual }, [parent])).toBeTruthy()
    expect(validateConceptFork(parent, { ...draft, rationale: 'Short' }, [parent])).toBeTruthy()
  })
})
