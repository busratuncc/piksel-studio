import type { ConceptBranch } from './creativeUtils'

export type DiffPart = { text: string; kind: 'same' | 'removed' | 'added' }

// Tokenize whitespace and punctuation too, so both sides retain their exact text.
function tokenize(text: string) {
  return text.match(/\s+|[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? []
}

export function diffConceptText(before: string, after: string) {
  if (before.length > 1200 || after.length > 1200) return null
  const a = tokenize(before), b = tokenize(after)
  // Concept fields are limited to 600 characters. Fall back safely for external data.
  if (a.length * b.length > 400000) return null
  const lengths = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i][j] = a[i] === b[j] ? 1 + lengths[i + 1][j + 1] : Math.max(lengths[i + 1][j], lengths[i][j + 1])
    }
  }
  const previous: DiffPart[] = [], current: DiffPart[] = []
  const append = (parts: DiffPart[], text: string, kind: DiffPart['kind']) => {
    const last = parts[parts.length - 1]
    if (last?.kind === kind) last.text += text
    else parts.push({ text, kind })
  }
  let i = 0, j = 0, changed = false
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      append(previous, a[i], 'same'); append(current, b[j], 'same'); i++; j++
    } else if (i < a.length && (j === b.length || lengths[i + 1][j] >= lengths[i][j + 1])) {
      append(previous, a[i++], 'removed'); changed = true
    } else {
      append(current, b[j++], 'added'); changed = true
    }
  }
  return { previous, current, changed }
}

export function compareForkFields(parent: Pick<ConceptBranch, 'title' | 'concept' | 'visual'>, child: Pick<ConceptBranch, 'title' | 'concept' | 'visual'>) {
  return (['title', 'concept', 'visual'] as const).map(field => ({
    field, before: parent[field], after: child[field], diff: diffConceptText(parent[field], child[field]),
  }))
}
