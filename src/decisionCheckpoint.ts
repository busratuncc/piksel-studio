import { assessmentCriteria, summarizeConceptAssessments, type ConceptBranch } from './creativeUtils'
import type { DecisionEvidenceCheckpoint, Project, ProjectDecision } from './types'

type Entry = DecisionEvidenceCheckpoint['entries'][number]

// Branches must already be restricted to briefs belonging to the project.
export function captureDecisionEvidence(decision: ProjectDecision, project: Project, branches: ConceptBranch[]) {
  const entries: Entry[] = [{
    key: `decision:${decision.id}`, label: decision.title,
    content: JSON.stringify([decision.title, decision.kind, decision.context, decision.impact, decision.owner])
  }]
  const missing: string[] = []
  const add = (key: string, label: string, fields: unknown[]) => entries.push({ key, label, content: JSON.stringify(fields) })
  if (decision.conceptBranchId) {
    const branch = branches.find(item => item.id === decision.conceptBranchId)
    if (branch) {
      add(`concept:${branch.id}`, branch.title, [branch.title, branch.concept, branch.visual, branch.selected, branch.decisionNote])
      const scores = summarizeConceptAssessments(branch.assessments)
      // Decision ranking uses the count and criterion averages. Exclude reviewer identities and timestamps.
      if (scores) add(`assessment:${branch.id}`, branch.title, [scores.count, ...assessmentCriteria.map(key => scores.averages[key])])
    }
    else missing.push(`concept:${decision.conceptBranchId}`)
  }
  for (const id of new Set(decision.experimentIds ?? [])) {
    const experiment = project.creativeExperiments?.find(item => item.id === id)
    if (experiment) {
      const result = experiment.result
      add(`experiment:${id}`, experiment.title, [experiment.title, experiment.hypothesis, experiment.metric, experiment.variantA, experiment.variantB, experiment.minSample, experiment.targetLift, experiment.conceptTitle, result && [result.trialsA, result.successesA, result.trialsB, result.successesB, result.observation]])
    } else missing.push(`experiment:${id}`)
  }
  for (const id of new Set(decision.affectedTaskIds)) {
    const task = project.tasks.find(item => item.id === id)
    if (task) add(`task:${id}`, task.title, [task.title, task.description, task.status, task.due, task.assignee])
    else missing.push(`task:${id}`)
  }
  entries.sort((a, b) => a.key.localeCompare(b.key))
  missing.sort()
  return { entries, missing, sourceCount: entries.length - 1, signature: JSON.stringify([entries, missing]) }
}

type FieldChange = { index: number; before: unknown; after: unknown }
type EvidenceDetail = { key: string; label: string; fields: FieldChange[] }

function changedFields(before: string, after: string): FieldChange[] {
  try {
    const a: unknown = JSON.parse(before); const b: unknown = JSON.parse(after)
    if (!Array.isArray(a) || !Array.isArray(b)) return []
    return Array.from({ length: Math.max(a.length, b.length) }, (_, index) => ({ index, before: a[index], after: b[index] }))
      .filter(field => JSON.stringify(field.before) !== JSON.stringify(field.after))
  } catch { return [] }
}

export function compareDecisionCheckpoint(checkpoint: DecisionEvidenceCheckpoint | undefined, current: ReturnType<typeof captureDecisionEvidence>) {
  if (!checkpoint) return { status: 'unreviewed' as const, changes: [] as Array<{ label: string; kind: 'added' | 'removed' | 'changed' }>, details: [] as EvidenceDetail[] }
  const previous = new Map(checkpoint.entries.map(entry => [entry.key, entry]))
  const next = new Map(current.entries.map(entry => [entry.key, entry]))
  const changes: Array<{ label: string; kind: 'added' | 'removed' | 'changed' }> = []
  const details: EvidenceDetail[] = []
  for (const entry of current.entries) {
    const old = previous.get(entry.key)
    if (!old) changes.push({ label: entry.label, kind: 'added' })
    else if (old.content !== entry.content) {
      changes.push({ label: entry.label, kind: 'changed' })
      details.push({ key: entry.key, label: entry.label, fields: changedFields(old.content, entry.content) })
    }
  }
  for (const entry of checkpoint.entries) if (!next.has(entry.key)) changes.push({ label: entry.label, kind: 'removed' })
  return { status: changes.length || current.missing.length ? 'changed' as const : 'current' as const, changes, details }
}
