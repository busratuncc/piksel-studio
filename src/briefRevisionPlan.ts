import { summarizeBriefCoverage } from './briefCoverage'
import type { BrandMemoryInput, BriefCriterion, ConceptBranch, CreativeBriefInput } from './creativeUtils'

export const briefPlanLabels: Record<BriefCriterion, [string, string]> = {
  audience: ['Hedef kitle', 'Audience'], challenge: ['İhtiyaç', 'Challenge'], goal: ['Hedef', 'Goal'],
  tone: ['Marka tonu', 'Brand tone'], promise: ['Marka vaadi', 'Brand promise'],
}
const actions: Record<BriefCriterion, [string, string]> = {
  audience: ['Konseptte hedef kitlenin günlük yaşamından somut bir an göster ve mesajı bu ana bağla.',
    'Show a specific moment from the audience’s daily life and connect the message to it.'],
  challenge: ['İhtiyacı görünür kılan bir sahne ekle ve çözümün bu ihtiyaca nasıl karşılık verdiğini açıkla.',
    'Add a scene that makes the challenge visible and explain how the idea addresses it.'],
  goal: ['Hedefe uygun tek bir sonraki adım tanımla ve konseptte nerede görüneceğini belirt.',
    'Define one next step aligned with the goal and identify where it appears in the concept.'],
  tone: ['Başlık ve görsel dil için marka tonuna uygun bir örnek hazırla, tutarsız ifadeleri düzelt.',
    'Draft a headline and visual example in the brand tone, then revise inconsistent wording.'],
  promise: ['Marka vaadini destekleyen somut bir ürün veya deneyim anını konsepte ekle.',
    'Add a concrete product or experience moment that supports the brand promise.'],
}
export type BriefPlanItem = { criterion: BriefCriterion; requirement: string; state: 'needs-work' | 'unreviewed'; evidence: string; action: string }

export function briefRevisionPlan(brief: CreativeBriefInput, branch: ConceptBranch, memory?: BrandMemoryInput, en = false): BriefPlanItem[] | null {
  const summary = summarizeBriefCoverage(brief, branch, memory)
  if (!summary.current) return null
  return summary.criteria.flatMap(({ key, requirement }) => {
    const entry = branch.briefCoverage?.entries.find(item => item.criterion === key)
    if (entry?.status === 'aligned') return []
    return [{ criterion: key, requirement, state: entry?.status === 'needs-work' ? 'needs-work' as const : 'unreviewed' as const,
      evidence: entry?.evidence ?? '', action: actions[key][en ? 1 : 0] }]
  })
}

// Keep user-authored text on a single Markdown line and escape formatting characters.
const inline = (text: string) => text.replace(/\s+/g, ' ').trim().replace(/[\\`*_{}\[\]<>#|]/g, '\\$&')
export function briefPlanMarkdown(title: string, items: BriefPlanItem[], en = false) {
  const t = (tr: string, english: string) => en ? english : tr
  return [
    '# ' + t('Konsept revizyon planı', 'Concept revision plan') + ' · ' + inline(title), '',
    ...items.flatMap(item => [
      '## ' + briefPlanLabels[item.criterion][en ? 1 : 0], '',
      '- ' + t('Durum', 'Status') + ' · ' + (item.state === 'needs-work' ? t('Geliştirilmeli', 'Needs work') : t('İncelenmedi', 'Unreviewed')),
      '- ' + t('Brief maddesi', 'Requirement') + ' · ' + inline(item.requirement),
      ...(item.evidence ? ['- ' + t('İnceleme dayanağı', 'Review evidence') + ' · ' + inline(item.evidence)] : []),
      '- [ ] ' + inline(item.action), '',
    ]),
  ].join('\n')
}
