import type { SavedCreativeBrief } from './api'
import type { FeedbackEntry } from './feedbackUtils'
import type { ReferenceItem } from './referenceUtils'
import type { Project } from './types'
import type { BrandMemory, ConceptBranch } from './creativeUtils'
import { buildExperimentEvidenceMarkdown } from './experimentEvidence'
import { buildHandoffDecisionMarkdown, type HandoffDecision } from './handoffDecisions'
import { briefCoverageMarkdown } from './briefCoverage'
import { storyboardMarkdown } from './storyboard'

export type HandoffCheck = { id: string; title: string; detail: string; complete: boolean; href: string }

export function buildHandoffMarkdown(input: { project: Project; memory?: BrandMemory; brief?: SavedCreativeBrief; briefs?: SavedCreativeBrief[]; selectedBranches: ConceptBranch[]; branches?: ConceptBranch[]; references: ReferenceItem[]; feedback: FeedbackEntry[]; checks?: HandoffCheck[]; decisions?: HandoffDecision[] }): string {
  const { project, memory, brief, briefs = brief ? [brief] : [], selectedBranches, branches = [], references, feedback, checks = [], decisions = [] } = input
  const tasks = project.tasks
  const lines = [
    `# ${project.name} · Yaratıcı teslim dosyası`,
    '',
    `**Müşteri:** ${project.client}  `,
    `**Proje türü:** ${project.category}  `,
    `**Teslim tarihi:** ${project.deadline}  `,
    `**İlerleme:** %${tasks.length ? Math.round(tasks.filter(task => task.status === 'Tamamlandı').length / tasks.length * 100) : 0}`,
    '',
    '## Proje özeti',
    project.description || 'Bu proje için henüz açıklama eklenmemiş.',
    '',
    '## Teslim öncesi kontrol',
    `**Hazır olan:** ${checks.filter(check => check.complete).length}/${checks.length}`,
    ...checks.map(check => `- [${check.complete ? 'x' : ' '}] **${check.title}** — ${check.detail}`),
    '',
    '## Marka hafızası',
    `**Marka vaadi:** ${memory?.promise || 'Eklenmemiş'}`,
    `**İletişim tonu:** ${memory?.voiceWords.join(', ') || 'Eklenmemiş'}`,
    `**Renk paleti:** ${memory?.palette.join(', ') || 'Eklenmemiş'}`,
    `**Kaçınılacak ifadeler:** ${memory?.avoidWords.join(', ') || 'Eklenmemiş'}`,
    '',
    '## Yaratıcı yön',
    brief ? `### ${brief.title}\n\n${brief.concept}\n\n**Ana mesaj:** ${brief.message}\n\n**Görsel dil:** ${brief.visual}` : 'Henüz kaydedilmiş bir fikir brief’i yok.',
    '',
    '## Seçilen konsept kolu',
    ...selectedBranches.flatMap(branch => {
      const source = briefs.find(item => item.id === branch.briefId)
      return [`### ${branch.title}`, branch.concept, `**Karar gerekçesi:** ${branch.decisionNote}`,
      ...(source ? briefCoverageMarkdown(source, branch, source.brandMemory) : ['**Brief uyumu:** Kaynak brief bulunamadı.']),
      ...(branch.fork ? [`**Kaynak yön:** ${branches.find(parent => parent.id === branch.fork?.parentId)?.title ?? 'Kaynak bulunamadı'}`, `**Yaratıcı kısıt:** ${branch.fork.constraint}`, `**Değişiklik gerekçesi:** ${branch.fork.rationale}`] : []), '']
    }),
    ...(selectedBranches.length ? [] : ['Henüz karar verilmiş bir konsept kolu yok.', '']),
    ...buildHandoffDecisionMarkdown(decisions),
    ...buildExperimentEvidenceMarkdown(project.creativeExperiments ?? []),
    ...(project.storyboard?.length ? storyboardMarkdown(project.storyboard) : []),
    '## Görsel referanslar',
    ...references.flatMap(reference => [`### ${reference.title}`, `![${reference.title}](${reference.imageUrl})`, reference.reason, reference.sourceUrl ? `[Kaynak sayfayı aç](${reference.sourceUrl})` : '', '']),
    ...(references.length ? [] : ['Henüz referans eklenmemiş.', '']),
    '## Geri bildirim ve kararlar',
    ...feedback.flatMap(entry => [`- **${entry.kind} · ${entry.status}** — “${entry.quote}”`, `  - Sonraki adım: ${entry.nextStep}`]),
    ...(feedback.length ? [] : ['Henüz geri bildirim kaydı yok.']),
    '',
    '## Görev durumu',
    ...tasks.map(task => `- [${task.status === 'Tamamlandı' ? 'x' : ' '}] **${task.title}** · ${task.status} · ${task.due}`),
    ...(tasks.length ? [] : ['Henüz görev eklenmemiş.']),
    '',
    '---',
    'Piksel Studio ile hazırlandı.',
  ]
  return lines.join('\n')
}
