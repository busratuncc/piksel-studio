import type { SavedCreativeBrief } from './api'
import type { ConceptBranch } from './creativeUtils'
import type { FeedbackEntry } from './feedbackUtils'
import { describeExperimentEvidence } from './experimentEvidence'
import type { Project, ProjectDecision } from './types'

export type TraceKind = 'concept' | 'experiment' | 'decision' | 'feedback' | 'task'
export type TraceNode = { id: string; kind: TraceKind; title: string; detail: string; status: string; href: string }
export type TraceEdge = { from: string; to: string; relation: 'concept-experiment' | 'concept-fork' | 'decision-task' | 'feedback-task' | 'decision-concept' | 'decision-experiment' }
export type CreativeTrace = { nodes: TraceNode[]; edges: TraceEdge[] }

export function buildCreativeTrace(input: { project: Project; briefs: SavedCreativeBrief[]; branches: ConceptBranch[]; decisions: ProjectDecision[]; feedback: FeedbackEntry[] }): CreativeTrace {
  const { project, briefs, branches, decisions, feedback } = input
  const briefIds = new Set(briefs.filter(brief => brief.brandMemory?.projectId === project.id).map(brief => brief.id))
  const concepts = branches.filter(branch => briefIds.has(branch.briefId))
  const nodes: TraceNode[] = [
    ...concepts.map(branch => ({ id: `concept:${branch.id}`, kind: 'concept' as const, title: branch.title, detail: `${branch.concept}\n${branch.visual}${branch.decisionNote ? `\n${branch.decisionNote}` : ''}${branch.fork ? `\n${branch.fork.constraint} · ${branch.fork.rationale}` : ''}`, status: branch.selected ? 'Seçildi' : 'Fikir kolu', href: `/idea-studio?project=${encodeURIComponent(project.id)}&brief=${encodeURIComponent(branch.briefId)}` })),
    ...(project.creativeExperiments ?? []).map(experiment => ({ id: `experiment:${experiment.id}`, kind: 'experiment' as const, title: experiment.title, detail: `${experiment.hypothesis}\n${experiment.metric}`, status: describeExperimentEvidence(experiment).status, href: `/projects/${project.id}/experiments` })),
    ...decisions.filter(item => item.projectId === project.id).map(item => ({ id: `decision:${item.id}`, kind: 'decision' as const, title: item.title, detail: `${item.context}\n${item.impact}`, status: item.status, href: `/projects/${project.id}/decisions` })),
    ...feedback.filter(item => item.projectId === project.id).map(item => ({ id: `feedback:${item.id}`, kind: 'feedback' as const, title: `${item.kind} · ${item.quote.slice(0, 60)}`, detail: `${item.quote}\n${item.nextStep}`, status: item.status, href: `/feedback-studio?project=${encodeURIComponent(project.id)}` })),
    ...project.tasks.map(task => ({ id: `task:${task.id}`, kind: 'task' as const, title: task.title, detail: task.description ?? `${task.assignee} · ${task.due}`, status: task.status, href: `/projects/${project.id}/board` })),
  ]
  const edges: TraceEdge[] = []
  for (const branch of concepts) {
    if (branch.fork && branch.fork.parentId !== branch.id && concepts.some(parent => parent.id === branch.fork?.parentId && parent.briefId === branch.briefId)) {
      edges.push({ from: `concept:${branch.fork.parentId}`, to: `concept:${branch.id}`, relation: 'concept-fork' })
    }
  }
  for (const experiment of project.creativeExperiments ?? []) {
    // A title is recorded by the experiment form. Ambiguous titles are left unlinked.
    const matches = concepts.filter(branch => branch.selected && branch.title === experiment.conceptTitle)
    if (matches.length === 1) edges.push({ from: `concept:${matches[0].id}`, to: `experiment:${experiment.id}`, relation: 'concept-experiment' })
  }
  const taskIds = new Set(project.tasks.map(task => task.id))
  const conceptIds = new Set(concepts.map(branch => branch.id))
  const experimentIds = new Set((project.creativeExperiments ?? []).map(experiment => experiment.id))
  for (const decision of decisions.filter(item => item.projectId === project.id)) {
    if (decision.conceptBranchId && conceptIds.has(decision.conceptBranchId)) edges.push({ from: `decision:${decision.id}`, to: `concept:${decision.conceptBranchId}`, relation: 'decision-concept' })
    for (const id of new Set(decision.experimentIds ?? [])) if (experimentIds.has(id)) edges.push({ from: `decision:${decision.id}`, to: `experiment:${id}`, relation: 'decision-experiment' })
    for (const id of new Set(decision.affectedTaskIds)) if (taskIds.has(id)) edges.push({ from: `decision:${decision.id}`, to: `task:${id}`, relation: 'decision-task' })
  }
  for (const item of feedback.filter(item => item.projectId === project.id)) {
    if (item.taskId && taskIds.has(item.taskId)) edges.push({ from: `feedback:${item.id}`, to: `task:${item.taskId}`, relation: 'feedback-task' })
  }
  return { nodes, edges }
}

export function traceNeighbors(trace: CreativeTrace, nodeId: string) {
  const links = trace.edges.filter(edge => edge.from === nodeId || edge.to === nodeId)
  const byId = new Map(trace.nodes.map(node => [node.id, node]))
  return links.flatMap(edge => {
    const node = byId.get(edge.from === nodeId ? edge.to : edge.from)
    return node ? [{ node, relation: edge.relation, outgoing: edge.from === nodeId }] : []
  })
}
