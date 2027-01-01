import type { ConceptBranch, BrandMemoryInput } from './creativeUtils'
import { validateStoryboard, type StoryboardScene } from './storyboard'

export function conceptSourceSignature(branch: Pick<ConceptBranch, 'title' | 'concept' | 'visual'>) {
  return JSON.stringify([branch.title, branch.concept, branch.visual])
}

export function conceptStoryboardDraft(branch: ConceptBranch, memory?: BrandMemoryInput, en = false) {
  const color = memory?.palette.find(value => /^#[0-9a-f]{6}$/i.test(value)) ?? '#60734A'
  const title = branch.title.trim().slice(0, 75)
  const visual = branch.visual.trim() || branch.concept.trim()
  const phases = en ? ['Opening', 'Development', 'Closing'] : ['Açılış', 'Gelişme', 'Kapanış']
  const prompts = en
    ? ['Introduce the setting', 'Develop the central idea', 'Close with the brand message']
    : ['Mekânı ve bağlamı tanıt', 'Ana fikri geliştir', 'Marka mesajıyla kapanışı kur']
  return phases.map((phase, index) => ({
    title: `${title} · ${phase}`,
    visual: `${prompts[index]} · ${visual}`.slice(0, 500),
    narration: '', seconds: [4, 6, 4][index], color,
    source: { briefId: branch.briefId, branchId: branch.id, signature: conceptSourceSignature(branch) },
  }))
}

export function appendConceptScenes(current: StoryboardScene[], drafts: Omit<StoryboardScene, 'id'>[], makeId: () => string) {
  if (!drafts.length || current.length + drafts.length > 40) return { ok: false as const, error: 'Storyboard en fazla 40 sahne içerebilir.' }
  const added = drafts.map(draft => ({ ...draft, id: makeId() }))
  const next = [...current, ...added]
  const error = validateStoryboard(next)
  return error ? { ok: false as const, error } : { ok: true as const, scenes: next, firstId: added[0].id }
}
