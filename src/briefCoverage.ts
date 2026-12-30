import type { BriefCoverageEntry, BriefCriterion, ConceptBranch, CreativeBriefInput, BrandMemoryInput } from './creativeUtils'

export function briefCoverageCriteria(brief: CreativeBriefInput, memory?: BrandMemoryInput) {
  const criteria: Array<{ key: BriefCriterion; requirement: string }> = [
    { key: 'audience', requirement: brief.audience },
    { key: 'challenge', requirement: brief.challenge },
    { key: 'goal', requirement: brief.goal },
    { key: 'tone', requirement: brief.tone },
  ]
  if (memory?.promise?.trim()) criteria.push({ key: 'promise', requirement: memory.promise })
  return criteria
}

export function briefCoverageSignature(brief: CreativeBriefInput, branch: ConceptBranch, memory?: BrandMemoryInput) {
  return JSON.stringify([briefCoverageCriteria(brief, memory), branch.title, branch.concept, branch.visual])
}

export function validateBriefCoverage(entries: BriefCoverageEntry[], brief: CreativeBriefInput, memory?: BrandMemoryInput) {
  const allowed = new Set(briefCoverageCriteria(brief, memory).map(item => item.key))
  if (!entries.length || new Set(entries.map(item => item.criterion)).size !== entries.length) return 'En az bir farklı brief maddesi değerlendirilmeli.'
  if (entries.some(item => !allowed.has(item.criterion) || !['aligned', 'needs-work'].includes(item.status) || item.evidence.trim().length < 8 || item.evidence.trim().length > 300)) return 'Her değerlendirilen madde için 8–300 karakterlik bir dayanak yaz.'
  return null
}

export function summarizeBriefCoverage(brief: CreativeBriefInput, branch: ConceptBranch, memory?: BrandMemoryInput) {
  const criteria = briefCoverageCriteria(brief, memory)
  const review = branch.briefCoverage
  const current = Boolean(review && review.signature === briefCoverageSignature(brief, branch, memory))
  const entries = current ? review!.entries.filter(entry => criteria.some(item => item.key === entry.criterion)) : []
  const aligned = new Set(entries.filter(entry => entry.status === 'aligned').map(entry => entry.criterion)).size
  const needsWork = new Set(entries.filter(entry => entry.status === 'needs-work').map(entry => entry.criterion)).size
  return { criteria, current, stale: Boolean(review && !current), aligned, needsWork, remaining: criteria.length - aligned - needsWork, complete: current && aligned === criteria.length }
}

export function briefCoverageMarkdown(brief: CreativeBriefInput, branch: ConceptBranch, memory?: BrandMemoryInput) {
  const summary = summarizeBriefCoverage(brief, branch, memory)
  if (!summary.current) return [summary.stale ? '**Brief uyumu:** Yeniden inceleme gerekiyor.' : '**Brief uyumu:** Henüz incelenmedi.']
  const review = branch.briefCoverage!
  const labels: Record<BriefCriterion, string> = { audience: 'Hedef kitle', challenge: 'İhtiyaç', goal: 'Hedef', tone: 'Marka tonu', promise: 'Marka vaadi' }
  return [
    `**Brief uyumu:** ${summary.aligned}/${summary.criteria.length} uyumlu · ${review.reviewer}`,
    ...review.entries.map(entry => `- **${labels[entry.criterion]} · ${entry.status === 'aligned' ? 'Uyumlu' : 'Geliştirilmeli'}:** ${entry.evidence}`)
  ]
}
